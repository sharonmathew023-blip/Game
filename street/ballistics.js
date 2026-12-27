// Angular radius of a uniform disk. ADS still rewards keeping still.
export function spread(aim,speed,crouch,heat){
  const motion=Math.min(1,speed/6);
  return (.009*(1-.95*aim)+.096*motion*motion*(1-.77*aim)+heat*.015*(1-.86*aim))*(1-crouch*.34);
}

export function refillMagazine(mag,reserve,capacity){
  const moved=Math.min(Math.max(0,capacity-mag),reserve);
  return [mag+moved,reserve-moved];
}
