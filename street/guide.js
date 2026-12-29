// World-space hologram guide: a beam at the next checkpoint and chevrons that
// point along the route. Cheap additive meshes, created once.
import * as T from '../vendor/three.module.min.js';

export function createGuide(ctx,terraces=[]){
  const group=new T.Group();ctx.scene.add(group);group.visible=false;
  const mat=new T.MeshBasicMaterial({color:0x6fffe0,transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending});
  const beam=new T.Mesh(new T.CylinderGeometry(.09,.18,6,8,1,true),mat);
  beam.position.y=3;group.add(beam);
  const ring=new T.Mesh(new T.RingGeometry(.55,.72,20),mat);
  ring.rotation.x=-Math.PI/2;ring.position.y=.04;group.add(ring);
  const chevronGeo=new T.ConeGeometry(.16,.34,4);
  const chevrons=[];
  for(let i=0;i<3;i++){
    const m=new T.Mesh(chevronGeo,mat);
    m.rotation.x=Math.PI/2;group.add(m);chevrons.push(m);
  }
  const terraceMat=new T.MeshBasicMaterial({color:0x9dffb0,transparent:true,opacity:.28,depthWrite:false,blending:T.AdditiveBlending});
  const marks=new T.Group();ctx.scene.add(marks);marks.visible=false;
  const markerGeo=new T.CylinderGeometry(.12,.2,1.8,7,1,true);
  const markerRing=new T.RingGeometry(.45,.6,16);
  const markers=terraces.map(t=>{
    const m=new T.Mesh(markerGeo,terraceMat);m.position.set(t.access.x,.9,t.access.z);marks.add(m);
    const r=new T.Mesh(markerRing,terraceMat);r.rotation.x=-Math.PI/2;r.position.set(t.access.x,.05,t.access.z);marks.add(r);
    return m;
  });
  function update(player,target,nextPoint,visible,time,showTerraces=false){
    group.visible=visible;
    marks.visible=showTerraces&&terraces.length>0;
    if(marks.visible){
      const pulse=.22+.10*Math.sin(time*3.2);
      terraceMat.opacity=pulse;
      for(const m of markers)m.scale.y=1+.08*Math.sin(time*2.6);
    }
    if(!visible||!target)return;
    mat.opacity=.38+.14*Math.sin(time*4.2);
    beam.position.x=target.x;beam.position.z=target.z;
    ring.position.x=target.x;ring.position.z=target.z;
    const s=1+.08*Math.sin(time*5.1);ring.scale.set(s,s,s);
    const dx=(nextPoint?.x??target.x)-player.x,dz=(nextPoint?.z??target.z)-player.z;
    const len=Math.hypot(dx,dz)||1,ux=dx/len,uz=dz/len;
    for(let i=0;i<chevrons.length;i++){
      const d=1.5+i*1.05,m=chevrons[i];
      m.position.set(player.x+ux*d,.95+Math.sin(time*5+i)*.04,player.z+uz*d);
      m.rotation.y=Math.atan2(ux,uz);
      m.visible=d<Math.max(2.2,len-.4);
    }
  }
  return {group,marks,update};
}
