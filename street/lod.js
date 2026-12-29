// Distance-based level of detail. Detailed models show near the player and a
// lighter version replaces them past the threshold, so low-end phones hold FPS.
export const LOD_NEAR=25;
export const LOD_FAR=26;

export function lodLevel(distance,near=LOD_NEAR){
  if(!Number.isFinite(distance))return 'simple';
  return distance<=near?'detail':'simple';
}
export function lodVisibility(distance,near=LOD_NEAR){
  const detail=Number.isFinite(distance)&&distance<=near;
  return {detail,simple:!detail};
}
// Distance from a point at z to an axis-aligned sector spanning [lo,hi] on Z.
export function sectorDistance(z,lo,hi){
  return Math.max(0,lo-z,z-hi);
}
export function shouldDrawDetail(distance,near=LOD_NEAR){return lodLevel(distance,near)==='detail'}
