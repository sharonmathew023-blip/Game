// Working building doors and hide-in survivors. Pure geometry and light
// meshes, added to the open-world root. Doors start open (abandoned houses)
// and can be closed/opened by the player's existing interaction button.
import * as T from '../vendor/three.module.min.js';
import {Batch,STEEL,GLASS,CLOTH,SKIN,LIGHT,PAINT} from './geometry.js?v=dz6';

export const SURVIVOR_HOMES=[[-26,-4],[26,-45],[-12.4,-39.65]];

export function createDoors(ctx,street,onChange=()=>{}){
  const list=[];
  const makeObstacle=door=>({x:door.x,z:door.z,w:.11,d:door.width/2,yaw:0,door:true});
  for(const room of street.buildings||[]){
    if(!room.entry||!room.side)continue;
    const side=room.side,width=room.kind==='boat'?2.2:1.8;
    const fx=room.x-side*room.w/2;
    const door={room,side,width,x:fx,z:room.z,open:true,angle:side*1.42,target:side*1.42,obstacle:null,mesh:null,group:null};
    const g=new T.Group();g.position.set(fx,0,room.z-width/2);g.rotation.y=door.angle;
    const b=new Batch();
    b.box(0,1.05,width/2,.085,2.08,width-.14,0x6f5a3f,CLOTH);
    b.box(side*.005,1.48,width/2,.02,.52,width-.36,0x2d4038,GLASS);
    for(const y of [.48,1.08,1.68])b.box(0,y,width/2,.095,.07,width-.14,0x4d3d2c,CLOTH);
    b.box(-side*.05,1.0,width*.78,.045,.07,.13,0xb08a4a,STEEL);
    b.mesh(g,ctx.world,true);
    street.root.add(g);
    door.group=g;door.mesh=g.children[0];
    list.push(door);
  }
  function nearby(x,z,radius=1.8){
    let best=null,dist=radius;
    for(const d of list){
      const n=Math.hypot(x-d.x,z-d.z);
      if(n<=dist){dist=n;best=d}
    }
    return best;
  }
  function setOpen(door,open){
    if(!door||door.open===open)return door;
    door.open=open;
    door.target=(open?1:0)*door.side*1.42;
    if(open){
      const i=street.obstacles.indexOf(door.obstacle);if(i>=0)street.obstacles.splice(i,1);
      const c=door.room.colliders?.[0],j=c?c.indexOf(door.obstacle):-1;if(j>=0)c.splice(j,1);
      door.obstacle=null;
    }else{
      door.obstacle=makeObstacle(door);
      street.obstacles.push(door.obstacle);
      (door.room.colliders[0]??=[]).push(door.obstacle);
    }
    onChange();
    return door;
  }
  function toggle(door){return setOpen(door,!door.open)}
  function update(dt){
    for(const d of list){
      if(Math.abs(d.angle-d.target)<.002)continue;
      d.angle+=(d.target-d.angle)*(1-Math.exp(-dt*9));
      if(d.group)d.group.rotation.y=d.angle;
    }
  }
  function reset(){
    for(const d of list){d.angle=d.target=d.side*1.42;d.open=true;if(d.group)d.group.rotation.y=d.angle;
      if(d.obstacle){const i=street.obstacles.indexOf(d.obstacle);if(i>=0)street.obstacles.splice(i,1);d.obstacle=null}
    }
  }
  return {list,nearby,toggle,setOpen,update,reset};
}

function survivorMesh(ctx,room,color,accent){
  const g=new T.Group(),b=new Batch(),dark=0x2b2420,hair=0x181512;
  // Legs, torso, arms and head. Slightly turned toward the doorway, lantern in hand.
  for(const s of [-1,1]){
    b.rod([s*.085,.82,0],[s*.10,.10,.02],.075,accent,CLOTH,.062,7);
    b.box(s*.10,.055,.05,.14,.10,.25,dark,CLOTH);
  }
  b.oval(0,1.05,0,.21,.31,.14,color,CLOTH);
  b.box(0,.86,0,.38,.10,.24,accent,CLOTH);
  b.oval(0,1.43,0,.095,.115,.095,0xa77450,SKIN);
  b.oval(0,1.49,-.01,.10,.075,.10,hair,CLOTH);
  b.oval(0,1.40,.07,.035,.045,.03,0x7d563a,SKIN);
  for(const s of [-1,1]){
    b.rod([s*.20,1.24,0],[s*.27,.94,.10],.052,color,CLOTH,.043,7);
    b.rod([s*.27,.94,.10],[s*.27,.78,.17],.041,0xa77450,SKIN,.035,6);
  }
  b.rod([.27,.78,.17],[.32,.88,.28],.018,SKIN,.018,5);
  b.box(.32,.72,.28,.12,.18,.12,0xffc169,LIGHT);
  b.box(.32,.82,.28,.13,.025,.13,dark,STEEL);
  b.mesh(g,ctx.world,true);
  return g;
}

export function createSurvivors(ctx,street){
  const placed=[];
  for(const [hx,hz] of SURVIVOR_HOMES){
    let room=null,best=99;
    for(const b of street.buildings||[]){
      if(b.levels!==1)continue;
      const d=Math.hypot(b.x-hx,b.z-hz);
      if(d<best){best=d;room=b}
    }
    if(!room||best>2.5)continue;
    room.safe=true;
    const side=room.side||1;
    const x=room.infected.x+side*.25,z=room.infected.z+
      (Math.abs(room.infected.z-room.z)>1?0:.6);
    const cloth=placed.length===0?0x9e4d36:placed.length===1?0x3f6f72:0x8b6a3b;
    const accent=placed.length===0?0x4b2f2c:placed.length===1?0x294a50:0x5a4630;
    const mesh=survivorMesh(ctx,room,cloth,accent);
    mesh.position.set(x,0,z);
    mesh.rotation.y=Math.atan2(room.entry.x-x,room.entry.z-z);
    street.root.add(mesh);
    // Warm ceiling lamp so the safe house reads as occupied at night.
    const lamp=new Batch();
    lamp.box(room.x,2.55,room.z,.34,.055,.34,0xffd18a,LIGHT);
    lamp.box(room.x,2.59,room.z,.38,.02,.38,0x3b3128,STEEL);
    const lm=lamp.mesh(street.root,ctx.world,false);
    lm.position.set(0,0,0);
    placed.push({room,x,z,mesh,lamp:lm,id:room.id});
  }
  return {placed,buildings:placed.map(p=>p.room)};
}

// Timber is mounted on the two existing compound gate leaves. The centre
// remains an escape lane for the player; the siege AI attacks the panels
// from outside rather than walking through the compound's safe boundary.
export function createHomeBarricades(ctx,street,sites){
  const panels=sites.map(site=>{
    const rows=[];
    for(let i=0;i<3;i++){
      const g=new T.Group(),b=new Batch();
      for(const side of [-1,1]){
        b.box(site.gateX,.37+i*.36,site.z+side*1.03,.12,.22,.72,i===1?0x9a6843:0x765034,CLOTH);
        b.box(site.gateX,.37+i*.36,site.z+side*1.26,.15,.07,.06,0x403c31,STEEL);
      }
      b.mesh(g,ctx.world,false);g.visible=false;street.root.add(g);rows.push(g);
    }
    return {site,rows};
  });
  return {update(progress,enabled){
    for(const {site,rows} of panels){
      const b=progress.barricades[site.id],count=enabled&&b.built?Math.ceil(b.health*3/100):0;
      rows.forEach((g,i)=>{g.visible=i<count});
    }
  }};
}
