import * as T from '../vendor/three.module.min.js';
import {Batch,SKIN,STEEL,CLOTH,GLASS,LIGHT,PI,clamp} from './geometry.js?v=dz6';

export const duration=75,objective='Veettilekku pokuka. Vegam.';
export const start={x:0,z:-154};
export function beat(t,sex){
  const female=sex==='female';
  const note=(female?'Molu':'Monu')+', nee eppo ethum? Ivide entho preshnam undu. Aalkkar... aalkkar kadikkunnu.';
  const radio='Purathirangaruthu. Kadikittiyavar aakramikkunnu.';
  const msg=(female?'Chechi':'Chetta')+', nee eppo varum? Veettil ellarum kathirikkunnu... Njan...';
  const scene=[12,25,40,55,70,75].filter(s=>t>=s).length;
  const captions=['2 divasam munne...',t<16?'[Dog laps at the spill]':t<21?'[Growling]':t<23?'[Thunder]':'[Distant screaming]',
    t<28?'[Phone vibrating]':'AMMA  /  '+note,t<43?'[Brakes screech]':'RADIO  /  '+radio,'',objective,''];
  return {scene,caption:captions[scene],voice:t>=28&&t<40?note:t>=43&&t<55?radio:'',
    message:msg.slice(0,Math.floor(msg.length*clamp((t-55)/11)))};
}
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
export function opening(ctx,map,actor,sound,hero,done,options={}){
  const {camera,scene,world,uniforms:u}=ctx,$=id=>document.getElementById(id);
  const root=new T.Group();scene.add(root);
  const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();p.add(g);g.position.set(x,y,z);return g};
  const road=group(root,0,0,-123),bus=group(root,0,0,-154),outside=group(root,0,0,-154);
  const owned=[];
  function part(p,b){const m=b.mesh(p,world,false);owned.push(m.geometry);return m}
  function glow(p,x,y,z,w,h,d,color){
    const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color}));
    owned.push(m.geometry,m.material);m.position.set(x,y,z);p.add(m);return m;
  }
  const truck=map.traffic.cars.find(c=>c.kind==='lorry');
  const lorry=new T.Mesh(truck.mesh.geometry,world);road.add(lorry);
  const can=group(road),drum=new Batch();
  drum.rod([0,-.35,0],[0,.35,0],.24,0x947641,STEEL,.24,12);
  for(const y of [-.31,0,.31])drum.rod([0,y-.026,0],[0,y+.026,0],.25,0x252825,STEEL,.25,12);
  part(can,drum);
  const spill=group(road,1,.067,0);
  const pool=new T.Mesh(new T.CircleGeometry(1.15,28),new T.MeshBasicMaterial({color:0x45e878,transparent:true,opacity:.85,depthWrite:false}));
  pool.rotation.x=-PI/2;pool.position.y=.002;owned.push(pool.geometry,pool.material);spill.add(pool);
  for(let i=0;i<7;i++){
    const m=glow(spill,Math.sin(i*4)*.32,.006,Math.cos(i*4)*.25,1.0,.014,.62,0x63f07f);
    m.rotation.y=i*.78;m.position.y+=i*.001;
  }
  const dog=group(road),head=group(dog,0,.52,.38),fur=0x99603b;
  part(dog,new Batch().oval(0,.46,0,.17,.19,.42,fur,CLOTH).box(0,.58,0,.19,.045,.26,0x7c2c22,CLOTH));
  // Tail on its own pivot so it can wag while the dog laps and chases.
  dog.name='Infected street dog';
  const tail=group(dog,0,.5,-.35);
  part(tail,new Batch().rod([0,0,0],[0,.16,-.18],.046,fur,CLOTH,.036).rod([0,.16,-.18],[0,.34,-.30],.034,fur,CLOTH,.018));
  const skull=new Batch().oval(0,.04,.11,.155,.16,.16,fur,CLOTH).oval(0,-.025,.26,.102,.078,.13,0x71482b,CLOTH);
  const eyes=[],legs=[];
  for(const s of [-1,1]){
    // Folded ear flap, inner ear and brow ridge.
    skull.chip(.1*s,.2,.07,.064,.14,.07,0x604332,CLOTH);
    skull.chip(.1*s,.19,.085,.04,.10,.045,0x3d2a20,CLOTH);
    skull.box(.062*s,.115,.235,.05,.018,.05,0x4a3224,CLOTH);
    eyes.push(glow(head,s*.095,.085,.24,.04,.033,.035,0xff1808));
    for(const z of [-.24,.24]){
      const leg=group(dog,s*.11,.4,z);legs.push(leg);
      part(leg,new Batch().rod([0,0,0],[0,-.34,.025],.057,fur,CLOTH,.034).bead(0,-.345,.05,.05,.045,.085,fur,CLOTH).bead(0,-.335,.114,.034,.022,.034,0x2a211a,CLOTH));
    }
  }
  part(head,skull);
  const guard=group(road,1,0,3.7),uniform=new Batch();
  for(const s of [-1,1]){
    uniform.rod([s*.12,.06,0],[s*.11,.83,0],.098,0x383d35,CLOTH);
    uniform.rod([s*.24,1.35,0],[s*.28,.81,.035],.074,0x83795d,CLOTH);
  }
  uniform.box(0,1.1,0,.45,.65,.27,0x978765,CLOTH).box(0,.87,0,.47,.09,.29,0x26221b,STEEL)
    .oval(0,1.61,0,.15,.205,.15,0x966849,SKIN).box(0,1.78,0,.33,.104,.37,0x434530,CLOTH);
  part(guard,uniform);
  // Bus faces +Z, towards town. The boarding door opens on the right.
  const cabin=new Batch(),trim=0xb7ab83,vinyl=0x385755;
  cabin.box(0,.33,0,2.55,.12,7,0x474a42,STEEL).box(0,2.77,0,2.6,.12,7,trim,STEEL);
  for(const s of [-1,1]){
    cabin.box(s*1.24,.84,-.75,.09,.96,5.5,0xa04330,STEEL);
    for(let z=-3.4;z<3.5;z+=1.35)cabin.box(s*1.23,2,z,.066,1.45,.065,trim,STEEL);
    for(let z=-3;z<1.6;z+=1.15){
      cabin.box(s*.8,.8,z,.77,.18,.65,vinyl,CLOTH).box(s*.8,1.21,z-.31,.78,.92,.15,vinyl,CLOTH);
      cabin.rod([s*.8,.4,z],[s*.8,.75,z],.06,trim,STEEL);
    }
    cabin.rod([s*.49,2.48,-3],[s*.49,2.48,3],.03,trim,STEEL);
  }
  cabin.box(-.69,.85,2.28,.69,.16,.63,vinyl,CLOTH).box(-.69,1.28,1.98,.69,.88,.14,vinyl,CLOTH)
    .box(-.25,1.04,3.25,1.91,.53,.35,0x292e28,STEEL).box(0,2.58,3.39,2.5,.22,.12,trim,STEEL);
  for(let i=0;i<12;i++){
    const a=i*PI/6,b=a+PI/6;
    cabin.rod([-.64+.22*Math.cos(a),1.46+.12*Math.sin(a),2.9+.17*Math.sin(a)],[-.64+.22*Math.cos(b),1.46+.12*Math.sin(b),2.9+.17*Math.sin(b)],.02,0x151816,STEEL);
  }
  part(bus,cabin);
  const strips=[-1,1].map(z=>glow(bus,0,2.67,z,.16,.032,1.25,0xe4f2db));
  const drops=group(bus);
  const streaks=new Batch();
  for(let i=0;i<64;i++){
    const z=-3+(i*.731%4.9),y=1.48+(i*.219%1.17);
    streaks.rod([1.21,y,z],[1.21,y-.10,z+.025],.005,0x8faeae,GLASS,.002,3);
  }
  part(drops,streaks);
  function bag(parent,x,y,z){
    const b=group(parent,x,y,z);
    part(b,new Batch().box(0,0,0,.54,.33,.31,0x87613f,CLOTH).box(0,0,.16,.34,.20,.06,0x6a4b32,CLOTH)
      .box(0,.19,0,.25,.052,.05,0x332e24,CLOTH).box(-.19,0,0,.04,.35,.32,0x342f24,CLOTH).box(.19,0,0,.04,.35,.32,0x342f24,CLOTH));
    return b;
  }
  const rider=group(bus,.79,.9,.45),face=group(rider,0,.74,0);
  const hair=hero.sex==='female';
  const top=hair?0x2f6b6a:0x405966,legColor=hair?0xcfc3a6:0x2f3640;
  part(rider,new Batch().box(0,.31,0,.45,.60,.29,top,CLOTH)
    .box(0,.59,0,.27,.08,.22,top,CLOTH)
    .box(0,.30,.155,.05,.48,.022,hair?0xc99a4a:0x2c3f49,CLOTH)
    .box(0,.02,0,.47,.06,.31,0x2a2d33,CLOTH));
  // Shirt buttons and the bag strap across the chest.
  const shirt=new Batch().box(0,.46,.152,.022,.022,.01,0xd9d2bd,CLOTH).box(0,.36,.152,.022,.022,.01,0xd9d2bd,CLOTH)
    .box(0,.26,.152,.022,.022,.01,0xd9d2bd,CLOTH);
  shirt.rod([-.19,.56,.14],[.17,.06,.16],.024,0x87613f,CLOTH,.024,6);
  part(rider,shirt);
  part(face,new Batch().oval(0,0,0,.15,.205,.16,0xa17153,SKIN).oval(0,.112,-.035,.166,.14,.17,0x201c19,CLOTH)
    .oval(0,hair?-.06:.05,-.11,.15,hair?.32:.10,.095,0x221d18,CLOTH)
    // Brows, eyes, nose, mouth and ears for a readable close-up face.
    .bead(-.055,.035,.148,.028,.015,.012,0x2a211b,SKIN,0,0,.15).bead(.055,.035,.148,.028,.015,.012,0x2a211b,SKIN,0,0,-.15)
    .bead(-.055,.008,.153,.014,.01,.008,0x1b1512,0).bead(.055,.008,.153,.014,.01,.008,0x1b1512,0)
    .bead(0,-.02,.165,.02,.03,.022,0x96684d,SKIN)
    .bead(0,-.082,.146,.042,.012,.016,0x7c4338,0)
    .bead(-.152,-.005,0,.028,.05,.036,0xa17153,SKIN).bead(.152,-.005,0,.028,.05,.036,0xa17153,SKIN));
  if(hair)part(face,new Batch().box(0,.235,-.02,.30,.09,.27,0x201c19,CLOTH).bead(-.16,-.14,-.02,.055,.19,.07,0x221d18,CLOTH));
  for(const s of [-1,1])part(rider,new Batch().rod([s*.11,.02,0],[s*.12,0,.43],.1,legColor,CLOTH)
    .rod([s*.12,0,.43],[s*.12,-.43,.48],.083,legColor,CLOTH).rod([s*.22,.52,0],[s*.24,.22,.34],.069,0xa17153,SKIN)
    .bead(s*.24,.205,.375,.06,.062,.06,0xa17153,SKIN).box(s*.245,.13,.42,.09,.14,.08,0x2a211b,CLOTH));
  bag(rider,0,.23,.35);
  const phone=glow(rider,0,.417,.36,.105,.016,.19,0x80d9c4);
  bag(outside,2.42,.23,3.2);
  for(const s of [-1,1])part(outside,new Batch().bead(2.25+s*.18,.09,3.85,.09,.043,.17,0x997644,CLOTH,0,s*.45));
  const carried=bag(outside,.38,.79,.53);
  const muted=()=>$('audio').getAttribute('aria-pressed')==='true'||!Number($('volume').value);
  let previous=-1,ended=false,spoken='',utterance=null;
  const synth=window.speechSynthesis;
  function stopVoice(){if(utterance){synth?.cancel();utterance=null}}
  function view(x,y,z,a,b,c,base=-123){
    camera.position.set(x,y,base+z);camera.lookAt(a,b,base+c);
  }
  function finish(){
    if(ended)return;ended=true;$('skipFilm').onclick=null;stopVoice();root.removeFromParent();for(const g of owned)g.dispose();
    actor.mesh.visible=false;actor.shade.visible=false;actor.head.rotation.y=0;if(options.companion)options.companion.root.visible=false;
    camera.zoom=1;camera.updateProjectionMatrix();u.lightning.value=0;u.sceneFill.value=0;
    document.body.classList.remove('cinema');$('film').hidden=true;done();
  }
  $('skipFilm').onclick=finish;
  document.body.classList.add('cinema');$('film').hidden=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function draw(t){
    if(ended)return;
    if(t>=duration){finish();return}
    const {scene:i,caption,voice,message}=beat(t,hero.sex);
    const crossed=n=>previous<n&&t>=n;
    if(crossed(3)||crossed(40))sound.storyCue('brake');
    if(crossed(6))sound.smack();
    if(crossed(22))sound.storm();
    if(crossed(23))sound.storyCue('cry');
    if(crossed(27)||crossed(55))sound.storyCue('buzz');
    if(muted()||!voice)stopVoice();
    if(voice&&voice!==spoken&&!muted()&&synth&&window.SpeechSynthesisUtterance){
      spoken=voice;
      try{
        const local=synth.getVoices().filter(v=>v.localService&&v.lang.startsWith('en'));
        const v=local.find(v=>v.lang==='en-IN')||local[0];
        if(v){utterance=new SpeechSynthesisUtterance(voice);utterance.voice=v;utterance.volume=Number($('volume').value)/100;utterance.pitch=i===2?1.18:.86;synth.speak(utterance)}
      }catch{}
    }
    previous=t;
    road.visible=i<2;bus.visible=i>=2&&i<=4;outside.visible=i>=2;carried.visible=i===5;
    actor.mesh.visible=i===5;actor.shade.visible=false;
    if(options.companion){options.companion.root.visible=i===5;if(i===5){options.companion.root.position.set(1.65,0,-150.9);options.companion.root.rotation.y=PI*.8}}
    $('caption').textContent=caption;$('caption').hidden=!caption;
    $('message').hidden=i!==4;$('typed').textContent=message;$('silence').hidden=t<66.5;
    $('filmTitle').hidden=t<71.8;$('blackout').style.opacity=t>=23&&t<25?'1':'0';
    $('film').dataset.shot=String(i+1);
    if(i<2){
      const skid=ease(t/5);
      lorry.position.set(-1.7+.55*skid,0,-12+10*skid);lorry.rotation.y=-.55*skid;
      const f=clamp((t-4.4)/1.45);
      can.position.set(.04+.55*f,1.63-1.30*f*f+.18*Math.abs(Math.sin(f*PI*2)),.12);can.rotation.z=f*PI*.5;
      can.visible=t>=4.4;spill.scale.setScalar(ease((t-5.7)/5));
      dog.visible=i===1;guard.visible=i===1;
      const chase=ease((t-16.6)/3.6);
      dog.position.set(1,.02+.07*Math.sin(t*16)*Math.sin(chase*PI),-.69+3.76*chase);
      head.rotation.x=t<16?1.05+.09*Math.sin(t*10):t<20?-.1:.55;
      legs.forEach((l,j)=>l.rotation.x=.65*Math.sin(t*16+j*PI/2)*Math.sin(chase*PI));
      tail.rotation.z=.55*Math.sin(t*(t<16?7:13))*(t<16?1:.84);
      tail.rotation.x=t<16?.3:0;
      eyes.forEach(m=>m.visible=t>=15.65);
      guard.rotation.x=ease((t-20)/1.8)*1.5;
      if(t<5)view(4.6-t*.28,1.48,5,-1,1,lorry.position.z+1);
      else if(t<12)view(3.3-(t-5)*.15,.66,2.12,.76,.2,.07);
      else if(t<17)view(2.5,.71,.20,1,.43,-.70);
      else view(4.35,1.08,2.58,1,.8,1.3+chase*2.55);
      if(t>21.7&&t<22.4&&options.flash?.()!==false)u.lightning.value=reduced?.12:Math.exp(-6*(t-21.7));
    }else if(i<5){
      face.rotation.x=.53*(1-ease((t-27)/2));face.rotation.z=.23*Math.cos(t*.4);
      phone.position.x=t>27&&t<28?.018*Math.sin(t*64):0;
      drops.position.y=-.19*(t%1);
      strips.forEach(m=>m.visible=t<40||t>43||Math.sin(t*23)>.1);
      if(i===2)view(-.58,1.66,1.65,.79,1.45-(t-25)*.015,.63,-154);
      else if(t<47)view(.05,1.79,1.03+.42*ease((t-40)/.5),-.48,1.33,2.78,-154);
      else view(.38,1.68,2.37,2.36,.58,3.5,-154);
    }else{
      actor.mesh.position.set(-.7,0,-144);actor.mesh.rotation.y=PI*.65;
      actor.pose(t,.08,0,0,0);actor.head.rotation.y=ease((t-70)/2)*1.16;
      view(0,1.35+.18*ease((t-70)/2),0,0,1.12,9,-154);
    }
    // A soft storm fill keeps faces and the spill readable on dim displays.
    u.sceneFill.value=i<2?.96:i===5?.72:.66;
    map.updateVisibility(camera.position,u.quality.value);
  }
  return {draw,finish,stopVoice};
}
