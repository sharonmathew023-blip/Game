import {BUILDING_SITES} from './buildings.js?v=dz62';
// Full-screen route map logic: world coordinates, places, roads, bridges, fog
// of war and touch picking. Drawing uses a plain 2D canvas, separate from the
// enemy radar and without any WebGL pass.

import {WORLD_BOUNDS,CANAL_Z,PAVED_ROADS,SIDE_PATHS,NEW_PLACES,REFUGEE_SITES,TERRACES} from './world-layout.js?v=dz57';
export const MAP_BOUNDS=WORLD_BOUNDS;
export {CANAL_Z};
export const FOG_CELL=6;
export const OBJECTIVE={id:'hero-veedu',x:-12.4,z:-39.6,name:'Hero Veedu',ml:'ഹീറോ വീട്'};

// type: zone (big label), poi (tap marker), objective, bridge, road
export const MAP_PLACES=[
  {id:'busstand',name:'Bus Stand',ml:'ബസ് സ്റ്റാൻഡ്',x:0,z:-164.8,type:'zone'},
  {id:'town',name:'Town',ml:'പട്ടണം',x:0,z:-83,type:'zone'},
  {id:'village',name:'Village',ml:'ഗ്രാമം',x:0,z:-6,type:'zone'},
  {id:'hero-veedu',name:'Hero Veedu',ml:'ഹീറോ വീട്',x:OBJECTIVE.x,z:OBJECTIVE.z,type:'objective'},
  {id:'chayakkada',name:'Chayakkada',ml:'ചായക്കട',x:-8.3,z:-6.2,type:'poi'},
  {id:'pharmacy',name:'Pharmacy',ml:'മെഡിക്കൽ സ്റ്റോർ',x:9.2,z:-73,type:'poi'},
  {id:'workshop',name:'Workshop',ml:'വർക്ക്‌ഷോപ്പ്',x:-9.2,z:-94,type:'poi'},
  {id:'bus-tea',name:'Bus Stand Chayakkada',ml:'ബസ് സ്റ്റാൻഡ് ചായക്കട',x:15.8,z:-164.2,type:'poi'},
  {id:'main-road',name:'Main Road',ml:'പ്രധാന റോഡ്',x:0,z:-115,type:'road'},
  {id:'west-shortcut',name:'West Shortcut',ml:'പടിഞ്ഞാറൻ ഇടവഴി',x:-21,z:-79,type:'road'},
  {id:'east-shortcut',name:'East Shortcut',ml:'കിഴക്കൻ ഇടവഴി',x:21,z:-79,type:'road'},
  {id:'main-bridge',name:'Thodu Bridge',ml:'തോട് പാലം',x:0,z:CANAL_Z,type:'bridge'},
  {id:'west-bridge',name:'Thodu Bridge',ml:'തോട് പാലം',x:-21,z:CANAL_Z,type:'bridge'},
  {id:'east-bridge',name:'Thodu Bridge',ml:'തോട് പാലം',x:21,z:CANAL_Z,type:'bridge'},
  ...NEW_PLACES,
  ...BUILDING_SITES.filter(b=>b.id!=='school').map(b=>({id:b.id,name:b.name,ml:b.ml,x:b.x,z:b.z,type:'poi'})),
  ...REFUGEE_SITES.map(s=>({id:s.id,name:s.name,ml:s.ml,x:s.x,z:s.z,type:'poi'})),
  ...TERRACES.map(t=>({id:t.id,name:t.name,ml:'ടെറസ്',x:t.access.x,z:t.access.z,type:'poi'}))
];

export const MAP_ROADS=[...SIDE_PATHS,...PAVED_ROADS];

export const MAP_LEGEND=[
  {ml:'പ്രധാന റോഡ്',en:'Main road',color:'#c9c3ad'},
  {ml:'ഇടവഴി',en:'Shortcut',color:'#8d8870'},
  {ml:'തോട് പാലം',en:'Thodu bridge',color:'#69b8a4'},
  {ml:'സ്ഥലം',en:'Place',color:'#8ee0c6'},
  {ml:'തിരയൽ',en:'Loot',color:'#ffd166'},
  {ml:'തിരഞ്ഞു',en:'Searched',color:'#6f7772'},
  {ml:'ലക്ഷ്യം',en:'Objective',color:'#ffb45d'},
  {ml:'നീ',en:'You',color:'#ffffff'}
];

export function distanceTo(x,z,target){
  if(!target||!Number.isFinite(x)||!Number.isFinite(z))return 0;
  return Math.hypot(x-target.x,z-target.z);
}
export function objectiveDistance(player,target=OBJECTIVE){
  return distanceTo(player.x,player.z,target);
}
export function formatDistance(metres){
  const m=Math.max(0,Number(metres)||0);
  if(m>=1000)return (m/1000).toFixed(1)+' km';
  return Math.round(m)+' m';
}
export function playerArrowAngle(yaw){return yaw?-yaw:0}

// Map projection: north (smaller z) is at the top.
export function mapTransform(width,height,pad=22,bounds=MAP_BOUNDS){
  const w=Math.max(1,width-pad*2),h=Math.max(1,height-pad*2);
  const sx=w/(bounds.xMax-bounds.xMin),sz=h/(bounds.zMax-bounds.zMin);
  return {
    x:x=>pad+(x-bounds.xMin)*sx,
    y:z=>pad+(z-bounds.zMin)*sz,
    worldX:px=>bounds.xMin+(px-pad)/sx,
    worldZ:py=>bounds.zMin+(py-pad)/sz,
    sx,sz,pad,width,height
  };
}

// A world position maps to a canvas pixel. Used by touch picking.
export function placeAt(px,py,width,height,places=MAP_PLACES,radius=28){
  const t=mapTransform(width,height);
  let best=null,dist=radius;
  for(const place of places){
    const d=Math.hypot(t.x(place.x)-px,t.y(place.z)-py);
    if(d<=dist){dist=d;best=place}
  }
  return best;
}

// ---- Fog of war ------------------------------------------------------------
export function createFog(bounds=MAP_BOUNDS){
  const cols=Math.ceil((bounds.xMax-bounds.xMin)/FOG_CELL),rows=Math.ceil((bounds.zMax-bounds.zMin)/FOG_CELL);
  return {cols,rows,visited:new Uint8Array(cols*rows),bounds};
}
export function fogIndex(fog,x,z){
  const {bounds,cols,rows}=fog;
  const cx=Math.floor((x-bounds.xMin)/FOG_CELL),cz=Math.floor((z-bounds.zMin)/FOG_CELL);
  if(cx<0||cz<0||cx>=cols||cz>=rows)return -1;
  return cz*cols+cx;
}
export function isVisited(fog,x,z){
  const i=fogIndex(fog,x,z);
  return i>=0&&fog.visited[i]===1;
}
export function markVisited(fog,x,z,radius=12){
  const {bounds,cols,rows}=fog;let changed=false;
  const r=Math.max(0,radius);
  for(let cz=0;cz<rows;cz++)for(let cx=0;cx<cols;cx++){
    const wx=bounds.xMin+(cx+.5)*FOG_CELL,wz=bounds.zMin+(cz+.5)*FOG_CELL;
    if(Math.hypot(wx-x,wz-z)<=r){
      const i=cz*cols+cx;
      if(!fog.visited[i]){fog.visited[i]=1;changed=true}
    }
  }
  return changed;
}
export function visitedCount(fog){
  let n=0;for(let i=0;i<fog.visited.length;i++)if(fog.visited[i])n++;return n;
}
export function fogCode(fog){
  let out='';
  for(let i=0;i<fog.visited.length;i+=6){
    let v=0;
    for(let j=0;j<6&&i+j<fog.visited.length;j++)if(fog.visited[i+j])v|=1<<j;
    out+='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'[v];
  }
  return out;
}
export function applyFogCode(fog,code){
  if(typeof code!=='string')return fog;
  const map='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
  for(let i=0;i<fog.visited.length;i+=6){
    const v=map.indexOf(code[i/6]);
    if(v<0)continue;
    for(let j=0;j<6&&i+j<fog.visited.length;j++)fog.visited[i+j]=(v>>j)&1;
  }
  return fog;
}
export function loadFog(storage){
  const fog=createFog();
  try{
    const code=storage.getItem('dz-map-fog-v2');
    if(code)applyFogCode(fog,code);
    else {
      const old=applyFogCode(createFog({xMin:-32,xMax:32,zMin:-170,zMax:10}),storage.getItem('dz-map-fog'));
      for(let i=0;i<old.visited.length;i++)if(old.visited[i]){
        const x=old.bounds.xMin+(i%old.cols+.5)*FOG_CELL,z=old.bounds.zMin+(Math.floor(i/old.cols)+.5)*FOG_CELL;
        markVisited(fog,x,z,FOG_CELL);
      }
    }
  }catch{}
  return fog;
}
export function saveFog(storage,fog){
  try{storage.setItem('dz-map-fog-v2',fogCode(fog))}catch{}
}
export function resetFog(fog){
  fog.visited.fill(0);
  return fog;
}

// ---- Canvas drawing --------------------------------------------------------
export function drawMap(g,width,height,state){
  const {player={x:0,z:0,yaw:Math.PI},fog=createFog(),markers=true,hint=null,selected=null,objective=OBJECTIVE,loot=[]}=state;
  const t=mapTransform(width,height);
  g.clearRect(0,0,width,height);
  // Base terrain.
  g.fillStyle='#0a1513';g.fillRect(0,0,width,height);
  g.fillStyle='#12211b';g.fillRect(t.pad,t.pad,width-t.pad*2,height-t.pad*2);
  // River (thodu).
  const cy=t.y(CANAL_Z),th=Math.max(5,(3.4)*t.sz);
  g.fillStyle='#1d4d48';g.fillRect(t.pad,cy-th/2,width-t.pad*2,th);
  g.strokeStyle='#3c7f72';g.lineWidth=1;g.strokeRect(t.pad+.5,cy-th/2+.5,width-t.pad*2-1,th-1);
  // Roads.
  for(const r of MAP_ROADS){
    const x=t.x(r.x-r.w/2),y=t.y(r.z-r.d/2),w=r.w*t.sx,h=r.d*t.sz;
    g.fillStyle=r.type==='bridge'?'#6fb7a6':r.type==='main'?'#615f55':r.type==='yard'?'#3d423b':'#45443d';
    g.fillRect(x,y,w,h);
    if(r.type==='main'){
      g.strokeStyle='rgba(230,226,200,.5)';g.lineWidth=1;g.setLineDash([5,5]);
      g.beginPath();g.moveTo(t.x(0),t.y(MAP_BOUNDS.zMin+4));g.lineTo(t.x(0),t.y(MAP_BOUNDS.zMax-4));g.stroke();g.setLineDash([]);
    }
  }
  // Building blocks as subtle blocks.
  g.fillStyle='#1d2d27';
  for(const b of [[-13,-17,10,12],[13,-17,10,12],[-13,-43,10,12],[13,-43,10,12],[-9,-66,5,8],[9,-66,5,8],[-9,-75,5,8],[9,-75,5,8],[-9,-96,5,8],[9,-96,5,8],[-9,-106,5,8],[9,-106,5,8],[-34,-48,8,11],[34,-109,5.5,4.5],[-13,22,8,8],[13,22,8,8],[-8.3,-6,4,6],[15.8,-165,6,4]]){
    g.fillRect(t.x(b[0]-b[2]/2),t.y(b[1]-b[3]/2),b[2]*t.sx,b[3]*t.sz);
  }
  // Fog of war: unvisited cells stay dim.
  const {bounds,cols,rows,visited}=fog;
  g.fillStyle='rgba(3,7,7,.68)';
  for(let cz=0;cz<rows;cz++)for(let cx=0;cx<cols;cx++){
    if(visited[cz*cols+cx])continue;
    const wx=bounds.xMin+cx*FOG_CELL,wz=bounds.zMin+cz*FOG_CELL;
    g.fillRect(t.x(wx),t.y(wz),FOG_CELL*t.sx+.5,FOG_CELL*t.sz+.5);
  }
  // Markers.
  const circle=(x,y,r,fill,stroke)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=1.5;g.stroke()}};
  if(markers)for(const b of loot){
    const x=t.x(b.x),y=t.y(b.z);
    if(b.searched){circle(x,y,3,'#6f7772','#18201d')}
    else{
      circle(x,y,5.5,'#ffd166','#2a1a04');
      g.fillStyle='#221400';g.font='700 10px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';
      g.fillText('?',x,y+.5);g.textBaseline='alphabetic';
    }
  }
  for(const p of MAP_PLACES){
    const x=t.x(p.x),y=t.y(p.z);
    if(p.type==='zone'){
      g.fillStyle='rgba(255,246,228,.78)';g.font='700 '+Math.max(10,Math.min(13,width/32))+'px Arial,sans-serif';g.textAlign='center';
      g.fillText(p.name.toUpperCase(),x,y-8);
      circle(x,y,3,'#d9cba6');
    }else if(p.type==='bridge'){
      circle(x,y,3.5,'#69b8a4');
    }else if(p.type==='road'){
      circle(x,y,3,'#9d9884');
    }else if(p.type==='poi'){
      const on=selected&&selected.id===p.id;
      circle(x,y,on?6:4.5,on?'#ffb45d':'#8ee0c6','#04110f');
      g.fillStyle='rgba(255,246,228,.82)';g.font='600 9px Arial,sans-serif';g.textAlign='center';
      g.fillText(p.name,x,y+15);
    }
  }
  // Objective marker with live distance.
  if(objective){
    const ox=t.x(objective.x),oy=t.y(objective.z);
    g.save();g.translate(ox,oy);g.rotate(Math.PI/4);
    g.fillStyle='#ffb45d';g.fillRect(-6,-6,12,12);g.strokeStyle='#2a1502';g.lineWidth=1.5;g.strokeRect(-6,-6,12,12);g.restore();
    const dist=formatDistance(distanceTo(player.x,player.z,objective));
    g.font='700 10px Arial,sans-serif';g.textAlign='center';g.fillStyle='#ffd08f';
    g.fillText(objective.name+' · '+dist,ox,oy+19);
  }
  // Optional weapon hint marker.
  if(hint&&markers){
    const hx=t.x(hint.x),hy=t.y(hint.z);
    circle(hx,hy,6,'rgba(255,180,93,.22)','#ffb45d');
    circle(hx,hy,2.5,'#ffb45d');
    g.fillStyle='#ffd08f';g.font='700 9px Arial,sans-serif';g.textAlign='center';
    g.fillText(hint.name,hx,hy-10);
  }
  // Player arrow.
  const px=t.x(player.x),py=t.y(player.z);
  g.save();g.translate(px,py);g.rotate(playerArrowAngle(player.yaw||0));
  g.beginPath();g.moveTo(0,-10);g.lineTo(7,8);g.lineTo(0,4);g.lineTo(-7,8);g.closePath();
  g.fillStyle='#ffffff';g.fill();g.strokeStyle='#0b1413';g.lineWidth=1.5;g.stroke();g.restore();
  return t;
}

// Small UI state helper so open/close and selection are easy to test.
export function createMapState(){
  let open=false,selected=null;
  return {
    get open(){return open},
    get selected(){return selected},
    openMap(place=null){open=true;selected=place;return true},
    closeMap(){open=false;selected=null;return false},
    select(place){selected=place||null;return selected},
    toggle(place=null){return open?this.closeMap():this.openMap(place)}
  };
}

export function selectedInfo(place,player){
  if(!place)return null;
  return {
    id:place.id,name:place.name,ml:place.ml,
    distance:distanceTo(player.x,player.z,place),
    text:place.name+' · '+place.ml,
    distanceText:formatDistance(distanceTo(player.x,player.z,place))
  };
}
