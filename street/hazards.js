// Abandoned traffic hazards: collapsed buildings, road barricades and rubble.
// Every hazard registers a collider so the existing flow field routes around it.
import {PI,WALL,CLOTH,STEEL,PAINT,BRICK,RUST} from './geometry.js?v=dz6';

const concrete=0xa9a595, yellow=0xd6a83a, red=0x9c3f2e, white=0xe4e0d4,
  dark=0x43463f, timber=0x5d4430, stone=0x706653;

const local=(x,z,yaw,lx,lz)=>({
  x:x+Math.cos(yaw)*lx+Math.sin(yaw)*lz,
  z:z-Math.sin(yaw)*lx+Math.cos(yaw)*lz
});

export const HAZARD_LAYOUT={
  ruins:[
    {id:'school-lane',x:-33,z:-78,w:5.6,d:4.8,yaw:.12,color:0xa99577},
    {id:'town-edge',x:33,z:-60,w:5.0,d:4.4,yaw:-.10,color:0x9d8c72},
    {id:'church-road',x:31,z:26,w:4.6,d:4.2,yaw:.08,color:0xa89a80},
    {id:'busstand',x:-33,z:-115,w:5.2,d:4.6,yaw:-.06,color:0x9c8f78}
  ],
  barricades:[
    {id:'paddy-road',x:-2.7,z:46,w:2.2,d:.55,yaw:0},
    {id:'bus-road',x:2.8,z:-118,w:2.2,d:.55,yaw:0},
    {id:'paddy-lane',x:-28,z:53.3,w:2.4,d:.55,yaw:.04},
    {id:'bus-lane',x:19,z:-132,w:2.4,d:.55,yaw:PI/2}
  ],
  rubble:[
    {x:-33.5,z:-74.5,size:1.0,yaw:.30},
    {x:30.5,z:-57.2,size:1.0,yaw:-.20},
    {x:29.4,z:28.7,size:.90,yaw:.50},
    {x:-31,z:-111.6,size:1.0,yaw:.10},
    {x:5,z:43.5,size:.90,yaw:-.40},
    {x:36.9,z:-50.5,size:.80,yaw:.70}
  ]
};

function ruin({sector,obstacles,feature},spec){
  const {id,x,z,w,d,yaw=.06,color}=spec,m=sector(z).mass,f=sector(z).detail;
  const add=(lx,lz,y,bw,bh,bd,c,mat=WALL,rx=0,rz=0)=>{
    const q=local(x,z,yaw,lx,lz);
    m.box(q.x,y,q.z,bw,bh,bd,c,mat,rx,yaw,rz);
  };
  // Cracked floor slab and broken walls. The back wall keeps three jagged steps.
  add(0,0,.08,w+.5,.16,d+.5,0x8d8879);
  for(let i=0;i<3;i++){
    const seg=w/3-.06,lx=-w/2+seg/2+i*(seg+.06),h=[2.4,1.35,.82][i];
    add(lx,-d/2,h/2,seg,h,.26,color);
  }
  add(-w/2,-d*.12,1.25/2,.26,1.25,d*.76,color);
  add(w/2,d*.18,.72/2,.26,.72,d*.56,color);
  add(-w*.26,d/2,.42/2,w*.44,.42,.26,color);
  add(w*.38,d/2,1.35/2,.42,1.35,.42,color);
  // Exposed laterite bricks on the broken edges.
  for(let i=0;i<6;i++){
    const lx=-w*.34+i*w*.13,lz=-d/2+.02;
    add(lx,lz,[.86,.52,.95,.60,.78,.45][i],.32,.13,.32,0x8a5b40,BRICK);
  }
  // Collapsed roof slab and fallen timber beams.
  add(0,.18,1.22,w*.9,.16,d*.86,0x7d7464,WALL,.24,.08);
  for(const lz of [-d*.28,0,d*.28]){
    const q=local(x,z,yaw,w*.05,lz);
    m.rod([q.x,1.35,q.z],[q.x+.5,2.2,q.z+.25],.055,timber,CLOTH,.05,5);
  }
  // Rusted rebar sticking out of the rear wall.
  for(let i=0;i<4;i++){
    const q=local(x,z,yaw,-w*.36+i*w*.24,-d/2-.04);
    m.rod([q.x,.55+i*.22,q.z],[q.x+.18,.85+i*.22,q.z-.30],.022,0x5b4f42,RUST,.018,5);
  }
  // Small plaster and brick chips around the footprint.
  for(let i=0;i<18;i++){
    const a=i*2.399,rad=.45+((i*7)%10)/10*(Math.min(w,d)/2+.7),q=local(x,z,yaw,Math.cos(a)*rad,Math.sin(a)*rad);
    f.chip(q.x,.09+(i%3)*.05,q.z,.26+.05*(i%4),.18,.32,i%4?concrete:color,WALL,i*.3,i*.7,.2);
  }
  obstacles.push({x,z,w:w/2,d:d/2,yaw});
  feature('ruin-'+id,x,z);
}

function barricade({sector,obstacles,feature},spec){
  const {id,x,z,w=2.2,d=.55,yaw=0}=spec,m=sector(z).mass,f=sector(z).detail;
  const q0=local(x,z,yaw,0,0);
  // Jersey barrier base, striped board and two steel feet.
  m.box(q0.x,.36,q0.z,w,.72,d,concrete,WALL,0,yaw);
  const q1=local(x,z,yaw,0,-.02);
  m.box(q1.x,.86,q1.z,w+.1,.34,.08,yellow,PAINT,0,yaw);
  for(let i=0;i<5;i++){
    const q=local(x,z,yaw,-w/2+.30+i*(w-.6)/4,-.035);
    m.box(q.x,.86,q.z,.17,.34,.09,i%2?red:white,PAINT,0,yaw);
  }
  for(const lx of [-w/2+.14,w/2-.14]){
    const q=local(x,z,yaw,lx,0);
    m.box(q.x,.47,q.z,.18,.94,.22,dark,STEEL,0,yaw);
  }
  // Two warning cones on the approach side.
  for(const lx of [-w*.28,w*.28]){
    const q=local(x,z,yaw,lx,d/2+.42);
    f.rod([q.x,0,q.z],[q.x,.42,q.z],.12,0xd25828,CLOTH,.04,8);
    f.rod([q.x,.2,q.z],[q.x,.28,q.z],.09,white,CLOTH,.07,8);
  }
  obstacles.push({x,z,w:w/2,d:d/2,yaw});
  feature('barricade-'+id,x,z);
}

function rubble({sector,obstacles,feature},spec){
  const {x,z,size=1,yaw=0}=spec,m=sector(z).mass,f=sector(z).detail;
  const q=(lx,lz)=>local(x,z,yaw,lx,lz);
  m.rock(x,.22*size,z,.82*size,.55*size,.72*size,stone,WALL,0,yaw,.2);
  const a=q(size*.42,-size*.12);
  m.rock(a.x,.16*size,a.z,.54*size,.40*size,.50*size,0x7d7462,WALL,0,yaw+.4,-.15);
  const b=q(-size*.36,size*.22);
  m.rock(b.x,.13*size,b.z,.46*size,.34*size,.44*size,0x615b4d,WALL,0,yaw-.3,.18);
  const d=q(-size*.05,-size*.34);
  m.box(d.x,.30*size,d.z,.78*size,.2*size,.52*size,0x9d9888,WALL,.12,yaw,.16);
  m.rod([x,.05,z],[x+.52*size,.62*size,z+.18*size],.025,0x5b4f42,RUST,.02,5);
  for(let i=0;i<10;i++){
    const ang=i*2.399,rad=size*(.35+(i%4)*.18),px=x+Math.sin(ang)*rad,pz=z+Math.cos(ang)*rad;
    f.chip(px,.05+(i%3)*.03,pz,.22,.12,.18,i%3?0x8a8574:0x6c6658,WALL,i*.2,i*.5,.18);
  }
  obstacles.push({x,z,w:.62*size,d:.52*size,yaw});
  feature('rubble',x,z);
}

export function buildWorldHazards(api){
  const ruins=HAZARD_LAYOUT.ruins.map(spec=>{ruin(api,spec);return spec});
  const barricades=HAZARD_LAYOUT.barricades.map(spec=>{barricade(api,spec);return spec});
  const rubblePiles=HAZARD_LAYOUT.rubble.map(spec=>{rubble(api,spec);return spec});
  return {ruins,barricades,rubble:rubblePiles};
}
