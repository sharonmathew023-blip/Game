// Per-gun base stats. Shared run upgrades scale these values.
export const GUN_ORDER=['pistol','shotgun','rifle','sniper','flamegun','shockwave'];

export const GUNS={
  pistol:{
    name:'Pistol',short:'PISTOL',mag:12,reserve:48,damage:.9,head:2.7,
    interval:.28,reloadTime:.95,pellets:1,pierce:1,recoil:.9,spread:1.2,
    unlockWave:1,falloff:false,scope:'pistol'
  },
  rifle:{
    name:'Rifle',short:'RIFLE',mag:24,reserve:72,damage:1,head:3,
    interval:.137,reloadTime:1.32,pellets:1,pierce:1,recoil:1,spread:1,
    unlockWave:1,falloff:false,scope:'reflex'
  },
  shotgun:{
    name:'Shotgun',short:'SHOTGUN',mag:6,reserve:36,damage:2,head:3,
    interval:.78,reloadTime:1.9,pellets:6,pierce:1,recoil:1.8,spread:3.1,
    unlockWave:3,falloff:true,scope:'bead'
  },
  sniper:{
    name:'Sniper',short:'SNIPER',mag:5,reserve:20,damage:7,head:14,
    interval:1.2,reloadTime:2.2,pellets:1,pierce:2,recoil:1.9,spread:.18,
    unlockWave:6,falloff:false,scope:'sniper'
  },
  flamegun:{
    name:'Flame Gun',short:'FLAME',mag:40,reserve:120,damage:1.4,head:2,
    interval:.07,reloadTime:2.1,pellets:2,pierce:1,recoil:.45,spread:3.8,
    unlockWave:8,falloff:true,scope:'flame'
  },
  shockwave:{
    name:'Shockwave Gun',short:'SHOCK',mag:4,reserve:12,damage:5,head:8,
    interval:.9,reloadTime:2.4,pellets:8,pierce:3,recoil:2.2,spread:2.2,
    unlockWave:10,falloff:false,scope:'ring'
  },
  smg:{name:'SMG',short:'SMG',mag:36,reserve:144,damage:.8,head:2.4,interval:.08,reloadTime:1.1,pellets:1,pierce:1,recoil:.6,spread:1.6,unlockWave:99,falloff:false},
  dmr:{name:'Marksman',short:'DMR',mag:12,reserve:60,damage:3,head:8,interval:.34,reloadTime:1.6,pellets:1,pierce:2,recoil:1.3,spread:.4,unlockWave:99,falloff:false},
  lmg:{name:'LMG',short:'LMG',mag:60,reserve:120,damage:1.2,head:3,interval:.11,reloadTime:2.8,pellets:1,pierce:1,recoil:1.2,spread:1.4,unlockWave:99,falloff:false}
};

// Guns unlock by wave in Endless, or earlier with enough kills on any mode.
export function unlockedGun(id,wave,kills=0){
  const gun=GUNS[id];
  if(!gun)return false;
  if(wave>=gun.unlockWave)return true;
  if(id==='shotgun')return kills>=10;
  if(id==='sniper')return kills>=28;
  if(id==='flamegun')return kills>=45;
  if(id==='shockwave')return kills>=70;
  return false;
}

// Shotgun pellets lose power past a few metres. Other guns keep full damage.
export function falloff(distance){
  return Math.min(1,Math.max(.25,1-(distance-3)/14));
}

export function hitDamage(stats,distance,head){
  let damage=head?stats.head:stats.damage;
  if(stats.falloff)damage*=falloff(distance);
  return damage;
}

// Scale each gun from the existing milestone loadout and the break shop.
export function gunStats(id,kit){
  const gun=GUNS[id];
  if(!gun)return null;
  const shop=kit.shop||{damage:0,magazine:0,reload:0};
  const shopDamage=1+.25*shop.damage;
  const shopMag=1+.25*shop.magazine;
  const shopReload=Math.pow(.85,shop.reload);
  return {
    id,name:gun.name,short:gun.short,
    mag:Math.max(1,Math.round(gun.mag*(kit.capacity/24)*shopMag)),
    reserve:gun.reserve,
    damage:gun.damage*kit.damage*shopDamage,
    head:gun.head*shopDamage,
    interval:gun.interval*(kit.interval/.137),
    reloadTime:gun.reloadTime*(kit.reloadTime/1.32)*shopReload,
    pellets:gun.pellets,
    targets:Math.max(gun.pierce,kit.targets),
    recoil:gun.recoil,
    spread:gun.spread,
    falloff:gun.falloff,
    unlockWave:gun.unlockWave,
    scope:gun.scope||'rifle'
  };
}
