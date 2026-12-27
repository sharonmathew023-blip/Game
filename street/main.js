import * as T from '../vendor/three.module.min.js';
import {v,clamp,sin,cos,hypot,min,max} from './geometry.js';
import {rendererFor} from './renderer.js';
import {city} from './city.js';
import {infected} from './infected.js';
import {effects} from './effects.js';
import {carbine} from './weapon.js';
import {controls} from './controls.js';
import {loadout,upgrades,award,takeDamage} from './upgrades.js';

const $=id=>document.getElementById(id), canvas=document.querySelector('canvas');
const ctx=rendererFor(canvas), {camera,uniforms:u}=ctx, street=city(ctx), gun=carbine(ctx), fx=effects(ctx);
const horde=Array.from({length:8},(_,i)=>infected(ctx,street,i));

const player=camera.position,ray=new T.Raycaster(),center=new T.Vector2();
const actors=new Map(horde.map(a=>[a.mesh,a]));
let running=false,started=false,kit,hp,kills,ammo,reload,fireDelay,hit,yaw,pitch,step,aim,deadTime;
let time=0,last=performance.now(),notice=0,headshots=0,hitType='';
const input=controls({
  canvas,stick:$('stick'),fire:$('fire'),aim:$('aim'),reload:$('reload'),pause:$('pause'),
  playing:()=>running,toggle:mouse=>play(!running,mouse),refill
});

function spawn(a,x,z){
  a.mesh.position.set(x,0,z);
  a.mesh.scale.setScalar(a.scale);
  a.hp=3;a.cool=0;a.flinch=0;a.fall=0;
  a.speed=.59+Math.random()*.42+min(1.25,kills*.029);
}
function reset(){
  player.set(0,1.53,0);
  yaw=step=kills=reload=hit=fireDelay=aim=deadTime=0;
  kit=loadout();hp=100;ammo=kit.capacity;
  headshots=notice=0;pitch=-.035;
  progress();
  u.wound.value=u.flash.value=0;
  fx.reset();
  [[-1.05,-4.35],[1.27,-6.9],[0,-9.6],[-1.52,-12],[1.95,-14],[.74,-16],[-.68,-19],[1,-23]].forEach(([x,z],i)=>spawn(horde[i],x,z));
}
reset();
function play(on,mouse=false){
  if(on&&!hp)reset();
  running=on;started=true;
  document.body.classList.toggle('playing',on);
  $('pause').hidden=!on;
  input.reset();
  if(!on){
    document.exitPointerLock?.();
    $('status').textContent=hp?'STREET PAUSED':'OVERRUN  /  '+kills+' KILLS  /  '+headshots+' HEADSHOTS';
    $('action').textContent=hp?'RESUME':'TRY AGAIN';
  }else if(mouse){
    try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
  }
}
$('start').onclick=e=>{e.target.blur();play(true,e.pointerType==='mouse')};
function refill(){
  if(running&&ammo<kit.capacity&&!reload)reload=kit.reloadTime;
}

function progress(){
  const next=upgrades[kit.level];
  $('kills').textContent=kills;
  $('next').textContent=next?next.name+' · '+kills+'/'+next.at:'All upgrades active';
  $('progress').style.transform='scaleX('+(next?kills/next.at:1)+')';
  $('capacity').textContent=kit.capacity;
}

function registerKill(a,head){
  kills++;
  if(head)headshots++;
  fx.stamp(a.mesh.position.clone().setY(.025),v(0,1,0),true,1.6);
  const upgrade=award(kit,kills);
  if(upgrade){
    if(upgrade.stats.capacity){ammo=kit.capacity;reload=0}
    $('reward').textContent=upgrade.name;
    $('effect').textContent=upgrade.effect;
    notice=2.5;
  }
  hp=min(100,hp+kit.heal);
  progress();
}

// Resolve in car-local coordinates so slanted bumpers stay solid.
function collide(p){
  for(const o of street.obstacles){
    const c=cos(o.yaw),s=sin(o.yaw),x=p.x-o.x,z=p.z-o.z;
    let a=x*c-z*s,b=x*s+z*c;
    const w=o.w+.26-Math.abs(a),d=o.d+.26-Math.abs(b);
    if(w<=0||d<=0)continue;
    if(w<d)a+=Math.sign(a||1)*w;else b+=Math.sign(b||1)*d;
    p.x=o.x+a*c+b*s;p.z=o.z-a*s+b*c;
  }
}
function shoot(){
  fireDelay+=kit.interval;
  ammo--;
  u.flash.value=1;
  camera.updateMatrixWorld();
  ray.setFromCamera(center,camera);
  const surface=ray.intersectObjects(street.hard,false)[0];
  const targets=horde.filter(a=>a.hp>0).map(a=>a.mesh);
  const hits=ray.intersectObjects(targets,false);
  // Intersections are front to back, with many triangles per animated walker.
  // Snapshot the limit so a new piercing upgrade starts on the next shot.
  const limit=kit.targets, struck=new Set();
  let lastHit=null;
  for(const h of hits){
    if(struck.size===limit||(surface&&h.distance>=surface.distance))break;
    if(struck.has(h.object))continue;
    struck.add(h.object);
    lastHit=h;
    const a=actors.get(h.object);
    const head=h.point.distanceTo(a.head.localToWorld(v(0,.12,.03)))<.19*a.scale;
    a.hp-=head?3:kit.damage;
    a.flinch=1;hit=.16;
    hitType=head?'head':a.hp<=0?'kill':'hit';
    fx.burst(h.point,true);
    if(a.hp<=0)registerKill(a,head);
  }
  if(surface&&!lastHit)fx.burst(surface.point,false);
  if(surface&&(!lastHit||surface.distance-lastHit.distance<5)){
    const n=surface.face.normal.clone().transformDirection(surface.object.matrixWorld);
    fx.stamp(surface.point,n,!!lastHit,lastHit?1.15:.36);
  }
  if(!ammo)refill();
}
// Rebuild a half-metre distance field only when the player changes cells.
const cols=23,rows=117,total=cols*rows,dist=new Int16Array(total),queue=new Int16Array(total);
const cell=p=>clamp(Math.round(p.z*2)+90,0,rows-1)*cols+clamp(Math.round(p.x*2)+11,1,cols-2);
const cx=i=>(i%cols-11)/2,cz=i=>(Math.floor(i/cols)-90)/2;
const blocked=Uint8Array.from({length:total},(_,i)=>{
  const p=v(cx(i),0,cz(i));
  collide(p);
  return i%cols===0||i%cols===cols-1||p.x!==cx(i)||p.z!==cz(i);
});
let previous=-1;
function navigate(){
  const start=cell(player);
  if(start===previous)return;
  previous=start;dist.fill(-1);dist[start]=0;queue[0]=start;
  let end=1;
  for(let j=0;j<end;j++){
    const i=queue[j];
    for(const k of [i-1,i+1,i-cols,i+cols]){
      if(dist[k]===-1&&!blocked[k]){dist[k]=dist[i]+1;queue[end++]=k}
    }
  }
}
function animateWalker(a,dt){
  const p=a.mesh.position;
  if(a.hp<=0){
    a.fall+=dt;
    a.pose(time,0,0,0,clamp(a.fall*2.2));
    if(a.fall>2.1){
      spawn(a,Math.random()*3-1.5,player.z-19-Math.random()*7);
      collide(p);
      a.pose(time,.5,0,0,0);
    }
    return;
  }
  const x=player.x-p.x,z=player.z-p.z,d=max(.001,hypot(x,z));
  a.phase+=dt*(3.8+a.speed);
  a.cool=max(0,a.cool-dt);a.flinch=max(0,a.flinch-dt*6);
  a.mesh.rotation.y=Math.atan2(x,z);
  if(running&&d>1.05){
    const pace=a.speed*dt*(1+.32*sin(a.phase))*(1-a.flinch);
    let vx=x/d,vz=z/d;
    if(d>1.6){
      const i=cell(p);
      let best=Infinity;
      for(const k of [i-1,i+1,i-cols,i+cols,i-cols-1,i-cols+1,i+cols-1,i+cols+1]){
        if(dist[k]===undefined||dist[k]<0||blocked[k])continue;
        const ax=cx(k)-p.x,az=cz(k)-p.z,l=max(.01,hypot(ax,az));
        const score=dist[k]-.95*(ax*x+az*z)/(d*l);
        if(score<best){best=score;vx=ax/l;vz=az/l}
      }
    }
    p.x+=pace*(vx+.105*sin(a.phase));p.z+=pace*vz;
    for(const other of horde){
      if(other===a||other.hp<=0)continue;
      const q=other.mesh.position,l=max(.001,hypot(p.x-q.x,p.z-q.z));
      if(l<.74){p.x+=(p.x-q.x)*(.74-l)*dt*6/l;p.z+=(p.z-q.z)*(.74-l)*dt*6/l}
    }
    collide(p);
  }else if(running&&d<=1.35&&!a.cool&&!deadTime){
    hp=takeDamage(kit,hp,15);a.cool=1.35;deadTime=.58;u.wound.value=1;
  }
  a.pose(time,running&&d>1?.91:.15,max(0,(a.cool-1)*2.84),a.flinch,0);
}
function updateLabel(id,value){
  const label=$(id),text=String(value);
  if(label.textContent!==text)label.textContent=text;
}
function hud(){
  const reticle=$('reticle');
  const marker=hit?hitType:'';
  if(reticle.dataset.hit!==marker)reticle.dataset.hit=marker;
  reticle.classList.toggle('zoom',aim>.85);
  $('notice').hidden=notice<=0;
  updateLabel('hp',hp);
  $('health').style.transform='scaleX('+hp/100+')';
  $('vitals').classList.toggle('critical',hp<=30);
  updateLabel('armor',kit.armor?'+'+kit.armor+' ARMOR':'');
  updateLabel('ammo',ammo);
  $('reload').classList.toggle('empty',ammo<=5&&!reload);
  updateLabel('load',reload?'Reloading':'Carbine');
  $('rounds').style.transform='scaleX('+(reload?1-reload/kit.reloadTime:ammo/kit.capacity)+')';
}
function frame(now){
  const elapsed=(now-last)/1000,dt=started&&!running?0:clamp(elapsed,0,.083);
  last=now;time+=dt;
  const active=running?dt:0;
  const {dx,dy,x,z,fire,aim:zoom}=input.sample(active,fireDelay<=active||reload>0);
  // Resolve the current look direction before raycasting even during a burst.
  aim+=((zoom?1:0)-aim)*(1-Math.exp(-dt*16));
  const sens=1-.5*aim;
  yaw-=dx*sens;pitch=clamp(pitch-dy*sens,-1.22,1.16);
  const blur=sens*(fire ? .115 : .39);
  u.turn.value.set(-dx*blur,dy*blur);
  camera.zoom=1+aim*.45;camera.updateProjectionMatrix();
  const stride=min(1,hypot(x,z)),speed=active*3.55/max(1,hypot(x,z));
  step+=active*stride*9;
  player.x+=speed*(x*cos(yaw)+z*sin(yaw));player.z+=speed*(z*cos(yaw)-x*sin(yaw));
  collide(player);player.x=clamp(player.x,-4.95,4.95);player.z=clamp(player.z,-18,12);
  player.y=1.53+.024*stride*sin(step);
  u.wound.value=max(0,u.wound.value-dt*2.5);
  u.flash.value=max(0,u.flash.value-dt*18);
  camera.rotation.set(pitch+.039*u.wound.value,yaw,.033*u.wound.value);
  deadTime=max(0,deadTime-active);hit=max(0,hit-active);notice=max(0,notice-active);
  // Carry fractional cooldown across frames for a steady fire rate at low FPS.
  fireDelay=fire&&fireDelay>0?fireDelay-active:max(0,fireDelay-active);
  if(reload){
    reload=max(0,reload-active);
    if(!reload)ammo=kit.capacity;
  }
  if(running)navigate();
  for(const a of horde)animateWalker(a,running?dt:dt*.36);
  if(!hp&&running)play(false);
  if(running&&fire&&!reload&&fireDelay<=0){
    for(const a of horde)a.mesh.updateMatrixWorld();
    shoot();
  }
  gun.move(time,step,stride,clamp(fireDelay/kit.interval),reload/kit.reloadTime,aim,
    clamp(dx*.056,-.02,.02),clamp(dy*.056,-.02,.02));
  fx.update(dt,time);
  if(running)hud();
  ctx.render(time,elapsed);
  requestAnimationFrame(frame);
}
frame(last);
$('status').textContent='SECTOR 07   /   SURVIVAL';
$('start').disabled=false;
document.body.classList.add('ready');
