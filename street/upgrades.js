// Each run has its own loadout. One kill can unlock one upgrade, including
// when a piercing bullet kills two walkers in the same frame.
export const upgrades=[
  {at:3,name:'Extended mag',effect:'36 rounds · Magazine refilled',stats:{capacity:36}},
  {at:6,name:'Quick reload',effect:'Reload in 0.88 seconds',stats:{reloadTime:.88}},
  {at:10,name:'Armor plates',effect:'Absorb 45 damage',stats:{armor:45}},
  {at:15,name:'Heavy rounds',effect:'Double body damage',stats:{damage:2}},
  {at:20,name:'Field armor',effect:'+20 armor points',stats:{armor:20}},
  {at:26,name:'Rapid fire',effect:'10 rounds per second',stats:{interval:.10}},
  {at:33,name:'Piercing rounds',effect:'Hit two targets in one shot',stats:{targets:2}},
  {at:41,name:'Drum mag',effect:'60 rounds · Magazine refilled',stats:{capacity:60}}
];

export const shopTracks=[
  {key:'damage',name:'Damage',effect:'+25% damage per level',costs:[2,4,6]},
  {key:'magazine',name:'Magazine size',effect:'+25% magazine per level',costs:[2,4,6]},
  {key:'reload',name:'Reload speed',effect:'-15% reload time per level',costs:[2,4,6]}
];

export function loadout(){
  return {
    capacity:24,reloadTime:1.32,damage:1,armor:0,interval:.137,targets:1,level:0,
    points:0,shop:{damage:0,magazine:0,reload:0}
  };
}

export function shopCost(kit,key){
  const track=shopTracks.find(t=>t.key===key);
  if(!track)return null;
  const level=kit.shop[key]||0;
  return level>=track.costs.length?null:track.costs[level];
}

export function buyShop(kit,key){
  const track=shopTracks.find(t=>t.key===key);
  if(!track)return false;
  const level=kit.shop[key]||0;
  if(level>=track.costs.length)return false;
  const cost=track.costs[level];
  if(kit.points<cost)return false;
  kit.points-=cost;
  kit.shop[key]=level+1;
  return true;
}

export function award(kit,kills){
  const upgrade=upgrades[kit.level];
  if(!upgrade||kills<upgrade.at)return null;
  const armor=kit.armor;
  Object.assign(kit,upgrade.stats);
  if(upgrade.at===20)kit.armor=armor+20;
  kit.level++;
  return upgrade;
}

export function takeDamage(kit,hp,amount){
  const absorbed=Math.min(amount,kit.armor);
  kit.armor-=absorbed;
  return Math.max(0,hp-(amount-absorbed));
}
