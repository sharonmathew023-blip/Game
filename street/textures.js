// Procedural, tileable canvas textures. Everything is drawn in code so the
// game stays offline and small. Generators are pure pixel functions so tests
// can check them without a browser canvas.

export const TEXTURE_SIZE=256;
export const TEXTURE_NAMES=['road','mud','grass','paddy','laterite','plaster','rooftile','shutter','paint','cloth','concrete','glass'];

const TAU=Math.PI*2;
export function frac(x){return x-Math.floor(x)}

// Periodic lattice noise: x,y are in tile units, period is the lattice size.
export function valueNoise(x,y,period,seed=0){
  const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;
  const sx=xf*xf*(3-2*xf),sy=yf*yf*(3-2*yf);
  const w=(i,j)=>{
    const ix=((i%period)+period)%period,iy=((j%period)+period)%period;
    let h=Math.imul(ix+1,374761393)^Math.imul(iy+1,668265263)^Math.imul(seed+1,1442695041);
    h=Math.imul(h^(h>>>13),1274126177);
    return ((h^(h>>>16))>>>0)/4294967295;
  };
  return (w(xi,yi)*(1-sx)+w(xi+1,yi)*sx)*(1-sy)+(w(xi,yi+1)*(1-sx)+w(xi+1,yi+1)*sx)*sy;
}
// Four octaves of wrapped noise. Both inputs wrap at 1, so the result tiles.
export function fbm(u,v,freq,seed=0,octaves=4){
  let sum=0,amp=.5,norm=0,f=freq;
  for(let o=0;o<octaves;o++){
    sum+=amp*valueNoise(u*f,v*f,Math.max(1,Math.round(f)),seed+o*17);
    norm+=amp;amp*=.5;f*=2;
  }
  return sum/norm;
}

const clamp255=x=>x<0?0:x>255?255:x;

function rgbToHsl(r,g,b){
  r/=255;g/=255;b/=255;
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b);
  let h=0,s=0;const l=(mx+mn)/2;
  if(mx!==mn){
    const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);
    if(mx===r)h=(g-b)/d+(g<b?6:0);
    else if(mx===g)h=(b-r)/d+2;
    else h=(r-g)/d+4;
    h/=6;
  }
  return [h,s,l];
}
function hslToRgb(h,s,l){
  const f=n=>{const k=(n+h*12)%12,a=s*Math.min(l,1-l);return 255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))};
  return [f(0),f(8),f(4)];
}

// Each generator gets (u,v) in [0,1) and returns [r,g,b,a]. All patterns use
// wrapped coordinates so the edges meet when the texture repeats.
export const GENERATORS={
  road(u,v){
    const grain=fbm(u,v,32,11,3);
    const patch=fbm(u,v,3,23,4);
    const crack=Math.abs(fbm(u,v,5,41,3)-.5);
    const speck=((Math.imul(((u*256)|0)+1,73856093)^Math.imul(((v*256)|0)+1,19349663))>>>0)%97/97;
    let base=54+grain*26+(patch-.5)*20;
    if(crack<.018)base*=.62; // tar cracks
    if(patch>.58)base+=10;    // repaired patch
    const puddle=Math.max(0,fbm(u,v,2,67,3)-.55);
    // Wet tar has a blue-green sheen in the puddles.
    let r=base*1.02+speck*10-14*puddle;
    let g=base*1.07+speck*9+6*puddle;
    let b=base*1.02+speck*8+18*puddle;
    // Faint worn white edge flecks.
    if(grain>.72&&v>.48&&v<.52) {r+=46;g+=46;b+=40}
    return [clamp255(r),clamp255(g),clamp255(b),255];
  },
  mud(u,v){
    const n=fbm(u,v,9,101,4),fine=fbm(u,v,28,131,3);
    const rut=Math.abs(Math.sin((u*2+valueNoise(u*4,v*4,4,7)*.35)*TAU));
    let base=92+(n-.5)*52+(fine-.5)*22;
    base-=(1-rut)*14;
    const r=base*1.32+18,g=base*.96+6,b=base*.68;
    return [clamp255(r),clamp255(g),clamp255(b),255];
  },
  grass(u,v){
    const n=fbm(u,v,10,151,4),fine=fbm(u,v,40,161,3);
    const blade=valueNoise(u*64,v*22,64,171);
    let base=58+(n-.5)*40+(fine-.5)*26+(blade-.5)*22;
    return [clamp255(base*.62+12),clamp255(base*1.25+20),clamp255(base*.52+8),255];
  },
  paddy(u,v){
    const ripple=fbm(u,v,6,201,4),fine=fbm(u,v,30,211,3);
    // Flooded paddy: dark water with green seedling rows.
    const row=Math.sin((u*6+valueNoise(u*3,v*3,3,3)*.22)*TAU);
    const seedling=row>.72?1:0;
    let base=34+(ripple-.5)*20+(fine-.5)*10;
    let r=base*.5+seedling*14,g=base*1.18+seedling*34+10,b=base*.92+seedling*10;
    return [clamp255(r),clamp255(g),clamp255(b),255];
  },
  laterite(u,v){
    // Cut laterite blocks in staggered courses.
    const rows=8,cols=4;
    const fy=v*rows,fx=u*cols+.5*((Math.floor(fy))%2);
    const ex=frac(fx),ey=frac(fy);
    const mortar=Math.min(ex,1-ex)<.045||Math.min(ey,1-ey)<.06;
    const id=((Math.floor(fx)%cols)+cols)%cols*31+Math.floor(fy)*17;
    const tone=((Math.sin(id*12.9898)*43758.5453)%1+1)%1;
    const grain=fbm(u,v,24,301,3);
    let base=112+(tone-.5)*38+(grain-.5)*34;
    if(mortar){base*=.62;return [clamp255(base*1.12),clamp255(base*.98),clamp255(base*.86),255]}
    // Porous laterite holes.
    const hole=grain>.75?18:0;
    return [clamp255(base*1.34+hole),clamp255(base*.76+hole*.5),clamp255(base*.56+hole*.4),255];
  },
  plaster(u,v){
    const n=fbm(u,v,7,401,4),fine=fbm(u,v,34,411,3);
    // Vertical rain stains that wrap around the tile.
    const streak=fbm(u*2.5,v*.35,6,421,4);
    let base=196+(n-.5)*36+(fine-.5)*18;
    base-=Math.max(0,streak-.52)*92;
    return [clamp255(base*1.03),clamp255(base*1.0),clamp255(base*.93),255];
  },
  rooftile(u,v){
    // Clay tiles in overlapping runs, staggered every other row.
    const rows=7,cols=5;
    const fy=v*rows,fx=u*cols;
    const ridge=frac(fx);
    const arch=Math.abs(ridge-.5)*2;
    const row=Math.floor(fy),ey=frac(fy);
    const overlap=ey<.14?1:0;
    const id=(row*13+Math.floor(fx))%17;
    const tone=((Math.sin(id*7.13)*1358.4)%1+1)%1;
    const grain=fbm(u,v,30,501,3);
    let base=136+(tone-.5)*42+(grain-.5)*24-arch*28;
    if(overlap)base*=.72;
    return [clamp255(base*1.34),clamp255(base*.63),clamp255(base*.44),255];
  },
  shutter(u,v){
    // Corrugated rolling shutter slats with wear.
    const slat=frac(v*16);
    const groove=slat<.16||slat>.92?1:0;
    const ridge=Math.sin(v*16*TAU);
    const rust=fbm(u,v,12,601,4);
    const scratch=fbm(u,v,46,611,2);
    let base=132+ridge*18+(scratch-.5)*16;
    if(groove)base*=.58;
    const rustAmt=Math.max(0,rust-.58)*2.2;
    let r=base*.92+rustAmt*68,g=base*.98+rustAmt*24,b=base*1.0+rustAmt*4;
    return [clamp255(r),clamp255(g),clamp255(b),255];
  },
  paint(u,v){
    // Vehicle paint with faint scratches and dirt near the lower edge.
    const n=fbm(u,v,8,701,3),fine=fbm(u,v,36,711,2);
    const scratch=fbm(u*3.2,v*.85,18,721,3);
    let shade=224+(n-.5)*20+(fine-.5)*10;
    if(scratch>.66)shade-=34;
    const dirt=Math.max(0,v-.78)*2.2;
    let r=shade*1.0-dirt*36,g=shade*1.0-dirt*40,b=shade*1.0-dirt*46;
    return [clamp255(r),clamp255(g),clamp255(b),255];
  },
  cloth(u,v){
    // Woven cloth weave with soft folds.
    const warp=Math.sin(u*64*TAU),weft=Math.sin(v*64*TAU);
    const fold=fbm(u,v,5,801,3);
    const weave=(warp*.5+.5)*.5+(weft*.5+.5)*.5;
    let base=180+(weave-.5)*22+(fold-.5)*42;
    return [clamp255(base*1.0),clamp255(base*.98),clamp255(base*.94),255];
  },
  concrete(u,v){
    // Stained bus stand floor slabs with expansion joints and grit.
    const n=fbm(u,v,8,901,4),fine=fbm(u,v,36,911,3),stain=fbm(u,v,3,921,4);
    const joint=Math.min(frac(u*2),1-frac(u*2))<.018||Math.min(frac(v*2),1-frac(v*2))<.018;
    let base=128+(n-.5)*30+(fine-.5)*18-Math.max(0,stain-.56)*52;
    if(joint)base*=.55;
    return [clamp255(base*1.02),clamp255(base*1.0),clamp255(base*.94),255];
  },
  glass(u,v){
    // Dirty glass with spider cracks from one impact point.
    const grime=fbm(u,v,9,951,3),fine=fbm(u,v,40,961,2);
    let base=150+(grime-.5)*34+(fine-.5)*14;
    const cx=.62,cy=.38,dx=u-cx,dy=v-cy,dist=Math.hypot(dx,dy),ang=Math.atan2(dy,dx);
    const spoke=Math.abs(Math.sin(ang*9+valueNoise(u*6,v*6,6,7)*.8))<.08&&dist<.42;
    const ring=Math.abs(dist-.16)<.012||Math.abs(dist-.28)<.01;
    if(spoke||ring)base+=64;
    return [clamp255(base*.86),clamp255(base*1.0),clamp255(base*1.03),255];
  }
};

export function generateTextureData(name,size=TEXTURE_SIZE){
  const gen=GENERATORS[name];
  if(!gen)throw Error('Unknown texture '+name);
  const data=new Uint8ClampedArray(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const px=gen((x+.5)/size,(y+.5)/size),i=(y*size+x)*4;
    data[i]=px[0];data[i+1]=px[1];data[i+2]=px[2];data[i+3]=px[3];
  }
  return data;
}

export function textureStats(data){
  let sum=0,sumSq=0,count=data.length/4;
  for(let i=0;i<data.length;i+=4){
    const l=data[i]*.2126+data[i+1]*.7152+data[i+2]*.0722;
    sum+=l;sumSq+=l*l;
  }
  const mean=sum/count;
  return {mean,variance:sumSq/count-mean*mean};
}

export function makeTextureCanvas(name,size=TEXTURE_SIZE){
  if(typeof document==='undefined'||!document.createElement)return null;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  if(!ctx||!ctx.createImageData)return null;
  const image=ctx.createImageData(size,size);
  image.data.set(generateTextureData(name,size));
  ctx.putImageData(image,0,0);
  return canvas;
}

// Build Three.js textures once. Anisotropy is raised only when the GPU
// reports support, so iPhone Safari keeps working with the default value.
export function createProceduralTextures(THREE,maxAnisotropy=1){
  const out={};
  const aniso=Math.max(1,Math.min(8,Math.floor(Number(maxAnisotropy)||1)));
  for(const name of TEXTURE_NAMES){
    const canvas=makeTextureCanvas(name);
    if(!canvas)continue;
    const texture=new THREE.CanvasTexture(canvas);
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
    texture.magFilter=THREE.LinearFilter;
    texture.minFilter=THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps=true;
    try{texture.anisotropy=aniso}catch{}
    texture.needsUpdate=true;
    out[name]=texture;
  }
  return out;
}

// Average time to generate all textures, in milliseconds. Tests use this to
// guard against a slow start-up on phones.
export function generationCost(size=TEXTURE_SIZE){
  const started=Date.now();
  let pixels=0;
  for(const name of TEXTURE_NAMES){generateTextureData(name,size);pixels+=size*size}
  return {ms:Date.now()-started,pixels,textures:TEXTURE_NAMES.length};
}

// WebGL 2 texture array: each repeating material gets its own layer and mipmaps,
// but all twelve layers occupy just ONE fragment texture unit.
export function createProceduralArray(THREE,maxAnisotropy=1,size=TEXTURE_SIZE){
  const data=new Uint8Array(size*size*4*TEXTURE_NAMES.length);
  for(const [i,name] of TEXTURE_NAMES.entries()){
    const tile=generateTextureData(name,size);
    // Match CanvasTexture's flipped Y orientation.
    for(let y=0;y<size;y++){
      const stride=size*4;
      data.set(tile.subarray(y*stride,(y+1)*stride),(i*size+size-1-y)*stride);
    }
  }
  const texture=new THREE.DataArrayTexture(data,size,size,TEXTURE_NAMES.length);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.magFilter=THREE.LinearFilter;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.anisotropy=Math.max(1,Math.min(8,Math.floor(Number(maxAnisotropy)||1)));
  texture.needsUpdate=true;
  return texture;
}
