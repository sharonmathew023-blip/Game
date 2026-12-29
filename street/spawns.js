import {clamp} from './geometry.js?v=dz6';

export const profiles={
  walker:{hp:3,speed:.85,size:1,damage:15},
  runner:{hp:2,speed:2.25,size:.94,damage:10},
  tank:{hp:10,speed:.59,size:1.23,damage:27},
  boss:{hp:38,speed:.5,size:1.58,damage:32}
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

// Local population rather than fixed encounters. No spawn in the camera's
// forward half-plane unless solid geometry actually obstructs the sightline.
export function worldPopulation(zone,quality){
  const desired={busstand:5,town:9,village:6,pharmacy:5,school:6,petrol:5,paddy:6,junction:6}[zone]||5;
  return Math.min(desired,[6,10,14][Math.max(0,Math.min(2,quality|0))]);
}
export function hiddenFromPlayer(x,z,player,yaw,clear){
  const dx=x-player.x,dz=z-player.z,d=Math.hypot(dx,dz);
  return d>0&&(dx*Math.sin(yaw)+dz*Math.cos(yaw)>=-d*.08||!clear(player.x,player.z,x,z));
}
export function localEntry(player,yaw,bounds,nav,horde,safe,random=Math.random){
  for(let i=0;i<36;i++){
    const angle=random()*Math.PI*2,d=10+random()*8,x=player.x+Math.sin(angle)*d,z=player.z+Math.cos(angle)*d;
    if(x<bounds.xMin+1||x>bounds.xMax-1||z<bounds.zMin+1||z>bounds.zMax-1||safe(x,z)||!nav.clear(x,z))continue;
    // Stay outside even the wide landscape view, not just behind a thin collider.
    if((x-player.x)*Math.sin(yaw)+(z-player.z)*Math.cos(yaw)<-d*.08)continue;
    if(nav.distance(x,z)<0&&!nav.clear(x,z,player.x,player.z))continue;
    if(horde.some(a=>a.hp>0&&Math.hypot(x-a.mesh.position.x,z-a.mesh.position.z)<2))continue;
    return [x,z,'local'];
  }
  return null;
}
