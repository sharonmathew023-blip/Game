import * as T from '../vendor/three.module.min.js';
import {footPlant,solveLeg} from './motion.js?v=dz1';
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
  belt.oval(0,.045,.075,.215,.115,.147,0x394138);
  belt.oval(0,.125,.075,.211,.025,.145,0x251e1a);
  belt.box(0,.128,-.07,.077,.044,.024,0x796248,STEEL);
  belt.mesh(root,world,false);
  const limbs=[-1,1].map(s=>{
    const pants=new Batch(),boot=new Batch(),shoe=new Batch();
    pants.rod([0,-.411,0],[0,0,0],.086,0x3f493d,0,.112,10);
    pants.box(.065*s,-.242,-.018,.089,.154,.15,0x393c32,0);
    pants.box(.071*s,-.18,-.021,.096,.052,.155,0x56594d,0);
    pants.oval(0,-.409,0,.09,.102,.105,0x393d37,0);
    pants.box(0,-.395,-.079,.127,.136,.059,0x2c2a23,STEEL,-.16);
    boot.rod([0,-.365,0],[0,0,0],.066,0x393e33,0,.081);
    shoe.oval(0,.067,-.081,.078,.098,.197,0x211d18);
    shoe.box(0,0,-.081,.149,.043,.366,0x141410);
    for(let j=0;j<4;j++)boot.box(0,-.259-.02*j,-.068-.018*j,.09,.011,.02,0x786a53,0);
    const thigh=pants.mesh(root,world,false),shin=boot.mesh(thigh,world,false);
    shin.position.y=-.41;
    const ankle=shoe.mesh(shin,world,false);ankle.position.y=-.427;
    return {s,thigh,shin,ankle};
  });
  const plant=footPlant([[-.122,-.13,0],[.122,-.13,.5]],{lift:.10,reach:.38,stance:.58});
  const update=(position,yaw,pitch,step,stride,stance,motion={})=>{
    const {dt=0,speed=0,strideLength=.96,height=0,compression=0}=motion;
    root.visible=pitch<-.38;
    plant.update(position.x,position.z,yaw,dt,{strideLength,air:height,speed});
    if(!root.visible)return;
    root.position.set(position.x,.77-.26*stance+height-compression,position.z);
    root.rotation.y=yaw;
    for(const {s,thigh} of limbs)thigh.position.set(.122*s,0,-.10);
    root.updateMatrixWorld(true);
    limbs.forEach(({thigh,shin,ankle},i)=>solveLeg(thigh,shin,ankle,plant.feet[i].point,-1));
  };
  update.reset=()=>plant.reset();
  return update;
}
