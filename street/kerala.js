import * as T from '../vendor/three.module.min.js';
import {Batch, drawn, random, sin, cos, PI, WALL, ROAD, RUST, GLASS, STEEL, LIGHT, NEON, PAINT, BRICK, CLOTH} from './geometry.js?v=dz6';
import {group, plane, iron, dark} from './blocks.js?v=dz5';
import {OPEN_WORLD,buildOpenWorld} from './open-world.js?v=dz61';

// Four monsoon areas, each with its own bounds, mood and cover.
// navObstacles augment existing player collision footprints for infected only.
// They describe solid geometry already present, not new map objects.
export const KERALA={
  openworld:OPEN_WORLD,
  village:{
    id:'village',name:'Village Junction',ml:'നാട്ടിൻ ജംഗ്ഷൻ',tag:'CHAYAKKADA · AUTOS · BUS',
    note:'Open junction. Autos and a parked bus give hard cover.',
    bounds:{xMin:-16,xMax:16,zMin:-42,zMax:15},
    mods:{move:1,fog:.86,rain:1.1,frog:.6}
  },
  paddy:{
    id:'paddy',name:'Paddy Fields',ml:'നെൽപ്പാടം',tag:'BUNDS · COCONUT TREES · PUMP HOUSE',
    note:'Narrow mud bunds. Deep paddy water on both sides. Slow footing.',
    bounds:{xMin:-9,xMax:9,zMin:-42,zMax:15},
    mods:{move:.84,fog:1.05,rain:1.28,frog:1.2}
  },
  backwaters:{
    id:'backwaters',name:'Backwaters',ml:'കായലോരം',tag:'JETTY · HOUSEBOAT · CANOES',
    note:'A narrow wooden jetty over black water. Heavy rain and lantern light.',
    bounds:{xMin:-10,xMax:10,zMin:-42,zMax:15},
    mods:{move:1.02,fog:1,rain:1.35,frog:1.4}
  },
  munnar:{
    id:'munnar',name:'Munnar Tea Estate',ml:'തേയിലത്തോട്ടം',tag:'SLOPES · MIST · TIN SHED',
    note:'Tea terraces climb into thick mist. Wet slope slows the pace.',
    bounds:{xMin:-10,xMax:10,zMin:-42,zMax:15},
    mods:{move:.92,fog:1.85,rain:1.2,frog:.4}
  }
};
export const AREA_ORDER=['village','paddy','backwaters','munnar'];
// Correct Malayalam board text. Tests check every entry is Malayalam script.
export const SIGNS={
  tea:'ചായക്കട',bus:'ബസ്',busStop:'ബസ് സ്റ്റോപ്പ്',auto:'ഓട്ടോ',
  paddy:'നെൽപ്പാടം',pump:'ജലപമ്പ്',backwater:'കായലോരം',jetty:'ബോട്ട് ജെട്ടി',
  munnar:'മൂന്നാർ',teaEstate:'തേയിലത്തോട്ടം',teaShed:'തേയില'
};
const OPENINGS=[-17.6,-6.5,4.5];

// Canvas-drawn Malayalam board. Text is plain Unicode so phones use their own font.
export function signBoard(root,text,sub,x,y,z,w,h,rot=0,style={}){
  const bg=style.bg||'#f1e2b8',ink=style.ink||'#8f2a1c',border=style.border||'#3b2a1c';
  const map=drawn(640,200,(c,W,H)=>{
    c.fillStyle=bg;c.fillRect(0,0,W,H);
    c.strokeStyle=border;c.lineWidth=10;c.strokeRect(10,10,W-20,H-20);
    c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';
    c.font='900 '+(sub?88:104)+'px "Noto Sans Malayalam","Manjari","Rachana","AnjaliOldLipi",sans-serif';
    c.fillText(text,W/2,sub?H*.41:H*.53,W*.9);
    if(sub){c.font='700 27px monospace';c.fillStyle=border;c.fillText(sub,W/2,H*.83,W*.86)}
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}));
  mesh.position.set(x,y,z);mesh.rotation.y=rot;root.add(mesh);
  return mesh;
}

function contactShade(root){
  const contact=group(root);
  const ao=drawn(128,128,c=>{
    const fill=c.createRadialGradient(64,64,0,64,64,64);
    fill.addColorStop(0,'#010200');fill.addColorStop(.48,'rgba(1,3,3,.84)');fill.addColorStop(1,'rgba(1,3,3,0)');
    c.fillStyle=fill;c.fillRect(0,0,128,128);
  });
  return (x,z,w,d,yaw=0,y=.031)=>{
    const p=plane(contact,ao,x,y,z,w,d,yaw);
    p.rotateX(-PI*.5);
    return p;
  };
}

function crateBatch(){
  const box=new Batch();
  box.box(0,.13,0,.56,.26,.36,0x47533d,STEEL);
  box.box(0,.265,0,.58,.06,.38,0x212922,STEEL);
  for(let j=-1;j<=1;j++)box.box(j*.071,.15,.187,.036,.119,.012,0xffb143,NEON);
  box.box(0,.30,0,.37,.013,.045,0xffb143,NEON);
  return box;
}

function barrelBatch(){
  // Domestic LPG gas cylinder: red body, rounded shoulder, shroud ring and brass valve.
  const b=new Batch();
  b.rod([0,0,0],[0,.05,0],.315,0x3a3a36,STEEL,.325,16);
  b.rod([0,.05,0],[0,.6,0],.298,0xbf3a27,RUST,.298,18);
  b.rod([0,.6,0],[0,.74,0],.298,0xbf3a27,RUST,.2,18);
  b.rod([0,.74,0],[0,.805,0],.2,0xa93224,RUST,.1,16);
  b.rod([0,.805,0],[0,.86,0],.1,0x8d2a1e,STEEL,.085,12);
  b.rod([0,.34,0],[0,.36,0],.303,0xd8d0bd,STEEL,.303,18);
  b.rod([0,.56,0],[0,.58,0],.303,0xd8d0bd,STEEL,.303,18);
  b.rod([0,.86,0],[0,.9,0],.152,0x3b3d3a,STEEL,.152,14);
  b.rod([0,.9,0],[0,.925,0],.152,0x2b2d2a,STEEL,.085,14);
  b.rod([0,.885,0],[0,1.0,0],.048,0xb99a4a,STEEL,.048,8);
  b.bead(0,1.01,0,.06,.04,.06,0x8d7a3b,STEEL);
  b.box(0,.985,.02,.19,.035,.05,0x9c8642,STEEL);
  b.box(0,.42,.288,.3,.17,.025,0xe9e1cc,STEEL);
  b.box(0,.42,.3,.24,.035,.012,0xa93224,STEEL);
  b.box(0,.47,.3,.2,.025,.012,0xa93224,STEEL);
  b.rod([0,.14,.298],[0,.14,.31],.045,0x8d2a1e,STEEL,.045,8);
  return b;
}

function addBarrels(root,world,r,spots,obstacles,hard){
  const first=barrelBatch().mesh(root,world,true);
  const meshes=[first];
  for(let i=1;i<spots.length;i++){
    const mesh=first.clone();root.add(mesh);mesh.castShadow=mesh.receiveShadow=true;meshes.push(mesh);
  }
  return spots.map(([x,z],i)=>{
    const mesh=meshes[i];
    mesh.position.set(x,0,z);mesh.rotation.y=r(0,2);
    const obstacle={x,z,w:.32,d:.32,yaw:0};
    obstacles.push(obstacle);hard.push(mesh);
    const barrel={mesh,obstacle,hp:5,maxHp:5,alive:true,x,z};
    mesh.userData.barrel=barrel;
    return barrel;
  });
}

function finish(ctx,{root,hard,glass,obstacles,supplies,barrelSpots,lamps,fire,extra,r,clutter=true}){
  const {world}=ctx;
  const shade=contactShade(root);
  const crate=supplies.length?crateBatch().mesh(root,world,false):null;
  const crateList=supplies.map(([x,z],i)=>{
    let mesh=crate;
    if(i>0){mesh=crate.clone();root.add(mesh);mesh.castShadow=mesh.receiveShadow=true}
    mesh.position.set(x,0,z);mesh.userData.wait=0;
    return mesh;
  });
  const barrelList=addBarrels(root,world,r,barrelSpots,obstacles,hard);
  if(clutter){
  const wide=new Batch(),edge=extra.bounds.xMax;
  for(let i=0;i<22;i++){
    const x=(i%2?1:-1)*r(5.8,edge-1),z=-38+i*2.3;
    if(i%3){wide.box(x,.5,z,1,1,1,0x5c4a33,CLOTH,0,.3);wide.box(x,1.2,z,.6,.4,.6,0x463725,CLOTH)}
    else wide.rock(x,.45,z,.9,.8,.9,0x4f4a45,WALL);
    obstacles.push({x,z,w:.55,d:.55,yaw:0});
  }
  hard.push(wide.mesh(root,world,true));
  if(crate)for(const [x,z] of [[edge-2,-30],[2-edge,-22],[edge-2,8]]){
    const m=crate.clone();m.position.set(x,0,z);m.userData.wait=0;root.add(m);crateList.push(m);
  }
  }
  for(const mesh of hard)mesh.geometry.computeBoundingBox();
  ctx.scene.updateMatrixWorld();
  return {root,hard,glass,obstacles,shade,supplies:crateList,barrels:barrelList,lamps,fire:[0,-60,0],...extra};
}

function lampPost(b,x,y,z,color=0xffe2a0,wood=0x4a3d31){
  b.rod([x,0,z],[x,y+.16,z],.075,wood,RUST,.06,7);
  b.box(x,y+.12,z,.42,.07,.42,dark,STEEL);
  b.box(x,y,z,.3,.11,.3,color,LIGHT);
  b.box(x,y+.09,z,.36,.05,.36,dark,STEEL);
}

// Sloped tiled roof with a ridge along Z. Ridge sits at y+h above the eaves.
function tiledRoof(b,x,y,z,w,d,h,color=0xa64a29){
  const half=w/2,len=Math.hypot(half,h),ang=Math.atan2(h,half);
  for(const s of [-1,1]){
    b.box(x+s*half/2,y+h/2,z,len,.11,d,color,WALL,0,0,-s*ang);
    b.rod([x,y+h+.05,z-d/2],[x,y+h+.05,z+d/2],.1,0x6b2f1f,RUST,.1,7);
    for(let zz=z-d/2+.14;zz<z+d/2;zz+=.29){
      b.rod([x,y+h+.035,zz],[x+s*half,y+.045,zz],.038,0x8b3a22,CLOTH,.03,5);
    }
    // Eave trim
    b.box(x+s*(half+.02),y,z,d*.02+.05,.13,d,0x70301f,RUST);
  }
  // Gable ends
  for(const zz of [z-d/2,z+d/2]){
    b.box(x,y+h*.45,zz,.12,h*.9,.08,0x7d3a28,WALL);
  }
}

function coconut(b,x,z,h,lean,r){
  let last=[x,0,z];
  for(let j=1;j<=6;j++){
    const t=j/6;
    const cur=[x+lean*t*t,h*t,z+lean*.25*sin(t*3)];
    b.rod(last,cur,.15-.028*t,0x6f5a44,CLOTH,.125-.022*t,7);
    // Raised rings around the coconut trunk.
    b.bead(cur[0],cur[1],cur[2],.158-.029*t,.032,.158-.029*t,0x5b4a38,CLOTH);
    last=cur;
  }
  const top=last;
  for(let i=0;i<9;i++){
    const a=i*PI*2/9+.35, len=1.45+(i%3)*.24;
    const m1=[top[0]+cos(a)*len*.55,top[1]+.36+(i%2)*.14,top[2]+sin(a)*len*.55];
    const m2=[top[0]+cos(a)*len,top[1]-.34-(i%3)*.2,top[2]+sin(a)*len];
    b.rod(top,m1,.065,0x2f6a34,CLOTH,.045,5);
    b.rod(m1,m2,.048,0x295d2f,CLOTH,.018,5);
    for(let k=0;k<4;k++){
      const t=.28+k*.2;
      const px=top[0]+(m2[0]-top[0])*t,py=top[1]+(m2[1]-top[1])*t-.08,pz=top[2]+(m2[2]-top[2])*t;
      const s=(k%2?1:-1)*.46;
      b.rod([px,py,pz],[px+cos(a+PI/2)*.5*s,py-.3,pz+sin(a+PI/2)*.5*s],.07,0x38793c,CLOTH,.008,4);
      b.rod([px,py,pz],[px-cos(a+PI/2)*.5*s,py-.3,pz-sin(a+PI/2)*.5*s],.07,0x2c652f,CLOTH,.008,4);
    }
  }
  for(let i=0;i<3;i++){
    const a=i*2.1+.4;
    b.bead(top[0]+cos(a)*.19,top[1]-.16,top[2]+sin(a)*.19,.11,.13,.11,0x6a4a26,CLOTH);
  }
}

function banana(b,x,z,h,r){
  const stem=[x,h*.55,z];
  b.rod([x,0,z],stem,.095,0x6f7a44,CLOTH,.075,7);
  for(let i=0;i<6;i++){
    const a=i*PI/3+r(0,.4), tilt=.35+(i%2)*.22, len=1.25+r(0,.35);
    const mid=[x+cos(a)*len*.5,h*.72+.28, z+sin(a)*len*.5];
    const tip=[x+cos(a)*len,h*.62-.25-tilt*.3, z+sin(a)*len];
    b.rod(mid,stem,.07,0x4f8a37,CLOTH,.05,5);
    b.rod(stem,tip,.04,0x3e712c,CLOTH,.012,5);
    b.box(mid[0]+cos(a)*len*.2,mid[1],mid[2]+sin(a)*len*.2,len*.62,.035,.42,0x4a8434,CLOTH,0,-a,tilt*.45);
    b.box(tip[0],tip[1]+.08,tip[2],len*.4,.03,.3,0x5b9a3f,CLOTH,0,-a,tilt*.6);
    // Split leaf blades and a lighter midrib for close-up detail.
    for(const side of [-1,1]){
      const off=side*.19;
      b.box(mid[0]+cos(a)*len*.3+sin(a)*off,mid[1]-.02,mid[2]+sin(a)*len*.3-cos(a)*off,len*.46,.025,.24,0x528f38,CLOTH,0,-a+side*.22,tilt*.5);
    }
  }
  b.rod([x,h*.45,z],[x+.06,h*.68,z],.03,0x5a7a3a,CLOTH,.02,5);
}

function tree(b,x,z,h,r){
  b.rod([x,0,z],[x+.1,h*.7,z],.19,0x5b4a3d,CLOTH,.11,7);
  for(let i=0;i<4;i++){
    const a=i*PI/2+r(0,.6), y=h*.62+i%2*.28;
    b.rod([x,y,z],[x+cos(a)*1.2,y+.6,z+sin(a)*1.2],.07,0x57463a,CLOTH,.04,5);
    b.bead(x+cos(a)*1.45,y+.95,z+sin(a)*1.45,.95,.7,.9,i%2?0x2c5b36:0x356b3d,CLOTH);
  }
  b.bead(x+.08,h,z,.85,.75,.8,0x2f6239,CLOTH);
}

// ---------------------------------------------------------------- Village ----
function village(ctx){
  const {scene,world,uniforms}=ctx,r=random(720);
  const root=group(scene);root.visible=false;
  const obstacles=[],hard=[],glass=[],navObstacles=[];
  const solid=(x,z,w,d=w,yaw=0)=>navObstacles.push({x,z,w,d,yaw});
  const base=new Batch(),ruins=new Batch(),detail=new Batch();

  // Red laterite earth road with a junction crossing at z=-4.
  base.box(0,-.085,-14,44,.17,70,0x8a5438,ROAD);
  base.box(0,.004,-4,12.2,.035,7.6,0x925a3c,ROAD);
  // wet tyre ruts and red-soil puddles
  for(const s of [-1,1])for(let z=-40;z<16;z+=2.2){
    base.box(s*1.6,.024,z,1.5,.01,1.7,0x7a472f,PAINT,0,0,r(-.04,.04));
  }
  for(const [x,z] of [[-1.2,-14.5],[2.2,-8.4],[-2.6,1.8],[.8,6.5]])base.box(x,.028,z,1.6,.012,1.1,0x5e4a3a,GLASS,0,0,r(0,2));

  base.mesh(root,world,false);

  // Far silhouettes: coconut groves, house roofs and a distant hill line.
  const far=new Batch();
  for(let i=0;i<20;i++){
    const x=r(-28,28),z=r(-70,-52),h=r(3.6,8.5);
    far.box(x,h*.45,z,r(4,8),h,r(4,7),0x5d4c42,WALL);
    far.box(x,h*.94,z,r(4.6,8.6),r(.6,1.4),r(4.6,7.6),0x7a3a27,WALL,0,0,0);
  }
  far.box(0,2.2,26,60,12,6,0x3f3a32,WALL);
  far.mesh(root,world,false);

  // ---- Chayakkada (tea shop) on the left, facing the junction.
  {
    const x0=-5.85,x1=-3.35,z0=-10.1,z1=-6.5,roofY=2.28;
    // back and side walls
    ruins.box(x0,.95,(z0+z1)/2,.16,1.9,z1-z0,0x7a5a3e,WALL);
    ruins.box((x0+x1)/2,.95,z0,(x1-x0),1.9,.16,0x6f5338,WALL);
    ruins.box((x0+x1)/2,.95,z1,(x1-x0),1.9,.16,0x6f5338,WALL);
    // counter and posts
    ruins.box(x1-.12,.52,(z0+z1)/2,.18,1.04,z1-z0-.1,0x6b4a2c,CLOTH);
    ruins.box(x1-.12,1.08,(z0+z1)/2,.42,.09,z1-z0,0x8a6337,CLOTH);
    for(const z of [z0+.12,z1-.12])ruins.rod([x1-.1,0,z],[x1-.1,roofY,z],.06,0x5a4129,CLOTH,.055,7);
    // shelves with jars and tea glasses
    for(const y of [1.28,1.62]){
      ruins.box(x0+.22,y,(z0+z1)/2,.2,.05,z1-z0-.5,0x5a4129,CLOTH);
      for(let j=0;j<6;j++){
        const z=z0+.42+j*.4;
        ruins.bead(x0+.24,y+.14,z,.075,.11,.075,j%2?0xd8c08a:0x94602e,STEEL);
      }
    }
    // kettle, glasses and a snack jar on the counter
    ruins.rod([x1-.15,1.13,z0+1.0],[x1-.15,1.42,z0+1.0],.14,0x5a6062,STEEL,.1,10);
    ruins.rod([x1-.15,1.42,z0+1.0],[x1-.15,1.47,z0+1.0],.055,dark,STEEL,.04,8);
    ruins.rod([x1-.15,1.33,z0+1.0],[x1+.06,1.4,z0+1.0],.03,dark,STEEL,.02,6);
    for(let j=0;j<4;j++)ruins.rod([x1+.04,1.13,z0+1.05+j*.2],[x1+.04,1.27,z0+1.05+j*.2],.036,0xd9d2b8,GLASS,.042,8);
    ruins.bead(x1-.15,1.26,z1-.45,.13,.17,.13,0xbfd4e0,GLASS);
    // bench along the front
    ruins.box(x1+.32,.44,(z0+z1)/2,.36,.07,1.9,0x7a5a34,CLOTH);
    for(const z of [z0+.45,z1-.45])ruins.box(x1+.32,.22,z,.3,.44,.08,0x4a3624,CLOTH);
    // tiled roof
    tiledRoof(ruins,(x0+x1)/2-.1,2.2,(z0+z1)/2-.15,3.55,4.5,.72,0xa0482a);
    // sign board above the counter, facing the road
    signBoard(root,SIGNS.tea,'CHAYAKKADA · TEA & SNACKS',x1+.22,2.02,-8.3,2.5,.78,PI/2,{bg:'#f3e4b6',ink:'#9b2c1c'});
    ruins.rod([x1+.2,1.72,-9.45],[x1+.2,2.55,-9.45],.03,0x4a3a2a,CLOTH,.02,6);
    obstacles.push({x:-4.35,z:-8.3,yaw:0,w:.82,d:1.85});
    // Navigation-only footprints follow the existing full building and bench.
    solid((x0+x1)/2,(z0+z1)/2,(x1-x0)/2+.08,(z1-z0)/2+.08);
    solid(x1+.32,(z0+z1)/2,.18,.95);
  }

  // ---- Autos parked near the shop and junction.
  function auto(x,z,yaw,body=0xe0b120,roof=0x1d1f1f){
    const g=group(root,x,0,z,yaw),b=new Batch();
    b.box(0,.5,0,.78,.5,1.35,body,STEEL);
    b.box(0,.37,0,.82,.2,1.42,0x1b1d1d,STEEL);
    b.box(0,.82,.42,.74,.34,.5,0x2a2c2c,STEEL);
    b.box(0,1.2,0,.82,.07,1.32,roof,STEEL);
    b.box(0,1.06,-.42,.76,.28,.1,0x141616,GLASS);
    b.box(0,.95,.62,.6,.3,.05,0x8fa3a4,GLASS,0,-.25);
    for(const s of [-1,1])b.rod([s*.4,.36,-.46],[s*.4,.36,-.46],.035,0x555,STEEL,.035,8);
    for(const s of [-1,1])b.box(s*.37,1.02,-.2,.02,.34,.42,0x1a1c1c,STEEL);
    b.box(0,.86,-.68,.5,.18,.04,0xd7c88a,STEEL);
    // three wheels
    for(const [wx,wz] of [[-.4,-.46],[.4,-.46],[0,.6]]){
      b.rod([wx-.06,.28,wz],[wx+.06,.28,wz],.28,0x141313,STEEL,.28,12);
      b.rod([wx-.075,.28,wz],[wx+.075,.28,wz],.12,0x6b6a64,STEEL,.12,10);
    }
    b.box(0,1.25,.62,.34,.13,.04,0xffc45a,LIGHT);
    b.mesh(g,world,true);
    obstacles.push({x,z,yaw,w:.44,d:.78});
  }
  auto(-3.35,-5.55,.28,0xe3b321);
  auto(3.35,.9,-.3,0x2f9a5b,0xe3b321);

  // ---- Parked private bus on the right: big hard cover.
  {
    const bx=3.35,bz=-12.6;
    const b=new Batch();
    b.box(bx,1.28,bz,2.12,1.98,5.3,0xb23a2c,STEEL);
    b.box(bx,.52,bz,2.16,.5,5.34,0xe6d7ad,STEEL);
    b.box(bx,1.04,bz,2.18,.1,5.36,0xe6d7ad,STEEL);
    b.box(bx,2.3,bz,2.16,.12,5.34,0x7c2b21,STEEL);
    for(const s of [-1,1]){
      for(let j=0;j<5;j++){
        const z=bz-2.02+j*1.01,lit=j===1;
        b.box(bx+s*1.07,1.74,z,.035,.72,.82,lit?0x7b744c:0x1b282b,lit?LIGHT:GLASS);
        b.box(bx+s*1.075,2.13,z,.045,.07,.92,0x9a3326,STEEL);
        b.box(bx+s*1.075,1.34,z,.045,.06,.92,0xd9cba6,STEEL);
      }
      for(const z of [bz-1.75,bz+1.55]){
        b.rod([bx+s*.86,.48,z],[bx+s*1.0,.48,z],.48,0x141313,STEEL,.48,14);
        b.rod([bx+s*.99,.48,z],[bx+s*1.01,.48,z],.22,0x6e6b62,STEEL,.22,12);
      }
      b.box(bx+s*1.08,1.1,bz-1.6,.03,.09,.8,0x9a3326,STEEL);
    }
    b.box(bx,1.82,bz+2.66,.9,.8,.04,0x2a393c,GLASS);
    b.box(bx,1.82,bz-2.66,.7,.55,.04,0x1c2628,GLASS);
    for(const s of [-1,1]){
      b.box(bx+s*.72,1.0,bz+2.68,.28,.16,.04,0xffe6a8,LIGHT);
      b.box(bx+s*.74,.76,bz-2.68,.24,.14,.04,0xd8452e,LIGHT);
    }
    b.box(bx,2.44,bz+1.8,.9,.06,.5,0x5b5f5a,STEEL);
    b.mesh(root,world,true);
    signBoard(root,SIGNS.bus,'PRIVATE BUS',bx-1.09,1.62,bz+.2,1.9,.42,-PI/2,{bg:'#e8d8ae',ink:'#7d2c1c'});
    obstacles.push({x:bx,z:bz,yaw:0,w:1.05,d:2.68});
    solid(bx,bz,1.14,2.71);
  }
  // bus stop post and board on the left, past the shop
  ruins.rod([-4.55,0,-2.6],[-4.55,2.35,-2.6],.06,0x4a4038,CLOTH,.05,7);
  signBoard(root,SIGNS.busStop,'BUS STOP',-4.5,2.15,-2.6,1.9,.6,PI/2);

  // street furniture: bench, tea crates, bollards, electric post
  for(const [x,z] of [[-4.5,4.9],[4.45,-3.1],[4.5,4.2]]){
    ruins.box(x,.4,z,.3,.8,.3,0x7a5a3d,CLOTH);
    ruins.box(x,.83,z,.38,.1,.38,0x5c422c,CLOTH);
    obstacles.push({x,z,w:.2,d:.2,yaw:0});
  }
  ruins.box(-4.4,.25,1.4,.55,.5,.5,0x7a5a34,CLOTH);
  ruins.box(-4.4,.55,1.4,.6,.08,.55,0x5f4529,CLOTH);
  solid(-4.55,-2.6,.06);solid(-4.4,1.4,.3,.28);
  solid(-2.9,-8.3,.075);solid(2.15,-9.2,.075);
  lampPost(ruins,-2.9,3.05,-8.3);
  lampPost(ruins,2.15,3.0,-9.2);

  // Banana clumps and tiled-roof houses inside the laterite compounds.
  const plants=new Batch();
  for(const [x,z,h] of [[-7.2,-13.8,2.4],[7.1,-12.5,2.2],[-7.6,-2.6,2.5],[7.4,-1.2,2.3],[-7.3,7.2,2.3],[7.5,9.6,2.4],[-5.7,-5.2,2.0],[5.6,1.9,2.0]]){
    if(OPENINGS.some(o=>Math.abs(z-o)<1.7))continue;
    banana(plants,x,z,h,r);solid(x,z,.1);
  }
  for(const [s,z] of [[-1,-12],[1,-12],[-1,-1],[1,-1],[-1,10],[1,10]]){
    const x=s*20,lit=(s<0?z:-z)<-4;
    solid(x,z,2.1,2.7);
    plants.box(x,1.35,z,4.2,2.7,5.4,r()<.5?0xbfb49a:0xa89a80,WALL);
    plants.box(x,2.76,z,4.36,.16,5.56,0x8d8170,WALL);
    tiledRoof(plants,x,2.86,z,4.9,5.9,1.05,r()<.5?0xa64a29:0x93422a);
    const fx=x-s*2.11;
    plants.box(fx,1.05,z,.06,1.9,.95,0x3a2a1e,CLOTH);
    for(const dz of [-1.55,1.55]){
      plants.box(fx,1.6,z+dz,.06,.72,.9,lit?0xffb35f:0x223033,lit?LIGHT:GLASS);
      plants.box(fx,1.24,z+dz,.09,.09,1.04,0x6f5f4c,WALL);
    }
  }
  plants.mesh(root,world,false);

  // supplies and gas cylinders
  const supplies=[[-1.9,2.7],[2,-12.9],[-1.25,9.5],[1.6,-16.4]];
  const barrelSpots=[[-2.5,-11.1],[2.15,-16.6],[-3.9,-.4]];
  ruins.mesh(root,world,false);
  detail.mesh(root,world,false);
  ctx.detail.push(detail);
  return finish(ctx,{root,hard,glass,obstacles,supplies,barrelSpots,r,
    lamps:[[-2.9,3.05,-8.3],[2.15,3.0,-9.2]],fire:[-2.5,1.1,-11.1],extra:{mods:KERALA.village.mods,bounds:KERALA.village.bounds,navObstacles}});
}

// ------------------------------------------------------------------ Paddy ----
function paddy(ctx){
  const {scene,world}=ctx,r=random(1511);
  const root=group(scene);root.visible=false;
  const obstacles=[],hard=[],glass=[],navObstacles=[];
  const solid=(x,z,w,d=w,yaw=0)=>navObstacles.push({x,z,w,d,yaw});
  const base=new Batch(),stuff=new Batch(),detail=new Batch();

  // Deep paddy water on both sides and rising paddy beds.
  base.box(0,-.19,-14,26,.08,70,0x1b3b34,GLASS);
  for(const s of [-1,1]){
    // flooded field with young paddy rows
    for(let row=0;row<5;row++){
      const x=s*(3.15+row*1.25);
      base.box(x,-.02,-14,1.05,.09,64,0x2b4f2f,WALL);
      for(let z=-34;z<16;z+=.72){
        if(r()<.12)continue;
        const gx=x+r(-.42,.42),gz=z+r(-.25,.25),h=r(.3,.5);
        const green=r()<.5?0x4b8a3a:0x3d7a33;
        detail.rod([gx,-.01,gz],[gx+r(-.12,.12),h,gz+r(-.1,.1)],.045,green,CLOTH,.008,4);
        detail.rod([gx+.07,-.01,gz+.04],[gx+.07+r(.1,.16),h*.86,gz+.1],.04,0x58a043,CLOTH,.008,4);
        detail.rod([gx-.07,-.01,gz-.03],[gx-.07-r(.08,.14),h*.9,gz-.1],.04,0x39702f,CLOTH,.008,4);
      }
    }
    // far treeline silhouettes
    for(let i=0;i<8;i++){
      const x=s*(10.5+r(0,6)),z=-36+i*6.6+r(0,3);
      stuff.rod([x,0,z],[x+.2,r(4,7),z],.2,0x2a2a24,CLOTH,.1,6);
      stuff.bead(x+.2,r(4.6,7.6),z,2.1,1.2,1.8,0x25452f,CLOTH);
    }
  }
  // Mud bund: the only walkable strip, with wet ruts and grass at the edges.
  base.box(0,-.07,-14,5.0,.2,64,0x8b5c3a,ROAD);
  base.box(0,.036,-14,4.7,.03,64,0x7d5233,ROAD);
  for(const s of [-1,1]){
    base.box(s*2.44,-.02,-14,.36,.24,64,0x63432b,WALL);
    for(let z=-44;z<17;z+=1.4){
      base.box(s*1.5,.062,z,.8,.02,1.1,0x5c3f2a,PAINT,0,0,r(-.05,.05));
      for(let j=0;j<2;j++){
        const gz=z+r(-.5,.5),gx=s*(2.36+r(-.14,.16));
        detail.rod([gx,.02,gz],[gx+r(-.1,.1),r(.16,.42),gz+r(-.1,.1)],.03,0x6b8a3e,CLOTH,.005,4);
      }
    }
    // low wooden posts along the field edge
    for(let z=-30;z<14;z+=4.6){
      if(OPENINGS.some(o=>Math.abs(o-z)<1.4))continue;
      stuff.rod([s*2.5,0,z],[s*2.5,.6,z],.055,0x5a4530,CLOTH,.05,6);solid(s*2.5,z,.06);
    }
  }
  base.mesh(root,world,false);

  // Coconut palms along both edges, leaning over the bund.
  for(const [x,z,h,lean] of [[-3.6,-16,6.1,1.5],[3.5,-13.5,5.4,1.3],[-3.3,-8.2,5.8,1.2],[3.7,-4.4,6.4,1.6],[-3.4,.3,5.6,1.4],[3.4,4.2,6,1.3],[-3.7,8.7,5.7,1.5],[3.6,11.8,5.3,1.2]]){
    coconut(stuff,x,z,h,lean,r);solid(x,z,.18);
  }
  // Pump house on the right of the bund, near z=-11.2.
  {
    const x=1.48,z=-11.2,w=1.05,d=1.35,h=1.75;
    stuff.box(x,h/2,z,w,h,d,0x8d877a,WALL);
    stuff.box(x,h+.03,z,w+.3,.09,d+.3,0x646f6e,STEEL,0,0,.08);
    for(let j=-2;j<=2;j++)stuff.rod([x+j*.22,h+.09,z-d/2-.14],[x+j*.22,h+.09,z+d/2+.14],.035,0x7a4e33,RUST,.03,5);
    stuff.box(x,h*.5,z+d/2+.01,.42,.98,.04,0x3a3530,CLOTH);
    stuff.box(x+.34,h*.62,z+d/2+.02,.22,.2,.035,0x1c2224,GLASS);
    // pump motor and pipe into the field
    stuff.box(x-.72,.32,z+.1,.46,.5,.56,0x2e6f6b,STEEL);
    stuff.rod([x-.72,.06,z-.18],[x-.72,.06,z+.44],.14,0x47504f,STEEL,.14,10);
    stuff.rod([x-.95,.36,z+.1],[x-1.5,.36,z+.1],.055,0x454c4c,STEEL,.055,8);
    stuff.rod([x-1.5,.36,z+.1],[x-1.8,.06,z+.1],.055,0x454c4c,STEEL,.055,8);
    stuff.rod([x-1.8,.06,z+.1],[x-2.35,-.1,z+.1],.06,0x3f4a4a,STEEL,.055,8);
    signBoard(root,SIGNS.pump,'PUMP HOUSE',x-.02,1.5,z+d/2+.075,1.15,.4,0,{bg:'#e9dfbf',ink:'#24452f'});
    obstacles.push({x,z,w:.56,d:.72,yaw:0});solid(x-.72,z+.1,.23,.28);solid(x+1.05,z-.5,.075);
    lampPost(stuff,x+1.05,2.7,z-.5,0xffe3a6);
  }
  // Sluice gate over the channel (far right at z=1.5) and a scarecrow on the bund.
  {
    const x=2.3,z=1.4;
    stuff.box(x,.24,z,.5,.48,.5,0x5c4a35,CLOTH);
    stuff.rod([x-.28,0,z],[x-.28,1.9,z],.06,0x4c3c2c,CLOTH,.05,6);
    stuff.rod([x+.28,0,z],[x+.28,1.9,z],.06,0x4c3c2c,CLOTH,.05,6);
    stuff.box(x,1.7,z,.8,.1,.22,0x5e4630,CLOTH);
    stuff.box(x,1.15,z,.52,1.1,.08,0x6b4a2e,CLOTH);
    stuff.box(x,1.4,z-.04,.42,.4,.2,0x9a4a34,CLOTH);
    stuff.box(x,1.72,z-.05,.42,.4,.2,0x9a4a34,CLOTH);
    stuff.rod([x-.42,1.5,z-.05],[x+.42,1.5,z-.05],.04,0x6e5434,CLOTH,.04,5);
    stuff.bead(x,1.98,z-.05,.19,.16,.19,0xd9b75a,CLOTH);
    stuff.rod([x,2.1,z-.05],[x,2.32,z-.05],.1,0xc9a44a,CLOTH,.01,7);
    obstacles.push({x,z,w:.2,d:.2,yaw:0});
  }
  // Banana clumps on the bund edge and tiled farmhouses across the fields.
  for(const [x,z,h] of [[-3.15,-2.6,2.1],[3.2,-15.8,2.2],[-3.2,6.4,2.3],[3.1,9.4,2.0],[-3.0,11.4,2.2]]){banana(stuff,x,z,h,r);solid(x,z,.1)}
  for(const [x,z] of [[13,-1.6],[-13,-11.2]]){
    solid(x,z,2,2.5);
    stuff.box(x,1.3,z,4.0,2.6,5.0,0xb7ab90,WALL);
    tiledRoof(stuff,x,2.62,z,4.7,5.7,1.0,0x9c4528);
    const fx=x-Math.sign(x)*1.94;
    stuff.box(fx,1.7,z,.06,.7,.9,0xffb35f,LIGHT);
    stuff.box(fx,1.05,z+.6,.06,1.85,.85,0x3c2b1e,CLOTH);
  }
  for(const s of [-1,1])stuff.rod([s*1.95,0,11.2],[s*1.95,2.5,11.2],.07,0x4a3826,CLOTH,.055,7);
  signBoard(root,SIGNS.paddy,'PADDY FIELDS',0,2.15,11.2,3.3,.62,PI,{bg:'#f1e2b8',ink:'#2c5a30'});
  // A small footbridge rail near the rear lamp.
  solid(-1.95,11.2,.07);solid(1.95,11.2,.07);solid(-2.05,-5.5,.075);solid(2.05,-15.5,.075);
  lampPost(stuff,-2.05,2.85,-5.5,0xffe3a6);
  lampPost(stuff,2.05,2.85,-15.5,0xffe3a6);

  stuff.mesh(root,world,false);
  detail.mesh(root,world,false);
  ctx.detail.push(detail);

  const supplies=[[-1.6,2.8],[1.1,-8.3],[-.7,-14.6],[1.3,-16.8]];
  const barrelSpots=[[-1.7,-6.6],[-1.6,-10.1],[-.9,-16.2]];
  return finish(ctx,{root,hard,glass,obstacles,supplies,barrelSpots,r,
    lamps:[[-2.05,2.85,-5.5],[2.05,2.85,-15.5]],fire:[-1.7,1.1,-6.6],extra:{mods:KERALA.paddy.mods,bounds:KERALA.paddy.bounds,navObstacles}});
}

// ------------------------------------------------------------- Backwaters ----
function backwaters(ctx){
  const {scene,world}=ctx,r=random(2203);
  const root=group(scene);root.visible=false;
  const obstacles=[],hard=[],glass=[],navObstacles=[];
  const solid=(x,z,w,d=w,yaw=0)=>navObstacles.push({x,z,w,d,yaw});
  const base=new Batch(),wood=new Batch(),detail=new Batch();

  // Black backwater with sky reflections.
  base.box(0,-.2,-14,30,.08,74,0x11322f,GLASS);
  // distant bank with palms
  for(const s of [-1,1]){
    base.box(s*13.5,-.08,-14,4,.2,74,0x31402e,WALL);
    for(let z=-40;z<18;z+=6.4){
      const x=s*(12.4+r(0,1.8));
      wood.rod([x,0,z],[x+r(-.5,.5),r(4.6,7.2),z],.17,0x4e4436,CLOTH,.09,6);
      for(let k=0;k<5;k++){
        const a=k*1.26+r(0,.3);
        wood.rod([x,5.2,z],[x+cos(a)*1.7,5.1,z+sin(a)*1.7],.08,0x244c34,CLOTH,.02,4);
      }
    }
    // far Chinese-style lift nets on the bank
    for(const z of [-24,6]){
      const x=s*10.4;
      wood.rod([x,0,z],[x,4.6,z],.1,0x3c332a,CLOTH,.07,6);
      wood.rod([x,4.5,z],[x-s*1.9,1.8,z+.4],.045,0x3c332a,CLOTH,.03,5);
      wood.rod([x,4.5,z],[x-s*1.9,1.8,z-.4],.045,0x3c332a,CLOTH,.03,5);
      wood.rod([x-s*1.9,1.8,z+.4],[x-s*1.9,1.8,z-.4],.05,0x5a4a32,CLOTH,.05,5);
      wood.box(x-s*1.9,1.72,z,1.45,.03,2.3,0x6e6750,CLOTH,0,.2);
    }
  }

  // Wooden jetty from z=-45 to z=17, a narrow plank walkway.
  for(let z=-45;z<17;z+=.29){
    const w=5.06+r(-.1,.1);
    wood.box(r(-.04,.04),.02+r(0,.012),z,w,.13,.25,r()<.5?0x6c5237:0x74583a,WALL,0,r(-.012,.012),r(-.01,.01));
  }
  for(const x of [-2.15,-.72,.72,2.15])wood.box(x,-.12,-14,.16,.2,63,0x4a3826,CLOTH);
  for(let z=-42;z<16;z+=3.7){
    for(const s of [-1,1]){
      wood.rod([s*2.36,-1.3,z],[s*2.36,.3,z],.12,0x3f3124,CLOTH,.105,8);
      wood.rod([s*2.36,.2,z],[s*2.36,.2,z+.08],.25,0x4e3c2a,CLOTH,.25,8);solid(s*2.36,z+.04,.25,.29);
    }
  }
  // Side plank walkways at the three spawn points.
  for(const s of [-1,1])for(const z of OPENINGS){
    for(let x=2.6;x<9.7;x+=.3){
      wood.box(s*(x+.1),.015,z,1.92,.12,.26,r()<.5?0x56432f:0x5f4933,WALL,0,0,r(-.02,.02));
    }
    for(const dz of [-.95,.95])wood.box(s*6.2,-.1,z+dz,.2,.22,3.4,0x3f3124,CLOTH);
    for(const x of [3.2,5.0,6.8,8.8])for(const dz of [-.95,.95])wood.rod([s*x,-1.3,z+dz],[s*x,.04,z+dz],.09,0x3b2e22,CLOTH,.08,7);
    for(const dz of [-.92,.92])wood.rod([s*2.9,.72,z+dz],[s*9.3,.72,z+dz],.035,0xa58a61,CLOTH,.035,5);
  }
  wood.box(0,-.045,-14,21,.1,63,0x5f4933,WALL);
  for(const [x,z] of [[3.9,-4.4],[-3.8,-13.6],[3.7,6.4]])obstacles.push({x,z,yaw:0,w:.4,d:1.7});
  obstacles.push({x:4.75,z:-11.2,yaw:0,w:1.3,d:3.6});
  solid(4.75,-11.2,1.3,4.15);
  // Rope railings on the jetty, with gaps at the walkways.
  for(const s of []){
    let prev=null;
    for(let z=-44;z<17;z+=2.15){
      if(OPENINGS.some(o=>Math.abs(o-z)<1.6)){prev=null;continue}
      wood.rod([s*2.43,.04,z],[s*2.43,1.02,z],.065,0x4a3826,CLOTH,.055,7);
      wood.bead(s*2.43,1.05,z,.095,.07,.095,0x5c4630,CLOTH);
      if(prev)wood.rod([s*2.43,.92,prev],[s*2.43,.92,z],.022,0xb0976d,CLOTH,.022,5);
      prev=z;
    }
  }
  base.mesh(root,world,false);

  // ---- Kettuvallam (houseboat) moored on the right.
  {
    const bx=4.75,bz=-11.2,len=6.4,w=2.5,deck=.32;
    wood.box(bx,deck,bz,w,.62,len,0x4d3826,CLOTH);
    wood.box(bx,deck+.34,bz,w-.18,.08,len-.2,0x6a4f33,CLOTH);
    // curved hull ends
    for(const s of [-1,1]){
      wood.rod([bx,deck+.1,bz+s*len/2],[bx,deck+.85,bz+s*(len/2+.75)],.55,0x453221,CLOTH,.28,10);
      wood.rod([bx,deck+.86,bz+s*(len/2+.72)],[bx,deck+1.15,bz+s*(len/2+.95)],.28,0x3d2c1d,CLOTH,.06,8);
    }
    // woven arched roof
    for(let z=bz-2.5;z<=bz+2.5;z+=.42){
      let prev=null;
      for(let i=0;i<=6;i++){
        const t=i/6*PI;
        const p=[bx+cos(t)*1.16,deck+.98+sin(t)*1.05,z];
        if(prev)wood.rod(prev,p,.045,0xb08a48,CLOTH,.035,5);
        prev=p;
      }
    }
    for(let i=0;i<5;i++){
      const t=(i+.5)/5*PI;
      wood.rod([bx+cos(t)*1.17,deck+.98+sin(t)*1.05,bz-2.55],[bx+cos(t)*1.17,deck+.98+sin(t)*1.05,bz+2.55],.045,0x8c6c39,CLOTH,.03,5);
    }
    // lit cabin windows and lantern
    for(const z of [bz-1.6,bz,bz+1.6]){
      wood.box(bx-1.05,deck+1.02,z,.06,.58,.86,0x7d6841,LIGHT);
      wood.box(bx-1.09,deck+1.02,z,.05,.08,.96,0x3a2d1e,CLOTH);
      wood.box(bx-1.09,deck+1.02,z,.05,.66,.08,0x3a2d1e,CLOTH);
    }
    wood.rod([bx-1.25,deck+.95,bz+3.05],[bx-1.25,deck+1.9,bz+3.05],.03,0x3e3021,CLOTH,.02,5);
    wood.box(bx-1.25,deck+1.75,bz+3.05,.19,.28,.19,0xffd27a,LIGHT);
    lampPost(wood,bx-1.27,2.9,bz+3.1,0xffd27a,0x3e3021);
  }

  // ---- Canoes: three moored, one drawn up on the jetty as cover.
  function canoe(x,z,yaw,color=0x59412b){
    const g=group(root,x,0,z,yaw),b=new Batch();
    solid(x,z,.4,2.19,yaw);
    b.box(0,.16,0,.62,.26,3.0,color,CLOTH);
    b.box(0,.28,0,.5,.08,2.6,0x2a2018,CLOTH);
    for(const s of [-1,1]){
      b.rod([0,.18,s*1.5],[0,.52,s*2.12],.3,color,CLOTH,.07,8);
      b.box(s*.31,.36,0,.05,.22,2.8,0x6a4f34,CLOTH);
    }
    b.box(0,.22,.4,.68,.07,.22,0x7a5c3a,CLOTH);
    b.rod([.25,.5,-.5],[.52,.86,-.95],.025,0x8a6c44,CLOTH,.018,5);
    b.box(.54,.86,-.98,.16,.04,.3,0x8a6c44,CLOTH,0,.4);
    b.mesh(g,world,true);
  }
  canoe(3.9,-4.4,.12,0x5b432c);
  canoe(-3.8,-13.6,-.1,0x4c3826);
  canoe(3.7,6.4,.08,0x61482f);
  {
    const g=group(root,1.92,.28,-10.6,.06),b=new Batch();
    b.box(0,.18,0,.58,.34,3.0,0x4c3a28,CLOTH);
    b.box(0,.36,0,.46,.06,2.5,0x2b2118,CLOTH);
    for(const s of [-1,1])b.rod([0,.2,s*1.5],[0,.56,s*2.05],.28,0x4c3a28,CLOTH,.06,8);
    b.mesh(g,world,true);
    obstacles.push({x:1.92,z:-10.6,yaw:.06,w:.34,d:1.55});solid(1.92,-10.6,.34,2.13,.06);
  }

  // ---- Drying net rack on the jetty (cover) and fish crates.
  {
    const nx=-1.78,nz=2.4;
    for(const dz of [-.85,.85])wood.rod([nx,.04,nz+dz],[nx,1.62,nz+dz],.055,0x59432d,CLOTH,.045,6);
    wood.rod([nx,1.58,nz-.9],[nx,1.58,nz+.9],.045,0x59432d,CLOTH,.04,5);
    for(let i=-8;i<=8;i++){
      const z=nz+i*.1;
      wood.rod([nx,1.55,z],[nx+.02,.14,z],.012,0xb8a37c,CLOTH,.012,4);
    }
    for(let y=.2;y<1.55;y+=.14)wood.rod([nx+.01,y,nz-.85],[nx+.01,y,nz+.85],.011,0xa8936e,CLOTH,.011,4);
    obstacles.push({x:nx,z:nz,w:.14,d:.9,yaw:0});
  }
  // Fish crates and a coil of rope
  for(const [x,z] of [[1.55,-2.4],[1.6,-2.95]]){
    stuffless(wood,x,z,r);
    obstacles.push({x,z,w:.3,d:.28,yaw:r(0,.4)});
  }
  // sign at the jetty
  wood.rod([-2.2,0,11.3],[-2.2,2.5,11.3],.07,0x4a3826,CLOTH,.06,7);
  wood.rod([-2.2,0,11.3],[-.7,2.5,11.3],.07,0x4a3826,CLOTH,.06,7);
  signBoard(root,SIGNS.jetty,'BOAT JETTY',-1.45,2.18,11.3,2.15,.68,PI,{bg:'#efe0b4',ink:'#1f4434'});
  for(const [x,z,h] of [[12.6,-9,2.3],[-12.5,2.5,2.2],[12.7,9.6,2.0]])banana(wood,x,z,h,r);
  for(const [x,z] of [[13.4,-3.5],[-13.2,8.0]]){
    wood.box(x,1.2,z,3.6,2.4,4.6,0xb3a78d,WALL);
    tiledRoof(wood,x,2.42,z,4.3,5.3,.95,0x9b4428);
    wood.box(x-Math.sign(x)*1.76,1.5,z,.06,.6,.8,0xffb35f,LIGHT);
  }
  signBoard(root,SIGNS.backwater,'BACKWATERS',-2.42,1.9,6.2,1.7,.52,PI/2,{bg:'#efe0b4',ink:'#1f4434'});
  solid(-2.2,11.3,.07);solid(-2.3,-3,.075);solid(2.3,-15.4,.075);solid(2.3,8,.075);
  lampPost(wood,-2.3,2.85,-3.0,0xffd98f);
  lampPost(wood,2.3,2.85,-15.4,0xffd98f);
  lampPost(wood,2.3,2.85,8.0,0xffd98f);

  wood.mesh(root,world,false);
  detail.mesh(root,world,false);
  ctx.detail.push(detail);

  const supplies=[[-1.35,4.4],[1.35,-4.9],[-1.5,-13.4],[1.25,-16.4]];
  const barrelSpots=[[1.85,-7.1],[-1.8,-11.2],[-.2,-16.2]];
  return finish(ctx,{root,hard,glass,obstacles,supplies,barrelSpots,r,
    lamps:[[-2.3,2.85,-3.0],[2.3,2.85,-15.4]],fire:[1.85,1.1,-7.1],extra:{mods:KERALA.backwaters.mods,bounds:KERALA.backwaters.bounds,navObstacles}});
}
function stuffless(b,x,z,r){
  b.box(x,.16,z,.52,.32,.46,0x5c4a33,CLOTH,0,r(0,.5));
  b.box(x,.33,z,.56,.05,.5,0x463725,CLOTH,0,r(0,.5));
}

// ----------------------------------------------------------------- Munnar ----
function munnar(ctx){
  const {scene,world}=ctx,r=random(3307);
  const root=group(scene);root.visible=false;
  const obstacles=[],hard=[],glass=[],navObstacles=[];
  const solid=(x,z,w,d=w,yaw=0)=>navObstacles.push({x,z,w,d,yaw});
  const base=new Batch(),stuff=new Batch(),detail=new Batch();

  // Wet estate road with red mud shoulders.
  base.box(0,-.085,-14,24,.17,70,0x5d4a3a,ROAD);
  base.box(0,.03,-14,22,.035,70,0x6c5642,ROAD);
  for(const s of [-1,1]){
    base.box(s*10.9,.02,-14,.9,.22,64,0x7c4c33,ROAD);
    for(let z=-44;z<17;z+=1.6){
      base.box(s*r(2.4,4.1),.056,z,r(.7,1.5),.018,r(.9,1.6),0x544232,PAINT,0,0,r(-.05,.05));
    }
  }
  // Terraced tea slopes climbing on both sides.
  for(const s of [-1,1]){
    for(let tier=0;tier<5;tier++){
      const x=s*(12+tier*2.15),top=.85+tier*.92,width=2.3,depth=72;
      base.box(x,top/2-.45,-14,width,top+.9,depth,0x5a4132,WALL);
      base.box(x-s*width*.46,top+.1,-14,.22,.24,depth,0x6f4a36,BRICK);
      // rounded tea bushes in rows on each terrace
      for(let z=-35;z<17;z+=1.02){
        const bx=x+r(-.55,.55),bz=z+r(-.22,.22),rad=r(.42,.58),h=r(.32,.46);
        detail.oval(bx,top+.12+h*.55,bz,rad,h,rad*.95,tier%2?0x2f6b3c:0x367540,CLOTH);
      }
      // scattered silver-oak style trees
      for(let k=0;k<3;k++){
        const z=-30+k*19+r(0,8),x0=x+r(-.4,.4);
        stuff.rod([x0,top,z],[x0+r(-.3,.3),top+5.4,z],.14,0x544538,CLOTH,.08,6);
        for(let j=0;j<3;j++){
          const a=j*2.1+r(0,.5);
          stuff.rod([x0,top+3.6+j*.55,z],[x0+cos(a)*1.25,top+4.2+j*.55,z+sin(a)*1.25],.06,0x4c3f33,CLOTH,.035,5);
          stuff.bead(x0+cos(a)*1.45,top+4.6+j*.55,z+sin(a)*1.45,.95,.62,.9,0x2c5a38,CLOTH);
        }
      }
    }
    // far misty ridge silhouette
    for(let i=0;i<6;i++){
      const x=s*(24+i*2.4),h=10+i*3.1;
      base.box(x,h/2-1,-14,7.4,h,72,0x2b3330,WALL);
    }
  }
  // estate boundary posts with rope along the road edge
  for(const s of [-1,1])for(let z=-30;z<15;z+=3.2){
    if(OPENINGS.some(o=>Math.abs(o-z)<1.6))continue;
    stuff.rod([s*4.55,0,z],[s*4.55,.9,z],.065,0x4e3c2b,CLOTH,.05,6);solid(s*4.55,z,.065);
  }
  base.mesh(root,world,false);

  // ---- Tin shed (tea workers' store) on the left around z=-10.
  {
    const x=-3.3,z=-10.1,w=1.85,d=1.65,h=1.9;
    stuff.box(x,h/2,z,w,h,d,0x7d6a52,WALL);
    stuff.box(x,h*.5,z-d/2-.01,.5,1.15,.05,0x282521,CLOTH);
    stuff.box(x+.55,h*.62,z-d/2-.02,.5,.46,.04,0x1e2829,GLASS);
    // corrugated tin roof, sloped and ridged
    stuff.box(x,h+.1,z,w+.5,.1,d+.7,0x667573,STEEL,0,0,.13);
    for(let j=-4;j<=4;j++)stuff.rod([x+j*.24,h+.17,z-d/2-.32],[x+j*.24-.24,h+.1,z+d/2+.32],.035,j%3===0?0x8a5436:0x77837f,RUST,.03,5);
    // tin patches and rust on the walls
    stuff.box(x-.5,.7,z-d/2-.025,.5,.62,.025,0x6a7774,STEEL,0,0,r(-.08,.08));
    stuff.box(x+.15,1.3,z-d/2-.02,.4,.3,.025,0x8c5a3b,RUST);
    // tea sacks inside and a weighing scale by the door
    stuff.bead(x+.3,.24,z-.1,.3,.3,.26,0x8a6a44,CLOTH);
    stuff.bead(x-.25,.22,z+.2,.28,.26,.24,0x7c5e3c,CLOTH);
    stuff.rod([x-.5,0,z-d/2-.38],[x-.5,.62,z-d/2-.38],.035,0x4a443c,STEEL,.035,6);
    stuff.box(x-.5,.6,z-d/2-.38,.5,.07,.35,0x6a746f,STEEL);
    stuff.bead(x-.5,.7,z-d/2-.38,.09,.09,.09,0x333, STEEL);
    signBoard(root,SIGNS.teaShed,'TEA SHED',x+.18,1.62,z-d/2-.045,1.15,.4,PI,{bg:'#e8dcb9',ink:'#2c4b36'});
    obstacles.push({x,z,w:.94,d:.84,yaw:0});
    lampPost(stuff,x+1.15,2.6,z+d/2+.4,0xffe2a0);
  }

  // Estate entry board across the start of the road.
  {
    const z=11.5;
    for(const s of [-1,1]){stuff.rod([s*2.5,0,z],[s*2.5,2.75,z],.085,0x4a3929,CLOTH,.065,7);solid(s*2.5,z,.085)}
    stuff.box(0,2.32,z,5.1,.76,.14,0x6b4a2f,CLOTH);
    signBoard(root,SIGNS.munnar+' '+SIGNS.teaEstate,'MUNNAR TEA ESTATE',0,2.32,z-.08,4.85,.68,PI,{bg:'#f2e4bb',ink:'#7a2b1c'});
  }
  // Cut tea bushes and a boulder for cover on the road edges.
  const bushSpots=[[3.55,-2.6,.62],[-3.6,2.8,.58],[3.5,6.2,.6],[-3.7,8.6,.56],[2.9,2.2,.46],[-3.2,-15.8,.62]];
  for(const [x,z,s] of bushSpots){
    stuff.box(x,.16,z,s*1.5,.32,s*1.5,0x5c4634,WALL,0,r(0,2));
    for(let i=0;i<5;i++){
      const a=i*1.26;
      stuff.oval(x+cos(a)*s*.42,.62+r(0,.1),z+sin(a)*s*.42,s*.62,s*.58,s*.6,i%2?0x2f6b3c:0x3a7c46,CLOTH);
    }
    stuff.oval(x,.86,z,s*.78,s*.62,s*.76,0x357540,CLOTH);
    obstacles.push({x,z,w:s*.68,d:s*.68,yaw:0});
  }
  {
    const x=2.55,z=-15.2;
    stuff.rock(x,.42,z,.95,.8,.9,0x6b625a,WALL,.2,.6,.15);
    stuff.rock(x-.3,.2,z+.35,.55,.42,.5,0x5c544d,WALL);
    obstacles.push({x,z,w:.52,d:.46,yaw:0});
  }
  // Stacked tea crates and a rain barrel near the shed.
  const crates=[[-2.35,4.2],[-2.9,4.35]];
  for(const [x,z] of crates){
    stuff.box(x,.22,z,.56,.44,.48,0x7a5c3c,CLOTH,0,r(0,.4));
    stuff.box(x,.48,z,.58,.05,.5,0x5d4530,CLOTH,0,r(0,.4));
    obstacles.push({x,z,w:.3,d:.3,yaw:0});
  }
  stuff.rod([2.2,0,9.2],[2.2,.68,9.2],.3,0x2b3f3d,STEEL,.25,12);
  stuff.rod([2.2,.66,9.2],[2.2,.7,9.2],.27,0x4a6b6a,STEEL,.27,12);
  obstacles.push({x:2.2,z:9.2,w:.28,d:.28,yaw:0});
  for(const [x,z,h] of [[-4.78,-6.2,2.0],[4.78,-11.4,2.1],[-4.72,5.2,1.9],[4.72,3.2,2.0]]){banana(stuff,x,z,h,r);solid(x,z,.1)}
  {
    const hx=-12.4,hy=3.6,hz=-9.5;
    stuff.box(hx,hy+1.2,hz,3.6,2.4,4.6,0xb4a98f,WALL);
    tiledRoof(stuff,hx,hy+2.4,hz,4.2,5.2,.95,0x9b4428);
    stuff.box(hx+1.83,hy+1.4,hz,.06,.6,.8,0xffb35f,LIGHT);
  }
  solid(-3.9,-14.2,.075);solid(3.9,11.2,.075);solid(-2.15,-9.275+.4,.075);
  lampPost(stuff,-3.9,2.9,-14.2,0xffe2a0);
  lampPost(stuff,3.9,2.9,11.2,0xffe2a0);

  stuff.mesh(root,world,false);
  detail.mesh(root,world,false);
  ctx.detail.push(detail);

  const supplies=[[-1.9,2.8],[2,-6.6],[1.2,10],[-1.2,-15.9]];
  const barrelSpots=[[2.1,-4.9],[-1.9,-7.3],[1.75,-16.4]];
  return finish(ctx,{root,hard,glass,obstacles,supplies,barrelSpots,r,
    lamps:[[-3.9,2.9,-14.2],[3.9,2.9,11.2]],fire:[2.1,1.1,-4.9],extra:{mods:KERALA.munnar.mods,bounds:KERALA.munnar.bounds,navObstacles}});
}

const builders={village,paddy,backwaters,munnar,openworld:ctx=>buildOpenWorld(ctx,{group,signBoard,coconut,banana,lampPost,finish})};
export function buildArea(ctx,id){
  if(!builders[id])throw Error('Unknown area '+id);
  return builders[id](ctx);
}
export function buildAllAreas(ctx){
  const out={};
  for(const id of AREA_ORDER)out[id]=buildArea(ctx,id);
  return out;
}
