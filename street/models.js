import * as T from '../vendor/three.module.min.js';
import {footPlant,solveLeg} from './motion.js?v=dz1';
import {v,sin,cos,PI,clamp,CLOTH,SKIN,EYE,WALL,RUST} from './geometry.js?v=dz6';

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

// Deterministic hash for skin tone, torn cloth patches and wounds.
function fleck(x,y,z,seed){
  let h=Math.imul((x*173|0)+91,374761393)^Math.imul((y*151|0)+37,668265263)^Math.imul((z*197|0)+11,2246822519)^Math.imul(seed+1,3266489917);
  h=Math.imul(h^(h>>>13),1274126177);
  return ((h^(h>>>16))>>>0)/4294967295;
}
// 0 warm, 1 pale, 2 ashen, 3 dark brown. Keeps undead skin from looking flat.
const TONES=[[.94,.82,.70],[.86,.88,.80],[.72,.78,.72],[.68,.52,.40]];

function variant(model,id,tone=0,kind){
  const key=id+':'+tone+':'+kind;
  model.outfits??=new Map();
  if(model.outfits.has(key))return model.outfits.get(key);
  const g=new T.BufferGeometry();
  g.setIndex(model.geometry.index);
  for(const [k,a] of Object.entries(model.geometry.attributes))g.setAttribute(k,a);
  const {position,skinIndex}=g.attributes,paint=g.attributes.paint.clone();
  const set=(i,c)=>paint.setXYZ(i,c[0],c[1],c[2]);
  const skinTone=TONES[Math.abs(tone|0)%TONES.length];
  for(let i=0;i<paint.count;i++){
    const joint=skinIndex.getX(i),y=position.getY(i),x=position.getX(i),z=position.getZ(i),w=paint.getW(i);
    if(w===EYE){
      // Glowing eyes: red-orange for most, yellow for the big infected.
      if(kind==='spitter'){set(i,[.36,1,.08]);continue}
      if(kind==='screamer'){set(i,[1,.12,.65]);continue}
      const glow=Math.abs(tone|0)%3;
      set(i,glow===0?[1,.18,.08]:glow===1?[1,.42,.1]:[1,.72,.16]);
      continue;
    }
    if(w===SKIN){
      if(kind==='runner'&&y>.95&&y<1.45&&Math.abs(x)<.21&&fleck(x,y,z,3)<.68){set(i,[.49,.10,.055]);continue}
      if(kind==='spitter'){set(i,[.18,.27,.12]);if(y>1.42&&y<1.70&&z>.05)set(i,[.39,.48,.12]);continue}
      if(kind==='screamer'){set(i,[.41,.34,.40]);if(y>1.48&&y<1.60&&z>.10)set(i,[.12,.035,.09]);continue}
      // Per-walker skin tone, with darker bruises and a few open wounds.
      const bruise=fleck(x,y,z,tone*7+3);
      const dark=fleck(x*.7,y,z*.7,tone*11+1)>.86?.62:1;
      const wound=bruise>.955?.55:1;
      set(i,[paint.getX(i)*.88*skinTone[0]*dark*wound,paint.getY(i)*.84*skinTone[1]*dark*wound,paint.getZ(i)*.84*skinTone[2]*dark*wound]);
      continue;
    }
    if(w!==CLOTH)continue;
    const foot=y<.17;
    const arm=(joint===3||joint===4||joint===9||joint===10)&&Math.abs(x)>.19;
    const leg=y<.95||(joint>=6&&joint<=8)||(joint>=12&&joint<=14);
    if(kind==='runner'){set(i,foot?[.1,.1,.09]:leg?[.15,.18,.19]:[.76,.15,.09]);}
    else if(kind==='spitter'){set(i,foot?[.11,.13,.08]:leg?[.21,.28,.12]:[.40,.65,.16]);}
    else if(kind==='screamer'){set(i,foot?[.12,.09,.12]:leg?[.22,.16,.26]:[.65,.26,.55]);}
    else if(kind==='crawler'){set(i,foot?[.11,.09,.07]:leg?[.34,.2,.1]:[.7,.37,.10]);}
    else if(id===0){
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
  // Torn clothes, dirt and dried blood follow each vertex's body position so
  // the pattern stays stable while the skinned mesh animates.
  for(let i=0;i<paint.count;i++){
    if(paint.getW(i)!==CLOTH)continue;
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    const torn=fleck(x,y,z,tone*13+5);
    const blood=fleck(x*.6,y*1.1,z*.6,tone*17+9);
    if(torn>.82){const k=torn>.93?.46:.72;paint.setXYZ(i,paint.getX(i)*k,paint.getY(i)*k,paint.getZ(i)*k)}
    if(blood>.955&&y>.5&&y<1.6)paint.setXYZ(i,.34,.07,.05);
  }
  if(kind==='spitter'||kind==='screamer'){
    const shape=position.clone();
    for(let i=0;i<shape.count;i++){
      const x=shape.getX(i),y=shape.getY(i),z=shape.getZ(i);
      if(kind==='spitter'&&y>1.07&&y<1.65&&Math.abs(x)<.27){
        const swell=Math.sin((y-1.07)/.58*Math.PI);
        shape.setXYZ(i,x*(1+.40*swell),y,z+.105*swell*Math.max(0,1-Math.abs(x)*2.9));
      }
      if(kind==='screamer'&&y>1.49&&y<1.71&&z>.09)shape.setY(i,y-.07*(1-Math.abs(y-1.60)/.11));
    }
    g.setAttribute('position',shape);
  }
  g.setAttribute('paint',paint);
  model.outfits.set(key,g);
  return g;
}

const temp=new T.Quaternion(),rest=new T.Quaternion(),point=v();
// Thin runner, broad fat infected and boss shapes reuse the same geometry.
export function bodyScaleFor(kind){
  if(kind==='runner')return {x:.8,y:1.04,z:.82};
  if(kind==='spitter')return {x:.94,y:1.05,z:1.16};
  if(kind==='screamer')return {x:.79,y:1.13,z:.83};
  if(kind==='tank')return {x:1.24,y:1.0,z:1.2};
  if(kind==='boss')return {x:1.34,y:1.08,z:1.3};
  return {x:1,y:1,z:1};
}
export function zombie(ctx,street,index,kind,model){
  const {clips,nodes}=model;
  const geometry=variant(model,outfitFor(kind,index),index,kind);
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
  const actor={mesh,head,hips,shade,kind,phase:index*2.4,scale:1,bodyScale:bodyScaleFor(kind)};
  const run=kind==='runner', clip=run?clips.run:clips.walk;
  const count=clip[0].values.length/4,base=hips.position.clone();
  const footX=kind==='tank'||kind==='boss'?.25:kind==='runner'?.11:.14;
  const plant=footPlant([[footX,.045,0],[-footX,.045,.5]],{lift:run?.16:.075,reach:run?.49:.34,stance:run?.53:.66});
  actor.resetMotion=()=>plant.reset();
  actor.pose=(t,walk,attack,flinch,fall,motion)=>{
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
    hips.position.x+=.028*sway*walk;
    hips.position.y-=.075*walk;
    hips.rotation.y+=.12*sway*walk;
    hips.position.y+=(.19-hips.position.y)*crawl;
    hips.rotation.z+=.058*sway;
    spine.rotation.y-=.20*sway*walk;
    spine.rotation.x+=(.12+(run?.20:0)*walk+.075*sin(phase+.6)+.25*attack-.35*flinch)*(1-crawl)+1.22*crawl;
    spine.rotation.z+=.102*cos(phase)*walk+.054*sin(t*1.7)+(motion?.turn||0)*.06;
    head.rotation.set(-.16+.12*sin(t*2+index)-.56*flinch-.89*crawl,.14*cos(t+index),.17*sin(t*1.2+index));
    for(const off of [3,9]){
      const s=off===3?1:-1,reach=s===(index%2?1:-1);
      const arm=bones[off],elbow=bones[off+1];
      const raise=kind==='spitter'?.64:kind==='screamer'?1.35:run?.23:reach?1.2:.45;
      arm.rotation.x-=((raise+(1.58-raise)*attack)*(1-crawl)+(1.66+.5*s*sway)*crawl);
      arm.rotation.z+=s*(.085+.074*cos(phase));
      elbow.rotation.x-=run?.1:.31+.08*s*sway;
      if(crawl){
        bones[off+3].rotation.set((1.35-.1*s*sway)*crawl,.12*s,.18*s);
        bones[off+4].rotation.x=(.42+.15*s*sway)*crawl;
      }
    }
    if(motion&&crawl<.1){
      plant.update(mesh.position.x,mesh.position.z,mesh.rotation.y,motion.dt,{strideLength:motion.stride,speed:motion.speed});
      mesh.updateMatrixWorld(true);
      solveLeg(bones[6],bones[7],bones[8],plant.feet[0].point,1);
      solveLeg(bones[12],bones[13],bones[14],plant.feet[1].point,1);
    }
    shade.position.x=mesh.position.x;shade.position.z=mesh.position.z;
  };
  return actor;
}
