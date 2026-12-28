import * as T from '../vendor/three.module.min.js';
import {Batch, drawn, random, PI, WALL, ROAD, RUST, GLASS, STEEL, LIGHT, NEON, PAINT} from './geometry.js?v=dz3';
import {group, iron, dark, black, plaster} from './blocks.js?v=dz3';

// Shared layout facts for tests and the builder.
export const SUBWAY_LAYOUT={
  openings:[-17.6,-6.5,4.5],
  supplies:[[-1.9,2.7],[2,-12.5],[-1.25,9.5],[-1.5,-17]],
  barrels:[[4.25,-6.35],[-2.5,-11.1],[2.15,-16.6]],
  train:{x:-4.22,z:-10,w:.95,d:4.22},
  pillars:[[4.68,-21],[4.68,-13],[4.68,-2],[4.68,9],[4.68,14],[-4.68,-21],[-4.68,0],[-4.68,9],[-4.68,14]]
};

// A second playable area. It keeps the same player bounds, spawn entries and
// interface as the street, so every wave rule, gun and shop works unchanged.
export function subway(ctx){
  const {scene,world,uniforms}=ctx,r=random(914);
  const root=group(scene);root.visible=false;
  const obstacles=[],glass=[],hard=[];
  const Z0=-45,Z1=17,TOP=5.6,EDGE=5.64;

  // Platform floor, track bed, sleepers and rails.
  const base=new Batch();
  base.box(0,-.085,-14,11.9,.17,63,0x454b48,ROAD);
  base.box(-3.62,.005,-14,2.86,.03,63,0x242a2b,ROAD);
  for(let z=Z0;z<Z1;z+=.74)base.box(-3.62,.022,z,2.62,.045,.19,0x2c2621,RUST);
  for(const x of [-4.27,-2.93]){
    base.box(x,.052,-14,.085,.075,63,0x5b6260,STEEL);
    base.box(x,.108,-14,.115,.028,63,0x8b9590,STEEL);
  }
  // Yellow tactile strip and worn platform edge.
  for(let z=Z0;z<Z1;z+=1.4){
    base.box(-1.16,.012,z,.26,.018,1.22,0xc39a37,PAINT);
    base.box(-1.38,.008,z,.07,.012,1.34,0x8a8c82,PAINT);
  }

  // Tiled side walls with dark service openings. The openings line up with
  // the alley spawn points used by the shared spawn table.
  const walls=new Batch();
  const segments=[];
  for(const side of [-1,1]){
    let start=Z0;
    for(const z of SUBWAY_LAYOUT.openings){
      segments.push([side,start,z-.95]);start=z+.95;
    }
    segments.push([side,start,Z1]);
  }
  for(const [side,z0,z1] of segments){
    const len=z1-z0,mid=(z0+z1)/2,x=side*EDGE;
    walls.box(x,2.8,mid,.42,TOP,len,0x59615c,WALL);
    walls.box(side*(EDGE-.23),1.28,mid,.06,.2,len-.06,0x8a7b62,WALL);
    walls.box(side*(EDGE-.235),.35,mid,.05,.12,len-.08,0x2c3332,RUST);
    walls.box(side*(EDGE-.25),TOP-.3,mid,.07,.09,len-.06,0x343b3a,STEEL);
    for(let z=z0+.7;z<z1;z+=1.35){
      walls.box(side*(EDGE-.225),2.55,z,.035,.07,1.1,0x68716b,WALL);
      walls.box(side*(EDGE-.225),.86,z,.035,.5,.04,0x39423f,RUST);
      if(r()<.23)walls.box(side*(EDGE-.235),r(.9,3.9),z,.025,r(.06,.22),r(.4,1.1),0x343b37,RUST,0,0,r(-.04,.04));
    }
    for(let i=0;i<Math.max(1,Math.round(len/4));i++){
      walls.box(side*(EDGE-.27),2.9,z0+r()*len,.1,5.1,.16,0x4d5551,STEEL);
    }
  }
  // Side recesses for the spawn openings.
  for(const side of [-1,1])for(const z of SUBWAY_LAYOUT.openings){
    const cx=side*7.55,w=3.84;
    base.box(cx,-.085,z,w,.17,1.9,0x303635,ROAD);
    base.box(cx,TOP-.04,z,w,.28,1.9,0x202627,WALL);
    base.box(cx,2.5,z+ .92,.05,5.0,1.9,0x303735,WALL);
    base.box(cx,2.5,z-.92,.05,5.0,1.9,0x303735,WALL);
    base.box(side*9.49,2.5,z,.08,5.0,1.9,0x171d1e,GLASS);
    walls.box(side*6.25,4.15,z,.5,.11,.35,0xff5d2a,NEON);
    walls.box(side*6.25,4.15,z+.5,.5,.11,.6,dark);
  }
  base.mesh(root,world,false);
  walls.box(0,4.35,Z0+.06,10.9,3.0,.14,0x1b2223,WALL);
  walls.mesh(root,world,false);

  // Ceiling slab, beams and light tubes.
  const top=new Batch();
  top.box(0,TOP+.17,-14,11.9,.34,63,0x212829,WALL);
  for(let z=Z0+2;z<Z1;z+=4.2)top.box(0,TOP-.12,z,11.4,.3,.34,0x343c3b,RUST);
  for(const x of [-4.38,-1.5,1.5,4.38])top.box(x,TOP-.03,-14,.26,.38,62.6,0x3d4644,STEEL);
  for(let z=-41;z<15;z+=7){
    top.box(0,TOP-.24,z,2.2,.15,.5,dark,STEEL);
    top.box(0,TOP-.325,z,1.94,.07,.34,0xd8fff2,LIGHT);
    top.box(-.72,TOP-.365,z,.03,.05,.39,iron);
    top.box(.72,TOP-.365,z,.03,.05,.39,iron);
  }
  for(const p of uniforms.lamps.value){
    top.box(p.x,TOP-.2,p.z,2.15,.15,.54,dark,STEEL);
    top.box(p.x,TOP-.29,p.z,1.9,.07,.38,0xe6fff7,LIGHT);
  }
  top.mesh(root,world,false);

  // Square tile columns near both walls.
  const cols=new Batch();
  for(const [x,z] of SUBWAY_LAYOUT.pillars){
    cols.box(x,2.7,z,.42,5.4,.42,0x606964,WALL);
    cols.box(x,.38,z,.56,.76,.56,0x3f4744,RUST);
    cols.box(x,TOP-.26,z,.62,.28,.62,0x323a38,STEEL);
    for(let y=.9;y<5;y+=.82)cols.box(x,y,z,.43,.055,.43,0x3e4643,RUST);
    obstacles.push({x,z,w:.23,d:.23,yaw:0});
  }
  hard.push(cols.mesh(root,world,true));

  // Parked subway car on the left track.
  const train=new Batch(),tx=SUBWAY_LAYOUT.train.x,tz=SUBWAY_LAYOUT.train.z;
  train.box(tx,1.52,tz,1.86,2.62,8.4,0x66716b,STEEL);
  train.box(tx,2.88,tz,1.9,.26,8.48,0x4a5450,STEEL);
  train.box(tx,.3,tz,1.68,.42,8.16,0x202526,RUST);
  train.box(tx+.94,.82,tz,.035,.17,8.3,0xc3993e,PAINT);
  for(const side of [-1,1]){
    const wx=tx+side*.945;
    for(let j=0;j<4;j++){
      const z=tz-3.15+j*2.08;
      train.box(wx,1.96,z,.035,.82,1.14,0x223b43,GLASS);
      train.box(wx,2.54,z,.045,.07,1.3,0x343c3a,STEEL);
      train.box(wx,1.39,z,.04,.05,1.24,dark);
      if(j===1||j===2)train.box(wx+side*.012,1.98,z,.02,.68,.94,0x7d6d48,LIGHT);
    }
    for(const z of [tz-1.05,tz+1.05]){
      train.box(tx+side*.952,1.35,z,.04,2.05,.94,0x4d5853,STEEL);
      train.box(tx+side*.976,1.72,z,.025,.68,.48,0x27393b,GLASS);
      train.box(tx+side*.986,.55,z,.03,.1,.84,0x222827,STEEL);
    }
  }
  train.box(tx,1.7,tz+4.25,.52,.2,.06,0xff3c1c,LIGHT);
  train.box(tx,1.7,tz-4.25,.52,.2,.06,0xff3c1c,LIGHT);
  train.box(tx,3.22,tz-3.0,.8,.2,.06,0xff3c1c,LIGHT);
  obstacles.push({...SUBWAY_LAYOUT.train,yaw:0});
  hard.push(train.mesh(root,world,true));

  // Area signs.
  const signMap=drawn(640,160,(c,w,h)=>{
    c.fillStyle='#10201f';c.fillRect(0,0,w,h);
    c.strokeStyle='#e7bf72';c.lineWidth=7;c.strokeRect(10,10,w-20,h-20);
    c.fillStyle='#f4d79a';c.textAlign='center';c.textBaseline='middle';
    c.font='900 58px sans-serif';c.fillText('SUBWAY  ·  SECTOR 07',w/2,h/2+4);
  });
  const signMat=new T.MeshBasicMaterial({map:signMap,transparent:true});
  const sign=new T.Mesh(new T.PlaneGeometry(3.9,1.0),signMat);
  sign.position.set(2.4,3.55,Z0+.15);root.add(sign);
  const sideSign=new T.Mesh(new T.PlaneGeometry(3.7,.95),signMat);
  sideSign.position.set(EDGE-.27,3.2,-13.2);sideSign.rotation.y=-PI/2;root.add(sideSign);

  // Ammo crates, same positions and look as the street.
  const crateB=new Batch();
  crateB.box(0,.13,0,.56,.26,.36,0x47533d,STEEL);
  crateB.box(0,.265,0,.58,.06,.38,0x212922,STEEL);
  for(let j=-1;j<=1;j++)crateB.box(j*.071,.15,.187,.036,.119,.012,0xffb143,NEON);
  crateB.box(0,.30,0,.37,.013,.045,0xffb143,NEON);
  const crate= crateB.mesh(root,world,false);
  const supplies=SUBWAY_LAYOUT.supplies.map(([x,z],i)=>{
    const mesh=i===0?crate:crate.clone();
    if(i>0){root.add(mesh);mesh.castShadow=mesh.receiveShadow=true}
    mesh.position.set(x,0,z);mesh.userData.wait=0;
    return mesh;
  });

  // Explosive barrels.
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
  const spots=[[bx,bz],...SUBWAY_LAYOUT.barrels.slice(1)];
  const barrels=spots.map(([x,z],i)=>{
    const mesh=barrelMeshes[i];
    mesh.position.set(x,0,z);mesh.rotation.y=r(0,2);
    const obstacle={x,z,w:.32,d:.32,yaw:0};
    obstacles.push(obstacle);hard.push(mesh);
    const barrel={mesh,obstacle,hp:5,maxHp:5,alive:true,x,z};
    mesh.userData.barrel=barrel;
    return barrel;
  });

  for(const mesh of hard)mesh.geometry.computeBoundingBox();
  scene.updateMatrixWorld();
  return {root,hard,glass,obstacles,shade:()=>null,supplies,barrels};
}
