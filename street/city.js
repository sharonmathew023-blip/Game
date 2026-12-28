import {Batch, v, random, sin, cos, PI, WALL, ROAD, RUST, GLASS, STEEL, LIGHT, NEON, SIGNAL, PAINT, abs} from './geometry.js?v=dz3';
import {group, plane, block, signage, utilities, iron, dark, black, plaster, pick} from './blocks.js?v=dz3';
import {drawn} from './geometry.js?v=dz3';

function wreck(parent,ctx,r,obstacles,glass,x,z,yaw,paint,kind){
  const car=group(parent,x,0,z,yaw), b=new Batch();
  const point=(x,y,z)=>car.localToWorld(v(x,y,z));
  // Oriented rectangles shared by navigation, collision and the player.
  obstacles.push({x,z,yaw,w:1.02,d:2.31});
  b.box(0,.39,0,1.85,.32,4.39,0x302f2e,RUST);
  b.box(0,.714,-.04,1.995,.491,4.46,paint,STEEL);
  b.box(0,.92,1.53,1.936,.159,1.44,paint,STEEL,.053);
  b.box(.07,.995,-1.79,1.88,.125,.93,paint,RUST,-.06,-.022,-.034);
  b.box(0,1.052,-.55,1.63,.24,.23,0x202426);
  for(const s of [-1,1])b.box(.47*s,1.235,-.48,.36,.16,.185,0x201e1c);
  b.box(-.03,1.565,-.28,1.82,.127,2.12,paint,STEEL,.003,.017,-.023);
  // Combine all six panes into one draw. A shattered pane becomes a
  // range of zero-area triangles for both rendering and raycasting.
  const panes=new Batch(),starts=[];
  function pane(...args){
    starts.push(panes.index.length);
    panes.box(...args);
  }
  pane(0,1.209,-1.48,1.734,.067,.765,0x192328,GLASS,-1.029);
  for(const s of [-1,1]){
    pane(.891*s,1.25,.32,.03,.51,.88,0x1e2729,GLASS);
    pane(.891*s,1.25,-.73,.03,.51,1.01,0x1e2729,GLASS);
    // A-pillar, broken window frames, side mouldings, handles, wheels.
    b.box(.912*s,1.24,.96,.095,.107,.902,paint,STEEL,.82);
    b.box(.921*s,1.237,-1.45,.139,.116,.87,paint,RUST,-.968);
    b.box(.926*s,1.254,-.14,.104,.577,.125,black);
    b.box(.93*s,.972,-.22,.114,.059,2.46,0x787878,STEEL);
    b.box(.957*s,1.102,.918,.385,.123,.202,paint,RUST);
    b.box(s,.57,0,.035,.064,4.19,dark);
    b.box(s,.714,-.19,.037,.472,.015,dark);
    b.box(s,.714,1.04,.024,.472,.016,dark);
    b.box(s,.859,-.02,.041,.041,.23,iron,STEEL);
    b.box(s,.859,-.996,.041,.041,.23,iron,STEEL);
    if(kind==='police')b.box(s,.731,0,.047,.166,4.05,0x243648);
    for(const wheel of [-1.44,1.414]){
      const rim=(a,d,radius,color,type)=>b.rod([a*s,.369,wheel],[d*s,.369,wheel],radius,color,type,radius,18);
      rim(.811,1.035,.425,black,0);rim(1.033,1.051,.299,iron,STEEL);
      rim(1.05,1.06,.244,black,0);rim(1.061,1.068,.113,iron,RUST);
      for(let j=0;j<6;j++){
        const a=j*PI/3;
        b.box(1.061*s,.369+.164*cos(a),wheel+.164*sin(a),.026,.198,.051,0x777169,RUST,a);
      }
    }
    b.box(0,.419,2.211*s,2.022,.177,.209,iron,STEEL,0,-.025*s,.027*s);
    b.box(0,.598,2.273*s,.43,.161,.059,0xb8b698,RUST);
    b.box(s*.74,.731,2.187,.504,.254,.123,0x232420);
    b.box(s*.74,.742,-2.268,.473,.235,.091,0x3b1410);
    b.box(s*.74,.759,-2.323,.415,.134,.021,kind==='police'?0xff2709:0x6b170e,kind==='police'?LIGHT:0);
    for(const j of [-1,1]){
      const h=s*.732+j*.119;
      b.rod([h,.738,2.21],[h,.738,2.26],.11,0x595853,STEEL,.112,16);
      b.rod([h,.738,2.257],[h,.738,2.269],.089,kind==='lit'?0xffdf9b:0x6b685f,kind==='lit'?LIGHT:GLASS,.089,16);
    }
    if(kind==='lit'){
      ctx.uniforms.head.value[s===1?1:0].copy(point(s*.738,.739,2.29));
      ctx.uniforms.beamDir.value.set(sin(yaw),-.106,cos(yaw)).normalize();
    }
    if(kind==='police'){
      ctx.uniforms.tails.value[s===1?1:0].copy(point(s*.74,.76,-2.328));
      b.box(0,1.684,-.26,1.525,.094,.291,black);
      b.box(s*.467,1.779,-.26,.537,.121,.262,s>0?0xff2107:0xff6c1a,SIGNAL);
    }
  }
  b.box(0,.771,2.201,.93,.271,.076,black);
  for(let j=-5;j<=5;j++)b.box(j*.08,.78,2.24,.026,.211,.024,0x6b6861,STEEL);
  pane(0,1.239,.946,1.735,.061,.83,0x1d2c30,GLASS,.842);
  for(let i=0;i<8;i++){
    const a=i*PI/4, l=r(.073,.31);
    panes.rod([-.325,1.287,.959],[-.325+l*cos(a),1.287+l*sin(a),.959-l*sin(a)*.89],.004,0x99b2ac);
  }
  const windows=panes.mesh(car,ctx.world,false),idx=windows.geometry.index;
  const original=idx.array.slice();
  starts.push(idx.count);
  windows.userData={
    glass:true,
    breakPane(face){
      const end=starts.findIndex(i=>i>face*3);
      idx.array.fill(0,starts[end-1],starts[end]);idx.needsUpdate=true;
    },
    restore(){idx.array.set(original);idx.needsUpdate=true}
  };
  glass.push(windows);
  for(let j=0;j<27;j++){
    const u=r(-.85,.85);
    b.rock(u,1.021,r(1.21,1.77),r(.025,.109),.019,r(.038,.14),pick(r,[iron,0x775039,0x342e25]),RUST,.08,r(-3,3));
  }
  return b.mesh(car,ctx.world,true);
}

export function city(ctx) {
  const {scene,world,uniforms}=ctx,r=random(720);
  const root=group(scene);
  const base=group(root),ruins=group(root);
  const obstacles=[],glass=[],hard=[], far=new Batch();
  const road=new Batch();
  road.box(0,-.085,-16,23,.17,93,0x424543,ROAD);
  for(const s of [-1,1]){
    road.box(s*6.839,.04,-17,2.733,.16,79,0x6b6963,WALL);
    for(let i=-53;i<21;i+=1.33){
      road.box(s*5.479,.079,i,.24,.19,1.299,0x868377,WALL,0,0,r(-.025,.025));
      road.box(s*6.774,.125,i,2.33,.043,1.317,0x756f64,WALL);
    }
  }
  hard.push(road.mesh(base,world,false));
  const markings=new Batch();
  for(let z=-52;z<21;z+=2.4){
    for(const s of [-1,1]){
      markings.box(-.43+s*.134,.003,z,.106,.004,2.34,0xc59a42,PAINT);
      if(r()<.8)markings.box(s*4.55,.003,z,.12,.004,1.84,0xb2ada2,PAINT);
    }
  }
  for(const z of [-17,-4.1,7.5]){
    for(let i=-5;i<=5;i++)if(r()>.12)
      markings.box(i*.941,.007,z,r(.384,.599),.003,r(1.18,1.997),0x9d9c8a,PAINT,0,.008);
  }
  for(const z of [-20,-6.9,3.4]){
    const x=z===3.4?-1.95:1.96;
    markings.rod([x,.001,z],[x,.018,z],.476,0x24282a,STEEL,.476,28);
    for(let i=-5;i<=5;i++)markings.box(x+i*.076,.021,z,.026,.009,Math.sqrt(.81-.022*i*i),iron,RUST);
  }
  markings.mesh(ruins,world,false);
  // Silhouette layers. Preserve a gap down the centre to the sunset.
  for(let i=0;i<54;i++){
    const x=r(-70,70),z=r(-97,-58);
    const h=r(9,43)*(.37+.63*Math.min(abs(x)/29,1));
    far.box(x,h/2,z,r(4.5,11),h,8,0x262327,WALL);
    far.box(x+1,h,z,2.6,r(.6,2.7),2.2,dark);
    far.rod([x,h,z],[x,h+r(2,9),z],.055,black);
    for(let j=0;j<12;j++){
      far.box(x+r(-2.1,2.1),r(3,h-.85),z+4.03,.37,.81,.12,0xee9064,r()>.84?NEON:0);
    }
  }
  far.box(0,6,22,54,12,5,0x46423c,WALL);
  far.box(0,1,-48,22,2,2,0x51443f,WALL);
  for(const side of [-1,1]){
    far.box(side*13,3,-9,.45,6,48,0x312824,WALL);
    for(const z of [-17.6,-6.5,4.5]){
      far.box(side*10,3.4,z,6,.24,2.8,0x292626,WALL);
      far.box(side*10,3.21,z,.14,.06,1.3,0xff6632,NEON);
    }
  }
  far.mesh(base,world,false);
  for(const s of [-1,1]){
    let i=0;
    for(const [z,w,n] of [[10.5,9.6,4],[-1,8.6,5],[-12.05,8.7,s<0?4:3],[-23.4,9.25,s<0?2:6],[-34.41,11.4,4],[-46.42,12.29,5]]){
      const g=block(ruins,world,r,s,z,w,n,++i+(s>0?1:0));
      hard.push(...g.children);
    }
  }
  signage(ruins,world);
  utilities(base,world,uniforms.lamps.value);
  const cars=[[-3.85,-7.65,.56,0x506764,'lit'],[4.11,-10.56,PI-.666,0xafa992,'police'],
    [-3.72,-15.57,3.06,0x834635], [3.44,-21.21,-.77,0x727277],
    [-4.09,-27,.26,0x948475], [4,6.9,1.84,0x394441],[-4,9,-.1,0x674735]];
  for(const args of cars)hard.push(wreck(ruins,ctx,r,obstacles,glass,...args));
  hard.push(...glass);
  const stuff=new Batch(),junk=new Batch();
  for(const s of [-1,1]){
    const rubble=new Batch();
    for(let i=0;i<29;i++){
      const z=r(-33,13),x=s*r(5.76,7.47),h=r(.29,1.247);
      if([-17.6,-6.5,4.5].some(a=>abs(z-a)<1.65))continue;
      for(let j=0;j<18;j++){
        const f=r(.11,.94);
        rubble.rock(x+r(-1,1)*f*1.87,h*(1.-f)*.74,z+r(-1,1)*f*2.27,r(.11,.51),r(.07,.39),r(.15,.54),
          pick(r,[0x595754,0x584334,plaster,0x484745,0x846d5c]),WALL,r(-1,1),r(-1,1),r(-1,1));
      }
      junk.rod([x,0,z],[x+r(-.76,.67),h+r(.1,.57),z+r(-.86,.86)],.028,iron,RUST);
    }
    hard.push(rubble.mesh(ruins,world,false));
    for(let i=0;i<450;i++){
      const x=s*(1-Math.pow(r(),2))*5.8,z=r(-22,9), a=r(.016,.116);
      if(i%7===0)junk.box(x,.016,z,a*2,.008,a*2.8,0xb6ad98,WALL,0,r(-3,3));
      else junk.chip(x,a*.16,z,a,a*r(.17,.85),a*r(.34,1.13),pick(r,[0x645445,iron,plaster,0x5c564e]),WALL,r(),r(),r());
    }
    for(let i=0;i<12;i++){
      const x=s*r(4.77,5.44),z=r(-29,12);
      for(let j=0;j<18;j++){
        const a=r(-.185,.185);
        junk.rod([x+a,0,z+r(-.29,.29)],[x+a*2,r(.11,.52),z+r(-.29,.29)],.017,0x736f42,0,.001,4);
      }
    }
  }
  for(const [x,z] of [[2.84,-5.66],[3.36,-4.73],[4.39,-3.24],[-2.76,-3.91],[1.85,-15.68]]){
    stuff.box(x,.038,z,.386,.076,.39,black,RUST,0,r(0,2));
    stuff.rod([x,.076,z],[x,.584,z],.154,0xde5619,0,.042,12);
    stuff.rod([x,.299,z],[x,.38,z],.111,0xe9d2b5,0,.092,12);
    stuff.rod([x,.45,z],[x,.513,z],.077,0xd8c5ad,0,.061,12);
  }
  hard.push(stuff.mesh(ruins,world));
  const bx=uniforms.barrel.value.x,bz=uniforms.barrel.value.z;
  const barrelB=new Batch();
  barrelB.rod([0,0,0],[0,.823,0],.339,0x884224,RUST,.339,16);
  for(let i=0;i<4;i++)barrelB.rod([0,.045+i*.25,0],[0,.1+i*.25,0],.354,dark,RUST,.354,16);
  barrelB.rod([0,.82,0],[0,.84,0],.326,0xff8622,LIGHT,.326,16);
  const barrelMesh=barrelB.mesh(root,world,true);
  const barrelMeshes=[barrelMesh,barrelMesh.clone(),barrelMesh.clone()];
  for(let i=1;i<barrelMeshes.length;i++){
    const mesh=barrelMeshes[i];root.add(mesh);mesh.castShadow=mesh.receiveShadow=true;
  }
  const barrels=[[bx,bz],[-2.5,-11.1],[2.15,-16.6]].map(([x,z],i)=>{
    const mesh=barrelMeshes[i];
    mesh.position.set(x,0,z);mesh.rotation.y=r(0,2);
    const obstacle={x,z,w:.32,d:.32,yaw:0};
    obstacles.push(obstacle);hard.push(mesh);
    const barrel={mesh,obstacle,hp:5,maxHp:5,alive:true,x,z};
    mesh.userData.barrel=barrel;
    return barrel;
  });
  const litter=junk.mesh(ruins,world,false);
  ctx.detail.push(litter);

  const contact=group(root);
  const ao=drawn(128,128,c=>{
    const fill=c.createRadialGradient(64,64,0,64,64,64);
    fill.addColorStop(0,'#010200');fill.addColorStop(.48,'rgba(1,3,3,.84)');fill.addColorStop(1,'rgba(1,3,3,0)');
    c.fillStyle=fill;c.fillRect(0,0,128,128);
  });
  function shade(x,z,w,d,yaw=0,y=.031){
    const p=plane(contact,ao,x,y,z,w,d,yaw);
    p.rotateX(-PI*.5);
    return p;
  }
  for(const [x,z,yaw] of cars)shade(x,z,3.64,6.88,yaw);
  for(const s of [-1,1])for(let i=0;i<9;i++)shade(s*7.3,-33+i*5.85,3.62,13,0,.17);
  shade(bx,bz,1.32,1.43);
  const box=new Batch();
  box.box(0,.13,0,.56,.26,.36,0x47533d,STEEL);
  box.box(0,.265,0,.58,.06,.38,0x212922,STEEL);
  for(let j=-1;j<=1;j++)box.box(j*.071,.15,.187,.036,.119,.012,0xffb143,NEON);
  box.box(0,.30,0,.37,.013,.045,0xffb143,NEON);
  const supplies=[[-1.9,2.7],[2,-12.5],[-1.25,9.5],[-1.5,-17]].map(([x,z])=>{
    const crate=box.mesh(root,world,false);crate.position.set(x,0,z);
    crate.userData.wait=0;
    return crate;
  });
  for(const mesh of hard)mesh.geometry.computeBoundingBox();
  scene.updateMatrixWorld();
  return {root,hard,glass,obstacles,shade,supplies,barrels};
}
