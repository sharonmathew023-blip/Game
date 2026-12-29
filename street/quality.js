// One source of truth for effect scaling. Low stays cheap for low-end Android
// and iPhone Safari; Medium and High add real shadows, bloom and more mist.
export const QUALITY_PROFILES=[
  {name:'low',rain:900,shadow:'blob',shadowMap:0,fogTaps:6,fogLayers:1,bloom:0,grade:'simple',decals:24,detail:false},
  {name:'medium',rain:3200,shadow:'near',shadowMap:512,fogTaps:10,fogLayers:2,bloom:.55,grade:'full',decals:48,detail:true},
  {name:'high',rain:5600,shadow:'wide',shadowMap:1024,fogTaps:16,fogLayers:3,bloom:.81,grade:'full',decals:72,detail:true}
];

export function qualityProfile(level){
  const n=Math.max(0,Math.min(QUALITY_PROFILES.length-1,Number(level)|0));
  return QUALITY_PROFILES[n];
}
export function rainSegments(level,rainMod=1){
  const mod=Math.max(0,Math.min(1.35,Number.isFinite(rainMod)?rainMod:1));
  return Math.min(11200,Math.round(qualityProfile(level).rain*mod));
}
export function shadowSettings(level){
  const profile=qualityProfile(level);
  return {enabled:profile.shadowMap>0,mode:profile.shadow,mapSize:profile.shadowMap,
    far:profile.shadow==='wide'?24:profile.shadow==='near'?14:0};
}
export function bloomStrength(level){return qualityProfile(level).bloom}
export function fogTaps(level){return qualityProfile(level).fogTaps}
export function decalLimit(level){return qualityProfile(level).decals}

// Auto quality: drop one effect step when sustained FPS is below the target.
// Stored user preference is never overwritten by this.
export function nextAdaptiveLevel(level,fps,lowStreak){
  if(!Number.isFinite(fps)||fps<=0)return level;
  if(level>0&&fps<22&&lowStreak>=3)return level-1;
  return level;
}
export function isLowFps(fps,threshold=22){return Number.isFinite(fps)&&fps>0&&fps<threshold}
