import * as T from '../vendor/three.module.min.js';
import {buildTownTraffic} from './traffic.js?v=dz59';
import {buildWorldHazards} from './hazards.js?v=dz57';
import {plate,wheelDetail,sideSeam,jeepGeometry,bodyShell,sideLabel} from './vehicle-detail.js?v=dz1';
import {Batch,random,PI,WALL,ROAD,BRICK,RUST,CLOTH,STEEL,GLASS,LIGHT,PAINT} from './geometry.js?v=dz6';
import {dressBus,dressTown,dressVillage} from './dressing.js?v=dz1';
import {lodVisibility,LOD_NEAR} from './lod.js?v=dz1';

import {WORLD_BOUNDS,WORLD_ZONES,worldZoneAt,PAVED_ROADS,SIDE_PATHS,contains,CANAL_Z} from './world-layout.js?v=dz57';
export const OPEN_WORLD={id:'openworld',name:'Kerala Open World',ml:'കേരളം',note:'Village · Town · Paddy road · 96 × 260 m · Unranked',bounds:WORLD_BOUNDS,mods:{move:1,fog:.9,rain:1.1,frog:.7}};
export const OPEN_WORLD_ZONES=WORLD_ZONES;
export const zoneAt=worldZoneAt;
export {PAVED_ROADS,SIDE_PATHS};
const CANAL_D=3.4,LANE=21;
export function surfaceGrip(x,z){return PAVED_ROADS.some(r=>contains(r,x,z))?1:.73}

const C={mud:0x79533c,road:0x444943,verge:0x51593b,wall:0xb09c80,laterite:0x80533d,roof:0x9a442d,
  cream:0xab9f7b,wood:0x604334,dark:0x29302b,glass:0x415955,green:0x40674a};
const SECTOR=20;
export function buildOpenWorld(ctx,{group,signBoard,coconut,banana,lampPost,finish}){
  const {scene,world}=ctx,{bounds}=OPEN_WORLD,r=random(9127),root=group(scene);
  root.visible=false;
  const obstacles=[],hard=[],glass=[],lamps=[],sectors=[],features=[],treeSpots=[],vehicles=[];
  let instanceTrees=0;
  for(let z=bounds.zMax;z>bounds.zMin;z-=SECTOR){
    const hi=z,lo=Math.max(bounds.zMin,z-SECTOR),base=group(root),near=group(base),signs=group(base);
    sectors.push({lo,hi,z:(lo+hi)/2,base,near,signs,ground:new Batch(),mass:new Batch(),detail:new Batch(),palms:[],bananas:[]});
  }
  const sector=z=>sectors[Math.min(sectors.length-1,Math.max(0,Math.floor((bounds.zMax-z)/SECTOR)))];
  const mass=z=>sector(z).mass,detail=z=>sector(z).detail;
  const solid=(x,z,w,d,yaw=0,stepOver=false)=>obstacles.push({x,z,w:w/2,d:d/2,yaw,stepOver});
  function block(x,z,w,d,h,color=C.wall,mat=WALL,yaw=0,y=0){
    mass(z).box(x,y+h/2,z,w,h,d,color,mat,0,yaw);solid(x,z,w,d,yaw);
  }
  function post(x,z,h,radius=.10,color=C.wood,mat=CLOTH){
    mass(z).rod([x,0,z],[x,h,z],radius,color,mat,radius*.8,7);
    solid(x,z,radius*2,radius*2);
  }
  function feature(id,x,z){features.push({id,x,z,zone:zoneAt(x,z)?.id})}
  function sign(text,sub,x,y,z,w,h,yaw=0,style={}){
    return signBoard(sector(z).signs,text,sub,x,y,z,w,h,yaw,style);
  }
  function tree(kind,x,z,scale=1){
    const s=sector(z),spot={x,z,scale,yaw:r(0,PI*2)};
    (kind==='palm'?s.palms:s.bananas).push(spot);
    const width=(kind==='palm'?.38:.24)*scale;
    solid(x,z,width,width);treeSpots.push({kind,x,z});
  }
  // A few shops get pasted notices, same idea as the town traffic posters.
  function poster(x,z,yaw,side=1){
    const b=sector(z).detail,c=[[0xbfa56f,0x893e33],[0xd9d0b0,0x2f5c46],[0xc9b282,0x7a4b2e]][Math.floor(r(0,3))];
    b.box(x,1.55,z,.035,.62,.44,c[0],PAINT,0,yaw);
    b.box(x-side*.02,1.70,z,.02,.14,.33,c[1],PAINT,0,yaw);
    for(let j=0;j<3;j++)b.box(x-side*.022,1.47+j*.07,z,.017,.022,.28,0x565d4d,PAINT,0,yaw);
  }
  function roadPiece(batch,R,lo,hi,y,h,color,mat){
    const a=Math.max(lo,R.zMin),b=Math.min(hi,R.zMax);
    if(b>a)batch.box(R.x,y+h/2,(a+b)/2,R.w,h,b-a,color,mat);
  }

  // Ground and surfaces are baked by 20 m sector. The canal really interrupts
  // the terrain; only the three bridge decks cross its collidable water.
  const canalLo=CANAL_Z-CANAL_D/2,canalHi=CANAL_Z+CANAL_D/2;
  for(const s of sectors){
    const ground=s.ground;
    for(const [lo,hi] of [[bounds.zMin,canalLo],[canalHi,bounds.zMax]]){
      const a=Math.max(s.lo,lo),b=Math.min(s.hi,hi);
      if(b<=a)continue;
      ground.box(0,-.16,(a+b)/2,128,.27,b-a,C.verge,ROAD);
      SIDE_PATHS.forEach((path,i)=>roadPiece(ground,path,a,b,-.034+i*.00045,.038,C.mud,ROAD));
      PAVED_ROADS.forEach((road,i)=>roadPiece(ground,road,a,b,.008+i*.00055,.034,C.road,ROAD));
    }
    for(let z=s.lo+1.6;z<s.hi;z+=3.8){
      if(Math.abs(z-CANAL_Z)<3||zoneAt(0,z)?.id==='village')continue;
      ground.box(0,.045,z,.095,.008,1.55,0x9b926b,PAINT);
      ground.box(-3.6,.043,z,.08,.008,2.5,0x8d8870,PAINT);
      ground.box(3.6,.043,z,.08,.008,2.5,0x8d8870,PAINT);
    }
    // A few wet patches and grass tufts, never extra colliders in walkways.
    for(let i=0;i<16;i++){
      const x=r(-47,47),z=r(s.lo+.3,s.hi-.3);
      if(Math.abs(z-CANAL_Z)<2||PAVED_ROADS.some(a=>contains(a,x,z)))continue;
      if(i%3===0)ground.box(x,-.012,z,r(.6,1.8),.015,r(.5,1.2),0x554b3b,GLASS,0,r(0,PI));
      else if(!SIDE_PATHS.some(a=>contains(a,x,z)))for(let j=0;j<3;j++){
        const gx=x+j*.09,h=r(.16,.33);
        s.detail.rod([gx,0,z],[gx+r(-.14,.14),h,z+r(-.13,.13)],.025,0x3c5c35,CLOTH,.006,4);
      }
    }
  }
  mass(CANAL_Z).box(0,-.23,CANAL_Z,128,.06,CANAL_D,0x223e38,GLASS);
  const openings=[[-41.9,-38.1],[-22.7,-19.3],[-3.8,3.8],[19.3,22.7],[38.1,41.9]];
  let left=bounds.xMin;
  for(const [lo,hi] of [...openings,[bounds.xMax,bounds.xMax]]){
    if(lo>left){
      const x=(left+lo)/2,w=lo-left;
      solid(x,CANAL_Z,w,CANAL_D);
      for(const z of [canalLo,canalHi])mass(z).box(x,-.06,z,w,.43,.24,C.laterite,BRICK);
    }
    left=hi;
  }
  for(const [lo,hi] of openings){
    const x=(lo+hi)/2,w=hi-lo,b=mass(CANAL_Z);
    b.box(x,-.07,CANAL_Z,w,.24,4.4,0x77776b,WALL);
    b.box(x,.062,CANAL_Z,w-.12,.025,4.35,C.road,ROAD);
    for(const e of [lo+.14,hi-.14]){
      block(e,CANAL_Z,.17,4.4,.5,C.laterite,BRICK);
      for(const z of [CANAL_Z-1.86,CANAL_Z+1.86])block(e,z,.34,.34,.85,C.cream,WALL);
    }
  }
  feature('thodu',0,CANAL_Z);feature('main-bridge',0,CANAL_Z);
  feature('west-bridge',-LANE,CANAL_Z);feature('east-bridge',LANE,CANAL_Z);

  function roof(x,z,w,d,y,color=C.roof){
    const b=mass(z),half=w/2,h=1.03,len=Math.hypot(half,h),angle=Math.atan2(h,half);
    for(const s of [-1,1]){
      b.box(x+s*half/2,y+h/2,z,len,.12,d,color,WALL,0,0,-s*angle);
      b.box(x+s*(half+.02),y,z,.13,.16,d,C.wood,CLOTH);
      for(let zz=z-d/2+.2;zz<z+d/2;zz+=.47)detail(z).rod([x,y+h+.07,zz],[x+s*half,y+.09,zz],.032,0x813e2e,CLOTH,.026,5);
    }
    b.rod([x,y+h+.09,z-d/2],[x,y+h+.09,z+d/2],.105,0x662d25,CLOTH,.105,7);
    for(const k of [-1,1]){
      const zz=z+k*(d/2-.1);
      b.box(x,y+.28,zz,w*.73,.56,.11,color,WALL);
      b.box(x,y+.7,zz,w*.37,.44,.11,color,WALL);
    }
  }
  function facade(x,z,w,d,h,side,color){
    const b=mass(z),f=detail(z),fx=x-side*(w/2+.021);
    b.box(fx,h*.45,z,.052,1.7,.92,C.wood,CLOTH);
    for(const dz of [-d*.30,d*.30]){
      b.box(fx,1.55,z+dz,.07,.7,.88,C.glass,GLASS);
      f.box(fx-side*.045,1.55,z+dz,.035,.74,.05,C.wood,CLOTH);
      f.box(fx-side*.043,1.55,z+dz,.04,.045,.92,C.wood,CLOTH);
      f.box(fx-side*.06,1.16,z+dz,.15,.09,1.05,C.cream,WALL);
    }
    b.box(x,h-.19,z,w+.06,.18,d+.06,color,WALL);
    b.box(x,.17,z,w+.09,.25,d+.09,0x7d7060,WALL);
  }
  function house(x,z,side,w=6.5,d=5.5,color=C.wall){
    const h=2.75,b=mass(z);block(x,z,w,d,h,color,WALL);
    facade(x,z,w,d,h,side,0xd9c8a3);
    roof(x,z,w+.95,d+.9,h+.07);
    const rear=x+side*(w/2+.04);
    for(const dz of [-d*.28,d*.28]){
      b.box(rear,1.45,z+dz,.08,.78,.93,C.glass,GLASS);
      detail(z).box(rear,1.45,z+dz,.12,.055,1.02,C.wood,CLOTH);
    }
    b.box(rear,.95,z,.07,1.8,.7,C.wood,CLOTH);
    for(const sign of [-1,1])for(const dx of [-w*.24,w*.24]){
      b.box(x+dx,1.45,z+sign*(d/2+.035),.84,.7,.07,C.glass,GLASS);
      detail(z).box(x+dx,1.45,z+sign*(d/2+.055),.055,.76,.09,C.wood,CLOTH);
    }
    const fx=x-side*(w/2+.52);
    b.box(fx,.05,z,1.15,.12,d+.25,0x9b8f77,WALL);
    b.box(fx,2.25,z,1.35,.10,d+.35,C.roof,WALL,0,0,-side*.14);
    for(const dz of [-d/2+.2,d/2-.2])post(fx,z+dz,2.25,.085,0x77634f,WALL);
    feature('house',x,z);
  }
  function compound(side,z,color){
    const inner=side*6.2,outer=side*18.6,x=(inner+outer)/2,w=Math.abs(outer-inner),d=15.3,gate=2.8,th=.20;
    for(const wz of [z-d/2,z+d/2])block(x,wz,w,th,1.02,C.laterite,BRICK);
    for(const wx of [inner,outer]){
      const length=(d-gate)/2;
      for(const sign of [-1,1]){
        const zz=z+sign*(gate/2+length/2);
        block(wx,zz,th,length,1.02,C.laterite,BRICK);
        block(wx,z+sign*(gate/2+.14),.36,.38,1.45,C.cream,WALL);
        // Open gate leaf points into the compound, away from the opening.
        const dir=wx===inner?side:-side,gx=wx+dir*.64,gz=z+sign*(gate/2+.10);
        block(gx,gz,1.15,.06,1.1,0x34584d,STEEL);
        for(let j=0;j<5;j++)detail(z).box(gx-dir*.45+j*.22,.6,gz,.045,1.12,.07,0x3f7460,STEEL);
      }
    }
    // The open gate-to-gate lane goes past, not through, the house.
    sector(z).ground.box(x,.015,z,w+.8,.025,2.0,C.mud,ROAD);
    house(x,z+3.35,side,6.3,5.5,color);
    tree('palm',x+side*4.2,z-5.35,.92);
    tree('banana',x-side*3.8,z+5.9,.8);
    feature('compound-gate',inner,z);feature('compound-gate',outer,z);
  }
  compound(-1,-17,0xb8a887);compound(1,-17,0xa6a692);
  compound(-1,-43,0xa8a192);compound(1,-43,0xc5ac87);
  house(-26,-4,-1,5.3,5.6,0xaaa487);
  house(26,-45,1,5.7,5.6,0xb4a180);

  // Village tea shop, open-looking verandah with solid counter and posts.
  function shop(x,z,w,d,h,side,color,word,english,roofed=false){
    block(x,z,w,d,h,color,WALL);
    const b=mass(z),f=detail(z),fx=x-side*(w/2+.04);
    b.box(fx,1.05,z,.075,1.95,d*.67,0x3c4238,RUST);
    b.box(fx,2.10,z,.13,.16,d*.86,C.cream,WALL);
    const awningX=fx-side*.62;
    b.box(awningX,2.45,z,1.50,.11,d+.26,roofed?C.roof:0x65695e,STEEL,0,0,-side*.1);
    for(const dz of [-d/2+.18,d/2-.18])post(awningX,z+dz,2.45,.065,C.wood,RUST);
    for(let j=0;j<9;j++)f.box(fx-side*.043,.24+j*.205,z,.03,.035,d*.65,0x6d6a58,RUST);
    if(roofed)roof(x,z,w+.68,d+.7,h+.06);
    else b.box(x,h+.08,z,w+.24,.16,d+.22,C.cream,WALL);
    sign(word,english,fx-side*.15,h-.3,z,Math.min(d-.32,4.9),.64,-side*PI/2,{bg:'#dbd1a7',ink:'#3e5944',border:'#51452f'});
    // A pasted notice on the side wall adds a lived-in detail at close range.
    poster(fx-side*.07,z+d*.33,-side*PI/2,side);
    feature(english.toLowerCase().replace(/ /g,'-'),x,z);
    return fx;
  }
  const teaFront=shop(-8.3,-6.2,5.3,6.4,2.9,-1,0x8e7255,'ചായക്കട','CHAYAKKADA',true);
  block(teaFront+.49,-6.2,.55,2.55,.95,0x78573a,CLOTH);
  block(-5.4,-9.1,.45,1.5,.45,0x77644b,CLOTH);
  // Laterite well and pulley. A circular-looking rim, with a solid footprint.
  {
    const x=10,z=-4,b=mass(z);
    for(let i=0;i<14;i++){
      const a=i*PI*2/14;b.box(x+Math.cos(a)*.78,.39,z+Math.sin(a)*.78,.40,.78,.28,C.laterite,BRICK,0,-a);
      b.box(x+Math.cos(a)*.78,.83,z+Math.sin(a)*.78,.42,.13,.32,C.cream,WALL,0,-a);
    }
    b.rod([x,0,z],[x,.09,z],.75,0x28413e,GLASS,.75,14);solid(x,z,1.86,1.86);
    for(const s of [-1,1])post(x+s*1.05,z,2.7,.09,C.wood);
    b.box(x,2.75,z,2.85,.12,1.8,C.roof,WALL,0,0,.09);
    b.rod([x,2.45,z],[x,.94,z],.028,0x988566,CLOTH,.028,6);
    feature('well',x,z);
  }
  sign('ഗ്രാമം','VILLAGE',-3.7,2.55,4,2.45,.6,0);
  post(-4.85,4,2.85,.075);
  for(const [x,z,kind] of [[-28,-11,'palm'],[27,-13,'palm'],[-26,-39,'palm'],[27,-24,'banana'],[28,-5,'palm'],[-27,-51,'banana'],[-9,-27,'banana'],[9,-27,'palm'],[-27,-18,'banana'],[27,-50,'palm'],[-28,5,'palm'],[15,4,'banana']])tree(kind,x,z,r(.85,1.15));

  // Town: roadside shop row with distinct Malayalam fasciae and side alleys.
  const shopRows=[
    [-1,-63,'റേഷൻ കട','RATION SHOP',0xb4a17b], [1,-63,'ബേക്കറി','BAKERY',0xa98062],
    [-1,-73,'ലോട്ടറി','LOTTERY STALL',0x879b8a], [1,-73,'മെഡിക്കൽ സ്റ്റോർ','MEDICAL STORE',0xa8b5a3],
    [-1,-94,'വർക്ക്‌ഷോപ്പ്','WORKSHOP',0x867666], [1,-94,'പലചരക്ക്','GROCERY',0xb39b6d],
    [-1,-104,'ഹോട്ടൽ','HOTEL',0xa68069], [1,-104,'സ്റ്റേഷനറി','STATIONERY',0x868f86]
  ];
  for(const [side,z,ml,en,color] of shopRows)shop(side*9.2,z,6.1,7.2,3.05,side,color,ml,en);
  // Visible workshop forecourt, closed shopfront and safe clearance to the road.
  block(-13,-94,1.55,2.5,.68,0x565f57,STEEL);
  detail(-94).rod([-13,.75,-95],[-13,.75,-93],.06,0x8b7d6b,RUST,.06,6);
  for(const side of [-1,1])for(const z of [-67,-99]){
    house(side*26,z,side,5.5,6.5,0xa49b87);
    tree('palm',side*29,z+4.5,.88);
  }
  // Crossroad signs / footpath curb strips and painted pedestrian crossing.
  const junction=sector(-83).ground;
  for(let i=-4;i<=4;i++)junction.box(i*.75,.047,-78.9,.43,.008,2.35,0xb0a795,PAINT);
  for(const side of [-1,1])for(const z of [-63,-73,-94,-104])
    sector(z).ground.box(side*4.85,.045,z,1.75,.07,7.2,0x777970,WALL);
  sign('പട്ടണം','TOWN JUNCTION',-5,3.05,-55.6,3.7,.79,0);post(-6.55,-55.6,3.4,.085);
  sign('ബസ് സ്റ്റാൻഡ്','KSRTC · STRAIGHT AHEAD',5.5,3.12,-85,4.3,.76,0);post(7.3,-85,3.5,.085);
  feature('junction',0,-83);
  // Electric transformer set behind an open perimeter, away from main lane.
  {
    const x=16.8,z=-88,b=mass(z);
    for(const dx of [-1.25,1.25])post(x+dx,z,5.1,.16,0x8b8b7a,WALL);
    b.box(x,3.8,z,3.1,.18,1.2,C.dark,STEEL);
    b.box(x,3.35,z,1.5,1.1,1.15,0x586c63,STEEL);
    for(let j=0;j<7;j++)b.box(x-.69+j*.23,3.33,z+.61,.07,.95,.15,0x3f514b,STEEL);
    for(const dx of [-.5,0,.5])b.rod([x+dx,3.84,z],[x+dx,4.32,z],.085,0x886a4b,RUST,.07,7);
    block(x,z,2.8,1.85,.55,0x676651,WALL);
    feature('transformer',x,z);
  }
  // Two nearest street lamps drive the game's existing flicker and shadow
  // shaders; the rest are geometry, not another set of shadow-casting lights.
  for(let nominal=1,i=0;nominal>=-158;nominal-=14.6,i++){
    const z=Math.abs(nominal+43)<1?nominal+2:nominal;
    const x=i%2?5.05:-5.05,h=3.85,b=mass(z);
    lampPost(b,x,h,z,0xffe1ac,0x777b72);solid(x,z,.16,.16);lamps.push([x,h,z]);
    b.rod([x,3.05,z],[x+(x<0?.7:-.7),3.05,z],.06,0x494c45,STEEL,.06,6);
    if(i%2===0&&z-29.2>=-160)b.rod([x,3.28,z],[x,3.28,z-29.2],.018,0x353b36,STEEL,.018,4);
  }

  // Bus terminal: open waiting hall, ticket booth and sheltered tea stall.
  const terminalZ=-164.8,terminalW=43,terminalD=9.0,t=mass(terminalZ);
  block(0,terminalZ-terminalD/2,terminalW,.24,3.15,0x9c9d8d,WALL);
  for(const x of [-terminalW/2,terminalW/2])block(x,terminalZ,.24,terminalD,3.15,0xa5a292,WALL);
  t.box(0,3.43,terminalZ,terminalW+.65,.32,terminalD+1.3,0x747e73,WALL);
  t.box(0,3.10,terminalZ+terminalD/2+.32,terminalW+.4,.52,.28,0xa53c2b,PAINT);
  t.box(0,2.81,terminalZ+terminalD/2+.45,terminalW+.36,.13,.22,0xd9b248,PAINT);
  for(const x of [-20,-13,-6.5,6.5,13,20])post(x,terminalZ+terminalD/2+.15,3.25,.17,0xa0a494,WALL);
  sign('കെ.എസ്.ആർ.ടി.സി ബസ് സ്റ്റാൻഡ്','KSRTC BUS STAND',0,3.18,terminalZ+terminalD/2+.50,8.6,.88,0,{bg:'#ded2ac',ink:'#9c3627',border:'#72503b'});
  // Ticket counter, queue rails, benches, no wall across the hall entrance.
  block(-13.8,-165.9,5.8,3.7,2.58,0x9c8f78,WALL);
  t.box(-13.8,1.65,-164.02,2.02,.76,.05,0x253e37,GLASS);
  t.box(-13.8,1.05,-163.77,2.45,.14,.6,0x7b674f,WALL);
  sign('ടിക്കറ്റ് കൗണ്ടർ','TICKET COUNTER',-13.8,2.31,-164.0,3.6,.54,0);
  for(const x of [-8,-3,3,8]){
    block(x,-166.0,2.85,.55,.48,0x67634c,CLOTH);
    mass(-166).box(x,.81,-166.24,2.85,.60,.11,0x5b5b4d,STEEL);
  }
  sign('കാത്തിരിപ്പ് കേന്ദ്രം','WAITING AREA',0,2.64,-168.5,4.3,.6,0);
  block(15.8,-165.8,5.35,3.5,2.55,0x896c4e,WALL);
  t.box(15.8,1.45,-164.0,3.6,.92,.06,0x394a3a,GLASS);
  sign('ചായ','TEA STALL',15.8,2.32,-163.99,3.7,.53,0,{bg:'#ddd0aa',ink:'#9d4b32'});
  block(15.8,-163.56,3.8,.45,.95,0x7c5b3a,CLOTH);
  feature('terminal',0,-164.8);feature('ticket-counter',-13.8,-165.9);feature('waiting-area',0,-165);feature('tea-stall',15.8,-165.8);
  const yard=sector(-141).ground;
  for(const x of [-20,-14,-8,8,14,20])for(const z of [-139,-152]){
    yard.box(x,.045,z, .10,.012,10.4,0xc6b685,PAINT);
    yard.box(x+2.7,.045,z,.1,.012,10.4,0xc6b685,PAINT);
  }
  sign('ബസ് സ്റ്റാൻഡ്','BUS STAND',-5.85,3.06,-116.2,4.2,.78,0);post(-7.6,-116.2,3.45,.085);
  for(const x of [-27,27])for(const z of [-122,-139,-156])tree('palm',x,z,r(.8,1.08));

  // Reusable procedural vehicle meshes. Shared paint/material and geometry
  // mean only transforms vary; the matching rotated footprint is always solid.
  const vehicleModels=new Map();
  function vehicleModel(kind){
    if(vehicleModels.has(kind))return vehicleModels.get(kind);
    const b=new Batch(),wheel=(x,z,r=.32)=>{
      b.rod([x-.12,r,z],[x+.12,r,z],r,0x202322,RUST,r,16);
      wheelDetail(b,x,z,r,.12);
      // Hubcap and a mud flap behind each wheel.
      const side=Math.sign(x)||1;

      b.box(x+side*.11,r*.62,z-r*.9,r*.16,r*.9,.04,0x2f2a22,CLOTH);
    };
    let w,d;
    if(kind==='bus'){
      w=2.55;d=8.5;
      bodyShell(b,0,1.67,0,w,1.80,d,0xa9412e);bodyShell(b,0,.92,0,w+.03,.66,d,0xd5a94a);
      bodyShell(b,0,2.62,0,w-.05,.21,d+.04,0xd5ba76);
      for(const s of [-1,1]){
        for(let j=0;j<7;j++){
          const z=-3.48+j*1.08;
          b.box(s*(w/2+.014),1.98,z,.035,.82,.91,0x263d38,GLASS);
          b.box(s*(w/2+.028),1.51,z,.04,.09,.99,0xd8b052,STEEL);
        }
        for(const z of [-2.83,2.62]){
          wheel(s*1.15,z,.52);b.box(s*1.25,1.04,z,.035,.07,1.10,0x302d26,RUST);
        }
        b.box(s*1.29,1.31,0,.022,.23,8.2,0xe3c263,PAINT);
        sideLabel(b,s*1.306,1.31,0,'KSRTC',.038,0x8e3023);
        b.box(s*1.29,.81,-.4,.028,.045,7.25,0x61472d,RUST);
        sideSeam(b,s*1.29,1.05,3.24,.67,.88);
        sideSeam(b,s*1.29,1.05,-.52,.49,1.00);
      }
      b.box(0,1.98,d/2+.02,2.05,.86,.06,0x41574d,GLASS);
      b.box(0,2.48,d/2+.04,1.56,.18,.065,0xa09160,LIGHT);
      b.box(0,.42,0,w+.06,.14,d*.96,0x4b3a2a,RUST);
      plate(b,.74,d/2+.09,.58,.15);plate(b,.74,-d/2-.08,.58,.15);
      b.box(0,.99,d/2+.045,.88,.34,.055,0x30342a,RUST);
      for(let i=0;i<6;i++)b.box(0,.86+i*.045,d/2+.08,.8,.014,.02,0x797c6e,STEEL);
      b.box(0,1.98,d/2+.065,.065,.86,.025,0x34362c,STEEL);
      b.rod([-.68,1.61,d/2+.07],[-.30,2.13,d/2+.07],.015,0x222822,STEEL,.015,5);
      b.rod([.68,1.61,d/2+.07],[.30,2.13,d/2+.07],.015,0x222822,STEEL,.015,5);
      b.rock(w/2+.015,1.25,-2.2,.05,.44,.95,0xa9412e,STEEL,0,0,.14);
      for(const s of [-1,1]){
        b.box(s*1.36,1.98,3.25,.12,.34,.22,0x2b2f2c,STEEL);
        b.rod([s*1.27,1.92,3.2],[s*1.36,1.98,3.25],.03,0x494c45,STEEL,.03,6);
      }
      b.box(0,1.97,-d/2-.02,2.05,.78,.055,0x33453f,GLASS);
      for(const s of [-1,1]){
        b.box(s*.89,.77,d/2+.045,.32,.24,.08,0xd4bb86,LIGHT);
        b.box(s*.94,.8,-d/2-.045,.19,.25,.07,0xb34931,LIGHT);
      }
    }else if(kind==='auto'){
      w=1.1;d=2.0;b.box(0,.48,-.20,w,.53,1.55,0x302e27,STEEL);bodyShell(b,0,.67,.51,.88,.49,.68,0xd1ad42);
      b.box(0,.74,-.35,.98,.20,1.07,0xbda042,STEEL);
      bodyShell(b,0,1.52,-.19,w,.18,1.54,0x292e29,CLOTH);
      b.box(0,1.34,-.79,w,.34,.10,0x292e29,CLOTH);
      b.box(0,.87,-.45,.88,.13,.48,0x414238,CLOTH);
      b.box(0,1.06,-.68,.88,.34,.14,0x383a31,CLOTH);
      b.box(0,.99,.54,.96,.56,.12,0x344b41,GLASS);
      b.box(0,.94,-.79,.98,.66,.1,0x33413a,CLOTH);
      for(const s of [-1,1]){
        wheel(s*.47,-.65,.23);b.rod([s*.48,.62,.46],[s*.48,1.50,.4],.045,C.dark,STEEL,.045,6);
        b.box(s*.67,1.0,.5,.08,.13,.17,0x292e29,STEEL);
        b.rod([s*.52,.95,.48],[s*.67,1.0,.5],.025,C.dark,STEEL,.025,5);
      }
      wheel(0,.80,.24);b.box(0,.64,d/2,.32,.22,.09,0xffde96,LIGHT);
      plate(b,.62,d/2+.06,.30,.11);plate(b,.48,-d/2-.02,.32,.11);
      b.box(0,.24,0,w+.04,.10,d*.9,0x4b3a2a,RUST);
    }else if(kind==='bike'){
      w=.74;d=1.80;wheel(0,-.68,.34);wheel(0,.68,.34);
      b.rod([0,.37,-.65],[0,.61,.39],.12,C.dark,STEEL,.10,8);
      b.rod([0,.37,.68],[0,1.05,.42],.065,0x71756b,STEEL,.065,7);
      b.oval(0,.74,.20,.19,.18,.32,0x8f3630,STEEL);
      b.box(0,.48,-.03,.31,.28,.37,0x63665d,STEEL);
      for(let i=0;i<4;i++)b.box(0,.39+i*.058,-.03,.34,.022,.40,0x303630,RUST);
      b.rod([.20,.43,-.02],[.23,.30,-.69],.05,0x8b8d80,STEEL,.055,10);b.box(0,.82,-.28,.33,.12,.53,C.dark,CLOTH);
      b.rod([-.34,1.08,.44],[.34,1.08,.44],.034,C.dark,STEEL,.034,6);
      b.box(0,.98,.51,.22,.19,.08,0xcbb88d,LIGHT);
      plate(b,.63,-.94,.24,.11);b.box(0,.75,-.83,.23,.10,.07,0xb3432d,LIGHT);
      b.rod([-.075,.38,.68],[-.075,.93,.46],.027,0x9c9e90,STEEL,.027,8);
      b.rod([.075,.38,.68],[.075,.93,.46],.027,0x9c9e90,STEEL,.027,8);
      b.rod([-.32,1.06,.44],[-.42,1.16,.46],.02,C.dark,STEEL,.02,5);
      b.box(-.45,1.19,.47,.11,.07,.03,0x2b2f2c,STEEL);
      b.rod([.32,1.06,.44],[.42,1.16,.46],.02,C.dark,STEEL,.02,5);
      b.box(.45,1.19,.47,.11,.07,.03,0x2b2f2c,STEEL);
    }else if(kind==='jeep'){({w,d}=jeepGeometry(b));
    }else{
      w=1.82;d=4.05;b.box(0,.56,0,w,.66,d,0x777f76,STEEL);
      b.box(0,1.03,-.24,w-.34,.70,2.28,0x55675d,GLASS);
      b.box(0,1.4,-.24,w-.25,.12,2.45,0x747d70,STEEL);
      b.box(0,.34,0,w+.05,.14,d*.95,0x4b3a2a,RUST);
      b.box(0,.62,d/2+.035,.50,.14,.025,0xd8d0b4,PAINT);
      b.box(0,.60,-d/2-.035,.50,.14,.025,0xd8d0b4,PAINT);
      for(const s of [-1,1]){
        b.box(s*1.02,.98,.82,.11,.13,.17,0x777f76,STEEL);
        b.rod([s*.86,.9,.78],[s*1.02,.98,.82],.026,C.dark,STEEL,.026,5);
      }
      b.rock(w/2-.02,.78,-.6,.05,.26,.62,0x777f76,STEEL,0,0,.15);
      for(const s of [-1,1]){
        for(const z of [-1.28,1.27])wheel(s*.88,z,.32);
        b.box(s*.75,.62,d/2,.31,.21,.06,0xd9c6a1,LIGHT);
        b.box(s*.73,.61,-d/2,.27,.17,.06,0xb4543c,LIGHT);
      }
    }
    const model={geometry:b.geometry(),w:w+.24,d:d+.30};vehicleModels.set(kind,model);return model;
  }
  function vehicle(kind,x,z,yaw=0){
    const a=vehicleModel(kind),mesh=new T.Mesh(a.geometry,world);
    mesh.position.set(x,0,z);mesh.rotation.y=yaw;mesh.castShadow=mesh.receiveShadow=true;
    sector(z).base.add(mesh);hard.push(mesh);solid(x,z,a.w,a.d,yaw);vehicles.push({kind,x,z,yaw});feature(kind,x,z);
  }
  vehicle('auto',-4.9,-2.8,.25);vehicle('bike',5.2,-7.5,-.3);
  vehicle('auto',5.0,-46.7,.18);vehicle('bike',-5,-51.6,.32);
  const traffic=buildTownTraffic(ctx,{sector,vehicleModel,obstacles,hard,vehicles,feature});
  vehicle('jeep',16.6,-85.4,.48);
  vehicle('bus',-12,-137,.02);vehicle('bus',12,-143,PI);vehicle('bus',-18,-151,PI);
  vehicle('auto',18,-129,.18);vehicle('auto',21,-153,-.15);
  vehicle('bike',-24,-132,.2);

  // Small grove blocks along the unpaved edges, never on the road or gates.
  for(const side of [-1,1])for(let z=-10;z>-158;z-=7.2){
    const x=side*r(27.9,30.2),zz=z+r(-.7,.7);
    if(treeSpots.some(a=>Math.hypot(a.x-x,a.z-zz)<1.6)||obstacles.some(o=>Math.abs(o.x-x)<o.w+.65&&Math.abs(o.z-zz)<o.d+.65))continue;
    tree(r()<.68?'palm':'banana',x,zz,r(.82,1.1));
  }
  // Beyond the old street: side roads, yards and distinct landmarks.
  function backyard(x,z,side){
    house(x,z,side,5.2,5.4,0xb3a78a);
    const b=mass(z),f=detail(z),bx=x+side*4.4;
    block(bx,z+2.8,2.3,2.2,1.9,0x82705b,RUST);b.box(bx,2.02,z+2.8,2.65,.16,2.5,C.roof,STEEL,0,0,.1);
    for(const off of [-2,2])post(x+side*3.8,z+off,1.65,.06);
    f.rod([x+side*3.8,1.65,z-2],[x+side*3.8,1.65,z+2],.018,0xb4ad91,CLOTH,.018,4);
    for(let i=0;i<3;i++)f.box(x+side*3.8,1.28,z-1.35+i*1.1,.05,.65,.76,[0x9a5b43,0xb8b293,0x517c75][i],CLOTH);
    block(x,z+5,8,.18,.82,C.laterite,BRICK);
    tree('banana',x-side*3.7,z-3.1,.9);tree('palm',x+side*5.4,z-3.2,.86);
    // Covered well, accessible from the round-the-house garden path.
    b.rod([x-side*3.4,0,z+3.9],[x-side*3.4,.72,z+3.9],.66,C.laterite,BRICK,.66,10);
    solid(x-side*3.4,z+3.9,1.32,1.32);
  }
  for(const side of [-1,1])for(const z of [-162,-139,-91,-20,1,25]){
    // Leave the outer 3.8 m road and the old shortcut network open.
    if((side===1&&z===25))continue;
    backyard(side*30,z,side);
  }
  {
    const x=-34,z=-48,b=mass(z);
    house(x,z,-1,8,11,0xc2ae85);
    sign('സ്കൂൾ','GOVT. SCHOOL',x,3.05,z-5.58,5,.7,PI);
    // Classroom elevation with spaced shutters and a small paved veranda.
    for(const dz of [-3.7,0,3.7]){
      b.box(x-4.04,1.54,z+dz,.075,.90,1.65,0x526762,GLASS);
      for(const offset of [-.4,.4])detail(z).box(x-4.10,1.54,z+dz+offset,.05,.94,.07,C.wood,CLOTH);
    }
    b.box(x-4.45,.045,z,.8,.1,11.5,0x8e8f79,WALL);
    b.box(x-4.5,2.42,z,1.2,.12,11.7,0x7b6c52,STEEL);
    sign('സ്കൂൾ','SCHOOL',x-4.12,2.85,z,3.8,.68,PI/2);
    for(const zz of [-55,-41])block(-34,zz,8,.20,.85,C.laterite,BRICK);
    b.box(-27,.07,-48,4.2,.12,9,0x966e49,ROAD);
    for(const zz of [-51,-45]){block(-27,zz,1.6,.45,.46,0x716d55,CLOTH);post(-25,zz,2.5,.10,0x8b7d66)}
    feature('school',x,z);
  }
  {
    const x=34,z=-115,b=mass(z);
    block(x,-109,5.5,4.5,2.8,0xb8ad8e,WALL);
    b.box(x,3.04,z,9.1,.23,6.4,0x9d9b80,STEEL);
    b.box(x,2.91,z+3.2,9.1,.5,.18,0xa54e35,PAINT);
    for(const xx of [30,37])for(const zz of [-117.7,-112.2])post(xx,zz,2.95,.14,0xb5b4a0,STEEL);
    for(const xx of [32,35]){block(xx,z,.65,1.1,1.65,0xa74c35,STEEL);b.box(xx,1.2,z+.58,.47,.38,.05,0xddd9b9,LIGHT)}
    sign('പെട്രോൾ പമ്പ്','PETROL',x,3.08,z+3.28,5,.62,0);
    feature('petrol',x,z);vehicle('auto',30,-121,.2);
  }
  for(const side of [-1,1]){
    const x=side*13,z=22,b=mass(z);
    house(x,z,side,8,8,side<0?0xbba17b:0xcec9ac);
    if(side<0){for(let i=0;i<4;i++)b.box(x,3.4+i*.35,z,4-i*.8,.42,4-i*.8,C.roof,WALL);b.rod([x,4.6,z],[x,5.25,z],.13,0xbfa259,STEEL,.03,8)}
    else {b.box(x,4.3,z,1.6,2.3,1.6,0xd6cbb3,WALL);b.box(x,5.75,z,.18,1.1,.18,0xb6b49a,STEEL);b.box(x,5.96,z,.92,.16,.18,0xb6b49a,STEEL)}
    sign(side<0?'അമ്പലം':'പള്ളി',side<0?'TEMPLE':'CHURCH',x-side*4.1,2.5,z,3.9,.65,-side*PI/2);
    feature(side<0?'temple':'church',x,z);
  }
  // Rice fields are green, irrigated plots rather than an empty ground slab.
  for(const side of [-1,1])for(const z of [41,63]){
    const b=sector(z).ground,x=side*21;
    b.box(x,.008,z,31,.04,12,0x566b39,ROAD);
    for(let i=0;i<12;i++)b.box(x,.039,z-5+i*.9,30,.018,.17,0x83904a,CLOTH);
    for(const e of [-1,1])b.box(x+e*15.6,.085,z,.55,.17,12,0x7d6844,ROAD);
    feature('paddy-field',x,z);
  }
  sign('വയൽ റോഡ്','PADDY ROAD',-5.8,2.35,39,3.3,.62,0);post(-7.15,39,2.7);
  // Visible borders: layered terrain extends well beyond the collision limit.
  // Low-poly far hills and tree silhouettes avoid a sky/ground seam.
  for(const side of [-1,1])for(let z=-183;z<69;z+=9){
    const b=mass(z),x=side*57.5;
    b.oval(x,-.65,z,9,3.5,8,0x354d32,ROAD);
    tree('palm',side*r(48.8,58),z,r(.9,1.2));tree('banana',side*r(48.5,55),z+3,.94);
    if(z%3===0)tree('palm',side*46.7,z+1,.95);
    if(Math.round(z)%4===0){
      // Distant low-detail houses on the far side of the wooded embankment.
      b.box(side*61,2.1,z,5.5,3.2,5.7,0x827c66,WALL);
      b.box(side*61,3.88,z,6.1,.21,6.2,0x784937,WALL);
      b.box(side*58.2,2.3,z,.07,.65,1.1,0x253c31,GLASS);
    }
  }
  for(const z of [-190,70]){
    const b=mass(z),dir=z<0?-1:1;
    sector(z).ground.box(0,-.16,z+dir*12,128,.27,24,C.verge,ROAD);
    for(let x=-58;x<=58;x+=9){
      b.oval(x,-.3,z+dir*9,7,4,8,0x3b5438,ROAD);
      tree('palm',x,z+dir*4,r(.9,1.14));
    }
    // Landslide rubble and fallen concrete close the through-road.
    for(let x=-5;x<=5;x+=1.4){b.rock(x,.45,z-dir*.8,1.4,.85,1.35,0x706653,WALL);solid(x,z-dir*.8,1.35,1.2)}
    sign('റോഡ് അടച്ചു','ROAD CLOSED',0,1.4,z-dir*2,3.1,.55,z<0?0:PI);
  }
  const palmBatch=new Batch(),bananaBatch=new Batch();
  coconut(palmBatch,0,0,5.9,1.05,random(71));banana(bananaBatch,0,0,2.2,random(72));
  const palmGeometry=palmBatch.geometry(),bananaGeometry=bananaBatch.geometry();
  // Cheap far-away silhouettes: one trunk and a few leaf blades, no fronds.
  const simplePalmBatch=new Batch(),simpleBananaBatch=new Batch();
  simplePalmBatch.rod([0,0,0],[.08,5.7,0],.14,0x6f5a44,CLOTH,.1,5);
  for(let i=0;i<5;i++){const a=i*PI*2/5;simplePalmBatch.box(Math.cos(a)*.85,5.72,Math.sin(a)*.85,1.85,.06,.45,0x2f6a34,CLOTH,0,-a,.34)}
  simpleBananaBatch.rod([0,0,0],[0,1.25,0],.085,0x6f7a44,CLOTH,.07,5);
  for(let i=0;i<4;i++){const a=i*PI/2+.4;simpleBananaBatch.box(Math.cos(a)*.58,1.7,Math.sin(a)*.58,1.5,.05,.4,0x4a8434,CLOTH,0,-a,.4)}
  const simplePalm=simplePalmBatch.geometry(),simpleBanana=simpleBananaBatch.geometry();
  const dummy=new T.Object3D();
  function instances(s,spots,geometry,simpleGeometry){
    if(!spots.length)return;
    const detail=new T.InstancedMesh(geometry,world,spots.length);
    const simple=new T.InstancedMesh(simpleGeometry,world,spots.length);
    for(let i=0;i<spots.length;i++){
      const a=spots[i];dummy.position.set(a.x,0,a.z);dummy.rotation.set(0,a.yaw,0);dummy.scale.setScalar(a.scale);dummy.updateMatrix();
      detail.setMatrixAt(i,dummy.matrix);simple.setMatrixAt(i,dummy.matrix);
    }
    for(const mesh of [detail,simple]){
      mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();
      mesh.castShadow=false;mesh.receiveShadow=true;s.base.add(mesh);
    }
    s.lodTrees??=[];s.lodTrees.push({detail,simple,xMin:Math.min(...spots.map(a=>a.x)),xMax:Math.max(...spots.map(a=>a.x))});
    hard.push(detail);instanceTrees+=spots.length;
  }
  // Set dressing pieces: bus stand, town and village props.
  dressBus({mass,detail,solid,feature,r,PI});
  dressTown({mass,detail,solid,feature,r,PI});
  dressVillage({mass,detail,solid,feature,r,PI});
  const hazards=buildWorldHazards({sector,obstacles,feature});
  for(const s of sectors){
    s.ground.mesh(s.base,world,false);
    if(s.mass.pos.length)hard.push(s.mass.mesh(s.base,world,true));
    if(s.detail.pos.length)s.detail.mesh(s.near,world,false);
    // Partition trees into lateral bands as well as Z sectors, so a player
    // on an outer road never draws detailed palms across the entire valley.
    for(const band of [-1,0,1]){
      const inBand=a=>(a.x<-24?-1:a.x>24?1:0)===band;
      instances(s,s.palms.filter(inBand),palmGeometry,simplePalm);
      instances(s,s.bananas.filter(inBand),bananaGeometry,simpleBanana);
    }
  }
  // Existing ammo/health/light pickups and explosive cylinders, unchanged
  // mechanics and count, simply placed along the new continuous route.
  const supplies=[[-1.9,2.7],[2,-23.5],[-1.4,-46],[2.4,-66],[3.6,-96.5],[2,-125],[-2,-155],[-39,-48],[39,-119],[-7,24],[7,49],[-39,-32]];
  const barrelSpots=[[-5.05,-20],[4.6,-79],[-5,-146]];
  const built=finish(ctx,{root,hard,glass,obstacles,supplies,barrelSpots,lamps:lamps.slice(0,2),fire:[0,-60,0],extra:{mods:OPEN_WORLD.mods,bounds,navObstacles:[],hazards},r,clutter:false});
  for(const c of built.supplies)sector(c.position.z).base.add(c);
  for(const b of built.barrels)sector(b.z).base.add(b.mesh);
  let lastX=Infinity,lastZ=Infinity,lastQuality=-1,lastLamps='';
  function updateVisibility(p,quality,force=false){
    if(force)lastLamps='';
    if(!force&&quality===lastQuality&&Math.hypot(p.x-lastX,p.z-lastZ)<2)return;
    lastX=p.x;lastZ=p.z;lastQuality=quality;
    const baseRange=[48,61,75][quality]??61,nearRange=[12,20,29][quality]??20;
    for(const s of sectors){
      const distance=Math.max(0,s.lo-p.z,p.z-s.hi);
      s.base.visible=distance<=baseRange;
      s.near.visible=s.base.visible&&distance<=nearRange;
      s.signs.visible=s.base.visible&&distance<=Math.max(27,nearRange);
      // Trees switch to the simple silhouette past 25 m; detail stays close.
      for(const tree of s.lodTrees||[]){
        const d=Math.hypot(distance,Math.max(0,tree.xMin-p.x,p.x-tree.xMax)),lod=lodVisibility(d,LOD_NEAR);
        tree.detail.visible=s.base.visible&&d<=baseRange&&lod.detail;
        tree.simple.visible=s.base.visible&&d<=baseRange&&lod.simple;
      }
    }
    const nearest=[...lamps].sort((a,b)=>(a[0]-p.x)**2+(a[2]-p.z)**2-((b[0]-p.x)**2+(b[2]-p.z)**2)).slice(0,2);
    const key=nearest.map(a=>a[2]).join(',');
    if(key!==lastLamps){lastLamps=key;ctx.setLamps?.(nearest)}
  }
  return {...built,sectors,features,treeSpots,vehicles,instanceTrees,updateVisibility,surfaceGrip,traffic,lod:{near:LOD_NEAR}};
}
