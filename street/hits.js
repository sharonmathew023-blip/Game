import {v} from './geometry.js?v=dz3';

// Test the animated bones directly. Each actor contributes at most one hit,
// even when a ray meets several limbs. This avoids CPU skinning every triangle.
const ab=v(),ao=v(),pa=v(),pb=v();
export function capsule(ray,a,b,r){
  ab.subVectors(b,a);ao.subVectors(ray.origin,a);
  const d=ray.direction,l=ab.lengthSq(),m=ab.dot(d),n=ab.dot(ao);
  const k=ao.dot(d),h=ao.lengthSq()-r*r;
  const A=l-m*m,B=l*k-n*m,C=l*h-n*n;
  const disc=B*B-A*C;
  if(A>1e-8&&disc>=0){
    const t=(-B-Math.sqrt(disc))/A,y=n+t*m;
    if(t>=0&&y>0&&y<l)return t;
  }
  // Rounded caps also cover a ray parallel to the segment.
  const near=k*k-h,far=(k-m)*(k-m)-(h+l-2*n);
  const t1=near>=0?-k-Math.sqrt(near):Infinity;
  const t2=far>=0?m-k-Math.sqrt(far):Infinity;
  return Math.min(t1<0?Infinity:t1,t2<0?Infinity:t2);
}

export function hitZones(actor){
  const tank=actor.kind==='tank',zones=[];
  const bones=Object.fromEntries(actor.mesh.skeleton.bones.map(b=>[b.name,b]));
  const zone=(kind,r,a,b,from=v(),to=v())=>zones.push({kind,r,a,b,from,to});
  zone('head',tank?.225:.187,bones.head,bones.head,v(0,.048,.065),v(0,.145,.065));
  zone('body',tank?.30:.199,bones.hips,bones.spine,v(),v(0,tank?.29:.20,.018));
  for(const s of bones.armL?['L','R']:['1','-1']){
    const hip=bones['hip'+s],knee=bones['knee'+s],foot=bones['foot'+s];
    const arm=bones['arm'+s],elbow=bones['elbow'+s],hand=bones['hand'+s];
    zone('leg',tank?.125:.094,hip,knee);
    zone('leg',.084,knee,foot||knee,v(),foot?v(0,0,.05):v(0,-.44,.05));
    zone('body',tank?.115:.083,arm,elbow);
    zone('body',.069,elbow,hand,v(),v(0,-.15,0));
  }
  return zones;
}

export function trace(horde,ray){
  const hits=[];
  for(const actor of horde){
    if(actor.hp<=0)continue;
    let distance=Infinity,part;
    for(const {kind,r,a,b,from,to} of actor.zones){
      pa.copy(from).applyMatrix4(a.matrixWorld);
      pb.copy(to).applyMatrix4(b.matrixWorld);
      const t=capsule(ray,pa,pb,r*actor.scale);
      if(t<distance){distance=t;part=kind}
    }
    if(part)hits.push({actor,distance,part,point:ray.at(distance,v())});
  }
  return hits.sort((a,b)=>a.distance-b.distance);
}
