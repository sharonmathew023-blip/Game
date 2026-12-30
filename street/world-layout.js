// Shared coordinates for rendering, navigation, spawning and the route map.
export const WORLD_BOUNDS={xMin:-48,xMax:48,zMin:-190,zMax:70};
export const CANAL_Z=-32;
const region=(id,name,ml,zMin,zMax,xMin=-48,xMax=48)=>({id,name,ml,zMin,zMax,xMin,xMax});
export const WORLD_ZONES=[
  region('school','School','സ്കൂൾ',-59,-38,-48,-30),
  region('petrol','Petrol Pump','പെട്രോൾ പമ്പ്',-126,-103,30,48),
  region('pharmacy','Pharmacy Road','മെഡിക്കൽ സ്റ്റോർ',-78,-68),
  region('paddy','Paddy Field Road','വയൽ റോഡ്',34,70),
  region('junction','Temple & Church Junction','അമ്പലം പള്ളി കവല',10,34),
  region('village','Village','ഗ്രാമം',-55,10),
  region('town','Town','പട്ടണം',-115,-55),
  region('busstand','KSRTC Bus Stand','ബസ് സ്റ്റാൻഡ്',-190,-115)
];
export function worldZoneAt(x,z){
  const b=WORLD_BOUNDS;
  if(!Number.isFinite(x)||!Number.isFinite(z)||x<b.xMin||x>b.xMax||z<b.zMin||z>b.zMax)return null;
  return WORLD_ZONES.find(a=>x>=a.xMin&&x<=a.xMax&&(z>a.zMin||z===b.zMin&&a.zMin===b.zMin)&&z<=a.zMax)||null;
}
const rect=(x,z,w,d,type)=>({x,z,w,d,type,xMin:x-w/2,xMax:x+w/2,zMin:z-d/2,zMax:z+d/2});
export const contains=(r,x,z)=>x>=r.xMin&&x<=r.xMax&&z>=r.zMin&&z<=r.zMax;
export const PAVED_ROADS=[
  rect(0,-60,7.6,260,'main'),rect(0,-83,61,6.4,'lane'),rect(0,-132,50,5.8,'lane'),
  rect(0,-147,48,27,'yard'),...[-40,40].map(x=>rect(x,-61,3.8,234,'lane')),
  ...[-178,52].map(z=>rect(0,z,83.8,4,'lane')),
  ...[-40,-21,0,21,40].map(x=>rect(x,CANAL_Z,x===0?7.6:3.8,4.4,'bridge'))
];
export const SIDE_PATHS=[
  ...[-21,21].map(x=>rect(x,-79,2.8,146,'lane')),
  ...[-12,-25,-48,-61,-110,-145].map(z=>rect(0,z,44,2.7,'lane')),
  ...[-110,-61,-12,20].map(z=>rect(0,z,82,2.8,'lane'))
];
export const NEW_PLACES=[
  {id:'school',name:'School',ml:'സ്കൂൾ',x:-34,z:-48,type:'poi'},
  {id:'petrol',name:'Petrol Pump',ml:'പെട്രോൾ പമ്പ്',x:34,z:-115,type:'poi'},
  {id:'pharmacy-road',name:'Pharmacy Road',ml:'മെഡിക്കൽ സ്റ്റോർ',x:0,z:-72,type:'road'},
  {id:'paddy',name:'Paddy Field Road',ml:'വയൽ റോഡ്',x:0,z:52,type:'zone'},
  {id:'temple',name:'Temple',ml:'അമ്പലം',x:-13,z:22,type:'poi'},
  {id:'church',name:'Church',ml:'പള്ളി',x:13,z:22,type:'poi'},
  {id:'outer-west-bridge',name:'West Thodu Bridge',ml:'തോട് പാലം',x:-40,z:CANAL_Z,type:'bridge'},
  {id:'outer-east-bridge',name:'East Thodu Bridge',ml:'തോട് പാലം',x:40,z:CANAL_Z,type:'bridge'}
];
// The hero's home compound remains a safe story location, including its gate.
export function safeWorld(x,z){return x>=-19.5&&x<=-5.5&&z>=-51.5&&z<=-34.5}

// Marked house terraces. The access point is on open ground beside the house;
// the roof point is solid to walking zombies, so shooting from above stays safe.
export const TERRACES=[
  {id:'west-house',name:'West House Terrace',x:-26,z:-4,access:{x:-22.4,z:-4},height:2.9,halfW:2.0,halfD:2.1},
  {id:'east-house',name:'East House Terrace',x:26,z:-45,access:{x:22.2,z:-45},height:2.9,halfW:2.1,halfD:2.1},
  {id:'town-house',name:'Town House Terrace',x:30,z:-91,access:{x:24.2,z:-91},height:2.9,halfW:1.9,halfD:2.0}
];
export function terraceNear(x,z,radius=2.2){
  let best=null,dist=radius;
  for(const t of TERRACES){
    const d=Math.hypot(x-t.access.x,z-t.access.z);
    if(d<=dist){dist=d;best=t}
  }
  return best;
}

// Boat finale: the jetty engine wakes daytime infected within earshot.
export const BOAT_FINALE={id:'boat-finale',name:'Boat Jetty',x:1.2,z:-12.8,radius:3.2,noise:3.6,wakeRadius:46};
export function boatFinaleNear(x,z,radius=BOAT_FINALE.radius){
  return Math.hypot(x-BOAT_FINALE.x,z-BOAT_FINALE.z)<=radius;
}

// Refugee camps that answer a beacon signal.
export const REFUGEE_SITES=[
  {id:'school-camp',name:'School Camp',ml:'സ്കൂൾ ക്യാമ്പ്',x:-39,z:-48},
  {id:'paddy-camp',name:'Paddy Camp',ml:'വയൽ ക്യാമ്പ്',x:35,z:52},
  {id:'bus-camp',name:'Bus Stand Camp',ml:'ബസ് സ്റ്റാൻഡ് ക്യാമ്പ്',x:-20,z:-147}
];
export function nearestRefugee(x,z,radius=80){
  let best=null,dist=radius;
  for(const s of REFUGEE_SITES){
    const d=Math.hypot(x-s.x,z-s.z);
    if(d<=dist){dist=d;best=s}
  }
  return best;
}
