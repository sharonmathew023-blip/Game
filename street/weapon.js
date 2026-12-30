import * as T from '../vendor/three.module.min.js';
import { Batch, random, v, sin, cos, clamp, STEEL, EYE, LIGHT, CLOTH, GLASS } from './geometry.js?v=dz6';

const rubber=0x15181b, iron=0x32373a, parker=0x434946, wear=0x858276,
  grip=0x262929, bronze=0x6b5f47, copper=0xec6322, wood=0x6e4b2c, woodDark=0x4a311d;

function addArm(b){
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
  // Right arm comes in from the lower corner, with sleeve folds and a glove.
  b.rod([.26,-.39,-.02],[.105,-.185,-.225],.086,0x4b5046,CLOTH,.06,12);
  for(let j=0;j<5;j++){
    const t=j/4,x=.235-.105*t,y=-.345+.135*t,z=-.04-.145*t;
    b.oval(x,y,z,.077-.004*j,.07-.004*j,.042,0x41473d,CLOTH,.62,-.3,.2);
  }
  b.rod([.125,-.239,-.095],[.036,-.094,-.319],.062,grip,CLOTH,.057);
  b.rod([.102,-.198,-.155],[.058,-.128,-.26],.061,bronze,CLOTH,.056,12);
  b.oval(.027,-.078,-.325,.072,.07,.056,rubber,CLOTH);
  b.oval(.004,-.052,-.337,.036,.045,.045,grip,CLOTH,.3,-.25,-.1);
}

function buildCarbine(b,mag,r){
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
  b.box(0,.115,-.745,.004,.004,.005,copper,STEEL);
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
  addArm(b);
}

function buildShotgun(b,mag,r){
  const tube=(x,y,from,to,radius,c=iron,k=STEEL,sides=12)=>b.rod([x,y,from],[x,y,to],radius,c,k,radius,sides);
  // Wooden stock and receiver.
  b.box(0,-.048,-.032,.086,.126,.17,wood,CLOTH,.08);
  b.box(0,-.076,-.145,.075,.082,.13,grip,STEEL);
  b.box(0,-.012,-.268,.092,.108,.225,parker,STEEL);
  b.box(0,-.038,-.282,.082,.058,.20,iron,STEEL);
  tube(0,.022,-.058,-.19,.048,woodDark,CLOTH,10);
  // Thick barrel, under-barrel tube magazine, pump forend and bead sight.
  tube(0,.026,-.36,-.93,.029,iron,STEEL,12);
  tube(0,.026,-.90,-.948,.033,parker,STEEL,12);
  tube(0,-.03,-.40,-.86,.024,rubber,STEEL,10);
  b.box(0,-.018,-.565,.082,.07,.19,wood,CLOTH);
  for(let j=0;j<7;j++)b.box(0,-.018,-.49-j*.024,.086,.062,.008,woodDark,CLOTH);
  b.box(0,.069,-.42,.062,.014,.34,iron,STEEL);
  for(let j=0;j<20;j++)b.box(0,.079,-.27-j*.016,.052,.008,.009,j%3?parker:iron,STEEL);
  b.bead(0,.061,-.885,.012,.012,.012,copper,STEEL);
  b.box(.052,.002,-.30,.008,.042,.075,rubber,STEEL);
  b.box(.048,.026,-.30,.012,.012,.06,brassTone(),STEEL);
  // Side shell carrier with five spare shells.
  for(let j=0;j<5;j++){
    const z=-.225-j*.031;
    b.box(-.06,-.018,z,.022,.062,.024,0xa6402a,CLOTH);
    b.box(-.06,.019,z,.023,.013,.025,0xd8b25a,STEEL);
  }
  // Trigger guard and pump grip teeth.
  b.box(0,-.088,-.24,.032,.008,.085,iron,STEEL);
  for(let j=0;j<5;j++)b.box(0,-.095,-.54-j*.045,.084,.006,.011,woodDark,CLOTH);
  mag.box(0,-.048,-.325,.055,.085,.11,iron,STEEL);
  b.rod([-.04,.035,-.33],[-.04,.035,-.36],.016,wear,STEEL,.016,10);
  addArm(b);
}

function brassTone(){return 0xd8b25a}

function buildSniper(b,mag,r){
  const tube=(x,y,from,to,radius,c=iron,k=STEEL,sides=12)=>b.rod([x,y,from],[x,y,to],radius,c,k,radius,sides);
  // Long, slim body with a cheek rest and adjustable stock.
  b.box(0,-.038,-.04,.078,.12,.2,woodDark,CLOTH,.06);
  b.box(0,.01,-.04,.07,.036,.19,wood,CLOTH,.06);
  b.box(0,-.072,-.16,.066,.07,.14,grip,STEEL);
  b.box(0,-.012,-.31,.076,.096,.34,parker,STEEL);
  b.box(0,-.036,-.32,.07,.045,.26,iron,STEEL);
  // Long barrel, muzzle brake and folded bipod legs.
  tube(0,.014,-.47,-1.075,.017,iron,STEEL,12);
  tube(0,.014,-1.045,-1.115,.031,parker,STEEL,12);
  for(let j=0;j<3;j++)tube(0,.014,-1.06-j*.018,-1.068-j*.018,.034,rubber,STEEL,12);
  tube(0,-.018,-.50,-.82,.018,rubber,STEEL,8);
  for(const s of [-1,1]){
    b.rod([s*.035,-.045,-.82],[s*.05,-.095,-.47],.012,iron,STEEL,.008,8);
    b.bead(s*.05,-.098,-.47,.014,.014,.014,rubber,STEEL);
  }
  // Large scope with lens glass, turrets and two mounts.
  tube(0,.122,-.32,-.64,.042,rubber,STEEL,14);
  tube(0,.122,-.30,-.345,.049,parker,STEEL,14);
  tube(0,.122,-.615,-.66,.049,parker,STEEL,14);
  b.bead(0,.122,-.305,.04,.04,.008,0x4c99a8,EYE);
  b.bead(0,.122,-.657,.04,.04,.008,0x4c99a8,EYE);
  for(const z of [-.40,-.56]){
    b.box(0,.082,z,.034,.052,.036,iron,STEEL);
    b.box(0,.054,z,.05,.022,.05,parker,STEEL);
  }
  b.bead(0,.176,-.48,.02,.02,.02,iron,STEEL);
  b.bead(0,.176,-.47,.017,.017,.017,rubber,STEEL);
  b.box(.047,.122,-.47,.03,.02,.04,iron,STEEL);
  // Bolt handle on the right side.
  b.rod([.045,.032,-.30],[.108,.008,-.275],.012,wear,STEEL,.009,8);
  b.bead(.112,.006,-.271,.023,.023,.023,rubber,STEEL);
  b.box(.04,.02,-.22,.014,.03,.06,iron,STEEL);
  b.box(-.048,.01,-.33,.008,.05,.08,rubber,STEEL);
  // Sling loop and trigger guard.
  b.box(0,-.086,-.25,.03,.008,.085,iron,STEEL);
  b.rod([0,-.07,-.03],[0,-.07,-.15],.008,wear,STEEL,.008,8);
  mag.box(0,-.06,-.35,.052,.10,.13,iron,STEEL);
  addArm(b);
}

function buildPistol(b,mag,r){
  const tube=(x,y,from,to,radius,c=iron,k=STEEL,sides=10)=>b.rod([x,y,from],[x,y,to],radius,c,k,radius,sides);
  // Compact slide, barrel, grip and magazine.
  b.box(0,-.035,-.19,.074,.115,.30,parker,STEEL);
  b.box(0,-.06,-.19,.068,.04,.27,iron,STEEL);
  tube(0,-.012,-.33,-.43,.022,iron,STEEL,10);
  b.box(0,.045,-.36,.028,.015,.16,rubber,STEEL);
  b.bead(0,.055,-.43,.011,.011,.011,copper,STEEL);
  b.box(0,-.1,-.09,.058,.16,.082,grip,STEEL,-.24);
  b.box(0,-.1,-.09,.062,.035,.09,rubber,STEEL,-.24);
  mag.box(0,-.145,-.085,.05,.15,.066,iron,STEEL,-.24);
  for(const z of [-.25,-.19,-.13])b.box(-.039,-.025,z,.002,.018,.025,wear,STEEL);
  addArm(b);
}

function buildFlamegun(b,mag,r){
  const tube=(x,y,from,to,radius,c=iron,k=STEEL,sides=12)=>b.rod([x,y,from],[x,y,to],radius,c,k,radius,sides);
  // Fuel tanks, pressurised receiver, long nozzle and pilot flame.
  b.box(0,-.02,-.25,.092,.12,.4,parker,STEEL);
  b.box(0,-.05,-.25,.082,.05,.34,iron,STEEL);
  tube(0,.01,-.45,-1.0,.024,iron,STEEL,12);
  tube(0,.01,-.98,-1.04,.036,parker,STEEL,12);
  for(const s of [-1,1]){
    tube(s*.085,-.09,-.5,-.08,.044,copper,STEEL,12);
    tube(s*.085,-.09,-.08,-.04,.036,brassTone(),STEEL,10);
    b.rod([s*.085,.02,-.25],[s*.085,-.02,-.5],.015,iron,STEEL,.012,6);
  }
  for(let j=0;j<3;j++)tube(0,.01,-.55-j*.11,-.57-j*.11,.036,rubber,STEEL,12);
  b.bead(0,.055,-.99,.018,.018,.018,0xb0602a,STEEL);
  b.box(0,-.085,-.12,.058,.13,.085,grip,STEEL);
  mag.box(0,-.06,-.34,.055,.09,.11,iron,STEEL);
  addArm(b);
}

function buildShockwave(b,mag,r){
  const tube=(x,y,from,to,radius,c=iron,k=STEEL,sides=14)=>b.rod([x,y,from],[x,y,to],radius,c,k,radius,sides);
  // Heavy wide-body launcher with copper coils and a ring muzzle.
  b.box(0,-.02,-.26,.13,.15,.44,parker,STEEL);
  b.box(0,-.055,-.26,.115,.06,.38,iron,STEEL);
  tube(0,.012,-.46,-.86,.058,iron,STEEL,16);
  for(let j=0;j<4;j++)tube(0,.012,-.53-j*.09,-.555-j*.09,.075,copper,j%2?EYE:STEEL,16);
  tube(0,.012,-.86,-.92,.09,parker,STEEL,16);
  b.bead(0,.012,-.925,.075,.075,.02,0x3a6762,STEEL);
  b.box(0,.085,-.3,.07,.025,.22,rubber,STEEL);
  b.box(0,-.1,-.12,.065,.14,.085,grip,STEEL);
  mag.box(0,-.12,-.31,.068,.19,.12,iron,STEEL);
  for(const s of [-1,1])b.box(s*.07,.04,-.5,.018,.03,.075,rubber,STEEL);
  addArm(b);
}

function buildSmg(b,mag,r){
  const tube=(x,y,from,to,radius,c=iron,k=STEEL,sides=10)=>b.rod([x,y,from],[x,y,to],radius,c,k,radius,sides);
  // Compact machine pistol: stubby shroud, folded stock and straight box magazine.
  b.box(0,-.006,-.24,.085,.11,.30,parker,STEEL);
  b.box(0,-.04,-.24,.075,.05,.24,iron,STEEL);
  tube(0,.004,-.39,-.63,.020,iron,STEEL,10);
  tube(0,.004,-.59,-.65,.036,rubber,STEEL,10);
  for(let j=0;j<3;j++)b.box(0,.004,-.43-j*.06,.092,.07,.045,rubber,STEEL);
  mag.box(0,-.18,-.27,.06,.22,.085,iron,STEEL,.06);
  b.box(0,-.12,-.11,.055,.16,.075,grip,STEEL,-.18);
  b.box(0,.065,-.30,.036,.012,.22,iron,STEEL);
  b.box(0,.078,-.48,.02,.035,.035,rubber,STEEL);
  b.rod([0,.03,-.08],[0,.05,.09],.015,wear,STEEL,.012,6);
  b.rod([0,.05,.09],[0,-.03,-.06],.015,wear,STEEL,.012,6);
  addArm(b);
}
function buildDmr(b,mag,r){
  const tube=(x,y,from,to,radius,c=iron,k=STEEL,sides=12)=>b.rod([x,y,from],[x,y,to],radius,c,k,radius,sides);
  // Wooden marksman rifle: long tapered stock, slim barrel and compact scope.
  b.box(0,-.05,-.03,.08,.13,.22,wood,CLOTH,.07);
  b.box(0,-.01,-.06,.07,.04,.2,woodDark,CLOTH,.07);
  b.box(0,-.065,-.17,.066,.07,.15,grip,STEEL);
  b.box(0,-.012,-.32,.078,.10,.34,parker,STEEL);
  b.box(0,-.036,-.32,.072,.045,.27,iron,STEEL);
  tube(0,.014,-.48,-1.01,.018,iron,STEEL,12);
  tube(0,.014,-.98,-1.05,.026,parker,STEEL,12);
  for(let j=0;j<2;j++)b.box(0,.014,-1.02-j*.02,.055,.05,.012,rubber,STEEL);
  tube(0,.108,-.34,-.56,.032,rubber,STEEL,12);
  tube(0,.108,-.32,-.355,.038,parker,STEEL,12);
  tube(0,.108,-.545,-.58,.038,parker,STEEL,12);
  b.bead(0,.108,-.32,.031,.031,.008,0x4c99a8,EYE);
  for(const z of [-.40,-.51])b.box(0,.07,z,.03,.048,.03,iron,STEEL);
  mag.box(0,-.07,-.36,.05,.12,.14,iron,STEEL);
  b.rod([.04,.03,-.30],[.10,.01,-.27],.011,wear,STEEL,.009,8);
  b.box(0,-.085,-.25,.03,.008,.08,iron,STEEL);
  addArm(b);
}
function buildLmg(b,mag,r){
  const tube=(x,y,from,to,radius,c=iron,k=STEEL,sides=12)=>b.rod([x,y,from],[x,y,to],radius,c,k,radius,sides);
  // Belt-fed support gun: bulky receiver, drum box, carry handle and bipod.
  b.box(0,-.02,-.28,.13,.16,.46,parker,STEEL);
  b.box(0,-.07,-.28,.12,.07,.42,iron,STEEL);
  tube(0,.016,-.5,-1.0,.028,iron,STEEL,12);
  tube(0,.016,-.42,-.72,.062,rubber,STEEL,12);
  for(let j=0;j<5;j++)b.box(0,.016,-.47-j*.055,.14,.09,.022,rubber,STEEL);
  tube(0,.016,-.97,-1.04,.04,parker,STEEL,12);
  mag.box(0,-.20,-.27,.19,.24,.20,0x4b5347,STEEL);
  mag.box(0,-.20,-.27,.20,.04,.21,brassTone(),STEEL);
  b.box(0,-.13,-.10,.065,.16,.085,grip,STEEL);
  b.rod([-.06,.09,-.48],[-.06,.15,-.48],.014,iron,STEEL,.014,6);
  b.rod([.06,.09,-.48],[.06,.15,-.48],.014,iron,STEEL,.014,6);
  b.rod([-.06,.15,-.48],[.06,.15,-.48],.018,iron,STEEL,.018,6);
  for(const s of [-1,1])b.rod([s*.02,.02,-.92],[s*.26,-.22,-.92],.012,iron,STEEL,.008,6);
  b.box(0,.10,-.44,.04,.025,.30,iron,STEEL);
  b.box(0,.065,-.58,.035,.045,.04,iron,STEEL);
  addArm(b);
}

function mount(ctx,id,seed,build,config){
  const b=new Batch(),mag=new Batch(),r=random(seed);
  build(b,mag,r);
  const gun=b.mesh(ctx.gunScene,ctx.weapon,false);
  const magazine=mag.mesh(gun,ctx.weapon,false);
  const dropped=new T.Mesh(magazine.geometry,ctx.world);
  ctx.scene.add(dropped);
  // Per-gun case size and colour.
  const shell=config.shell||{};
  const brass=new Batch();
  const len=shell.length||.019,rad=shell.radius||.0065,color=shell.color||0xf3b24d;
  brass.rod([0,-len,0],[0,len,0],rad,color,STEEL,rad,8);
  brass.rod([0,-len,0],[0,-len+.003,0],rad*1.17,shell.cap||0xf5d78a,STEEL);
  const casings=new T.InstancedMesh(brass.geometry(),ctx.world,20);
  ctx.scene.add(casings);casings.frustumCulled=false;
  const pool=Array.from({length:20},()=>({body:new T.Object3D(),vel:v(),life:0}));
  const dropVelocity=v();
  let cursor=0,prior=0,age=0;
  const f=new Batch(),muzzle=config.muzzle;
  for(let i=0;i<9;i++)f.rod(muzzle,[muzzle[0]+r(-.123,.122),muzzle[1]+r(-.09,.125),muzzle[2]-r(.026,.29)],r(.015,.054),
    i%2?0xff6310:0xffce73,LIGHT,.001,5);
  const flare=f.mesh(gun,ctx.weapon,false);
  const position=v();
  const view=config.view||{};
  const viewX=view.x||0,viewY=view.y||0,viewZ=view.z||0,viewKick=view.kick||1;
  function reset(){
    prior=age=cursor=0;dropped.visible=false;casings.count=0;flare.visible=false;
    for(const s of pool)s.life=0;
  }
  reset();
  function eject(fx){
    const shell=pool[cursor];cursor=(cursor+1)%pool.length;
    shell.body.position.copy(gun.localToWorld(v(...config.eject)));
    shell.vel.set(r(1.08,1.69),r(1.1,1.75),r(-.42,.04)).applyQuaternion(gun.quaternion);
    shell.life=2.2;shell.bounces=0;
    fx.smoke(gun.localToWorld(v(...muzzle)));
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
    position.set((.203*a+.205*lower+sin(t*1.46)*.004+stride*.014*sin(steps)+lagX)*weight+viewX,
      ((-.275+.092*lower+sin(t*2.27)*.003+stride*.012*cos(steps*2)+lagY)*(1-aim)-.148*aim+.034*down)+viewY,
      -.034+.068*recoil*viewKick-.051*down+viewZ);
    gun.position.copy(position).applyQuaternion(ctx.camera.quaternion).add(ctx.camera.position);
    gun.rotation.set(.083*weight+.066*recoil*viewKick*weight-.14*down,
      .143*a*weight+.38*down,
      (-.064-.25*lower+stride*.03*sin(steps))*weight-1.14*down,'YXZ');
    gun.quaternion.premultiply(ctx.camera.quaternion);
    flare.scale.setScalar(1-.38*aim);
    flare.position.set(muzzle[0]*(1-flare.scale.x),muzzle[1]*(1-flare.scale.y),muzzle[2]*(1-flare.scale.z));
    flare.visible=ctx.uniforms.flash.value>.13;
  }
  return {id,gun,move,eject,physics,reset};
}

export function armory(ctx){
  return {
    rifle:mount(ctx,'rifle',934,buildCarbine,{
      muzzle:[0,.007,-.944],eject:[.048,.017,-.34],view:{}
    }),
    shotgun:mount(ctx,'shotgun',2151,buildShotgun,{
      muzzle:[0,.026,-.948],eject:[.055,.02,-.30],
      view:{y:-.008,z:-.012,kick:1.35},
      shell:{length:.03,radius:.009,color:0xb8452e,cap:0xd8b25a}
    }),
    sniper:mount(ctx,'sniper',3779,buildSniper,{
      muzzle:[0,.014,-1.115],eject:[.05,.03,-.31],
      view:{x:-.018,y:.014,z:-.018,kick:1.5},
      shell:{length:.026,radius:.007,color:0xe0b458,cap:0xf5d78a}
    }),
    pistol:mount(ctx,'pistol',4811,buildPistol,{
      muzzle:[0,-.012,-.435],eject:[.036,.03,-.19],
      view:{x:-.012,y:.006,z:-.006,kick:1.15},
      shell:{length:.017,radius:.0065,color:0xf0b752,cap:0xf5d78a}
    }),
    flamegun:mount(ctx,'flamegun',5297,buildFlamegun,{
      muzzle:[0,.015,-1.03],eject:[.048,.02,-.24],
      view:{y:-.004,z:-.014,kick:1.3},
      shell:{length:.024,radius:.008,color:0xb86a3a,cap:0xd8b25a}
    }),
    shockwave:mount(ctx,'shockwave',6131,buildShockwave,{
      muzzle:[0,.012,-.94],eject:[.05,.03,-.18],
      view:{y:.008,z:-.018,kick:1.65},
      shell:{length:.028,radius:.0095,color:0x8fd4cc,cap:0xd8e6e2}
    }),
    smg:mount(ctx,'smg',6721,buildSmg,{
      muzzle:[0,.004,-.65],eject:[.045,.02,-.24],
      view:{z:-.01,kick:.9},
      shell:{length:.015,radius:.006,color:0xf0b752,cap:0xf5d78a}
    }),
    dmr:mount(ctx,'dmr',7127,buildDmr,{
      muzzle:[0,.014,-1.05],eject:[.048,.028,-.32],
      view:{x:-.012,y:.01,z:-.012,kick:1.3},
      shell:{length:.025,radius:.007,color:0xe0b458,cap:0xf5d78a}
    }),
    lmg:mount(ctx,'lmg',7549,buildLmg,{
      muzzle:[0,.016,-1.04],eject:[.055,.03,-.30],
      view:{y:-.004,z:-.014,kick:1.25},
      shell:{length:.024,radius:.008,color:0xe0b458,cap:0xf5d78a}
    })
  };
}
