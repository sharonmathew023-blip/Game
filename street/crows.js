// Evening crows. They sit only on wires and roofs during Sunset, caw now and
// then, and fly away during the last seconds before Night. No kill crows.
import * as T from '../vendor/three.module.min.js';

export const CROW_PHASE='sunset';
export const CROW_LEAVE_TICKS=90; // 4.5 seconds at 20 ticks/second.

// Perch list: power lines over the main road and building roof ridges.
export const CROW_PERCHES=[
  {kind:'wire',x:-5.05,y:3.36,z:-60.4},
  {kind:'wire',x:-5.05,y:3.36,z:-64.2},
  {kind:'wire',x:-5.05,y:3.36,z:-68.0},
  {kind:'wire',x:-5.05,y:3.36,z:-71.8},
  {kind:'wire',x:-5.05,y:3.36,z:-76.2},
  {kind:'wire',x:-5.05,y:3.36,z:-8.2},
  {kind:'wire',x:-5.05,y:3.36,z:-13.6},
  {kind:'wire',x:-5.05,y:3.36,z:-19.4},
  {kind:'roof',x:9.2,y:3.04,z:-73.4},
  {kind:'roof',x:9.2,y:3.04,z:-63.2},
  {kind:'roof',x:-9.2,y:3.04,z:-94.2},
  {kind:'roof',x:-8.3,y:3.02,z:-6.2}
];

export function crowsAllowed(phase){return phase===CROW_PHASE}
// 'perch' during Sunset, 'leave' in the final seconds, 'none' otherwise.
export function crowMode(phase,remaining){
  if(phase!==CROW_PHASE)return 'none';
  return Number.isFinite(remaining)&&remaining<=CROW_LEAVE_TICKS?'leave':'perch';
}

export function createCrows(ctx){
  const root=new T.Group();root.name='EveningCrows';ctx.scene.add(root);
  const material=new T.MeshBasicMaterial({color:0x11151a});
  const bodyGeo=new T.ConeGeometry(.075,.30,5),headGeo=new T.SphereGeometry(.052,6,5);
  const beakGeo=new T.ConeGeometry(.022,.075,4),wingGeo=new T.BoxGeometry(.24,.018,.11),tailGeo=new T.BoxGeometry(.055,.016,.15);
  const legGeo=new T.CylinderGeometry(.008,.008,.09,4);
  const flock=CROW_PERCHES.map((perch,i)=>{
    const bird=new T.Group();
    const body=new T.Mesh(bodyGeo,material);body.rotation.x=Math.PI/2;bird.add(body);
    const head=new T.Mesh(headGeo,material);head.position.set(0,.07,.15);bird.add(head);
    const beak=new T.Mesh(beakGeo,material);beak.rotation.x=Math.PI/2;beak.position.set(0,.065,.225);bird.add(beak);
    const tail=new T.Mesh(tailGeo,material);tail.position.set(0,.015,-.19);tail.rotation.x=-.2;bird.add(tail);
    const wings=[-1,1].map(side=>{
      const wing=new T.Mesh(wingGeo,material);wing.position.set(side*.16,.03,0);wing.rotation.z=side*.22;bird.add(wing);return wing;
    });
    for(const side of [-1,1]){
      const leg=new T.Mesh(legGeo,material);leg.position.set(side*.022,-.075,-.015);bird.add(leg);
    }
    bird.position.set(perch.x,perch.y,perch.z);
    bird.rotation.y=(i%2?1:-1)*.9+(i%3-1)*.25;
    bird.visible=false;root.add(bird);
    return {bird,wings,perch,leaving:false,leave:0,dir:i%2?1:-1};
  });
  let cawTimer=1.4,leaving=false,lastMode='none';
  function reset(){
    cawTimer=1.4;leaving=false;lastMode='none';
    for(const c of flock){c.leaving=false;c.leave=0;c.bird.visible=false;c.bird.position.set(c.perch.x,c.perch.y,c.perch.z)}
  }
  function update(dt,time,{phase,remaining,player,sound,active=true}={}){
    const mode=active?crowMode(phase,remaining):'none';
    if(mode==='none'){
      if(lastMode!=='none')reset();
      lastMode=mode;return 0;
    }
    if(lastMode==='none'&&mode==='perch')cawTimer=1.1;
    lastMode=mode;
    let visible=0;
    if(mode==='perch'){
      leaving=false;
      for(const c of flock){
        c.leaving=false;c.leave=0;c.bird.visible=true;
        const {x,y,z}=c.perch;
        c.bird.position.set(x,y+.012*Math.sin(time*2.1+z),z);
        const hop=Math.max(0,Math.sin(time*1.3+z*.7)-.92)*.12;
        c.bird.position.y+=hop;
        // Head bob and a small wing shrug while calling.
        c.bird.rotation.x=Math.sin(time*3.1+z)*.05;
        for(const w of c.wings)w.rotation.z=Math.sign(w.position.x)*.22;
        visible++;
      }
      cawTimer-=dt;
      if(cawTimer<=0){
        cawTimer=2.1+Math.random()*2.6;
        const d=player?Math.hypot(player.x+5,player.z+60):12;
        sound?.caw?.(d);
      }
    }else{
      if(!leaving){leaving=true;for(const c of flock){c.leaving=true;c.leave=-(Math.random()*1.1)}}
      for(const c of flock){
        c.leave+=dt;
        if(c.leave<0){/* still perched before its turn */}
        else if(c.leave>4.2){c.bird.visible=false;continue}
        else{
          c.bird.visible=true;
          const t=c.leave;
          c.bird.position.x+=c.dir*dt*(1.6+t*.9);
          c.bird.position.z-=dt*(1.9+t*.6);
          c.bird.position.y+=dt*(1.1+t*.55);
          const flap=Math.sin(time*24+c.perch.z)*.95;
          for(const w of c.wings)w.rotation.z=Math.sign(w.position.x)*(.22+flap);
        }
        visible++;
      }
    }
    return visible;
  }
  return {root,update,reset,flock};
}
