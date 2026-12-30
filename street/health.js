// Round only the presentation; never turn a living player into 0 HP.
export function displayHealth(hp){
  return Math.ceil(Math.max(0,Math.min(100,hp)));
}

// Active-play seconds, not frames or the short damage-direction animation.
// The first +1 arrives one second after the eight-second waiting period.
export function createHealthRecovery(){
  let wait=0,carry=0;
  const reset=()=>{wait=carry=0};
  return {
    reset,
    hit(){wait=8;carry=0},
    step(hp,seconds){
      if(hp<=0||!Number.isFinite(seconds)||seconds<=0)return hp;
      const blocked=Math.min(wait,seconds);
      wait-=blocked;
      if(hp>=100){carry=0;return hp}
      carry+=seconds-blocked;
      // Account for floating error at exact whole-second boundaries.
      const amount=Math.floor(carry+1e-9);
      carry=Math.max(0,carry-amount);
      const healed=Math.min(100,hp+amount);
      if(healed===100)carry=0;
      return healed;
    }
  };
}
