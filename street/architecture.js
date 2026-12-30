import {WALL,BRICK,STEEL,CLOTH,GLASS,PAINT,RUST,ROAD,PI} from './geometry.js?v=dz6';
import {STOREY,stairFor,lootSpot} from './buildings.js?v=dz62';
const styles={
  house:{wall:0xb8ab90,trim:0x75604e,roof:0x8f412e,floor:0x8b7459},
  shop:{wall:0xb0a07b,trim:0x4c5550,roof:0x6e7770,floor:0x77746a},
  pharmacy:{wall:0xc2c9b8,trim:0x38806a,roof:0x627e72,floor:0x879b90},
  school:{wall:0xc2aa75,trim:0x477e79,roof:0x786a51,floor:0x807b69},
  panchayat:{wall:0xa9c2c0,trim:0x536980,roof:0x717d81,floor:0x727f7d},
  fish:{wall:0x73817f,trim:0x534c3c,roof:0x9b5e39,floor:0x736859},
  boat:{wall:0x917858,trim:0x604a36,roof:0x6f736b,floor:0x6e604a}
};
// One baked mesh per sector; no lights, additional texture fetches or per-room draw calls.
export function architecture(spec,{mass,detail,sign,roof,feature,obstacles}){
  const r={...spec,colliders:[],dark:spec.dark!==false}, {x,z,w,d,side,levels}=r;
  const s=styles[r.kind]||styles.house,b=mass(z),f=detail(z),wall=r.color??s.wall;
  const left=x-w/2,right=x+w/2,back=z-d/2,front=z+d/2,fx=x-side*w/2;
  const entryWidth=r.kind==='boat'?2.2:1.8;
  r.entry={x:fx-side*.9,z};r.inside={x:fx+side*.85,z};r.infected={x:x+side*(w/2-1.35),z:z-1.3};
  const add=(floor,cx,cz,cw,cd,cy,h,color=wall,mat=WALL)=>{
    b.box(cx,cy+h/2,cz,cw,h,cd,color,mat);
    (r.colliders[floor]??=[]).push({x:cx,z:cz,w:cw/2,d:cd/2,yaw:0});
  };
  const slab=(y,hole)=>{
    const box=(a,c,e,g)=>{if(c>a&&g>e)b.box((a+c)/2,y-.085,(e+g)/2,c-a,.17,g-e,s.floor,WALL)};
    if(!hole){box(left,right,back,front);return}
    box(left,right,back,hole.z-hole.half);
    box(left,right,hole.z+hole.half,front);
    box(left,hole.start,hole.z-hole.half,hole.z+hole.half);
    box(hole.end,right,hole.z-hole.half,hole.z+hole.half);
  };
  b.box(x,.025,z,w,.055,d,s.floor,WALL);
  for(let i=0;i<levels;i++){
    const y=i*STOREY,h=STOREY-.10;
    r.colliders[i]??=[];
    for(const zz of [back,front])add(i,x,zz,w,.18,y,h);
    for(const wx of [left,right]){
      if(i===0&&wx===fx){
        const len=(d-entryWidth)/2;
        for(const k of [-1,1])add(i,wx,z+k*(entryWidth/2+len/2),.19,len,y,h);
        b.box(wx,y+2.49,z,.19,.52,entryWidth,wall,WALL);
        // Door leaf folded against the inner wall; actual gap remains clear.
        b.box(wx+side*.47,y+1.05,z-entryWidth/2+.07,.92,2.1,.08,s.trim,CLOTH);
      }else add(i,wx,z,.18,d,y,h);
      for(const off of [-d*.31,d*.31]){
        const face=wx+(wx===left?-.105:.105);
        b.box(face,y+1.57,z+off,.075,.88,1.02,0x263a38,GLASS);
        f.box(face,y+1.57,z+off,.085,.055,1.08,s.trim,STEEL);
        f.box(face,y+1.57,z+off,.095,.91,.06,s.trim,STEEL);
        if((i+Math.round(Math.abs(x+off)))%3===0){
          f.box(face,y+1.6,z+off,.11,.14,1.12,0x75604a,CLOTH, .23);
          f.box(face,y+1.33,z+off,.10,.11,1.12,0x806b52,CLOTH,-.12);
        }
      }
    }
    // Internal divider with a broad doorway, offset from the front entrance.
    // Keep both end corridors clear of the multi-storey stair runs.
    const part=levels>1?1.5:1.1;
    add(i,x,z-part*.55,.16,part,y,2.58,s.trim,WALL);
    if(levels===1&&d>=5.4)add(i,x,z-d/2+.65,.16,1.05,y,2.58,s.trim,WALL);
    // A wall-side counter/desk/bed, never in the doorway or stair well.
    const propX=x+side*(w/2-.65),propZ=z-(levels>1?.0:d*.28);
    const pW=.65,pD=levels>1?1.5:1.15;
    if(i===0||levels>1){
      const ph=r.kind==='house'?.45:.86;
      add(i,propX,propZ,pW,pD,y,ph,r.kind==='pharmacy'?0xadbdb4:0x675649,r.kind==='pharmacy'?STEEL:CLOTH);
      b.box(propX,y+ph+.04,propZ,pW+.08,.08,pD+.08,r.kind==='house'?0x8c8f76:s.trim,CLOTH);
      if(r.kind==='school')b.box(x+side*(w/2-.14),y+1.7,z,.06,.90,1.85,0x34483f,PAINT);
    }
    // The ceiling must carry the same stair opening as the slab above it.
    // A full-width ceiling box covers the hole from below and blocks the view
    // between storeys, so every floor and the roof get a real cut opening.
    const ceilHole=levels>1?stairFor(r,i):null;
    if(!ceilHole)b.box(x,y+h-.06,z,w+.06,.12,d+.06,s.trim,PAINT);
    else {
      const cy=y+h-.06,th=.12,x0=left-.03,x1=right+.03,z0=back-.03,z1=front+.03;
      const hz0=ceilHole.z-ceilHole.half,hz1=ceilHole.z+ceilHole.half;
      b.box(x,cy,(z0+hz0)/2,x1-x0,th,hz0-z0,s.trim,PAINT);
      b.box(x,cy,(hz1+z1)/2,x1-x0,th,z1-hz1,s.trim,PAINT);
      if(ceilHole.start>x0)b.box((x0+ceilHole.start)/2,cy,ceilHole.z,ceilHole.start-x0,th,hz1-hz0,s.trim,PAINT);
      if(x1>ceilHole.end)b.box((ceilHole.end+x1)/2,cy,ceilHole.z,x1-ceilHole.end,th,hz1-hz0,s.trim,PAINT);
    }
    if(i>0)slab(y,stairFor(r,i-1));
  }
  if(levels>1){
    // Terrace parapets have their own collision plane. No invisible roof edge.
    r.colliders[levels]=[];
    for(const zz of [back,front])add(levels,x,zz,w,.18,levels*STOREY,.97,s.trim);
    for(const wx of [left,right])add(levels,wx,z,.18,d,levels*STOREY,.97,s.trim);
    slab(levels*STOREY,stairFor(r,levels-1));
    for(let i=0;i<levels;i++){
      const t=stairFor(r,i),run=t.end-t.start,n=18,y=i*STOREY;
      for(let j=0;j<n;j++){
        const rise=STOREY/n,yy=y+(j+1)*rise,xx=t.start+(j+.5)*run/n;
        b.box(xx,yy-.085,t.z,run/n+.012,.17,t.half*2,s.floor,WALL);
        b.box(xx-run/n*.44,yy-.18,t.z,.055,.24,t.half*2,s.trim,WALL);
      }
      for(const k of [-1,1]){
        const zz=t.z+k*t.half;
        // Swept rail and low wall on both logical floors keep the opening safe.
        for(const floor of [i,i+1])r.colliders[floor].push({x:(t.start+t.end)/2,z:zz,w:run/2,d:.07,yaw:0});
        for(let j=0;j<5;j++){
          const q=j/4,xx=t.start+q*run,yy=y+q*STOREY;
          b.rod([xx,yy,zz],[xx,yy+.91,zz],.045,s.trim,STEEL,.045,5);
        }
        b.rod([t.start,y+.91,zz],[t.end,y+STOREY+.91,zz],.052,s.trim,STEEL,.052,6);
        // Guard the upper floor's hole independently of the sloping handrail.
        b.rod([t.start,y+STOREY+.9,zz],[t.end,y+STOREY+.9,zz],.042,s.trim,STEEL,.042,5);
      }
    }
    b.box(x,levels*STOREY+.12,z,w+.18,.14,.13,s.trim,PAINT);
  }else if(r.kind==='house')roof(x,z,w+.5,d+.55,STOREY-.04,s.roof);
  else if(r.kind==='fish'||r.kind==='boat')roof(x,z,w+.5,d+.55,STOREY-.04,s.roof);
  else{
    b.box(x,STOREY,z,w+.24,.18,d+.24,s.roof,WALL);
    b.box(fx-side*.49,2.40,z,1.18,.12,d+.1,s.trim,STEEL,0,0,-side*.10);
  }
  if(r.kind==='school'||r.kind==='panchayat'){
    const aw=r.kind==='school'?1.25:1.65,awX=fx-side*aw/2;
    b.box(awX,.06,z,aw,.12,d*.72,s.floor,WALL);
    b.box(awX,2.34,z,aw+.25,.15,d*.72,s.trim,WALL);
    for(const k of [-1,1]){
      const px=fx-side*(aw-.14),pz=z+k*d*.31;
      add(0,px,pz,.18,.24,0,2.30,s.trim,WALL);
      if(r.kind==='panchayat')b.box(px,2.3,pz,.36,.22,.42,0xd2c7ac,WALL);
    }
    if(r.kind==='panchayat')b.box(fx-side*.08,STOREY+.32,z,.20,.44,d*.78,0xd2c7ac,PAINT);
    else for(const p of [-d*.37,-d*.12,d*.12,d*.37])b.box(fx-side*.13,STOREY+1.55,z+p,.12,1.04,.68,0x405454,GLASS);
  }
  if(r.kind==='house'&&levels>1){
    // Kerala-style sunshade under the terrace, not a climb-blocking roof.
    b.box(fx-side*.38,2.36,z,.92,.14,d+.10,s.roof,WALL,0,0,-side*.13);
    b.box(fx-side*.38,STOREY+2.36,z,.92,.14,d+.10,s.roof,WALL,0,0,-side*.13);
    for(let j=0;j<d/.4;j++)f.box(fx-side*.38,2.43,z-d/2+j*.4,.96,.07,.045,0x773b29,CLOTH);
  }
  if(r.kind==='pharmacy'){
    const face=fx-side*.14;
    b.box(face,1.72,z-d*.38,.06,.46,.10,0xdadccb,PAINT);
    b.box(face,1.72,z-d*.38,.06,.10,.46,0xdadccb,PAINT);
    b.box(face-side*.02,1.72,z-d*.38,.06,.38,.085,0x318c61,PAINT);
    b.box(face-side*.02,1.72,z-d*.38,.06,.085,.38,0x318c61,PAINT);
  }
  if(r.kind==='house'&&levels===1)b.box(x,STOREY-.08,z,w,.14,d,s.floor,WALL);
  if(r.kind!=='house'||levels>1||r.ml)sign(r.ml||'വീട്',r.name,fx-side*(levels>1||r.kind==='fish'||r.kind==='boat'?.16:1.13),levels>1?2.94:2.63,z,Math.min(d-.30,4.8),.55,-side*PI/2,{bg:r.kind==='pharmacy'?'#d5e2d3':'#dfd1a9',ink:r.kind==='panchayat'?'#314b67':'#3c584b',border:'#534b3e'});
  // Searchable loot container: a cupboard/sideboard on the ground floor,
  // inside the entrance-side wall and clear of the door lane.
  const loot=lootSpot(r);
  if(loot){
    const face=loot.x+side*.215;
    b.box(loot.x,.44,loot.z,loot.w,.82,loot.d,s.trim,WALL);
    b.box(loot.x,.88,loot.z,loot.w+.06,.08,loot.d+.06,0x8d6b48,CLOTH);
    b.box(face,.46,loot.z,.025,.68,loot.d-.12,0x6f5740,CLOTH);
    b.box(face+side*.015,.50,loot.z,.025,.075,.07,0xc9b37a,STEEL);
    b.box(loot.x,.12,loot.z,loot.w+.04,.09,loot.d+.04,0x4d4034,CLOTH);
  }
  // Weather damage stays visual, no scattered collision in the door lane.
  for(const q of [-1,1])f.box(x+q*w*.34,.31,z+d/2+.10,.9,.43,.035,s.trim,BRICK);
  obstacles.push(...r.colliders[0]);
  feature(r.id,x,z);return r;
}
