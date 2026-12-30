import {standOff,attackFor} from './enemy-combat.js?v=dz1';
// Small, allocation-light gameplay policies shared by the real frame loop and tests.
export const CLOSE_LIMIT=4, ATTACK_RANGE=1.95, WAIT_RADIUS=3.5;
export const bodyRadius=a=>a.kind==='boss'?.67:a.kind==='tank'?.53:a.crawl?.45:.38;
export const stopRadius=a=>a.kind==='boss'?1.76:a.kind==='tank'?1.63:1.45;

// Reset-induced overlaps are corrected immediately. While pushing against a
// solid, choose a nearby *reachable* side/back step, never cross a wall.
export function createUnstuck(){
  let blocked=0,escape=null;
  return {
    reset(){blocked=0;escape=null},
    step(nav,p,dx,dz,dt){
      if(!nav.clear(p.x,p.z)){nav.place(p);blocked=0;escape=null;return}
      if(escape){
        const x=escape.x-p.x,z=escape.z-p.z,d=Math.hypot(x,z);
        if(d<.04){escape=null;return}
        const f=Math.min(1,dt*2.4/d);nav.move(p,x*f,z*f);return;
      }
      const x=p.x,z=p.z,want=Math.hypot(dx,dz);
      nav.move(p,dx,dz);
      if(want<dt*.3||Math.hypot(p.x-x,p.z-z)>want*.18){blocked=0;return}
      blocked+=dt;
      if(blocked<2)return;
      blocked=0;
      const angle=Math.atan2(dz,dx);
      for(const r of [.52,.78,1.05])for(const turn of [Math.PI/2,-Math.PI/2,2.5,-2.5,Math.PI]){
        const a=angle+turn,tx=p.x+Math.cos(a)*r,tz=p.z+Math.sin(a)*r;
        if(nav.clear(p.x,p.z,tx,tz)){escape={x:tx,z:tz};return}
      }
    }
  };
}

// Reserve at most four near slots. Prefer existing nearby attackers so a runner
// does not constantly evict a walker; keep the moving player's forward lane free.
export function assignAttackers(horde,player,vx=0,vz=0,clear=()=>true){
  const speed=Math.hypot(vx,vz),near=[];
  for(const a of horde){
    const p=a.mesh.position,d=Math.hypot(p.x-player.x,p.z-player.z);
    if(a.hp>0&&a.navPlaced&&d<7&&!a.shoved&&!standOff(a)){
      const forward=speed>.6?((p.x-player.x)*vx+(p.z-player.z)*vz)/(Math.max(.01,d)*speed):0;
      near.push({a,score:d-(a.attackSlot?.35:0)+(forward>.6?2.5:0)+(clear(p.x,p.z,player.x,player.z)?0:5)});
    }
    a.attackSlot=false;
  }
  near.sort((a,b)=>a.score-b.score);
  for(let i=0;i<Math.min(CLOSE_LIMIT,near.length);i++)near[i].a.attackSlot=true;
}
export function mayAttack(a,d,direct){return a.attackSlot&&direct&&d<=ATTACK_RANGE&&!a.cool&&!a.shoved}

// Separate at every simulation tick, even actors waiting/cooling down. Never
// turn zombie bodies into static colliders that imprison the player.
export function separateCrowd(horde,player,nav,dt,safe=()=>false,stealth=false){
  const alive=horde.filter(a=>a.hp>0&&a.navPlaced);
  function nudge(a,dx,dz){
    const p=a.mesh.position,x=p.x,z=p.z;nav.move(p,dx,dz);
    if(safe(p.x,p.z)){p.x=x;p.z=z}
  }
  for(let i=0;i<alive.length;i++){
    const a=alive[i],p=a.mesh.position;
    let x=p.x-player.x,z=p.z-player.z,d=Math.hypot(x,z);
    if(d<.001){x=Math.cos(i*2.4);z=Math.sin(i*2.4);d=1}
    const min=stealth&&a.state!=='alert'?1.08:standOff(a)??(a.attackSlot?stopRadius(a):WAIT_RADIUS);
    if(Math.hypot(p.x-player.x,p.z-player.z)<min){
      const dist=Math.hypot(p.x-player.x,p.z-player.z),push=Math.min(min-dist,dt*(a.attackSlot?8:4.8));
      nudge(a,x/d*push,z/d*push);
      // In a narrow lane the exact outward ray may hit a wall. Try lateral
      // free points too; no teleport through cover or into the home compound.
      if(Math.hypot(p.x-player.x,p.z-player.z)<.72){
        for(const sign of [-1,1]){nudge(a,(x-z*sign)/d*push,(z+x*sign)/d*push);if(Math.hypot(p.x-player.x,p.z-player.z)>=.72)break}
      }
    }
    for(let j=0;j<i;j++){
      const b=alive[j],q=b.mesh.position,sep=bodyRadius(a)+bodyRadius(b);
      let dx=p.x-q.x,dz=p.z-q.z,l=Math.hypot(dx,dz);
      if(l>=sep)continue;
      if(l<.001){dx=Math.cos(i*2.4);dz=Math.sin(i*2.4);l=1}
      const push=Math.min(dt*5,Math.max(.02,sep-Math.hypot(p.x-q.x,p.z-q.z))*.55);
      nudge(a,dx/l*push,dz/l*push);nudge(b,-dx/l*push,-dz/l*push);
    }
  }
  // Hard camera exclusion for a sudden sprint into a body. Try the smallest
  // legal outward correction after regular steering; an obstacle cannot be
  // bypassed through its solid footprint.
  for(let i=0;i<alive.length;i++){
    const a=alive[i],p=a.mesh.position;
    if(Math.hypot(p.x-player.x,p.z-player.z)>=1.0)continue;
    const angle=Math.atan2(p.z-player.z,p.x-player.x);
    for(const off of [0,.5,-.5,1,-1,1.6,-1.6,Math.PI]){
      const x=player.x+Math.cos(angle+off)*1.18,z=player.z+Math.sin(angle+off)*1.18;
      if(!safe(x,z)&&nav.clear(p.x,p.z,x,z)&&alive.every(b=>b===a||Math.hypot(b.mesh.position.x-x,b.mesh.position.z-z)>=.72)){
        p.x=x;p.z=z;break;
      }
    }
  }
}

// A tap starts the animation immediately, not a delayed hit. The single
// damage event occurs at the arc; recovery does not accumulate queued taps.
export function createMelee(){
  let elapsed=0,duration=0,impact=0,landed=false;
  return {
    reset(){duration=elapsed=0;landed=false},
    get progress(){return duration?elapsed/duration:1},
    get active(){return !!duration},
    step(dt,trigger,kind,start,hit){
      if(!duration&&trigger){
        elapsed=0;impact=kind==='iron-rod'?.09:.085;duration=kind==='iron-rod'?.33:.37;
        landed=false;start();return .12;
      }
      if(!duration)return 0;
      elapsed+=dt;
      if(!landed&&elapsed>=impact){landed=true;hit()}
      if(elapsed>=duration){duration=0;return trigger?this.step(0,true,kind,start,hit):0}
      return elapsed<=impact?.12+.88*elapsed/impact:Math.max(0,1-(elapsed-impact)/(duration-impact));
    }
  };
}
