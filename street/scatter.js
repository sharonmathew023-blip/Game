// Seeded ground scatter: grass tufts, stones, leaves, puddles and bottles/cans.
// Pure placement logic is exported for tests. Geometry is instanced per type,
// and Low/Medium/High draw 30/60/100% of the same deterministic points.
import * as T from '../vendor/three.module.min.js';
import {Batch,random,PI,CLOTH,GLASS,STEEL,PAINT,ROAD} from './geometry.js?v=dz6';

export const SCATTER_SEED=7319;
export const SCATTER_BOUNDS={xMin:-29,xMax:29,zMin:-166,zMax:8};
export const SCATTER_DENSITY=[.3,.6,1];
export const BLOCKED_SPOTS=[
  {x:-12.4,z:-39.6,r:2.6,id:'objective'},{x:-8.3,z:-6.2,r:2.2,id:'chayakkada'},
  {x:9.2,z:-73,r:2.2,id:'pharmacy'},{x:-9.2,z:-94,r:2.2,id:'workshop'},
  {x:15.8,z:-164.2,r:2.2,id:'bus-tea'},{x:0,z:-164.8,r:3,id:'busstand'},
  {x:-1.9,z:2.7,r:2,id:'supply'},{x:2,z:-23.5,r:2,id:'supply'},{x:-1.4,z:-46,r:2,id:'supply'},
  {x:2.4,z:-66,r:2,id:'supply'},{x:3.6,z:-96.5,r:2,id:'supply'},{x:2,z:-125,r:2,id:'supply'},{x:-2,z:-155,r:2,id:'supply'}
];
// Road rectangles kept clear: main road, lanes, bus yard, side lanes, thodu bridges.
const PATH_RECTS=[
  {x:0,z:-80,w:7.6,d:180},{x:0,z:-83,w:61,d:6.4},{x:0,z:-132,w:50,d:5.8},{x:0,z:-147,w:48,d:27},
  {x:-21,z:-79,w:2.8,d:146},{x:21,z:-79,w:2.8,d:146},
  ...[-12,-25,-48,-61,-110,-145].map(z=>({x:0,z,w:44,d:2.7})),
  {x:-21,z:-32,w:3.4,d:4.4},{x:0,z:-32,w:7.6,d:4.4},{x:21,z:-32,w:3.4,d:4.4},
  {x:-21,z:-32,w:3.4,d:12},{x:0,z:-32,w:7.6,d:12},{x:21,z:-32,w:3.4,d:12}
];
const MARGIN=.55;
export function scatterDensity(quality){
  const q=Math.max(0,Math.min(2,Number(quality)|0));
  return SCATTER_DENSITY[q];
}
export function pointInScatterZone(x,z){
  const b=SCATTER_BOUNDS;
  if(!Number.isFinite(x)||!Number.isFinite(z)||x<b.xMin||x>b.xMax||z<b.zMin||z>b.zMax)return false;
  // Never on the main walking path centre, lanes, bus yard or bridge decks.
  for(const p of PATH_RECTS){
    if(Math.abs(x-p.x)<=p.w/2+MARGIN&&Math.abs(z-p.z)<=p.d/2+MARGIN)return false;
  }
  // Never at doors, objective spots, bridge heads or supply pickups.
  for(const s of BLOCKED_SPOTS)if(Math.hypot(x-s.x,z-s.z)<s.r)return false;
  return true;
}
export function isScatterClear(x,z){return pointInScatterZone(x,z)}
// Deterministic full (High) list. Low/Medium take the first N points.
export function scatterPoints(quality=2,seed=SCATTER_SEED){
  const r=random(seed),all=[];
  const types=['grass','grass','grass','stone','stone','leaf','leaf','puddle','bottle'];
  let guard=0;
  while(all.length<300&&guard++<4000){
    const x=r(SCATTER_BOUNDS.xMin,SCATTER_BOUNDS.xMax),z=r(SCATTER_BOUNDS.zMin,SCATTER_BOUNDS.zMax);
    if(!isScatterClear(x,z))continue;
    let type=types[Math.floor(r(0,types.length))];
    // Bottles and cans cluster near the chayakkada, bus stand and town shops.
    if(type==='bottle'){
      const near=[{x:-8.3,z:-6.2},{x:15.8,z:-164.2},{x:8.5,z:-88},{x:-8.5,z:-100}];
      const d=Math.min(...near.map(p=>Math.hypot(p.x-x,p.z-z)));
      if(d>7&&r()<.8)continue;
    }
    // Puddles prefer the roadside edge and open mud.
    if(type==='puddle'&&Math.abs(x)<5.2&&r()<.7)continue;
    all.push({x:Math.round(x*100)/100,z:Math.round(z*100)/100,type,rot:r(0,PI*2),scale:type==='grass'?r(.7,1.35):r(.7,1.25),seed:Math.floor(r(0,1e6))});
  }
  const n=Math.max(0,Math.min(all.length,Math.round(all.length*scatterDensity(quality))));
  return all.slice(0,n);
}
function geometryFor(type){
  const b=new Batch();
  if(type==='grass'){
    for(let i=0;i<4;i++){const a=i*PI/2+.4;b.rod([Math.cos(a)*.07,0,Math.sin(a)*.07],[Math.cos(a)*.19,.28+i*.03,Math.sin(a)*.19],.022,0x3d6236,CLOTH,.005,4)}
  }else if(type==='stone'){
    b.rock(0,.055,0,.19,.11,.16,0x6f716b,ROAD,0,.4,.2);
    b.rock(.12,.035,.06,.09,.07,.09,0x5b5f59,ROAD,.3,0,.5);
  }else if(type==='leaf'){
    b.box(0,.018,0,.2,.014,.11,0x8a6a2c,CLOTH,0,.5,.07);
    b.box(.06,.02,.05,.13,.012,.08,0x5f6b2b,CLOTH,0,-.4,-.06);
  }else if(type==='puddle'){
    b.box(0,-.004,0,1.15,.02,.78,0x4c5a55,GLASS);
  }else if(type==='bottle'){
    b.rod([0,0,0],[0,.16,0],.04,0x3f6a4e,GLASS,.032,7);
    b.rod([0,.16,0],[0,.23,0],.026,0x4f7a5a,GLASS,.024,7);
  }
  return b.geometry();
}
// Build one InstancedMesh per type for the whole town, attached to a small group.
export function buildScatter(world,parent){
  const group=new T.Group();parent.add(group);
  const full=SCATTER_SEED?scatterPoints(2,SCATTER_SEED):[];
  const meshes=[],dummy=new T.Object3D();
  for(const type of ['grass','stone','leaf','puddle','bottle']){
    const spots=full.filter(p=>p.type===type);if(!spots.length)continue;
    const mesh=new T.InstancedMesh(geometryFor(type),world,spots.length);
    spots.forEach((a,i)=>{
      dummy.position.set(a.x,0,a.z);dummy.rotation.set(0,a.rot,0);
      dummy.scale.setScalar(a.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();
    mesh.castShadow=false;mesh.receiveShadow=true;mesh.frustumCulled=true;
    mesh.userData.full=spots.length;mesh.userData.type=type;
    group.add(mesh);meshes.push(mesh);
  }
  return {group,meshes};
}
export function setScatterQuality(scatter,quality){
  const d=scatterDensity(quality);
  for(const m of scatter.meshes)m.count=Math.max(0,Math.min(m.userData.full,Math.round(m.userData.full*d)));
}
export function applyQualityCounts(spots,quality){
  const n=Math.max(0,Math.min(spots.length,Math.round(spots.length*scatterDensity(quality))));
  return spots.slice(0,n);
}
