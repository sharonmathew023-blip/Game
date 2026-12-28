// Wave sizes rise from 4 to 6 to 8, then stay at 8.
export const WAVE_COUNTS=[4,6,8];

export function waveCount(wave){
  return WAVE_COUNTS[Math.min(Math.max(1,wave)-1,WAVE_COUNTS.length-1)];
}

// Every fifth wave adds one boss to the normal street group.
export function bossWave(wave){
  return wave>0&&wave%5===0;
}
export function waveEnemies(wave){
  return waveCount(wave)+(bossWave(wave)?1:0);
}

// Points shown by the floating score popup. Headshots add a small bonus.
export function killScore(kind,head){
  const base=kind==='boss'?1000:kind==='tank'?400:kind==='runner'?150:100;
  return base+(head?50:0);
}


const WAVE_KEY='dz-best-wave',KILLS_KEY='dz-best-kills';
export function bestFrom(storage){
  try{
    const wave=parseInt(storage.getItem(WAVE_KEY),10);
    const kills=parseInt(storage.getItem(KILLS_KEY),10);
    return {
      wave:Number.isFinite(wave)&&wave>0?wave:0,
      kills:Number.isFinite(kills)&&kills>0?kills:0
    };
  }catch{return {wave:0,kills:0}}
}
export function saveBest(storage,best){
  try{
    storage.setItem(WAVE_KEY,String(Math.max(0,best.wave|0)));
    storage.setItem(KILLS_KEY,String(Math.max(0,best.kills|0)));
  }catch{}
}
