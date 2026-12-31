// Minimal playable story progression. Full barricading, family HP and the
// extended night missions are deliberately handled in a later story patch.
export const HOME_GATE={id:'hero-veedu',name:'Hero Veedu',x:-9,z:-43.3};
export const HOME_DEFENCE={id:'home-defence',name:'Home gate',x:-3.8,z:-43};
export const NIGHT_KILLS=2,ENGINE_KILLS=2,ENGINE_SECONDS=15;
export const BOAT_PARTS=['key','fuel','rope','boat-parts','boat-battery','spark-plug'];
const bounded=(n,max)=>Number.isFinite(n)?Math.max(0,Math.min(max,n)):0;
export const missingBoatParts=bag=>BOAT_PARTS.filter(id=>!(bag?.[id]>0));
export const boatPartsReady=bag=>missingBoatParts(bag).length===0;
export function createStoryProgress(saved,clock,checkpoint=null){
  const old=checkpoint?.homeCompleted===true;
  // Migrate existing saves in place: prior free exploration has passed dawn.
  // No item grants, position changes or invented earlier chapter checkpoints.
  const migrated=old?(clock.stage==='explore'?4:3):(checkpoint?.collected?.length||checkpoint?.z>-115?2:1);
  const valid=saved?.version===1&&Number.isInteger(saved.chapter)&&saved.chapter>=1&&saved.chapter<=5;
  const chapter=valid?saved.chapter:migrated;
  return {version:1,chapter,nightKills:chapter>=4?NIGHT_KILLS:Math.floor(bounded(valid?saved.nightKills:0,NIGHT_KILLS)),
    engineKills:Math.floor(bounded(valid&&chapter===5?saved.engineKills:0,ENGINE_KILLS)),
    engineSeconds:bounded(valid&&chapter===5?saved.engineSeconds:0,ENGINE_SECONDS),
    engineStarted:valid&&chapter===5&&saved.engineStarted===true,
    completed:valid&&chapter===5&&saved.completed===true};
}
export function recordStoryKill(progress,wave){
  if(progress.completed)return false;
  const counter=wave==='home'&&progress.chapter===3?'nightKills':wave==='jetty'&&progress.chapter===5?'engineKills':null;
  if(!counter)return false;
  const max=counter==='nightKills'?NIGHT_KILLS:ENGINE_KILLS;
  if(progress[counter]>=max)return false;
  progress[counter]++;
  return true;
}
export function escapeReady(progress,bag){
  return progress.chapter===5&&!progress.completed&&boatPartsReady(bag)&&progress.engineStarted&&
    progress.engineKills>=ENGINE_KILLS&&progress.engineSeconds>=ENGINE_SECONDS;
}
