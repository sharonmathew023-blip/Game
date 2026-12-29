import * as T from '../vendor/three.module.min.js';
import {Batch,CLOTH,GLASS} from './geometry.js?v=dz6';
export function companion(ctx){
  const root=new T.Group();root.name='Companion dog';root.visible=false;ctx.scene.add(root);
  const b=new Batch(),fur=0xb78855,dark=0x523b2c;
  b.oval(0,.46,0,.19,.22,.44,fur,CLOTH);
  b.oval(0,.49,-.03,.19,.13,.33,0x70664e,CLOTH);
  b.oval(0,.57,.35,.14,.19,.20,fur,CLOTH);
  b.oval(0,.59,.52,.12,.105,.16,0xc09d75,CLOTH);
  b.oval(0,.61,.64,.07,.055,.039,dark,CLOTH);
  b.box(0,.45,.24,.31,.07,.09,0x278b83,CLOTH);
  for(const s of [-1,1]){
    b.oval(s*.10,.66,.39,.025,.035,.035,0x221a16,GLASS);
    b.rock(s*.115,.72,.29,.075,.18,.10,dark,CLOTH,0,0,s*.3);
  }
  b.mesh(root,ctx.world,false);
  const legs=[];
  for(const x of [-.12,.12])for(const z of [-.27,.27]){
    const leg=new T.Group();leg.position.set(x,.36,z);root.add(leg);legs.push(leg);
    new Batch().rod([0,0,0],[0,-.31,0],.065,fur,CLOTH,.044,6).oval(0,-.30,.03,.065,.05,.10,dark,CLOTH).mesh(leg,ctx.world,false);
  }
  const tail=new T.Group();tail.position.set(0,.52,-.35);root.add(tail);
  new Batch().rod([0,0,0],[0,.22,-.33],.052,fur,CLOTH,.025,6).mesh(tail,ctx.world,false);
  let phase=0,bark=0,stuck=0;
  const p=root.position;
  function reset(player,nav){
    p.set(player.x+1.15,0,player.z+1.8);
    if(!nav.place(p)){p.copy(player);p.y=0}
    root.visible=false;stuck=bark=phase=0;
  }
  function update(dt,player,nav,horde,objective,sound,yaw){
    root.visible=true;phase+=dt;bark=Math.max(0,bark-dt);
    const d=Math.hypot(p.x-player.x,p.z-player.z);
    let goal=player;
    // A short lead only when a clear, nearby objective is in reach.
    if(objective&&d<3.5&&Math.sin(phase*.42)>.55){
      const dx=objective.x-player.x,dz=objective.z-player.z,l=Math.hypot(dx,dz);
      if(l>4){const next={x:player.x+dx/l*3.2,z:player.z+dz/l*3.2};if(nav.clear(p.x,p.z,next.x,next.z))goal=next}
    }
    const gd=Math.hypot(goal.x-p.x,goal.z-p.z);
    let moving=false;
    if(gd>(goal===player?1.8:.7)){
      const target=goal===player?nav.target(p,player,nav.clear(p.x,p.z,player.x,player.z)):goal;
      if(target){
        const dx=target.x-p.x,dz=target.z-p.z,l=Math.hypot(dx,dz);
        if(l>.01){
          const ox=p.x,oz=p.z,step=Math.min(l,dt*(d>5?5:2.7));
          root.rotation.y=Math.atan2(dx,dz);nav.move(p,dx/l*step,dz/l*step);
          moving=Math.hypot(p.x-ox,p.z-oz)>.002;
        }
      }
    }
    stuck=d>5&&!moving?stuck+dt:0;
    if(d>23||stuck>4){
      const x=player.x+Math.sin(yaw)*2,z=player.z+Math.cos(yaw)*2;
      if(nav.clear(x,z)&&nav.clear(player.x,player.z,x,z)){p.set(x,0,z);stuck=0}
    }
    const danger=horde.some(a=>a.hp>0&&Math.hypot(a.mesh.position.x-p.x,a.mesh.position.z-p.z)<8);
    if(danger&&!bark){bark=5;sound.bark(d)}
    legs.forEach((leg,i)=>leg.rotation.x=moving?.65*Math.sin(phase*13+i*Math.PI*.5):0);
    tail.rotation.y=Math.sin(phase*(danger?9:5))*.6;
    return danger;
  }
  return {root,reset,update};
}
