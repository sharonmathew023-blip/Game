// Wave sizes rise from 4 to 6 to 8, then stay at 8.
export const WAVE_COUNTS=[4,6,8];

export function waveCount(wave){
  return WAVE_COUNTS[Math.min(Math.max(1,wave)-1,WAVE_COUNTS.length-1)];
}
