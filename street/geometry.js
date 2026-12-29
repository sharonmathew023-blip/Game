import * as T from '../vendor/three.module.min.js';

export const { sin, cos, PI, min, max, abs, hypot } = Math;
export const clamp = (x,a=0,b=1) => min(b,max(a,x));
export const v = (x,y,z) => new T.Vector3(x,y,z);
export function random(seed) {
  return (lo=0,hi=1) => {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return lo+(hi-lo)*seed/4294967296;
  };
}
// The id travels with the vertex, so different surfaces can share a draw.
export const WALL=1, ROAD=2, RUST=3, GLASS=4, SKIN=5, CLOTH=6, STEEL=7,
  LAMP=8, NEON=9, LIGHT=10, EYE=11, SIGNAL=12, FIRE=13, PAINT=14, BRICK=15;

const box = new T.BoxGeometry(), rock = new T.DodecahedronGeometry(),chip = new T.OctahedronGeometry(),
  ball = new T.SphereGeometry(1,12,9), small = new T.SphereGeometry(1,7,5);
const profiles = new Map();
const m4 = new T.Matrix4(), m3 = new T.Matrix3(), p=v(), n=v(), q=new T.Quaternion();
const yUp=v(0,1,0), scale=v(), offset=v(), euler=new T.Euler();

// Merge geometry by sector. Coordinates in each sector are local to its group.
export class Batch {
  constructor(rig=false) {
    this.pos=[]; this.normal=[]; this.paint=[]; this.index=[];
    if(rig) { this.bones=[]; this.weights=[]; this.joint=0; }
  }
  add(shape,x,y,z,w,h,d,c,k=0,rx=0,ry=0,rz=0) {
    const {position:P,normal:N}=shape.attributes, start=this.pos.length/3;
    const rotation=rx.isQuaternion ? rx : q.setFromEuler(euler.set(rx,ry,rz));
    m4.compose(offset.set(x,y,z),rotation,scale.set(w,h,d));
    m3.getNormalMatrix(m4);
    const r=((c>>16)&255)/255, g=((c>>8)&255)/255, b=(c&255)/255;
    for(let i=0;i<P.count;i++){
      p.fromBufferAttribute(P,i).applyMatrix4(m4);
      n.fromBufferAttribute(N,i).applyNormalMatrix(m3);
      this.pos.push(p.x,p.y,p.z); this.normal.push(n.x,n.y,n.z);
      this.paint.push(r,g,b,k);
      if(this.bones) {this.bones.push(this.joint,0,0,0); this.weights.push(1,0,0,0);}
    }
    if(shape.index) {
      const ix=shape.index.array;
      for(let j=0;j<ix.length;j++) this.index.push(start+ix[j]);
    } else for(let j=0;j<P.count;j++) this.index.push(start+j);
    return this;
  }
  box(...args){return this.add(box,...args)}
  chip(...args){return this.add(chip,...args)}
  rock(...args){return this.add(rock,...args)}
  oval(...args){return this.add(ball,...args)}
  bead(...args){return this.add(small,...args)}
  // Cylinders have independent end radii. 'a' is their lower end.
  rod(a,b,r,c,k=0,r2=r,sides=8) {
    const ratio=Math.round(100*r2/r)/100, key=sides+':'+ratio;
    if(!profiles.has(key)) profiles.set(key,new T.CylinderGeometry(ratio,1,1,sides));
    const dir=p.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]), len=dir.length();
    if(len<1e-6)return this;
    q.setFromUnitVectors(yUp,dir.normalize());
    return this.add(profiles.get(key),(a[0]+b[0])*.5,(a[1]+b[1])*.5,
      (a[2]+b[2])*.5,r,len,r,c,k,q);
  }
  geometry() {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(this.normal,3));
    g.setAttribute('paint',new T.Float32BufferAttribute(this.paint,4));
    if(this.bones) {
      g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.bones,4));
      g.setAttribute('skinWeight',new T.Float32BufferAttribute(this.weights,4));
    }
    g.setIndex(this.index); g.computeBoundingSphere();
    return g;
  }
  mesh(parent,material,shadow=true) {
    const mesh=new T.Mesh(this.geometry(),material);
    parent.add(mesh);
    mesh.castShadow=shadow; mesh.receiveShadow=true;
    return mesh;
  }
}

// Capability-reported anisotropy. Unsupported browsers keep the default 1.
let maxAniso=1;
export function setMaxAnisotropy(value){
  const n=Math.floor(Number(value)||1);
  maxAniso=Math.max(1,Math.min(8,n));
}
export function anisotropy(){return maxAniso}
export function drawn(w,h,draw) {
  const canvas=document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const t = new T.CanvasTexture(canvas);
  try{t.anisotropy=maxAniso}catch{}
  return t;
}

// A stitched value-noise field for mist, clouds and irregular water boundaries.
export function field() {
  const rng=random(1776), size=256, data=new Uint8Array(size*size*4);
  for(let i=0;i<data.length;i++)data[i]=rng(0,256);
  const t=new T.DataTexture(data,size,size);
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.magFilter=t.minFilter=T.LinearFilter; t.needsUpdate=true;
  return t;
}

// Pack tangent normal XY, weathering and roughness into one repeating atlas per surface.
export function weathering(road) {
  const size=512, rng=random(road?312:122), n=size*size;
  const height=new Float32Array(n), stain=new Float32Array(n);
  const idx=(x,y)=>(x&511)+((y&511)<<9);
  for(let grid=128;grid>=1;grid>>=1){
    const table=Float32Array.from({length:n/(grid*grid)},()=>rng(-1,1));
    const sample=(x,y)=>table[((x/grid)&(512/grid-1))+((y/grid)&(512/grid-1))*(512/grid)];
    for(let i=0;i<n;i++){
      const x=i&511,y=i>>9, a=x-x%grid,b=y-y%grid, dx=(x-a)/grid,dy=(y-b)/grid;
      const noise=(sample(a,b)*(1-dx)+sample(a+grid,b)*dx)*(1-dy)
        +(sample(a,b+grid)*(1-dx)+sample(a+grid,b+grid)*dx)*dy;
      height[i]+=noise*(grid===1?.19:.24);
      stain[i]+=noise*(grid===1?.15:.092);
    }
  }
  function chip(x,y,r,depth) {
    for(let j=Math.floor(y-r);j<=y+r;j++)for(let i=Math.floor(x-r);i<=x+r;i++){
      const s=hypot(x-i,y-j)/r;
      if(s>1)continue;
      const at=idx(i,j);
      height[at]+=depth*(s>.73?.24:-(1-s));
      stain[at]-=depth*(1-s)*.72;
    }
  }
  function crack(x,y,a,width,length){
    for(let i=0;i<length;i++){
      if(rng()<.085&&width>1.65)crack(x,y,a+rng(-1.5,1.5),width*.61,Math.floor(rng(4,23)));
      a+=rng(-.32,.32);
      x+=cos(a)*1.3; y+=sin(a)*1.3;
      chip(x+rng(-.46,.46),y+rng(-.46,.46),width*rng(.65,1.32),.62);
    }
  }
  for(let i=0;i<13;i++)crack(rng(0,512),rng(0,512),rng(0,6.28),rng(1.05,2.6),rng(24,120));
  if(!road)for(let i=0;i<16;i++){
    const x=rng(0,512),y=rng(0,512),s=rng(2.3,6.4);
    for(let j=0;j<14;j++)chip(x+rng(-s,s),y+rng(-s,s),rng(1,s),.34);
    chip(x,y,s,1.5);
  }
  const rgba=new Uint8ClampedArray(4*n);
  for(let i=0;i<n;i++){
    const x=i&511,y=i>>9,s=road?70:105;
    rgba[4*i]=128+s*(height[idx(x-1,y)]-height[idx(x+1,y)]);
    rgba[4*i+1]=128+s*(height[idx(x,y-1)]-height[idx(x,y+1)]);
    rgba[4*i+2]=255*(.67+stain[i]);
    rgba[4*i+3]=255*(.53+stain[i]*.9+height[i]*.17);
  }
  const tex=new T.DataTexture(new Uint8Array(rgba.buffer),512,512);
  tex.wrapS=tex.wrapT=T.RepeatWrapping; tex.generateMipmaps=true;
  tex.minFilter=T.LinearMipMapLinearFilter; tex.magFilter=T.LinearFilter;
  try{tex.anisotropy=maxAniso}catch{} tex.needsUpdate=true;
  return tex;
}
