import * as T from '../vendor/three.module.min.js';
import {Batch,STEEL,GLASS,CLOTH} from './geometry.js?v=dz6';

export const SPOTS=[
  ['glass',0,-145,18],['cans',-2,-138,14],['bucket',2,-133,16],
  ['bottles',0,-115,17],['glass',-4.7,-86,18],['cans',4.7,-76,14],
  ['leaves',0,-52,9],['bucket',1,-30,16],['bottles',-3,-21,17],
  ...[-43,-17].flatMap(z=>[-6.2,6.2].map(x=>['gate',x,z,18]))
].map(([kind,x,z,radius])=>({kind,x,z,radius}));
export function stoneLanding(p,yaw,clear){
  for(let d=10;d>=1.5;d-=.25){
    const x=p.x-Math.sin(yaw)*d,z=p.z-Math.cos(yaw)*d;
    if(clear(p.x,p.z,x,z))return {x,z};
  }
  return null;
}
export function streetSounds(ctx,sound,emit){
  const b=new Batch();
  const spots=SPOTS.map(s=>({...s,inside:false}));
  for(const {x,z,kind} of spots){
    if(kind==='gate')continue; // existing hinges on the village compounds
    if(kind==='bucket'){
      b.rod([x,.04,z],[x,.35,z],.12,0x946a48,STEEL,.17,9);
      b.rod([x,.35,z],[x,.36,z],.15,0x282c2c,STEEL,.15,9);
    }else if(kind==='cans'||kind==='bottles'){
      for(let i=-1;i<=1;i++){
        const u=x+i*.22,v=z+i*i*.12;
        b.rod([u,.11,v],[u,.11,v+.21],.07,kind==='cans'?0xd9a565:0x4d997d,STEEL,.07,7);
        if(kind==='bottles')b.rod([u,.11,v+.21],[u,.11,v+.32],.04,0x4d997d,GLASS,.025,6);
      }
    }else for(let i=0;i<22;i++){
      const r=.18+.024*i,glass=kind==='glass';
      b.chip(x+Math.cos(i*2.4)*r,.073,z+Math.sin(i*2.4)*r,.16,.025,.09,
        glass?(i%2?0xe3f8f4:0x82abba):0xb58045,glass?STEEL:CLOTH,0,i,0);
    }
  }
  const props=b.mesh(ctx.scene,ctx.world,false);
  const ring=new T.Mesh(new T.RingGeometry(.955,1,48),new T.MeshBasicMaterial({color:0xffc066,transparent:true,depthWrite:false,side:T.DoubleSide}));
  ring.rotation.x=-Math.PI/2;ring.visible=false;ctx.scene.add(ring);
  const stone=new T.Mesh(new T.IcosahedronGeometry(.085,0),new T.MeshBasicMaterial({color:0xbeb3a0}));
  stone.visible=false;ctx.scene.add(stone);
  let arc=null,wait=0,pulse=null,previousAlarm=null;
  function hit(s){
    pulse={...s,age:0};
    if(s.kind!=='alarm')sound.clatter(s.kind);
    emit(s,s.radius,false,s.kind);
    ring.position.set(s.x,.115,s.z);
  }
  function toss(p,yaw,clear){
    if(wait>0)return false;
    const end=stoneLanding(p,yaw,clear);
    if(!end)return false;
    arc={x:p.x,z:p.z,end,elapsed:0};wait=2.5;
    return true;
  }
  function update(dt,p,ground,alarm){
    wait=Math.max(0,wait-dt);
    if(arc){
      const t=Math.min(1,(arc.elapsed+=dt)/.64);
      stone.visible=true;
      stone.position.set(arc.x+(arc.end.x-arc.x)*t,1.34*(1-t)+4*t*(1-t)+.1,arc.z+(arc.end.z-arc.z)*t);
      if(t===1){hit({...arc.end,kind:'stone',radius:20});arc=null;stone.visible=false}
    }
    for(const s of spots){
      const inside=ground&&Math.hypot(p.x-s.x,p.z-s.z)<(s.kind==='gate'?1.12:.81);
      if(inside&&!s.inside)hit(s);
      s.inside=inside;
    }
    if(alarm?.point&&previousAlarm!==alarm)hit({...alarm.point,kind:'alarm',radius:24});
    previousAlarm=alarm;
    if(pulse&&(pulse.age+=dt)>1.65)pulse=null;
    ring.visible=!!pulse;
    if(pulse){
      ring.scale.setScalar(.5+pulse.age*2.15);
      ring.material.opacity=Math.min(1,(1.65-pulse.age)*1.6);
    }
  }
  return {update,toss,get pulse(){return pulse},get wait(){return wait},reset(){
    arc=pulse=previousAlarm=null;wait=0;ring.visible=stone.visible=false;
    for(const s of spots)s.inside=false;
    props.visible=true;
  }};
}
