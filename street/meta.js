// Ranks, achievements, gun skins, daily challenge and the share card.
// Everything here is plain data and pure functions so it can be tested in Node.

export const RANKS=[
  {xp:0,name:'Chaya Boy'},
  {xp:250,name:'Tea Kadai Helper'},
  {xp:650,name:'Auto Driver'},
  {xp:1200,name:'Bus Conductor'},
  {xp:2000,name:'Paddy Farmer'},
  {xp:3000,name:'Fisherman'},
  {xp:4200,name:'Tea Plucker'},
  {xp:5800,name:'Village Watchman'},
  {xp:7800,name:'Theyyam Artist'},
  {xp:10000,name:'Nattile Hero'}
];

export function rankFor(xp){
  const value=Math.max(0,Math.floor(Number(xp)||0));
  let level=0;
  for(let i=0;i<RANKS.length;i++)if(value>=RANKS[i].xp)level=i;
  const rank=RANKS[level],next=RANKS[level+1]||null;
  const floor=rank.xp,ceil=next?next.xp:rank.xp;
  const progress=next?Math.min(1,Math.max(0,(value-floor)/(ceil-floor))):1;
  return {
    level:level+1,name:rank.name,xp:value,floor,nextXp:next?next.xp:null,
    nextName:next?next.name:null,progress
  };
}

// XP for one finished run. More kills, waves, score and stars give more XP.
export function xpForRun(run){
  if(!run)return 0;
  const kills=Math.max(0,run.kills|0),wave=Math.max(0,run.wave|0);
  const score=Math.max(0,run.score|0),stars=Math.min(3,Math.max(0,run.stars|0));
  let xp=kills*8+wave*20+Math.floor(score/25)+stars*60;
  if(run.mode==='daily')xp+=40;
  if(run.bossKills>0)xp+=150;
  return Math.floor(xp);
}

export const ACHIEVEMENTS=[
  {id:'first_run',name:'First Night',desc:'Finish one run',check:(p,e)=>p.runs>=1},
  {id:'kills_100',name:'Street Sweeper',desc:'100 total kills',check:(p,e)=>p.totalKills>=100},
  {id:'wave_5',name:'Wave Five',desc:'Reach wave 5 in one run',check:(p,e)=>(e.wave||0)>=5},
  {id:'wave_10',name:'Monsoon Regular',desc:'Reach wave 10 in one run',check:(p,e)=>(e.wave||0)>=10},
  {id:'boss_down',name:'Heavyweight',desc:'Kill a boss',check:(p,e)=>(e.bossKills||0)>=1},
  {id:'level_5',name:'Village Hero',desc:'Clear 5 levels',check:p=>Object.values(p.stars||{}).filter(s=>s>0).length>=5},
  {id:'stars_30',name:'Star Collector',desc:'Earn 30 stars',check:p=>Object.values(p.stars||{}).reduce((a,b)=>a+(b|0),0)>=30},
  {id:'level_all',name:'Kerala Cleared',desc:'Clear all 20 levels',check:p=>{for(let i=1;i<=20;i++)if(!(p.stars[i]>0))return false;return true}},
  {id:'score_5000',name:'Point Maker',desc:'Score 5000 in one run',check:(p,e)=>(e.score||0)>=5000},
  {id:'daily_done',name:'Daily Dose',desc:'Beat today\'s daily target',check:(p,e)=>!!e.dailyDone}
];

export function achievementList(profile){
  const done=profile.achievements||{};
  return ACHIEVEMENTS.map(a=>({id:a.id,name:a.name,desc:a.desc,unlocked:!!done[a.id]}));
}
export function unlockAchievements(profile,ev){
  if(!profile)return [];
  if(!profile.achievements||typeof profile.achievements!=='object')profile.achievements={};
  const fresh=[];
  for(const a of ACHIEVEMENTS){
    if(profile.achievements[a.id])continue;
    let ok=false;
    try{ok=!!a.check(profile,ev||{})}catch{ok=false}
    if(ok){profile.achievements[a.id]=1;fresh.push({id:a.id,name:a.name,desc:a.desc})}
  }
  return fresh;
}

// Gun skins unlock with XP rank. They tint the gun in the first-person view.
export const GUN_SKINS=[
  {id:'default',name:'Gunmetal',xp:0,tint:0xffffff,swatch:'#c9d2cf'},
  {id:'laterite',name:'Laterite',xp:250,tint:0xd98a66,swatch:'#b5532d'},
  {id:'teak',name:'Teak',xp:650,tint:0xd8b27a,swatch:'#8a5a2b'},
  {id:'brass',name:'Brass',xp:1200,tint:0xf0d58a,swatch:'#d8a23a'},
  {id:'monsoon',name:'Monsoon',xp:2000,tint:0x8fd4cc,swatch:'#3f8f8a'},
  {id:'ember',name:'Ember',xp:3000,tint:0xff9a7a,swatch:'#e2572f'}
];
export function skinsFor(xp){
  const value=Math.max(0,Number(xp)||0);
  return GUN_SKINS.map(s=>({...s,unlocked:value>=s.xp}));
}
export function selectSkin(profile,id){
  const skin=GUN_SKINS.find(s=>s.id===id);
  if(!skin||(profile.xp||0)<skin.xp)return false;
  profile.selectedSkin=id;
  return true;
}
export function skinTint(id){
  const skin=GUN_SKINS.find(s=>s.id===id);
  return (skin||GUN_SKINS[0]).tint;
}

// Local calendar date, used as the daily challenge key.
export function todayKey(date=new Date()){
  const d=date instanceof Date?date:new Date(date);
  const y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),day=String(d.getDate()).padStart(2,'0');
  return y+'-'+m+'-'+day;
}
function hash(text){
  let h=2166136261;
  for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619)}
  return h>>>0;
}
export const DAILY_AREAS=['village','paddy','backwaters','munnar'];
export const DAILY_BONUS=200;
export function dailyChallenge(dateKey){
  const key=/^\d{4}-\d{2}-\d{2}$/.test(String(dateKey||''))?dateKey:todayKey();
  const seed=hash('dz-daily-'+key);
  const area=DAILY_AREAS[seed%DAILY_AREAS.length];
  const target=2500+((seed>>>3)%6)*500;
  return {date:key,area,target,bonus:DAILY_BONUS,seed};
}
export function dailyDone(profile,daily){
  return !!(daily&&profile&&profile.daily&&profile.daily.date===daily.date&&profile.daily.best>=daily.target);
}
export function dailyBest(profile,daily){
  return daily&&profile&&profile.daily&&profile.daily.date===daily.date?profile.daily.best|0:0;
}

// Data shown on the shareable score card.
export function cardData(run){
  const r=run||{};
  const rank=rankFor(r.xp||0);
  const mode=r.mode==='level'?'LEVEL '+(r.levelId||1)+(r.stars>0?' CLEAR':' FAILED'):r.mode==='daily'?'DAILY CHALLENGE':'ENDLESS';
  return {
    nickname:String(r.nickname||'Guest').slice(0,16),
    rank:rank.name,
    mode,
    area:String(r.areaName||r.area||'').toUpperCase(),
    score:Math.max(0,r.score|0),
    wave:Math.max(0,r.wave|0),
    kills:Math.max(0,r.kills|0),
    levelId:r.levelId?Math.max(1,Math.min(20,Math.floor(r.levelId))):0,
    stars:Math.min(3,Math.max(0,r.stars|0)),
    date:String(r.date||todayKey())
  };
}

// Draw the share card on a 2D canvas (900 x 1200, scaled by CSS).
export function drawCard(ctx,data,W=900,H=1200){
  const d=cardData(data);
  const gold='#ffb45d',cream='#fff6e4',muted='#9eaaa4';
  ctx.fillStyle='#071313';ctx.fillRect(0,0,W,H);
  ctx.strokeStyle=gold;ctx.lineWidth=8;ctx.strokeRect(24,24,W-48,H-48);
  ctx.fillStyle=gold;ctx.fillRect(64,88,120,14);
  ctx.textAlign='left';ctx.textBaseline='alphabetic';
  ctx.fillStyle=cream;ctx.font='900 38px Arial';ctx.fillText('DEAD ZONE',64,166);
  ctx.fillStyle=gold;ctx.font='700 22px monospace';ctx.fillText('KERALA MONSOON',64,204);
  ctx.fillStyle=muted;ctx.font='700 20px monospace';ctx.fillText(d.mode+'  ·  '+d.area,64,252);
  ctx.fillStyle=cream;ctx.font='900 74px Arial';ctx.fillText(d.nickname,64,380);
  ctx.fillStyle=gold;ctx.font='700 26px monospace';ctx.fillText('RANK  '+d.rank.toUpperCase(),64,428);
  ctx.strokeStyle='#ffffff26';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(64,470);ctx.lineTo(W-64,470);ctx.stroke();
  ctx.fillStyle=muted;ctx.font='700 24px monospace';ctx.fillText('SCORE',64,548);
  ctx.fillStyle=gold;ctx.font='900 150px Arial';ctx.fillText(String(d.score),64,690);
  const cols=[['WAVE',String(d.wave)],['KILLS',String(d.kills)],['STARS','★'.repeat(d.stars)+'☆'.repeat(3-d.stars)]];
  cols.forEach(([label,value],i)=>{
    const x=64+i*((W-128)/3);
    ctx.fillStyle=muted;ctx.font='700 20px monospace';ctx.fillText(label,x,800);
    ctx.fillStyle=cream;ctx.font='900 46px Arial';ctx.fillText(value,x,852);
  });
  ctx.strokeStyle='#ffffff26';ctx.beginPath();ctx.moveTo(64,910);ctx.lineTo(W-64,910);ctx.stroke();
  ctx.fillStyle=muted;ctx.font='700 22px monospace';ctx.fillText(d.date,64,968);
  ctx.fillStyle=cream;ctx.font='700 26px monospace';ctx.fillText('Can you beat my score?',64,1058);
  ctx.fillStyle=gold;ctx.font='700 20px monospace';ctx.fillText('KERALA MONSOON · DEAD ZONE',64,1120);
  return d;
}
