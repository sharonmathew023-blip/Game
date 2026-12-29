import * as T from '../vendor/three.module.min.js';
import {Batch,STEEL,CLOTH} from './geometry.js?v=dz6';
export const STORY_WEAPONS=[
  {id:'iron-rod',name:'IRON ROD',x:2.4,z:-149,damage:2},
  {id:'vettukathi',name:'VETTUKATHI',x:-4.2,z:-94,damage:4},
  {id:'rifle',name:'RIFLE',x:4.1,z:-91,ammo:12,reserve:24},
  {id:'shotgun',name:'SHOTGUN',x:-39,z:-48,ammo:6,reserve:18}
];
export function nextWeapon(collected){return STORY_WEAPONS.find(w=>!collected.includes(w.id))||null}
export function pickupInReach(player,weapon,clear,radius=1.6){
  return !!weapon&&Math.hypot(player.x-weapon.x,player.z-weapon.z)<=radius&&clear(player.x,player.z,weapon.x,weapon.z);
}
function meshFor(id){
  const b=new Batch();
  if(id==='iron-rod')b.rod([0,-.45,0],[0,.48,0],.028,0x9b9d8f,STEEL,.027,8);
  else if(id==='vettukathi'){
    b.rod([0,-.43,0],[0,-.16,0],.045,0x6b4833,CLOTH,.04,8);
    b.box(.035,.13,0,.15,.58,.027,0xbfc8c0,STEEL,0,0,-.10);
  }else{
    b.box(0,.03,0,.13,.12,.68,0x474c48,STEEL);
    b.box(0,.04,-.39,.07,.07,.34,0x878d83,STEEL);
    b.box(0,-.13,.05,.08,.23,.12,0x39362d,CLOTH);
    b.box(0,.03,.42,.15,.16,.30,0x6c5340,CLOTH);
  }
  return b.geometry();
}
export function storyKit(ctx){
  const root=new T.Group();ctx.scene.add(root);
  const items=STORY_WEAPONS.map(w=>{
    const shape=meshFor(w.id),group=new T.Group();root.add(group);group.position.set(w.x,0,w.z);
    const floor=new T.Mesh(shape,ctx.world);floor.rotation.z=Math.PI/2;floor.position.y=.17;group.add(floor);
    const holo=new T.Mesh(shape,new T.MeshBasicMaterial({color:0x83ffe0,wireframe:true,transparent:true,opacity:.85,depthWrite:false}));
    holo.position.y=1.5;group.add(holo);
    const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');
    g.fillStyle='#071b18';g.fillRect(3,3,250,58);g.strokeStyle='#7dffe0';g.strokeRect(3,3,250,58);
    g.fillStyle='#c5fff0';g.font='bold 25px sans-serif';g.textAlign='center';g.fillText(w.name,128,39);
    const tag=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));tag.position.y=2.3;tag.scale.set(1.65,.41,1);group.add(tag);
    return {w,group,holo,tag};
  });
  const melee=new T.Group();ctx.gunScene.add(melee);
  const hands={};
  for(const w of STORY_WEAPONS.filter(a=>a.damage)){
    const mesh=new T.Mesh(meshFor(w.id),ctx.weapon);melee.add(mesh);hands[w.id]=mesh;mesh.visible=false;
  }
  function update(player,collected,equipped,time,swing,markers){
    const next=nextWeapon(collected);
    for(const a of items){
      const d=Math.hypot(player.x-a.w.x,player.z-a.w.z);
      a.group.visible=!collected.includes(a.w.id)&&d<48;
      a.holo.visible=a.tag.visible=markers&&a.w===next;
      if(a.group.visible&&a.holo.visible){a.holo.rotation.y=time*.8;a.holo.position.y=1.4+Math.sin(time*2)*.12}
    }
    melee.visible=!!hands[equipped];
    for(const [id,mesh] of Object.entries(hands))mesh.visible=id===equipped;
    melee.position.set(.24+.06*Math.sin(swing*Math.PI),-.30,-.67).applyQuaternion(ctx.camera.quaternion).add(ctx.camera.position);
    melee.rotation.set(-.25-swing*1.55,0,-.22-swing*.7);
    melee.quaternion.premultiply(ctx.camera.quaternion);
  }
  return {root,update,melee};
}
