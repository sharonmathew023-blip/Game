import * as T from '../vendor/three.module.min.js';
import {STEEL,RUST,PAINT,GLASS,LIGHT} from './geometry.js?v=dz6';
// Tiny geometric registration plates: no per-vehicle texture, font download or
// extra draw call. Front/rear face the correct way, including KL lettering.
const letters={K:['101','110','100','110','101'],L:['100','100','100','100','111'],
  5:['111','100','111','001','111'],8:['111','101','111','101','111'],
  S:['111','100','111','001','111'],R:['110','101','110','101','101'],T:['111','010','010','010','010'],C:['111','100','100','100','111'],2:['111','001','111','100','111'],7:['111','001','010','010','010']};
const shape=new T.Shape();
shape.moveTo(-.40,-.46);shape.lineTo(.40,-.46);shape.lineTo(.46,-.40);
shape.lineTo(.46,.40);shape.lineTo(.40,.46);shape.lineTo(-.40,.46);shape.lineTo(-.46,.40);shape.lineTo(-.46,-.40);shape.closePath();
const shell=new T.ExtrudeGeometry(shape,{depth:.90,bevelEnabled:true,bevelThickness:.05,bevelSize:.04,bevelSegments:1,steps:1,curveSegments:1});
shell.center();shell.computeBoundingBox();
const size=shell.boundingBox.getSize(new T.Vector3());shell.scale(1/size.x,1/size.y,1/size.z);
export function bodyShell(b,x,y,z,w,h,d,color,mat=STEEL){b.add(shell,x,y,z,w,h,d,color,mat)}
export function sideLabel(b,x,y,z,text,unit=.024,color=0x392b24){
  for(let i=0;i<text.length;i++)for(let j=0;j<5;j++)for(let k=0;k<3;k++)
    if(letters[text[i]]?.[j][k]==='1')b.box(x,y+(2-j)*unit,z-Math.sign(x)*(i*4+k-(text.length*4-2)/2)*unit,.009,unit*.92,unit*.92,color,PAINT);
}
export function plate(b,y,z,w=.48,h=.135){
  const side=Math.sign(z),text='KL5827',unit=Math.min(w/(text.length*4+1),h/7);
  b.box(0,y,z,w,h,.026,0xd6d0b1,PAINT);
  for(let i=0;i<text.length;i++)for(let j=0;j<5;j++)for(let k=0;k<3;k++)
    if(letters[text[i]][j][k]==='1')b.box(side*((i*4+k-(text.length*4-2)/2)*unit),y+(2-j)*unit,z+side*.016,unit*.88,unit*.88,.006,0x202521,PAINT);
}
export function wheelDetail(b,x,z,r,depth=.13){
  for(const side of x===0?[-1,1]:[Math.sign(x)]){
    const out=x+side*depth;
    b.rod([out,r,z],[out+side*.02,r,z],r*.64,0x6c6d63,STEEL,r*.60,12);
    b.rod([out+side*.022,r,z],[out+side*.032,r,z],r*.23,0x303633,STEEL,r*.21,10);
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5;
      b.rod([out+side*.025,r+Math.cos(a)*r*.38,z+Math.sin(a)*r*.38],
        [out+side*.037,r+Math.cos(a)*r*.38,z+Math.sin(a)*r*.38],r*.065,0xa19b86,STEEL,r*.065,5);
    }
  }
}
export function sideSeam(b,x,y,z,h,d){
  b.box(x,y,z,.014,h,.018,0x252a25,RUST);
  b.box(x,y-h*.5,z-d/2,.014,.018,d,0x252a25,RUST);
  b.box(x,y+h*.18,z-d*.69,.028,.041,.15,0x9e9a87,STEEL);
}
export function jeepGeometry(b){
  const paint=0x596d58,black=0x252b27,w=1.78,d=3.72;
  b.box(0,.60,0,1.52,.26,3.62,black,RUST);
  bodyShell(b,0,.93,-.38,1.66,.74,2.52,paint);
  bodyShell(b,0,1.05,1.18,1.58,.56,1.32,paint);
  b.box(0,1.37,1.14,1.52,.10,1.29,0x69765f,STEEL,0,0,.025);
  b.box(0,1.72,-.38,1.43,.83,2.45,0x283e39,GLASS);
  bodyShell(b,0,2.18,-.38,1.56,.15,2.51,0x3b4438);
  b.box(0,1.71,.86,1.38,.74,.06,0x324942,GLASS,0,0,0);
  b.box(0,1.73,.90,.055,.75,.065,paint,STEEL);
  for(const side of [-1,1]){
    for(const z of [-1.20,1.17]){
      b.rod([side*.61,.39,z],[side*.91,.39,z],.39,black,RUST,.39,16);
      wheelDetail(b,side*.79,z,.39,.12);
      b.box(side*.79,.82,z,.32,.13,.88,paint,STEEL);
    }
    for(const z of [-1.49,-.43,.83])b.box(side*.735,1.72,z,.08,.84,.08,paint,STEEL);
    sideSeam(b,side*.84,1.0,.2,.59,.93);
    b.box(side*.85,.72,-.39,.03,.16,2.2,0x57472e,RUST);
    b.box(side*.92,1.54,.82,.12,.17,.24,black,STEEL);
    b.rod([side*.73,1.49,.82],[side*.92,1.54,.82],.025,black,STEEL,.025,5);
    b.rod([side*.58,1.16,1.84],[side*.58,1.16,1.91],.15,0xc5b993,GLASS,.15,12);
    b.box(side*.68,.96,-1.68,.17,.17,.06,0x9b3a29,LIGHT);
  }
  b.box(0,1.12,1.865,.8,.46,.035,black,RUST);
  for(let i=0;i<7;i++)b.box((i-3)*.104,1.12,1.891,.036,.39,.025,0x87907f,STEEL);
  b.box(0,.66,1.92,1.75,.18,.15,black,STEEL);
  b.rod([0,1.06,-1.62],[0,1.06,-1.91],.38,black,RUST,.38,16);
  b.rod([0,1.06,-1.91],[0,1.06,-1.94],.19,0x696b5d,STEEL,.19,12);
  b.box(0,2.28,-.05,.56,.12,.20,0x333d36,STEEL);
  for(const [x,c] of [[-.18,0x9c3629],[.18,0x425e80]])b.box(x,2.35,-.05,.23,.11,.18,c,GLASS);
  plate(b,.78,2.01);plate(b,.70,-1.70,.36,.12);
  return {w:1.96,d:4.06};
}
