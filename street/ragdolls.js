import * as T from '../vendor/three.module.min.js';
import {v} from './geometry.js?v=dz5';

// Joint particles in mesh space. Links hold bone lengths and brace the chest,
// shoulders and pelvis. Keep a separate skeleton so a respawn can move freely.
const axis=v(),diff=v(),inv=new T.Quaternion(),turn=new T.Quaternion();
function collapse(actor,impulse){
  const src=actor.mesh,original=src.skeleton.bones;
  const mesh=new T.SkinnedMesh(src.geometry,src.material);
  const bones=original.map(b=>b.clone(false));
  const links=[],points=[];
  function link(i,j){
    links.push({i,j,length:points[i].p.distanceTo(points[j].p)});
  }
  const force=impulse.clone().applyQuaternion(inv.copy(src.quaternion).invert()).multiplyScalar(.043);
  force.y=.018;
  for(const [i,bone] of bones.entries()){
    const parent=original.indexOf(original[i].parent);
    (bones[parent]||mesh).add(bone);
    const p=bone.getWorldPosition(v()),q=bone.getWorldQuaternion(new T.Quaternion());
    const prev=p.clone().addScaledVector(force,-Math.max(.1,p.y));
    prev.x+=(Math.random()-.5)*.021;
    const radius=bone===bones[2]?.22:parent<2?.145:.078;
    points.push({parent,p,prev,q,local:bone.quaternion.clone(),radius,child:-1,dir:v(),world:q.clone()});
    if(parent>=0){
      link(parent,i);
      if(points[parent].child<0){
        points[parent].child=i;
        points[parent].dir.subVectors(p,points[parent].p).normalize();
      }
    }
  }
  // Brace siblings and the two diagonals from the spine to the legs.
  for(const [i,a] of points.entries()){
    for(let j=0;j<i;j++)if(points[j].parent===a.parent)link(i,j);
    if(a.parent===1&&i!==2)link(i,2);
  }
  mesh.bind(new T.Skeleton(bones,src.skeleton.boneInverses),src.bindMatrix);
  mesh.position.copy(src.position);mesh.scale.copy(src.scale);mesh.quaternion.copy(src.quaternion);
  mesh.boundingSphere=new T.Sphere(v(),5);
  mesh.castShadow=mesh.receiveShadow=true;
  let time=0,remaining=0;
  function update(dt){
    if(!dt||time>2.4)return;
    time+=dt;remaining+=dt;
    const step=1/60;
    while(remaining>=step){
      remaining-=step;
      for(const {p,prev,radius} of points){
        diff.subVectors(p,prev).multiplyScalar(p.y<=radius+.003?.59:.986);
        prev.copy(p);p.add(diff);p.y-=9.81*step*step;
      }
      for(let pass=0;pass<6;pass++){
        for(const {i,j,length} of links){
          const a=points[i].p,b=points[j].p;
          diff.subVectors(b,a);
          diff.multiplyScalar(.5*(1-length/Math.max(.00001,diff.length())));
          a.add(diff);b.sub(diff);
        }
        for(const {p,radius} of points)p.y=Math.max(radius,p.y);
      }
    }
    for(const [i,{parent,p,q,dir,world,child}] of points.entries()){
      const bone=bones[i];
      if(child>=0){
        axis.subVectors(points[child].p,p).normalize();
        world.copy(turn.setFromUnitVectors(dir,axis)).multiply(q);
      }else if(parent>=0){
        world.copy(points[parent].world).multiply(points[i].local);
      }
      if(parent<0){bone.position.copy(p);bone.quaternion.copy(world)}
      else{
        const other=points[parent];
        inv.copy(other.world).invert();
        bone.position.subVectors(p,other.p).applyQuaternion(inv);
        bone.quaternion.copy(inv).multiply(world);
      }
    }
  }
  return {mesh,update};
}

export function ragdolls(scene){
  const bodies=[];
  function release(){
    const {mesh}=bodies.shift();
    scene.remove(mesh);mesh.skeleton.dispose();
  }
  return {
    add(actor,direction){
      if(bodies.length>=10)release();
      const body=collapse(actor,direction);
      scene.add(body.mesh);bodies.push(body);
      actor.mesh.visible=actor.shade.visible=false;
    },
    update(dt){for(const body of bodies)body.update(dt)},
    reset(){while(bodies.length)release()}
  };
}
