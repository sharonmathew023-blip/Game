import * as T from '../vendor/three.module.min.js';
import {footPlant,solveLeg} from './motion.js?v=dz1';
import { Batch, random, v, sin, cos, PI, max, min, clamp, SKIN, CLOTH, STEEL, EYE } from './geometry.js?v=dz6';

const blood=0x610f0a, cut=0x351512, boot=0x231e19, bone=0xbca784;
const skins=[0xaca88d,0x8a967f,0xa4a797,0x8b7b68];
// 0 mundu and shirt, 1 saree, 2 khaki, 3 shirt and dark trousers.
const looks=[
  {top:0x17505f,leg:0xd9cfb4,trim:0xb8933c,foot:boot},
  {top:0x1f4a35,leg:0xd9cfb4,trim:0xa3281d,foot:boot},
  {top:0x6e5c36,leg:0x51442a,trim:0x3a3220,foot:0x171411},
  {top:0xcfc7ad,leg:0x262b31,trim:0x8c8672,foot:boot}
];

// One batched skinned mesh per walker. The bind pose faces +Z and uses metres.
export function infected(ctx,street,index,kind='walker') {
  const k=index%4, skin=kind==='spitter'?0x789c48:kind==='screamer'?0xb2a1ae:skins[k], look=looks[k], top=({runner:0xb83422,spitter:0x83a63c,screamer:0x995a93,crawler:0xb97229})[kind]||look.top, leg=look.leg, foot=look.foot;
  const r=random(624+index*198), b=new Batch(true), bones=[], joints={};
  function joint(name,x,y,z,parent) {
    const bone=new T.Bone();
    bone.name=name;bone.position.set(x,y,z);
    if(parent) {
      bone.position.sub(joints[parent].rest);
      joints[parent].bone.add(bone);
    }
    joints[name]={bone,rest:v(x,y,z)};
    b.joint=bones.length;bones.push(bone);
    return bone;
  }
  const hips=joint('hips',0,.909,0);
  b.oval(0,.923,0,.193,.142,.131,leg,CLOTH);
  b.rod([0,.953,0],[0,1.012,0],.164,boot,CLOTH,.171,12);
  b.box(.023,.979,.165,.074,.046,.014,0x726653,STEEL);
  const spine=joint('spine',0,1.009,0,'hips');
  b.oval(0,1.139,-.016,.174,.206,.118,top,CLOTH);
  b.oval(0,1.332,-.024,.222,.225,.148,top,CLOTH,-.13);
  b.oval(0,1.45,-.039,.261,.106,.128,top,CLOTH);
  b.rod([0,1.465,-.023],[0,1.665,.071],.096,skin,SKIN,.073,10);
  // Shirt seams, torn front, strips of cloth and an open wound.
  b.oval(.04,1.301,.109,.093,.161,.023,blood,CLOTH,-.04,0,-.26);
  for(let j=0;j<5;j++){
    const y=1.276+j*.029;
    b.rod([.023,y,.132],[.094,y-.026,.126],.0076,j%3===0?bone:cut,SKIN,.004);
  }
  for(let i=0;i<23;i++){
    const x=r(-.15,.137);
    b.rod([x,1.102,.072],[x+r(-.051,.038),r(.854,1.019),.138],r(.012,.032),i%4?top:blood,CLOTH,.002,5);
  }
  for(const s of [-1,1]){
    b.rod([s*.1,1.531,.02],[s*.035,1.308,.134],.039,top,CLOTH,.014,6);
    b.rod([s*.024,1.33,.131],[s*.041,1.064,.108],.016,top,CLOTH,.024,6);
    for(let j=0;j<7;j++)b.bead(s*r(.025,.144),r(1.11,1.488),.109,r(.007,.028),r(.014,.052),.013,blood,0,0,0,r(-.4,.4));
  }
  if(k===2)b.rod([.037,1.495,.114],[-.011,1.03,.195],.029,0x211812,CLOTH,.046,4);
  const head=joint('head',0,1.582,.044,'spine');
  b.oval(0,1.73,.077,.121,.147,.132,skin,SKIN,.121);
  b.oval(0,1.653,.113,.101,.102,.094,skin,SKIN);
  b.bead(0,1.619,.187,.069,.061,.033,cut);
  b.bead(0,1.613,.208,.054,.045,.02,0x130b09);
  b.bead(0,1.564,.177,.065,.026,.042,skin,SKIN);
  b.rod([0,1.731,.19],[0,1.658,.225],.016,skin,SKIN,.022,6);
  for(const s of [-1,1]){
    b.bead(s*.116,1.69,.049,.019,.039,.025,skin,SKIN);
    b.bead(s*.061,1.662,.179,.039,.024,.022,skin,SKIN,0,0,s*.482);
    b.bead(s*.05,1.714,.196,.044,.029,.021,0x281e17,0,0,0,s*.175);
    b.bead(s*.048,1.713,.215,.016,.0096,.008,0xffb950,EYE);
    b.bead(s*.053,1.746,.188,.056,.019,.025,skin,SKIN,0,0,s*.261);
    b.bead(s*.015,1.658,.233,.008,.006,.008,cut);
    b.rod([s*.09,1.664,.158],[s*.055,1.575,.185],.024,s===1?blood:skin,SKIN,.016);
    b.rod([s*.05,1.602,.202],[s*.058,1.57,.217],.009,blood,0,.005,5);
    for(let j=0;j<3;j++){
      const x=s*(.008+j*.013);
      b.box(x,1.639,.223,.011,r(.009,.021),.008,bone);
      b.box(x,1.585,.221,.011,.009,.008,bone);
    }
  }
  // Uneven hairline. Vary distribution, missing tissue and coats between walkers.
  if(k!==1){
    b.oval(0,1.796,.046,.124,.1,.127,0x30281f,CLOTH,-.22);
    for(let i=0;i<13;i++){
      const a=r(-2.4,2.4);
      b.bead(.101*sin(a),r(1.751,1.827),.062-.101*cos(a),.027,.063,.036,0x241e19,CLOTH,.26,0,-a*.11);
    }
  }
  b.bead(-.064,1.801,.164,.034,.051,.014,blood,SKIN,.33,.08,-.46);
  b.rod([-.057,1.803,.184],[-.034,1.74,.211],.012,blood,0,.004);
  const limbs=[];
  for(const s of [-1,1]){
    const thigh=joint('hip'+s,s*.101,.907,0,'hips');
    const x=s*.111;
    b.rod([x,.921,0],[x,.514,.016],.102,leg,CLOTH,.077,10);
    b.oval(x,.732,.004,.103,.221,.111,leg,CLOTH);
    b.bead(x,.513,.018,.083,.101,.094,leg,CLOTH);
    b.bead(x,.514,.092,.06,.057,.022,s===1?blood:boot,CLOTH);
    const shin=joint('knee'+s,x,.512,.016,'hip'+s);
    b.rod([x,.526,.016],[x,.134,-.005],.079,leg,CLOTH,.063,10);
    b.oval(x,.349,-.013,.081,.174,.084,leg,CLOTH);
    if(k<2)b.bead(x,k===1?.19:.44,0,.083,.043,.086,look.trim,CLOTH);
    for(const y of [.225,.194,.172,.147])b.bead(x,y,0,.078,.029,.073,leg,CLOTH,.21);
    b.bead(x,.113,0,.074,.105,.089,foot,CLOTH);
    b.oval(x,.068,.071,.08,.061,.144,foot,CLOTH);
    b.box(x,.031,.073,.152,.045,.259,0x141618,CLOTH);
    const a=s*.234;
    const shoulder=joint('arm'+s,a,1.429,-.026,'spine');
    b.oval(a,1.397,-.019,.095,.115,.106,top,CLOTH);
    const torn=s===1||k===0;
    b.rod([a,1.404,-.03],[a,1.105,-.049],.082,torn?skin:top,torn?SKIN:CLOTH,.053,10);
    b.rod([a,1.422,-.021],[a,torn?1.286:1.139,-.047],.095,top,CLOTH,.081,10);
    for(let j=0;j<7;j++){
      const y=torn?1.318:1.176;
      b.rod([a+sin(j)*.069,y,cos(j)*.069-.036],[a+sin(j)*.079,y-r(.031,.13),cos(j)*.066-.038],.022,j%3?top:blood,CLOTH,.003,5);
    }
    b.bead(a,1.108,-.048,.057,.067,.062,skin,SKIN);
    const elbow=joint('elbow'+s,a,1.111,-.043,'arm'+s);
    b.rod([a,1.134,-.045],[a,.834,-.038],.058,skin,SKIN,.031,9);
    b.oval(a,1.039,-.046,.062,.109,.065,skin,SKIN);
    b.bead(a,1.013,.009,.042,.075,.011,blood,SKIN,.13,.11,.21*s);
    b.rod([a,.912,-.003],[a+.012,.861,-.001],.011,blood,0,.007);
    const hand=joint('hand'+s,a,.85,-.038,'elbow'+s);
    b.bead(a,.791,-.026,.055,.074,.031,skin,SKIN);
    for(let j=-1;j<3;j++){
      const off=(j-.5)*.022;
      const tip=.691+r(-.018,.017);
      b.rod([a+off,.769,-.021],[a+off*1.39,tip,-.015],.012,skin,SKIN,.009,5);
      b.rod([a+off*1.39,tip,-.015],[a+off*1.52,tip-.034,.009],.009,blood,SKIN,.005,5);
    }
    b.rod([a-s*.039,.818,-.017],[a-s*.072,.734,.012],.016,skin,SKIN,.01,6);
    limbs.push({s,thigh,shin,shoulder,elbow,hand});
  }
  const mesh=new T.SkinnedMesh(b.geometry(),ctx.world);
  mesh.add(hips);
  mesh.bind(new T.Skeleton(bones));
  mesh.boundingSphere=new T.Sphere(v(0,.9,0),1.49);
  mesh.castShadow=mesh.receiveShadow=true;
  ctx.scene.add(mesh);
  const shade=street.shade(0,0,1.38,1.05);
  const actor={mesh,hips,head,shade,phase:r(0,6.28),scale:r(.94,1.084),variant:k,active:false};
  const plant=footPlant([[-.11,.035,0],[.11,.035,.5]],{lift:.10,reach:.35});const rest=new T.Vector3(0,-.44,0);
  actor.resetMotion=()=>plant.reset();
  actor.pose=(t,walk,attack,flinch,fall,motion)=>{
    const phase=actor.phase, sway=sin(phase), bob=cos(phase*2);
    const lunge=attack;
    hips.position.set(.035*sway,.82+.024*bob-.025*walk-.7*fall,.034*sway-.61*fall);
    hips.rotation.set(-fall*1.57,.133*sway,.05*sway);
    spine.rotation.set(.27+.093*sin(phase+.41)+.266*lunge-.41*flinch,.176*cos(phase),.102*cos(phase)+.068*sin(t*1.66));
    head.rotation.set(-.186+.116*sin(t*1.95+index)+flinch*-.69,.165*cos(t+index),.24*sin(t*1.2+index)+.13*(k%2?1:-1));
    for(const {s,thigh,shin,shoulder,elbow,hand} of limbs){
      const step=s*sway, reach=(s===1)===(index%2===0);
      thigh.rotation.set(-.154-step*(.12+.372*walk),.074*s,.105*s);
      shin.rotation.x=.226+max(0,s*cos(phase))*(.1+.55*walk);
      shoulder.rotation.set(-(reach?1.23:.47)+.334*step-lunge*(reach?.57:1.37)+flinch*.32,-s*.156,s*(.247+.138*sin(phase+.34)));
      elbow.rotation.set(-.445-.184*cos(phase+s)-.19*flinch,s*.36,-s*.172);
      hand.rotation.set(.538+.22*sin(t*2.64+s),.1,s*.293);
    }
    if(actor.down){
      const d=actor.down;
      hips.position.y-=.72*d;spine.rotation.x+=d;head.rotation.x-=d;
      for(const {s,thigh,shin,shoulder} of limbs){
        thigh.rotation.x=1.43*d;shin.rotation.x=.4*d;
        shoulder.rotation.x=-(1.72+.4*s*sway)*d;
      }
    }
    if(motion&&!actor.down){plant.update(mesh.position.x,mesh.position.z,mesh.rotation.y,motion.dt,{strideLength:motion.stride,speed:motion.speed});mesh.updateMatrixWorld(true);limbs.forEach(({thigh,shin},i)=>solveLeg(thigh,shin,null,plant.feet[i].point,1,rest))}
    shade.position.x=mesh.position.x;shade.position.z=mesh.position.z-.47*fall;
    shade.material.opacity=.9-fall*.24;
  };
  return actor;
}
