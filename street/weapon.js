import * as T from '../vendor/three.module.min.js';
import { Batch, random, v, sin, cos, clamp, STEEL, LAMP, EYE, LIGHT, CLOTH, GLASS } from './geometry.js?v=dz3';

export function carbine(ctx){
  // Everything is built along -Z. Offsets are in view space, independent of world FOV.
  const b=new Batch(),r=random(934);
  const rubber=0x15181b, iron=0x32373a, parker=0x434946, wear=0x858276,
    grip=0x262929, bronze=0x6b5f47, copper=0xec6322;
  const tube=(x,y,from,to,radius,c=iron,k=STEEL,sides=14)=>b.rod([x,y,from],[x,y,to],radius,c,k,radius,sides);
  const screw=(x,y,z,side=-1)=>{
    b.rod([x,y,z],[x+.004*side,y,z],.0058,wear,STEEL,.0054,8);
    b.rod([x+.004*side,y,z],[x+.0043*side,y,z],.0029,rubber,0,.0029,6);
  };
  // Machined receiver, buffer tube and charging lever.
  tube(0,-.008,-.055,-.332,.037,rubber);
  b.box(0,-.029,-.135,.089,.101,.175,grip,STEEL);
  b.box(0,-.01,-.35,.082,.094,.261,parker,STEEL);
  b.box(0,-.041,-.366,.085,.048,.219,iron,STEEL);
  tube(0,.023,-.222,-.457,.039,iron,STEEL,10);
  b.box(0,.033,-.252,.115,.021,.046,rubber,STEEL);
  b.box(0,.037,-.234,.108,.008,.011,parker,STEEL);
  b.box(-.047,.019,-.323,.019,.026,.139,rubber,STEEL);
  b.box(-.057,.021,-.336,.004,.012,.094,wear,STEEL);
  const mag=new Batch();
  mag.box(0,-.128,-.425,.069,.201,.088,iron,STEEL,.18);
  for(let j=0;j<5;j++)mag.box(-.036,-.129,-.456+j*.014,.006,.172,.006,rubber,STEEL,.18);
  for(const z of [-.439,-.385,-.312,-.268])screw(-.041,-.008,z);
  b.box(-.043,.009,-.425,.003,.009,.035,copper);
  // Barrel, suppressor, top rail and vented shroud.
  tube(0,.007,-.44,-.921,.021,iron);
  tube(0,.008,-.462,-.751,.048,iron,STEEL,8);
  for(const z of [-.48,-.742,-.768,-.854,-.909])tube(0,.007,z,z-.014,z>-.76?.052:.026,rubber);
  tube(0,.007,-.861,-.945,.029,parker);
  for(let j=0;j<4;j++)tube(0,.007,-.873-.016*j,-.882-.016*j,.0305,rubber);
  b.box(0,.057,-.496,.041,.018,.519,iron,STEEL);
  for(let j=0;j<34;j++)b.box(0,.067,-.246-.015*j,.05,.009,.009,j%4?parker:iron,STEEL);
  for(const s of [-1,1]){
    b.box(.041*s,.001,-.61,.013,.066,.268,grip,STEEL);
    for(let j=0;j<7;j++){
      b.box(.048*s,.018,-.51-j*.034,.003,.017,.023,rubber);
      b.box(.048*s,-.011,-.51-j*.034,.004,.012,.024,iron,STEEL);
    }
    b.box(.032*s,.041,-.613,.018,.009,.23,parker,STEEL,0,0,s*-.69);
    for(let j=0;j<10;j++)b.box(s*.047,.007,-.5-j*.024,.007,.073,.006,iron,STEEL);
    b.box(s*.018,.097,-.749,.007,.056,.019,rubber,STEEL,.08,0,-s*.12);
    b.box(s*.018,.124,-.746,.006,.004,.011,wear);
  }
  b.box(0,.092,-.75,.006,.043,.011,iron,STEEL);
  b.box(0,.115,-.745,.004,.004,.005,copper,EYE);
  // Reflex sight. Open frame, chamfers, rear face screws and two status LEDs.
  b.box(0,.078,-.377,.108,.028,.135,rubber,STEEL);
  b.box(0,.097,-.381,.096,.022,.109,parker,STEEL);
  b.box(0,.11,-.349,.095,.021,.068,rubber,STEEL);
  for(const s of [-1,1]){
    const x=s*.048;
    b.box(x,.136,-.393,.015,.079,.052,iron,STEEL,0,0,s*.033);
    b.box(x*.803,.177,-.393,.015,.033,.052,iron,STEEL,0,0,s*.79);
    b.box(x*.991,.143,-.367,.008,.057,.002,parker,STEEL);
    b.box(x*.817,.177,-.366,.007,.029,.002,parker,STEEL,0,0,s*.79);
    b.box(s*.057,.078,-.388,.011,.044,.079,parker,STEEL);
    screw(s*.063,.078,-.362,s);
    screw(s*.063,.078,-.414,s);
    tube(.038*s,.102,-.322,-.318,.0057,wear);
    tube(.038*s,.102,-.3178,-.317,.0031,rubber,0,6);
    for(let j=0;j<4;j++)b.box(s*.018,.096+j*.004,-.316,.018,.002,.004,grip,STEEL);
  }
  b.box(0,.187,-.393,.059,.014,.052,iron,STEEL);
  b.box(0,.187,-.366,.059,.006,.002,wear,STEEL);
  b.box(0,.108,-.314,.012,.004,.004,0xff4b0a,LIGHT);
  b.bead(0,.148,-.395,.0019,.0019,.0019,0xff3109,LIGHT);
  b.rod([-.061,.141,-.395],[-.076,.141,-.395],.018,grip,STEEL,.018,16);
  screw(-.076,.141,-.395);
  // Edge nicks, heat tape on handguard.
  for(let j=0;j<57;j++){
    b.box(-.0412,r(.002,.031),r(-.446,-.249),.001,r(.0004,.0016),r(.003,.022),wear,STEEL,r(-.33,.33));
  }
  for(let j=0;j<4;j++)tube(0,.008,-.656-j*.018,-.672-j*.018,.0555,j===1?copper:bronze,CLOTH,10);
  // Left arm in a rolled sleeve, cuff, wrist band and fingerless glove.
  b.rod([-.287,-.311,-.178],[-.122,-.094,-.483],.088,0x4b5046,CLOTH,.061,12);
  for(let j=0;j<6;j++){
    const z=-.295-.028*j;
    b.oval(-.223+j*.015,-.224+j*.019,z,.081-.003*j,.078-.003*j,.044,0x41473d,CLOTH,.61,-.35,.22);
  }
  b.rod([-.15,-.126,-.435],[-.087,-.061,-.568],.056,bronze,CLOTH,.051,12);
  b.rod([-.132,-.102,-.476],[-.116,-.086,-.515],.065,rubber,STEEL,.065,12);
  b.box(-.133,-.048,-.487,.073,.027,.057,grip,STEEL,.43,-.29,.22);
  b.box(-.137,-.035,-.48,.053,.016,.044,0x181c19,GLASS,.43,-.29,.22);
  b.box(-.141,-.025,-.479,.031,.003,.004,0xe97521,EYE,.43,-.29,.22);
  b.oval(-.076,-.056,-.571,.061,.063,.087,grip,CLOTH,.24,-.36);
  b.oval(-.083,-.006,-.575,.031,.052,.07,rubber,CLOTH,.38,-.26,-.12);
  for(let j=0;j<4;j++){
    const z=-.532-j*.027;
    b.bead(-.042,-.059,z,.044,.029,.016,grip,CLOTH,.23,-.26);
    b.bead(-.095,-.034,z,.017,.029,.016,iron,CLOTH,-.14,-.21);
  }
  b.rod([-.093,.012,-.536],[-.063,.038,-.638],.023,grip,CLOTH,.018,10);
  b.bead(-.062,.038,-.632,.022,.018,.027,0x695544,CLOTH,-.13);
  b.rod([.125,-.239,-.095],[.036,-.094,-.319],.062,grip,CLOTH,.057);
  b.oval(.027,-.078,-.325,.072,.07,.056,rubber,CLOTH);
  const gun=b.mesh(ctx.gunScene,ctx.weapon,false);
  const magazine=mag.mesh(gun,ctx.weapon,false);
  const dropped=new T.Mesh(magazine.geometry,ctx.world);
  ctx.scene.add(dropped);
  const brass=new Batch();
  brass.rod([0,-.019,0],[0,.019,0],.0065,0xf3b24d,STEEL,.0065,8);
  brass.rod([0,-.019,0],[0,-.016,0],.0076,0xf5d78a,STEEL);
  const casings=new T.InstancedMesh(brass.geometry(),ctx.world,20);
  ctx.scene.add(casings);casings.frustumCulled=false;
  const pool=Array.from({length:20},()=>({body:new T.Object3D(),vel:v(),life:0}));
  const dropVelocity=v();
  let cursor=0,prior=0,age=0;
  function reset(){
    prior=age=cursor=0;dropped.visible=false;casings.count=0;
    for(const shell of pool)shell.life=0;
  }
  reset();
  function eject(fx){
    const shell=pool[cursor];cursor=(cursor+1)%pool.length;
    shell.body.position.copy(gun.localToWorld(v(.048,.017,-.34)));
    shell.vel.set(r(1.08,1.69),r(1.1,1.75),r(-.42,.04)).applyQuaternion(gun.quaternion);
    shell.life=2.2;shell.bounces=0;
    fx.smoke(gun.localToWorld(v(0,.007,-.944)));
  }
  function physics(dt,sound){
    let count=0;
    for(const shell of pool){
      if(shell.life<=0||!dt)continue;
      const {body,vel}=shell;
      shell.life-=dt;
      vel.y-=9.81*dt;body.position.addScaledVector(vel,dt);
      if(body.position.y<.028){
        if(shell.bounces===0)sound.shell();
        shell.bounces++;
        body.position.y=.028;vel.y=Math.abs(vel.y)*.28;vel.x*=.68;
      }
      if(shell.bounces<3){body.rotation.x+=dt*15;body.rotation.z+=dt*11}
      body.updateMatrix();casings.setMatrixAt(count++,body.matrix);
    }
    if(dt){casings.count=count;casings.instanceMatrix.needsUpdate=true}
    if(dropped.visible&&dt){
      age+=dt;dropVelocity.y-=9.81*dt;
      dropped.position.addScaledVector(dropVelocity,dt);
      dropped.rotation.z+=dt*3;dropped.rotation.x+=dt*2;
      if(dropped.position.y<.11||age>1)dropped.visible=false;
    }
  }
  const f=new Batch();
  for(let i=0;i<9;i++)f.rod([0,.007,-.937],[r(-.123,.122),r(-.09,.125),r(-1.23,-.961)],r(.015,.054),
    i%2?0xff6310:0xffce73,LIGHT,.001,5);
  const flare=f.mesh(gun,ctx.weapon,false);
  const position=v();
  function move(t,steps,stride,recoil,reload,aim,lagX,lagY){
    const a=clamp(ctx.camera.aspect/.99,.446,1);
    const down=sin(reload*Math.PI);
    if(reload>0&&prior>.84&&reload<=.84){
      dropped.visible=true;age=0;
      dropped.position.copy(gun.position);dropped.quaternion.copy(gun.quaternion);
      dropVelocity.set(-.5,-.26,-.22).applyQuaternion(ctx.camera.quaternion);
    }
    prior=reload;
    magazine.visible=reload>.84||reload<.56;
    magazine.position.y=reload>.84?0:-clamp((reload-.32)/.24)*.24;
    magazine.position.x=magazine.position.y*.26;
    aim*=1-down;

    const weight=1-aim,lower=clamp((-ctx.camera.rotation.x-.72)*1.55)*weight;

    position.set((.203*a+.205*lower+sin(t*1.46)*.004+stride*.014*sin(steps)+lagX)*weight,
      (-.275+.092*lower+sin(t*2.27)*.003+stride*.012*cos(steps*2)+lagY)*(1-aim)-.148*aim+.034*down,
      -.034+.068*recoil-.051*down);
    gun.position.copy(position).applyQuaternion(ctx.camera.quaternion).add(ctx.camera.position);
    gun.rotation.set(.083*weight+.066*recoil*weight-.14*down,.143*a*weight+.38*down,
      (-.064-.25*lower+stride*.03*sin(steps))*weight-1.14*down,'YXZ');
    gun.quaternion.premultiply(ctx.camera.quaternion);
    flare.scale.setScalar(1-.38*aim);
    flare.position.z=-.937*(1-flare.scale.z);
    flare.visible=ctx.uniforms.flash.value>.13;
  }
  return {gun,move,eject,physics,reset};
}
