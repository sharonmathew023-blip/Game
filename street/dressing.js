// Story set dressing and cheap distant backdrop. Props are low-poly boxes,
// rods and rocks merged into the existing sector batches. Only large props
// register a collision box. Every position stays off the walkable road centre.
import {Batch,PI,WALL,ROAD,CLOTH,STEEL,GLASS,PAINT,BRICK,LIGHT} from './geometry.js?v=dz6';

const red=0x9c3f2e, blue=0x39556b, mustard=0xbf9540, plastic=0xcfc7ae, paper=0xd9d2bd,
  crate=0x87653f, sack=0xa99b78, cone=0xd25828, white=0xe4e0d4, tube=0x8b9592;

export function dressWorld({mass,detail,solid,feature,r,PI:pi}){
  const bag=(x,z,c,big=1)=>{
    const b=detail(z);
    b.oval(x,.22*big,z,.2*big,.22*big,.13*big,c,CLOTH);
    b.box(x,.42*big,z,.09*big,.08*big,.05*big,0x2f302d,CLOTH);
    b.rod([x-.1*big,.36*big,z],[x-.02*big,.53*big,z+.03],.014,0x34332f,CLOTH,.014,5);
    b.rod([x+.1*big,.36*big,z],[x+.02*big,.53*big,z+.03],.014,0x34332f,CLOTH,.014,5);
  };
  const slipper=(x,z,yaw)=>{
    const b=detail(z);
    for(const s of [-1,1]){
      b.box(x+s*.075,.022,z+s*.03,.055,.022,.16,0x2d6b5a,CLOTH,0,yaw+s*.12);
      b.box(x+s*.075,.042,z+s*.03+.03,.06,.012,.025,0x1f4a3f,CLOTH,0,yaw+s*.12);
    }
  };
  const glass=(x,z)=>detail(z).rod([x,0,z],[x,.085,z],.032,0xbfd8d2,GLASS,.038,7);
  const newspaper=(x,z,yaw)=>detail(z).box(x,.011,z,.32,.008,.24,paper,PAINT,0,yaw);
  const bottleCase=(x,z)=>{
    const b=detail(z);
    b.box(x,.07,z,.28,.14,.2,red,GLASS,0,.4);
    for(let i=0;i<3;i++)b.rod([x-.08+i*.08,.14,z-.03+i*.04],[x-.08+i*.08,.24,z-.03+i*.04],.024,0x3f6a4e,GLASS,.02,6);
  };
  const coneMesh=(x,z)=>{
    const b=detail(z);
    b.box(x,.02,z,.32,.04,.32,0x242625,CLOTH);
    b.rod([x,0,z],[x,.46,z],.13,cone,CLOTH,.035,8);
    b.rod([x,.24,z],[x,.3,z],.095,white,CLOTH,.075,8);
  };
  const crateStack=(x,z,yaw=0)=>{
    const b=mass(z);
    b.box(x,.29,z,.72,.58,.62,crate,CLOTH,0,yaw);
    b.box(x,.31,z,.56,.42,.48,0x6f5133,CLOTH,0,yaw);
    for(const dx of [-.24,.24])b.box(x+dx,.29,z,.07,.58,.66,0x5b422a,CLOTH,0,yaw);
    b.box(x+.08,.72,z-.05,.58,.3,.5,0x987243,CLOTH,0,yaw+.18);
    solid(x,z,.95,.85,yaw);
  };
  const sackPile=(x,z)=>{
    const b=mass(z);
    b.oval(x,.24,z,.42,.24,.3,sack,CLOTH);
    b.oval(x+.42,.22,z+.08,.38,.22,.28,0x9a8b68,CLOTH);
    b.oval(x+.18,.58,z+.02,.4,.24,.29,0xb3a482,CLOTH,0,.5);
    b.box(x+.18,.34,z,.1,.16,.31,0x7d6c4d,CLOTH);
    solid(x,z,1.15,.8,.1);
  };
  const plank=(x,y,z,w,h,d,c,yaw=0,rx=0,roll=0)=>mass(z).box(x,y,z,w,h,d,c,CLOTH,rx,yaw,roll);
  const wheel=(x,y,z,rad,side)=>detail(z).rod([x,y,z-side*.03],[x,y,z+side*.03],rad,0x1b1d1d,CLOTH,rad,10);

  // ---- Bus stand: people left luggage, tea and benches behind ----
  bag(6.1,-156.2,red,1.1);bag(6.8,-155.3,blue);bag(-6.1,-148.3,mustard,1.15);
  bag(10.3,-137.6,blue,1.05);bag(5.6,-141.8,red);
  slipper(4.8,-154.2,.3);slipper(7.1,-160.4,1.2);slipper(-5.3,-162.5,.7);
  newspaper(5.4,-150.2,.4);newspaper(4.9,-146.7,-.3);newspaper(-4.8,-151.1,.2);
  glass(13.9,-162.3);glass(14.15,-162.55);glass(13.6,-162.7);
  bottleCase(12.9,-163.1);bottleCase(12.4,-161.8);
  // Fallen signboard, large collision.
  plank(-6.8,.1,-161.0,2.0,.09,.55,0x2f5c46,.42,0,.08);
  plank(-6.75,.16,-161.0,1.5,.02,.34,white,.42,0,.08);
  mass(-161).rod([-7.5,.05,-160.2],[-6.3,.06,-161.6],.035,STEEL,STEEL,.035,6);
  mass(-161).rod([-6.2,.05,-160.4],[-5.6,.06,-161.7],.03,STEEL,STEEL,.03,6);
  solid(-6.8,-161.0,2.1,.85,.42);feature('dressing-bus-sign',-6.8,-161.0);
  // Broken bench, large collision.
  plank(11.4,.2,-153.6,1.7,.08,.42,0x6b4a30,.1,0,.04);
  plank(11.9,.13,-153.4,.65,.07,.4,0x5c3f28,.32,0,-.24);
  for(const dx of [-.65,.65])mass(-153.6).box(11.4+dx,.14,-153.6,.1,.28,.44,0x3a2a1e,STEEL);
  solid(11.4,-153.6,1.9,.6,.15);feature('dressing-bus-bench',11.4,-153.6);
  // Luggage trolley, large collision.
  {
    const b=mass(-143.2),x=5.7,z=-143.2;
    b.box(x,.14,z,1.15,.06,.62,tube,STEEL);
    b.rod([x-.5,.14,z-.28],[x-.5,1.0,z-.28],.03,tube,STEEL,.03,6);
    b.rod([x+.5,.14,z-.28],[x+.5,1.0,z-.28],.03,tube,STEEL,.03,6);
    b.rod([x-.5,1.0,z-.28],[x+.5,1.0,z-.28],.035,tube,STEEL,.035,6);
    b.box(x,.24,z,.82,.1,.46,blue,CLOTH);
    b.oval(x,.44,z,.33,.25,.22,red,CLOTH);
    for(const dx of [-.42,.42])for(const dz of [-.2,.2])b.rod([x+dx,.06,z+dz],[x+dx,.08,z+dz],.06,0x1c1e1e,CLOTH,.06,8);
    solid(x,z,1.3,.75,.12);feature('dressing-trolley',x,z);
  }
  glass(15.3,-159.8);glass(14.8,-158.9);

  // ---- Town traffic: dropped shopping, crates, cones, sacks and boards ----
  crateStack(6.4,-64.6,.12);
  crateStack(-6.4,-105.0,-.2);
  sackPile(-6.3,-78.5);sackPile(-5.9,-84.6);
  sackPile(6.1,-108.2);
  coneMesh(4.5,-72.4);coneMesh(-4.4,-88.3);coneMesh(4.6,-101.4);coneMesh(-4.5,-58.4);coneMesh(4.5,-111.6);
  bag(5.3,-68.0,mustard);bag(-5.5,-92.2,red);bag(6.2,-98.2,blue);bag(4.9,-107.4,plastic);bag(-5.2,-66.8,mustard);
  newspaper(5.7,-88.6,.6);newspaper(-5.1,-97.7,-.4);
  // Fallen shop board leaning on a wall side.
  plank(8.7,.14,-86.4,1.6,.09,.52,0x2f5c46,.16,0,.12);
  plank(8.65,.21,-86.4,1.2,.02,.32,mustard,.16,0,.12);
  solid(8.7,-86.4,1.7,.7,.16);feature('dressing-shop-board',8.7,-86.4);
  // Fallen bike, large collision.
  {
    const x=-8.9,z=-90.2,yaw=.5;
    wheel(x-.52,.26,z,.26,1);wheel(x+.52,.26,z,.26,1);
    mass(z).rod([x-.52,.26,z],[x+.1,.96,z],.028,0x2e3338,STEEL,.028,6);
    mass(z).rod([x+.52,.26,z],[x+.0,.62,z],.026,0x394046,STEEL,.026,6);
    mass(z).rod([x+.1,.96,z],[x+.36,.94,z],.024,0x2b3035,STEEL,.024,6);
    mass(z).box(x+.0,.62,z,.5,.18,.2,0x7a2d1e,PAINT,0,yaw);
    mass(z).box(x+.06,1.0,z,.34,.09,.14,0x1d1f20,CLOTH,0,yaw);
    solid(x,z,1.5,.55,yaw);feature('dressing-fallen-bike',x,z);
  }
  // Wall stickers/posters on a shop side and a pole.
  for(const [x,z,yaw] of [[8.55,-76.2,.08],[8.55,-99.0,.08],[-8.55,-91.8,.08]]){
    detail(z).box(x,1.55,z,.035,.62,.44,0xc9b282,PAINT,0,yaw);
    detail(z).box(x-.02,1.70,z,.02,.14,.33,0x893e33,PAINT,0,yaw);
    for(let j=0;j<3;j++)detail(z).box(x-.022,1.47+j*.07,z,.017,.022,.28,0x565d4d,PAINT,0,yaw);
  }

  // ---- Village: home life left mid-task ----
  {
    // Firewood stack beside hero veedu.
    const x=-15.3,z=-36.2,b=mass(z);
    for(let row=0;row<3;row++)for(let i=0;i<4-row;i++)
      b.rod([x-.62+i*.2+row*.1,.11+row*.19,z-.25],[x-.62+i*.2+row*.1,.11+row*.19,z+.25],.085,0x6d4e33,CLOTH,.075,6);
    solid(x,z,1.5,.75,.1);feature('dressing-firewood',x,z);
  }
  // Buckets.
  for(const [x,z] of [[-10.8,-33.9],[-9.5,-10.6],[17.1,-17.4],[5.6,-18.8]]){
    const b=detail(z);
    b.rod([x,0,z],[x,.3,z],.13,0x3d678a,CLOTH,.16,9);
    b.rod([x,0,z],[x,.3,z],.02,0xbfc4c2,STEEL,.02,4);
    b.rod([x-.15,.3,z],[x+.15,.3,z],.014,STEEL,STEEL,.014,4);
  }
  // Cycle leaning off the road edge, large collision.
  {
    const x=-7.3,z=-18.6,b=mass(z);
    for(const dx of [-.48,.48]){
      for(let k=0;k<8;k++){const a=k*pi/4;b.rod([x+dx,.3+Math.sin(a)*.28,z+Math.cos(a)*.28],[x+dx,.3+Math.sin(a+pi/4)*.28,z+Math.cos(a+pi/4)*.28],.02,0x1c1e1f,CLOTH,.02,5)}
    }
    b.rod([x-.48,.3,z],[x,0.72,z],.025,0x35505c,STEEL,.025,6);
    b.rod([x+.48,.3,z],[x,0.72,z],.025,0x35505c,STEEL,.025,6);
    b.rod([x,.72,z-.28],[x,.72,z+.28],.024,0x263137,STEEL,.024,6);
    b.box(x,.86,z-.32,.24,.08,.14,0x1d1f20,CLOTH);
    b.box(x,.68,z+.22,.3,.18,.24,0x4e5b52,STEEL);
    solid(x,z,1.4,.6,0);feature('dressing-cycle',x,z);
  }
  // Clothes line between two posts near a house.
  {
    const x=-16.6,z=-28.6,b=mass(z);
    for(const dz of [-1.1,1.1]){b.rod([x,0,z+dz],[x,1.85,z+dz],.045,0x5b4632,CLOTH,.04,6);solid(x,z+dz,.2,.2)}
    b.rod([x,1.8,z-1.1],[x,1.8,z+1.1],.012,0xb8b09a,CLOTH,.012,5);
    const cols=[0x7b3d4a,0xd0c7a8,0x3f6072,0x9a7f42];
    cols.forEach((c,i)=>b.box(x,1.42,z-.75+i*.5,.03,.62,.4,c,CLOTH));
  }
  // Banana leaves dropped near the plots.
  for(const [x,z,yaw] of [[-13.8,-42.2,.6],[15.8,-27.3,1.4],[9.4,-38.6,-.5],[-8.8,-30.4,.2]]){
    detail(z).box(x,.02,z,.85,.02,.24,0x5d853b,CLOTH,0,yaw,.06);
    detail(z).box(x+.18,.03,z+.06,.55,.018,.1,0x7a9a41,CLOTH,0,yaw+.4,.05);
  }
  // Open compound gate panel and a well with rope and bucket.
  {
    const x=18.7,z=-65.0,b=mass(z);
    for(const dz of [-.8,.8])b.rod([x,0,z+dz],[x,1.6,z+dz],.055,0x3d4a45,STEEL,.05,6);
    b.box(x,1.25,z,1.45,.07,.05,0x35413d,STEEL);
    b.box(x,1.0,z,.05,.05,1.5,0x35413d,STEEL,0,0,0);
    for(let i=0;i<5;i++)b.box(x+.36,1.15-i*.28,z,.05,.04,.05,0x3d4a45,STEEL);
    solid(x,z,1.7,.2,0);
    const wx=-16.9,wz=-45.2,w=mass(wz);
    for(let k=0;k<10;k++){const a=k*pi/5;w.box(wx+Math.cos(a)*.5,.2,wz+Math.sin(a)*.5,.26,.42,.26,0x8a6248,BRICK,0,-a)}
    w.box(wx,.48,wz,.78,.52,.78,0x2a2420,GLASS);
    w.rod([wx,.5,wz],[wx,1.9,wz],.035,0x5b4632,CLOTH,.03,6);
    w.rod([wx,1.9,wz],[wx+.08,1.1,wz+.35],.012,0xb8ab88,CLOTH,.012,4);
    w.rod([wx+.08,1.0,wz+.35],[wx+.08,1.35,wz+.35],.05,0x3d678a,CLOTH,.11,9);
    solid(wx,wz,1.2,1.2,0);feature('dressing-well',wx,wz);
  }

  // ---- Pharmacy road: medicine boxes and a dropped scooter ----
  for(const [x,z,c,yaw] of [[7.6,-72.5,white,.2],[7.9,-72.9,0x9c3f2e,-.3],[7.5,-73.3,0xbfc7d2,.5],[8.1,-74.7,white,.1],[7.8,-75.1,0x2f6b58,-.4]]){
    const b=detail(z);
    b.box(x,.09,z,.3,.17,.22,c,PAINT,0,yaw);
    b.box(x,.1,z,.2,.11,.15,c===white?0x9c3f2e:white,PAINT,0,yaw);
    b.box(x-.02,.035,z+.08,.2,.13,.2,0xd6cbb4,PAINT,0,yaw+.4);
  }
  for(const [x,z] of [[6.9,-70.0],[8.8,-77.4]])detail(z).rod([x,0,z],[x,.13,z],.045,0xd8b25a,GLASS,.04,7);
  // Fallen scooter, large collision.
  {
    const x=6.4,z=-66.6,yaw=.35,b=mass(z);
    wheel(x-.55,.24,z,.24,1);wheel(x+.55,.24,z,.24,1);
    b.box(x,.32,z,.9,.26,.36,0x8c8778,PAINT,0,yaw);
    b.box(x-.2,.56,z,.42,.36,.34,0x9a9382,PAINT,0,yaw);
    b.box(x-.32,.7,z,.34,.1,.28,0x242827,CLOTH,0,yaw);
    b.rod([x+.52,.24,z],[x+.5,.86,z],.035,0x393e40,STEEL,.035,6);
    b.box(x+.5,.92,z,.5,.05,.08,0x1d1f20,STEEL,0,yaw);
    solid(x,z,1.6,.7,yaw);feature('dressing-fallen-scooter',x,z);
  }
  // Ambulance stretcher abandoned outside the pharmacy, large collision.
  {
    const x=7.9,z=-81.2,yaw=-.12,b=mass(z);
    b.box(x,.42,z,1.85,.06,.68,0xd7d9d2,STEEL,0,yaw);
    b.box(x,.47,z,1.6,.05,.56,0x9c3a2e,CLOTH,0,yaw);
    for(const dx of [-.86,.86]){
      b.rod([x+dx,.24,z-.3],[x+dx,.48,z-.3],.024,STEEL,STEEL,.024,5);
      b.rod([x+dx,.24,z+.3],[x+dx,.48,z+.3],.024,STEEL,STEEL,.024,5);
      b.rod([x+dx,.12,z-.3],[x+dx,.12,z+.3],.03,STEEL,STEEL,.03,5);
    }
    for(const dx of [-.72,.72])b.rod([x+dx,.42,z-.26],[x+dx,.75,z-.26],.02,STEEL,STEEL,.02,5);
    b.box(x-.3,.56,z,1.1,.04,.5,0xe0ded3,CLOTH,0,yaw);
    solid(x,z,2.0,.9,yaw);feature('dressing-stretcher',x,z);
  }
}

// Distant, very low-poly backdrop beyond the playable bounds: hills, a town
// silhouette and a factory chimney. Fog softens them; the shader stays cheap.
export function buildBackdrop(world,parent){
  const b=new Batch();
  // Hill ridges far behind the bus stand.
  b.rock(-58,2,-238,96,34,54,0x1d3731,WALL);
  b.rock(-6,0,-262,86,26,48,0x1a302c,WALL);
  b.rock(52,3,-240,100,40,58,0x1e3a34,WALL);
  b.rock(98,0,-225,62,24,42,0x192d2a,WALL);
  // Town silhouette roofs between the hills and the bus stand.
  const rng=(()=>{let s=417;return(lo,hi)=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return lo+(hi-lo)*s/4294967296}})();
  for(let i=0;i<11;i++){
    const x=-32+i*6.4,w=rng(4,6.2),h=rng(5,11);
    b.box(x,h/2,-196+rng(-4,4),w,h,6,0x1a2928,WALL);
    b.box(x,h+.4,-196,w+.8,.7,6.6,0x231f1e,BRICK);
    if(i%3===0)b.box(x,h*.55,-192.8,.8,1.2,.1,0xe0b56e,LIGHT);
  }
  // Factory chimney and shed, far east.
  b.box(36,5.5,-212,20,11,11,0x252e2d,WALL);
  b.box(36,11.5,-212,8,1,8,0x1c2323,STEEL);
  for(const [x,top] of [[41,44],[38.8,38]]){
    b.rod([x,0,-213],[x,top,-213],1.4,0x5a4a3e,BRICK,1.05,10);
    b.rod([x*.985,top-4,-213],[x*.985,top-2.4,-213],1.16,0x8b8172,BRICK,.96,10);
  }
  b.box(41.4,46,-213,4.4,2.6,4.4,0x2b3332,WALL,0,.3);
  const mesh=b.mesh(parent,world,false);
  mesh.matrixAutoUpdate=false;
  return mesh;
}
