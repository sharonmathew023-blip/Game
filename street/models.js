import * as T from '../vendor/three.module.min.js';
import {v,sin,cos,PI,clamp,CLOTH,SKIN,EYE} from './geometry.js?v=dz5';

// The two bundled GLBs use one primitive, tightly packed accessors, a single
// skin and evenly spaced LINEAR channels. Read these directly to share buffers.
async function load(name){
  const url=new URL('../assets/'+name+'.glb.gz',import.meta.url);
  const response=await fetch(url);
  if(!response.ok)throw Error(name+' model HTTP '+response.status);
  let bytes=await response.arrayBuffer();
  if(new Uint8Array(bytes)[0]===31){
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    bytes=await new Response(stream).arrayBuffer();
  }
  const header=new DataView(bytes);
  if(header.getUint32(0,true)!==0x46546c67)throw Error('Invalid model '+name);
  const length=header.getUint32(12,true);
  const data=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,length)));
  function read(index){
    const a=data.accessors[index],view=data.bufferViews[a.bufferView];
    const ArrayType={5121:Uint8Array,5123:Uint16Array,5126:Float32Array}[a.componentType];
    const size={SCALAR:1,VEC3:3,VEC4:4}[a.type];
    return new ArrayType(bytes,28+length+view.byteOffset,a.count*size);
  }
  const primitive=data.meshes[0].primitives[0],attr=primitive.attributes;
  const geometry=new T.BufferGeometry();
  geometry.setIndex(new T.BufferAttribute(read(primitive.indices),1));
  for(const [id,key,size] of [['position','POSITION',3],['normal','NORMAL',3],['skinIndex','JOINTS_0',4],['skinWeight','WEIGHTS_0',4]]){
    geometry.setAttribute(id,new T.BufferAttribute(read(attr[key]),size,key==='WEIGHTS_0'));
  }
  const color=read(attr.COLOR_0),paint=new Float32Array(color.length);
  for(let i=0;i<color.length;i+=4){
    paint[i]=color[i]/255;paint[i+1]=color[i+1]/255;paint[i+2]=color[i+2]/255;
    paint[i+3]=color[i]===255?EYE:color[i]>90?SKIN:CLOTH;
  }
  geometry.setAttribute('paint',new T.BufferAttribute(paint,4));
  const clips={};
  for(const animation of data.animations){
    clips[animation.name]=animation.channels.map(({target,sampler})=>({
      joint:target.node,translation:target.path==='translation',
      values:read(animation.samplers[sampler].output)
    }));
  }
  return {geometry,clips,nodes:data.skins[0].joints.map(i=>data.nodes[i])};
}

export async function loadModels(){
  const [normal,tank]=await Promise.all(['infected','tank'].map(name=>load(name).catch(error=>{
    console.warn('Using procedural fallback',error);
    return null;
  })));
  return {walker:normal,runner:normal,tank};
}

// Kerala outfits share the same rig and paint. 0 is mundu and shirt, 1 is a
// saree, 2 is khaki and 3 is a shirt with dark trousers.
export const OUTFITS=['mundu','saree','khaki','shirt'];
export function outfitFor(kind,index){
  if(kind==='runner')return 1;
  if(kind==='boss'||kind==='tank')return 2;
  const n=Math.abs(index|0)%3;
  return n===0?0:n===1?3:1;
}

function variant(model,id){
  if(!id)return model.geometry;
  model.outfits??=new Map();
  if(model.outfits.has(id))return model.outfits.get(id);
  const g=new T.BufferGeometry();
  g.setIndex(model.geometry.index);
  for(const [k,a] of Object.entries(model.geometry.attributes))g.setAttribute(k,a);
  const {position,skinIndex}=g.attributes,paint=g.attributes.paint.clone();
  const set=(i,c)=>paint.setXYZ(i,c[0],c[1],c[2]);
  for(let i=0;i<paint.count;i++){
    const joint=skinIndex.getX(i),y=position.getY(i),x=position.getX(i);
    if(paint.getW(i)===SKIN){
      paint.setXYZ(i,paint.getX(i)*.86,paint.getY(i)*.81,paint.getZ(i)*.81);
      continue;
    }
    if(paint.getW(i)!==CLOTH)continue;
    const foot=y<.17;
    const arm=(joint===3||joint===4||joint===9||joint===10)&&Math.abs(x)>.19;
    const leg=y<.95||(joint>=6&&joint<=8)||(joint>=12&&joint<=14);
    if(id===0){
      // Cream mundu with a gold kasavu border, teal shirt.
      if(foot)set(i,[.20,.16,.12]);
      else if(leg)set(i,(y>.43&&y<.5)?[.74,.56,.20]:[.87,.83,.72]);
      else if(arm)set(i,y>1.24?[.15,.33,.41]:[.82,.80,.70]);
      else set(i,[.15,.33,.41]);
    }else if(id===1){
      // Saree: cream drape with red border and a green blouse.
      if(foot)set(i,[.20,.15,.12]);
      else if(leg)set(i,(y<.18||(y>.36&&y<.46))?[.66,.13,.10]:[.87,.82,.68]);
      else if(arm)set(i,y>1.22?[.09,.27,.18]:[.86,.80,.66]);
      else{
        const border=(x>-.055&&x<.055)||(y>1.37&&y<1.45);
        set(i,border?[.66,.13,.10]:[.87,.82,.68]);
      }
    }else if(id===2){
      // Khaki uniform.
      if(foot)set(i,[.10,.09,.08]);
      else set(i,y<.9?[.34,.29,.19]:[.43,.37,.23]);
    }else{
      // Shirt with dark trousers.
      if(foot)set(i,[.12,.10,.08]);
      else if(leg)set(i,[.15,.16,.18]);
      else if(arm)set(i,y>1.22?[.62,.25,.15]:[.80,.76,.64]);
      else set(i,[.62,.25,.15]);
    }
  }
  g.setAttribute('paint',paint);
  model.outfits.set(id,g);
  return g;
}

const temp=new T.Quaternion(),rest=new T.Quaternion(),point=v();
export function zombie(ctx,street,index,kind,model){
  const {clips,nodes}=model;
  const geometry=variant(model,outfitFor(kind,index));
  const mesh=new T.SkinnedMesh(geometry,ctx.world);
  const bones=nodes.map(node=>{
    const bone=new T.Bone();
    bone.name=node.name;bone.position.fromArray(node.translation);
    return bone;
  });
  nodes.forEach(({children},i)=>children?.forEach(j=>bones[i].add(bones[j])));
  const [hips,spine,head]=bones;
  mesh.add(hips);
  mesh.bind(new T.Skeleton(bones));
  mesh.boundingSphere=new T.Sphere(v(0,.9,0),1.9);
  mesh.castShadow=mesh.receiveShadow=true;
  ctx.scene.add(mesh);
  const shade=street.shade(0,0,1.42,1.06);
  const actor={mesh,head,hips,shade,kind,phase:index*2.4,scale:1};
  const run=kind==='runner', clip=run?clips.run:clips.walk;
  const count=clip[0].values.length/4,base=hips.position.clone();
  actor.pose=(t,walk,attack,flinch)=>{
    const phase=actor.phase, sway=sin(phase),crawl=actor.down;
    const f=phase/(2*PI)%1*(count-1),j=Math.floor(f),a=f-j;
    for(const {joint,values,translation} of clip){
      if(translation){
        hips.position.fromArray(values,j*3).lerp(point.fromArray(values,(j+1)*3),a).lerp(base,1-walk);
      }else{
        const q=bones[joint].quaternion;
        q.fromArray(values,j*4).slerp(temp.fromArray(values,(j+1)*4),a).slerp(rest,1-walk*(1-crawl));
      }
    }
    hips.position.x+=.028*sway;
    hips.position.y+=(.19-hips.position.y)*crawl;
    hips.rotation.z+=.058*sway;
    spine.rotation.x+=(.12+.075*sin(phase+.6)+.25*attack-.35*flinch)*(1-crawl)+1.22*crawl;
    spine.rotation.z+=.102*cos(phase)+.054*sin(t*1.7);
    head.rotation.set(-.16+.12*sin(t*2+index)-.56*flinch-.89*crawl,.14*cos(t+index),.17*sin(t*1.2+index));
    for(const off of [3,9]){
      const s=off===3?1:-1,reach=s===(index%2?1:-1);
      const arm=bones[off],elbow=bones[off+1];
      const raise=run?.23:reach?1.2:.45;
      arm.rotation.x-=((raise+(1.58-raise)*attack)*(1-crawl)+(1.66+.5*s*sway)*crawl);
      arm.rotation.z+=s*(.085+.074*cos(phase));
      elbow.rotation.x-=run?.1:.31+.08*s*sway;
      if(crawl){
        bones[off+3].rotation.set((1.35-.1*s*sway)*crawl,.12*s,.18*s);
        bones[off+4].rotation.x=(.42+.15*s*sway)*crawl;
      }
    }
    shade.position.x=mesh.position.x;shade.position.z=mesh.position.z;
  };
  return actor;
}
