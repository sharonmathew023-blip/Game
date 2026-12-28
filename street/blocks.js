import * as T from '../vendor/three.module.min.js';
import {Batch, drawn, random, PI, v, WALL, RUST, GLASS, STEEL, LAMP, LIGHT, NEON, BRICK} from './geometry.js?v=dz5';
export const iron=0x4a4741,dark=0x232628,black=0x101518,plaster=0x92877b;
export const pick=(r,arr)=>arr[Math.floor(r(0,arr.length))];

export function group(parent,x=0,y=0,z=0,ry=0){
  const g=new T.Group();
  g.position.set(x,y,z);g.rotation.y=ry;parent.add(g);
  return g;
}
export function plane(parent,map,x,y,z,w,h,angle=0,alpha=1,bright=false){
  const mat=new T.MeshBasicMaterial({map,transparent:true,opacity:alpha,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true});
  if(bright)mat.blending=T.AdditiveBlending;
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat);
  mesh.position.set(x,y,z);mesh.rotation.y=angle;
  parent.add(mesh);
  return mesh;
}
function print(text,ink,bg,vertical=false){
  const r=random(731);
  return drawn(vertical?192:768,vertical?1024:160,(c,w,h)=>{
    if(bg){c.fillStyle=bg;c.fillRect(0,0,w,h)}
    c.textAlign='center';c.textBaseline='middle';
    c.font=vertical?'900 169px sans-serif':'900 108px sans-serif';
    c.fillStyle=ink;
    if(vertical){
      c.shadowBlur=28;c.shadowColor='#fa2e10';
      for(let i=0;i<text.length;i++){
        c.globalAlpha=i===3?.29:1;
        for(let j=0;j<3;j++)c.fillText(text[i],w*.5,h*(i+.56)/text.length,w*.76);
      }
    }else c.fillText(text,w*.5,h*.54,w*.95);
    c.globalCompositeOperation='destination-out';
    for(let i=0;i<1750;i++){
      c.globalAlpha=r(.2,.9);c.fillRect(r(0,w),r(0,h),r(.3,4),r(.3,4));
    }
  });
}
function cable(b,start,end,sag,r=.018,steps=14) {
  let last=start;
  for(let j=1;j<=steps;j++){
    const t=j/steps;
    const cur=start.map((a,i)=>a+t*(end[i]-a)-(i===1?4*sag*t*(1-t):0));
    b.rod(last,cur,r,0x15191a,0,r,5);
    last=cur;
  }
}

export function block(parent,world,r,side,z,w,floors,style) {
  const x=side*r(7.38,8.18), color=pick(r,[0x958677,0x6c6863,0x84786b,0x948b7d,0x73695e]);
  const g=group(parent,x,0,z,-side*PI/2), b=new Batch();
  const h=3.36+floors*2.96, cols=Math.round(w/2.3), bay=w/cols;
  const masonry=style%3===0?BRICK:WALL;
  // Crumbling bays step down from the surviving roof to a broken corner.
  const missing=r()<.5?-1:1;
  b.box(0,1.7,-5.25,w,3.4,10,0x665e55,WALL);
  for(let i=0;i<cols;i++){
    const px=-w/2+bay*(i+.5);
    const cut=missing>0?cols-1-i:i;
    const height=floors-(cut<2?Math.floor(r(1,Math.min(floors,4-cut))):0);
    const top=3.36+2.96*height;
    b.box(px,(top+3.36)/2,-5.19,bay+.001,top-3.36,10,color,masonry);
    b.box(px,top,-4.96,bay,.21,10.21,0x969086,WALL);
    for(let j=0;j<4;j++){
      b.rock(px+r(-.9,.9),top+r(0,.2),r(-1.6,.11),r(.18,.53),r(.12,.62),r(.22,.49),color,WALL,r(-1,1),.2,r(-.6,.6));
      if(cut<2)b.rod([px-.83+.51*j,top,-.19],[px-.92+.51*j,top+r(.24,1.67),r(-.4,.3)],.023,iron,RUST);
    }
    for(let f=0;f<height;f++){
      const y=3.36+(f+.5)*2.96, burnt=r()<.18;
      const ww=bay*(style%2?.67:.59), wh=style%2?1.79:1.55;
      if(!i||f===height-1||style%2===0)b.box(px,y-1.49,-.1,bay,.17,.53,plaster,WALL);
      b.box(px-bay*.45,y,-.115,.16,2.96,.27,color,WALL);
      b.box(px,y,-.165,ww+.24,wh+.23,.12,0x393833,WALL);
      b.box(px,y,-.092,ww,wh,.06,black);
      b.box(px,y-wh*.5-.07,.00,ww+.3,.12,.45,0x90887b,WALL);
      if(!burnt){
        const lit=r()<.105;
        b.box(px,y,-.043,ww-.08,wh-.07,.045,lit?pick(r,[0xffb468,0xf76a2a,0xc7874e]):0x192226,lit?NEON:GLASS);
        b.box(px,y,.01,.057,wh,.095,iron,RUST);
        b.box(px,y+.28,.01,ww,.055,.087,iron);
        if(lit||r()<.16)b.box(px,y+wh*.31,.012,ww,wh*.38,.083,0x393634,RUST,.0,0,r(-.1,.1));
      }else{
        b.rod([px-ww*.47,y-.75,.025],[px+.21,y+.72,.051],.033,iron,RUST);
        for(let l=0;l<3;l++)b.rock(px+r(-.5,.6),y-.77,.08,r(.08,.29),r(.09,.22),.27,0x776755,WALL,0,r(-1,1));
      }
      if(r()<.095&&f<4) {
        b.box(px+.23,y-.99,.146,1,.54,.52,0x787870,RUST);
        for(let j=0;j<5;j++)b.box(px+.2,y-1.15+.08*j,.416,.74,.02,.025,dark);
      }
      if(i===cols-1||!i)for(let j=0;j<4;j++){
        const s=i===0?-1:1;
        b.box(s*(w*.5+.01),y,-1.43-j*2.37,.08,1.71,1.31,0x1b2325,GLASS);
        b.box(s*(w*.5+.06),y-.896,-1.43-j*2.37,.17,.105,1.47,plaster,WALL);
      }
    }
    b.box(px-bay*.5,1.61,-.03,.37,3.22,.64,plaster,WALL);
    b.box(px,1.44,-.173,bay-.15,2.67,.138,black);
    if(r()<.52) {
      const lifted=r(0,1.45);
      b.box(px,1.48+lifted*.5,-.086,bay-.3,2.62-lifted,.071,0x4c5550,RUST);
      for(let j=.32+lifted;j<2.8;j+=.19)b.box(px,j,-.037,bay-.32,.04,.084,iron,STEEL);
    }else{
      b.box(px,1.47,.024,.09,2.62,.087,iron,RUST);
      for(let j=0;j<3;j++)b.box(px,r(.6,2.15),.11+j*.064,bay-.05,r(.14,.25),.07,0x68503a,RUST,0,0,r(-.59,.59));
    }
  }
  b.box(0,3.24,-.097,w,.43,1.01,0x837d71,WALL);
  b.box(0,2.89,.04,w,.36,.46,dark,RUST);
  b.rod([w/2-.27,.13,.21],[w/2-.27,h-.52,.21],.088,iron,RUST);
  if(style%2&&z>-38){
    for(let i=0;i<floors-1;i++){
      const y=3.89+i*2.96;
      b.box(.24,y,.53,3.37,.111,1.45,dark,RUST);
      for(let j=-1.33;j<1.95;j+=.26)b.box(j,y+.5,1.22,.027,1,.03,dark);
      b.box(.24,y+.99,1.22,3.38,.055,.055,iron);
      for(const z0 of [.35,.99])b.rod([-1.26,y,z0],[1.68,y+2.95,z0],.055,dark,RUST);
      for(let j=0;j<12;j++)b.box(-1.22+j*.247,y+.24*j,.66,.26,.043,.66,iron);
    }
  }
  if(style%2===0){
    for(let i=-1;i<=1;i+=2){
      b.rod([i,h,-2],[i*.82,h+2.1,-2],.079,iron);
      b.rod([i,h,-2],[-i*.82,h+1.86,-2],.044,iron);
    }
    b.rod([0,h+1.84,-2],[0,h+4.61,-2],1.45,0x544439,RUST,1.45,16);
    b.rod([0,h+4.59,-2],[0,h+5.42,-2],1.6,iron,RUST,.04,16);
    for(const y of [2,3.36,4.48])b.rod([0,h+y,-2],[0,h+y+.075,-2],1.474,dark,0,1.474,16);
  }
  b.rod([-1.43,h,-3.7],[-1.43,h+4.85,-3.7],.03,dark);
  for(let j=0;j<5;j++)b.box(-1.43,h+4.69-j*.34,-3.7,.93+j*.17,.024,.028,dark);
  b.mesh(g,world,false);
  return g;
}


export function signage(parent,b) {
  const sign=group(parent,-6.18,5.73,-14.36,.23);
  const board=new Batch();
  board.box(0,0,0,1.21,5.22,.34,0x451b16,RUST);
  for(const d of [-1,1]){
    board.box(.572*d,0,.18,.036,5.11,.03,0xfc421d,NEON);
    board.box(0,2.54*d,.18,1.17,.036,.03,0xfb4a1d,NEON);
    board.box(-1.05,d*1.85,0,2.1,.11,.15,iron,RUST);
  }
  board.mesh(sign,b,false);
  const letters=print('HOTEL','#ff7841',null,true);
  plane(sign,letters,0,0,.19,1.11,4.98,0,1.75,true);
  plane(sign,letters,0,0,-.19,1.11,4.98,PI,1.36,true);
  const boards=new Batch();
  boards.box(6.69,4.12,-11,.42,1.77,.31,0x12463e,RUST);
  boards.box(6.69,4.12,-11,1.73,.42,.31,0x12463e,RUST);
  boards.box(6.69,4.12,-10.82,.29,1.56,.07,0x59efb9,NEON);
  boards.box(6.69,4.12,-10.82,1.52,.29,.07,0x59efb9,NEON);
  boards.box(7.62,4.12,-11,1.98,.12,.17,iron);
  boards.mesh(parent,b,false);
  for(const [s,z,t] of [[-1,-9,'LIQUOR'],[1,-15,'PHARMACY'],[-1,-23,'PAWN'],[1,-3,'GARAGE']]){
    plane(parent,print(t,'#d7c0a4','#262420'),s*7.03,3.05,z,5.47,.81,-s*PI/2,.84);
  }
}

export function utilities(g,world,lamps) {
  const b=new Batch();
  for(const pos of [...lamps,v(-3.5,5.2,-24),v(3.76,5.46,-33),v(-3.4,5.41,6)]) {
    const {x,y,z}=pos, s=Math.sign(x), edge=5.89*s;
    b.rod([edge,.03,z],[edge,y-.49,z],.123,0x596162,RUST,.072);
    b.rod([edge,0,z],[edge,.58,z],.24,iron,RUST,.145);
    b.rod([edge,y-.58,z],[edge-.55*s,y+.14,z],.078,iron,STEEL);
    b.rod([edge-.55*s,y+.14,z],[x,y+.14,z],.075,iron,STEEL);
    b.box(x,y+.09,z,1.43,.15,.44,dark,STEEL);
    b.box(x,y,z,1.29,.067,.38,0xb1ffef,LAMP);
    b.box(x,y-.026,z,1.33,.035,.045,iron);
    b.box(edge,1.43,z,.36,.64,.31,0x535553,RUST);
  }
  for(let i=0;i<4;i++){
    const z=-17-i*13,x=(i%2?-1:1)*6.38;
    b.rod([x,0,z],[x,10,z],.162,0x59422d,RUST,.113);
    for(const y of [7.1,8.88,9.51]){
      b.box(x,y,z,2.06,.085,.112,0x624630,RUST);
      for(const s of [-1,1]){
        b.rod([x+s*.91,y,z],[x+s*.91,y+.23,z],.065,black);
        if(i<3)cable(b,[x+s*.91,y+.21,z],[-x+s*.91,y+.21,z-13],.8+(y-7.1)*.5,.025);
      }
    }
  }
  for(const [z,y,offset,sag] of [[-10,8.4,-5,2.15],[-10.11,8.33,-5,1.86],[-14.87,7.55,1,1.84],[-19,10,1,2.8],[-26,7.1,3,2.24],[-29,7.7,-5,1.21],[-1.2,7.9,3,2.17]]){
    cable(b,[-8,y,z],[8,y+.35,z+offset],sag,.029,24);
  }
  for(const s of [-1,1]){
    const x=s*2.36,y=5.28,z=-14.37+s*.15;
    b.rod([x,y+.61,z],[x,y+1.07,z],.035,iron);
    b.box(x,y,z,.492,1.29,.361,0x8a5b20,RUST,0,-.21,.07*s);
    for(let j=-1;j<=1;j++){
      b.rod([x,y+.38*j,z+.17],[x,y+.38*j,z+.246],.153,j===1?0xff240c:black,j===1?LIGHT:0,.15,14);
      b.box(x,y+.38*j+.15,z+.26,.31,.037,.27,iron);
    }
  }
  b.mesh(g,world,false);
}
