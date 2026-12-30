// Night stealth rules. Zombies react to LIGHT and SOUND only.
// Pure data and state machines shared by the game loop and tests.

export const STEALTH_PHASE='night';
export const LOSE_SECONDS=4;      // quiet and dark this long, then the chase drops.
export const SEARCH_SECONDS=3;    // suspicious search at the last known spot.
export const TOUCH_RADIUS=.95;    // touch always gives the player away.
export const FRONT_RADIUS=1.7;    // very close in front of the face also gives away.
export const FRONT_DOT=.5;
export const STATE_UNWARE='unaware',STATE_SUSPICIOUS='suspicious',STATE_ALERT='alert';

// Light reach in metres and hearing multipliers. 'tank' is the Brute.
export const SENSES={
  walker:{light:11,hearing:1,foot:1},
  runner:{light:13,hearing:1.65,foot:1.3},   // Runner hears well.
  tank:{light:4,hearing:.7,foot:.8},         // Brute has poor sight.
  boss:{light:6,hearing:.95,foot:.9},
  screamer:{light:30,hearing:1.05,foot:1},   // Screamer sees light far.
  spitter:{light:10,hearing:1,foot:1},
  crawler:{light:6,hearing:.8,foot:2.4}      // Crawler hears footsteps.
};
export function senseFor(kind){
  return SENSES[kind==='brute'?'tank':kind]||SENSES.walker;
}
export function nightStealth(phase){return phase===STEALTH_PHASE}

// Noise radius in metres at baseline hearing, lifetime in seconds.
export const NOISES={
  crouch:{radius:2.2,life:.6,label:'SOFT STEP'},
  step:{radius:5,life:.8,label:'FOOTSTEPS'},
  run:{radius:11,life:.9,label:'RUNNING'},
  land:{radius:8,life:.8,label:'LANDING'},
  shot:{radius:30,life:1.3,label:'GUNSHOT'},
  melee:{radius:6,life:.7,label:'MELEE'},
  shove:{radius:9,life:.8,label:'SHOVE'},
  loot:{radius:8,life:.9,label:'LOOT RATTLE'},
  glass:{radius:10,life:.9,label:'BROKEN GLASS'},
  cans:{radius:7,life:.9,label:'TIN CANS'},
  bucket:{radius:8,life:.9,label:'BUCKET'},
  gate:{radius:8,life:.9,label:'LOOSE GATE'},
  leaves:{radius:5,life:.7,label:'DRY LEAVES'},
  bottles:{radius:8,life:.9,label:'HANGING BOTTLES'},
  alarm:{radius:24,life:1.2,label:'CAR ALARM'},
  generator:{radius:13,life:1,label:'GENERATOR'},
  bottle:{radius:18,life:1.1,label:'BOTTLE',distract:true},
  stone:{radius:16,life:1.1,label:'STONE',distract:true},
  scream:{radius:20,life:1,label:'SCREAM'}
};
export function noiseProfile(kind){return NOISES[kind]||NOISES.step}
export function noiseLevel(kind){return Math.min(1,(noiseProfile(kind).radius||5)/30)}

export function createStealthWorld(){return {noises:[],nextId:1}}
export function emitNoise(world,kind,x,z,{radius,life}={}){
  const def=noiseProfile(kind);
  const noise={id:world.nextId++,kind,x,z,
    radius:Number.isFinite(radius)?radius:def.radius,
    life:Number.isFinite(life)?life:def.life,age:0,
    distract:!!def.distract,label:def.label};
  world.noises.push(noise);
  if(world.noises.length>48)world.noises.splice(0,world.noises.length-48);
  return noise;
}
export function ageNoises(world,dt){
  for(const noise of world.noises)noise.age+=dt,noise.life-=dt;
  for(let i=world.noises.length-1;i>=0;i--)if(world.noises[i].life<=0)world.noises.splice(i,1);
  return world.noises;
}
export function clearNoises(world){world.noises.length=0}

export function createZombieStealth(actor={},state=STATE_UNWARE){
  const pos=actor.mesh?.position;
  return {
    kind:actor.kind||'walker',
    x:Number.isFinite(actor.x)?actor.x:pos?.x||0,
    z:Number.isFinite(actor.z)?actor.z:pos?.z||0,
    yaw:Number.isFinite(actor.yaw)?actor.yaw:0,
    state,
    tx:null,tz:null,timer:0,lost:0,
    wx:null,wz:null,wanderTimer:0,wanderHomeX:null,wanderHomeZ:null,
    lure:'',perceived:'',heard:new Set()
  };
}
function setAlert(z,x,z2){
  z.state=STATE_ALERT;z.tx=x;z.tz=z2;z.timer=0;z.lost=0;z.lure='player';
}
// Direct aggro from damage, shove, a scream or a scripted event.
export function alertZombie(z,x,z2){setAlert(z,x,z2);return z}

// Advance one zombie. world={player:{x,z,light,crouching,speed},noises,clear?}
export function stepStealth(z,world,dt){
  const player=world.player||{};
  const px=Number.isFinite(player.x)?player.x:z.x,pz=Number.isFinite(player.z)?player.z:z.z;
  const dx=px-z.x,dz=pz-z.z,d=Math.hypot(dx,dz);
  const sense=senseFor(z.kind);
  const clear=world.clear||null;
  const line=!clear||d<.001||clear(z.x,z.z,px,pz);
  const light=!!player.light&&d<=sense.light&&line;
  const forward=d>1e-6?(dx*Math.sin(z.yaw||0)+dz*Math.cos(z.yaw||0))/d:1;
  const front=d<=FRONT_RADIUS&&forward>=FRONT_DOT;
  const touch=d<=TOUCH_RADIUS;
  if(light||front||touch){
    setAlert(z,px,pz);
    z.perceived=light?'light':touch?'touch':'front';
    return z.state;
  }
  // Heard noises. Each event is handled once per zombie.
  let heard=null,distract=null;
  for(const noise of world.noises||[]){
    if(!(noise.life>0)||(z.heard&&z.heard.has(noise.id)))continue;
    const foot=noise.kind==='crouch'||noise.kind==='step'||noise.kind==='run'||noise.kind==='land';
    const radius=noise.radius*sense.hearing*(foot?sense.foot:1);
    if(radius<=0||Math.hypot(noise.x-z.x,noise.z-z.z)>radius)continue;
    if(noise.distract){
      if(!distract||noise.id>distract.id)distract=noise;
    }else if(!heard||noise.radius>heard.radius||(noise.radius===heard.radius&&noise.id>heard.id)){
      heard=noise;
    }
  }
  if(z.heard&&z.heard.size>64)z.heard.clear();
  if(distract){
    z.heard.add(distract.id);
    // A thrown bottle or stone pulls even a chasing zombie to that spot.
    z.state=STATE_SUSPICIOUS;z.tx=distract.x;z.tz=distract.z;z.timer=SEARCH_SECONDS;z.lost=0;z.lure=distract.kind;
    return z.state;
  }
  if(heard){
    z.heard.add(heard.id);
    if(z.state!==STATE_ALERT){
      z.state=STATE_SUSPICIOUS;z.tx=heard.x;z.tz=heard.z;z.timer=SEARCH_SECONDS;z.lure=heard.kind;
    }
    return z.state;
  }
  if(z.state===STATE_ALERT){
    z.lost+=dt;
    if(z.lost>=LOSE_SECONDS){
      z.state=STATE_SUSPICIOUS;z.lost=0;z.timer=SEARCH_SECONDS;z.lure='lost';
      if(z.tx==null){z.tx=px;z.tz=pz}
    }
    return z.state;
  }
  if(z.state===STATE_SUSPICIOUS){
    z.timer-=dt;
    const far=z.tx==null?0:Math.hypot(z.tx-z.x,z.tz-z.z);
    if(z.timer<=0||far<.55){z.state=STATE_UNWARE;z.tx=z.tz=null;z.lure=''}
    return z.state;
  }
  return z.state;
}

export function stealthMark(z){
  if(!z)return '';
  return z.state===STATE_ALERT?'!':z.state===STATE_SUSPICIOUS?'?':'';
}
export function zombieCanAttack(z){return !!z&&z.state===STATE_ALERT}

// Footstep sound class from actual movement. Slow or crouched is quiet.
export function footNoise(speed,crouching=false,sprint=false){
  if(!(speed>.3))return null;
  if(crouching||speed<1.2)return 'crouch';
  if(sprint&&speed>3.3)return 'run';
  return 'step';
}

// Thrown stone or bottle landing spot along the view direction.
export function throwTarget(x,z,yaw,reach=9,clear=null){
  const dx=-Math.sin(yaw),dz=-Math.cos(yaw);
  let best={x:x+dx*Math.min(1.4,reach),z:z+dz*Math.min(1.4,reach)};
  for(let d=1.4;d<=reach;d+=.55){
    const tx=x+dx*d,tz=z+dz*d;
    if(clear&&!clear(x,z,tx,tz))break;
    best={x:tx,z:tz};
  }
  return best;
}

// dz64 observe helper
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
