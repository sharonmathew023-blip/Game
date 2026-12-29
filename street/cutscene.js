import * as T from '../vendor/three.module.min.js';

// Opening story played once before gameplay. It uses the game's own renderer
// and low-poly in-engine models, so it needs no video file. It ends after 88
// seconds or when the player taps SKIP INTRO / presses Escape.
const TOTAL=88;
const SEGMENTS=[
  {id:'lorry',dur:9,caption:'Rainy night. A chemical lorry skids on the wet road.'},
  {id:'dog',dur:7,caption:'A street dog licks the leaked chemical.'},
  {id:'bite',dur:9,caption:'The dog bites the factory watchman.'},
  {id:'town',dur:13,caption:'Next morning. The watchman walks into town.'},
  {id:'jam',dur:11,caption:'Traffic jams. Shutters close. The infection spreads.'},
  {id:'radio',dur:7,speaker:'RADIO',caption:'Kadikkunna pani padarunnu. Purathirangaruthu.'},
  {id:'bus',dur:12,speaker:'AMMA · VOICE NOTE',caption:'Monu/Molu, nee eppo ethum? Ivide entho preshnam undu...'},
  {id:'stand',dur:10,caption:'The bus stops. The driver is gone. The stand is empty.'},
  {id:'hero',dur:10,caption:''}
];
let offset=0;
for(const s of SEGMENTS){s.start=offset;offset+=s.dur;s.end=offset}

export function openingCutscene(ctx){
  const renderer=ctx.renderer,canvas=renderer.domElement;
  const $=id=>document.getElementById(id);
  const scene=new T.Scene();
  scene.fog=new T.FogExp2(0x081014,.03);
  const camera=new T.PerspectiveCamera(52,1,.08,220);
  camera.rotation.order='YXZ';
  const ambient=new T.AmbientLight(0xbfd4de,1.25);
  const sun=new T.DirectionalLight(0xd4e6ee,1.05);
  sun.position.set(-6,14,8);
  scene.add(ambient,sun);

  const lam=(c,extra={})=>new T.MeshLambertMaterial({color:c,...extra});
  const box=(w,h,d,c,extra)=>new T.Mesh(new T.BoxGeometry(w,h,d),lam(c,extra));
  const cyl=(r,h,c,seg=12)=>new T.Mesh(new T.CylinderGeometry(r,r,h,seg),lam(c));
  const ball=(r,c,extra)=>new T.Mesh(new T.SphereGeometry(r,12,10),lam(c,extra));
  const put=(o,x=0,y=0,z=0)=>{o.position.set(x,y,z);return o};
  const ground=(size,c)=>put(new T.Mesh(new T.PlaneGeometry(size,size),lam(c)),0,0,0).rotateX(-Math.PI/2);

  function person(shirt=0xb1543a,pants=0x27313a,skin=0x9a6a4a){
    const g=new T.Group();
    g.add(put(box(.44,.62,.26,shirt),0,1.05,0));
    const head=new T.Group();head.position.y=1.36;
    head.add(put(box(.26,.28,.26,skin),0,.14,0));
    g.add(head);
    const arms=[-1,1].map(s=>put(box(.13,.56,.14,shirt),s*.3,1.05,0));
    const legs=[-1,1].map(s=>put(box(.16,.66,.18,pants),s*.13,.36,0));
    g.add(...arms,...legs);
    g.userData={head,arms,legs};
    return g;
  }
  function dog(){
    const g=new T.Group();
    g.add(put(box(.74,.3,.26,0x9a7a52),0,.48,0));
    const head=new T.Group();head.position.set(.42,.55,0);
    head.add(put(box(.3,.27,.25,0x8a6c47),0,0,0));
    head.add(put(box(.18,.11,.16,0x6d5438),.2,-.05,0));
    head.add(put(box(.06,.12,.06,0x5b452d),-.08,.2,-.09));
    head.add(put(box(.06,.12,.06,0x5b452d),-.08,.2,.09));
    const eyeMat=new T.MeshBasicMaterial({color:0x1b1512});
    const eyes=[-.1,.1].map(z=>put(new T.Mesh(new T.SphereGeometry(.045,8,8),eyeMat),.14,.07,z));
    head.add(...eyes);
    g.add(head);
    const tail=put(box(.08,.08,.42,0x7d6342),-.44,.62,-.05);
    tail.rotation.y=.4;g.add(tail);
    const legs=[-1,1].map(sx=>[-1,1].map(sz=>put(box(.12,.4,.12,0x7d6342),sx*.26,.2,sz*.1)));
    g.add(...legs.flat());
    g.userData={head,eyeMat,tail};
    return g;
  }
  function lorry(){
    const g=new T.Group();
    g.add(put(box(1.65,1.55,1.9,0xc98528),2.35,1.2,0));
    g.add(put(box(1.4,.55,1.7,0x1b2c33),2.5,1.72,0));
    g.add(put(box(4.7,2.05,2.15,0x8a2d2d),-.85,1.75,0));
    const wheelGeo=new T.CylinderGeometry(.44,.44,.28,14);
    for(const [x,z] of [[2.4,-.98],[2.4,.98],[-2.3,-.98],[-2.3,.98]]){
      const w=new T.Mesh(wheelGeo,lam(0x121417));w.rotation.x=Math.PI/2;w.position.set(x,.44,z);g.add(w);
    }
    const can=put(cyl(.3,.82,0x44c26a,14),-1.2,3.2,.55);
    can.rotation.z=.35;g.add(can);
    const spill=put(new T.Mesh(new T.CircleGeometry(1,26),new T.MeshBasicMaterial({color:0x45e878,transparent:true,opacity:.9})),-1.2,.1,0);
    spill.rotation.x=-Math.PI/2;spill.scale.setScalar(.01);g.add(spill);
    const glow=new T.PointLight(0x45e878,26,12,2);glow.position.set(-1.2,1.4,0);g.add(glow);
    g.userData={can,spill,glow};
    return g;
  }

  // ---- Scene 1: wet road, skidding lorry, leaking can -------------------
  const g1=new T.Group();scene.add(g1);
  {
    g1.add(ground(60,0x1a2c34));
    g1.add(put(box(38,.08,11,0x2a3d47),0,.01,0));
    g1.add(put(box(14,6,5,0x24313a),-11,3,-7));
    g1.add(put(box(3,10,3,0x1d2a32),-14,5,-8));
    g1.add(put(cyl(.7,11,0x2c3c45,10),-15,5.5,-10));
    g1.add(put(box(4,3,4,0x2b3a43),-9,1.5,-9));
    g1.add(put(box(.5,.5,8,0x3a505b),-9.5,2,-4));
    const lr=lorry();lr.position.set(-9,0,.6);g1.add(lr);
    g1.userData.lorry=lr;
  }

  // ---- Scene 2: dog licks the chemical ---------------------------------
  const g2=new T.Group();scene.add(g2);
  {
    g2.add(ground(40,0x1a2c34));
    g2.add(put(box(28,.06,9,0x2a3d47),0,.01,0));
    const spill=put(new T.Mesh(new T.CircleGeometry(1.7,28),new T.MeshBasicMaterial({color:0x45e878,transparent:true,opacity:.92})),0,.07,0);
    spill.rotation.x=-Math.PI/2;g2.add(spill);
    const glow=new T.PointLight(0x45e878,34,14,2);glow.position.set(0,1.1,0);g2.add(glow);
    const lamp=put(box(.16,4.4,.16,0x3a4c56),-3.2,2.2,-2.2);g2.add(lamp);
    const bulb=put(ball(.22,0xffd9a0,{emissive:0xffb45d,emissiveIntensity:1.6}),-3.2,4.35,-2.2);g2.add(bulb);
    const lampLight=new T.PointLight(0xffc98a,24,12,2);lampLight.position.set(-3.2,4.2,-2.2);g2.add(lampLight);
    const d=dog();d.position.set(.75,0,.15);d.rotation.y=Math.PI;g2.add(d);
    g2.userData={dog:d};
  }

  // ---- Scene 3: dog bites the watchman ---------------------------------
  const g3=new T.Group();scene.add(g3);
  {
    g3.add(ground(44,0x1a2c34));
    g3.add(put(box(26,.06,10,0x2a3d47),0,.01,0));
    g3.add(put(box(9,5,4,0x27343d),-6,2.5,-6));
    g3.add(put(box(2.2,6,2.2,0x1e2b33),-9,3,-7));
    g3.add(put(box(5.5,3.5,4,0x2a3842),6,1.75,-7));
    g3.add(put(box(1.8,1.2,2.6,0x8a3028),-7,1.2,-5.2));
    const wm=person(0x34495a,0x1f2931,0x8f6042);wm.position.set(0,0,0);g3.add(wm);
    const d=dog();d.position.set(2.6,0,.2);g3.add(d);
    g3.userData={man:wm,dog:d};
  }

  // ---- Scene 4: next morning, town junction ----------------------------
  const g4=new T.Group();scene.add(g4);
  {
    g4.add(ground(60,0x263431));
    g4.add(put(box(44,.05,10,0x4d5044),0,.01,0));
    const stall=new T.Group();
    stall.add(put(box(3.4,1.1,1.8,0x7a4a2c),0,.55,0));
    stall.add(put(box(4,.18,2.4,0x9c3f2b),0,2.25,0));
    for(const x of [-1.7,1.7])stall.add(put(box(.14,2.2,.14,0x5b3922),x,1.1,-.9));
    stall.add(put(box(2.4,.7,1.2,0x5f3a22),0,.35,.4));
    stall.position.set(-3.2,0,-1.3);g4.add(stall);
    for(const [x,c] of [[4.5,0xd9d2b8],[-7.5,0xc9b99b],[7.5,0xbfd0c8]]){
      g4.add(put(box(4,3.6,3.2,c),x,1.8,-4.2));
      g4.add(put(box(4.3,.2,3.4,0x6b3c2c),x,3.65,-4.2));
    }
    const wm=person(0x34495a,0x1f2931,0x8f6042);wm.position.set(4.6,0,0);g4.add(wm);
    wm.userData.head.rotation.z=.5;
    const victim=person(0xc8c2a8,0x3f4a52,0x9b6c4c);victim.position.set(-2.1,0,-.2);g4.add(victim);
    const runners=[];
    for(const [x,z,c] of [[-1,1.6,0xc9a44a],[1.8,2.2,0x7f9fb5],[-4.5,1.4,0xb56a6a]]){
      const r=person(c,0x333d44,0x8f6042);r.position.set(x,0,z);g4.add(r);runners.push(r);
    }
    g4.userData={man:wm,victim,runners};
  }

  // ---- Scene 5: traffic jam, overturned auto, closing shutters ---------
  const g5=new T.Group();scene.add(g5);
  {
    g5.add(ground(70,0x222f2c));
    g5.add(put(box(56,.06,12,0x45463c),0,.01,0));
    const shutterMats=[];
    for(const [x,z,ry] of [[-10,-6,0],[-5.2,-6,0],[0,-6,0],[5.2,-6,0],[10,-6,0]]){
      g5.add(put(box(4.4,3.8,2.8,0x7f7463),x,1.9,z));
      g5.add(put(box(4.6,.2,3,0x5b3a2a),x,3.9,z));
      const sh=put(box(3.4,2.2,.09,0x6c7a80,{emissive:0x1a262c,emissiveIntensity:.4}),x,1.25,z+1.46);
      sh.userData.top=1.25;g5.add(sh);shutterMats.push(sh);
    }
    const cars=[];
    for(const [x,z,c] of [[-8,1.2,0xb53d3a],[-2.4,.4,0x3f6f9a],[4.4,1.6,0xd6c38f],[10,-.4,0x4b8a63]]){
      const car=new T.Group();
      car.add(put(box(3.4,.75,1.6,c),0,.62,0));
      car.add(put(box(1.7,.62,1.45,0x1b2a33),-.15,1.28,0));
      for(const [wx,wz] of [[-1.05,-.82],[-1.05,.82],[1.05,-.82],[1.05,.82]]){
        const w=put(new T.Mesh(new T.CylinderGeometry(.32,.32,.2,12),lam(0x121417)),wx,.32,wz);
        w.rotation.x=Math.PI/2;car.add(w);
      }
      car.add(put(box(.08,.16,.28,0xff3b26,{emissive:0xff2d1a,emissiveIntensity:1.6}),-1.72,.72,.5));
      car.add(put(box(.08,.16,.28,0xff3b26,{emissive:0xff2d1a,emissiveIntensity:1.6}),-1.72,.72,-.5));
      car.position.set(x,0,z);car.rotation.y=(Math.random()-.5)*.24;g5.add(car);cars.push(car);
    }
    const auto=new T.Group();
    auto.add(put(box(2.2,.9,1.3,0xd7b53a),0,.75,0));
    auto.add(put(box(1.9,.16,1.4,0x2c3a3f),0,1.55,0));
    auto.add(put(box(.9,.7,1.2,0x1b2a33),.2,1.3,0));
    auto.rotation.z=Math.PI*.46;auto.position.set(.4,.62,-1.6);g5.add(auto);
    const crowd=[];
    for(const [x,z] of [[-5,3.6],[-1,4.2],[1.8,3.4],[6,4],[9,3.2]]){
      const p=person(0xa85a4a,0x2c363d,0x906245);p.position.set(x,0,z);g5.add(p);crowd.push(p);
    }
    g5.userData={shutters:shutterMats,cars,auto,crowd};
  }

  // ---- Scene 7: hero asleep on the KSRTC bus ---------------------------
  const g7=new T.Group();scene.add(g7);
  {
    g7.add(ground(20,0x1a2024));
    g7.add(put(box(6,.12,4,0x353d40),0,.5,0));
    g7.add(put(box(6,2.4,.12,0x2b3337),0,1.7,-2));
    g7.add(put(box(6,.12,4,0x444c4e),0,2.9,0));
    for(const x of [-2.96,2.96]){
      const win=put(box(.06,.95,3.4,0x16252c,{emissive:0x1b3640,emissiveIntensity:.35}),x,1.95,-.2);
      g7.add(win);
    }
    for(const z of [-.4,.9,1.9]){
      const seat=new T.Group();
      seat.add(put(box(1.3,.16,1.1,0x3a4a58),0,.78,0));
      seat.add(put(box(1.3,1.25,.16,0x3a4a58),0,1.45,-.55));
      seat.position.set(-1.75,0,z);g7.add(seat);
    }
    const hero=person(0xb8a88a,0x2f3a4a,0x99684a);hero.position.set(-1.2,0,-.1);hero.rotation.y=-.25;g7.add(hero);
    hero.userData.head.rotation.z=.28;hero.userData.head.rotation.x=.22;
    const bag=put(box(.62,.5,.32,0x6d4c2f),-1.05,.92,.3);g7.add(bag);
    g7.userData={hero,bag};
  }

  // ---- Scene 8: bus stand, empty driver seat ---------------------------
  const g8=new T.Group();scene.add(g8);
  {
    g8.add(ground(40,0x1b2f38));
    g8.add(put(box(30,.06,10,0x2d424d),0,.01,0));
    const bus=new T.Group();
    bus.add(put(box(6.2,2.5,2.4,0x8a2f2f),0,1.6,0));
    bus.add(put(box(6.3,.5,2.45,0xd9d2ba),0,2.55,0));
    bus.add(put(box(6.1,.7,2.42,0xd9d2ba),0,.65,0));
    for(const x of [-2.2,-.6,1,2.6])bus.add(put(box(1.2,.8,.06,0x14242b),x,1.9,1.2));
    for(const [x,z] of [[-2,.85],[-2,-.85],[2.2,.85],[2.2,-.85]]){
      const w=put(new T.Mesh(new T.CylinderGeometry(.5,.5,.3,14),lam(0x121417)),x,.5,z);
      w.rotation.x=Math.PI/2;bus.add(w);
    }
    const door=put(box(.12,1.9,1,0x8a2f2f),2.2,1.45,1.55);door.rotation.y=-1.05;bus.add(door);
    const seat=put(box(.7,.2,.7,0x2c3940),1.7,1.05,1);
    bus.add(seat);
    bus.position.set(-1,0,0);g8.add(bus);
    const shelter=new T.Group();
    shelter.add(put(box(4.4,.18,1.8,0x3e4c52),0,2.5,0));
    for(const x of [-2,2])shelter.add(put(box(.16,2.5,.16,0x2b363b),x,1.25,0));
    shelter.add(put(box(3.2,.14,.55,0x4f5c60),0,.6,0));
    shelter.position.set(4.6,0,-2.4);g8.add(shelter);
    const lamp=put(ball(.16,0xffd9a0,{emissive:0xffb45d,emissiveIntensity:.7}),-4.2,3.4,-2.6);g8.add(lamp);
    g8.userData={bus,door};
  }

  // ---- Scene 9: hero gets down, zombie turns, title --------------------
  const g9=new T.Group();scene.add(g9);
  {
    g9.add(ground(70,0x1a2c34));
    g9.add(put(box(50,.06,12,0x2a3d47),0,.01,0));
    g9.add(put(box(6,2.5,2.4,0x7e2c2c),-4.4,1.6,-1));
    const hero=person(0xb8a88a,0x2f3a4a,0x99684a);hero.position.set(-.3,0,2);hero.rotation.y=Math.PI;g9.add(hero);
    const bag=put(box(.5,.42,.28,0x6d4c2f),.12,.7,1.9);g9.add(bag);
    const far=new T.Group();
    const zhead=new T.Group();zhead.position.y=1.5;
    zhead.add(put(box(.27,.3,.27,0x7f8d78),0,.14,0));
    const eyeMat=new T.MeshBasicMaterial({color:0xff3324});
    zhead.add(put(new T.Mesh(new T.SphereGeometry(.04,8,8),eyeMat),-.13,.18,-.09));
    zhead.add(put(new T.Mesh(new T.SphereGeometry(.04,8,8),eyeMat),-.13,.18,.09));
    far.add(zhead);
    far.add(put(box(.46,.64,.28,0x46523f),0,1.05,0));
    far.add(put(box(.13,.56,.14,0x46523f),-.3,1.05,0));
    far.add(put(box(.13,.56,.14,0x46523f),.3,1.05,0));
    far.add(put(box(.16,.66,.18,0x2a3329),-.13,.36,0));
    far.add(put(box(.16,.66,.18,0x2a3329),.13,.36,0));
    far.position.set(.6,0,-7.5);far.rotation.y=Math.PI;g9.add(far);
    g9.userData={hero,far};
  }

  // Rain that follows the camera.
  const rainCount=520,rainPos=new Float32Array(rainCount*3);
  for(let i=0;i<rainCount;i++)rainPos.set([(Math.random()-.5)*14,Math.random()*12,(Math.random()-.5)*14],i*3);
  const rainGeo=new T.BufferGeometry();
  rainGeo.setAttribute('position',new T.BufferAttribute(rainPos,3));
  const rain=new T.Points(rainGeo,new T.PointsMaterial({color:0xa9c4cc,size:.045,transparent:true,opacity:.5,depthWrite:false}));
  rain.frustumCulled=false;scene.add(rain);

  let active=false,time=0,onDone=null,lastSpeaker='',titleShown=false;
  const sub=$('cineSubtitle'),caption=$('cineCaption'),speakerEl=$('cineSpeaker'),titleEl=$('cineTitle'),fadeEl=$('cineFade'),skipBtn=$('cineSkip');
  function say(text){
    if(!('speechSynthesis' in window)||!text)return;
    try{
      const u=new SpeechSynthesisUtterance(text);
      u.lang='ml-IN';u.rate=.82;u.pitch=1;
      speechSynthesis.speak(u);
    }catch{}
  }
  function finish(){
    if(!active)return;
    active=false;
    try{speechSynthesis.cancel()}catch{}
    removeEventListener('keydown',onKey);
    skipBtn.onclick=null;
    if(caption)caption.hidden=true;
    if(titleEl)titleEl.style.opacity='0';
    if(fadeEl)fadeEl.style.opacity='1';
    const done=onDone;onDone=null;
    if(done)done();
  }
  function onKey(e){if(e.key==='Escape')finish()}

  const groups={lorry:g1,dog:g2,bite:g3,town:g4,jam:g5,radio:g5,bus:g7,stand:g8,hero:g9};
  const envs={
    lorry:{bg:0x16303a,fog:0x1a3742,density:.016,amb:7.5,sun:5.5,rain:.55},
    dog:{bg:0x16303a,fog:0x1a3742,density:.017,amb:7.5,sun:5.5,rain:.5},
    bite:{bg:0x16303a,fog:0x1a3742,density:.016,amb:7.5,sun:5.5,rain:.55},
    town:{bg:0x3a4a48,fog:0x5d6f6a,density:.015,amb:1.7,sun:1.9,rain:.16},
    jam:{bg:0x3a4a48,fog:0x5d6f6a,density:.017,amb:1.65,sun:1.75,rain:.18},
    radio:{bg:0x12262e,fog:0x142b34,density:.02,amb:6,sun:4,rain:.4},
    bus:{bg:0x17303a,fog:0x1a3742,density:.015,amb:7,sun:5,rain:.45},
    stand:{bg:0x16303a,fog:0x1a3742,density:.016,amb:7.5,sun:5.5,rain:.6},
    hero:{bg:0x16303a,fog:0x1a3742,density:.016,amb:7.5,sun:5.5,rain:.6}
  };

  function showSegment(seg){
    for(const key in groups)groups[key].visible=false;
    groups[seg.id].visible=true;
    const env=envs[seg.id];
    renderer.setClearColor(env.bg,1);
    scene.fog.color.setHex(env.fog);scene.fog.density=env.density;
    ambient.intensity=env.amb;sun.intensity=env.sun;
    rain.material.opacity=env.rain;
    if(speakerEl)speakerEl.textContent=seg.speaker||'';
    if(speakerEl)speakerEl.hidden=!seg.speaker;
    if(sub)sub.textContent=seg.caption||'';
    if(caption)caption.hidden=!seg.caption;
    if(seg.id==='radio'||seg.id==='bus'){
      if(lastSpeaker!==seg.id){lastSpeaker=seg.id;say(seg.caption)}
    }
  }
  function animateRain(dt){
    const a=rainGeo.attributes.position.array;
    for(let i=1;i<a.length;i+=3){
      a[i]-=dt*14;
      if(a[i]<0)a[i]+=12;
    }
    rainGeo.attributes.position.needsUpdate=true;
    rain.position.set(camera.position.x,0,camera.position.z);
  }

  const cams={
    lorry(t,d){
      const lx=-9+Math.min(1,t/4.2)*11.5;
      camera.position.set(lx-7.8,3.4-t*.1,10.5-t*.55);
      camera.lookAt(lx*.85,1.25,0);
    },
    dog(t,d){
      camera.position.set(2.6-t*.08,.72,3.2-t*.1);
      camera.lookAt(.3,.55,-.1);
    },
    bite(t,d){
      camera.position.set(4.6,2.7,6.4-t*.1);
      camera.lookAt(0,.85,-.2);
      camera.rotation.z=Math.sin(t*21)*.006;
    },
    town(t,d){
      const pan=Math.sin((t/d)*Math.PI)*2.4;
      camera.position.set(1.4+pan,2.1,6.2);
      camera.lookAt(-1.8,.9,-1.4);
    },
    jam(t,d){
      camera.position.set(-11+t*.9,5.2-t*.06,10.5);
      camera.lookAt(.8,1.1,-2.2);
    },
    radio(t,d){
      camera.position.set(0,5.4,10-t*.12);
      camera.lookAt(0,1.4,-2);
    },
    bus(t,d){
      camera.position.set(2.4-t*.06,1.75,.75+Math.sin(t*6)*.012);
      camera.lookAt(-1.15,1.3,-.15);
      camera.rotation.z=Math.sin(t*2.2)*.008;
    },
    stand(t,d){
      camera.position.set(6.8-t*.14,2.8,10.5-t*.08);
      camera.lookAt(1,1.3,-.6);
    },
    hero(t,d){
      const k=Math.min(1,t/8);
      camera.position.set(1.1,1.55,5.8-k*.5);
      camera.lookAt(-.2,1.15,-4.5);
    }
  };

  const anim={
    lorry(t,d){
      const lr=g1.userData.lorry;
      const k=Math.min(1,t/4.2);
      lr.position.x=-9+k*11.5;
      lr.rotation.y=Math.sin(k*Math.PI*.9)*.52;
      lr.position.z=.6+Math.sin(k*Math.PI)*.9;
      const can=lr.userData.can,spill=lr.userData.spill;
      if(t>2.6){
        const c=Math.min(1,(t-2.6)/1.5);
        lr.remove(can);g1.add(can);
        can.position.set(-1.4+c*1.2,.82+(1-c)*(1-c)*1.6,1.1-c*.5);
        can.rotation.z+=.12;
        can.rotation.x=c*1.4;
      }
      const s=Math.max(0,(t-4.2)/1.4);
      spill.scale.setScalar(Math.min(1,s)*1.65);
      spill.material.opacity=.74*Math.min(1,s);
    },
    dog(t,d){
      const dg=g2.userData.dog;
      const lap=Math.max(0,Math.sin(t*2.1))* (t<2.8?1:.2);
      dg.userData.head.rotation.x=.28+lap*.42;
      if(t>2.6)dg.userData.eyeMat.color.setHex(0xff2a1a);
      dg.userData.tail.rotation.y=.4+Math.sin(t*7)*.4;
      if(t>4.4)dg.userData.head.rotation.x=.1;
    },
    bite(t,d){
      const man=g3.userData.man,dg=g3.userData.dog;
      if(t<2.4){
        const k=t/2.4;
        dg.position.x=2.6-k*1.7;dg.position.z=.2-k*.1;
        dg.userData.head.rotation.x=.15+Math.sin(t*10)*.1;
      }else{
        dg.position.x=1.35;dg.position.z=.55;
        dg.userData.head.rotation.x=.55;
      }
      if(t>1.9&&t<4.2){
        const q=Math.min(1,(t-1.9)/1.9);
        man.rotation.x=q*Math.PI*.48;
        man.position.y=q*.2;
      }
      if(t>=4.2&&t<6){
        man.rotation.x=Math.PI*.48;
        man.position.y=.2;
      }
      if(t>=6){
        const q=Math.min(1,(t-6)/1.4);
        man.rotation.x=(1-q)*Math.PI*.48;
        man.position.y=(1-q)*.2;
        man.userData.head.rotation.z=q*.52;
        man.userData.arms[0].rotation.x=-q*1.15;
        man.userData.arms[1].rotation.x=-q*1.15;
      }
    },
    town(t,d){
      const {man,victim,runners}=g4.userData;
      const k=Math.min(1,t/5.5);
      man.position.x=4.6-k*6.4;
      man.position.y=Math.abs(Math.sin(t*5.2))*.035;
      man.userData.legs[0].rotation.x=Math.sin(t*5.2)*.65;
      man.userData.legs[1].rotation.x=-Math.sin(t*5.2)*.65;
      man.userData.arms[0].rotation.x=.45;
      man.userData.arms[1].rotation.x=.45;
      if(t>5.2){
        const fall=Math.min(1,(t-5.2)/1.1);
        victim.rotation.x=-fall*Math.PI*.46;
        victim.position.y=fall*.2;
      }
      if(t>6.6){
        for(const r of runners){
          r.position.x+=(r.position.x<0?-1:1)*.022;
          r.userData.legs[0].rotation.x=Math.sin(t*9+r.position.x)*.8;
          r.userData.legs[1].rotation.x=-Math.sin(t*9+r.position.x)*.8;
        }
      }
    },
    jam(t,d){
      const {shutters,cars,crowd,auto}=g5.userData;
      const s=Math.min(1,t/4.5);
      for(const sh of shutters){
        sh.scale.y=1-s*.94;
        sh.position.y=2.35-s*1.1;
      }
      for(const c of cars)c.position.y=Math.sin(t*13+c.position.x)*.008;
      for(const p of crowd){
        p.position.x+=(p.position.x<0?-1:1)*.014;
        const ph=t*8+p.position.x;
        p.userData.legs[0].rotation.x=Math.sin(ph)*.7;
        p.userData.legs[1].rotation.x=-Math.sin(ph)*.7;
      }
      auto.rotation.z=Math.PI*.46+Math.sin(t*5)*.02;
    },
    radio(t,d){anim.jam(t,d)},
    bus(t,d){
      const {hero}=g7.userData;
      hero.position.y=Math.sin(t*7)*.008;
      hero.userData.head.rotation.x=.22+Math.sin(t*1.6)*.05;
    },
    stand(t,d){
      const {door}=g8.userData;
      door.rotation.y=-1.05+Math.sin(t*1.3)*.07;
    },
    hero(t,d){
      const {far}=g9.userData;
      if(t>2.4){
        const q=Math.min(1,(t-2.4)/1.3);
        far.rotation.y=Math.PI*(1-q)+Math.sin(t*4)*.04*q;
      }
      if(t>4.2){
        titleShown=true;
        if(titleEl)titleEl.style.opacity=String(Math.min(1,(t-4.2)/1.1));
      }
    }
  };

  function update(dt){
    if(!active)return;
    time+=dt;
    let seg=SEGMENTS[SEGMENTS.length-1];
    for(const s of SEGMENTS)if(time<s.end){seg=s;break}
    if(time>=TOTAL){updateScene(seg,seg.dur);finish();return}
    updateScene(seg,time-seg.start);
    if(time>=TOTAL-.02)finish();
  }
  let current=null;
  function updateScene(seg,t){
    if(current!==seg){current=seg;showSegment(seg);if(seg.id==='hero'){titleShown=false;if(titleEl)titleEl.style.opacity='0'}}
    const d=seg.dur;
    cams[seg.id](t,d);
    anim[seg.id](t,d);
    camera.aspect=(canvas.clientWidth||1)/(canvas.clientHeight||1);
    camera.fov=54;
    camera.updateProjectionMatrix();
    animateRain(1/60);
    const edge=Math.max(0,1-t/.55,1-(d-t)/.55);
    if(fadeEl)fadeEl.style.opacity=String(Math.min(1,edge));
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(scene,camera);
  }

  function start(done){
    active=true;time=0;current=null;lastSpeaker='';titleShown=false;onDone=done;
    addEventListener('keydown',onKey);
    skipBtn.onclick=e=>{e.currentTarget.blur();finish()};
    for(const key in groups)groups[key].visible=false;
    updateScene(SEGMENTS[0],0);
  }
  return {start,finish,update,get active(){return active}};
}
