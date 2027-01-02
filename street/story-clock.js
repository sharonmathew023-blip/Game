// Fixed-step, active-play clock. No wall-clock catch-up or per-tick loops.
export const TICKS_PER_SECOND=20;
export const DAY_TICKS=12000,SUNSET_TICKS=1800,NIGHT_TICKS=8400,SUNRISE_TICKS=1800;
export const SUNSET_START=DAY_TICKS,NIGHT_START=SUNSET_START+SUNSET_TICKS;
export const SUNRISE_START=NIGHT_START+NIGHT_TICKS,CYCLE_TICKS=SUNRISE_START+SUNRISE_TICKS;
const valid=n=>Number.isFinite(n)&&n>=0;
const wrap=t=>((Math.floor(t)%CYCLE_TICKS)+CYCLE_TICKS)%CYCLE_TICKS;
export function phaseAt(tick){
  const t=wrap(valid(tick)?tick:0);
  if(t<SUNSET_START)return {phase:'day',remaining:DAY_TICKS-t,hour:6.5+11.5*t/DAY_TICKS};
  if(t<NIGHT_START)return {phase:'sunset',remaining:NIGHT_START-t,hour:18+1.5*(t-SUNSET_START)/SUNSET_TICKS};
  if(t<SUNRISE_START)return {phase:'night',remaining:SUNRISE_START-t,hour:(19.5+9*(t-NIGHT_START)/NIGHT_TICKS)%24};
  return {phase:'sunrise',remaining:CYCLE_TICKS-t,hour:4.5+2*(t-SUNRISE_START)/SUNRISE_TICKS};
}
export function countdown(ticks){
  const s=Math.ceil(Math.max(0,ticks)/TICKS_PER_SECOND);
  return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
}
export function createStoryClock(saved,homeReached=false,legacySeconds=0){
  // Old checkpoints retain position/loadout; migrate the old elapsed time to
  // the new arrival schedule. An old home-complete save starts its full night.
  const canRestore=saved?.version===1&&valid(saved.tick)&&saved.tick<CYCLE_TICKS&&
    ['arrival','home-night','explore'].includes(saved.stage);
  let stage=canRestore?saved.stage:homeReached?'home-night':'arrival';
  let tick=canRestore?Math.floor(saved.tick):homeReached?NIGHT_START:
    Math.min(NIGHT_START,SUNSET_START+Math.floor((valid(legacySeconds)?legacySeconds:0)*TICKS_PER_SECOND));
  if(stage==='arrival')tick=Math.max(SUNSET_START,Math.min(NIGHT_START,tick));
  if(stage==='home-night'&&(tick<NIGHT_START||tick>=SUNRISE_START))tick=NIGHT_START;
  let carry=0;
  return {
    get tick(){return tick},
    get stage(){return stage},
    get held(){return stage==='arrival'&&tick===NIGHT_START},
    get phase(){return phaseAt(tick)},
    snapshot(){return {version:1,tick,stage}},
    arriveHome(){
      if(stage!=='arrival')return false;
      stage='home-night';tick=NIGHT_START;carry=0;return true;
    },
    sleepToSunrise(){
      if(stage!=='home-night')return false;
      stage='explore';tick=SUNRISE_START;carry=0;return true;
    },
    advance(seconds,allowSunrise=true){
      if(!valid(seconds)||seconds===0||this.held)return null;
      // Preserve fractions of a 50ms tick across frames; epsilon avoids
      // underflow at exact boundaries (e.g. 60fps).
      carry+=seconds*TICKS_PER_SECOND;
      const steps=Math.floor(carry+1e-9);carry=Math.max(0,carry-steps);
      if(!steps)return null;
      if(stage==='arrival'){
        tick=Math.min(NIGHT_START,tick+steps);
        if(this.held){carry=0;return 'hold'}
      }else if(stage==='home-night'&&tick+steps>=SUNRISE_START){
        if(!allowSunrise){tick=SUNRISE_START-1;carry=0;return 'defence-hold'}
        stage='explore';tick=wrap(tick+steps);
        // Preserve excess ticks so phase lengths stay exact across frames.
        return 'sunrise';
      }else tick=wrap(tick+steps);
      return null;
    }
  };
}
// Existing supply crates and vehicle batteries refill to 100%. A full torch
// lasts 5m33s; it slowly recovers when switched off, as in the existing game.
export const TORCH_DRAIN=.30,TORCH_RECOVERY=.15;
export function cleanBattery(value){return Number.isFinite(value)?Math.max(0,Math.min(100,value)):100}
export function stepBattery(battery,on,seconds){
  return cleanBattery(cleanBattery(battery)+(valid(seconds)?seconds:0)*(on?-TORCH_DRAIN:TORCH_RECOVERY));
}
