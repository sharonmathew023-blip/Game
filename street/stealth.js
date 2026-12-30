// Only observable stimuli update a night target. Never retain a reference
// to the player's mutable position when a sound is heard or light is lost.
export function strideNoise(speed,crouch,tilt,sprint){
  if(crouch||tilt<.52||speed<.4)return 0;
  return sprint?23:tilt>=.85?13:6;
}
export function observe(a,dt,d,clear,light,player,cue){
  const p=a.mesh.position;
  const contact=clear&&d<=1.5,visible=clear&&light&&d<=21;
  const heard=cue&&cue!==a.heard&&Math.hypot(p.x-cue.x,p.z-cue.z)<=cue.radius;
  if(heard)a.heard=cue;
  // Give the impact time to pull a pursuer away, even with a lit torch.
  // Actual contact or gunfire still trumps a distraction.
  a.lured=Math.max(0,(a.lured||0)-dt);
  if(heard&&cue.kind==='stone'){a.lured=4;a.focus=cue;a.memory=8;a.state='suspicious'}
  if(contact||heard&&cue.kind==='shot')a.lured=0;
  if(a.lured>0)return false;
  if(contact||visible){
    a.state='alert';a.memory=5;a.focus={x:player.x,z:player.z};
    return true;
  }
  if(heard){
    a.focus=cue;a.memory=cue.loud?7:5;
    a.state=cue.loud?'alert':'suspicious';
  }else{
    a.memory=Math.max(0,(a.memory||0)-dt);
    if(!a.memory){a.state='unaware';a.focus=null}
    else if(a.memory<=4)a.state='suspicious';
  }
  // Attack only on confirmed contact/light, or when the player is still
  // at the loud source with an unobstructed approach.
  return !!(clear&&a.state==='alert'&&a.focus?.loud&&Math.hypot(player.x-a.focus.x,player.z-a.focus.z)<.9);
}
