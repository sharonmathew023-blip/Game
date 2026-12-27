import * as T from '../vendor/three.module.min.js';
import {v,clamp,sin,cos,hypot,min,max} from './geometry.js';
import {rendererFor} from './renderer.js';
import {city} from './city.js';
import {infected} from './infected.js';
import {effects} from './effects.js';
import {carbine} from './weapon.js';

const $=id=>document.getElementById(id), canvas=document.querySelector('canvas');
const ctx=rendererFor(canvas), {camera,uniforms:u}=ctx, street=city(ctx), gun=carbine(ctx), fx=effects(ctx);
const horde=Array.from({length:8},(_,i)=>infected(ctx,street,i));
const stages=['Night street','Ruins','Normal maps','Roughness','Ambient occlusion','HDR sunset','Dynamic shadows','Decals','Skin scattering','Particles','Volumetric mist','Motion blur','Film grade'];
stages.forEach((name,i)=>$('stage').add(new Option(String(i).padStart(2,'0')+'  /  '+name,i)));
function stage(n){
  $('stage').value=n;
  u.stage.value=n;
  street.stage(n);
}
stage(12);
$('stage').onchange=e=>{stage(+e.target.value);e.target.blur()};

const player=camera.position, keys=new Set(), ray=new T.Raycaster(), center=new T.Vector2();
let running=false,hp,kills,ammo,reload,fireDelay,hit,yaw,pitch,step,aim,deadTime;
let queued=false,started=false,firing=false,sighting=false,dx=0,dy=0,mx=0,my=0,time=0,last=performance.now();
function spawn(a,x,z){
  a.mesh.position.set(x,0,z);
  a.mesh.scale.setScalar(a.scale);
  a.hp=3;a.cool=0;a.flinch=0;a.fall=0;
  a.speed=.59+Math.random()*.42+min(1.25,kills*.029);
}
function reset(){
  player.set(0,1.53,0);
  yaw=step=kills=reload=hit=fireDelay=aim=deadTime=0;
  pitch=-.035;hp=100;ammo=24;
  u.wound.value=u.flash.value=0;
  fx.reset();
  [[-1.05,-4.35],[1.27,-6.9],[0,-9.6],[-1.52,-12],[1.95,-14],[.74,-16],[-.68,-19],[1,-23]].forEach(([x,z],i)=>spawn(horde[i],x,z));
}
reset();
function clearInput(){
  keys.clear();mx=my=dx=dy=0;queued=firing=sighting=false;
  $('stick').firstElementChild.style.transform='';
}
function play(on,mouse=false){
  if(on&&!hp)reset();
  running=on;started=true;
  document.body.classList.toggle('playing',on);
  $('pause').hidden=!on;
  clearInput();
  if(!on){
    document.exitPointerLock?.();
    $('status').textContent=hp?'STREET PAUSED':'OVERRUN  /  '+kills+' DOWN';
    $('start').textContent=hp?'RESUME ▸':'TRY AGAIN ▸';
  }else if(mouse){
    try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
  }
}
$('start').onclick=e=>{e.target.blur();play(true,e.pointerType==='mouse')};
$('pause').onclick=()=>play(false);
document.onpointerlockchange=()=>{if(!document.pointerLockElement&&running)play(false)};
window.onblur=()=>{if(running)play(false)};
function refill(){if(running&&ammo<24&&!reload)reload=1.32}
$('reload').onclick=refill;
window.onkeydown=e=>{
  if(e.target.tagName==='SELECT')return;
  if(e.code==='KeyP'&&!e.repeat)play(!running,true);
  if(!running)return;
  if(e.code==='KeyR')refill();
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)queued=true}
  keys.add(e.code);
};
window.onkeyup=e=>keys.delete(e.code);
function drag(el,down,move,up){
  let id=null,x,y;
  el.onpointerdown=e=>{
    if(!running||id!==null)return;
    id=e.pointerId;x=e.clientX;y=e.clientY;
    if(!document.pointerLockElement)el.setPointerCapture(id);
    down(e);
  };
  el.onpointermove=e=>{
    if(e.pointerId!==id||document.pointerLockElement)return;
    move(e.clientX-x,e.clientY-y,e);x=e.clientX;y=e.clientY;
  };
  el.onpointercancel=el.onpointerup=e=>{
    if(e.pointerId===id){id=null;up(e)}
  };
}
function look(x,y){dx+=x;dy+=y}
document.onmousemove=e=>{if(running&&document.pointerLockElement)look(e.movementX,e.movementY)};
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onmousedown=e=>{
  if(running&&e.button===0)queued=firing=true;
  if(running&&e.button===2)sighting=true;
};
window.onmouseup=e=>{
  if(e.button===0)firing=false;
  if(e.button===2)sighting=false;
};
drag(canvas,()=>{},(x,y)=>look(x*1.7,y*1.7),()=>{});
drag($('fire'),()=>queued=firing=true,look,()=>firing=false);
$('aim').onclick=()=>sighting=!sighting;
function stick(e){
  const b=$('stick').getBoundingClientRect();
  mx=(e.clientX-b.left-44)/32;my=(e.clientY-b.top-44)/32;
  const l=max(1,hypot(mx,my));mx/=l;my/=l;
  $('stick').firstElementChild.style.transform='translate('+mx*28+'px,'+my*28+'px)';
}
drag($('stick'),stick,(_,__,e)=>stick(e),()=>{mx=my=0;$('stick').firstElementChild.style.transform=''});

// Resolve in car-local coordinates so slanted bumpers stay solid.
function collide(p){
  if(!u.stage.value)return;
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
  fireDelay=.137;ammo--;u.flash.value=1;
  if(!ammo)refill();
  camera.updateMatrixWorld();
  ray.setFromCamera(center,camera);
  const solids=u.stage.value?street.hard:[street.hard[0],street.shell];
  const surface=ray.intersectObjects(solids,false)[0];
  const hits=ray.intersectObjects(horde.filter(a=>a.hp>0).map(a=>a.mesh),false);
  const h=hits[0];
  const blood=h&&(!surface||h.distance<surface.distance);
  if(blood){
    const a=horde.find(a=>a.mesh===h.object);
    const head=h.point.distanceTo(a.head.localToWorld(v(0,.12,.03)))<.19*a.scale;
    a.hp-=head?3:1;a.flinch=1;hit=.14;
    fx.burst(h.point,true);
    if(a.hp<=0){
      kills++;
      if(u.stage.value>=7)fx.stamp(a.mesh.position.clone().setY(.025),v(0,1,0),true,1.6);
    }
  }else if(surface)fx.burst(surface.point,false);
  if(surface&&u.stage.value>=7&&(!blood||surface.distance-h.distance<5)){
    const n=surface.face.normal.clone().transformDirection(surface.object.matrixWorld);
    fx.stamp(surface.point,n,blood,blood?1.15:.36);
  }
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
  if(!u.stage.value)return;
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
    if(u.stage.value&&d>1.6){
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
    hp=max(0,hp-15);a.cool=1.35;deadTime=.58;u.wound.value=1;
  }
  a.pose(time,running&&d>1?.91:.15,max(0,(a.cool-1)*2.84),a.flinch,0);
}
function frame(now){
  const elapsed=(now-last)/1000,dt=started&&!running?0:clamp(elapsed,0,.083);
  last=now;time+=dt;
  const active=running?dt:0;
  const sens=.0025*(1-.54*aim);
  yaw-=dx*sens;pitch=clamp(pitch-dy*sens,-1.22,1.16);
  u.turn.value.set(-dx*sens*.39,dy*sens*.39);
  aim+=((sighting?1:0)-aim)*(1-Math.exp(-dt*16));
  camera.zoom=1+aim*.45;camera.updateProjectionMatrix();
  let x=mx+keys.has('KeyD')-keys.has('KeyA'),z=my+keys.has('KeyS')-keys.has('KeyW');
  const stride=min(1,hypot(x,z)),speed=active*3.55/max(1,hypot(x,z));
  step+=active*stride*9;
  player.x+=speed*(x*cos(yaw)+z*sin(yaw));player.z+=speed*(z*cos(yaw)-x*sin(yaw));
  collide(player);player.x=clamp(player.x,-4.95,4.95);player.z=clamp(player.z,-18,12);
  player.y=1.53+.024*stride*sin(step);
  u.wound.value=max(0,u.wound.value-dt*2.5);
  u.flash.value=max(0,u.flash.value-dt*18);
  camera.rotation.set(pitch+.039*u.wound.value,yaw,.033*u.wound.value);
  deadTime=max(0,deadTime-active);hit=max(0,hit-active);fireDelay=max(0,fireDelay-active);
  if(reload){
    reload=max(0,reload-active);
    if(!reload)ammo=24;
    queued=false;
  }
  if(running)navigate();
  for(const a of horde)animateWalker(a,running?dt:dt*.36);
  if(!hp&&running)play(false);
  if(running&&(queued||firing||keys.has('Space'))&&!reload&&!fireDelay){
    for(const a of horde)a.mesh.updateMatrixWorld();
    shoot();queued=false;
  }
  gun.move(time,step,stride,fireDelay/.137,reload/1.32,aim,clamp(dx*.00014,-.02,.02),clamp(dy*.00014,-.02,.02));
  dx=dy=0;
  fx.update(dt,time);
  $('reticle').textContent=hit?'×':aim>.8?'':'+';
  $('hp').textContent=hp;$('ammo').textContent=reload?'RLD':ammo;$('kills').textContent=kills+' DOWN';
  ctx.render(time,elapsed);
  requestAnimationFrame(frame);
}
frame(last);
$('status').textContent='SECTOR 07   /   SURVIVAL';
$('start').disabled=false;
document.body.classList.add('ready');
