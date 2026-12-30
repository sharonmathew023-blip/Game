// Searchable building loot: pure data and rules shared by the game, map and tests.
import * as T from '../vendor/three.module.min.js';
import {STOREY,roomContains,lootSpot} from './buildings.js?v=dz62';

export const SEARCH_RADIUS=1.78;

export const LOOT_ITEMS={
  medicine:{name:'Medicine',label:'MEDICINE',heal:40},
  bandage:{name:'Bandage',label:'BANDAGE',heal:25},
  food:{name:'Food',label:'FOOD'},
  water:{name:'Water',label:'WATER'},
  matches:{name:'Matches',label:'MATCHES'},
  battery:{name:'Battery',label:'BATTERY',battery:true},
  bag:{name:'Bag',label:'BAG'},
  clue:{name:'Clue',label:'CLUE'},
  fuel:{name:'Fuel',label:'FUEL'},
  rope:{name:'Rope',label:'ROPE'},
  'boat-parts':{name:'Boat Parts',label:'BOAT PARTS'},
  key:{name:'Boat Key',label:'KEY'},
  knife:{name:'Knife',label:'KNIFE'},
  'iron-rod':{name:'Iron Rod',label:'IRON ROD',weapon:'iron-rod'},
  pistol:{name:'Pistol',label:'PISTOL',weapon:'pistol'},
  rifle:{name:'Rifle',label:'RIFLE',weapon:'rifle'},
  ammo:{name:'Ammo',label:'AMMO',ammo:24},
  torch:{name:'Torch',label:'TORCH',battery:true}
};

const KIND_LOOT={
  pharmacy:['medicine','bandage'],
  shop:['food','water'],
  house:['food','matches','knife'],
  school:['battery','bag','clue'],
  boat:['fuel','rope','boat-parts','iron-rod'],
  panchayat:['key','pistol','rifle','ammo'],
  police:['key','pistol','rifle','ammo'],
  fish:['food','water']
};

// Extra logical items for named buildings, without changing the base kind list.
const ID_LOOT={
  stationery:['torch'],
  'ration-shop':['torch'],
  workshop:['iron-rod'],
  'large-village-house':['battery','torch']
};

export function lootForBuilding(building){
  if(!building)return [];
  const base=KIND_LOOT[building.kind]||KIND_LOOT.house;
  const extra=typeof building.id==='string'?(ID_LOOT[building.id]||[]):[];
  return [...new Set([...base,...extra])].filter(id=>LOOT_ITEMS[id]);
}

export function lootName(id){return LOOT_ITEMS[id]?.name||id}
export function lootLabel(id){return LOOT_ITEMS[id]?.label||String(id).toUpperCase()}

export function lootSummary(items){
  return (items||[]).map(lootName).join(', ');
}

// Saved shape: {searched:{[buildingId]:{searched:true,taken:[itemId]}}}
export function createLootState(raw){
  const state={searched:{}};
  if(!raw||typeof raw!=='object'||!raw.searched||typeof raw.searched!=='object')return state;
  for(const [id,entry] of Object.entries(raw.searched)){
    if(typeof id!=='string'||!id||!entry||entry.searched!==true)continue;
    const taken=Array.isArray(entry.taken)?entry.taken.filter(x=>typeof x==='string'&&LOOT_ITEMS[x]):[];
    state.searched[id]={searched:true,taken:[...new Set(taken)]};
  }
  return state;
}

export function isLootSearched(state,id){
  return !!state?.searched?.[id]?.searched;
}

export function searchLoot(state,building){
  if(!state||!building?.id)return {ok:false,already:false,found:[]};
  if(isLootSearched(state,building.id))return {ok:false,already:true,found:[]};
  const found=lootForBuilding(building);
  state.searched[building.id]={searched:true,taken:[...found]};
  return {ok:true,already:false,found};
}

export function cleanBag(raw){
  const bag={};
  if(!raw||typeof raw!=='object')return bag;
  for(const id of Object.keys(LOOT_ITEMS)){
    const n=Number(raw[id]);
    if(Number.isFinite(n)&&n>0)bag[id]=Math.min(9999,Math.floor(n));
  }
  return bag;
}

export function addLootToBag(bag,items){
  for(const id of items||[]){
    if(!LOOT_ITEMS[id])continue;
    bag[id]=Math.min(9999,(bag[id]|0)+1);
  }
  return bag;
}

export function bagRows(bag){
  return Object.keys(LOOT_ITEMS)
    .filter(id=>(bag?.[id]|0)>0)
    .map(id=>({
      id,label:LOOT_ITEMS[id].label,count:bag[id],
      usable:!!LOOT_ITEMS[id].heal,heal:LOOT_ITEMS[id].heal||0
    }));
}

// Medicine and bandage stay in the bag until the player chooses USE.
export function useHealItem(bag,hp,id){
  const def=LOOT_ITEMS[id];
  if(!def?.heal||!(bag?.[id]>0))return {used:false,hp,reason:'missing'};
  if(hp>=100)return {used:false,hp,reason:'full'};
  const amount=Math.min(def.heal,100-hp);
  hp=Math.min(100,hp+amount);
  bag[id]-=1;
  if(!bag[id])delete bag[id];
  return {used:true,hp,amount,message:'+'+amount+' HP · '+def.name.toUpperCase()};
}

// 2D segment vs room collider walls. Colliders use half extents and yaw 0.
function segmentHits(ax,az,bx,bz,c){
  if(Math.abs(c.yaw||0)>.0001)return false;
  const dx=bx-ax,dz=bz-az;
  let lo=0,hi=1;
  for(const [p,d,min,max] of [
    [ax,dx,c.x-c.w,c.x+c.w],
    [az,dz,c.z-c.d,c.z+c.d]
  ]){
    if(Math.abs(d)<1e-9){
      if(p<min||p>max)return false;
      continue;
    }
    let a=(min-p)/d,b=(max-p)/d;
    if(a>b){const q=a;a=b;b=q}
    lo=Math.max(lo,a);hi=Math.min(hi,b);
    if(lo>hi)return false;
  }
  return true;
}

export function lootLineClear(room,floor,x,z,tx,tz){
  const walls=room?.colliders?.[floor]||[];
  return !walls.some(c=>segmentHits(x,z,tx,tz,c));
}

export function lootTarget(room,player,floor=0,height=0,state=null,radius=SEARCH_RADIUS){
  if(!room||floor!==0||height>.35)return null;
  const spot=lootSpot(room,0);
  if(!spot||!roomContains(room,player.x,player.z,.22))return null;
  const distance=Math.hypot(player.x-spot.x,player.z-spot.z);
  if(distance>radius)return null;
  if(!lootLineClear(room,0,player.x,player.z,spot.x,spot.z))return null;
  return {room,spot,distance,searched:isLootSearched(state,room.id)};
}

export function nearestUnsearchedLoot(x,z,state,buildings,radius=7){
  let best=null,dist=radius;
  for(const building of buildings||[]){
    if(isLootSearched(state,building.id))continue;
    const spot=lootSpot(building,0);
    if(!spot)continue;
    const d=Math.hypot(x-spot.x,z-spot.z);
    if(d<=dist){dist=d;best={building,spot,distance:d}}
  }
  return best;
}

export function mapLootMarkers(buildings,state){
  return (buildings||[]).map(building=>{
    const spot=lootSpot(building,0);
    return {
      id:building.id,name:building.name,ml:building.ml,kind:building.kind,
      x:spot.x,z:spot.z,searched:isLootSearched(state,building.id)
    };
  });
}

// A cheap emissive diamond shows the unsearched container without a new light.
export function createLootMarkers(ctx,buildings){
  const root=new T.Group();root.name='LootGlints';
  const geometry=new T.OctahedronGeometry(.085,0);
  const material=new T.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:.9,depthWrite:false});
  const marks=(buildings||[]).map(building=>{
    const spot=lootSpot(building,0);
    const mesh=new T.Mesh(geometry,material);
    mesh.position.set(spot.x,1.2,spot.z);
    mesh.visible=false;root.add(mesh);
    return {building,spot,mesh};
  });
  function update(player,state,time,active=true){
    for(const mark of marks){
      const on=active&&!isLootSearched(state,mark.building.id);
      const d=Math.hypot(player.x-mark.spot.x,player.z-mark.spot.z);
      mark.mesh.visible=on&&d<20;
      if(!mark.mesh.visible)continue;
      mark.mesh.position.y=1.14+Math.sin(time*4+mark.spot.x)*.055;
      mark.mesh.rotation.y=time*2.2;
      const s=1+.16*Math.sin(time*6+mark.spot.z);
      mark.mesh.scale.setScalar(s);
    }
  }
  return {root,update,marks};
}
