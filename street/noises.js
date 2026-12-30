// Noisy street obstacles and their visual noise ring icons.
// They make a sound at their own spot, never at the exact player position.
import * as T from '../vendor/three.module.min.js';
import {Batch,CLOTH,STEEL,GLASS,PAINT,RUST,random,PI,sin,clamp} from './geometry.js?v=dz6';

export const NOISE_PROPS=[
  {id:'village-glass',kind:'glass',x:2.6,z:-10.5,label:'BROKEN GLASS'},
  {id:'village-cans',kind:'cans',x:-2.9,z:-23.2,label:'TIN CANS'},
  {id:'village-bucket',kind:'bucket',x:2.7,z:-27.4,label:'BUCKET'},
  {id:'village-leaves',kind:'leaves',x:-2.4,z:-38.2,label:'DRY LEAVES'},
  {id:'village-bottles',kind:'bottles',x:3.35,z:.8,label:'HANGING BOTTLES'},
  {id:'village-gate',kind:'gate',x:7.1,z:-18.2,label:'LOOSE GATE'},
  {id:'town-glass',kind:'glass',x:3.0,z:-66.4,label:'BROKEN GLASS'},
  {id:'town-cans',kind:'cans',x:-2.9,z:-76.8,label:'TIN CANS'},
  {id:'town-bucket',kind:'bucket',x:2.17,z:-84.68,label:'BUCKET'},
  {id:'town-gate',kind:'gate',x:-6.61,z:-40.91,label:'LOOSE GATE'},
  {id:'town-leaves',kind:'leaves',x:-3.12,z:-97.85,label:'DRY LEAVES'},
  {id:'town-bottles',kind:'bottles',x:3.3,z:-101.2,label:'HANGING BOTTLES'},
  {id:'town-generator',kind:'generator',x:-6.3,z:-109.4,label:'GENERATOR'}
];
export const RING_COLORS={glass:0xbfe9ff,cans:0xffd166,bucket:0xffd166,gate:0xffd166,leaves:0xe3b878,bottles:0x9ff0d6,generator:0xff9d5c,alarm:0xff6b4a,bottle:0x7ef0c8,stone:0x7ef0c8,shot:0xff6b4a};
export function ringColor(kind){return RING_COLORS[kind]||0xffd166}

function buildProp(b,def,index){
  const {x,z,kind}=def,r=random(900+index*77);
  if(kind==='glass'){
    for(let i=0;i<9;i++){
      const a=r(0,PI*2),d=r(.05,.55),px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;
      b.box(px,.035,pz,r(.07,.19),.014,r(.04,.14),i%3?0xa9ded7:0xd9f4f0,GLASS,0,r(0,PI));
    }
  }else if(kind==='cans'){
    for(let i=0;i<4;i++){
      const px=x+r(-.35,.35),pz=z+r(-.3,.3);
      b.rod([px,.012,pz],[px+r(-.04,.04),.21,pz+r(-.04,.04)],.052,i%2?0xb7b9b3:0xa5432f,STEEL,.052,8);
    }
  }else if(kind==='bucket'){
    b.rod([x,0,z],[x,.30,z],.19,0x4f7ea8,STEEL,.16,10);
    b.rod([x,.30,z],[x,.33,z],.205,0x7fa8c8,STEEL,.2,10);
    b.box(x,.03,z,.3,.02,.18,0x2f4d66,STEEL,.4);
    for(const side of [-1,1])b.rod([x+side*.18,.3,z],[x+side*.06,.44,z],.012,0x8a979e,STEEL,.012,5);
  }else if(kind==='gate'){
    b.box(x,.62,z,1.15,1.12,.055,0x3f7460,STEEL,0,.78,.1);
    for(let i=0;i<5;i++){
      const off=-.44+i*.22;
      b.box(x+Math.cos(.78)*off,.6,z-Math.sin(.78)*off,.04,1.16,.075,0x4f8a72,STEEL,0,.78);
    }
    b.box(x,.12,z,.9,.06,.12,0x6f7a74,STEEL,0,.78);
  }else if(kind==='leaves'){
    for(let i=0;i<14;i++){
      const px=x+r(-.7,.7),pz=z+r(-.55,.55);
      b.box(px,.025,pz,r(.1,.28),.014,r(.07,.17),[0x9b6b32,0xb9823c,0x7c5528][i%3],CLOTH,0,r(0,PI));
    }
  }else if(kind==='bottles'){
    for(const side of [-1,1]){
      b.rod([x+side*.62,0,z],[x+side*.62,2.0,z],.045,0x5b4632,CLOTH,.038,6);
      b.box(x+side*.62,.035,z,.22,.07,.22,0x43463f,STEEL);
    }
    b.rod([x-.62,1.98,z],[x,1.86,z],.012,0x9e9a84,CLOTH,.012,5);
    b.rod([x,1.86,z],[x+.62,1.98,z],.012,0x9e9a84,CLOTH,.012,5);
    for(let i=0;i<4;i++){
      const bx=x-.3+i*.2,h=1.86-.045*(1-Math.abs(-.3+i*.2)/.3),drop=r(.26,.44);
      b.rod([bx,h,z],[bx,h-drop+.15,z],.008,0xc9c2a0,CLOTH,.008,4);
      b.rod([bx,h-drop+.15,z],[bx,h-drop,z],.032,0x8fb9a0,GLASS,.052,8);
    }
  }else if(kind==='generator'){
    b.box(x,.34,z,.92,.64,.62,0x5c665f,STEEL,.15);
    b.box(x,.33,z+.33,.7,.32,.05,0xa9672f,PAINT,.15);
    b.rod([x+.28,.7,z-.1],[x+.28,1.02,z-.1],.055,0x3d4440,RUST,.055,7);
    b.box(x,.71,z,.98,.075,.68,0x777f76,STEEL,.15);
    b.box(x-.25,.6,z+.34,.13,.1,.04,0xff5d3a,PAINT,.15);
    for(const side of [-1,1])b.rod([x+side*.36,0,z],[x+side*.36,.1,z],.07,0x232725,STEEL,.07,6);
  }
}

export function createNoiseProps(ctx,streetRoot){
  const root=new T.Group();root.name='NoisyObstacles';(streetRoot||ctx.scene).add(root);
  NOISE_PROPS.forEach((def,i)=>{
    const b=new Batch();buildProp(b,def,i);b.mesh(root,ctx.world,false);
  });
  return {root,props:NOISE_PROPS.map(def=>({...def,cooldown:def.kind==='generator'?1.2:.6}))};
}
export function resetNoiseProps(state){
  for(const p of state.props)p.cooldown=p.kind==='generator'?1.2:.6;
}
// Step or bump near a prop, and the generator hums on its own timer.
export function stepNoiseProps(state,x,z,dt,active=true){
  const events=[];
  for(const p of state.props){
    p.cooldown=Math.max(0,p.cooldown-dt);
    if(!active)continue;
    if(p.kind==='generator'){
      if(p.cooldown<=0){p.cooldown=2.8;events.push({prop:p,kind:p.kind,x:p.x,z:p.z,label:p.label});}
      continue;
    }
    if(p.cooldown>0)continue;
    const reach=p.kind==='glass'?.85:p.kind==='bottles'?1.05:.95;
    if(Math.hypot(x-p.x,z-p.z)<=reach){
      p.cooldown=p.kind==='glass'?2.4:3.8;
      events.push({prop:p,kind:p.kind,x:p.x,z:p.z,label:p.label});
    }
  }
  return events;
}

// Expanding ground ring at the noise spot and a small thrown object arc.
export function createNoiseFx(ctx,streetRoot){
  const root=new T.Group();root.name='NoiseRings';(streetRoot||ctx.scene).add(root);
  const ringGeo=new T.RingGeometry(.72,1,28);
  const rings=Array.from({length:8},()=>{
    const mat=new T.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending});
    const mesh=new T.Mesh(ringGeo,mat);mesh.rotation.x=-PI/2;mesh.visible=false;mesh.renderOrder=3;root.add(mesh);
    return {mesh,mat,life:0,max:.8,size:2.2};
  });
  let next=0;
  function ring(x,z,radius=6,color=ringColor('glass'),y=.16){
    const r=rings[next];next=(next+1)%rings.length;
    r.mesh.position.set(x,y,z);r.mesh.visible=true;
    r.mat.color.setHex(color);r.mat.opacity=.95;
    r.max=3.4;r.life=r.max;r.size=clamp(radius*.34,2.2,5.2);
    r.mesh.scale.setScalar(.5);
  }
  const projGeo=new T.SphereGeometry(.055,6,5);
  const projs=Array.from({length:4},()=>{
    const mat=new T.MeshBasicMaterial({color:0xcfd8d2});
    const mesh=new T.Mesh(projGeo,mat);mesh.visible=false;root.add(mesh);
    return {mesh,mat,life:0,max:.45,x0:0,z0:0,x1:0,z1:0,kind:'stone'};
  });
  let pnext=0;
  function projectile(from,to,kind='stone'){
    const p=projs[pnext];pnext=(pnext+1)%projs.length;
    p.x0=from.x;p.z0=from.z;p.x1=to.x;p.z1=to.z;p.life=p.max=.45;p.kind=kind;
    p.mat.color.setHex(kind==='bottle'?0x9fe0c4:kind==='grenade'?0x6c7a55:0xc8cfc8);
    p.mesh.visible=true;p.mesh.scale.setScalar(kind==='bottle'||kind==='grenade'?1.25:1);
  }
  function update(dt){
    for(const r of rings){
      if(r.life<=0)continue;
      r.life-=dt;
      if(r.life<=0){r.mesh.visible=false;continue}
      const t=1-r.life/r.max;
      r.mesh.scale.setScalar(.5+t*r.size);
      r.mat.opacity=.92*(1-t*t*t);
    }
    for(const p of projs){
      if(p.life<=0)continue;
      p.life-=dt;
      if(p.life<=0){p.mesh.visible=false;continue}
      const t=1-p.life/p.max;
      p.mesh.position.set(p.x0+(p.x1-p.x0)*t,.95+sin(PI*t)*1.25,p.z0+(p.z1-p.z0)*t);
    }
  }
  function reset(){for(const r of rings){r.life=0;r.mesh.visible=false}for(const p of projs){p.life=0;p.mesh.visible=false}}
  return {root,ring,projectile,update,reset,rings};
}
