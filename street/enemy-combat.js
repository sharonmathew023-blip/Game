export const ENEMY_ATTACKS={
  walker:{reach:1.95,wind:.43,recovery:1.13,lunge:.27,label:'WALKER · BITE'},
  runner:{reach:2.05,wind:.27,recovery:.84,lunge:.38,label:'RUNNER · LUNGE'},
  tank:{reach:2.12,wind:.74,recovery:1.72,lunge:.27,label:'BRUTE · HEAVY HIT'},
  boss:{reach:2.22,wind:.84,recovery:1.82,lunge:.25,label:'BOSS · HEAVY HIT'},
  crawler:{reach:1.7,wind:.36,recovery:1.1,lunge:.15,label:'CRAWLER · BITE'},
  spitter:{reach:9.0,wind:.72,recovery:3.1,lunge:0,label:'SPITTER · ACID',ranged:true},
  screamer:{reach:4.8,wind:1.05,recovery:5.2,lunge:0,label:'SCREAMER · SCREAM',ranged:true}
};
export const attackFor=a=>ENEMY_ATTACKS[a.crawl?'crawler':a.kind]||ENEMY_ATTACKS.walker;
export const standOff=a=>a.kind==='spitter'?6.0:a.kind==='screamer'?3.8:null;
export function resetAttack(a){a.wind=0;a.recover=0;a.attackTarget=null;a.attackPose=0;a.attackCue=0}
// Lock a location at wind-up. Damage is rechecked against current player
// position and line-of-sight at contact, so moving away genuinely dodges.
export function advanceEnemyAttack(a,dt,player,allowed,clear,emit,impact){
  const def=attackFor(a),p=a.mesh.position;
  a.recover=Math.max(0,(a.recover||0)-dt);a.attackCue=Math.max(0,(a.attackCue||0)-dt);
  if(a.shoved||a.flinch>.7){if(a.wind){a.wind=0;a.recover=.45;a.attackTarget=null}return}
  if(a.wind>0){
    a.wind=Math.max(0,a.wind-dt);
    a.attackPose=-(a.wind/def.wind)*.35+(.65*(1-a.wind/def.wind));
    if(a.wind===0){
      const target=a.attackTarget;a.attackTarget=null;a.recover=def.recovery;a.attackPose=1;a.attackCue=.15;
      if(target&&allowed)impact(def,target);
    }
  }else{
    a.attackPose=Math.max(0,(a.attackPose||0)-dt*3.8);
    if(!a.recover&&allowed&&Math.hypot(p.x-player.x,p.z-player.z)<=def.reach&&clear(p.x,p.z,player.x,player.z)){
      a.attackTarget={x:player.x,z:player.z};a.wind=def.wind;a.attackPose=-.35;a.attackCue=def.wind;emit(def);
    }
  }
}
export function canLand(a,player,def,target,clear){
  const p=a.mesh.position,accuracy=def.ranged?(a.kind==='spitter'?.95:4.8):1.0;
  return Math.hypot(player.x-target.x,player.z-target.z)<=accuracy&&
    Math.hypot(p.x-player.x,p.z-player.z)<=def.reach+.12&&clear(p.x,p.z,player.x,player.z);
}
