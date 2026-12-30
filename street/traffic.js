import * as T from '../vendor/three.module.min.js';
import {plate,wheelDetail,sideSeam,bodyShell} from './vehicle-detail.js?v=dz1';
import {Batch,random,PI,ROAD,RUST,CLOTH,STEEL,GLASS,LIGHT,PAINT,SKIN,EYE,WALL} from './geometry.js?v=dz6';

// These wrecks belong only to the continuous town, not the four classic maps.
// The sideways lorry closes the main carriageway; both idavazhi remain open.
export const WRECKS=[
  {id:'ration-car',kind:'car',x:-1.55,z:-60.6,yaw:.34,color:0x858779,door:-1,loot:'ammo'},
  {id:'pharmacy-car',kind:'car',x:1.65,z:-69.4,yaw:-.28,color:0x536b72,trap:-1,alarm:true},
  {id:'abandoned-auto',kind:'auto',x:-1.65,z:-75.1,yaw:.72},
  {id:'fallen-bike-a',kind:'bike',x:1.35,z:-76.1,yaw:-.74,fallen:true},
  {id:'factory-lorry',kind:'lorry',x:0,z:-83.1,yaw:PI/2-.035,loot:'petrol'},
  {id:'town-bus',kind:'bus',x:-1.9,z:-93.2,yaw:.06,loot:'battery'},
  {id:'jam-car',kind:'car',x:1.65,z:-91.0,yaw:.19,color:0xa18a69,door:1,alarm:true,trap:-1},
  {id:'fallen-bike-b',kind:'bike',x:2.15,z:-99.7,yaw:.92,fallen:true},
  {id:'hotel-car',kind:'car',x:-1.4,z:-104.2,yaw:-.49,color:0x423d36,door:1,loot:'bandage',alarm:true},
  {id:'abandoned-auto-b',kind:'auto',x:1.7,z:-110.0,yaw:-.67},
  // More abandoned jams: bus stand approach, paddy road and outer shoulder.
  {id:'busstand-car',kind:'car',x:2.55,z:-121.0,yaw:-.18,color:0x6c6a5c,loot:'petrol'},
  {id:'busstand-auto',kind:'auto',x:-2.6,z:-126.5,yaw:.42,loot:'petrol'},
  {id:'paddy-car',kind:'car',x:-18.5,z:52.9,yaw:PI/2+.05,color:0x7d7868,loot:'petrol'},
  {id:'paddy-auto',kind:'auto',x:20.0,z:51.1,yaw:PI/2-.08,loot:'petrol'},
  {id:'outer-auto',kind:'auto',x:37.2,z:-70.0,yaw:.2,loot:'petrol'}
];
export const LOOT={
  ammo:{label:'AMMO +36',amount:36},
  bandage:{label:'BANDAGE +25 HP',amount:25},
  petrol:{label:'PETROL CAN',amount:1},
  battery:{label:'TORCH BATTERY',amount:1}
};
const ALARM_TIME=5,REARM=3,HEARING=24;
const metal=0x252c29,rubber=0x211f1d;
const local=(o,x,z)=>({x:o.x+Math.cos(o.yaw)*x+Math.sin(o.yaw)*z,z:o.z-Math.sin(o.yaw)*x+Math.cos(o.yaw)*z});
const distance=(p,x,z)=>Math.hypot(p.x-x,p.z-z);
export function boxDistance(p,o){
  const x=p.x-o.x,z=p.z-o.z,c=Math.cos(o.yaw),s=Math.sin(o.yaw);
  return Math.hypot(Math.max(0,Math.abs(x*c-z*s)-o.w),Math.max(0,Math.abs(x*s+z*c)-o.d));
}
// Exact swept contact with the same oriented colliders used by navigation.
export function touchesBox(x,z,tx,tz,o,pad=.26){
  const c=Math.cos(o.yaw),s=Math.sin(o.yaw),a=(x-o.x)*c-(z-o.z)*s,b=(x-o.x)*s+(z-o.z)*c;
  const dx=(tx-x)*c-(tz-z)*s,dz=(tx-x)*s+(tz-z)*c;
  let lo=0,hi=1;
  for(const [p,d,r] of [[a,dx,o.w+pad],[b,dz,o.d+pad]]){
    if(Math.abs(d)<1e-9){if(Math.abs(p)>r)return false;continue}
    const q=(-r-p)/d,t=(r-p)/d;lo=Math.max(lo,Math.min(q,t));hi=Math.min(hi,Math.max(q,t));
    if(lo>hi)return false;
  }
  return true;
}
export function triggerAlarm(car){
  if(!car?.alarm||car.alarmLeft>0||car.rearm>0)return false;
  car.alarmLeft=ALARM_TIME;car.rearm=ALARM_TIME+REARM;car.flash=false;return true;
}

function wreckCar(color){
  const b=new Batch();
  // Hollow cabin with pillars and jagged glass fragments, not a solid window box.
  bodyShell(b,0,.58,0,1.8,.48,4.05,color);
  b.box(0,.31,0,1.56,.20,3.63,metal,RUST);
  bodyShell(b,0,.8,1.28,1.74,.16,1.35,color);
  b.box(0,.79,-1.44,1.75,.14,1.04,color,RUST,0,0,-.06);
  bodyShell(b,0,1.42,-.18,1.47,.12,2.12,color);
  b.box(0,.86,-.28,1.26,.14,1.75,metal,CLOTH);
  for(const side of [-1,1]){
    for(const z of [-1.22,1.27]){
      b.rod([side*.90,.31,z],[side*.68,.31,z],.33,rubber,RUST,.33,16);
      // Hubcap, mud on the lower sill, side mirror and a door dent.
      wheelDetail(b,side*.79,z,.33,.115);
      b.box(side*.94,.55,z,.03,.05,.18,0xb9b29c,STEEL);
    }
    b.box(side*.905,.43,0,.035,.10,3.6,0x4b3a2a,RUST);
    sideSeam(b,side*.913,.63,.72,.33,.95);sideSeam(b,side*.913,.63,-.27,.33,.88);
    b.box(side*.835,1.08,-.56,.035,.38,.65,0x283b37,GLASS,0,0,-.1);
    b.box(side*.74,1.03,.83,.08,.13,.19,color,STEEL);
    b.rod([side*.87,.99,.86],[side*.76,1.03,.83],.028,metal,STEEL,.028,6);
    b.rock(side*.915,.82,.18,.05,.16,.34,color,STEEL,0,0,.2);
    for(const z of [-1.20,.74])b.rod([side*.85,.83,z],[side*.66,1.39,z*.85],.055,color,STEEL,.055,5);
    b.box(side*.79,1.12,-.20,.075,.55,.08,color,STEEL);
    b.box(side*.89,.82,-.20,.08,.12,2.13,color,RUST);
    b.rod([side*.84,.92,.83],[side*.69,1.37,.57],.023,0x6e8e82,GLASS,.023,5);
    for(let i=0;i<4;i++){
      b.chip(side*(.82-i*.021),.95+i*.09,-1.03+i*.065,.07,.20,.13,0x587b73,GLASS,0,0,.28*i);
      b.box(side*.912,.53,-.67+i*.37,.014,.045,.19,0x6d4c3a,RUST,0,0,-.21);
    }
    b.box(side*.68,.61,2.035,.32,.19,.06,side<0?0x807869:0xd4bf91,GLASS);
    b.box(side*.69,.59,-2.04,.27,.18,.07,0x873a26,GLASS);
  }
  // Partial cracked windscreen, bent bumper and exposed radiator.
  b.box(0,1.16,.78,1.35,.53,.04,0x344c43,GLASS,-.36);
  b.box(0,1.16,-1.12,1.33,.52,.04,0x2b3e38,GLASS,.42);
  b.rod([-.54,.96,.90],[-.12,1.34,.72],.012,metal,STEEL,.012,5);
  for(const [x,y,z] of [[-.55,1.14,.82],[.46,1.22,.70],[.26,1.09,.83]])b.chip(x,y,z,.22,.27,.055,0x66867f,GLASS,.4,0,.52);
  b.box(0,.34,2.10,1.72,.16,.18,metal,RUST,0,.10,-.035);
  b.box(0,.58,2.07,.76,.22,.07,metal,RUST);
  for(let j=0;j<7;j++)b.box(-.32+j*.105,.58,2.12,.026,.20,.02,0x777465,STEEL);
  b.box(0,.38,-2.06,1.58,.13,.13,metal,RUST,0,-.05);
  plate(b,.62,2.135,.46,.14);plate(b,.62,-2.135,.46,.14);
  if(color===0x423d36){for(const side of [-1,1])for(let i=0;i<5;i++)b.box(side*.913,.55+i*.045,-.8+i*.26,.018,.14,.35,0x2a2925,RUST);}
  return {geometry:b.geometry(),w:2.05,d:4.36};
}
function lorryModel(){
  const b=new Batch();
  b.box(0,.55,0,2.38,.55,7.25,metal,STEEL);
  b.box(0,1.58,-1.05,2.40,1.76,4.85,0x8b7452,RUST);
  b.box(0,2.53,-1.05,2.46,.15,4.92,0x737c69,STEEL);
  bodyShell(b,0,1.26,2.47,2.35,1.35,2.0,0x925139);
  bodyShell(b,0,2.05,2.47,2.20,.31,1.96,0x8a846b);
  b.box(0,1.79,3.49,1.92,.43,.05,0x425a50,GLASS);
  b.box(0,1.09,3.50,1.32,.45,.06,metal,RUST);
  for(const side of [-1,1]){
    b.box(side*1.185,1.77,2.46,.05,.47,1.02,0x48615a,GLASS);
    for(let i=0;i<5;i++)b.box(side*1.215,1.60,-3+i*.90,.045,1.67,.075,0x746c53,STEEL);
    for(const z of [-2.75,-1.55,2.65]){
      b.rod([side*1.19,.51,z],[side*.98,.51,z],.51,rubber,RUST,.51,12);
      wheelDetail(b,side*1.08,z,.51,.11);
    }
    b.box(side*1.20,.35,0,.035,.14,6.4,0x4b3a2a,RUST);
    sideSeam(b,side*1.185,1.25,2.93,.66,.85);
    b.box(side*1.22,1.07,-1.05,.034,.09,4.78,0xd7b471,PAINT);
    b.box(side*.92,.76,-3.60,.30,.21,.08,0x9e3d2d,LIGHT);
    b.box(side*1.26,1.82,3.05,.10,.32,.20,0x8a846b,STEEL);
    b.rod([side*1.2,1.74,3.1],[side*1.26,1.82,3.05],.03,metal,STEEL,.03,6);
    b.box(side*.91,.96,3.51,.32,.22,.10,0xbca879,GLASS);
  }
  b.box(0,.47,3.61,2.47,.22,.22,metal,RUST,0,.09);
  plate(b,.78,3.54,.52,.15);plate(b,.66,-3.64,.52,.15);
  for(let i=0;i<6;i++)b.box(0,.92+i*.055,3.54,1.27,.022,.025,0x858679,STEEL);
  b.box(0,1.79,3.53,.075,.43,.035,0x2e342d,STEEL);
  b.rock(1.21,1.45,-.4,.05,.28,.5,0x925139,STEEL,0,0,.18);
  return {geometry:b.geometry(),w:2.66,d:7.55};
}
function doorModel(color){
  const b=new Batch();
  b.box(0,0,0,.11,.61,.93,color,STEEL);
  b.box(0,.47,0,.075,.06,.91,color,STEEL);
  for(const z of [-.43,.43])b.box(0,.24,z,.06,.48,.075,color,STEEL);
  b.chip(0,.29,-.22,.055,.30,.27,0x63817a,GLASS,0,0,.2);
  b.box(.064,.16,-.30,.035,.06,.14,metal,STEEL);
  return b.geometry();
}
function trapped(parent,world,side){
  // A cheap, seated procedural infected. Not a wave actor and never spawns.
  const body=new Batch(),head=new Batch(),arms=new Batch();
  body.box(side*.38,1.0,.17,.46,.54,.40,0x6f4939,CLOTH);
  head.oval(0,0,0,.15,.20,.15,0xbcbca3,SKIN);
  head.box(side*.13,.035,-.047,.035,.035,.047,0xddbb7e,EYE);
  head.box(side*.13,.035,.047,.035,.035,.047,0xddbb7e,EYE);
  head.box(side*.142,-.078,0,.035,.045,.105,0x382b24,SKIN);
  const headMesh=head.mesh(parent,world,false);headMesh.position.set(side*.53,1.23,.19);
  const bodyMesh=body.mesh(parent,world,false);
  for(const z of [-.12,.12]){
    arms.rod([0,0,z],[side*.25,.07,z*.85],.055,0xa9ae94,SKIN,.065,6);
    arms.bead(side*.25,.07,z*.85,.074,.074,.066,0xc4c2a4,SKIN);
  }
  const hands=arms.mesh(parent,world,false);hands.position.set(side*.48,1.11,.20);
  return {head:headMesh,body:bodyMesh,hands,side};
}
function lootMesh(parent,world,type){
  const b=new Batch();
  if(type==='ammo'){
    b.box(0,.12,0,.45,.23,.30,0x536244,STEEL);
    b.box(0,.246,0,.47,.045,.31,0xd7ae65,STEEL);
    for(let i=-1;i<=1;i++)b.box(i*.11,.13,.157,.05,.12,.015,0xd6b571,LIGHT);
  }else if(type==='bandage'){
    b.box(0,.09,0,.36,.18,.26,0xd6d2ba,CLOTH);
    b.box(0,.185,0,.21,.012,.055,0xa93b31,PAINT);b.box(0,.186,0,.055,.013,.21,0xa93b31,PAINT);
  }else{
    b.box(0,.20,0,.28,.39,.19,0xb05e35,RUST);
    b.box(0,.435,0,.22,.06,.08,metal,STEEL);b.box(0,.40,.055,.07,.07,.07,metal,STEEL);
    b.box(0,.23,.10,.15,.17,.014,0x936943,STEEL);
  }
  return b.mesh(parent,world,false);
}

export function buildTownTraffic(ctx,{sector,vehicleModel,obstacles,hard,vehicles,feature}){
  const cars=[],loot=[],props=[],modelCache=new Map(),doors=new Map(),r=random(426);
  const world=ctx.world,alarmHalo=new T.MeshBasicMaterial({color:0xffa52d}),eyeMat=new T.MeshBasicMaterial({color:0xffbc56});
  const lightGeo=new T.BoxGeometry(.30,.15,.09),sideLightGeo=new T.BoxGeometry(.06,.12,.25);
  const windowGeo=new T.PlaneGeometry(.86,.46),windowMat=new T.MeshBasicMaterial({color:0x638b80,transparent:true,opacity:.20,side:T.DoubleSide,depthWrite:false});
  function addSolid(car,x,z,w,d,yaw=0){
    const p=local(car,x,z),o={...p,w:w/2,d:d/2,yaw:car.yaw+yaw};
    obstacles.push(o);car.colliders.push(o);return o;
  }
  function model(car){
    if(car.kind==='car'){
      if(!modelCache.has(car.color))modelCache.set(car.color,wreckCar(car.color));
      return modelCache.get(car.color);
    }
    if(car.kind==='lorry'){
      if(!modelCache.has('lorry'))modelCache.set('lorry',lorryModel());
      return modelCache.get('lorry');
    }
    return vehicleModel(car.kind);
  }
  function addMesh(parent,geometry,car,material=world,shadow=true){
    const mesh=new T.Mesh(geometry,material);parent.add(mesh);
    mesh.castShadow=shadow;mesh.receiveShadow=true;
    if(shadow){mesh.userData.trafficCar=car;hard.push(mesh)}
    return mesh;
  }
  for(const spec of WRECKS){
    const car={...spec,colliders:[],alarmLeft:0,rearm:0,flash:false,trapPhase:0,bangWait:0,lights:[],hits:0,dead:false,protected:!!(spec.protected||spec.quest||spec.kind==='boat')};
    const s=sector(car.z),root=new T.Group();root.position.set(car.x,0,car.z);root.rotation.y=car.yaw;s.base.add(root);
    car.root=root;
    const a=model(car),mesh=addMesh(root,a.geometry,car);car.mesh=mesh;
    if(car.fallen){mesh.rotation.z=PI/2-.08;mesh.position.set(.5,.39,0);addSolid(car,-.12,0,2.0,a.d)}
    else addSolid(car,0,0,a.w,a.d);
    if(car.door){
      const angle=-car.door*1.12,hx=car.door*.91,hz=.62;
      const dx=hx-Math.sin(angle)*.47,dz=hz-Math.cos(angle)*.47;
      if(!doors.has(car.color))doors.set(car.color,doorModel(car.color));
      const leaf=addMesh(root,doors.get(car.color),car);leaf.position.set(dx,.85,dz);leaf.rotation.y=angle;
      addSolid(car,dx,dz,.17,.99,angle);
    }
    if(car.trap){
      car.infected=trapped(root,world,car.trap);
      const pane=addMesh(root,windowGeo,car,windowMat,false);
      pane.position.set(car.trap*.824,1.12,.20);pane.rotation.y=car.trap*PI/2;
      pane.userData.trafficCar=car;hard.push(pane);
      // Fine crack lines on the remaining side window.
      const cracks=new Batch();
      cracks.rod([car.trap*.83,.94,.56],[car.trap*.83,1.32,.12],.009,0x9aada2,GLASS,.008,4);
      cracks.rod([car.trap*.83,1.10,.37],[car.trap*.83,1.31,.53],.008,0x9aada2,GLASS,.007,4);
      cracks.mesh(root,world,false);
    }
    if(car.alarm){
      // Emissive flash geometry instead of new dynamic lights or shadow passes.
      for(const z of [-2.095,2.095])for(const side of [-1,1]){
        const m=addMesh(root,lightGeo,car,alarmHalo,false);m.position.set(side*.70,.62,z);m.visible=false;car.lights.push(m);
      }
      for(const side of [-1,1]){
        const m=addMesh(root,sideLightGeo,car,eyeMat,false);m.position.set(side*.94,.82,.63);m.visible=false;car.lights.push(m);
      }
    }
    cars.push(car);vehicles.push(car);feature('wreck-'+car.kind,car.x,car.z);
    // Shattered glass, rust debris and skid marks only appear at near-detail LOD.
    const b=s.detail;
    for(let i=0;i<9;i++){
      const p=local(car,r(-1.6,1.6),r(-1.9,1.9));b.chip(p.x,.077,p.z,.09,.035,.13,0x759489,GLASS,0,r(0,PI));
    }
    const skid=local(car,0,-2.3);b.box(skid.x,.052,skid.z,.18,.014,1.6,0x292b28,ROAD,0,car.yaw);
    // Mark the interaction point next to the car, outside its collision box.
    if(car.loot){
      const side=car.door||1;
      const positions=car.kind==='lorry'?[[1.9,0],[-1.9,0],[1.9,1.4],[-1.9,-1.4]]:[[side*1.75,-.8],[side*1.9,-1.15],[-side*1.65,0],[0,2.85],[0,-2.85]];
      const spot=positions.map(([x,z])=>({point:local(car,x,z),x,z})).find(({point:p})=>Math.abs(p.x)<5.8&&
        !obstacles.some(o=>boxDistance(p,o)<.46));
      if(spot){
        const p=spot.point,m=lootMesh(root,world,car.loot);
        if(car.kind==='lorry')m.position.set(Math.sign(spot.x)*1.27,.67,spot.z);
        else m.position.set(Math.sign(spot.x||side)*.57,.83,Math.max(-.9,Math.min(.5,spot.z)));
        loot.push({type:car.loot,car,point:p,mesh:m,taken:false});feature('vehicle-loot-'+car.loot,p.x,p.z);
      }
    }
  }

  // Add density along the shopfronts and junction, without blocking the two
  // continuous side lanes. Large props get collision; tiny debris stays flat.
  function prop(kind,x,z,yaw=0,side=1){
    const b=sector(z).detail,large=(w,d)=>obstacles.push({x,z,w:w/2,d:d/2,yaw});
    if(kind==='crate'){
      b.box(x,.29,z,.65,.56,.54,0x6e573b,CLOTH,0,yaw);b.box(x,.59,z,.69,.07,.58,0x827255,CLOTH,0,yaw);
      large(.69,.58);
    }else if(kind==='sack'){
      b.oval(x,.26,z,.34,.32,.31,0x9a8a66,CLOTH,0,yaw,.16);large(.68,.62);
    }else if(kind==='bag'){
      b.box(x,.23,z,.45,.43,.30,0x554c3f,CLOTH,0,yaw,.14);b.box(x,.46,z,.20,.09,.07,metal,CLOTH,0,yaw);large(.48,.36);
    }else if(kind==='cone'){
      b.rod([x,.07,z],[x,.49,z],.19,0xc67c43,PAINT,.025,8);
      b.box(x,.05,z,.48,.08,.48,metal,RUST,0,yaw);b.rod([x,.23,z],[x,.30,z],.12,0xd6c8a0,PAINT,.09,8);large(.48,.48);
    }else if(kind==='fallen-sign'){
      b.box(x,.09,z,.92,.075,.49,0x9eaea1,STEEL,0,yaw,.08);
      b.box(x,.138,z,.55,.015,.13,0x824d33,PAINT,0,yaw);// Flat signboard is below boot height: safely step over it.
    }else if(kind==='tea-glass'){
      b.rod([x,.05,z],[x,.17,z],.045,0x76928a,GLASS,.061,8);b.rod([x,.055,z],[x,.09,z],.04,0xa1774b,GLASS,.045,8);
    }else if(kind==='newspaper'){
      b.box(x,.056,z,.32,.018,.44,0xa8a492,CLOTH,0,yaw);
      for(let j=0;j<4;j++)b.box(x,.067,z-.13+j*.075,.24,.006,.015,0x5c5d52,PAINT,0,yaw);
    }else if(kind==='poster'){
      b.box(x,1.45,z,.035,.67,.43,0xbfa56f,PAINT);
      b.box(x-side*.023,1.61,z,.02,.13,.32,0x893e33,PAINT);
      for(let j=0;j<3;j++)b.box(x-side*.025,1.38+j*.063,z,.017,.021,.27,0x565d4d,PAINT);
    }
    props.push({kind,x,z});feature('town-'+kind,x,z);
  }
  for(const side of [-1,1])for(const z of [-63,-73,-94,-104]){
    prop('poster',side*6.12,z+2.65,0,side);
    prop('crate',side*5.67,z-2.68,.15*side);
    prop('sack',side*6.0,z+2.18,-.13);
    prop('newspaper',side*4.15,z+1.2,r(0,PI));
    prop('tea-glass',side*5.6,z+1.9);
  }
  for(const [kind,x,z,yaw] of [
    ['cone',4.7,-82.0,.2],['cone',-4.4,-84.7,-.2],['fallen-sign',-5.4,-86.1,.8],
    ['bag',5.35,-89.2,-.5],['bag',-5.7,-76.5,.3],['crate',-13.4,-90.5,.5],
    ['newspaper',3.8,-81.3,.5],['newspaper',-3.6,-86.2,1.7],['tea-glass',4.2,-109,.5]
  ])prop(kind,x,z,yaw);

  const active=[];
  function reset(){
    active.length=0;
    for(const car of cars){
      car.alarmLeft=car.rearm=car.trapPhase=car.bangWait=0;car.flash=false;car.field=null;car.hits=0;car.dead=false;
      for(const m of car.lights)m.visible=false;
      if(car.infected){car.infected.hands.position.x=car.trap*.48;car.infected.head.rotation.z=0}
    }
    for(const item of loot){item.taken=false;item.mesh.visible=true}
  }
  // Three shots to any ordinary wreck. Protected boat/quest vehicles never break.
  function damage(car){ 
    if(!car||car.dead||car.protected)return false;
    car.hits=(car.hits||0)+1;
    if(car.hits<3)return false;
    car.dead=true;return true;
  }
  function activate(car,p){
    if(!triggerAlarm(car))return false;
    // Choose a free, reachable approach on this side of the wreck, not its solid centre.
    const pts=[[1.65,0],[-1.65,0],[0,2.85],[0,-2.85],[2.15,1],[-2.15,-1]]
      .map(([x,z])=>local(car,x,z)).filter(q=>!obstacles.some(o=>boxDistance(q,o)<.36))
      .sort((a,b)=>distance(p,a.x,a.z)-distance(p,b.x,b.z));
    car.point=pts[0]||null;car.field=null;active.push(car);return true;
  }
  function bump(x,z,tx,tz,p){
    for(const car of cars)if(car.alarm&&car.colliders.some(o=>touchesBox(x,z,tx,tz,o)))activate(car,p);
  }
  let infectedVisible=true;
  function setInfectedVisible(on){
    if(infectedVisible===on)return;
    infectedVisible=on;
    for(const car of cars)if(car.infected){
      const {head,body,hands}=car.infected;
      head.visible=body.visible=hands.visible=on;
    }
  }
  function update(dt,p,sound,threats=true){
    setInfectedVisible(threats);
    let warning=null;
    for(const car of cars){
      car.rearm=Math.max(0,car.rearm-dt);
      const d=distance(p,car.x,car.z);
      if(car.alarmLeft>0){
        car.alarmLeft=Math.max(0,car.alarmLeft-dt);
        const flash=car.alarmLeft>0&&Math.floor((ALARM_TIME-car.alarmLeft)*4)%2===0;
        if(flash!==car.flash){
          car.flash=flash;for(const m of car.lights)m.visible=flash;
          if(flash&&d<HEARING)sound?.trafficAlarm(d);
        }
        if(car.alarmLeft>0)warning=threats?'⚠ CAR ALARM · INFECTED ATTRACTED':'⚠ CAR ALARM';
      }
      if(threats&&car.infected&&d<4.3){
        car.trapPhase+=dt;
        const hit=Math.pow(Math.max(0,Math.sin(car.trapPhase*9)),6);
        car.infected.hands.position.x=car.trap*(.48+hit*.13);
        car.infected.head.rotation.z=car.trap*hit*.14;
        if((car.bangWait-=dt)<=0){sound?.trafficBang(d);car.bangWait=.72}
        warning=warning||'⚠ TRAPPED INFECTED';
      }
    }
    for(let i=active.length-1;i>=0;i--)if(active[i].alarmLeft<=0){
      active[i].field=null;active.splice(i,1);
    }
    return warning;
  }
  function lure(p){
    if(!infectedVisible)return null;
    let best=null,dist=HEARING;
    for(const car of active){
      const d=distance(p,car.x,car.z);
      if(car.point&&d<dist){dist=d;best=car}
    }
    return best;
  }
  function nearestLoot(p,clear){
    let best=null,d=1.7;
    for(const item of loot){
      if(item.taken)continue;
      const n=distance(p,item.point.x,item.point.z);
      if(n<d&&clear(p.x,p.z,item.point.x,item.point.z)){best=item;d=n}
    }
    return best;
  }
  function collect(item){
    if(!loot.includes(item)||item.taken)return null;
    item.taken=true;item.mesh.visible=false;return item.type;
  }
  return {cars,loot,props,active,reset,activate,damage,bump,update,lure,setInfectedVisible,nearestLoot,collect};
}
