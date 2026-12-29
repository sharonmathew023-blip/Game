// Distance-driven locomotion: two stance anchors per human, four per dog.
// Only swing-phase feet move. No physics bodies, hand IK or per-frame arrays.
import * as T from '../vendor/three.module.min.js';
const TAU=Math.PI*2,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
export const ease=(dt,rate=12)=>1-Math.exp(-Math.max(0,dt)*rate);
const smooth=t=>t*t*(3-2*t);
export function footPlant(offsets,{stride=.8,lift=.13,stance=.60,reach=.5}={}){
  const feet=offsets.map(([x,z,phase])=>({x,z,phase,point:new T.Vector3(),anchor:new T.Vector3(),from:new T.Vector3(),swing:0,planted:true,latched:false}));
  let phase=0,ready=false,lastX=0,lastZ=0,lastYaw=0;
  function nominal(f,x,z,yaw,out){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    return out.set(x+f.x*c+f.z*s,0,z-f.x*s+f.z*c);
  }
  const goal=new T.Vector3();
  return {
    feet,reset(){ready=false;phase=0},
    update(x,z,yaw,dt,{strideLength=stride,ground=.045,air=0,speed=0}={}){
      if(!ready||Math.hypot(x-lastX,z-lastZ)>3){
        for(const f of feet){nominal(f,x,z,yaw,f.anchor);f.anchor.y=ground;f.point.copy(f.anchor);f.from.copy(f.anchor);f.swing=0;f.planted=true;f.latched=false}
        ready=true;lastX=x;lastZ=z;lastYaw=yaw;
      }
      const dx=x-lastX,dz=z-lastZ,d=Math.hypot(dx,dz);
      const turn=Math.atan2(Math.sin(yaw-lastYaw),Math.cos(yaw-lastYaw));
      const motion=d+Math.abs(turn)*.19;
      strideLength=Math.max(.24,strideLength);
      phase=(phase+motion/strideLength)%1;
      for(const f of feet){
        nominal(f,x,z,yaw,goal);goal.y=ground;
        const p=(phase+f.phase)%1;
        const drift=Math.hypot(f.anchor.x-goal.x,f.anchor.z-goal.z);
        if(air>.015){
          f.point.copy(goal);f.point.y+=air+.13;
          f.anchor.copy(goal);f.from.copy(goal);f.swing=0;f.planted=false;continue;
        }
        if(p<stance)f.latched=false;
        if(!f.swing&&((motion>.001&&p>=stance&&!f.latched)||drift>reach)){
          f.from.copy(f.point);f.latched=true;f.swing=.0001;f.planted=false;
        }
        if(f.swing){
          if(d>.0001){const lead=Math.min(strideLength*.29,reach*.80);goal.x+=dx/d*lead;goal.z+=dz/d*lead}
          // Finishing a step when movement stops prevents a foot freezing in mid-air.
          f.swing=Math.min(1,f.swing+Math.max(motion/(strideLength*(1-stance)),dt*(speed>.15?1.5:4)));
          const q=smooth(f.swing);
          f.point.lerpVectors(f.from,goal,q);f.point.y=ground+lift*Math.sin(Math.PI*f.swing);
          if(f.swing>=1){f.anchor.copy(f.point);f.anchor.y=ground;f.point.copy(f.anchor);f.swing=0;f.planted=true}
        }else{f.point.copy(f.anchor);f.point.y=ground;f.planted=true}
      }
      lastX=x;lastZ=z;lastYaw=yaw;
      return phase*TAU;
    }
  };
}
// Analytic leg solve in the upper joint's parent coordinates. Two normalized
// vectors and quaternions, no iterative solver. Small reach clamp on tight turns.
const M=new T.Matrix4(),D=new T.Vector3(),B=new T.Vector3(),K=new T.Vector3(),L=new T.Vector3(),U=new T.Vector3(),R=new T.Vector3(),Q=new T.Quaternion();
export function solveLeg(upper,lower,foot,target,forward=1,lowerRest=null){
  if(!upper?.parent||!lower)return;
  const rest1=lower.position,rest2=foot?.position||lowerRest;
  if(!rest2)return;
  const a=rest1.length(),b=rest2.length();
  if(a<.001||b<.001)return;
  M.copy(upper.parent.matrixWorld).invert();
  D.copy(target).applyMatrix4(M).sub(upper.position);
  const distance=clamp(D.length(),Math.abs(a-b)+.005,a+b-.002);
  if(D.lengthSq()<1e-8)D.set(0,-1,0);
  D.normalize();B.set(0,0,forward);B.addScaledVector(D,-B.dot(D));
  if(B.lengthSq()<.001)B.set(1,0,0).addScaledVector(D,-D.x);
  B.normalize();
  const along=(a*a-b*b+distance*distance)/(2*distance),bend=Math.sqrt(Math.max(0,a*a-along*along));
  K.copy(D).multiplyScalar(along).addScaledVector(B,bend);
  U.copy(rest1).normalize();R.copy(K).normalize();upper.quaternion.setFromUnitVectors(U,R);
  L.copy(D).multiplyScalar(distance).sub(K).normalize().applyQuaternion(Q.copy(upper.quaternion).invert());
  lower.quaternion.setFromUnitVectors(U.copy(rest2).normalize(),L);
  if(foot)foot.quaternion.copy(lower.quaternion).premultiply(upper.quaternion).invert();
}
export function createJump(){
  let state='ground',t=0,height=0;
  return {
    reset(){state='ground';t=height=0},
    step(dt,request,allowed=true){
      if(state==='ground'&&request&&allowed){state='anticipate';t=0}
      t+=dt;
      if(state==='anticipate'&&t>=.09){state='air';t=0}
      if(state==='air'){
        height=Math.max(0,3.35*t-5.65*t*t);
        if(t>=.593){state='land';t=height=0}
      }
      if(state==='land'&&t>=.19){state='ground';t=0}
      const compression=state==='anticipate'?.12*Math.sin(Math.PI*Math.min(1,t/.18)):state==='land'?.15*(1-t/.19):0;
      return {state,height,compression,air:state==='air'};
    }
  };
}
