// Story progression and the home siege. All state is serializable; the gate
// panels and infected are drawn from it, never used as the save authority.
export const HOME_GATE={id:'hero-veedu',name:'Hero Veedu',x:-9,z:-43.3};
export const HOME_DEFENCE={id:'home-defence',name:'Home gate',x:-3.8,z:-43};
export const BARRICADES=[
  {id:'front',name:'Front gate',x:-7.45,z:-43,gateX:-6.2,attack:{x:-5.25,z:-43,name:'Front gate'}},
  {id:'rear',name:'Rear gate',x:-17.35,z:-43,gateX:-18.6,attack:{x:-19.85,z:-43,name:'Rear gate'}}
];
const NIGHT_START=13800;
export const NIGHT_WAVES=[
  {start:0,attackers:[['walker','front'],['walker','front']]},
  {start:105,attackers:[['walker','rear'],['runner','rear'],['walker','rear']]},
  {start:235,attackers:[['walker','front'],['runner','rear'],['walker','rear'],['tank','front']]}
];
export const NIGHT_KILLS=NIGHT_WAVES.reduce((n,w)=>n+w.attackers.length,0);
export const ENGINE_KILLS=2,ENGINE_SECONDS=15;
export const BOAT_PARTS=['key','fuel','rope','boat-parts','boat-battery','spark-plug'];
const bounded=(n,max)=>Number.isFinite(n)?Math.max(0,Math.min(max,n)):0;
export const missingBoatParts=bag=>BOAT_PARTS.filter(id=>!(bag?.[id]>0));
export const boatPartsReady=bag=>missingBoatParts(bag).length===0;
export function createStoryProgress(saved,clock,checkpoint=null){
  const old=checkpoint?.homeCompleted===true;
  const migrated=old?(clock.stage==='explore'?4:3):(checkpoint?.collected?.length||checkpoint?.z>-115?2:1);
  const valid=[1,2].includes(saved?.version)&&Number.isInteger(saved.chapter)&&saved.chapter>=1&&saved.chapter<=5;
  const chapter=valid?saved.chapter:migrated,v2=valid&&saved.version===2;
  const barricades=Object.fromEntries(BARRICADES.map(site=>{
    const prev=v2?saved.barricades?.[site.id]:null;
    const built=prev?.built===true||(!v2&&chapter>=4);
    return [site.id,{built,health:prev?.built?Math.floor(bounded(prev.health,100)):built?100:0}];
  }));
  return {version:2,chapter,nightKills:chapter>=4?NIGHT_KILLS:Math.floor(bounded(valid?saved.nightKills:0,NIGHT_KILLS)),
    barricades,waveRest:v2?bounded(saved.waveRest,12):0,familyHP:v2&&Number.isFinite(saved.familyHP)?Math.floor(bounded(saved.familyHP,100)):100,
    engineKills:Math.floor(bounded(valid&&chapter===5?saved.engineKills:0,ENGINE_KILLS)),
    engineSeconds:bounded(valid&&chapter===5?saved.engineSeconds:0,ENGINE_SECONDS),
    engineStarted:!!(valid&&chapter===5&&saved.engineStarted===true),
    completed:!!(valid&&chapter===5&&saved.completed===true)};
}
export const preparedCount=p=>BARRICADES.filter(site=>p.barricades[site.id].built).length;
export function nightWave(p,tick){
  if(p.chapter!==3||p.nightKills>=NIGHT_KILLS||p.familyHP<=0)return null;
  let before=0;
  for(let i=0;i<NIGHT_WAVES.length;i++){
    const w=NIGHT_WAVES[i],total=w.attackers.length;
    if(p.nightKills<before+total){
      const delay=Math.max(0,Math.ceil(w.start-(tick-NIGHT_START)/20),Math.ceil(p.waveRest||0));
      return {index:i+1,total,done:p.nightKills-before,attackers:w.attackers,delay,
        ready:preparedCount(p)===BARRICADES.length&&delay===0};
    }
    before+=total;
  }
  return null;
}
export function canBarricade(p,id,tick){
  const b=p.barricades[id];
  if(p.chapter!==3||!b||p.familyHP<=0||p.nightKills>=NIGHT_KILLS)return false;
  return !b.built||(b.health<100&&!nightWave(p,tick)?.ready);
}
export function buildBarricade(p,id,tick){
  if(!canBarricade(p,id,tick))return false;
  p.barricades[id]={built:true,health:100};return true;
}
export function siegeHit(p,id,kind){
  const b=p.barricades[id];
  if(p.chapter!==3||!b||!b.built||p.familyHP<=0||p.nightKills>=NIGHT_KILLS)return false;
  const damage=kind==='tank'?18:kind==='runner'?8:10;
  const breach=b.health===0;
  b.health=Math.max(0,b.health-damage);
  if(breach)p.familyHP=Math.max(0,p.familyHP-(kind==='tank'?10:4));
  return true;
}
export const nightComplete=p=>preparedCount(p)===BARRICADES.length&&p.nightKills>=NIGHT_KILLS&&p.familyHP>0;
export function canSleep(progress,clock,live=0){
  return progress.chapter===3&&clock?.stage==='home-night'&&nightComplete(progress)&&
    nightWave(progress,clock.tick)===null&&!(Number(live)>0);
}
export function gateAttack(progress,live=[],tick=0){
  if(progress.chapter!==3||!nightWave(progress,tick)?.ready)return null;
  const counts=new Map();
  for(const a of live){
    if(!a||!(a.hp>0)||a.storyWave!=='home'||!a.storySite)continue;
    counts.set(a.storySite.id,(counts.get(a.storySite.id)||0)+1);
  }
  const sites=BARRICADES.filter(site=>counts.has(site.id)).sort((a,b)=>
    counts.get(b.id)-counts.get(a.id)||progress.barricades[a.id].health-progress.barricades[b.id].health);
  return sites.length?{site:sites[0],sites:sites.map(site=>site.id),
    counts:Object.fromEntries(sites.map(site=>[site.id,counts.get(site.id)]))}:null;
}
export function recordStoryKill(progress,wave,tick=NIGHT_START){
  if(progress.completed)return false;
  const counter=wave==='home'&&progress.chapter===3&&nightWave(progress,tick)?.ready?'nightKills':wave==='jetty'&&progress.chapter===5?'engineKills':null;
  if(!counter)return false;
  const max=counter==='nightKills'?NIGHT_KILLS:ENGINE_KILLS;
  if(progress[counter]>=max)return false;
  const prior=counter==='nightKills'?nightWave(progress,tick):null;
  progress[counter]++;
  if(prior&&prior.done+1===prior.total&&progress.nightKills<NIGHT_KILLS)progress.waveRest=12;
  return true;
}
export function escapeReady(progress,bag){
  return progress.chapter===5&&!progress.completed&&boatPartsReady(bag)&&progress.engineStarted&&
    progress.engineKills>=ENGINE_KILLS&&progress.engineSeconds>=ENGINE_SECONDS&&progress.familyHP>0;
}
