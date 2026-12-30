// Perches correspond to the KSRTC roof, lamp wires and flat shop roofs.
export const perches=[
  [-3,3.59,-159.85],[-2.2,3.59,-159.85],[.7,3.59,-159.85],[3,3.59,-159.85],
  ...[-143,-142.2,-138,-121,-97,-95,-71,-70,-41,-22,-11].map(z=>[-5.05,3.3,z]),
  [7,3.09,-73],[7,3.09,-74],[-7,3.09,-94]
];
export function flight(phase,remaining,index){
  if(phase!=='sunset')return null;
  const seconds=Math.max(0,(145-remaining)/20-(index%4)*.35);
  return seconds>=5?null:seconds;
}
