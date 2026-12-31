// Searchable building loot: pure data and rules shared by the game, map and tests.
import * as T from '../vendor/three.module.min.js';
import {Batch,STEEL,CLOTH,GLASS,PAINT,RUST,LIGHT} from './geometry.js?v=dz6';
import {STOREY,roomContains,lootSpot} from './buildings.js?v=dz62';

export const SEARCH_RADIUS=1.78;

// The shared interaction priority is used by both the displayed label and
// the input handler. A reachable container (even EMPTY) always owns Search.
export function interactionAction({loot,weapon,door,item,throwReady}){
  if(loot)return 'loot';
  if(weapon)return 'weapon';
  if(door)return 'door';
  if(item)return 'item';
  return throwReady?'stone':null;
}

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
  'boat-parts':{name:'Engine Part',label:'ENGINE PART'},
  'boat-battery':{name:'Boat Battery',label:'BOAT BATTERY'},
  'spark-plug':{name:'Spark Plug',label:'SPARK PLUG'},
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
  boat:['fuel','rope','boat-parts','iron-rod','boat-battery','spark-plug'],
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
  const entry=state?.searched?.[id];
  // Old boat-shed searches predate the two added quest parts. The player
  // must revisit and collect only the new parts, never receive duplicate loot.
  return !!entry?.searched&&(id!=='boat-shed'||['boat-battery','spark-plug'].every(item=>entry.taken?.includes(item)));
}

export function searchLoot(state,building){
  if(!state||!building?.id)return {ok:false,already:false,found:[]};
  if(isLootSearched(state,building.id))return {ok:false,already:true,found:[]};
  const previous=state.searched[building.id];
  const found=previous?.searched?lootForBuilding(building).filter(id=>['boat-battery','spark-plug'].includes(id)&&!previous.taken?.includes(id)):lootForBuilding(building);
  state.searched[building.id]={searched:true,taken:[...new Set([...(previous?.taken||[]),...found])]};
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

// Real, readable item models on a supply crate at each unsearched loot spot.
function itemModel(b,id,x,y,z){
  const box=(w,h,d,c,k,dy=0)=>b.box(x,y+dy,z,w,h,d,c,k);
  switch(id){
    case 'medicine':
      box(.17,.105,.12,0xe3e1d6,CLOTH);box(.10,.012,.03,0xb43a30,PAINT,.009);box(.03,.012,.09,0xb43a30,PAINT,.01);break;
    case 'bandage':
      b.rod([x,y+.035,z-.07],[x,y+.035,z+.07],.048,0xe4dcc2,CLOTH,.048,12);
      box(.02,.05,.11,0xb43a30,PAINT,.02);break;
    case 'food':
      b.rod([x,y+.055,z-.045],[x,y+.055,z+.045],.06,0xa9b0ae,STEEL,.06,14);
      b.rod([x,y+.055,z-.02],[x,y+.055,z+.02],.0615,0xc79a45,PAINT,.0615,14);break;
    case 'water':
      box(.075,.15,.075,0x7fb6c9,GLASS,.075);box(.04,.03,.04,0x2d5f86,PAINT,.03);break;
    case 'matches':
      box(.12,.035,.08,0xd6aa4f,CLOTH,.0175);box(.055,.005,.075,0x47332a,RUST,.006);break;
    case 'battery':
      b.rod([x,y+.02,z],[x,y+.14,z],.038,0x36433a,RUST,.038,12);
      box(.035,.016,.035,0xc3c8c1,STEEL,.008);break;
    case 'bag':
      b.oval(x,y+.105,z,.17,.12,.095,0x7d6544,CLOTH);
      b.rod([x-.06,y+.20,z],[x+.06,y+.20,z],.012,0x55432e,CLOTH,.012,8);break;
    case 'clue':
      box(.16,.012,.21,0xe4dfc8,CLOTH,.006);
      for(let i=0;i<3;i++)box(.11,.004,.012,0x57524a,PAINT,.008+i*.004,-(i-1)*.045);break;
    case 'fuel':
      box(.15,.23,.10,0xa7412f,RUST,.115);
      b.rod([x+.045,y+.23,z-.03],[x+.045,y+.27,z-.03],.024,0x3e3730,STEEL,.024,10);
      b.rod([x-.02,y+.22,z],[x+.02,y+.22,z],.018,0x3e3730,STEEL,.018,8);break;
    case 'rope':
      for(let i=0;i<3;i++)b.rod([x-.09+i*.03,y+.035,z-.08],[x-.09+i*.03,y+.035,z+.08],.03,0xb39a68,CLOTH,.03,10);break;
    case 'boat-parts':
      box(.24,.035,.09,0x7a5c3d,CLOTH,.06);
      for(let i=0;i<2;i++)b.rod([x-.10+i*.12,y+.10,z],[x-.10+i*.12,y+.16,z],.028,0x8d9693,STEEL,.028,10);break;
    case 'key':
      box(.15,.022,.035,0xc3a24d,STEEL,.03);box(.05,.022,.07,0xc3a24d,STEEL,.03);break;
    case 'knife':
      box(.22,.018,.035,0xc7d0cd,STEEL,.04);box(.09,.028,.04,0x4b3526,CLOTH,.04);break;
    case 'iron-rod':
      b.rod([x-.02,y+.03,z-.20],[x+.02,y+.03,z+.20],.024,0x5b605e,STEEL,.024,10);break;
    case 'pistol':
      box(.17,.045,.045,0x3c4142,STEEL,.07);box(.05,.09,.04,0x2c2f30,STEEL,.045);break;
    case 'rifle':
      box(.30,.045,.04,0x5d4a34,CLOTH,.06);b.rod([x+.08,y+.085,z],[x+.30,y+.085,z],.014,0x34393a,STEEL,.014,8);break;
    case 'ammo':
      box(.20,.11,.14,0x4f5d43,STEEL,.055);box(.21,.02,.15,0xc4a45d,STEEL,.01);
      for(let i=-1;i<=1;i++)box(.025,.03,.025,0xd6b571,PAINT,.02,-0,i*.04);break;
    case 'torch':
      b.rod([x,y+.055,z-.10],[x,y+.055,z+.09],.036,0x343a3b,STEEL,.036,12);
      box(.065,.065,.03,0xffd57a,LIGHT,.09);break;
    default:
      box(.16,.10,.12,0x8b7a5f,CLOTH,.05);
  }
}
export function createLootMarkers(ctx,buildings){
  const root=new T.Group();root.name='LootModels';
  const marks=(buildings||[]).map(building=>{
    const spot=lootSpot(building,0);
    const group=new T.Group();group.position.set(spot.x,0,spot.z);
    const b=new Batch();
    // Items sit on top of the sideboard that architecture.js already builds at
    // the loot spot (top at y=.92).
    const items=lootForBuilding(building).slice(0,4);
    items.forEach((id,i)=>{
      const col=i%2,row=Math.floor(i/2);
      itemModel(b,id,col?.095:-.095,.93,-.23+row*.34);
    });
    b.mesh(group,ctx.world,false);
    group.visible=false;root.add(group);
    return {building,spot,mesh:group};
  });
  function update(player,state,time,active=true){
    for(const mark of marks){
      const on=active&&!isLootSearched(state,mark.building.id);
      const d=Math.hypot(player.x-mark.spot.x,player.z-mark.spot.z);
      mark.mesh.visible=on&&d<20;
    }
  }
  return {root,update,marks};
}
