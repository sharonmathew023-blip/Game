// Shared procedural room layout, collision and stair elevations. The upper
// floors get tiny local nav grids only when visited; the street grid stays 2D.
export const STOREY=2.85;
export const BUILDING_SITES=[
  {id:'school',name:'Government School',ml:'സർക്കാർ സ്കൂൾ',kind:'school',x:-34,z:-48,w:8,d:11,side:1,levels:2},
  {id:'panchayat',name:'Panchayat Office',ml:'പഞ്ചായത്ത് ഓഫീസ്',kind:'panchayat',x:34,z:-80,w:8.8,d:11,side:1,levels:2},
  {id:'big-house',name:'Large Village House',ml:'വലിയ വീട്',kind:'house',x:24,z:15,w:8.6,d:10,side:1,levels:2},
  {id:'fish-shed',name:'Fish Shed',ml:'മീൻ കട',kind:'fish',x:-33,z:-9,w:5.6,d:5,side:-1,levels:1},
  {id:'boat-shed',name:'Boat Shed',ml:'വള്ളപ്പുര',kind:'boat',x:34,z:10,w:6,d:5.8,side:1,levels:1}
];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function roomContains(room,x,z,inset=.22){
  return !!room&&x>room.x-room.w/2+inset&&x<room.x+room.w/2-inset&&z>room.z-room.d/2+inset&&z<room.z+room.d/2-inset;
}
export function roomAt(rooms,x,z,inset=.22){return rooms?.find(r=>roomContains(r,x,z,inset))||null}
// Ground-floor loot container sits against the entrance-side wall near the front.
export function lootSpot(room){
  if(!room)return null;
  const side=room.side||1;
  return {x:room.x-side*(room.w/2-.52),z:room.z+room.d*.18,floor:0,y:0,w:.42,d:.74,h:.88};
}
export function stairFor(room,floor){
  if(!room||floor<0||floor>=room.levels)return null;
  const start=room.x-room.w/2+1.05,end=room.x+room.w/2-1.05;
  return {floor,start,end,z:room.z+(floor%2===0?-1:1)*(room.d/2-1.58),half:.94};
}
export function onStair(stair,x,z){
  return !!stair&&x>=stair.start&&x<=stair.end&&Math.abs(z-stair.z)<stair.half;
}
// One continuous ramp underneath the visual stair treads. At the landings
// the next floor's collision grid takes over. Both flights are reversible.
export function buildingElevation(room,floor,x,z){
  floor=clamp(floor|0,0,room.levels===1?0:room.levels);
  if(room.levels===1)return {floor:0,height:0};
  const ascending=stairFor(room,floor),descending=stairFor(room,floor-1);
  for(const stair of [ascending,descending]){
    if(!stair||Math.abs(z-stair.z)>=stair.half)continue;
    if(onStair(stair,x,z))return {floor,height:STOREY*(stair.floor+clamp((x-stair.start)/(stair.end-stair.start),0,1))};
  }
  return {floor,height:STOREY*floor};
}
export function advanceFloor(room,floor,from,to){
  if(!room||room.levels===1)return {floor:0,height:0};
  const up=stairFor(room,floor),down=stairFor(room,floor-1);
  if(up&&from.x<up.end&&to.x>=up.end&&Math.abs(to.z-up.z)<up.half)floor++;
  else if(down&&from.x>down.start&&to.x<=down.start&&Math.abs(to.z-down.z)<down.half)floor--;
  return buildingElevation(room,floor,to.x,to.z);
}
export function indoorActorAllowed(room,actor,player,height=0){
  return !!room&&height<.55&&roomContains(room,actor.x,actor.z,.46)&&roomContains(room,player.x,player.z,.35);
}
