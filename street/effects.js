import {perches,flight} from './dusk.js?v=dz63';
import * as T from '../vendor/three.module.min.js';
import {Batch,drawn, random, v, sin, cos, PI, clamp} from './geometry.js?v=dz6';

function splatter(isBlood,seed) {
  const r=random(seed);
  return drawn(256,256,c=>{
    const spot=(x,y,w,h,color)=>{
      c.fillStyle=color;
      c.beginPath(); c.ellipse(x,y,w,h,0,0,PI*2);c.fill();
    };
    if(isBlood){
      for(let i=0;i<440;i++){
        const a=r(0,2*PI),d=113*Math.pow(r(),2.2),s=r(.4,2.6)+14*Math.pow(1-d/114,9)*r();
        spot(127+cos(a)*d,128+sin(a)*d,s,s*r(.7,1.91),i%3?'#4a0704':'#260500');
      }
      for(let i=0;i<36;i++){
        const a=r(0,2*PI),rad=r(10,42);
        c.save();c.translate(128+cos(a)*rad,128+sin(a)*rad);c.rotate(a+.08);
        spot(0,0,r(5,39),r(.5,2.3),'#530a04');c.restore();
      }
    }else{
      const g=c.createRadialGradient(128,128,0,128,128,96);
      g.addColorStop(0,'#100d0a');g.addColorStop(.24,'#211714');g.addColorStop(1,'rgba(32,20,11,0)');
      c.fillStyle=g;c.fillRect(0,0,256,256);
      for(let i=0;i<121;i++){
        const a=r(0,6.28),l=r(19,110);
        spot(128+cos(a)*l,128+sin(a)*l,r(.4,4.1),r(1,4.6),i%2?'#483427':'#1d1413');
      }
      spot(128,128,23,19,'#7d7265');spot(128,131,21,17,'#0a0908');
    }
  });
}
export function effects(ctx) {
  const {scene,uniforms}=ctx,r=random(604);
  const stampGroup=new T.Group();scene.add(stampGroup);
  const stamps=[splatter(false,569),splatter(true,4501),splatter(true,379)].map(map=>
    new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3}));
  const decalGeom=new T.PlaneGeometry(1,1);
  const ring=[],forward=v(0,0,1),up=v(0,1,0);
  let cursor=0;
  function stamp(pos,normal,blood,radius,permanent=false){
    const id=blood?(r()<.5?1:2):0;
    let m=permanent?null:ring[cursor];
    if(!m){
      m=new T.Mesh(decalGeom,stamps[id]);stampGroup.add(m);
      if(!permanent)ring[cursor]=m;
    }
    if(!permanent)cursor=(cursor+1)%72;
    m.material=stamps[id];m.visible=true;
    m.position.copy(pos).addScaledVector(normal,.011);
    m.quaternion.setFromUnitVectors(forward,normal);
    m.rotateZ(r(0,6.28));m.scale.set(radius,radius*r(.78,1.24),1);
    m.renderOrder=2;
  }
  for(let i=0;i<29;i++){
    const a=i<7;
    stamp(v(a?-.94+r(-.68,.67):r(-4.5,4.5),.024,a?-2.9+r(-.55,.49):r(-19,7)),up,true,r(.24,1.59),true);
  }
  // A pool of world-space impact particles plus shader-animated ash, dust and embers.
  const N=1660, free=208, geo=new T.BufferGeometry();
  const coords=new Float32Array(N*3), info=new Float32Array(N*4), velocity=new Float32Array(free*3);
  for(let i=free;i<N;i++){
    const a=uniforms.barrel.value, fire=i>1509;
    coords.set(fire?[a.x+r(-.247,.247),.858,a.z+r(-.244,.244)]:[r(-6.6,6.6),r(0,9),r(-30,10)],i*3);
    info.set([fire?(i>1601?4:3):(i%7===0?2:1),r(0,1),r(.013,.043),r(.25,1.07)],i*4);
  }
  const posAtt=new T.BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage);
  const infoAtt=new T.BufferAttribute(info,4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',posAtt);geo.setAttribute('params',infoAtt);
  const points=new T.Points(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{time:uniforms.time,screen:{value:1}},
    vertexShader:`
    attribute vec4 params;
    uniform float time,screen;
    varying vec4 color;
    varying float flame;
    void main(){
      float k=params.x, a=params.y, s=params.z, w=params.w;
      vec3 p=position;
      flame=0.;
      if(k==1.||k==2.){
        p.y=mod(p.y-time*(.17+.31*w),9.);
        p.x+=sin(time*.54+12.*a)*.67;
        p.z+=.39*cos(time*.75+a*18.);
        color=k==2.?vec4(1.85,.718,.188,.88):vec4(.87,.885,.801,.51);
      }else if(k==3.||k==4.){
        float f=fract(a+time*(.58+w*.81));
        p.y+=f*(k==3.?1.06*w:3.2);
        p.x+=f*f*.34+.083*sin(f*9.+a*8.);
        if(k==3.){s=.63*(1.-f);flame=1.;}
        color=vec4(2.23,1.1-f,.197*(1.-f),1.-f*f);
      }else if(k==-3.){
        color=vec4(.64,.71,.71,a*.18);
        s*=1.+(1.-a)*2.;
      }else if(k==-5.){
        color=vec4(.62,.89,1.,a);
      }else if(k==-4.){
        color=vec4(.48,.41,.29,a*.6);
      }else if(k<0.){
        color=k==-1.?vec4(.603,.035,.014,a):vec4(1.54,.87,.115,a);
        if(k==-1.)s*=1.+(1.-a)*2.6;
      }else{color=vec4(0.);s=0.;}
      vec4 eye=modelViewMatrix*vec4(p,1.);
      color.a*=smoothstep(.37,1.87,-eye.z);
      gl_Position=projectionMatrix*eye;
      gl_PointSize=clamp(s*screen/max(.05,-eye.z),1.,92.);
    }`,
    fragmentShader:`
    varying vec4 color;
    varying float flame;
    void main(){
      vec2 d=gl_PointCoord*2.-1.;
      d.x*=1.+flame*.67;
      float a=1.-smoothstep(.02,1.,dot(d,d));
      gl_FragColor=vec4(color.rgb,color.a*a);
    }`
  }));
  points.frustumCulled=false;points.renderOrder=4;scene.add(points);
  let next=0;
  function smoke(origin){
    for(let i=0;i<5;i++){
      const j=next;next=(next+1)%free;
      origin.toArray(coords,j*3);
      info.set([-3,1,r(.047,.116),r(1.82,3.65)],j*4);
      velocity.set([r(-.21,.21),r(.31,.73),r(-.27,.27)],j*3);
    }
  }
  function burst(hit,blood,metal=false,glass=false){
    for(let i=0;i<(blood||glass?24:11);i++){
      const j=next;next=(next+1)%free;
      hit.toArray(coords,j*3);
      info.set([blood?-1:glass?-5:metal?-2:-4,1,r(.023,blood?.103:.043),r(1.66,3.9)],j*4);
      velocity.set([r(-1.45,1.45),r(-.39,2.8),r(-1.38,1.38)],j*3);
    }
  }
  const glow=drawn(128,128,c=>{
    const f=c.createRadialGradient(64,64,0,64,64,64);
    f.addColorStop(0,'white');f.addColorStop(.145,'rgba(255,255,255,.62)');
    f.addColorStop(.48,'rgba(255,255,255,.163)');f.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=f;c.fillRect(0,0,128,128);
  });
  const bulbs=[];
  function halo(p,w,h,color,intensity,kind){
    const s=new T.Sprite(new T.SpriteMaterial({map:glow,color,transparent:true,opacity:intensity,
      blending:T.AdditiveBlending,depthWrite:false}));
    s.scale.set(w,h,1);s.position.copy(p);s.renderOrder=3;
    bulbs.push({s,intensity,kind});scene.add(s);
  }
  for(const p of uniforms.head.value){
    const a=p.clone().addScaledVector(uniforms.beamDir.value,.16);
    halo(a,1.98,1.63,0xffdd92,.48,1);halo(a,4.26,.104,0xffdd92,.5,1);
  }
  for(const p of uniforms.tails.value){
    halo(p.clone().add(v(.084,0,.115)),1.39,1.26,0xff360b,.537,2);
  }
  uniforms.lamps.value.forEach((p,i)=>halo(p.clone().add(v(0,-.156,0)),4.7,2.54,0x93ffef,.25,3+i));
  halo(uniforms.barrel.value,2.89,3.23,0xff7016,.56,5);
  // Visible weapon effects: flame-gun jets and expanding shockwave rings.
  const flames=Array.from({length:14},()=>{
    const s=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff7a22,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));
    s.visible=false;s.renderOrder=4;scene.add(s);return {s,life:0,dir:new T.Vector3(),vel:0};
  });
  let flameNext=0;
  function flame(pos,dir){
    for(let k=0;k<3;k++){
      const f=flames[flameNext];flameNext=(flameNext+1)%flames.length;
      f.s.position.copy(pos).addScaledVector(dir,.55+k*.08).add(v(r(-.07,.07),r(-.07,.06),r(-.07,.07)));
      f.dir.copy(dir).add(v(r(-.17,.17),r(-.10,.15),r(-.17,.17))).normalize();
      f.life=f.max=.36+k*.07;f.vel=r(5.2,7.4);
      f.s.material.color.setHex(k===0?0xffc45a:k===1?0xff8a24:0xff4b12);
      f.s.visible=true;
    }
  }
  const waveMat=()=>new T.MeshBasicMaterial({color:0xaef4ff,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending});
  const waves=Array.from({length:5},()=>{
    const m=new T.Mesh(new T.RingGeometry(.72,.95,36),waveMat());m.visible=false;m.renderOrder=4;scene.add(m);return {m,life:0,max:1};
  });
  let waveNext=0;
  function wave(pos,dir){
    const w=waves[waveNext];waveNext=(waveNext+1)%waves.length;
    w.m.position.copy(pos).addScaledVector(dir,1.4);
    w.m.quaternion.setFromUnitVectors(v(0,0,1),dir.clone().normalize());
    w.life=w.max=.42;w.m.scale.setScalar(.25);w.m.material.opacity=.96;w.m.visible=true;
  }
  function update(dt,t){
    for(const f of flames){
      if(f.life<=0)continue;
      f.life-=dt;
      if(f.life<=0){f.s.visible=false;continue}
      f.s.position.addScaledVector(f.dir,f.vel*dt);
      const q=1-f.life/f.max;
      f.s.scale.setScalar(.30+q*1.05);
      f.s.material.opacity=(1-q)*.92;
    }
    for(const w of waves){
      if(w.life<=0)continue;
      w.life-=dt;
      if(w.life<=0){w.m.visible=false;continue}
      const q=1-w.life/w.max;
      w.m.scale.setScalar(.25+q*3.2);
      w.m.material.opacity=(1-q)*.96;
    }
    points.material.uniforms.screen.value=ctx.renderer.domElement.height*.92;
    for(const {s,intensity,kind} of bulbs){
      s.material.opacity=intensity*(kind===5?.76+.2*sin(t*12):kind===3||kind===4?uniforms.power.value.getComponent(kind-3):1);
    }
    for(let j=0;j<free;j++){
      if(!info[j*4])continue;
      const a=info[j*4+1]-dt*info[j*4+3];
      if(a<=0){info[j*4]=0;continue}
      info[j*4+1]=a;
      for(let k=0;k<3;k++)coords[3*j+k]+=dt*velocity[3*j+k];
      velocity[j*3+1]-=dt*5;
    }
    posAtt.needsUpdate=infoAtt.needsUpdate=true;
  }
  function blast(origin){
    smoke(origin);smoke(origin);smoke(origin);burst(origin,false,true);
  }
  // Visible weapon effects: flame-gun jets and expanding shockwave rings.
  // No crows on dead bodies; evening crows live in crows.js and use wires/roofs.
  const feather=new T.MeshBasicMaterial({color:0x151b21});
  const form=new Batch().oval(0,.20,0,.115,.14,.22,0).oval(0,.33,.14,.095,.10,.10,0)
    .rod([0,.33,.20],[0,.315,.365],.045,0,0,.005,5).box(0,.16,-.23,.14,.04,.24,0,0,.25);
  for(const side of [-1,1])form.rod([side*.05,0,0],[side*.05,.14,.02],.014,0,0,.014,4);
  const body=form.geometry(),wing=new T.BoxGeometry(.37,.026,.15);
  const flock=perches.map((_,i)=>{
    const bird=new T.Mesh(body,feather);bird.visible=false;scene.add(bird);
    for(const side of [-1,1]){
      const w=new T.Mesh(wing,feather);w.visible=false;bird.add(w);
    }
    return bird;
  });
  let cawWait=0;
  function dusk(dt,t,phase,remaining,player,sound){
    let nearest=Infinity;
    for(let i=0;i<flock.length;i++){
      const bird=flock[i],s=flight(phase,remaining,i),[x,y,z]=perches[i];
      const distance=Math.hypot(x-player.x,z-player.z);
      bird.visible=s!==null&&distance<29;
      if(!bird.visible)continue;
      nearest=Math.min(nearest,distance);
      const side=i%2?1:-1;
      bird.position.set(x+side*s*2,y+s*1.65,z+s*3);
      bird.rotation.y=s?side*.59:side*1.28+.1*Math.sin(t*2+i);
      bird.rotation.x=s?-.32:Math.sin(t*3+i)*.045;
      const flap=Math.sin(t*16+i)*.85;
      for(let j=0;j<2;j++){
        const w=bird.children[j],k=j?1:-1;w.visible=s>0;
        w.position.set(k*(.08+.18*Math.cos(flap)),.22+.18*Math.sin(flap),0);w.rotation.z=k*flap;
      }
    }
    cawWait=Math.max(0,cawWait-dt);
    if(dt>0&&!cawWait&&nearest<22&&remaining>170){sound.caw(nearest);cawWait=6+Math.random()*4}
  }
  return {update,stamp,burst,smoke,blast,flame,wave,dusk,reset(){
    ring.forEach(m=>m.visible=false);info.fill(0,0,free*4);
    for(const bird of flock)bird.visible=false;cawWait=0;
    for(const f of flames){f.life=0;f.s.visible=false}
    for(const w of waves){w.life=0;w.m.visible=false}
  }};
}
