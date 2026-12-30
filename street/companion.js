import * as T from '../vendor/three.module.min.js';
import {Batch,CLOTH,GLASS,STEEL} from './geometry.js?v=dz6';
import {footPlant,solveLeg,ease} from './motion.js?v=dz1';
export const DOG_NAME='Kuttan';
export function companion(ctx){
  const root=new T.Group();root.name=DOG_NAME;root.visible=false;ctx.scene.add(root);
  const b=new Batch(),fur=0xb78855,dark=0x523b2c;
  b.oval(0,.46,0,.19,.22,.44,fur,CLOTH);
  b.oval(0,.49,-.03,.19,.13,.33,0x70664e,CLOTH);
  b.oval(0,.57,.31,.14,.19,.19,fur,CLOTH);
  b.box(0,.45,.25,.32,.072,.13,0x09b5a8,CLOTH);
  b.oval(0,.39,.39,.045,.048,.013,0xe4ba53,STEEL);
  b.mesh(root,ctx.world,false);
  const head=new T.Group();root.add(head);head.position.set(0,.57,.35);
  const face=new Batch();
  face.oval(0,.02,.09,.14,.145,.20,fur,CLOTH);
  face.oval(0,.015,.23,.12,.105,.16,0xc09d75,CLOTH);
  face.oval(0,.035,.35,.07,.055,.039,dark,CLOTH);
  for(const s of [-1,1]){
    face.oval(s*.10,.09,.16,.025,.035,.035,0x221a16,GLASS);
    face.rock(s*.115,.15,.02,.075,.18,.10,dark,CLOTH,0,0,s*.3);
  }
  face.mesh(head,ctx.world,false);
  const legs=[],offsets=[];
  for(const x of [-.12,.12])for(const z of [-.27,.27]){
    const leg=new T.Group(),shin=new T.Group();leg.position.set(x,.33,z);shin.position.y=-.16;root.add(leg);leg.add(shin);
    new Batch().rod([0,0,0],[0,-.16,0],.063,fur,CLOTH,.045,6).mesh(leg,ctx.world,false);
    new Batch().rod([0,0,0],[0,-.15,0],.045,fur,CLOTH,.033,6).oval(0,-.155,.03,.05,.04,.08,dark,CLOTH).mesh(shin,ctx.world,false);
    offsets.push([x,z,(x*z>0)?0:.5]);legs.push({leg,shin});
  }
  const tail=new T.Group(),tip=new T.Group();tail.position.set(0,.52,-.35);root.add(tail);tip.position.set(0,.15,-.19);tail.add(tip);
  new Batch().rod([0,0,0],[0,.15,-.19],.052,fur,CLOTH,.036,6).mesh(tail,ctx.world,false);
  new Batch().rod([0,0,0],[0,.09,-.13],.036,fur,CLOTH,.019,6).mesh(tip,ctx.world,false);
  const plants=footPlant(offsets,{stride:.56,lift:.065,reach:.22,stance:.59}),rest=new T.Vector3(0,-.17,0);
  let phase=0,bark=0,stuck=0,recall=0,side=1,turnLean=0,lootBark=0,lootScratch=0,dangerState=false;
  const p=root.position;
  function behind(player,nav,yaw){
    for(const d of [1.8,2.3,2.8])for(const a of [0,.45,-.45,.8,-.8]){
      const x=player.x+Math.sin(yaw+a)*d,z=player.z+Math.cos(yaw+a)*d;
      if(nav.clear(x,z)&&nav.clear(player.x,player.z,x,z)){p.set(x,0,z);plants.reset();stuck=0;return true}
    }
    return false;
  }
  function reset(player,nav,yaw=0){
    p.set(player.x+1.4*Math.cos(yaw)+.6*Math.sin(yaw),0,player.z-1.4*Math.sin(yaw)+.6*Math.cos(yaw));
    if(!nav.clear(p.x,p.z)&&!behind(player,nav,yaw)){p.copy(player);p.y=0;nav.place(p)}
    root.visible=false;stuck=bark=phase=recall=lootBark=lootScratch=turnLean=0;side=1;plants.reset();
  }
  function whistle(sound){recall=3;sound.whistle?.()}
  function update(dt,player,nav,horde,objective,sound,yaw,speed=0,lootHint=null,opts={}){
    const night=!!opts.night;const indoor=!!opts.indoor;
    if(Number.isFinite(opts.y))p.y=opts.y;
    root.visible=true;phase+=dt;bark=Math.max(0,bark-dt);recall=Math.max(0,recall-dt);
    lootScratch=lootHint||(night&&dangerState)?lootScratch+dt:(lootScratch=0);
    const d=Math.hypot(p.x-player.x,p.z-player.z),ox=p.x,oz=p.z;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    let goal;
    if(opts.goal)goal={x:opts.goal.x,z:opts.goal.z};
    else {
      goal={x:player.x+c*side*1.45+s*.7,z:player.z-s*side*1.45+c*.7};
      if(!nav.clear(goal.x,goal.z)||!nav.clear(player.x,player.z,goal.x,goal.z)){
        const other={x:player.x-c*side*1.45+s*.7,z:player.z+s*side*1.45+c*.7};
        if(nav.clear(other.x,other.z)&&nav.clear(player.x,player.z,other.x,other.z)){side=-side;goal=other}else goal={x:player.x+s*1.8,z:player.z+c*1.8};
      }
    }
    const gd=Math.hypot(goal.x-p.x,goal.z-p.z);
    let moving=false,turn=0;
    if((indoor||speed>.15||d>2.35||d<.85||recall>0)&&gd>.20){
      let target=nav.clear(p.x,p.z,goal.x,goal.z)?goal:nav.target(p,goal,false);
      if(target){
        const dx=target.x-p.x,dz=target.z-p.z,l=Math.hypot(dx,dz);
        if(l>.01){
          const step=Math.min(l,dt*Math.min(8,Math.max(2.6,speed+1.4,d*1.25)));
          turn=Math.atan2(Math.sin(Math.atan2(dx,dz)-root.rotation.y),Math.cos(Math.atan2(dx,dz)-root.rotation.y));
          root.rotation.y+=turn*ease(dt,13);
          nav.move(p,dx/l*step,dz/l*step);
          if(!indoor&&Math.hypot(p.x-player.x,p.z-player.z)<.85){p.x=ox;p.z=oz}
          moving=Math.hypot(p.x-ox,p.z-oz)>.001;
        }
      }
    }
    stuck=d>2.8&&!moving?stuck+dt:Math.max(0,stuck-dt*2);
    if(!indoor&&(d>8||stuck>2.2))behind(player,nav,yaw);
    const danger=horde.some(a=>a.hp>0&&Math.hypot(a.mesh.position.x-p.x,a.mesh.position.z-p.z)<8);
    dangerState=danger;
    if(danger&&!bark){bark=5;if(!night)sound.bark(d);else sound.scratch?.(d)}
    if(lootHint){
      lootBark-=dt;
      if(lootBark<=0){lootBark=1.7;if(!night)sound.bark?.(3.2)}
    }else lootBark=0;
    const pace=dt?Math.min(8,Math.hypot(p.x-ox,p.z-oz)/dt):0;
    plants.update(p.x,p.z,root.rotation.y,dt,{strideLength:.53+pace*.075,speed:pace,ground:.025});
    turnLean+=(Math.max(-.12,Math.min(.12,-turn*.13))*Math.min(1,pace)-turnLean)*ease(dt,9);root.rotation.z=turnLean;
    root.updateMatrixWorld(true);
    legs.forEach(({leg,shin},i)=>solveLeg(leg,shin,null,plants.feet[i].point,1,rest));
    if((lootHint||(night&&dangerState))&&!moving)legs[1].leg.rotation.x-=.32+.29*Math.sin(phase*21);
    const look=moving?-.08:Math.atan2(Math.sin(Math.atan2(player.x-p.x,player.z-p.z)-root.rotation.y),Math.cos(Math.atan2(player.x-p.x,player.z-p.z)-root.rotation.y));
    head.rotation.y+=(Math.max(-.6,Math.min(.6,look))-head.rotation.y)*ease(dt,6);
    head.rotation.x+=(Math.sin(phase*5)*.06-head.rotation.x)*ease(dt,8);
    tail.rotation.y+=(Math.sin(phase*(danger?9:5))*.5-tail.rotation.y)*ease(dt,10);
    tip.rotation.y+=(Math.sin(phase*(danger?9:5)-.8)*.45-tip.rotation.y)*ease(dt,7);
    return recall>0?'KUTTAN · COMING':danger?'KUTTAN · INFECTED NEARBY':lootHint?'KUTTAN · LOOT NEAR':'';
  }
  return {root,reset,update,whistle};
}
