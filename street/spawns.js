import {clamp} from './geometry.js?v=dz6';

export const profiles={
  walker:{hp:3,speed:.85,size:1,damage:12},
  runner:{hp:2,speed:2.25,size:.94,damage:8},
  tank:{hp:10,speed:.59,size:1.23,damage:22},
  spitter:{hp:3,speed:.72,size:1.04,damage:11},
  screamer:{hp:4,speed:.82,size:1.06,damage:7},
  crawler:{hp:2,speed:.65,size:.95,damage:6},
  boss:{hp:38,speed:.5,size:1.58,damage:26}
};

// Keep the first line in view. Reinforcements alternate cover, flanks,
// and a position behind the actual heading, not a fixed end of the street.
export function entry(serial,player,yaw,obstacles,horde,random=Math.random,bounds=null){
  const away=([x,z])=>Math.hypot(x-player.x,z-player.z)>7&&
    horde.every(a=>a.hp<=0||Math.hypot(x-a.mesh.position.x,z-a.mesh.position.z)>1.5);
  const choose=points=>{
    const valid=points.filter(away);
    return valid[Math.floor(random()*valid.length)];
  };
  if(bounds)for(let i=0;i<40;i++){
    const a=random()*Math.PI*2,d=10+random()*11;
    const x=clamp(player.x+Math.sin(a)*d,bounds.xMin+.5,bounds.xMax-.5);
    const z=clamp(player.z+Math.cos(a)*d,bounds.zMin+.5,bounds.zMax-.5);
    if(away([x,z]))return [x,z,'street'];
  }
  const mid=clamp(player.z-16,-40,12);
  if(serial%4===0){
    const option=choose([-17.6,-6.5,4.5].flatMap(z=>[[-9,z],[9,z]]));
    if(option)return [...option,'alley'];
  }
  if(serial%4===1){
    const option=choose(obstacles.filter(o=>o.d>2).map(o=>[o.x,o.z+Math.sign(o.z-player.z)*3.15]));
    if(option)return [...option,'car'];
  }
  if(serial%4===2){
    const dx=Math.sin(yaw),dz=Math.cos(yaw);
    const behind=choose(Array.from({length:16},(_,i)=>{
      const x=clamp(player.x+dx*10+(random()-.5)*6,-4.65,4.65);
      const z=clamp(player.z+dz*11+(i%2?1:-1)*random()*9,-40,16);
      return [x,z];
    }).filter(([x,z])=>(x-player.x)*dx+(z-player.z)*dz>3));
    if(behind)return [...behind,'rear'];
  }
  return [random()*3-1.5,mid-random()*4,'street'];
}

// The story clock, not brightness, governs outdoor infection. A daylight
// lighting override is also safe; a night preview cannot override story dawn.
export function outdoorThreats(phase,lighting='story',hour=0){
  if(phase!=='sunset'&&phase!=='night')return false;
  return lighting!=='day'&&!(lighting==='realtime'&&hour>=4.5&&hour<18);
}

// Prefer clear, hidden exits at existing buildings, buses and tree cover.
export function shelterEntry(player,yaw,bounds,nav,horde,safe,features,trees,random=Math.random,accept=()=>true,encounter=false){
  const radius={house:6.5,school:9,bus:6,forest:2.8};
  const nearby=[...features.filter(f=>f.id in radius),...trees.map(t=>({id:'forest',x:t.x,z:t.z}))]
    .filter(f=>Math.hypot(f.x-player.x,f.z-player.z)<28);
  const cover=(x,z)=>nearby.find(f=>Math.hypot(x-f.x,z-f.z)<radius[f.id]);
  const spot=localEntry(player,yaw,bounds,nav,horde,safe,random,(x,z)=>accept(x,z)&&!!cover(x,z),encounter);
  if(spot){spot[2]=cover(spot[0],spot[1]).id;return spot}
  return localEntry(player,yaw,bounds,nav,horde,safe,random,accept,encounter);
}

// Local population rather than fixed encounters. No spawn in the camera's
// forward half-plane unless solid geometry actually obstructs the sightline.
export function worldPopulation(zone,quality){
  const desired={busstand:5,town:9,village:6,pharmacy:5,school:6,petrol:5,paddy:6,junction:6}[zone]||5;
  const caps=[6,14,40];
  const q=Math.max(0,Math.min(2,quality|0));
  // High quality targets 40 active zombies for the performance check.
  if(q===2)return Math.max(desired,40);
  return Math.min(desired,caps[q]);
}
export function hiddenFromPlayer(x,z,player,yaw,clear){
  const dx=x-player.x,dz=z-player.z,d=Math.hypot(dx,dz);
  return d>0&&(dx*Math.sin(yaw)+dz*Math.cos(yaw)>=-d*.08||!clear(player.x,player.z,x,z));
}
export function localEntry(player,yaw,bounds,nav,horde,safe,random=Math.random,accept=()=>true,encounter=false){
  let fallback=null;
  for(let i=0;i<56;i++){
    const angle=random()*Math.PI*2,d=encounter?8.5+random()*3.5:10+random()*8,x=player.x+Math.sin(angle)*d,z=player.z+Math.cos(angle)*d;
    if(x<bounds.xMin+1||x>bounds.xMax-1||z<bounds.zMin+1||z>bounds.zMax-1||safe(x,z)||!accept(x,z)||!nav.clear(x,z))continue;
    // Stay outside even the wide landscape view, not just behind a thin collider.
    if(!hiddenFromPlayer(x,z,player,yaw,nav.clear))continue;
    // A collision footprint may be a tree or a low prop, not visual cover.
    // Do not materialize inside the actual forward view, even behind it.
    if((x-player.x)*Math.sin(yaw)+(z-player.z)*Math.cos(yaw)<d*(encounter?.05:-.08))continue;
    if(nav.distance(x,z)<0&&!nav.clear(x,z,player.x,player.z))continue;
    if(horde.some(a=>a.hp>0&&Math.hypot(x-a.mesh.position.x,z-a.mesh.position.z)<2))continue;
    const spot=[x,z,'local'];
    if(!encounter||nav.clear(player.x,player.z,x,z))return spot;
    fallback??=spot;
  }
  return encounter==='direct'?null:fallback;
}

// Required encounter roster once per area per run; then use weighted reinforcements.
// Exact weights are exposed for the audit and deterministic regression tests.
export const ENCOUNTERS={
  busstand:['walker','runner','tank','crawler','walker'],
  town:['walker','runner','tank','spitter','screamer','crawler'],
  pharmacy:['spitter','walker','crawler','runner','screamer'],
  village:['walker','crawler','runner','tank','walker','crawler'],
  school:['screamer','walker','runner','crawler','tank','walker'],
  petrol:['spitter','tank','runner','walker','crawler'],
  paddy:['crawler','walker','runner','spitter','tank','walker'],
  junction:['screamer','walker','runner','tank','crawler','walker']
};
export const SPAWN_WEIGHTS={
  busstand:{walker:45,runner:23,tank:14,crawler:18},
  town:{walker:25,runner:20,tank:15,spitter:15,screamer:13,crawler:12},
  pharmacy:{walker:23,runner:17,tank:8,spitter:30,screamer:10,crawler:12},
  village:{walker:40,runner:20,tank:12,crawler:23,spitter:5},
  school:{walker:25,runner:19,tank:12,screamer:27,crawler:17},
  petrol:{walker:25,runner:18,tank:20,spitter:25,crawler:12},
  paddy:{walker:25,runner:18,tank:10,spitter:13,crawler:34},
  junction:{walker:30,runner:20,tank:14,screamer:24,crawler:12}
};
export function weightedKind(zone,random=Math.random,available=()=>true){
  const weights=SPAWN_WEIGHTS[zone]||SPAWN_WEIGHTS.village;
  const kinds=Object.keys(weights).filter(available),total=kinds.reduce((n,k)=>n+weights[k],0);
  if(!total)return null;
  let sample=random()*total;
  for(const k of kinds){sample-=weights[k];if(sample<0)return k}
  return kinds[kinds.length-1];
}
export function encounterDirector(){
  const rosters=new Map();let pending=[],zone=null;
  return {
    reset(){rosters.clear();pending=[];zone=null},
    enter(id){if(id===zone)return false;zone=id;let roster=rosters.get(id);if(!roster){roster=[...(ENCOUNTERS[id]||ENCOUNTERS.village)];rosters.set(id,roster)}pending=roster;return pending.length>0},
    get zone(){return zone},get pending(){return pending.length},get required(){return pending[0]||null},
    next(available,random=Math.random){return pending.length?(available(pending[0])?pending[0]:null):weightedKind(zone,random,available)},
    spawned(kind){if(pending[0]===kind)pending.shift()}
  };
}
