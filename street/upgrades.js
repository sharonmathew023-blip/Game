// Each run has its own loadout. One kill can unlock one upgrade, including
// when a piercing bullet kills two walkers in the same frame.
export const upgrades=[
  {at:3,name:'Extended mag',effect:'36 rounds · Magazine refilled',stats:{capacity:36}},
  {at:6,name:'Quick reload',effect:'Reload in 0.88 seconds',stats:{reloadTime:.88}},
  {at:10,name:'Armor plates',effect:'Absorb 45 damage',stats:{armor:45}},
  {at:15,name:'Heavy rounds',effect:'Double body damage',stats:{damage:2}},
  {at:20,name:'Field medic',effect:'Recover 4 HP per kill',stats:{heal:4}},
  {at:26,name:'Rapid fire',effect:'10 rounds per second',stats:{interval:.10}},
  {at:33,name:'Piercing rounds',effect:'Hit two targets in one shot',stats:{targets:2}},
  {at:41,name:'Drum mag',effect:'60 rounds · Magazine refilled',stats:{capacity:60}}
];

export function loadout(){
  return {capacity:24,reloadTime:1.32,damage:1,armor:0,heal:0,interval:.137,targets:1,level:0};
}

export function award(kit,kills){
  const upgrade=upgrades[kit.level];
  if(!upgrade||kills<upgrade.at)return null;
  Object.assign(kit,upgrade.stats);
  kit.level++;
  return upgrade;
}

export function takeDamage(kit,hp,amount){
  const absorbed=Math.min(amount,kit.armor);
  kit.armor-=absorbed;
  return Math.max(0,hp-(amount-absorbed));
}
