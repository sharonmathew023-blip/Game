// Local, per-attempt results for Open World Story. Never writes ranked scores.
import {displayHealth} from './health.js?v=dz60';
import {safeWorld,WORLD_ZONES} from './world-layout.js?v=dz57';
export const BEST_KEY='dz-story-best-score-v1';
const TYPES=['walker','runner','tank','boss','spitter','screamer','crawler'];
const TYPE_NAMES={walker:'Walker',runner:'Runner',tank:'Brute',boss:'Boss',spitter:'Spitter',screamer:'Screamer',crawler:'Crawler'};
const GOALS={'iron-rod':'Iron rod','vettukathi':'Vettukathi',rifle:'Rifle',shotgun:'Shotgun',home:'Reach home','night-defence':'Defend home','boat-parts':'Find boat parts','engine-defence':'Defend engine','escape':'Escape island'};
const ENDINGS={veedu:'Veedu',achante:'Achante Vazhi',vaiki:'Vaiki Poyi',escaped:'Family escaped the island'};
const integer=n=>Number.isFinite(n)?Math.max(0,Math.min(1e9,Math.floor(n))):0;
const number=n=>Number.isFinite(n)?Math.max(0,n):0;
export function newAttempt(){
  return {seconds:0,distance:0,visited:new Set(),goals:new Set(),kills:Object.fromEntries(TYPES.map(k=>[k,0])),cause:null};
}
export function recordVisit(attempt,zone){if(WORLD_ZONES.some(z=>z.id===zone))attempt.visited.add(zone)}
export function recordGoal(attempt,goal){if(Object.prototype.hasOwnProperty.call(GOALS,goal))attempt.goals.add(goal)}
export function recordKillType(attempt,kind){if(TYPES.includes(kind))attempt.kills[kind]++}
export function fatalCause(attempt,from,kind,before,after,crawling=false){
  if(before>0&&after<=0&&!attempt.cause)attempt.cause=from==='barrel'?'Exploding barrel':crawling?'Crawling infected':TYPE_NAMES[kind]?TYPE_NAMES[kind]+' attack':'Infected attack';
}
// The marker is at the centre of a solid house. The actual accessible gate-to-
// gate lane is at z=-43; finish only inside the safe compound, not on the road.
export function reachedHome(player,target){
  return safeWorld(player.x,player.z)&&player.x>-18.25&&player.x<-6.55&&player.z>-50.2&&player.z<-35.8&&Math.hypot(player.x-target.x,player.z-target.z)<=5.1;
}
export function rankForScore(score){
  return score>=5000?'Legend':score>=2400?'Veteran':score>=900?'Survivor':score>=300?'Scout':'Newcomer';
}
export function durationLabel(seconds){
  const s=integer(seconds),h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60;
  return (h?h+'h ':'')+String(m).padStart(2,'0')+'m '+String(r).padStart(2,'0')+'s';
}
export function distanceLabel(distance){
  return distance>=1000?(distance/1000).toFixed(2)+' km':Math.round(number(distance))+' m';
}
export function bestScoreFrom(storage){
  try{return integer(Number(storage.getItem(BEST_KEY)))}catch{return 0}
}
export function saveBestScore(storage,score,sessionBest=0){
  const previous=Math.max(bestScoreFrom(storage),integer(sessionBest)),best=Math.max(previous,integer(score));
  let saved=true;
  try{storage.setItem(BEST_KEY,String(best))}catch{saved=false}
  return {best,previous,record:best>previous,saved};
}
// All values are captured at the result event. Inherited checkpoint weapons
// do not score again. No survival bonus for idling in a safe area.
export function buildReport(attempt,stats,result='death',ending=null){
  const victory=result==='victory'&&Object.prototype.hasOwnProperty.call(ENDINGS,ending);
  const home=result==='home';
  const type=victory?'victory':home?'home':'death';
  const visits=WORLD_ZONES.filter(z=>attempt.visited.has(z.id)).map(z=>z.name);
  const goals=Object.keys(GOALS).filter(id=>attempt.goals.has(id));
  const goalPoints=goals.reduce((n,id)=>n+(id==='home'?300:100),0);
  const combatScore=integer(stats.score),explorePoints=visits.length*50;
  const score=integer(combatScore+explorePoints+goalPoints);
  const attacks=integer(stats.shots),hits=Math.min(attacks,integer(stats.hitShots));
  const byType=Object.fromEntries(TYPES.map(k=>[k,integer(attempt.kills[k])]));
  const kills=Object.values(byType).reduce((a,b)=>a+b,0);
  return {
    type,title:victory?'STORY COMPLETE':home?'HOME REACHED':attempt.cause==='Family overrun'?'FAMILY LOST':'YOU DIED',
    malayalam:victory?'കഥ പൂർത്തിയായി':home?'വീട്ടിലെത്തി':'യാത്ര അവസാനിച്ചു',
    reason:victory?ENDINGS[ending]:home?'Reached the safe home compound':attempt.cause||'Overrun by the infected',
    name:String(stats.name||'Guest').trim().slice(0,48)||'Guest',
    location:String(stats.location||'Kerala').slice(0,70),health:displayHealth(stats.hp??(type==='death'?0:100)),
    seconds:integer(attempt.seconds),distance:number(attempt.distance),visits,
    goals:goals.map(id=>GOALS[id]),goalTotal:Object.keys(GOALS).length,byType,kills,
    headshots:Math.min(kills,integer(stats.headshots)),attacks,hits,accuracy:attacks?Math.round(hits/attacks*100):null,
    score,combatScore,explorePoints,goalPoints,rank:rankForScore(score)
  };
}
export function resultText(r){
  return ['DEAD ZONE — '+r.title, r.name+' · '+r.reason+' · '+r.location+' · HP '+r.health+'%',
    r.score+' points | '+r.rank+' | Best: '+r.best,
    'Survived '+durationLabel(r.seconds)+' | Walked '+distanceLabel(r.distance),
    'Kills '+r.kills+' (Walker '+r.byType.walker+', Runner '+r.byType.runner+', Brute '+r.byType.tank+', Boss '+r.byType.boss+', Spitter '+r.byType.spitter+', Screamer '+r.byType.screamer+', Crawler '+r.byType.crawler+')',
    'Headshot kills '+r.headshots+' | Hit accuracy '+(r.accuracy===null?'—':r.accuracy+'%')+' ('+r.hits+'/'+r.attacks+' attacks)',
    'Areas '+r.visits.length+' | Guide objectives '+r.goals.length+'/'+r.goalTotal,
    'Play: https://sharonmathew023-blip.github.io/Game/'].join('\n');
}
// One little canvas, drawn only when the share card is opened. Image export
// is independent of WebGL readback, browser permissions and network availability.
export function drawSurvivalCard(ctx,r,W=900,H=1200){
  const success=r.type!=='death',accent=success?'#9ce2ba':'#ff7c69',cream='#fff5e1',muted='#a5b9b4';
  const gradient=ctx.createLinearGradient(0,0,W,H);
  gradient.addColorStop(0,success?'#18382f':'#381e20');gradient.addColorStop(.52,'#0b1416');gradient.addColorStop(1,'#111c20');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='#ffffff25';ctx.lineWidth=2;ctx.strokeRect(28,28,W-56,H-56);
  ctx.fillStyle=accent;ctx.fillRect(60,66,86,7);
  ctx.textAlign='left';ctx.textBaseline='alphabetic';
  function text(value,x,y,size,color=cream,weight=700,width=W-x-60){
    ctx.font=weight+' '+size+'px Arial, "DZ Malayalam", sans-serif';ctx.fillStyle=color;ctx.fillText(String(value),x,y,width);
  }
  text('DEAD ZONE  /  SURVIVAL REPORT',60,114,26,muted);
  text(r.title,60,224,78,accent,900);
  text(r.reason,60,270,31,cream);
  text(r.name+'  ·  '+r.location+'  ·  HP '+r.health+'%',60,317,27,muted);
  text('SCORE',60,397,24,muted);
  text(r.score.toLocaleString('en-IN'),60,520,123,cream,900,470);
  text(r.rank.toUpperCase(),560,409,36,accent,900,280);
  text('BEST '+r.best.toLocaleString('en-IN'),560,449,24,muted,700,280);
  ctx.strokeStyle='#ffffff30';ctx.beginPath();ctx.moveTo(60,552);ctx.lineTo(W-60,552);ctx.stroke();
  const cells=[['SURVIVED',durationLabel(r.seconds)],['WALKED',distanceLabel(r.distance)],['INFECTED KILLED',r.kills],['HEADSHOT KILLS',r.headshots],['AREAS VISITED',r.visits.length],['HIT ACCURACY',r.accuracy===null?'—':r.accuracy+'%'],['GUIDE OBJECTIVES',r.goals.length+'/'+r.goalTotal],['HITS / ATTACKS',r.hits+'/'+r.attacks]];
  cells.forEach(([label,value],i)=>{
    const x=60+(i%2)*405,y=598+Math.floor(i/2)*103;
    text(label,x,y,20,muted);text(value,x,y+46,39,cream,800,370);
  });
  text('WALKER  '+r.byType.walker+'     RUNNER  '+r.byType.runner+'     BRUTE  '+r.byType.tank+'     BOSS  '+r.byType.boss,60,1044,24,accent);
  text('SPITTER  '+r.byType.spitter+'     SCREAMER  '+r.byType.screamer+'     CRAWLER  '+r.byType.crawler,60,1080,23,accent);
  text('Personal best · Stored on this device',60,1110,23,muted);
  text('sharonmathew023-blip.github.io/Game/',60,1147,21,cream);
}
