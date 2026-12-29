// Visible-entity regression check: counts meshes in the live scene graph.
// A mesh hidden by itself or by any parent does not count as visible.
export function isShown(obj){
  for(let o=obj;o;o=o.parent)if(!o.visible)return false;
  return true;
}
export function countScene(scene,street,horde){
  let meshes=0,visible=0,skinned=0,instanced=0;
  scene.traverse(o=>{
    if(!o.isMesh&&!o.isInstancedMesh)return;
    meshes++;
    if(!isShown(o))return;
    visible++;
    if(o.isSkinnedMesh)skinned++;
    if(o.isInstancedMesh)instanced++;
  });
  const hordeVisible=(horde||[]).filter(h=>h.hp>0&&h.mesh&&isShown(h.mesh)).length;
  const sectorMeshes=(street?.sectors||[]).reduce((n,s)=>n+(s.base?.children||[]).filter(c=>c.isMesh&&isShown(c)).length,0);
  return {meshes,visible,skinned,instanced,hordeVisible,sectorMeshes,hard:(street?.hard||[]).length};
}
export function entityHealth(stats){
  return !!stats&&stats.visible>40&&stats.sectorMeshes>0&&stats.hordeVisible>0&&stats.hard>0;
}
