import {AREA_ORDER} from './kerala.js?v=dz62';

// 20 levels: five per area. Each level adds one wave, so the fifth level of
// every area ends on wave 5 and brings the boss.
export const LEVELS_PER_AREA=5;
export const LEVEL_AREA_ORDER=AREA_ORDER.slice();
export const TOTAL_LEVELS=LEVEL_AREA_ORDER.length*LEVELS_PER_AREA;
export const STARS_KEY='dz-level-stars';

export function wavesForLevel(id){
  return ((Math.max(1,id)-1)%LEVELS_PER_AREA)+1;
}
export function isBossLevel(id){
  return id>0&&id%LEVELS_PER_AREA===0;
}

const TABLE={
  village:[
    ['Tea Stall Stand',{type:'time',value:35},{type:'accuracy',value:40}],
    ['Junction Jitters',{type:'headshots',value:2},{type:'hp',value:60}],
    ['Auto Stand',{type:'time',value:80},{type:'accuracy',value:45}],
    ['Bus Stop Siege',{type:'headshots',value:5},{type:'hp',value:50}],
    ['Junction Boss',{type:'time',value:140},{type:'hp',value:40}]
  ],
  paddy:[
    ['Mud Bund',{type:'time',value:35},{type:'accuracy',value:40}],
    ['Pump House',{type:'headshots',value:2},{type:'hp',value:60}],
    ['Coconut Row',{type:'time',value:85},{type:'accuracy',value:45}],
    ['Sluice Gate',{type:'headshots',value:5},{type:'hp',value:50}],
    ['Bund Boss',{type:'time',value:150},{type:'hp',value:40}]
  ],
  backwaters:[
    ['Jetty Landing',{type:'time',value:35},{type:'accuracy',value:40}],
    ['Houseboat Horror',{type:'headshots',value:2},{type:'hp',value:60}],
    ['Canoe Cover',{type:'time',value:85},{type:'accuracy',value:45}],
    ['Net Rack',{type:'headshots',value:5},{type:'hp',value:50}],
    ['Backwater Boss',{type:'time',value:150},{type:'hp',value:40}]
  ],
  munnar:[
    ['Mist Road',{type:'time',value:35},{type:'accuracy',value:40}],
    ['Tin Shed',{type:'headshots',value:2},{type:'hp',value:60}],
    ['Tea Terrace',{type:'time',value:90},{type:'accuracy',value:45}],
    ['Estate Bungalow',{type:'headshots',value:5},{type:'hp',value:50}],
    ['Munnar Boss',{type:'time',value:160},{type:'hp',value:40}]
  ]
};

export const LEVELS=[];
for(const area of LEVEL_AREA_ORDER){
  TABLE[area].forEach(([name,two,three],i)=>{
    const id=LEVELS.length+1;
    LEVELS.push({
      id,area,index:i+1,waves:wavesForLevel(id),boss:isBossLevel(id),
      name,two,three
    });
  });
}

export function levelFor(id){
  return LEVELS[id-1]||null;
}
export function levelsForArea(area){
  return LEVELS.filter(l=>l.area===area);
}

export function goalText(goal){
  if(!goal)return '';
  switch(goal.type){
    case 'time':return 'Finish in '+goal.value+'s';
    case 'headshots':return goal.value+' headshots';
    case 'accuracy':return 'Accuracy '+goal.value+'%+';
    case 'hp':return 'Finish with '+goal.value+'+ HP';
    case 'kills':return goal.value+'+ kills';
    case 'score':return goal.value+'+ score';
    default:return '';
  }
}

// A star is only awarded for a cleared level. Two bonus goals give 2 or 3 stars.
export function goalMet(goal,result){
  if(!goal||!result||!result.cleared)return false;
  const n=Number(result[goal.type]);
  if(!Number.isFinite(n))return false;
  return goal.type==='time'?n<=goal.value:n>=goal.value;
}
export function starsFor(level,result){
  if(!level||!result||!result.cleared)return 0;
  const two=goalMet(level.two,result),three=goalMet(level.three,result);
  if(two&&three)return 3;
  if(two||three)return 2;
  return 1;
}

export function emptyStars(){
  const out={};
  for(let i=1;i<=TOTAL_LEVELS;i++)out[i]=0;
  return out;
}
export function cleanStars(raw){
  const out=emptyStars();
  if(!raw||typeof raw!=='object')return out;
  for(let i=1;i<=TOTAL_LEVELS;i++){
    const n=Number(raw[i]);
    out[i]=Number.isFinite(n)?Math.min(3,Math.max(0,Math.floor(n))):0;
  }
  return out;
}
export function starsFrom(storage){
  try{return cleanStars(JSON.parse(storage.getItem(STARS_KEY)||'{}'))}catch{return emptyStars()}
}
export function saveStars(storage,stars){
  try{storage.setItem(STARS_KEY,JSON.stringify(cleanStars(stars)))}catch{}
}
export function totalStars(stars){
  return Object.values(stars).reduce((a,b)=>a+(b|0),0);
}
export function recordStars(stars,id,earned){
  if(!stars||id<1||id>TOTAL_LEVELS)return false;
  const value=Math.min(3,Math.max(0,earned|0));
  if(value<=(stars[id]||0))return false;
  stars[id]=value;
  return true;
}
export function levelUnlocked(stars,id){
  if(id<1||id>TOTAL_LEVELS)return false;
  return id===1||(stars[id-1]||0)>=1;
}
export function bestLevelResult(previous,next){
  if(!next||!next.cleared)return previous||null;
  if(!previous)return next;
  return {
    ...next,
    stars:Math.max(previous.stars||0,next.stars||0),
    score:Math.max(previous.score||0,next.score||0),
    time:Math.min(previous.time||Infinity,next.time)
  };
}
