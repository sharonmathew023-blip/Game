import {emptyStars,cleanStars,levelUnlocked,levelFor,TOTAL_LEVELS,LEVELS_PER_AREA} from './levels.js?v=dz67';
import {AREA_ORDER} from './kerala.js?v=dz62';

// One saved profile per phone. Bad or blocked storage never breaks the game.
export {levelUnlocked} from './levels.js?v=dz67';
export const PROFILE_KEY='dz-profile-v2';
export const NICK_MAX=16;

export function defaultProfile(){
  return {
    nickname:'',bestScore:0,bestWave:0,bestKills:0,totalKills:0,runs:0,xp:0,
    stars:emptyStars(),
    skins:['default'],selectedSkin:'default',
    achievements:{},
    daily:{date:'',best:0,played:0}
  };
}

export function cleanNickname(name){
  let out=String(name==null?'':name)
    .replace(/[\u0000-\u001f\u007f<>]/g,'')
    .replace(/\s+/g,' ')
    .trim()
    .slice(0,NICK_MAX);
  return out||'Guest';
}

function count(value,max){
  const n=Number(value);
  return Number.isFinite(n)?Math.min(max,Math.max(0,Math.floor(n))):0;
}

export function cleanProfile(raw){
  const base=defaultProfile();
  if(!raw||typeof raw!=='object')return base;
  base.nickname=raw.nickname?cleanNickname(raw.nickname):'';
  base.bestScore=count(raw.bestScore,1e9);
  base.xp=count(raw.xp,1e9);
  base.bestWave=count(raw.bestWave,9999);
  base.bestKills=count(raw.bestKills,999999);
  base.totalKills=count(raw.totalKills,1e9);
  base.runs=count(raw.runs,1e7);
  base.stars=cleanStars(raw.stars);
  if(Array.isArray(raw.skins)){
    const skins=[...new Set(raw.skins.filter(s=>typeof s==='string'&&s.length<24))];
    if(!skins.includes('default'))skins.unshift('default');
    base.skins=skins;
  }
  if(typeof raw.selectedSkin==='string'&&base.skins.includes(raw.selectedSkin))base.selectedSkin=raw.selectedSkin;
  if(raw.achievements&&typeof raw.achievements==='object')base.achievements={...raw.achievements};
  if(raw.daily&&typeof raw.daily==='object'){
    base.daily={date:typeof raw.daily.date==='string'?raw.daily.date.slice(0,10):'',best:count(raw.daily.best,1e9),played:count(raw.daily.played,1e6)};
  }
  return base;
}

export function profileFrom(storage){
  try{
    const raw=JSON.parse(storage.getItem(PROFILE_KEY)||'null');
    if(raw&&typeof raw==='object')return cleanProfile(raw);
    // Migrate older saves from earlier builds.
    const legacy=defaultProfile();
    const wave=parseInt(storage.getItem('dz-best-wave'),10);
    const kills=parseInt(storage.getItem('dz-best-kills'),10);
    if(Number.isFinite(wave))legacy.bestWave=count(wave,9999);
    if(Number.isFinite(kills))legacy.bestKills=count(kills,999999);
    try{legacy.stars=cleanStars(JSON.parse(storage.getItem('dz-level-stars')||'{}'))}catch{}
    return legacy;
  }catch{return defaultProfile()}
}

export function saveProfile(storage,profile){
  try{storage.setItem(PROFILE_KEY,JSON.stringify(cleanProfile(profile)))}catch{}
}

// Endless bests only move up. Returns true when the profile changed.
export function recordEndlessBest(profile,result){
  if(!profile||!result)return false;
  let changed=false;
  const score=count(result.score,1e9),wave=count(result.wave,9999),kills=count(result.kills,999999);
  if(score>profile.bestScore){profile.bestScore=score;changed=true}
  if(wave>profile.bestWave){profile.bestWave=wave;changed=true}
  if(kills>profile.bestKills){profile.bestKills=kills;changed=true}
  return changed;
}

// A cleared level records stars, score and kills. Stars never go down.
export function recordLevelClear(profile,result){
  if(!profile||!result)return {changed:false,newStars:0,bestStars:0};
  const id=count(result.levelId,999);
  const lv=levelFor(id);
  if(!lv)return {changed:false,newStars:0,bestStars:0};
  const earned=Math.min(3,Math.max(0,result.stars|0));
  const before=profile.stars[id]||0;
  let changed=false;
  if(earned>before){profile.stars[id]=earned;changed=true}
  const bestStars=Math.max(before,earned);
  const score=count(result.score,1e9),kills=count(result.kills,999999);
  if(score>profile.bestScore){profile.bestScore=score;changed=true}
  if(kills>profile.bestKills){profile.bestKills=kills;changed=true}
  const wave=count(result.wave||lv.waves,9999);
  if(wave>profile.bestWave){profile.bestWave=wave;changed=true}
  return {changed,newStars:Math.max(0,earned-before),bestStars};
}

export function firstLevelOfArea(area){
  const index=AREA_ORDER.indexOf(area);
  return index<0?null:index*LEVELS_PER_AREA+1;
}
export function unlockedAreas(profile){
  const out={};
  for(const area of AREA_ORDER){
    const first=firstLevelOfArea(area);
    out[area]=levelUnlocked(profile.stars,first);
  }
  return out;
}
export function totalStars(profile){
  return Object.values(profile.stars||{}).reduce((a,b)=>a+(b|0),0);
}
export function levelProgress(profile){
  let cleared=0;
  for(let i=1;i<=TOTAL_LEVELS;i++)if((profile.stars[i]||0)>0)cleared++;
  return {cleared,total:TOTAL_LEVELS,stars:totalStars(profile)};
}

// Device-only leaderboard. Cloud scores stay optional and never block this.
export const LOCAL_BOARD_KEY='dz-local-board-v1';
export function localBoardFrom(storage){
  try{
    const raw=JSON.parse(storage.getItem(LOCAL_BOARD_KEY)||'[]');
    return Array.isArray(raw)?raw.filter(r=>r&&typeof r==='object'&&typeof r.mode==='string'):[];
  }catch{return []}
}
export function recordLocalBoard(storage,entry){
  if(!entry||typeof entry.mode!=='string')return null;
  const rows=localBoardFrom(storage);
  rows.unshift({
    mode:entry.mode,nickname:cleanNickname(entry.nickname),score:count(entry.score,1e9),
    wave:count(entry.wave,9999),kills:count(entry.kills,999999),
    levelId:count(entry.levelId,999),stars:Math.min(3,count(entry.stars,3)),
    date:typeof entry.date==='string'?entry.date.slice(0,10):''
  });
  const kept=rows.slice(0,80);
  try{storage.setItem(LOCAL_BOARD_KEY,JSON.stringify(kept))}catch{}
  return kept[0];
}
export function localBoardRows(storage,mode,{dailyDate='',limit=20}={}){
  return localBoardFrom(storage)
    .filter(r=>r.mode===mode&&(mode!=='daily'||r.date===dailyDate))
    .sort((a,b)=>b.score-a.score||b.wave-a.wave||b.kills-a.kills)
    .slice(0,limit)
    .map((r,i)=>({...r,rank:i+1}));
}

// Merge a cloud save with the local phone save. Best results win on both sides.
export function mergeProfiles(local,remote){
  const a=cleanProfile(local),b=cleanProfile(remote),out=defaultProfile();
  out.nickname=a.nickname||b.nickname;
  out.bestScore=Math.max(a.bestScore,b.bestScore);
  out.bestWave=Math.max(a.bestWave,b.bestWave);
  out.bestKills=Math.max(a.bestKills,b.bestKills);
  out.totalKills=Math.max(a.totalKills,b.totalKills);
  out.runs=Math.max(a.runs,b.runs);
  out.xp=Math.max(a.xp,b.xp);
  for(let i=1;i<=TOTAL_LEVELS;i++)out.stars[i]=Math.max(a.stars[i]||0,b.stars[i]||0);
  out.skins=[...new Set(['default',...a.skins,...b.skins])];
  out.selectedSkin=out.skins.includes(a.selectedSkin)?a.selectedSkin:(out.skins.includes(b.selectedSkin)?b.selectedSkin:'default');
  out.achievements={...b.achievements,...a.achievements};
  if(a.daily.date>b.daily.date)out.daily={...a.daily};
  else if(b.daily.date>a.daily.date)out.daily={...b.daily};
  else out.daily={date:a.daily.date,best:Math.max(a.daily.best,b.daily.best),played:Math.max(a.daily.played,b.daily.played)};
  return out;
}
