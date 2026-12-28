import * as T from '../vendor/three.module.min.js';
import {v,sin,cos,PI,clamp,CLOTH,SKIN,EYE} from './geometry.js?v=dz3';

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

// Four outfit variants share the same rig and paint. 1 is a red runner vest,
// 2 is a teal jacket, 3 is a mustard work coat and 0 keeps the torn shirt.
export function outfitFor(kind,index){
  if(kind==='runner')return 1;
  if(kind==='boss')return 3;
  if(kind==='tank')return 2;
  const n=Math.abs(index|0)%3;
  return n===0?2:n===1?3:0;
}

function variant(model,id){
  if(!id)return model.geometry;
  model.outfits??=new Map();
  if(model.outfits.has(id))return model.outfits.get(id);
  const g=new T.BufferGeometry();
  g.setIndex(model.geometry.index);
  for(const [k,a] of Object.entries(model.geometry.attributes))g.setAttribute(k,a);
  const {position,skinIndex}=g.attributes,paint=g.attributes.paint.clone();
  for(let i=0;i<paint.count;i++){
    const joint=skinIndex.getX(i),y=position.getY(i),x=position.getX(i);
    const hem=.94+.067*sin(x*31)+.02*sin(x*79);
    if((joint<2||joint===3||joint===9)&&y>hem&&y<1.46&&Math.abs(x)<.264){
      const coat=id===1?[.31,.088,.048]:id===2?[.105,.169,.178]:[.34,.214,.07];
      paint.setXYZW(i,coat[0],coat[1],coat[2],CLOTH);
    }else if(paint.getW(i)===SKIN){
      paint.setXYZ(i,paint.getX(i)*.86,paint.getY(i)*.81,paint.getZ(i)*.81);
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
