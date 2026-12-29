import * as T from '../vendor/three.module.min.js';
import {Batch,CLOTH,STEEL,sin,cos,clamp} from './geometry.js?v=dz6';

// Input is normalized before acceleration. Releasing a stick keeps a little
// momentum and changing the view never rotates velocity already in progress.
export function movement(velocity){
  let stamina=1,tired=false,delay=0;
  return {
    reset(){
      velocity.setScalar(0);stamina=1;tired=false;delay=0;
    },
    spend(amount){
      if(stamina<amount||tired)return false;
      stamina=clamp(stamina-amount);delay=.84;if(stamina===0)tired=true;return true;
    },
    step(dt,x,z,yaw,sprint,crouch,aim){
      const length=Math.hypot(x,z);
      const fast=sprint&&!crouch&&!aim&&!tired&&length>.25;
      if(fast){
        stamina=clamp(stamina-dt*.2);delay=.84;
        if(stamina===0)tired=true;
      }else{
        delay-=dt;
        if(delay<=0)stamina=clamp(stamina+dt*.18);
        if(stamina>.27)tired=false;
      }
      const rate=(fast?6:crouch?1.62:3.55)*(aim?.65:1)/Math.max(1,length);
      const ease=1-Math.exp(-dt*(length>0?8:11));
      velocity.x+=((x*cos(yaw)+z*sin(yaw))*rate-velocity.x)*ease;
      velocity.z+=((z*cos(yaw)-x*sin(yaw))*rate-velocity.z)*ease;
      return {stamina,tired};
    }
  };
}

export function legs({scene,world}){
  const root=new T.Group();
  scene.add(root);
  const belt=new Batch();
  belt.box(0,.005,.292,.404,.188,.253,0x394138,CLOTH);
  belt.box(0,.086,.28,.411,.05,.268,0x251e1a,CLOTH);
  belt.box(0,.085,.143,.087,.053,.025,0x796248,STEEL);
  belt.mesh(root,world,false);
  const limbs=[-1,1].map(s=>{
    const pants=new Batch(),boot=new Batch();
    pants.rod([0,-.411,0],[0,0,0],.086,0x3f493d,CLOTH,.112,10);
    pants.box(.065*s,-.242,-.018,.089,.154,.15,0x393c32,CLOTH);
    pants.box(.071*s,-.18,-.021,.096,.052,.155,0x56594d,CLOTH);
    pants.oval(0,-.409,0,.09,.102,.105,0x393d37,CLOTH);
    pants.box(0,-.395,-.079,.127,.136,.059,0x2c2a23,STEEL,-.16);
    boot.rod([0,-.365,0],[0,0,0],.066,0x393e33,CLOTH,.081);
    boot.oval(0,-.36,-.081,.078,.098,.197,0x211d18,CLOTH);
    boot.box(0,-.427,-.081,.149,.043,.366,0x141410);
    for(let j=0;j<4;j++)boot.box(0,-.259-.02*j,-.068-.018*j,.09,.011,.02,0x786a53,CLOTH);
    const thigh=pants.mesh(root,world,false),shin=boot.mesh(thigh,world,false);
    shin.position.y=-.41;
    return {s,thigh,shin};
  });
  return (position,yaw,pitch,step,stride,stance)=>{
    root.visible=pitch<-.38;
    if(!root.visible)return;
    root.position.set(position.x,.864-.311*stance,position.z);
    root.rotation.y=yaw;
    for(const {s,thigh,shin} of limbs){
      thigh.position.set(.122*s,0,.253+.06*stance);
      thigh.rotation.set( .56+.46*stance+.32*stride*sin(step)*s+.104*s,-.065*s,.046*s);
      shin.rotation.x=-.28-1.40*stance-.48*stride*Math.max(0,s*cos(step));
    }
  };
}
