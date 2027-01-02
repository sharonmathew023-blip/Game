import {streetSounds} from './sound-spots.js?v=dz66';
import {alertZombie,stealthMark,throwTarget,noiseLevel,noiseProfile,observe,strideNoise} from './stealth.js?v=dz66';
import {roomAt,roomContains,stairFor,onStair,buildingElevation,advanceFloor,indoorActorAllowed,lootSpot} from './buildings.js?v=dz62';
import {displayHealth,createHealthRecovery} from './health.js?v=dz60';
import {opening,objective,start as stand} from './opening.js?v=dz6';
import * as T from '../vendor/three.module.min.js';
import {v,clamp,sin,cos,hypot,min,max} from './geometry.js?v=dz6';
import {rendererFor} from './renderer.js?v=dz68';
import {KERALA,AREA_ORDER,buildArea} from './kerala.js?v=dz62';
import {createNavigation} from './navigation.js?v=dz66';
import {createUnstuck,createMelee,assignAttackers,mayAttack,stopRadius,WAIT_RADIUS,separateCrowd} from './gameplay.js?v=dz66';
import {zoneAt} from './open-world.js?v=dz62';
import {LOOT} from './traffic.js?v=dz59';
import {zombie,loadModels,bodyScaleFor} from './models.js?v=dz8';
import {ragdolls} from './ragdolls.js?v=dz1';
import {infected} from './infected.js?v=dz7';
import {hitZones,trace} from './hits.js?v=dz1';
import {movement,legs} from './body.js?v=dz4';
import {storm} from './storm.js?v=dz9';
import {effects} from './effects.js?v=dz66';
import {armory} from './weapon.js?v=dz57';
import {scopeFor,nextScopeMode,inventoryWeapons,inventoryItems} from './arsenal.js?v=dz67';
import {createGuide} from './guide.js?v=dz57';
import {spread,refillMagazine} from './ballistics.js';
import {entry,profiles,worldPopulation,localEntry,hiddenFromPlayer,encounterDirector,outdoorThreats,shelterEntry} from './spawns.js?v=dz59';
import {createJump,ease} from './motion.js?v=dz1';
import {attackFor,standOff,resetAttack,advanceEnemyAttack,canLand} from './enemy-combat.js?v=dz1';
import {safeWorld,TERRACES,terraceNear,nearestRefugee,BOAT_FINALE,boatFinaleNear} from './world-layout.js?v=dz57';
import {companion} from './companion.js?v=dz66';
import {createCrows} from './crows.js?v=dz66';
import {createNoiseProps,createNoiseFx,resetNoiseProps,stepNoiseProps,ringColor} from './noises.js?v=dz66';
import {LOOT_ITEMS,lootTarget,interactionAction,searchLoot,createLootState,addLootToBag,cleanBag,bagRows,useHealItem,lootSummary,nearestUnsearchedLoot,createLootMarkers,mapLootMarkers} from './loot.js?v=dz69';
import {createDoors,createSurvivors,createHomeBarricades} from './people.js?v=dz71';
import {storyKit,STORY_WEAPONS,nextWeapon,pickupInReach} from './story-kit.js?v=dz57';
import {streetAudio} from './audio.js?v=dz71';
import {controls} from './controls.js?v=dz8';
import {loadout,upgrades,award,takeDamage,shopTracks,shopCost,buyShop} from './upgrades.js?v=dz62';
import {waveCount,waveEnemies,bossWave,killScore,bestFrom,saveBest} from './waves.js?v=dz4';
import {GUN_ORDER,GUNS,gunStats,hitDamage,unlockedGun} from './guns.js?v=dz57';
import {levelFor,levelsForArea,LEVEL_AREA_ORDER,TOTAL_LEVELS,goalText,goalMet,starsFor,totalStars,levelUnlocked} from './levels.js?v=dz67';
import {profileFrom,saveProfile,recordEndlessBest,recordLevelClear,cleanNickname,mergeProfiles,unlockedAreas,firstLevelOfArea,recordLocalBoard,localBoardRows} from './progress.js?v=dz67';
import {cloudConfigured,cleanBoardName,watchAuth,signInWithGoogle,signOutCloud,pullProfile,pushProfile,submitScore,fetchTop,fetchFriends,addFriend,removeFriend,friendBoard} from './cloud.js?v=dz67';
import {settingsFrom,saveSettings} from './settings.js?v=dz68';
import {qualityProfile,nextAdaptiveLevel,isLowFps} from './quality.js?v=dz1';
import {RANKS,rankFor,xpForRun,unlockAchievements,achievementList,skinsFor,selectSkin,skinTint,todayKey,dailyChallenge,dailyDone,dailyBest,drawCard,DAILY_BONUS} from './meta.js?v=dz2';
import {OBJECTIVE,distanceTo,objectiveDistance,formatDistance,createFog,markVisited,loadFog,saveFog,drawMap,placeAt,MAP_LEGEND,selectedInfo,createMapState,mapTransform} from './map.js?v=dz62';
import {HINTS,hintById,hintDistance,loadDismissed,dismissHint,nextHint} from './hints.js?v=dz1';
import {countScene,entityHealth} from './scene-check.js?v=dz1';
import {climateAt,openingClimate,clockLabel,cleanStorySeconds,detectsPlayer,cleanTimeMode,clockHour} from './climate.js?v=dz68';
import {createStoryClock,countdown,cleanBattery,stepBattery} from './story-clock.js?v=dz71';
import {HOME_GATE,HOME_DEFENCE,BARRICADES,NIGHT_KILLS,ENGINE_KILLS,ENGINE_SECONDS,missingBoatParts,boatPartsReady,createStoryProgress,recordStoryKill,escapeReady,preparedCount,nightWave,canBarricade,buildBarricade,siegeHit,nightComplete,canSleep,gateAttack} from './story-path.js?v=dz71';
import {validateHeroName} from './name-entry.js?v=dz1';
import {newAttempt,recordVisit,recordGoal,recordKillType,fatalCause,reachedHome,buildReport,saveBestScore,durationLabel,distanceLabel,resultText,drawSurvivalCard} from './survival-report.js?v=dz71';

const $=id=>document.getElementById(id), canvas=document.querySelector('canvas');
const statusEl=$('status');
function loading(percent){statusEl.textContent='LOADING '+percent+'%';return new Promise(r=>requestAnimationFrame(()=>r()))}
await loading(8);
const ctx=rendererFor(canvas), {camera,uniforms:u}=ctx;
window.__dzGraphics=()=>({...ctx.diagnostics});
const buildLabel=$('buildVer'),buildText=buildLabel.textContent;
function renderFrame(t,dt){
  ctx.render(t,dt);
  if(ctx.diagnostics.compatibility&&buildLabel.textContent===buildText){
    buildLabel.textContent=buildText+' · COMPAT';
    buildLabel.title=ctx.diagnostics.reason;
  }
}
await loading(20);
// Canvas signs are painted once at construction, so wait for the bundled
// Malayalam font instead of permanently baking missing-glyph boxes.
try{await Promise.race([document.fonts?.load('900 88px "Noto Sans Malayalam"','മലയാളം'),new Promise(r=>setTimeout(r,5000))])}catch{}

const areas={};
areas.openworld=buildArea(ctx,'openworld');await loading(35);
let area='openworld',street=areas.openworld,classicArea='village';
let navigation=null,navArea=null,navDirty=true;
function applyArea(id){
  const a=areas[id];
  // All area roots start hidden, including the village on first load.
  for(const key of Object.keys(areas))areas[key].root.visible=key===id;
  ctx.setLamps?.(a.lamps);
  u.fog.value=a.mods.fog;u.rain.value=a.mods.rain;
  u.barrel.value.set(a.fire[0],a.fire[1],a.fire[2]);
}
applyArea(area);
const nightGlows=[];
// Emissive night windows and lamps: pharmacy fridge glow, bus stand tube light,
// warm house and chayakkada windows. Additive sprites stay cheap on every GPU.
{
  const c=document.createElement('canvas');c.width=c.height=64;
  const g=c.getContext('2d'),grad=g.createRadialGradient(32,32,0,32,32,32);
  grad.addColorStop(0,'rgba(255,255,255,1)');grad.addColorStop(.35,'rgba(255,255,255,.45)');grad.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=grad;g.fillRect(0,0,64,64);
  const tex=new T.CanvasTexture(c),root=areas.openworld.root;
  const glow=(x,y,z,w,h,color,opacity,sx=1,sy=1)=>{
    const s=new T.Sprite(new T.SpriteMaterial({map:tex,color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false}));
    s.position.set(x,y,z);s.scale.set(w,h,1);root.add(s);nightGlows.push([s,opacity]);return s;
  };
  // Pharmacy fridge: cool cyan-green glow on the shop front.
  glow(8.6,1.9,-73,2.4,1.7,0x62ffe0,.55);
  glow(8.4,1.0,-72.2,1.1,1.2,0x7dffd0,.4);
  // Bus stand: long cool tube lights under the roof.
  for(const x of [-4,0,4])glow(x,4.15,-156,4.4,1.1,0xcdf7ff,.62,1.6,.55);
  // Warm windows and lamps: hero veedu, chayakkada, workshop and hotel.
  glow(-7.1,2.05,-40,2.1,1.5,0xffb463,.5);
  glow(-8.3,2.1,-6.2,1.9,1.4,0xffb463,.46);
  glow(-9.2,2.05,-94,2.1,1.5,0xffc27a,.42);
  glow(1.4,2.2,-104.5,1.9,1.35,0xffa85a,.4);
  // Red car alarm glow is handled by traffic halo; add one faint alarm bounce here.
  glow(2.2,1.0,-69.4,1.5,1.1,0xff3b1e,.22);
}
await loading(38);
const weapons=armory(ctx), fx=effects(ctx), guide=createGuide(ctx,TERRACES);
const crows=createCrows(ctx);
const LEVEL_GUNS=['rifle','shotgun','smg','sniper','dmr','lmg'];
let battery=100;
let gun=weapons.rifle;
await loading(52);
const models=await loadModels();
await loading(64);
const bodies=ragdolls(ctx.scene);
const BOSS_INDEX=8;
const hordeKinds=['walker','walker','runner','walker','tank','walker','runner','walker','boss','walker','runner','tank','walker','runner','walker',...Array(3).fill(0).flatMap(()=>['spitter','screamer','crawler']),...Array(26).fill(0).flatMap((_,i)=>['walker','runner','tank','spitter','crawler'][i%5])];
const horde=hordeKinds.map((kind,i)=>{
  const source=kind==='boss'?'tank':models[kind]?kind:'walker';
  return models[source]?zombie(ctx,street,i,kind,models[source]):Object.assign(infected(ctx,street,i,kind),{kind,bodyScale:bodyScaleFor(kind)});
});

const dog=companion(ctx),equipment=storyKit(ctx);
const doors=createDoors(ctx,street,()=>{navDirty=true});
const survivors=createSurvivors(ctx,street);
const homeBarricades=createHomeBarricades(ctx,street,BARRICADES);
await loading(80);
const savedSettings=settingsFrom(localStorage);
let volume=savedSettings.volume,sensitivity=savedSettings.sensitivity,radarEnabled=savedSettings.radar;
let weaponHints=savedSettings.weaponHints,mapMarkers=savedSettings.mapMarkers;
let lightningFlash=savedSettings.lightningFlash,reduceMotion=savedSettings.reduceMotion;
let timeMode=savedSettings.timeMode,weatherEffects=savedSettings.weatherEffects,hologramGuide=savedSettings.hologramGuide;
let fsLandscape=(()=>{try{const v=localStorage.getItem('dz-fullscreen-landscape');if(v==='0'||v==='1')return v==='1'}catch{}return /Android/i.test(navigator.userAgent)})();
let torchOn=false,lowFpsStreak=0;
let hintDismissed=loadDismissed(localStorage),hintCard=null;
const mapState=createMapState(),fog=loadFog(localStorage);
const lootMarkers=street.buildings?createLootMarkers(ctx,street.buildings):null;
if(lootMarkers)street.root.add(lootMarkers.root);
const noiseObstacles=street.buildings?createNoiseProps(ctx,street.root):null;
const noiseFx=street.buildings?createNoiseFx(ctx,street.root):null;
let mapHint=null,mapSelected=null,fogTimer=0,fogSaved=0;
const radarCanvas=$('radar'),radarCtx=radarCanvas.getContext('2d');
let radarNext=0;
const sound=streetAudio(camera,horde,$("audio"));
sound.setVolume(volume);
sound.setAmbience(KERALA[area].mods.frog??1);
await loading(88);
const weather=storm(ctx,sound,{flash:()=>lightningFlash});
const floatBox=$('floaters'),floaters=[];
for(let i=0;i<12;i++){
  const el=document.createElement('span');el.className='floater';floatBox.appendChild(el);
  floaters.push({el,life:0,max:1});
}
let floatNext=0;
function addFloat(text,pos,color){
  camera.updateMatrixWorld();
  const p=pos.clone().project(camera);
  if(p.z>1||p.z<-1)return;
  const f=floaters[floatNext];floatNext=(floatNext+1)%floaters.length;
  f.el.textContent=text;f.el.style.color=color||'#ffb45d';
  f.el.style.left=((p.x*.5+.5)*innerWidth)+'px';f.el.style.top=((-p.y*.5+.5)*innerHeight)+'px';
  f.el.style.opacity='1';f.el.style.transform='translate(-50%,-50%)';f.life=f.max=.85;
}
function updateFloats(dt){
  for(const f of floaters){
    if(f.life<=0)continue;
    f.life-=dt;
    if(f.life<=0){f.el.style.opacity='0';continue}
    const t=1-f.life/f.max;
    f.el.style.transform='translate(-50%,calc(-50% - '+(t*44)+'px)) scale('+(1+.12*Math.sin(t*Math.PI))+')';
    f.el.style.opacity=String(Math.min(1,f.life*2.4));
  }
}
const player=camera.position,ray=new T.Raycaster(),center=new T.Vector2();
for(const a of horde)a.zones=hitZones(a);
let serial=0,reserve,kick,drift,heat,velocity=v(),stance=0;
const gait=movement(velocity),lowerBody=legs(ctx),jump=createJump(),encounters=encounterDirector();
let jumpQueued=false,lean=0,enemyWarning=0;
const acid=Array.from({length:3},()=>{const mesh=new T.Mesh(new T.SphereGeometry(.13,8,6),new T.MeshBasicMaterial({color:0x9be458}));mesh.visible=false;ctx.scene.add(mesh);return {mesh,left:0}});
let fromX=0,fromZ=0,damageTimer=0;
const healthRecovery=createHealthRecovery();
let running=false,started=false,kit,hp,kills,ammo,reload,fireDelay,hit,yaw,pitch,step,aim,deadTime;
let time=0,last=performance.now(),notice=0,headshots=0,hitType='',headshotPop=0,shakeAmt=0,shakeOn=true;
let gunId='rifle',stats,ammoState={},scopeMode='normal',guideField=null,guideNav=null,terrace=null,terraceY=0,beaconCool=0,contactedRefugees=[],boatEngineOn=false,boatWake=false;
let wave=1,breakTimer=-1,waveBanner=0,retryLock=0,slowTimer=0,shopOpen=false;
const SLOW_SCALE=.3;
const profile=profileFrom(localStorage);
saveProfile(localStorage,profile);
let best={wave:profile.bestWave,kills:profile.bestKills};
let mode='openworld',levelId=1,chosen=null,stars=profile.stars,levelDone=false;
let film=null,filmTime=0,hero={name:'',sex:'male'},checkpoint=null;
let collected=[],equipped=null,spawnWait=0,noise=0,swing=0,bag=cleanBag(),lootState=createLootState();
let stones=6,bottles=3,grenades=3,stealthNoise=0,stepNoiseTimer=0,alarmNoiseTimer=0;
const liveGrenades=[];
const unstuck=createUnstuck(),melee=createMelee();let shoveTime=0,torchGrace=0;
let attempt=newAttempt(),homeCompleted=false,reportOpen=false,survivalResult=null,sessionStoryBest=0;
let storySeconds=0,storyClock=createStoryClock(),climate=climateAt('story',0),climateNext=0;
let chapterCheckpoints={},checkpointAge=0,storyProgress=createStoryProgress(null,storyClock),storySpawnWait=0,announcedNightWave=0;
function chapterStart(chapter,text=''){
  if(storyProgress.chapter>=chapter)return;
  storyProgress.chapter=chapter;storySpawnWait=0;
  if(text){updateLabel('reward','CHAPTER '+chapter);updateLabel('effect',text);notice=3}
  saveStory(String(chapter));
}
function missionActorAllowed(a){
  if(storyProgress.completed||mode!=='openworld'||a.storyWave!=='jetty'||storyProgress.chapter!==5||!storyProgress.engineStarted)return false;
  return boatFinaleNear(player.x,player.z,22)&&boatFinaleNear(a.mesh.position.x,a.mesh.position.z,24);
}
function storyTarget(){
  if(storyProgress.completed)return null;
  if(storyProgress.chapter===1)return {...STORY_WEAPONS[0],name:'Iron rod'};
  if(storyProgress.chapter===2)return HOME_GATE;
  if(storyProgress.chapter===3){
    const work=BARRICADES.find(site=>canBarricade(storyProgress,site.id,storyClock.tick));
    if(work)return work;
    if(nightComplete(storyProgress))return HOME_GATE;
    const wave=nightWave(storyProgress,storyClock.tick);
    const a=horde.filter(a=>a.hp>0&&a.storyWave==='home').sort((a,b)=>hypot(player.x-a.mesh.position.x,player.z-a.mesh.position.z)-hypot(player.x-b.mesh.position.x,player.z-b.mesh.position.z))[0];
    return a?{x:a.mesh.position.x,z:a.mesh.position.z,name:'Defend home'}:BARRICADES.find(site=>site.id===wave?.attackers[wave.done]?.[1])?.attack||HOME_DEFENCE;
  }
  if(storyProgress.chapter===4){
    const id=bag.key?'boat-shed':'panchayat',room=street.buildings?.find(b=>b.id===id);
    if(room){const spot=lootSpot(room),point={x:spot.x+(room.side||1)*.6,z:spot.z+.9};return {...(navigation?.clear(point.x,point.z)?point:room.entry),name:room.name}}
  }
  return BOAT_FINALE;
}
function storyObjective(){
  if(storyProgress.completed)return 'Story complete · Explore freely';
  const t=storyTarget(),distance=t?' · '+formatDistance(objectiveDistance(player,t)):'';
  switch(storyProgress.chapter){
    case 1:return 'CH 1 · Find iron rod'+distance;
    case 2:return 'CH 2 · Reach home'+distance;
    case 3:{
      const pre=preparedCount(storyProgress),family='FAMILY '+storyProgress.familyHP+'% · ';
      if(pre<2)return family+'Barricades '+pre+'/2'+distance;
      const w=nightWave(storyProgress,storyClock.tick);
      if(!w)return family+'Survive until sunrise';
      const gates=' · Gates '+storyProgress.barricades.front.health+'/'+storyProgress.barricades.rear.health+'%';
      return w.ready?family+'WAVE '+w.index+'/3 · '+w.done+'/'+w.total+gates:
        family+'Wave '+w.index+' in '+w.delay+'s'+gates;
    }
    case 4:return 'CH 4 · '+(bag.key?'Boat shed':'Panchayat key')+' · '+(6-missingBoatParts(bag).length)+'/6'+distance;
    default:return boatEngineOn?'CH 5 · Engine '+Math.floor(storyProgress.engineSeconds)+'/'+ENGINE_SECONDS+'s · Defend '+storyProgress.engineKills+'/'+ENGINE_KILLS:
      (storyProgress.engineStarted?'CH 5 · Return to engine':['day','sunrise'].includes(storyClock.phase.phase)?'CH 5 · Reach jetty':'CH 5 · Wait for daylight')+distance;
  }
}
function stepStoryWave(dt){
  if(mode!=='openworld'||storyProgress.completed)return;
  const night=nightWave(storyProgress,storyClock.tick);
  const wave=storyClock.stage==='home-night'&&outdoorThreatsAllowed()&&night?.ready?'home':
    storyProgress.chapter===5&&storyProgress.engineStarted&&storyProgress.engineKills<ENGINE_KILLS?'jetty':null;
  if(!wave)return;
  if(wave==='home'&&announcedNightWave!==night.index){
    announcedNightWave=night.index;storySpawnWait=0;
    updateLabel('reward','HOME DEFENCE · WAVE '+night.index+'/3');
    updateLabel('effect','Protect the barricades. Keep your family safe.');notice=3;sound.chenda();
  }
  if(wave==='jetty'&&!boatFinaleNear(player.x,player.z,22)){
    for(const a of horde)if(a.hp>0&&a.storyWave===wave){a.hp=0;a.mesh.visible=a.shade.visible=false;a.storyWave=null}
    return;
  }
  storySpawnWait=Math.max(0,storySpawnWait-dt);if(storySpawnWait>0)return;
  const done=wave==='home'?night.done:storyProgress.engineKills;
  const live=horde.filter(a=>a.hp>0&&a.storyWave===wave);
  if(live.length+done>=(wave==='home'?night.total:ENGINE_KILLS))return;
  const attacker=wave==='home'?night.attackers[done+live.length]:null;
  const site=attacker?BARRICADES.find(b=>b.id===attacker[1]):null;
  const anchor=site?.attack||BOAT_FINALE;
  // Announced, bounded wave, from road positions outside the safe compound.
  // Never spawn inside a collider, under the player, or overlapping an actor.
  let spots=[];
  for(const d of [5,7,9])for(let i=0;i<12;i++){
    const theta=i*Math.PI/6,x=anchor.x+Math.cos(theta)*d,z=anchor.z+Math.sin(theta)*d;
    if(safeWorld(x,z)||roomAt(street.buildings,x,z,-.15)||!navigation.clear(x,z)||hypot(player.x-x,player.z-z)<4||
      horde.some(a=>a.hp>0&&hypot(a.mesh.position.x-x,a.mesh.position.z-z)<2))continue;
    // Prefer a nearby reachable covered/behind-player entry.
    if(!navigation.clear(x,z,anchor.x,anchor.z))continue;
    spots.push({x,z,hidden:hiddenFromPlayer(x,z,player,yaw,navigation.clear)});
  }
  const spot=spots.find(p=>p.hidden)||spots[0];if(!spot){storySpawnWait=.4;return}
  const kind=attacker?.[0]||(done+live.length===1?'tank':'walker');
  let a=horde.find(a=>a.kind===kind&&a.hp<=0);
  if(!a){storySpawnWait=.4;return}
  // Respect the low-quality population budget by replacing a distant ambient actor.
  const cap=worldPopulation(zoneAt(player.x,player.z)?.id,u.quality.value);
  if(horde.filter(a=>a.hp>0).length>=cap){
    const other=horde.filter(a=>a.hp>0&&!a.storyWave&&!a.indoor&&hypot(a.mesh.position.x-player.x,a.mesh.position.z-player.z)>5)
      .sort((a,b)=>hypot(b.mesh.position.x-player.x,b.mesh.position.z-player.z)-hypot(a.mesh.position.x-player.x,a.mesh.position.z-player.z))[0];
    if(!other){storySpawnWait=.4;return}
    other.hp=0;other.mesh.visible=other.shade.visible=false;
  }
  spawn(a,spot.x,spot.z,'story');a.storyWave=wave;a.storySite=site;a.navPlaced=true;a.alertLeft=9;
  storySpawnWait=1.1;
}
function clockText(){
  const {phase,remaining}=storyClock.phase;
  return storyClock.held?'NIGHT · HOLD':phase.toUpperCase()+' · '+countdown(remaining);
}
function lightingMode(){return storyClock.stage==='explore'?timeMode:'story'}
function outdoorThreatsAllowed(){
  if(mode!=='openworld')return true;
  const lighting=lightingMode();
  return outdoorThreats(storyClock.phase.phase,lighting,lighting==='realtime'?clockHour(lighting):0);
}
let daylightCleared=false;
let buildingRoom=null,buildingFloor=0,buildingY=0,dogRoom=null,dogFloor=0,dogY=0;
const indoorDefeated=new Set();
const upperNavs=new WeakMap();
function indoorRoom(a){return a.indoor&&street.buildings?.find(b=>b.id===a.indoor)}
function groundRoom(){return roomAt(street.buildings,player.x,player.z)}
function indoorThreat(a){
  return a.hp>0&&indoorActorAllowed(indoorRoom(a),a.mesh.position,player,buildingY);
}
function threatAllowed(a){return outdoorThreatsAllowed()||indoorThreat(a)||missionActorAllowed(a)}
function upperNavigation(room,floor){
  let levels=upperNavs.get(room);if(!levels){levels=new Map();upperNavs.set(room,levels)}
  if(!levels.has(floor)){
    const pad=floor===0?1.6:0;
    levels.set(floor,createNavigation({xMin:room.x-room.w/2-pad,xMax:room.x+room.w/2+pad,zMin:room.z-room.d/2-pad,zMax:room.z+room.d/2+pad},floor===0?street.obstacles:room.colliders[floor],{step:.2}));
  }
  return levels.get(floor);
}
function updateInteriorLight(){
  let room=buildingRoom||groundRoom(),best=20;
  if(!room)for(const b of street.buildings||[]){
    const d=hypot(b.x-player.x,b.z-player.z);if(d<best){best=d;room=b}
  }
  if(room&&room.dark){
    u.interiorBounds.value.set(room.x-room.w/2+.16,room.x+room.w/2-.16,room.z-room.d/2+.16,room.z+room.d/2-.16);
    u.interiorTop.value=room.levels*2.85-.12;
  }else {u.interiorBounds.value.set(1,0,1,0);u.interiorTop.value=0}
}
function restoreBuilding(){
  buildingRoom=groundRoom();buildingFloor=0;buildingY=0;
  if(buildingRoom&&checkpoint?.buildingId===buildingRoom.id&&buildingRoom.levels>1){
    buildingFloor=clamp(Number(checkpoint.buildingFloor)||0,0,buildingRoom.levels)|0;
    upperNavigation(buildingRoom,buildingFloor).place(player);
    buildingY=buildingElevation(buildingRoom,buildingFloor,player.x,player.z).height;
  }else (buildingRoom?.levels>1?upperNavigation(buildingRoom,0):ensureNavigation()).place(player);
  updateInteriorLight();
}
function moveBuildingPlayer(dx,dz,dt){
  const previous={x:player.x,z:player.z};
  const room=buildingRoom||groundRoom();
  const floor=buildingFloor,nav=room?.levels>1?upperNavigation(room,floor):ensureNavigation();
  unstuck.step(nav,player,dx,dz,dt);
  const b=floor>0?room:groundRoom();
  if(!b||b!==room){buildingRoom=b;buildingFloor=buildingY=0}
  else if(b.levels>1){
    // No walking into the high end from below or into the low end from
    // above; only approach the flight from its proper landing.
    const up=stairFor(b,floor),down=stairFor(b,floor-1);
    if(up&&previous.x>up.end&&onStair(up,player.x,player.z))player.x=previous.x;
    if(down&&previous.x<down.start&&onStair(down,player.x,player.z))player.x=previous.x;
    const e=advanceFloor(b,floor,previous,player);
    buildingRoom=b;buildingFloor=e.floor;buildingY=e.height;
  }else{buildingRoom=b;buildingFloor=buildingY=0}
  if(buildingFloor!==floor)unstuck.reset();
}
function stealthNight(){return mode==='openworld'&&nightStealth(storyClock.phase.phase)&&outdoorThreatsAllowed()}
function emitStealthNoise(kind,x,z,opts){
  if(!stealthNight())return null;
  const prof=noiseProfile(kind);
  const radius=Number.isFinite(opts?.radius)?opts.radius:prof.radius;
  emitNoise({x,z},radius,!!prof.distract,kind);
  noiseFx?.ring(x,z,radius,ringColor(kind));
  stealthNoise=max(stealthNoise,noiseLevel(kind));
  sound.noise?.(kind,Math.hypot(x-player.x,z-player.z));
  return {x,z,radius,kind};
}
function alertActor(a,x=player.x,z=player.z){a.alertLeft=9;if(a.stealth)alertZombie(a.stealth,x,z)}
function updateThrowHud(){updateLabel('throwStone','STONE '+stones);updateLabel('throwBottle','BOTTLE '+bottles);updateLabel('throwGrenade','GRENADE '+grenades)}
function throwItem(kind){
  if(!running||mode!=='openworld'||buildingY>.55||terrace||shopOpen)return;
  if(kind==='grenade'){
    if(grenades<=0){$('reward').textContent='NO GRENADES';$('effect').textContent='Search buildings and vehicles for more';notice=1.3;return}
    grenades--;
    const target=throwTarget(player.x,player.z,yaw,8,(ax,az,bx,bz)=>ensureNavigation().clear(ax,az,bx,bz));
    noiseFx?.projectile({x:player.x,z:player.z},target,'grenade');
    liveGrenades.push({x:target.x,z:target.z,left:.85});
    $('reward').textContent='GRENADE THROWN';$('effect').textContent='Clear the blast area';notice=1.3;
    sound.click?.(.8);updateThrowHud();return;
  }
  if(!stealthNight()){$('reward').textContent='NEED DARKNESS';$('effect').textContent='Thrown objects distract infected only at night';notice=1.5;return}
  if(kind==='bottle'?bottles<=0:stones<=0){$('reward').textContent=kind==='bottle'?'NO BOTTLES':'NO STONES';$('effect').textContent='Search buildings for more';notice=1.3;return}
  if(kind==='bottle')bottles--;else stones--;
  const target=throwTarget(player.x,player.z,yaw,kind==='bottle'?11:9,(ax,az,bx,bz)=>ensureNavigation().clear(ax,az,bx,bz));
  noiseFx?.projectile({x:player.x,z:player.z},target,kind);
  emitStealthNoise(kind,target.x,target.z);
  $('reward').textContent=(kind==='bottle'?'BOTTLE':'STONE')+' THROWN';
  $('effect').textContent='Sound at the landing spot';notice=1.3;
  sound.click?.(.7);updateThrowHud();
}
function stepGrenades(dt){
  for(let i=liveGrenades.length-1;i>=0;i--){
    const g=liveGrenades[i];g.left-=dt;
    if(g.left<=0){liveGrenades.splice(i,1);blastAt(g.x,g.z,5.4,20,'grenade')}
  }
}
const stealthMarks=$('stealthMarks'),markEls=Array.from({length:4},()=>{const el=document.createElement('span');el.className='stealth-mark';stealthMarks.appendChild(el);return el});
function updateStealthMarks(){
  let n=0;
  if(running&&mode==='openworld'&&area==='openworld'){
    const list=[];
    for(const a of horde){
      if(a.hp<=0||!a.mesh.visible||a.indoor)continue;
      const mark=stealthMark(a.stealth);if(!mark)continue;
      const d=Math.hypot(a.mesh.position.x-player.x,a.mesh.position.z-player.z);
      if(d>26)continue;
      list.push({a,mark,d});
    }
    list.sort((x,y)=>x.d-y.d);
    if(list.length)camera.updateMatrixWorld();
    for(const {a,mark} of list){
      if(n>=markEls.length)break;
      const el=markEls[n];
      const q=new T.Vector3(a.mesh.position.x,2.05+(a.scale||1)*.28,a.mesh.position.z).project(camera);
      if(q.z>1||q.z<-1||Math.abs(q.x)>1||Math.abs(q.y)>1)continue;
      n++;el.textContent=mark;el.dataset.state=a.stealth.state;
      el.style.left=((q.x*.5+.5)*innerWidth)+'px';el.style.top=((-q.y*.5+.5)*innerHeight)+'px';el.style.display='block';
    }
  }
  for(let i=n;i<markEls.length;i++)markEls[i].style.display='none';
}
function updateCompanion(dt,speed){
  let state;
  const room=buildingRoom||groundRoom(),dp=dog.root.position;
  // Kuttan follows on the same floor and climbs the same flights as the player.
  if(dogRoom&&(dogRoom!==room||!roomContains(dogRoom,dp.x,dp.z,.45))){dogRoom=null;dogFloor=0;dogY=0;dp.y=0}
  if(room?.levels>1&&(buildingRoom===room||roomContains(room,player.x,player.z,.6))){
    if(!dogRoom&&roomContains(room,dp.x,dp.z,.25)){dogRoom=room;dogFloor=0;dogY=buildingElevation(room,0,dp.x,dp.z).height}
    if(!dogRoom&&hypot(dp.x-room.entry.x,dp.z-room.entry.z)<.95){
      // Reached the doorway while the player is upstairs: step inside and climb.
      dogRoom=room;dogFloor=0;dp.x=room.inside.x;dp.z=room.inside.z;
      dogY=buildingElevation(room,0,dp.x,dp.z).height;dp.y=dogY;
    }
    if(dogRoom===room){
      const floorNav=upperNavigation(room,dogFloor);
      const proxy={
        clear:()=>true,
        move:(p,dx,dz)=>{p.x+=dx;p.z+=dz},
        target:(p,g)=>({x:g.x,z:g.z}),
        place:p=>floorNav.place(p)
      };
      let goal;
      if(dogFloor<buildingFloor){
        const st=stairFor(room,dogFloor);
        goal=onStair(st,dp.x,dp.z)?{x:st.end+.45,z:st.z}:{x:st.start+.08,z:st.z};
      }else if(dogFloor>buildingFloor){
        const st=stairFor(room,dogFloor-1);
        goal=onStair(st,dp.x,dp.z)?{x:st.start-.45,z:st.z}:{x:st.end-.08,z:st.z};
      }else{
        const cx=clamp(player.x+Math.cos(yaw)*.95,room.x-room.w/2+.5,room.x+room.w/2-.5);
        const cz=clamp(player.z+Math.sin(yaw)*.95,room.z-room.d/2+.5,room.z+room.d/2-.5);
        goal={x:cx,z:cz};
        if(!floorNav.clear(goal.x,goal.z))goal={x:clamp(player.x,room.x-room.w/2+.5,room.x+room.w/2-.5),z:clamp(player.z,room.z-room.d/2+.5,room.z+room.d/2-.5)};
      }
      const prev={x:dp.x,z:dp.z};
      state=dog.update(dt,player,proxy,horde,null,sound,yaw,speed,null,{night:stealthNight(),goal,indoor:true,y:buildingElevation(room,dogFloor,dp.x,dp.z).height});
      dp.x=clamp(dp.x,room.x-room.w/2+.48,room.x+room.w/2-.48);
      dp.z=clamp(dp.z,room.z-room.d/2+.48,room.z+room.d/2-.48);
      dogFloor=advanceFloor(room,dogFloor,prev,{x:dp.x,z:dp.z}).floor;
      dogY=buildingElevation(room,dogFloor,dp.x,dp.z).height;dp.y=dogY;dog.root.updateMatrixWorld(true);
      $('dogWarn').hidden=!state;if(state)updateLabel('dogWarn',state);
      return state;
    }
  }
  if(buildingY>.55||terrace){
    if(room?.levels>1&&!terrace){
      // Walk to the entrance first; the next ticks switch to the indoor stair route.
      const proxy={clear:(...a)=>navigation.clear(...a),move:(p,dx,dz)=>navigation.move(p,dx,dz),target:(p,g,d)=>navigation.target(p,g,d)||g,place:p=>navigation.place(p)};
      state=dog.update(dt,player,proxy,horde,null,sound,yaw,speed,null,{night:stealthNight(),goal:{x:room.entry.x,z:room.entry.z}});
    }else{dog.root.visible=true;state='KUTTAN · WAITING BELOW'}
  }else{
    const hint=buildingY<=.55&&mode==='openworld'?nearestUnsearchedLoot(player.x,player.z,lootState,street.buildings,7):null;
    state=dog.update(dt,player,navigation,horde,null,sound,yaw,speed,hint,{night:nightStealth()});
  }
  $('dogWarn').hidden=!state;if(state)updateLabel('dogWarn',state);
  return state;
}
function populateIndoor(){
  if(buildingY>.55||terrace||safeWorld(player.x,player.z))return;
  const near=(street.buildings||[]).filter(b=>b.dark&&!b.safe&&!safeWorld(b.x,b.z)&&!indoorDefeated.has(b.id))
    .map(b=>({b,d:hypot(player.x-b.entry.x,player.z-b.entry.z)})).filter(o=>o.d<18).sort((a,b)=>a.d-b.d)[0]?.b;
  const room=groundRoom()||near;
  if(!room?.dark||room.safe||indoorDefeated.has(room.id)||safeWorld(room.x,room.z))return;
  // Keep one local occupant in every dark abandoned building, day and night.
  if(horde.some(a=>a.hp>0&&a.indoor===room.id))return;
  const p=room.infected;
  if(hypot(player.x-p.x,player.z-p.z)<1.6||!navigation.clear(p.x,p.z)||!hiddenFromPlayer(p.x,p.z,player,yaw,navigation.clear))return;
  const a=horde.find(a=>a.hp<=0&&a.kind==='walker');
  if(a){spawn(a,p.x,p.z,'indoor');a.indoor=room.id;a.navPlaced=true;a.alertLeft=9;a.roamTimer=0}
}

function enforceOutdoorPhase(){
  if(outdoorThreatsAllowed()){
    if(daylightCleared){encounters.reset();spawnWait=.15;daylightCleared=false}
    street.traffic?.setInfectedVisible(true);
    return true;
  }
  daylightCleared=true;
  // Recall live actors, not kills. Cancel windups, ranged attacks and alerts.
  for(const a of horde)if(a.hp>0||a.mesh.visible||a.shade.visible||a.wind||a.recover||a.attackPose||a.attackTarget||a.attackCue||a.alertLeft||a.attackSlot||a.snarled){
    if(a.hp>0&&missionActorAllowed(a))continue;
    const room=indoorRoom(a);
    if(a.hp>0&&room&&roomContains(room,a.mesh.position.x,a.mesh.position.z,.46)&&hypot(player.x-room.x,player.z-room.z)<16){
      if(!indoorThreat(a)){resetAttack(a);a.attackSlot=false;a.alertLeft=0}
      continue;
    }
    a.indoor=null;a.hp=0;a.mesh.visible=a.shade.visible=false;resetAttack(a);a.alertLeft=0;a.attackSlot=false;a.snarled=false;a.stealth=null;
  }
  for(const shot of acid)if(shot.left||shot.mesh.visible){shot.left=0;shot.mesh.visible=false}
  if(!horde.some(indoorThreat))enemyWarning=0;
  street.traffic?.setInfectedVisible(false);
  return false;
}
function nightStealth(){
  if(mode!=='openworld'||!outdoorThreatsAllowed())return false;
  const lighting=lightingMode();
  if(lighting==='realtime')return climate.hour>=19.5||climate.hour<4.5;
  return lighting==='night'||storyClock.phase.phase==='night';
}
const noiseProps=streetSounds(ctx,sound,emitNoise);
let stimulus=null,stepDelay=0,fieldCue=null;
function emitNoise(point,radius,loud=false,kind='step'){
  if(stimulus?.kind==='stone'&&kind!=='shot'&&kind!=='stone')return;
  stimulus={x:point.x,z:point.z,radius:radius*climate.hearing,loud,kind,left:.35};
}
function updateHearing(dt,now,speed,crouch,tilt,sprint){
  if(stimulus&&(stimulus.left-=dt)<=0)stimulus=null;
  stepDelay=Math.max(0,stepDelay-dt);
  const radius=strideNoise(speed,crouch,tilt,sprint);
  if(radius&&!stepDelay&&!stimulus){emitNoise(player,radius,sprint);stepDelay=sprint?.36:.55}

}
let hearingActivity={noise:0,speed:0,crouching:false};
function refreshClimate(now,force=false,cinematic=false){
  if(!force&&now<climateNext)return;
  climateNext=now+150;
  climate=cinematic?openingClimate():climateAt(lightingMode(),storySeconds,undefined,storyClock.tick);
  ctx.setClimate(climate,weatherEffects,street.mods?.fog??1,street.mods?.rain??1);
  sound.setWeather(climate.rain);sound.setTimeOfDay?.(climate.day);
  for(const [sprite,base] of nightGlows)sprite.material.opacity=base*climate.lights;
  if(!cinematic){
    const label=clockText()+' · '+clockLabel(climate.hour)+' · '+climate.name;
    updateLabel('climateStatus',label);
  }
}
const saveKey='dz-story-opening-1';
try{
  const data=JSON.parse(localStorage.getItem(saveKey));
  if(data?.name&&typeof data.name==='string'&&['male','female'].includes(data.sex)&&Number.isFinite(data.x)&&Number.isFinite(data.z)){
    checkpoint=data;hero={name:data.name,sex:data.sex};
  }
}catch{}
function saveStory(chapter){
  const snapshot={...hero,x:player.x,z:player.z,yaw,collected:[...collected],equipped,ammo,reserve,storySeconds,homeCompleted,
    clock:storyClock.snapshot(),battery,torchOn,buildingId:buildingRoom?.id,buildingFloor,
    bag:{...bag},searched:JSON.parse(JSON.stringify(lootState.searched)),storyProgress:JSON.parse(JSON.stringify(storyProgress))};
  if(chapter&&!chapterCheckpoints[chapter])chapterCheckpoints[chapter]=snapshot;
  checkpoint={...snapshot,chapterCheckpoints:{...chapterCheckpoints}};
  checkpointAge=0;
  try{localStorage.setItem(saveKey,JSON.stringify(checkpoint))}catch{}
}
let worldZone=null,zoneTimer=0,petrolCans=0;
let cloudUser=null,boardMode='endless',friendsOnly=false,friends=[];
let daily=dailyChallenge(todayKey()),bossKills=0,lastRun=null;
const cleanX=(v)=>Math.max(0,Math.floor(Number(v)||0));
let score=0,shots=0,hitShots=0,hpLost=0,runTime=0;
const input=controls({
  canvas,stick:$('stick'),fire:$('fire'),aim:$('aim'),reload:$('reload'),pause:$('pause'),
  sprint:$('sprint'),crouch:$('crouch'),jump:$('jump'),whistle:$('whistle'),hop:()=>{if(running)jumpQueued=true},callDog:()=>{if(running){dog.whistle(sound);emitNoise(player,16,false,'whistle')}},torch:$('torch'),light:()=>light(!torchOn),
  playing:()=>running,toggle:mouse=>{if(started&&hp>0&&!film&&!reportOpen)play(!running,mouse)},refill,
  sensitivity:()=>sensitivity
});

function light(on){
  if(on&&battery<=0)on=false;
  torchOn=on;u.torch.value=on;torchGrace=.3;
  $('torch').setAttribute('aria-pressed',String(on));
}
const presets=[...document.querySelectorAll('#qualityPick button')];
function preset(level){
  if(!presets[level])return;
  if(u.quality.value!==level)ctx.quality(level);
  presets.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===level)));
}
presets.forEach((el,i)=>el.onclick=()=>{
  preset(i);el.blur();
  try{localStorage.setItem('dz-quality',String(i))}catch{}
});
preset(u.quality.value);
try{preset(parseInt(localStorage.getItem('dz-quality'),10))}catch{}
const volumeInput=$('volume'),volumeVal=$('volume-val'),sensInput=$('sens'),sensVal=$('sens-val'),radarToggle=$('radar-toggle');
const hintsToggle=$('hints-toggle'),markersToggle=$('markers-toggle');
const lightningToggle=$('lightning-toggle'),motionToggle=$('motion-toggle'),hologramToggle=$('hologram-toggle');
const fsLandscapeToggle=$('fsLandscape-toggle');
const timeModeInput=$('time-mode'),weatherToggle=$('weather-toggle');
function persistSettings(){saveSettings(localStorage,{volume,sensitivity,radar:radarEnabled,weaponHints,mapMarkers,lightningFlash,reduceMotion,hologramGuide,timeMode,weatherEffects})}
function syncRadar(){
  radarToggle.textContent=radarEnabled?'ON':'OFF';
  radarToggle.setAttribute('aria-pressed',String(radarEnabled));
  radarCanvas.hidden=!radarEnabled||!radarCtx;
  radarNext=0;
}
function syncToggles(){
  hintsToggle.textContent=weaponHints?'ON':'OFF';hintsToggle.setAttribute('aria-pressed',String(weaponHints));
  markersToggle.textContent=mapMarkers?'ON':'OFF';markersToggle.setAttribute('aria-pressed',String(mapMarkers));
  if(lightningToggle){lightningToggle.textContent=lightningFlash?'ON':'OFF';lightningToggle.setAttribute('aria-pressed',String(lightningFlash))}
  if(motionToggle){motionToggle.textContent=reduceMotion?'ON':'OFF';motionToggle.setAttribute('aria-pressed',String(reduceMotion))}
  if(hologramToggle){hologramToggle.textContent=hologramGuide?'ON':'OFF';hologramToggle.setAttribute('aria-pressed',String(hologramGuide))}
  timeModeInput.value=lightingMode();
  timeModeInput.disabled=storyClock.stage!=='explore';
  weatherToggle.textContent=weatherEffects?'ON':'OFF';weatherToggle.setAttribute('aria-pressed',String(weatherEffects));
  if(!mapMarkers){mapHint=null;$('mapInfo').textContent=''}
  if(!weaponHints){hintCard=null;$('hintCard').hidden=true}
  if(mapState.open)renderMap();
}
radarToggle.onclick=()=>{radarEnabled=!radarEnabled;syncRadar();persistSettings()};
hintsToggle.onclick=()=>{weaponHints=!weaponHints;syncToggles();persistSettings();if(weaponHints&&running)showHintCard()};
markersToggle.onclick=()=>{mapMarkers=!mapMarkers;syncToggles();persistSettings()};
lightningToggle.onclick=()=>{lightningFlash=!lightningFlash;if(!lightningFlash)u.lightning.value=0;syncToggles();persistSettings()};
motionToggle.onclick=()=>{reduceMotion=!reduceMotion;syncToggles();persistSettings()};
hologramToggle.onclick=()=>{hologramGuide=!hologramGuide;syncToggles();persistSettings()};
if(fsLandscapeToggle){
  const syncFs=()=>{fsLandscapeToggle.textContent=fsLandscape?'ON':'OFF';fsLandscapeToggle.setAttribute('aria-pressed',String(fsLandscape))};
  fsLandscapeToggle.onclick=()=>{fsLandscape=!fsLandscape;try{localStorage.setItem('dz-fullscreen-landscape',fsLandscape?'1':'0')}catch{};syncFs()};
  syncFs();
}
timeModeInput.onchange=()=>{timeMode=cleanTimeMode(timeModeInput.value);refreshClimate(performance.now(),true);syncToggles();persistSettings()};
weatherToggle.onclick=()=>{weatherEffects=!weatherEffects;if(!weatherEffects)u.lightning.value=0;refreshClimate(performance.now(),true);syncToggles();persistSettings()};
function syncSettings(){
  volumeInput.value=String(Math.round(volume*100));volumeVal.textContent=Math.round(volume*100)+'%';
  sensInput.value=String(Math.round(sensitivity*100));sensVal.textContent=sensitivity.toFixed(1)+'x';
  syncRadar();syncToggles();
}
function setVolume(value){
  volume=Math.min(1,Math.max(0,value));
  sound.setVolume(volume);syncSettings();persistSettings();
}
function setSensitivity(value){
  sensitivity=Math.min(2.2,Math.max(.4,value));
  syncSettings();persistSettings();
}
volumeInput.oninput=()=>{volume=Math.min(1,Math.max(0,Number(volumeInput.value)/100));volumeVal.textContent=Math.round(volume*100)+'%';sound.setVolume(volume);persistSettings()};
sensInput.oninput=()=>{sensitivity=Math.min(2.2,Math.max(.4,Number(sensInput.value)/100));sensVal.textContent=sensitivity.toFixed(1)+'x';persistSettings()};
volumeInput.onchange=sensInput.onchange=()=>syncSettings();
// ---- Map and weapon hints -------------------------------------------------
function hintIcon(icon){
  const paths={
    rod:'<path d="M5 19 19 5M4 20l2-1M18 4l2 1"/>',
    blade:'<path d="M5 19c6 0 10-4 13-12-8 3-12 7-12 12zM6 18l-2 2"/>',
    gun:'<path d="M3 9h13l2-2h3v3h-4l-2 2-2 4h-3l1-4H6l-2 2H2z"/>',
    box:'<path d="M4 8h16v11H4zM4 8l2-4h12l2 4M9 12h6"/>'
  };
  return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(paths[icon]||paths.box)+'</svg>';
}
function renderHintCard(){
  const card=$('hintCard');
  if(!hintCard||!weaponHints){card.hidden=true;return}
  $('hintIcon').innerHTML=hintIcon(hintCard.icon);
  $('hintTitle').textContent=hintCard.name+' · '+hintCard.ml;
  $('hintPlace').textContent=hintCard.place+' · '+hintCard.mlPlace;
  $('hintTip').textContent=hintCard.text+' · '+hintCard.mlText;
  $('hintDist').textContent=formatDistance(hintDistance(player,hintCard));
  card.hidden=false;
}
function showHintCard(){
  if(!weaponHints||mapState.open||film)return;
  hintCard=null; // Live weapon distance replaces the old, static hint card.
  if(!hintCard){$('hintCard').hidden=true;return}
  renderHintCard();
}
$('hintDismiss').onclick=e=>{
  e.currentTarget.blur();
  if(hintCard){hintDismissed=dismissHint(localStorage,hintCard.id,hintDismissed);sound.click(1.1)}
  hintCard=null;$('hintCard').hidden=true;
};
$('hintMapBtn').onclick=e=>{e.currentTarget.blur();$('hintCard').hidden=true};
function renderMap(){
  const canvasEl=$('mapCanvas'),g=canvasEl.getContext('2d');
  if(!g)return;
  const rect=canvasEl.getBoundingClientRect();
  const dpr=Math.min(2,window.devicePixelRatio||1);
  const w=Math.max(240,Math.floor((rect.width||window.innerWidth)*dpr));
  const h=Math.max(240,Math.floor((rect.height||window.innerHeight)*dpr));
  if(canvasEl.width!==w||canvasEl.height!==h){canvasEl.width=w;canvasEl.height=h}
  drawMap(g,w,h,{player:{x:player.x,z:player.z,yaw},fog,markers:mapMarkers,hint:mapHint,selected:mapSelected,objective:storyTarget(),
    loot:mode==='openworld'?mapLootMarkers(street.buildings||[],lootState):[]});
  updateLabel('mapObjective',storyObjective());
  const info=selectedInfo(mapSelected,player);
  updateLabel('mapInfo',info?info.name+' · '+info.ml+' · '+info.distanceText:'Tap a marker · മാർക്കർ തൊടുക');
}
function openMap(hint=null){
  if(film||reportOpen)return;
  if(running)play(false);
  mapHint=hint&&mapMarkers?hint:null;mapSelected=null;
  mapState.openMap(mapHint);
  $('hintCard').hidden=true;
  $('map').hidden=false;
  requestAnimationFrame(renderMap);
}
function closeMap(){
  mapState.closeMap();mapSelected=null;mapHint=null;
  $('map').hidden=true;
}
$('mapBtn').onclick=e=>{e.currentTarget.blur();openMap()};
$('mapMenuBtn').onclick=e=>{e.currentTarget.blur();openMap()};
$('map-close').onclick=e=>{e.currentTarget.blur();closeMap()};
$('mapLegend').innerHTML=MAP_LEGEND.map(l=>'<span><i style="background:'+l.color+'"></i>'+l.ml+' · '+l.en+'</span>').join('');
$('mapCanvas').addEventListener('pointerdown',e=>{
  e.preventDefault();
  const canvasEl=$('mapCanvas'),rect=canvasEl.getBoundingClientRect();
  const px=(e.clientX-rect.left)*(canvasEl.width/(rect.width||1));
  const py=(e.clientY-rect.top)*(canvasEl.height/(rect.height||1));
  const t=mapTransform(canvasEl.width,canvasEl.height);
  let picked=placeAt(px,py,canvasEl.width,canvasEl.height);
  if(mapHint&&mapMarkers&&Math.hypot(t.x(mapHint.x)-px,t.y(mapHint.z)-py)<=30)picked=mapHint;
  mapSelected=mapState.select(picked);
  sound.click(1.05);renderMap();
});
window.addEventListener('keydown',e=>{
  if(e.repeat)return;
  if(e.code==='KeyM'&&started&&!film&&!reportOpen){mapState.open?closeMap():openMap()}
  else if(e.code==='Escape'&&mapState.open)closeMap();
});
function syncOrientationUI(){
  const touch='ontouchstart' in window || navigator.maxTouchPoints>0;
  const portrait=window.innerWidth<=window.innerHeight;
  document.body.classList.toggle('portrait-touch', touch && portrait && document.body.classList.contains('playing'));
}
window.addEventListener('resize',()=>{if(mapState.open)renderMap();syncOrientationUI()});
window.addEventListener('orientationchange',syncOrientationUI);
syncOrientationUI();
try{history.pushState(null,'',location.href)}catch{}
window.addEventListener('popstate',()=>{
  if(document.fullscreenElement||document.webkitFullscreenElement){
    const exit=document.exitFullscreen||document.webkitExitFullscreen;
    if(exit)try{exit.call(document)}catch{}
    try{history.pushState(null,'',location.href)}catch{}
  }
});

function openSettings(){
  if(running)return;
  syncSettings();$('settings').hidden=false;
}
function closeSettings(){$('settings').hidden=true}
$('settingsBtn').onclick=e=>{e.currentTarget.blur();openSettings()};
$('settings-close').onclick=e=>{e.currentTarget.blur();closeSettings()};
$('settingsDone').onclick=e=>{e.currentTarget.blur();closeSettings()};
syncSettings();
const shakeBtn=$('shake');
function showShake(){
  shakeBtn.textContent='Shake: '+(shakeOn?'ON':'OFF');
  shakeBtn.setAttribute('aria-pressed',String(shakeOn));
}
try{shakeOn=localStorage.getItem('dz-shake')!=='0'}catch{}
showShake();
shakeBtn.onclick=()=>{
  shakeOn=!shakeOn;showShake();shakeBtn.blur();
  try{localStorage.setItem('dz-shake',shakeOn?'1':'0')}catch{}
};

function showWeapon(){
  const btn=$('weapon');
  btn.textContent=stats?stats.short:'RIFLE';
  btn.setAttribute('aria-label','Switch gun: '+(stats?stats.name:'Rifle'));
  $('reload').dataset.gun=gunId;
}
function saveGunAmmo(){ammoState[gunId]={ammo,reserve}}
function selectGun(id,force=false){
  if(!GUNS[id])return;
  if(!force){
    if(id===gunId)return;
    saveGunAmmo();
  }
  gunId=id;gun=weapons[id];
  for(const key of GUN_ORDER)weapons[key].gun.visible=false;
  gun.gun.visible=true;
  stats=gunStats(id,kit);
  const saved=ammoState[id];
  if(saved){ammo=saved.ammo;reserve=saved.reserve}
  else{ammo=stats.mag;reserve=stats.reserve;ammoState[id]={ammo,reserve}}
  reload=0;
  showWeapon();
  if(running)hud();
}
function cycleGun(){
  if(!running||!hp)return;
  if(mode==='openworld'){
    const list=STORY_WEAPONS.filter(w=>collected.includes(w.id)).map(w=>w.id);
    if(list.length<2)return;
    const next=list[(list.indexOf(equipped)+1)%list.length];
    setStoryWeapon(next);sound.click(1.05);updateWeaponGuide();
    return;
  }
  const list=GUN_ORDER.filter(id=>unlockedGun(id,wave,kills));
  if(list.length<2)return;
  selectGun(list[(list.indexOf(gunId)+1)%list.length]);
}
const weaponBtn=$('weapon');
weaponBtn.onpointerdown=e=>{if(e.pointerType!=='mouse'){e.preventDefault();cycleGun()}};
weaponBtn.onclick=e=>{weaponBtn.blur();if(!e.pointerType||e.pointerType==='mouse')cycleGun()};
window.addEventListener('keydown',e=>{if(e.code==='KeyQ'&&!e.repeat&&running&&hp)cycleGun()});
function renderInventory(){
  const box=$('inventoryList');if(!box)return;box.innerHTML='';
  const section=(title)=>{const el=document.createElement('div');el.className='inv-section';el.textContent=title;box.appendChild(el)};
  section('WEAPONS');
  const owned= mode==='openworld'?collected:GUN_ORDER.filter(id=>unlockedGun(id,wave,kills));
  const held=mode==='openworld'?equipped:gunId;
  for(const row of inventoryWeapons({collected:owned,equipped:held})){
    const btn=document.createElement('button');btn.type='button';btn.className='inv-row'+(row.equipped?' on':'');
    const name=document.createElement('span');name.textContent=row.label+(row.equipped?' · EQUIPPED':'');
    const kind=document.createElement('small');kind.textContent=row.kind==='gun'?(GUNS[row.id]?.short||'GUN'):'MELEE';
    btn.append(name,kind);
    btn.onclick=()=>{btn.blur();if(!row.owned)return;if(mode==='openworld')setStoryWeapon(row.id);else if(GUNS[row.id])selectGun(row.id);renderInventory();sound.click(1.05)};
    box.appendChild(btn);
  }
  section('SUPPLIES');
  for(const item of inventoryItems({ammo,reserve,hp,battery,petrol:petrolCans})){
    const el=document.createElement('div');el.className='inv-row';
    const name=document.createElement('span');name.textContent=item.label;
    const value=document.createElement('small');value.textContent=item.value;
    el.append(name,value);box.appendChild(el);
  }
  section('LOOT BAG');
  const lootRows=bagRows(bag);
  if(!lootRows.length){
    const el=document.createElement('div');el.className='inv-row';
    const name=document.createElement('span');name.textContent='EMPTY';
    const value=document.createElement('small');value.textContent='Search buildings';
    el.append(name,value);box.appendChild(el);
  }
  for(const item of lootRows){
    const el=document.createElement('div');el.className='inv-row'+(item.usable?' heal':'');
    const name=document.createElement('span');name.textContent=item.label;
    const value=document.createElement('small');value.textContent='x'+item.count;
    el.append(name,value);
    if(item.usable){
      const btn=document.createElement('button');btn.type='button';btn.className='inv-use';btn.textContent='USE';
      btn.setAttribute('aria-label','Use '+item.label);
      btn.onclick=()=>{btn.blur();useBagItem(item.id)};
      el.appendChild(btn);
    }
    box.appendChild(el);
  }
}
function useBagItem(id){
  if(!running&&started&&!hp)return;
  const result=useHealItem(bag,hp,id);
  if(!result.used){
    if(result.reason==='full'){$('reward').textContent='HEALTH FULL';$('effect').textContent='Health is already full';notice=1.6}
    return;
  }
  hp=result.hp;
  $('reward').textContent='ITEM USED';$('effect').textContent=result.message;notice=1.8;
  sound.click(1.2);hud();saveStory();renderInventory();
}
function openInventory(){if(!started||film||reportOpen)return;renderInventory();$('inventory').hidden=false}
function closeInventory(){$('inventory').hidden=true}
$('inventoryBtn').onclick=e=>{e.currentTarget.blur();$('inventory').hidden?openInventory():closeInventory()};
$('inventoryClose').onclick=e=>{e.currentTarget.blur();closeInventory()};
$('inventoryDone').onclick=e=>{e.currentTarget.blur();closeInventory()};
window.addEventListener('keydown',e=>{
  if(e.repeat||film||reportOpen)return;
  if(e.code==='KeyI'&&started){$('inventory').hidden?openInventory():closeInventory()}
  else if(e.code==='KeyN'&&running&&GUNS[equipped]){scopeMode=nextScopeMode(scopeMode);hud()}
});
$('scopeBtn').onclick=e=>{e.currentTarget.blur();if(!running||!GUNS[equipped])return;scopeMode=nextScopeMode(scopeMode);hud()};
const skinMaterial=(base,tint)=>{
  if(!base?.color||typeof base.clone!=='function')return null;
  let copy=null;
  try{copy=base.clone()}catch(error){return null}
  if(!copy||!copy.color||typeof copy.color.setHex!=='function')return null;
  copy.color.setHex(tint);
  return copy;
};
function applySkin(){
  const tint=skinTint(profile.selectedSkin||'default');
  if(typeof tint!=='number')return;
  const mats=[];
  for(const key of GUN_ORDER){
    const mesh=weapons[key]&&weapons[key].gun;
    if(!mesh||!mesh.material)continue;
    if(mats.includes(mesh.material))continue;
    mats.push(mesh.material);
  }
  for(const base of mats){
    const copy=skinMaterial(base,tint);
    if(!copy)continue;
    for(const key of GUN_ORDER){
      const mesh=weapons[key]&&weapons[key].gun;
      if(mesh&&mesh.material===base){
        mesh.userData.baseMat=base;
        mesh.material=copy;
      }
    }
  }
}
applySkin();

const BREEDS={
  village:{hp:1,speed:1,damage:1,size:1,tint:[1,1,1]},
  paddy:{hp:.8,speed:1.3,damage:.9,size:.9,tint:[1.1,.65,.35]},
  backwaters:{hp:1.5,speed:.85,damage:1.2,size:1.08,tint:[.35,.9,1.2]},
  munnar:{hp:1.1,speed:1.15,damage:1.4,size:1,tint:[1.5,1.6,1.8]}
};
function breed(mesh,tint){
  mesh.traverse(o=>{
    const at=o.geometry?.attributes.paint;if(!at)return;
    const base=o.geometry.userData.base||=at.array.slice();
    for(let i=0;i<at.count;i++)for(let j=0;j<3;j++)at.array[i*at.itemSize+j]=base[i*at.itemSize+j]*tint[j];
    at.needsUpdate=true;
  });
}
function spawn(a,x,z,route='street'){
  const type=BREEDS[area]||BREEDS.village;breed(a.mesh,type.tint);
  const profile=profiles[a.kind];
  a.indoor=null;a.storyWave=null;a.storySite=null;a.siegeMode=false;a.route=route;a.crawl=a.kind==='crawler';a.down=a.crawl?1:0;a.navPlaced=null;
  resetAttack(a);a.resetMotion?.();a.walkBlend=0;a.spawnZone=null;
  a.mesh.visible=a.shade.visible=true;
  a.scale=profile.size*type.size;

  a.mesh.position.set(x,0,z);
  const shape=a.bodyScale||{x:1,y:1,z:1};
  a.mesh.scale.set(a.scale*shape.x,a.scale*shape.y,a.scale*shape.z);
  a.snarled=false;a.alertLeft=0;a.attackSlot=false;a.shoved=0;
  a.lured=0;a.state='unaware';a.memory=0;a.focus=a.heard=null;
  a.hp=Math.ceil(profile.hp*type.hp);a.bite=type.damage;a.cool=0;a.flinch=0;a.fall=0;
  a.speed=profile.speed*type.speed*(.88+Math.random()*.27+min(.82,kills*.018));
}
function showBest(){
  if(mode==='level'&&chosen){
    const s=stars[chosen.id]||0;
    $('best').textContent='LEVEL '+chosen.id+' OF '+TOTAL_LEVELS+'  ·  '+'★'.repeat(s)+'☆'.repeat(3-s)+'  ·  '+totalStars(stars)+' STARS';
  }else if(mode==='daily'){
    $('best').textContent='DAILY '+daily.date+'  ·  BEST '+dailyBest(profile,daily)+' / '+daily.target+' PTS  ·  '+rankFor(profile.xp).name.toUpperCase();
  }else if(mode==='openworld'){
    $('best').textContent='UNRANKED EXPLORATION · NO LEVEL PROGRESS CHANGES';
  }else{
    $('best').textContent='BEST  '+profile.bestScore+' PTS  ·  WAVE '+(profile.bestWave||'—')+'  ·  '+profile.bestKills+' KILLS  ·  '+totalStars(stars)+' ★';
  }
}
function recordBest(){
  if(mode!=='endless'){showBest();return}
  const changed=recordEndlessBest(profile,{score,wave,kills});
  best={wave:profile.bestWave,kills:profile.bestKills};
  if(changed)saveProfile(localStorage,profile);
  showBest();
}
function renderShop(){
  $('shop-points').textContent=kit.points+' PTS';
  $('shopBtn').textContent='SHOP · '+kit.points+' PTS';
  for(const track of shopTracks){
    const level=kit.shop[track.key]||0;
    document.querySelectorAll('#pips-'+track.key+' i').forEach((el,i)=>el.classList.toggle('on',i<level));
    const btn=$('buy-'+track.key),cost=shopCost(kit,track.key);
    btn.textContent=cost===null?'MAX':cost+' PTS';
    btn.disabled=cost===null||kit.points<cost;
  }
}
function openShop(){
  if(!running)return;
  shopOpen=true;
  $('shop').hidden=false;
  $('shopBtn').hidden=true;
  renderShop();
}
function closeShop(){
  shopOpen=false;
  $('shop').hidden=true;
  $('shopBtn').hidden=!(running&&breakTimer>=0);
}
function buyUpgrade(key){
  if(!shopOpen||!buyShop(kit,key))return;
  stats=gunStats(gunId,kit);
  if(key==='magazine'){
    reload=0;ammo=stats.mag;
    if(ammoState[gunId])ammoState[gunId].ammo=ammo;
  }
  renderShop();
  if(running)hud();
  sound.click(1.1);
}
for(const track of shopTracks){
  const btn=$('buy-'+track.key);
  btn.onclick=()=>{btn.blur();buyUpgrade(track.key)};
}
$('shop-close').onclick=()=>{$('shop-close').blur();closeShop()};

function beginWave(n){
  wave=n;breakTimer=-1;waveBanner=2.8;
  sound.chenda();
  shopOpen=false;$('shop').hidden=true;$('shopBtn').hidden=true;
  recordBest();
  const unlocked=GUN_ORDER.filter(id=>GUNS[id].unlockWave===n&&!unlockedGun(id,n-1,kills));
  if(unlocked.length){
    const g=GUNS[unlocked[0]];
    $('reward').textContent=g.name+' unlocked';
    $('effect').textContent='Tap the gun button to switch';
    notice=2.5;
  }
  if(bossWave(n)){
    $('reward').textContent='BOSS WAVE';
    $('effect').textContent='A heavy infected is coming';
    notice=2.5;
  }
  const count=waveCount(n),boss=bossWave(n)?BOSS_INDEX:-1;
  for(let i=0;i<horde.length;i++){
    const a=horde[i];
    if(i<count||i===boss){
      const [x,z,route]=entry(serial++,player,yaw,street.obstacles,horde,Math.random,street.bounds);
      spawn(a,x,z,route);
    }else{
      a.hp=0;a.fall=0;a.down=0;a.mesh.visible=a.shade.visible=false;
    }
  }
}
// Vehicle loot is an explicit, once-per-run pickup. Petrol remains a carried
// session item for a later survival mechanic; it never alters campaign progress.
function nearbyLootTarget(){
  if(!running||buildingFloor!==0||buildingY>.35)return null;
  return lootTarget(buildingRoom,player,buildingFloor,buildingY,lootState);
}
function applyLootItems(found){
  for(const id of found){
    const def=LOOT_ITEMS[id];if(!def)continue;
    if(def.weapon){
      const w=STORY_WEAPONS.find(a=>a.id===def.weapon);
      if(w&&!collected.includes(w.id)){collected.push(w.id);setStoryWeapon(w.id);recordGoal(attempt,w.id)}
    }else if(def.ammo){
      reserve=min(144,reserve+def.ammo);if(GUNS[equipped]&&!ammo)refill();
    }else if(def.battery){
      battery=100;
    }
  }
}
function searchBuildingLoot(target){
  if(!target)return;
  if(target.searched){
    $('reward').textContent='EMPTY';$('effect').textContent=target.room.name+' · already searched';notice=1.5;
    sound.click(.9);return;
  }
  const result=searchLoot(lootState,target.room);
  if(!result.ok)return;
  bag=addLootToBag(bag,result.found);
  applyLootItems(result.found);
  emitStealthNoise('loot',target.spot.x,target.spot.z);
  $('reward').textContent='SEARCHED · '+target.room.name.toUpperCase();
  $('effect').textContent='Found '+lootSummary(result.found);notice=2.6;
  sound.click(1.4);saveStory();if(!$('inventory').hidden)renderInventory();
}
function trafficInteraction(){
  const clear=ensureNavigation().clear;
  const loot=nearbyLootTarget(),next=nextWeapon(collected);
  const weapon=pickupInReach(player,next,clear)?next:null;
  const door=buildingY<.55?doors.nearby(player.x,player.z,1.9):null;
  const item=street.traffic?.nearestLoot(player,clear)||null;
  const barricade=mode==='openworld'&&buildingY<.35&&!terrace?BARRICADES.find(site=>canBarricade(storyProgress,site.id,storyClock.tick)&&hypot(player.x-site.x,player.z-site.z)<1.45&&clear(player.x,player.z,site.x,site.z)):null;
  const action=loot?'loot':barricade?'barricade':interactionAction({weapon,door,item,throwReady:mode==='openworld'&&!terrace});
  return {action,loot,weapon,door,item,barricade};
}
function interactTraffic(){
  if(!running||shopOpen||buildingY>.55)return;
  const {action,loot,door,barricade}=trafficInteraction();
  if(action==='loot'){searchBuildingLoot(loot);return}
  if(action==='barricade'){
    if(buildBarricade(storyProgress,barricade.id,storyClock.tick)){
      homeBarricades.update(storyProgress,true);
      updateLabel('reward','BARRICADE READY');updateLabel('effect',barricade.name+' · 100%');notice=2.5;sound.click(1.4);saveStory();
    }
    return;
  }
  if(action==='door'){
    doors.toggle(door);
    $('reward').textContent=door.open?'DOOR OPENED':'DOOR CLOSED';
    $('effect').textContent=door.room.name;notice=1.3;sound.click(.9);
    return;
  }
  if(action==='weapon'||action==='item'){pickupHand();return}
  if(action==='stone')noiseProps.toss(player,yaw,ensureNavigation().clear);
}
// Dedicated hand button: picks up a nearby gun or nearby supplies only.
function pickupHand(){
  if(!running||shopOpen||buildingY>.55)return false;
  const clear=ensureNavigation().clear;
  const next=nextWeapon(collected);
  if(pickupInReach(player,next,clear)){collectWeapon(next);return true}
  const traffic=street.traffic;
  if(!traffic)return false;
  const item=traffic.nearestLoot(player,clear);
  if(!item)return false;
  if((item.type==='ammo'&&reserve>=144)||(item.type==='battery'&&battery>=100)){
    $('reward').textContent=item.type==='ammo'?'RESERVE FULL':'TORCH FULL';$('effect').textContent='Leave supplies for later';notice=1.5;return false;
  }
  const type=traffic.collect(item);if(!type)return false;
  emitStealthNoise('loot',item.point.x,item.point.z);
  let message;
  if(type==='ammo'){const gain=Math.min(LOOT.ammo.amount,144-reserve);reserve+=gain;message='+'+gain+' reserve rounds';if(!ammo)refill()}
  else if(type==='bandage'){bag=addLootToBag(bag,['bandage']);message='Bandage added to bag';saveStory();if(!$('inventory').hidden)renderInventory()}
  else if(type==='battery'){battery=100;message='Torch battery full'}
  else{petrolCans++;message='Carried petrol cans: '+petrolCans}
  $('reward').textContent='VEHICLE LOOT';$('effect').textContent=message;notice=1.8;
  $('trafficLoot').hidden=true;sound.click(1.4);return true;
}
$('trafficLoot').onpointerdown=e=>{if(e.pointerType!=='mouse'){e.preventDefault();interactTraffic()}};
$('trafficLoot').onclick=e=>{e.currentTarget.blur();if(!e.pointerType||e.pointerType==='mouse')interactTraffic()};
for(const [id,kind] of [['throwStone','stone'],['throwBottle','bottle'],['throwGrenade','grenade']]){
  const btn=$(id);
  btn.onpointerdown=e=>{if(e.pointerType!=='mouse'){e.preventDefault();throwItem(kind)}};
  btn.onclick=e=>{e.currentTarget.blur();if(!e.pointerType||e.pointerType==='mouse')throwItem(kind)};
}
$('pickupBtn').onpointerdown=e=>{if(e.pointerType!=='mouse'){e.preventDefault();pickupHand()}};
$('pickupBtn').onclick=e=>{e.currentTarget.blur();if(!e.pointerType||e.pointerType==='mouse')pickupHand()};
window.addEventListener('keydown',e=>{if(e.code==='KeyE'&&!e.repeat)interactTraffic()});
window.addEventListener('keydown',e=>{if(!e.repeat&&running&&mode==='openworld'&&!film&&!reportOpen){if(e.code==='KeyQ')throwItem('grenade');else if(e.code==='KeyG')throwItem('stone');else if(e.code==='KeyB')throwItem('bottle')}});
function updateTerracePrompt(){
  const btn=$('terrace');
  if(!running||mode!=='openworld'||buildingRoom?.levels>1){btn.hidden=true;return}
  const near=terrace?null:terraceNear(player.x,player.z,2.2);
  btn.hidden=!terrace&&!near;
  if(!btn.hidden)btn.textContent=terrace?'DESCEND':'CLIMB';
}
function toggleTerrace(){
  if(!running||mode!=='openworld'||buildingRoom?.levels>1)return;
  if(terrace){
    player.x=terrace.access.x;player.z=terrace.access.z;terrace=null;terraceY=0;
    $('reward').textContent='BACK ON THE GROUND';$('effect').textContent='Terrace left';notice=1.4;saveStory();
  }else{
    const t=terraceNear(player.x,player.z,2.2);if(!t)return;
    terrace=t;terraceY=t.height;player.x=t.x;player.z=t.z;
    $('reward').textContent='TERRACE · '+t.name.toUpperCase();$('effect').textContent='Shoot infected from above';notice=2.2;saveStory();
  }
  sound.click(1.05);updateTerracePrompt();
}
function useBeacon(){
  if(!running||mode!=='openworld'||beaconCool>0)return false;
  beaconCool=6;sound.whistle();
  const site=nearestRefugee(player.x,player.z,80);
  if(!site){$('reward').textContent='BEACON SIGNAL SENT';$('effect').textContent='No refugee camp in range';notice=2;return false}
  if(contactedRefugees.includes(site.id)){$('reward').textContent='REFUGEES ALREADY CONTACTED';$('effect').textContent=site.name;notice=1.8;return true}
  contactedRefugees.push(site.id);recordGoal(attempt,'refugee-'+site.id);
  reserve=min(144,reserve+18);hp=min(100,hp+10);
  $('reward').textContent='REFUGEES CONTACTED';$('effect').textContent=site.name+' · +18 ammo · +10 HP';notice=2.7;
  return true;
}
$('terrace').onclick=e=>{e.currentTarget.blur();toggleTerrace()};
$('beacon').onclick=e=>{e.currentTarget.blur();useBeacon()};
$('sleepBtn').onclick=e=>{e.currentTarget.blur();sleepThroughNight()};
window.addEventListener('keydown',e=>{if(e.code==='KeyT'&&!e.repeat&&running&&mode==='openworld'&&!film&&!reportOpen)toggleTerrace()});
function updateTraffic(real){
  const btn=$('trafficLoot'),warning=$('trafficWarning'),traffic=street.traffic;
  doors.update(real);
  if(!running){btn.hidden=warning.hidden=true;return}
  const status=traffic?traffic.update(real,player,sound,outdoorThreatsAllowed()):null;
  if(shopOpen||buildingY>.55){btn.hidden=warning.hidden=true;return}
  const warningText=status||(noiseProps.pulse?noiseProps.pulse.kind.toUpperCase()+' · NOISE':'');
  warning.hidden=!warningText;if(warningText)updateLabel('trafficWarning',warningText);
  const {action,loot,weapon,door,item,barricade}=trafficInteraction();
  btn.hidden=!action;
  const hand=$('pickupBtn');
  if(hand){const can=!!weapon||!!item;hand.classList.toggle('ready',can);hand.disabled=!can}
  if(action==='stone'){
    btn.setAttribute('aria-label','Throw stone (E)');
    updateLabel('trafficLootLabel','STONE');
    updateLabel('trafficLootAction',noiseProps.wait>0?Math.ceil(noiseProps.wait)+'s':'THROW');
  }else if(action==='loot'){
    btn.setAttribute('aria-label',(loot.searched?'Empty container: ':'Search building: ')+loot.room.name);
    updateLabel('trafficLootLabel',loot.searched?'EMPTY':'SEARCH');updateLabel('trafficLootAction',loot.room.name.toUpperCase());
  }else if(action==='barricade'){
    const label=storyProgress.barricades[barricade.id].built?'REPAIR':'BARRICADE';
    btn.setAttribute('aria-label',label+' '+barricade.name);
    updateLabel('trafficLootLabel',label);updateLabel('trafficLootAction',barricade.name.toUpperCase());
  }else if(action==='weapon'){
    btn.setAttribute('aria-label','Pick up '+weapon.name);
    updateLabel('trafficLootLabel',weapon.name);updateLabel('trafficLootAction','PICK UP');
  }else if(action==='door'){
    btn.setAttribute('aria-label',(door.open?'Close door: ':'Open door: ')+door.room.name);
    updateLabel('trafficLootLabel','DOOR');updateLabel('trafficLootAction',door.open?'CLOSE DOOR':'OPEN DOOR');
  }else if(action==='item'){
    btn.setAttribute('aria-label','Pick up vehicle loot');
    updateLabel('trafficLootLabel',LOOT[item.type].label);updateLabel('trafficLootAction','PICK UP');
  }
}
function reset(){
  attempt=newAttempt();homeCompleted=checkpoint?.homeCompleted===true;
  reportOpen=false;survivalResult=null;$('survivalReport').hidden=true;$('gateAttack').hidden=true;$('sleepBtn').hidden=true;document.body.classList.remove('reporting');
  storySeconds=cleanStorySeconds(checkpoint?.storySeconds);
  storyClock=createStoryClock(checkpoint?.clock,homeCompleted,storySeconds);
  storyProgress=createStoryProgress(checkpoint?.storyProgress,storyClock,checkpoint);storySpawnWait=0;announcedNightWave=0;homeBarricades.update(storyProgress,mode==='openworld'&&storyProgress.chapter>=3);
  chapterCheckpoints={...checkpoint?.chapterCheckpoints};checkpointAge=0;
  refreshClimate(performance.now(),true);syncToggles();
  street.traffic?.reset();street.traffic?.setInfectedVisible(outdoorThreatsAllowed());doors.reset();daylightCleared=false;petrolCans=0;
  terrace=null;terraceY=0;buildingRoom=null;buildingFloor=buildingY=0;indoorDefeated.clear();beaconCool=0;contactedRefugees=[];scopeMode='normal';guideField=null;guideNav=null;boatEngineOn=false;boatWake=false;sound.setEngine(false);
  $('inventory').hidden=true;$('scope').hidden=true;$('terrace').hidden=true;$('beacon').hidden=true;
  $('trafficLoot').hidden=$('trafficWarning').hidden=true;
  player.set(checkpoint?.x??stand.x,1.53,checkpoint?.z??stand.z);
  worldZone=null;zoneTimer=0;$('zonePopup').hidden=true;
  yaw=step=kills=reload=hit=fireDelay=aim=deadTime=0;
  serial=0;bodies.reset();
  navigation?.resetGoal();
  for(const car of street.glass)car.userData.restore();
  for(const crate of street.supplies){crate.visible=true;crate.userData.wait=0}
  for(const barrel of street.barrels){
    if(!barrel.alive)navDirty=true;
    barrel.alive=true;barrel.hp=barrel.maxHp;barrel.mesh.visible=true;
    if(barrel.obstacle){barrel.obstacle.w=.32;barrel.obstacle.d=.32}
    if(!street.hard.includes(barrel.mesh))street.hard.push(barrel.mesh);
  }
  for(const f of floaters){f.life=0;f.el.style.opacity='0'}
  reserve=72;kick=drift=heat=0;gait.reset();stance=damageTimer=0;light(false);
  stones=6;bottles=3;grenades=3;liveGrenades.length=0;stealthNoise=stepNoiseTimer=alarmNoiseTimer=0;updateThrowHud();
  if(noiseObstacles)resetNoiseProps(noiseObstacles);noiseFx?.reset();stealthMarks&&markEls.forEach(el=>{el.style.display='none'});
  kit=loadout();hp=100;healthRecovery.reset();ammoState={};
  selectGun(mode==='level'&&chosen?LEVEL_GUNS[(chosen.id-1)%6]:'rifle',true);
  battery=cleanBattery(checkpoint?.battery);light(checkpoint?.torchOn===true);lowFpsStreak=0;ctx.gunScene.visible=false;ammo=reserve=0;yaw=checkpoint?.yaw??Math.PI;
  headshots=notice=headshotPop=shakeAmt=slowTimer=0;pitch=-.035;
  score=shots=hitShots=hpLost=runTime=0;levelDone=false;bossKills=0;lastRun=null;
  wave=1;breakTimer=-1;waveBanner=2.2;shopOpen=false;
  $('shop').hidden=true;$('shopBtn').hidden=true;$('complete').hidden=true;renderShop();
  progress();showBest();
  u.wound.value=u.flash.value=0;
  for(const w of Object.values(weapons))w.reset();
  sound.reset();fx.reset();
  // A menu preview actor is never part of the playable population.
  for(const a of horde){a.hp=0;a.mesh.visible=a.shade.visible=false;a.stealth=null;a.storyWave=null}
  if(!started&&!checkpoint)spawn(horde[0],0,-144);
  noiseProps.reset();stimulus=fieldCue=null;stepDelay=0;spawnWait=.25;noise=swing=shoveTime=0;unstuck.reset();melee.reset();encounters.reset();jump.reset();lowerBody.reset();jumpQueued=false;lean=enemyWarning=0;for(const a of acid){a.left=0;a.mesh.visible=false}
  const legacy=checkpoint&&!Array.isArray(checkpoint.collected)&&Math.hypot(player.x-stand.x,player.z-stand.z)>22;
  collected=Array.isArray(checkpoint?.collected)?checkpoint.collected.filter(id=>STORY_WEAPONS.some(w=>w.id===id)):legacy?['iron-rod']:[];
  equipped=collected.includes(checkpoint?.equipped)?checkpoint.equipped:legacy?'iron-rod':null;
  bag=cleanBag(checkpoint?.bag);lootState=createLootState({searched:checkpoint?.searched});
  setStoryWeapon(equipped,true);
  restoreBuilding();dog.reset(player,ensureNavigation(),yaw);equipment.root.visible=false;
  lootMarkers?.update(player,lootState,0,false);
  street.updateVisibility(player,u.quality.value,true);

}
reset();
const areaButtons=[...document.querySelectorAll('#areaPick button')];
function areaLabel(){return KERALA[area].name.toUpperCase()}
function setArea(id){
  // The large map is only built if the player selects Open World.
  if(id==='openworld'&&!areas[id])areas[id]=buildArea(ctx,id);
  if(!areas[id]||id===area)return;
  if(id!=='openworld')classicArea=id;
  area=id;street=areas[id];
  applyArea(id);
  sound.setAmbience(areas[id].mods.frog??1);
  // Keep the same shadows when switching maps.
  for(const a of horde){
    street.root.add(a.shade);
  }
  navDirty=true;reset();
  if(id==='openworld'){
    ensureNavigation();
    street.updateVisibility(player,u.quality.value,true);
  }
  areaButtons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.area===id)));
  $('status').textContent='NIGHTFALL   /   '+areaLabel();
  $('action').textContent='ENTER '+areaLabel();
}
for(const btn of areaButtons)if(btn.dataset.area===area)btn.setAttribute('aria-pressed','true');
const modeButtons=[...document.querySelectorAll('#modePick button')];
function renderLevels(){
  for(const b of document.querySelectorAll('#levelList .level-card')){
    const id=Number(b.dataset.level),s=stars[id]||0,open=levelUnlocked(stars,id),lv=levelFor(id);
    b.classList.toggle('locked',!open);
    b.disabled=!open;
    b.classList.toggle('done',s>0);
    b.setAttribute('aria-label','Level '+id+' '+lv.name+', '+(open?s+' of 3 stars':'locked'));
    b.querySelector('.lv-stars').textContent=open?'★'.repeat(s)+'☆'.repeat(3-s):'LOCKED';
  }
}
function buildLevelList(){
  const box=$('levelList');box.innerHTML='';
  for(const areaId of LEVEL_AREA_ORDER){
    const sec=document.createElement('div');sec.className='level-group';
    const head=document.createElement('h3');head.textContent=KERALA[areaId].name.toUpperCase()+' · '+KERALA[areaId].ml;
    sec.appendChild(head);
    const grid=document.createElement('div');grid.className='level-grid';
    for(const lv of levelsForArea(areaId)){
      const b=document.createElement('button');b.className='level-card';b.dataset.level=String(lv.id);
      const id=document.createElement('span');id.className='lv-id';id.textContent=lv.id;
      const name=document.createElement('span');name.className='lv-name';name.textContent=lv.name.toUpperCase();
      const st=document.createElement('span');st.className='lv-stars';st.textContent='★☆☆';
      const boss=document.createElement('span');boss.className='lv-boss';boss.textContent=lv.boss?'BOSS · WAVE '+lv.waves:'WAVES '+lv.waves;
      b.append(id,name,st,boss);
      b.onclick=()=>{b.blur();if(!setLevel(lv.id))return;closeLevels();};
      grid.appendChild(b);
    }
    sec.appendChild(grid);box.appendChild(sec);
  }
}
function openLevels(){renderLevels();$('levels').hidden=false}
function closeLevels(){$('levels').hidden=true}
function updateMenu(){
  document.body.classList.add('mode-openworld');
  $('action').textContent=started?'RESUME':checkpoint?'CONTINUE · '+hero.name:'BEGIN STORY';
  $('status').textContent=started?'PAUSED':'OPEN WORLD STORY';
  $('areaNote').textContent='Leave inu naattil vannathaanu. Ini veettil ethanam.';
  $('identity').hidden=!!checkpoint;$('restartStory').hidden=!checkpoint;
}
$('heroName').value=hero.name;
function choose(sex){
  hero.sex=sex;
  for(const b of document.querySelectorAll('[data-sex]'))b.setAttribute('aria-pressed',String(b.dataset.sex===sex));
}
for(const b of document.querySelectorAll('[data-sex]'))b.onclick=()=>choose(b.dataset.sex);
choose(hero.sex);
$('restartStory').onclick=()=>{checkpoint=null;homeCompleted=false;try{localStorage.removeItem(saveKey)}catch{}updateMenu();$('heroName').focus()};
function begin(){
  if(film)return;
  if(started||checkpoint){play(true);return}
  const field=$('heroName'),err=$('nameErr'),check=validateHeroName(field.value);
  hero.name=check.name;
  if(!check.ok){
    field.focus();$('status').textContent=check.message;
    if(err){err.textContent='Please enter your name to start.';err.hidden=false}
    field.setAttribute('aria-invalid','true');return;
  }
  if(err){err.hidden=true;err.textContent=''}
  field.setAttribute('aria-invalid','false');
  field.blur();reset();sound.active(true);light(false);
  for(const a of horde){a.hp=0;a.mesh.visible=a.shade.visible=false}
  filmTime=0;last=performance.now();
  film=opening(ctx,street,horde[0],sound,hero,()=>{
    film=null;refreshClimate(performance.now(),true);play(true);saveStory();showHintCard();$('zonePopup').textContent='KSRTC BUS STAND';
  },{flash:()=>lightningFlash&&weatherEffects,companion:dog});
  refreshClimate(performance.now(),true,true);film.draw(0);
}
window.addEventListener('keydown',e=>{if(film&&e.code==='Escape')film.finish()});
document.addEventListener('visibilitychange',()=>{
  last=performance.now();
  if(film){if(document.hidden)film.stopVoice();sound.active(!document.hidden)}
  else if(document.hidden&&running&&hp>0)saveStory();
});
window.addEventListener('pagehide',()=>{if(running&&hp>0&&!film)saveStory()});
function refreshDaily(){}
function settleRun(extra={}){
  const run={mode:mode==='daily'?'daily':mode,score,kills,wave,headshots,stars:extra.stars||0,area,duration:runTime,bossKills,levelId:chosen?chosen.id:0};
  const before=rankFor(profile.xp);
  const baseXp=xpForRun(run);
  let bonus=0;
  if(mode==='daily'&&daily&&score>=daily.target&&dailyBest(profile,daily)<daily.target)bonus=daily.bonus||DAILY_BONUS;
  profile.xp=(profile.xp||0)+baseXp+bonus;
  profile.runs=(profile.runs||0)+1;
  profile.totalKills=(profile.totalKills||0)+kills;
  if(mode==='daily'&&daily){
    const same=profile.daily.date===daily.date;
    profile.daily={date:daily.date,best:Math.max(same?profile.daily.best:0,score),played:(same?profile.daily.played||0:0)+1};
  }
  const unlocked=unlockAchievements(profile,{...run,totalKills:profile.totalKills,dailyDone:mode==='daily'&&dailyDone(profile,daily)});
  const after=rankFor(profile.xp);
  saveProfile(localStorage,profile);
  recordLocalBoard(localStorage,{mode:run.mode,nickname:profile.nickname||'Guest',score,wave,kills,levelId:run.levelId,stars:run.stars,date:mode==='daily'&&daily?daily.date:''});
  if(cloudUser)pushProfile(cloudUser.uid,profile).catch(()=>{});
  lastRun={mode:run.mode,area,areaName:KERALA[area].name,score,kills,wave,headshots,stars:run.stars,levelId:run.levelId,duration:runTime};
  refreshDaily();
  return {xp:baseXp+bonus,baseXp,bonus,before,after,rankUp:after.level>before.level,unlocked};
}
function renderExtras(){
  const rank=rankFor(profile.xp);
  $('rankNow').textContent=rank.name.toUpperCase()+' · '+rank.xp+' XP'+(rank.nextName?' · NEXT: '+rank.nextName.toUpperCase()+' AT '+rank.nextXp+' XP':' · TOP RANK');
  $('rankBar').style.transform='scaleX('+rank.progress.toFixed(3)+')';
  const ranks=$('rankList');ranks.innerHTML='';
  for(const r of RANKS){
    const row=document.createElement('div');row.className='board-row'+(profile.xp>=r.xp?'':' locked');
    const name=document.createElement('span');name.className='board-name';name.textContent=r.name;
    const pts=document.createElement('strong');pts.style.fontSize='10px';pts.textContent=r.xp+' XP';
    row.append(name,pts);ranks.appendChild(row);
  }
  const skins=$('skinList');skins.innerHTML='';
  for(const sk of skinsFor(profile.xp)){
    const row=document.createElement('div');row.className='skin-row';
    const dot=document.createElement('i');dot.style.background=sk.swatch;
    const name=document.createElement('span');name.className='board-name';name.textContent=sk.name+(sk.id===profile.selectedSkin?' · ON':'');
    const btn=document.createElement('button');btn.textContent=sk.unlocked?(sk.id===profile.selectedSkin?'EQUIPPED':'EQUIP'):sk.xp+' XP';
    btn.disabled=!sk.unlocked||sk.id===profile.selectedSkin;
    btn.onclick=()=>{btn.blur();if(!selectSkin(profile,sk.id))return;saveProfile(localStorage,profile);applySkin();renderExtras();updateAccountUI();if(cloudUser)pushProfile(cloudUser.uid,profile).catch(()=>{});};
    row.append(dot,name,btn);skins.appendChild(row);
  }
  const achs=$('achList');achs.innerHTML='';
  for(const a of achievementList(profile)){
    const row=document.createElement('div');row.className='ach-row'+(a.unlocked?' on':'');
    row.textContent=(a.unlocked?'✓ ':'○ ')+a.name+' — '+a.desc;achs.appendChild(row);
  }
}
function openExtras(){renderExtras();$('extras').hidden=false}
function closeExtras(){$('extras').hidden=true}
function showSurvivalReport(result,ending=null){
  if(reportOpen)return;
  const report=buildReport(attempt,{name:hero.name,location:zoneAt(player.x,player.z)?.name||areaLabel(),score,shots,hitShots,headshots,hp},result,ending);
  const record=saveBestScore(localStorage,report.score,sessionStoryBest);sessionStoryBest=record.best;
  survivalResult={...report,...record};
  const r=survivalResult,el=$('survivalReport');
  reportOpen=true;running=false;
  el.dataset.result=r.type;el.classList.toggle('reduce-motion',reduceMotion);el.scrollTop=0;
  document.body.classList.add('reporting');document.body.classList.remove('playing');
  $('death').hidden=$('complete').hidden=true;
  updateLabel('report-title',r.title);updateLabel('report-ml',r.malayalam);updateLabel('report-cause',r.reason);
  updateLabel('report-player',r.name+' · '+r.location+' · HP '+r.health+'%');
  updateLabel('report-score',r.score.toLocaleString('en-IN'));updateLabel('report-rank',r.rank);
  updateLabel('report-best',r.best.toLocaleString('en-IN'));$('report-record').hidden=!r.record;
  updateLabel('report-points',r.combatScore+' combat + '+r.explorePoints+' exploration + '+r.goalPoints+' objectives');
  updateLabel('report-time',durationLabel(r.seconds));updateLabel('report-distance',distanceLabel(r.distance));
  updateLabel('report-kills',r.kills);updateLabel('report-headshots',r.headshots);
  updateLabel('report-accuracy',r.accuracy===null?'—':r.accuracy+'%');
  updateLabel('report-hits',r.hits+'/'+r.attacks+' attacks');
  updateLabel('report-objectives',r.goals.length+'/'+r.goalTotal);
  for(const [type,count] of Object.entries(r.byType))updateLabel('report-'+type,count);
  updateLabel('report-area-count','AREAS VISITED · '+r.visits.length);
  updateLabel('report-area-list',r.visits.join(' · ')||'—');
  updateLabel('report-goal-list',r.goals.join(' · ')||'—');
  updateLabel('report-primary',r.type==='death'?'RETRY CHECKPOINT':r.type==='home'?'CONTINUE INTO NIGHT':'MAIN MENU');
  $('report-menu').hidden=r.type==='victory';
  updateLabel('report-note',(r.type==='death'?'Retry from your last checkpoint.':r.type==='home'?(hero.sex==='female'?'Amma: Molu, nee vannallo! ':'Amma: Monu, nee vannallo! ')+'Achan: We are together now. Barricade both gates. Protect the family through three waves.':'Story outcome recorded. Family safety '+storyProgress.familyHP+'%.')+' This attempt · '+(r.saved?'Best saved on this device.':'Best available for this session only.'));
  el.hidden=false;$('report-title').focus({preventScroll:true});
}
function closeSurvivalReport(){
  reportOpen=false;$('survivalReport').hidden=true;document.body.classList.remove('reporting');closeShare();
}
$('report-primary').onclick=e=>{
  e.currentTarget.blur();const type=survivalResult?.type;
  closeSurvivalReport();
  if(type==='victory'){toMenu();return}
  if(type==='death'&&mode==='openworld'){const start=chapterCheckpoints[String(storyProgress.chapter)];if(start)checkpoint={...start,chapterCheckpoints:{...chapterCheckpoints}}}
  retryLock=0;play(true);
};
$('report-menu').onclick=e=>{e.currentTarget.blur();toMenu()};
$('report-share').onclick=e=>{e.currentTarget.blur();showShare()};
window.addEventListener('keydown',e=>{
  if(!reportOpen)return;
  if(e.key==='Escape'&&!$('share').hidden){e.preventDefault();closeShare();return}
  if(e.key!=='Tab')return;
  const dialog=$('share').hidden?$('survivalReport'):$('share');
  const focusable=[...dialog.querySelectorAll('button:not([disabled]),textarea')].filter(o=>o.getClientRects().length);
  const first=focusable[0],last=focusable[focusable.length-1];
  if(e.shiftKey&&(document.activeElement===first||!focusable.includes(document.activeElement))){e.preventDefault();last?.focus()}
  else if(!e.shiftKey&&(document.activeElement===last||!focusable.includes(document.activeElement))){e.preventDefault();first?.focus()}
});
let shareBlob=null,shareGeneration=0;
function shareText(){
  if(reportOpen&&survivalResult)return resultText(survivalResult);
  const r=lastRun;
  if(!r)return '';
  return 'I scored '+r.score+' in DEAD ZONE ('+(r.mode==='level'?'Level '+r.levelId:'wave '+r.wave+', '+r.kills+' kills')+') as '+cleanNickname(profile.nickname)+' ['+rankFor(profile.xp).name+']. Can you beat it?';
}
function showShare(){
  if(!lastRun&&!(reportOpen&&survivalResult))return;
  const box=$('shareCanvas'),context=box.getContext('2d');
  $('share').hidden=false;
  if(!context){$('shareMsg').textContent='This browser cannot draw the card.';return}
  if(!reportOpen||!survivalResult)drawCard(context,{...lastRun,nickname:profile.nickname||'Guest',xp:profile.xp,date:todayKey()},box.width,box.height);
  $('shareMsg').textContent='';$('shareTextFallback').hidden=true;
  const generation=++shareGeneration;shareBlob=null;$('shareSend').disabled=true;$('shareDownload').disabled=true;
  const encode=()=>{if(generation!==shareGeneration)return;
  if(reportOpen&&survivalResult)drawSurvivalCard(context,survivalResult,box.width,box.height);
  box.toBlob(blob=>{
    if(generation!==shareGeneration)return;
    shareBlob=blob;$('shareSend').disabled=$('shareDownload').disabled=!blob;
    if(!blob)updateLabel('shareMsg','Image unavailable. You can still share text.');
  },'image/png');};
  if(reportOpen&&document.fonts?.ready)document.fonts.ready.then(encode,encode);else encode();
  $('share-close').focus({preventScroll:true});
}
function closeShare(){
  $('share').hidden=true;$('shareTextFallback').hidden=true;shareGeneration++;shareBlob=null;
  if(reportOpen)$('report-share').focus({preventScroll:true});
}
$('extrasBtn').onclick=e=>{e.currentTarget.blur();openExtras()};
$('extras-close').onclick=e=>{e.currentTarget.blur();closeExtras()};
$('extras-done').onclick=e=>{e.currentTarget.blur();closeExtras()};
for(const button of [$('shareBtn'),$('death-share')]){
  button.onclick=e=>{e.currentTarget.blur();showShare()};
}
$('share-close').onclick=e=>{e.currentTarget.blur();closeShare()};
$('share-done').onclick=e=>{e.currentTarget.blur();closeShare()};
function downloadShare(){
  if(!shareBlob)return;
  const link=document.createElement('a');
  link.href=URL.createObjectURL(shareBlob);link.download='dead-zone-'+todayKey()+'.png';
  document.body.appendChild(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  updateLabel('shareMsg','Image ready. Share it with friends.');
}
$('shareDownload').onclick=e=>{e.currentTarget.blur();downloadShare()};
function showTextFallback(text){
  const field=$('shareTextFallback');field.value=text;field.hidden=false;field.focus();field.select();
  updateLabel('shareMsg','Select and copy the score text.');
}
$('shareTextBtn').onclick=async()=>{
  const text=shareText();if(!text)return;
  try{
    if(navigator.share){await navigator.share({title:'Dead Zone score',text});return}
    if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);updateLabel('shareMsg','Score text copied.');return}
  }catch(error){if(error?.name==='AbortError')return}
  showTextFallback(text);
};
$('shareSend').onclick=async()=>{
  if(!shareBlob)return;
  try{
    const file=new File([shareBlob],'dead-zone-score.png',{type:'image/png'});
    if(navigator.share&&navigator.canShare?.({files:[file]})){
      await navigator.share({title:'Dead Zone score',text:shareText(),files:[file]});return;
    }
  }catch(error){if(error?.name==='AbortError')return}
  downloadShare();
};
function finishLevel(){
  if(levelDone||mode!=='level'||!chosen)return;
  levelDone=true;
  const accuracy=shots?Math.round(hitShots/shots*100):0;
  const result={cleared:true,time:runTime,headshots,accuracy,hp,kills,score};
  const earned=starsFor(chosen,result);
  const record=recordLevelClear(profile,{levelId:chosen.id,stars:earned,score,kills,wave});
  stars=profile.stars;
  if(record.changed)saveProfile(localStorage,profile);
  running=false;shopOpen=false;
  document.body.classList.remove('playing');
  document.body.classList.add('dead');
  $('pause').hidden=true;$('shop').hidden=true;$('shopBtn').hidden=true;$('death').hidden=true;
  if(chosen.id===TOTAL_LEVELS)document.exitPointerLock?.();
  input.reset();sound.active(false);
  $('complete-title').textContent=chosen.id===TOTAL_LEVELS?'KERALA CLEARED':'LEVEL CLEAR';
  $('complete-name').textContent='LEVEL '+chosen.id+' · '+chosen.name.toUpperCase()+' · '+KERALA[chosen.area].name.toUpperCase();
  $('complete-stars').textContent='★'.repeat(earned)+'☆'.repeat(3-earned);
  $('complete-stars').dataset.stars=String(earned);
  $('complete-time').textContent=Math.round(runTime)+'s';
  $('complete-head').textContent=headshots;
  $('complete-acc').textContent=accuracy+'%';
  $('complete-score').textContent=score;
  const goals=$('complete-goals');goals.innerHTML='';
  for(const [label,goal] of [['Clear all waves',null],['★★ '+goalText(chosen.two),chosen.two],['★★★ '+goalText(chosen.three),chosen.three]]){
    const met=goal===null||goalMet(goal,result);
    const row=document.createElement('div');row.className='goal-row'+(met?' met':'');
    row.textContent=(met?'✓ ':'✗ ')+label;goals.appendChild(row);
  }
  const next=levelFor(chosen.id+1);
  $('complete-next').hidden=!next;
  $('complete-next').textContent=next?(next.area!==chosen.area?'NEXT AREA · '+KERALA[next.area].name.toUpperCase():'NEXT LEVEL '+next.id):'NEXT';
  const outcome=settleRun({stars:earned});
  const note=[];
  if(record.newStars>0)note.push('+'+record.newStars+' NEW STAR'+(record.newStars>1?'S':''));
  if(outcome.rankUp)note.push('RANK UP · '+outcome.after.name.toUpperCase());
  note.push('+'+outcome.xp+' XP · '+outcome.after.name.toUpperCase());
  if(next)note.push('UNLOCKED · LEVEL '+next.id+' '+next.name.toUpperCase());
  $('complete-note').textContent=note.join('   ·   ');
  submitCloud({mode:mode==='daily'?'daily':'level',dailyDate:daily.date,levelId:chosen.id,stars:earned,score,wave:chosen.waves,kills,duration:Math.round(runTime)});
  $('complete').hidden=false;
  $('status').textContent='LEVEL '+chosen.id+' CLEAR  /  '+earned+' STARS';
  showBest();
  const done=chosen.id,keep={hp,kit};
  if(done<TOTAL_LEVELS&&setLevel(done+1)){
    reset();kit=keep.kit;hp=min(100,keep.hp+30);stats=gunStats(gunId,kit);
    ammo=stats.mag;reserve=stats.reserve;renderShop();progress();
    $('complete').hidden=true;running=true;
    document.body.classList.add('playing');document.body.classList.remove('dead');
    $('pause').hidden=false;sound.active(true);sound.chenda();
    $('reward').textContent='LEVEL '+done+' CLEAR';$('effect').textContent='+30 HP · New weapon: '+GUNS[gunId].name;notice=3;
  }
}
function toMenu(){
  closeSurvivalReport();
  running=false;started=false;levelDone=false;retryLock=0;
  document.body.classList.remove('playing','dead','started');
  $('complete').hidden=true;$('death').hidden=true;$('pause').hidden=true;$('shop').hidden=true;$('shopBtn').hidden=true;shopOpen=false;
  document.exitPointerLock?.();input.reset();sound.active(false);
  reset();updateMenu();
}
$('complete-next').onclick=e=>{
  e.currentTarget.blur();
  const next=levelFor(chosen.id+1);
  if(!next||!setLevel(next.id))return;
  $('complete').hidden=true;reset();play(true);
};
$('complete-retry').onclick=e=>{e.currentTarget.blur();$('complete').hidden=true;reset();play(true)};
$('complete-menu').onclick=e=>{e.currentTarget.blur();toMenu()};
$('death-menu').onclick=e=>{e.currentTarget.blur();toMenu()};
$('leaveWorld').onclick=e=>{e.currentTarget.blur();if(mode==='openworld'&&!running)toMenu()};

// ---- Optional cloud account and leaderboards (guests never need them) ----
function updateAccountUI(){
  const name=cleanNickname(profile.nickname);
  const configured=cloudConfigured();
  $('accountBtn').textContent='ACCOUNT · '+(cloudUser?cleanBoardName(profile.nickname||cloudUser.displayName):name).toUpperCase();
  $('account-name').textContent=cloudUser?'SIGNED IN · '+cleanBoardName(profile.nickname||cloudUser.displayName):'GUEST · '+name;
  $('account-nick').value=profile.nickname||'';
  $('accountSetup').hidden=configured;
  $('googleSignIn').hidden=!configured||!!cloudUser;
  $('cloudSignOut').hidden=!cloudUser;
  $('cloudCodeRow').hidden=!cloudUser;
  $('cloudUid').textContent=cloudUser?cloudUser.uid:'';
  $('accountMsg').textContent=cloudUser?'Progress syncs to your Google account. Only your nickname is shown on boards.':'Sign in is optional. Guests keep all progress on this phone.';
}
function submitCloud(entry){
  if(!cloudUser)return;
  submitScore(cloudUser.uid,{...entry,nickname:profile.nickname||cloudUser.displayName}).catch(error=>console.warn('Score not saved',error?.message||error));
}
async function applyCloudSave(user){
  cloudUser=user;
  try{
    const remote=await pullProfile(user.uid);
    const merged=mergeProfiles(profile,remote||{});
    Object.assign(profile,merged);
    if(!profile.nickname)profile.nickname=cleanNickname(user.displayName);
    profile.nickname=cleanNickname(profile.nickname);
    stars=profile.stars;
    saveProfile(localStorage,profile);
    await pushProfile(user.uid,profile);
    updateMenu();updateAccountUI();
    if(profile.bestScore>0)submitCloud({mode:'endless',score:profile.bestScore,wave:profile.bestWave||1,kills:profile.bestKills,duration:0});
    if(!$('boards').hidden)refreshBoard();
  }catch(error){
    $('accountMsg').textContent='Sync failed: '+(error?.message||'check your connection');
  }
  updateAccountUI();
}
function renderFriends(){
  const box=$('friendList');box.innerHTML='';
  if(!friends.length){const p=document.createElement('p');p.className='panel-hint';p.textContent='No friends added yet.';box.appendChild(p);return}
  for(const f of friends){
    const row=document.createElement('div');row.className='friend-row';
    const name=document.createElement('span');name.textContent=cleanBoardName(f.nickname);
    const del=document.createElement('button');del.textContent='REMOVE';del.onclick=()=>removeFriend(cloudUser.uid,f.uid).then(()=>{friends=friends.filter(x=>x.uid!==f.uid);renderFriends();if(friendsOnly)refreshBoard()}).catch(()=>{});
    row.append(name,del);box.appendChild(row);
  }
}
function renderBoardRows(rows){
  const box=$('boardList');box.innerHTML='';
  if(!rows.length){const p=document.createElement('p');p.className='panel-hint';p.textContent='No scores yet. Play a run to put your nickname on the board.';box.appendChild(p);return}
  for(const row of rows){
    const el=document.createElement('div');el.className='board-row';
    const rank=document.createElement('span');rank.className='board-rank';rank.textContent='#'+row.rank;
    const who=document.createElement('span');who.className='board-name';who.textContent=row.nickname;
    const meta=document.createElement('span');meta.className='board-meta';meta.textContent=row.levelId?('L'+row.levelId+' · '+row.stars+'★'):('W'+row.wave+' · '+row.kills+'K');
    const pts=document.createElement('strong');pts.textContent=row.score;
    el.append(rank,who,meta,pts);box.appendChild(el);
  }
}
function modeLabel(m){return m==='endless'?'ENDLESS':m==='level'?'LEVELS':'DAILY'}
async function refreshBoard(){
  $('boardStatus').textContent='';
  renderBoardRows([]);
  const local=localBoardRows(localStorage,boardMode,{dailyDate:daily.date,limit:20});
  if(!cloudConfigured()){
    renderBoardRows(local);
    $('boardStatus').textContent=local.length?'Saved on this device · '+modeLabel(boardMode)+' · top '+local.length:'No local scores yet. Play a run to save one on this device.';
    $('friendsBox').hidden=true;
    return;
  }
  $('friendsBox').hidden=!cloudUser;
  if(!cloudUser){
    renderBoardRows(local);
    $('boardStatus').textContent=(local.length?'Saved on this device · '+modeLabel(boardMode)+' · ':'')+'Sign in with Google from ACCOUNT to see the cloud top 20 and friends leaderboards.';
    return;
  }
  $('boardStatus').textContent='Loading…';
  try{
    let rows;
    if(friendsOnly){
      friends=await fetchFriends(cloudUser.uid);renderFriends();
      rows=await friendBoard(boardMode,friends.map(f=>f.uid),{dailyDate:daily.date,limit:20});
      $('boardStatus').textContent='Friends only · '+friends.length+' friend'+(friends.length===1?'':'s')+' · '+modeLabel(boardMode);
    }else{
      rows=await fetchTop(boardMode,{dailyDate:daily.date,limit:20});
      $('boardStatus').textContent='Top 20 · '+modeLabel(boardMode);
    }
    renderBoardRows(rows);
  }catch(error){
    $('boardStatus').textContent='Leaderboard failed: '+(error?.message||'check your connection');
  }
}
const boardModeButtons=[...document.querySelectorAll('#boardTabs button')];
function openAccount(){updateAccountUI();$('account').hidden=false}
function closeAccount(){$('account').hidden=true}
function openBoards(){refreshBoard();$('boards').hidden=false}
function closeBoards(){$('boards').hidden=true}
$('accountBtn').onclick=e=>{e.currentTarget.blur();openAccount()};
$('account-close').onclick=e=>{e.currentTarget.blur();closeAccount()};
$('account-done').onclick=e=>{e.currentTarget.blur();closeAccount()};
$('boardBtn').onclick=e=>{e.currentTarget.blur();openBoards()};
$('boards-close').onclick=e=>{e.currentTarget.blur();closeBoards()};
$('boards-done').onclick=e=>{e.currentTarget.blur();closeBoards()};
$('account-save').onclick=e=>{
  e.currentTarget.blur();
  profile.nickname=cleanNickname($('account-nick').value);
  saveProfile(localStorage,profile);updateMenu();updateAccountUI();
  if(cloudUser)pushProfile(cloudUser.uid,profile).catch(error=>{$('accountMsg').textContent='Name not saved to cloud: '+(error?.message||'check your connection')});
};
$('googleSignIn').onclick=e=>{
  e.currentTarget.blur();
  $('accountMsg').textContent='Opening Google sign in…';
  signInWithGoogle().then(user=>{if(user)applyCloudSave(user)}).catch(error=>{$('accountMsg').textContent='Sign in failed: '+(error?.code||error?.message||'try again')});
};
$('cloudSignOut').onclick=e=>{
  e.currentTarget.blur();
  signOutCloud().then(()=>{cloudUser=null;updateAccountUI();if(!$('boards').hidden)refreshBoard()}).catch(()=>{});
};
for(const btn of boardModeButtons)btn.onclick=()=>{
  btn.blur();boardMode=btn.dataset.board;
  boardModeButtons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  refreshBoard();
};
$('friendsOnly').onchange=()=>{friendsOnly=$('friendsOnly').checked;refreshBoard()};
$('friendAdd').onclick=async e=>{
  e.currentTarget.blur();
  if(!cloudUser)return;
  const code=$('friendCode').value.trim();
  try{
    const friend=await addFriend(cloudUser.uid,code);
    $('friendCode').value='';
    friends=await fetchFriends(cloudUser.uid);renderFriends();
    $('boardStatus').textContent='Added '+friend.nickname+'.';
    if(friendsOnly)refreshBoard();
  }catch(error){
    $('boardStatus').textContent=error?.message||'Could not add friend.';
  }
};

function play(on,mouse=false){
  if(film||reportOpen||on&&levelDone)return;
  if(on&&(!started||!hp)){reset()}
  if(on&&!started){for(const a of horde){a.hp=0;a.mesh.visible=a.shade.visible=false}spawnWait=.15}
  // Discard time spent between the pause/resume event and the previous frame.
  last=performance.now();running=on;started=true;
  if(on){dog.root.visible=true;equipment.root.visible=true;if(mode==='openworld')recordVisit(attempt,zoneAt(player.x,player.z)?.id)}
  else {$('attackWarn').hidden=true;$('dogWarn').hidden=true;$('weaponGuide').hidden=true;$('gateAttack').hidden=true;$('sleepBtn').hidden=true;$('scope').hidden=true;$('beacon').hidden=true;$('terrace').hidden=true;$('scopeBtn').hidden=true;$('inventory').hidden=true;boatEngineOn=false;sound.setEngine(false)}
  document.body.classList.toggle('started',started);
  $('settings').hidden=true;$('levels').hidden=true;$('complete').hidden=true;
  if(on)saveStory(String(storyProgress.chapter));
  else if(hp>0)saveStory();
  if(on)showHintCard();else $('hintCard').hidden=true;
  fpsCount=fpsTime=0;
  document.body.classList.toggle('playing',on);
  syncOrientationUI();
  if(on)radarNext=0;
  $('pause').hidden=!on;
  document.body.classList.toggle('dead',!on&&hp<=0);
  $('death').hidden=on||hp>0;
  $('death-share').hidden=mode==='openworld';
  input.reset();melee.reset();swing=0;sound.active(on);
  if(on)$('status').textContent=(mode==='level'&&chosen?'LEVEL '+chosen.id+'  /  ':mode==='daily'?'DAILY  /  ':'NIGHTFALL   /   ')+areaLabel();
  if(!on){
    document.exitPointerLock?.();
    $('death-title').textContent=mode==='level'?'LEVEL FAILED':mode==='daily'?'DAILY OVER':'YOU DIED';
    $('status').textContent=hp?areaLabel()+' PAUSED':'OVERRUN  /  '+kills+' KILLS  /  '+headshots+' HEADSHOTS';
    $('action').textContent=hp?'RESUME':'TRY AGAIN';
    if(hp<=0){
      retryLock=1;
      $('death-kills').textContent=kills;
      $('death-headshots').textContent=headshots;
      $('death-pct').textContent=(kills?Math.round(headshots/kills*100):0)+'%';
      $('death-wave').textContent=wave;
      if(mode==='openworld'){
        // Exploration is not a ranked run; don't award XP, stars or scores.
        lastRun=null;
        showSurvivalReport('death');
      }else{
      $('death-best').textContent='BEST · '+profile.bestScore+' PTS · WAVE '+(profile.bestWave||'—')+' · '+profile.bestKills+' KILLS';
      const outcome=settleRun({});
      $('death-rank').textContent=outcome.after.name.toUpperCase()+'  ·  +'+outcome.xp+' XP';
      const extra=[];
      if(outcome.rankUp)extra.push('RANK UP · '+outcome.after.name.toUpperCase());
      if(outcome.unlocked.length)extra.push(outcome.unlocked.map(a=>a.name).join(' · '));
      $('death-note').textContent=extra.join('   ·   ');
      if(mode==='endless')submitCloud({mode:'endless',score,wave,kills,duration:Math.round(runTime)});
      if(mode==='daily'&&daily)submitCloud({mode:'daily',dailyDate:daily.date,score,wave,kills,duration:Math.round(runTime)});
      }
      $('retry').disabled=true;
    }
  }else if(mouse){
    try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
  }
}
$('identity').addEventListener('submit',e=>{e.preventDefault();if(!$('start').disabled)begin()});
$('start').addEventListener('click',()=>{
  if(!fsLandscape)return;
  try{
    const root=document.documentElement;
    const enter=root.requestFullscreen||root.webkitRequestFullscreen;
    if(enter){const p=enter.call(root);if(p&&typeof p.then==='function')p.catch(()=>{})}
  }catch{}
  try{
    const o=screen.orientation;if(o&&typeof o.lock==='function'){const p=o.lock('landscape');if(p&&typeof p.then==='function')p.catch(()=>{})}
  }catch{}
});
$('heroName').addEventListener('input',()=>{const err=$('nameErr');if(err){err.hidden=true;err.textContent=''}$('heroName').setAttribute('aria-invalid','false')});
$('heroName').addEventListener('keydown',e=>{
  if(!e.isComposing&&(e.key==='Enter'||e.code==='Enter'||e.keyCode===13)){
    e.preventDefault();if(!$('start').disabled){const form=$('identity');if(form.requestSubmit)form.requestSubmit();else begin()}
  }
});
$('retry').onclick=e=>{
  if($('retry').disabled)return;
  e.currentTarget.blur();
  retryLock=0;
  play(true);
};
function refill(){
  if(mode==='openworld'&&!GUNS[equipped])return;
  if(running&&reserve>0&&ammo<stats.mag&&!reload){reload=stats.reloadTime;sound.click(.72)}
}

function progress(){
  const next=upgrades[kit.level];
  $('kills').textContent=kills;
  $('next').textContent=next?next.name+' · '+kills+'/'+next.at:'All upgrades active';
  $('progress').style.transform='scaleX('+(next?kills/next.at:1)+')';
  $('capacity').textContent=reserve;
}

function waveCleared(){
  for(let i=0;i<waveEnemies(wave);i++)if(horde[i].hp>0)return false;
  return true;
}
function registerKill(a,head){
  if(a.indoor)indoorDefeated.add(a.indoor);
  const at=a.mesh.position.clone();
  bodies.add(a,ray.ray.direction);
  const points=killScore(a.kind,head);
  score+=points;
  addFloat('+'+points,at.setY(a.kind==='boss'?2.75:a.kind==='tank'?1.95:1.68),head?'#ffb45d':'#fff6e4');
  sound.thud();
  if(mode==='openworld')spawnWait=max(spawnWait,4.5);
  kills++;if(a.kind==='boss')bossKills++;
  if(mode==='openworld'){recordKillType(attempt,a.kind);if(recordStoryKill(storyProgress,a.storyWave,storyClock.tick)){if(a.storyWave==='home'&&nightComplete(storyProgress))recordGoal(attempt,'night-defence');saveStory()}}
  kit.points++;
  recordBest();
  const fresh=GUN_ORDER.find(id=>unlockedGun(id,wave,kills)&&!unlockedGun(id,wave,kills-1));
  if(fresh&&mode!=='openworld'){
    $('reward').textContent=GUNS[fresh].name+' unlocked';
    $('effect').textContent='Tap the gun button to switch';
    notice=2.5;
  }
  if(head){
    headshots++;headshotPop=1.15;sound.ding();
    if(breakTimer<0&&waveCleared())slowTimer=.5;
  }
  fx.stamp(a.mesh.position.clone().setY(.025),v(0,1,0),true,1.6);
  const upgrade=mode==='openworld'?null:award(kit,kills);
  if(upgrade){
    stats=gunStats(gunId,kit);
    if(upgrade.stats.capacity){ammo=stats.mag;reload=0}
    $('reward').textContent=upgrade.name;
    $('effect').textContent=upgrade.effect;
    notice=2.5;
  }
  progress();
}

// Resolve in car-local coordinates so slanted bumpers stay solid.
function collide(p){
  for(const o of street.obstacles){
    const c=cos(o.yaw),s=sin(o.yaw),x=p.x-o.x,z=p.z-o.z;
    let a=x*c-z*s,b=x*s+z*c;
    const w=o.w+.26-Math.abs(a),d=o.d+.26-Math.abs(b);
    if(w<=0||d<=0)continue;
    if(w<d)a+=Math.sign(a||1)*w;else b+=Math.sign(b||1)*d;
    p.x=o.x+a*c+b*s;p.z=o.z-a*s+b*c;
  }
}
function shoot(radius){
  const def=GUNS[gunId],shot=stats;
  fireDelay+=shot.interval;
  ammo--;shots++;
  emitStealthNoise('shot',player.x,player.z);
  if(gunId==='shotgun')sound.shotgun();
  else if(gunId==='sniper')sound.sniper();
  else sound.shot();
  u.flash.value=1;
  camera.updateMatrixWorld();
  heat=min(1,heat+.19);
  const recoil=def.recoil;
  kick=min(.158*recoil,kick+(.027+heat*.008)*recoil*(1-.57*aim)*(1-.24*stance));
  drift+=.009*recoil*(Math.random()-.5)*(1-.7*aim);
  gun.eject(fx);
  const shotDir=camera.getWorldDirection(new T.Vector3());
  if(gunId==='flamegun')fx.flame?.(player,shotDir);
  else if(gunId==='shockwave')fx.wave?.(player,shotDir);
  shakeAmt=min(1,shakeAmt+.18*recoil);
  let shotHit='',zombieHit=false;
  for(let p=0;p<shot.pellets;p++){
    const angle=Math.random()*Math.PI*2,r=radius*shot.spread*Math.sqrt(Math.random());
    center.set(r*cos(angle)*camera.projectionMatrix.elements[0],r*sin(angle)*camera.projectionMatrix.elements[5]);
    ray.setFromCamera(center,camera);
    const hits=trace(horde,ray.ray);
    const limit=shot.targets;
    ray.far=(hits[limit-1]?.distance??85)+5;
    const surface=ray.intersectObjects(street.hard,false)[0];
    if(surface&&surface.object.userData.barrel){
      const barrel=surface.object.userData.barrel;
      fx.burst(surface.point,false,true);
      barrel.hp-=hitDamage(shot,surface.distance,false);
      if(barrel.hp<=0)destroyBarrel(barrel);
      sound.smack();
      if(!shotHit){shotHit='hit'}
      continue;
    }
    let lastHit=null,struck=0;
    for(const h of hits){
      if(struck===limit||(surface&&h.distance>=surface.distance))break;
      struck++;lastHit=h;
      const a=h.actor,head=h.part==='head',leg=h.part==='leg';
      const cripple=leg&&!a.crawl&&a.hp===profiles[a.kind].hp;
      if(leg)a.crawl=true;
      a.hp=max(cripple?1:0,a.hp-hitDamage(shot,h.distance,head));
      a.flinch=1;a.alertLeft=9;if(a.stealth)alertZombie(a.stealth,player.x,player.z);
      const type=a.hp<=0?'kill':head?'head':'hit';
      if(type==='kill'||(type==='head'&&shotHit!=='kill')||(type==='hit'&&!shotHit))shotHit=type;
      fx.burst(h.point,true);
      if(a.hp<=0)registerKill(a,head);
    }
    if(surface&&struck<limit&&surface.object.userData.trafficCar){
      const car=surface.object.userData.trafficCar;
      if(street.traffic?.damage?.(car))blastAt(car.x,car.z,6.1,20,'vehicle');
      street.traffic?.activate(car,player);
    }
    if(surface&&surface.object.userData.glass){
      if(struck<limit){
        surface.object.userData.breakPane(surface.faceIndex);
        fx.burst(surface.point,false,false,true);
        sound.glass();
      }
    }else if(surface&&(!lastHit||surface.distance-lastHit.distance<5)){
      const type=surface.object.geometry.attributes.paint?.getW(surface.face.a);
      if(!lastHit)fx.burst(surface.point,false,type===3||type===7);
      const n=surface.face.normal.clone().transformDirection(surface.object.matrixWorld);
      fx.stamp(surface.point,n,!!lastHit,lastHit?1.15:.36);
    }
    if(struck){sound.smack();zombieHit=true}
  }
  if(zombieHit)hitShots++;
  if(shotHit){hit=.16;hitType=shotHit}
  if(!ammo)refill();
}
function destroyBarrel(barrel){
  if(!barrel.alive)return;
  barrel.alive=false;barrel.hp=0;barrel.mesh.visible=false;
  const at=street.hard.indexOf(barrel.mesh);
  if(at>=0)street.hard.splice(at,1);
  if(barrel.obstacle){barrel.obstacle.w=-1;barrel.obstacle.d=-1;navDirty=true}
  const origin=barrel.mesh.position.clone(),center=origin.clone().setY(.55);
  fx.blast(center);sound.boom();u.flash.value=1;
  shakeAmt=min(1,shakeAmt+.9);
  const victims=[];
  for(const a of horde){
    if(a.hp<=0)continue;
    const d=hypot(a.mesh.position.x-origin.x,a.mesh.position.z-origin.z);
    if(d>=4.6)continue;
    a.hp=max(0,a.hp-12*(1-d/5.2));a.flinch=1;
    if(a.hp<=0)victims.push(a);
  }
  for(const a of victims)registerKill(a,false);
  const pd=hypot(player.x-origin.x,player.z-origin.z);
  if(pd<3.5&&hp>0&&buildingY<1.3){
    const before=hp;hp=takeDamage(kit,hp,Math.round(22*(1-pd/4)));hpLost+=before-hp;healthRecovery.hit();fatalCause(attempt,'barrel',null,before,hp);deadTime=.3;
    sound.hurt();u.wound.value=1;shakeAmt=min(1,shakeAmt+.5);
  }
  for(const other of street.barrels)
    if(other!==barrel&&other.alive&&hypot(other.mesh.position.x-origin.x,other.mesh.position.z-origin.z)<3.4)destroyBarrel(other);
}
// Shared blast for grenades and exploding vehicles. Kills groups of infected.
function blastAt(x,z,radius=5.4,damage=18,source='grenade'){
  const center=new T.Vector3(x,.55,z);
  fx.blast(center);sound.boom();u.flash.value=1;shakeAmt=min(1,shakeAmt+.9);
  const victims=[];
  for(const a of horde){
    if(a.hp<=0)continue;
    const d=hypot(a.mesh.position.x-x,a.mesh.position.z-z);
    if(d>=radius)continue;
    a.hp=max(0,a.hp-damage*(1-d/(radius*1.35)));a.flinch=1;
    if(a.stealth)alertZombie(a.stealth,x,z);
    if(a.hp<=0)victims.push(a);
  }
  for(const a of victims)registerKill(a,false);
  const pd=hypot(player.x-x,player.z-z);
  if(pd<radius*.62&&hp>0&&buildingY<1.3){
    const before=hp;hp=takeDamage(kit,hp,Math.round(24*(1-pd/(radius*.7))));hpLost+=before-hp;healthRecovery.hit();fatalCause(attempt,source,null,before,hp);deadTime=.3;
    sound.hurt();u.wound.value=1;shakeAmt=min(1,shakeAmt+.5);
  }
  for(const other of street.barrels||[])
    if(other.alive&&hypot(other.mesh.position.x-x,other.mesh.position.z-z)<radius*.65)destroyBarrel(other);
  return {victims:victims.length};
}
// One shared distance field for every zombie. Re-bake only when an area or
// its solid geometry changes; spread large floods across multiple frames.
function ensureNavigation(){
  if(navDirty||navArea!==street){
    navigation=createNavigation(street.bounds,[...street.obstacles,...(street.navObstacles||[])],{step:.4,goalSteps:115});
    navArea=street;navDirty=false;
    for(const alarm of street.traffic?.active||[])alarm.field=null;
    for(const a of horde)if(a.navPlaced===false)a.navPlaced=null;
  }
  return navigation;
}
function navigate(now){
  ensureNavigation().update(player,now);
  const active=street.traffic?.active;
  if(active?.length){
    const budget=Math.max(1500,Math.floor(6000/active.length));
    for(const car of active)if(car.point&&car.alarmLeft>0){
      if(!car.field)car.field=navigation.forkGoal(120);
      car.field.update(car.point,now,budget);
    }
  }
  for(const a of horde){
    if(a.hp<=0||a.navPlaced!==null)continue;
    a.navPlaced=navigation.place(a.mesh.position);
  }
}
function populateWorld(dt){
  populateIndoor();
  if(!enforceOutdoorPhase()){return}
  if(storyProgress.chapter===3&&storyClock.stage==='home-night'&&hypot(player.x-HOME_DEFENCE.x,player.z-HOME_DEFENCE.z)<25)return;
  if(storyProgress.chapter===5&&storyProgress.engineStarted&&boatFinaleNear(player.x,player.z,22))return;
  const zone=zoneAt(player.x,player.z)?.id||'village',changed=encounters.enter(zone);
  if(changed)spawnWait=Math.min(spawnWait,.15);
  let alive=horde.filter(a=>a.hp>0);
  const cap=worldPopulation(zone,u.quality.value);
  const retire=a=>{if(a.storyWave==='home'&&storyProgress.chapter===3)return;a.hp=0;a.mesh.visible=a.shade.visible=false;alive=alive.filter(b=>b!==a)};
  for(const a of alive.slice()){
    const p=a.mesh.position,d=hypot(p.x-player.x,p.z-player.z);
    if(d>40||safeWorld(p.x,p.z))retire(a);
  }
  const hidden=a=>hiddenFromPlayer(a.mesh.position.x,a.mesh.position.z,player,yaw,navigation.clear);
  const distance=a=>hypot(a.mesh.position.x-player.x,a.mesh.position.z-player.z);
  const order=()=>alive.slice().sort((a,b)=>distance(b)-distance(a));
  while(alive.length>cap){const choices=order().filter(a=>a.storyWave!=='home');const actor=choices.find(hidden)||choices[0];if(!actor)break;retire(actor)}
  spawnWait-=dt;
  if(spawnWait>0||safeWorld(player.x,player.z))return;
  const available=k=>horde.some(a=>a.hp<=0&&a.kind===k);
  const required=encounters.required;
  if(required&&!available(required)){
    const prior=order().find(a=>a.kind===required&&a.spawnZone!==zone&&distance(a)>7&&hidden(a));
    if(prior)retire(prior);
    else {const nearby=alive.find(a=>a.kind===required&&a.spawnZone!==zone&&distance(a)<14&&zoneAt(a.mesh.position.x,a.mesh.position.z)?.id===zone);
      if(nearby){nearby.spawnZone=zone;encounters.spawned(required)}}
  }
  const kind=encounters.next(available);
  if(!kind){spawnWait=.5;return}
  if(alive.length>=cap){
    if(!encounters.pending)return;
    const old=order().find(a=>a.spawnZone!==zone&&distance(a)>7&&hidden(a));
    if(!old)return;
    retire(old);
  }
  const accept=(x,z)=>zoneAt(x,z)?.id===zone&&!roomAt(street.buildings,x,z,-.15),requiredEntry=zone==='town'&&encounters.pending>=4?'direct':!!encounters.pending;
  const sunset=storyClock.phase.phase==='sunset';
  const spot=sunset?shelterEntry(player,yaw,street.bounds,navigation,horde,safeWorld,street.features||[],street.treeSpots||[],Math.random,accept,requiredEntry):
    localEntry(player,yaw,street.bounds,navigation,horde,safeWorld,Math.random,accept,requiredEntry);
  if(!spot){spawnWait=.4;return}
  const actor=horde.find(a=>a.hp<=0&&a.kind===kind);
  if(actor){spawn(actor,...spot);actor.spawnZone=zone;actor.spawnOrigin=spot[2];if(!nightStealth()&&encounters.pending)actor.alertLeft=18;encounters.spawned(kind);spawnWait=encounters.pending?.55:alive.length<cap-2?(sunset?1.1:.85):(sunset?3.8:2.5)+Math.random()*3}
}
function setStoryWeapon(id,restore=false){
  equipped=id;const w=STORY_WEAPONS.find(a=>a.id===id),firearm=!!GUNS[id];
  document.body.classList.toggle('armed',!!w);document.body.classList.toggle('gun-armed',firearm);
  ctx.gunScene.visible=!!w;
  for(const g of Object.values(weapons))g.gun.visible=false;
  if(firearm){
    selectGun(id,true);
    ammo=restore&&Number.isFinite(checkpoint?.ammo)?clamp(checkpoint.ammo,0,stats.mag):w.ammo;
    reserve=restore&&Number.isFinite(checkpoint?.reserve)?clamp(checkpoint.reserve,0,144):Math.min(144,w.reserve+(reserve||0));
  }else {ammo=0;reserve=restore&&Number.isFinite(checkpoint?.reserve)?clamp(checkpoint.reserve,0,144):reserve||0}
  reload=fireDelay=0;melee.reset();swing=0;
  updateLabel('belongings',w?w.name:'BAG · PHONE');
  updateLabel('fireLabel',firearm?'FIRE':'HIT');
}
function collectWeapon(w){
  if(!w||collected.includes(w.id))return;
  collected.push(w.id);setStoryWeapon(w.id);recordGoal(attempt,w.id);
  if(storyProgress.chapter===1&&w.id==='iron-rod')chapterStart(2,'Reach home. Kuttan is with you.');
  $('reward').textContent=w.name+' FOUND';$('effect').textContent='Equipped · keep moving';notice=2.6;sound.click(1.4);
  saveStory();$('trafficLoot').hidden=true;if(!$('inventory').hidden)renderInventory();
}
function gateAttackSite(){
  if(mode!=='openworld'||storyProgress.chapter!==3)return null;
  return gateAttack(storyProgress,horde.filter(a=>a.hp>0&&a.storyWave==='home'),storyClock.tick);
}
function canSleepNow(){
  return running&&!reportOpen&&mode==='openworld'&&canSleep(storyProgress,storyClock,horde.filter(a=>a.hp>0).length);
}
function updateSleepButton(){
  const btn=$('sleepBtn');if(!btn)return;
  const ready=canSleepNow();btn.hidden=!ready;btn.disabled=!ready;
  btn.setAttribute('aria-label',ready?'Sleep until sunrise':'Sleep is not ready');
}
function sleepThroughNight(){
  if(!canSleepNow()||!storyClock.sleepToSunrise())return false;
  chapterStart(4,'Find six boat parts. Key at the panchayat; remaining parts at the boat shed.');
  syncToggles();refreshClimate(performance.now(),true);saveStory();
  $('gateAttack').hidden=true;updateSleepButton();hud();
  return true;
}
function updateGateAttack(){
  const el=$('gateAttack');if(!el)return;
  const attack=running&&!reportOpen?gateAttackSite():null;
  el.hidden=!attack;
  if(!attack)return;
  const target=attack.site.attack,dx=target.x-player.x,dz=target.z-player.z,c=Math.cos(yaw),s=Math.sin(yaw);
  const a=Math.atan2(dx*c-dz*s,-(dx*s+dz*c));
  $('gateArrow').style.transform='rotate('+a+'rad)';
  updateLabel('gateLabel',attack.site.name.toUpperCase()+' · UNDER ATTACK');
  el.dataset.site=attack.site.id;el.setAttribute('aria-label',attack.site.name+' under attack');
}
function updateWeaponGuide(){
  const w=nextWeapon(collected),el=$('weaponGuide');
  el.hidden=!weaponHints||!w;
  if(!w)return;
  const dx=w.x-player.x,dz=w.z-player.z,c=Math.cos(yaw),s=Math.sin(yaw);
  const a=Math.atan2(dx*c-dz*s,-(dx*s+dz*c));
  $('weaponDirection').style.transform='rotate('+a+'rad)';
  updateLabel('weaponDistance',w.name+' · '+formatDistance(hypot(dx,dz)));
}
function meleeHit(){
  if(buildingY>.85||terrace)return;
  const def=STORY_WEAPONS.find(w=>w.id===equipped);
  let victim=null,nearest=2.4;
  for(const a of horde){
    if(a.hp<=0)continue;
    const p=a.mesh.position,dx=p.x-player.x,dz=p.z-player.z,d=hypot(dx,dz);
    if(d<nearest&&(-dx*Math.sin(yaw)-dz*Math.cos(yaw))>d*.45&&navigation.clear(player.x,player.z,p.x,p.z)){
      victim=a;nearest=d;
    }
  }
  if(!victim)return;
  sound.smack();shakeAmt=min(1,shakeAmt+.24);kick+=.025;
  victim.hp=max(0,victim.hp-def.damage);victim.flinch=1;victim.alertLeft=9;if(victim.stealth)alertZombie(victim.stealth,player.x,player.z);hit=.2;hitType=victim.hp?'hit':'kill';hitShots++;
  fx.burst(victim.mesh.position.clone().setY(1),true);
  if(!victim.hp){spawnWait=max(spawnWait,5);ray.ray.direction.set(-Math.sin(yaw),0,-Math.cos(yaw));registerKill(victim,false)}
}
function enemyDamage(a){
  if(!running||hp<=0||deadTime||terrace||buildingY>.55||!threatAllowed(a)||safeWorld(player.x,player.z))return;
  const p=a.mesh.position;fromX=p.x;fromZ=p.z;damageTimer=1.05;
  const before=hp;hp=takeDamage(kit,hp,Math.round((a.crawl&&a.kind!=='crawler'?7:profiles[a.kind].damage)*a.bite));hpLost+=before-hp;healthRecovery.hit();
  fatalCause(attempt,'infected',a.kind,before,hp,a.crawl);deadTime=.58;
  if(a.kind==='tank'||a.kind==='boss'){
    const dx=player.x-p.x,dz=player.z-p.z,d=Math.max(.001,hypot(dx,dz));navigation.move(player,dx/d*.65,dz/d*.65);
  }
  sound.hurt();u.wound.value=1;shakeAmt=min(1,shakeAmt+.55);hud();
}
function updateAcid(dt){
  if(!outdoorThreatsAllowed()){for(const shot of acid){shot.left=0;shot.mesh.visible=false}return}
  for(const shot of acid){
    if(!shot.left)continue;
    shot.left=Math.max(0,shot.left-dt);
    const q=1-shot.left/.55;
    shot.mesh.position.set(shot.x+(shot.tx-shot.x)*q,1.35+.55*Math.sin(Math.PI*q)-q*.25,shot.z+(shot.tz-shot.z)*q);
    if(!shot.left){shot.mesh.visible=false;if(hypot(player.x-shot.tx,player.z-shot.tz)<.95&&navigation.clear(shot.x,shot.z,player.x,player.z))enemyDamage(shot.a)}
  }
}
function indoorRoamSpot(room){
  for(let k=0;k<14;k++){
    const x=room.x+(Math.random()-.5)*(room.w-1.5),z=room.z+(Math.random()-.5)*(room.d-1.5);
    if(roomContains(room,x,z,.55)&&navigation.clear(x,z))return {x,z};
  }
  return {x:room.infected.x,z:room.infected.z};
}
function stepIndoorActor(a,room,dt){
  const p=a.mesh.position,exiting=outdoorThreatsAllowed(),preX=p.x,preZ=p.z;
  let dx,dz;
  if(exiting){dx=room.entry.x-p.x;dz=room.entry.z-p.z}
  else{
    if(!a.roamX||a.roamTimer<=0){const q=indoorRoamSpot(room);a.roamX=q.x;a.roamZ=q.z;a.roamTimer=2.5+Math.random()*3.5}
    a.roamTimer-=dt;dx=a.roamX-p.x;dz=a.roamZ-p.z;
  }
  const l=hypot(dx,dz);
  if(l>.25){
    const step=Math.min(l,dt*(exiting?.9:.55));
    if(exiting){p.x+=dx/l*step;p.z+=dz/l*step}
    else{
      const nx=p.x+dx/l*step,nz=p.z+dz/l*step;
      if(roomContains(room,nx,nz,.5)&&navigation.clear(nx,nz)){p.x=nx;p.z=nz}else a.roamTimer=0;
    }
    const turn=Math.atan2(Math.sin(Math.atan2(dx,dz)-a.mesh.rotation.y),Math.cos(Math.atan2(dx,dz)-a.mesh.rotation.y));
    a.mesh.rotation.y+=turn*ease(dt,5);
  }
  if(exiting&&l<=.6){
    // Walk out of the doorway into the night street and rejoin normal AI.
    a.indoor=null;a.alertLeft=0;a.stealth=null;a.indoorRoamExit=true;
    p.x=room.entry.x;p.z=room.entry.z;a.navPlaced=navigation.place(p);
  }
  const dist=hypot(p.x-preX,p.z-preZ),sp=dt?dist/dt:0;
  p.y=0;a.phase+=dist*2*Math.PI/.61;
  a.walkBlend+=(Math.min(1,sp/.55)-a.walkBlend)*ease(dt,9);
  a.pose(time,a.walkBlend,0,0,0,{dt,speed:sp,turn:0,stride:.61});
}
function animateWalker(a,dt){
  const p=a.mesh.position;
  if(a.hp<=0){a.fall+=dt;return}
  if(a.indoor){
    const room=indoorRoom(a);
    if(room&&!(roomContains(room,player.x,player.z,.46)&&buildingY<.55)){
      stepIndoorActor(a,room,dt);return;
    }
  }
  if(running&&!outdoorThreatsAllowed()&&!indoorThreat(a)&&!missionActorAllowed(a)){
    resetAttack(a);return;
  }
  const homeSiege=running&&a.storyWave==='home'&&storyProgress.chapter===3&&a.storySite&&nightWave(storyProgress,storyClock.tick)?.ready;
  if(hypot(p.x-player.x,p.z-player.z)>40&&!homeSiege)return;
  a.down=clamp(a.down+dt*(a.crawl?3:0));
  a.route=a.indoor?'indoor':'street';
  const x=player.x-p.x,z=player.z-p.z,d=max(.001,hypot(x,z)),preX=p.x,preZ=p.z,oldYaw=a.mesh.rotation.y;
  a.cool=max(0,a.cool-dt);a.flinch=max(0,a.flinch-dt*6);a.shoved=max(0,(a.shoved||0)-dt);
  const direct=running&&navigation&&navigation.clear(p.x,p.z,player.x,player.z);
  if(running&&d<5&&!a.snarled){a.snarled=true;sound.snarl(a)}
  else if(d>8)a.snarled=false;
  const stealth=running&&nightStealth();
  const car=running&&!a.indoor&&!(d<2.0&&direct)?street.traffic?.lure(p):null;
  let confirmed=true;
  if(stealth){
    confirmed=observe(a,dt,d,direct,torchOn,player,stimulus);
    a.alertLeft=0;
    if(car&&!confirmed&&!a.lured){a.focus=car.point;a.state='suspicious';a.memory=5}
  }else if(running){
    a.lured=0;a.state='unaware';a.memory=0;a.focus=a.heard=null;
    if(missionActorAllowed(a)||detectsPlayer(climate,d,direct,hearingActivity))a.alertLeft=Math.max(a.alertLeft||0,9);
    else a.alertLeft=Math.max(0,(a.alertLeft||0)-dt);
  }
  // Mission infected head to a gate unless a nearby, detectable player
  // engages them outside the compound. All ordinary stealth remains intact.
  const siege=!!(homeSiege&&!(confirmed&&direct&&d<4.5&&!safeWorld(player.x,player.z)&&buildingY<.55&&!terrace));
  if(a.siegeMode!==siege){resetAttack(a);a.siegeMode=siege}
  const investigate=!siege&&stealth&&!confirmed;
  const lure=siege||stealth&&(confirmed||a.lured)?null:car;
  const goal=siege?a.storySite.attack:lure?.point||(investigate?a.focus:player);
  const alerted=siege||(stealth?!!goal:mode!=='openworld'||a.alertLeft>0||!!lure);
  const goalDirect=goal&&navigation.clear(p.x,p.z,goal.x,goal.z);
  const goalDistance=goal?hypot(goal.x-p.x,goal.z-p.z):Infinity;
  const stop=(siege||lure||investigate) ? .7 : standOff(a)??(a.attackSlot?stopRadius(a):WAIT_RADIUS);
  let stealthPace=1;
  if(stealth&&!siege){
    const state=a.stealth?.state;
    if(state==='alert')stealthPace=a.kind==='runner'?1.15:1;
    else if(state==='suspicious')stealthPace=a.kind==='runner'?1.2:1;
    else stealthPace=.42;
  }
  let heading=!goal?oldYaw:Math.atan2(goal.x-p.x,goal.z-p.z);
  if(a.wind&&a.attackTarget)heading=Math.atan2(a.attackTarget.x-p.x,a.attackTarget.z-p.z);
  else if(running&&alerted&&a.navPlaced&&(siege||buildingY<.55&&!terrace&&!safeWorld(player.x,player.z))&&!a.shoved&&(goalDistance>stop||(!goalDirect&&goalDistance>1.05))){
    const target=siege?(goalDirect?goal:navigation.waypoint(a,p,goal,time)):lure?(goalDirect?goal:lure.field?.target(p,goal,false)):investigate?(goalDirect?goal:navigation.waypoint(a,p,goal,time)):navigation.target(p,player,direct);
    if(target){
      const dx=target.x-p.x,dz=target.z-p.z,l=hypot(dx,dz);
      if(l>.001){
        const pace=min(l,goalDirect?max(0,goalDistance-stop):l,(a.crawl&&a.kind!=='crawler'?.45:a.speed*(a.kind==='runner'&&noise>0?1.3:1))*stealthPace*dt*(1-a.flinch));
        heading=Math.atan2(dx,dz);navigation.move(p,dx/l*pace,dz/l*pace);
        if(safeWorld(p.x,p.z)||(a.indoor&&!roomContains(indoorRoom(a),p.x,p.z,.46))){p.x=preX;p.z=preZ}
      }
    }
  }
  const turn=Math.atan2(Math.sin(heading-oldYaw),Math.cos(heading-oldYaw));
  a.mesh.rotation.y+=turn*ease(dt,9);
  const def=attackFor(a);
  const allowed=confirmed&&running&&hp>0&&buildingY<.55&&!terrace&&threatAllowed(a)&&!safeWorld(player.x,player.z)&&!!(a.attackSlot||def.ranged);
  if(siege){
    advanceEnemyAttack(a,dt,goal,true,navigation.clear,()=>sound.snarl(a),(spec,target)=>{
      const before=storyProgress.barricades[a.storySite.id].health;
      if(!canLand(a,goal,spec,target,navigation.clear)||!siegeHit(storyProgress,a.storySite.id,a.kind))return;
      sound.gateAttack(a.storySite.id);
      homeBarricades.update(storyProgress,true);
      if(storyProgress.familyHP<=0){attempt.cause='Family overrun';hp=0;return}
      if(storyProgress.barricades[a.storySite.id].health===0){if(before>0||checkpointAge>=2)saveStory();updateLabel('reward','FAMILY IN DANGER');updateLabel('effect',a.storySite.name+' breached · stop the infected');notice=2}
    });
  }else advanceEnemyAttack(a,dt,player,allowed,navigation.clear,
    spec=>{sound.snarl(a);if(d<10){updateLabel('attackWarn',spec.label+' · DODGE');enemyWarning=spec.wind+.25}},
    (spec,target)=>{
      if(a.kind==='spitter'){
        if(!navigation.clear(p.x,p.z,target.x,target.z))return;
        const shot=acid.find(s=>!s.left);if(shot){Object.assign(shot,{a,x:p.x,z:p.z,tx:target.x,tz:target.z,left:.55});shot.mesh.visible=true;shot.mesh.position.set(p.x,1.35,p.z)}
        return;
      }
      if(a.kind==='screamer'&&stealth)emitNoise(p,18,false,'scream');
      else if(a.kind==='screamer')for(const other of horde)if(other.hp>0&&hypot(other.mesh.position.x-p.x,other.mesh.position.z-p.z)<18)other.alertLeft=9;
      if(spec.lunge&&navigation.clear(p.x,p.z,target.x,target.z)){
        const dx=target.x-p.x,dz=target.z-p.z,l=hypot(dx,dz),n=Math.min(spec.lunge,Math.max(0,l-1.15));
        if(l>.01)navigation.move(p,dx/l*n,dz/l*n);
        if(safeWorld(p.x,p.z)||(a.indoor&&!roomContains(indoorRoom(a),p.x,p.z,.46))){p.x=preX;p.z=preZ}
      }
      if(canLand(a,player,spec,target,navigation.clear))enemyDamage(a);
    });
  const distance=hypot(p.x-preX,p.z-preZ),speed=dt?distance/dt:0;
  const stride=a.crawl?.63:a.kind==='runner'?1.18:a.kind==='tank'||a.kind==='boss'?.73:.61;
  a.phase+=distance*2*Math.PI/stride;
  a.walkBlend+=(Math.min(1,speed/(a.kind==='runner'?1.8:.55))-a.walkBlend)*ease(dt,9);
  a.pose(time,a.walkBlend,a.attackPose,a.flinch,0,{dt,speed,turn,stride});
}
// Two shared, depth-tested symbols. Never reveal enemies through walls.
const awarenessMaterials={};
function showAwareness(){
  const night=running&&nightStealth();
  let level=0;
  for(const a of horde){
    const p=a.mesh.position;
    if(a.sign)a.sign.visible=false;
    if(!night||a.hp<=0||!a.mesh.visible||!a.state||a.state==='unaware')continue;
    const alert=a.state==='alert',d=hypot(player.x-p.x,player.z-p.z);
    level=Math.max(level,alert?2:1);
    if(d>22||!navigation.clear(player.x,player.z,p.x,p.z))continue;
    if(!awarenessMaterials[a.state]){
      const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
      const g=canvas.getContext('2d');
      g.fillStyle='#091310cc';g.beginPath();g.arc(32,32,29,0,Math.PI*2);g.fill();
      g.fillStyle=alert?'#ff6e52':'#ffd283';g.font='bold 50px Arial';g.textAlign='center';g.fillText(alert?'!':'?',32,49);
      awarenessMaterials[a.state]=new T.SpriteMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false});
    }
    const mat=awarenessMaterials[a.state];
    if(!a.sign){a.sign=new T.Sprite(mat);ctx.scene.add(a.sign)}
    a.sign.material=mat;a.sign.visible=true;
    a.sign.position.set(p.x,(a.crawl?.95:1.94)*a.scale+.26,p.z);
    const size=clamp(d*.065,.21,.8);a.sign.scale.set(size,size,1);
  }
  const badge=$('awareness');
  badge.toggleAttribute('hidden',!night);
  const status=level===2?'alert':level===1?'suspicious':'quiet';
  if(badge.dataset.state!==status){badge.dataset.state=status;badge.setAttribute('aria-label',status)}
  const ear=$('ear');if(ear)ear.style.opacity=stimulus||level?'1':'.42';
}
function updateLabel(id,value){
  const label=$(id),text=String(value);
  if(label.textContent!==text)label.textContent=text;
}
// Three.js looks along -Z at yaw zero. Rotate world deltas into camera space;
// canvas Y increases downwards, so forward enemies must have a negative Y.
function radarOffset(dx,dz,c,s){
  return [dx*c-dz*s,dx*s+dz*c];
}
function drawRadar(now,pulse=null){
  if(!radarEnabled||!radarCtx||now<radarNext)return;
  radarNext=now+100; // 10 Hz, no WebGL pass or per-enemy DOM elements.
  const g=radarCtx,C=96,R=86,range=30;
  g.clearRect(0,0,192,192);
  g.beginPath();g.arc(C,C,94,0,Math.PI*2);
  g.fillStyle='rgba(6,19,17,.84)';g.fill();
  g.lineWidth=2;g.strokeStyle='#8ee0c6';g.stroke();
  g.beginPath();g.arc(C,C,R,0,Math.PI*2);
  g.moveTo(C+R/2,C);g.arc(C,C,R/2,0,Math.PI*2);
  g.moveTo(C-R,C);g.lineTo(C+R,C);
  g.moveTo(C,C-R);g.lineTo(C,C+R);
  g.lineWidth=1;g.strokeStyle='rgba(142,224,198,.3)';g.stroke();
  const c=Math.cos(camera.rotation.y),s=Math.sin(camera.rotation.y);
  if(pulse){
    const [dx,dz]=radarOffset(pulse.x-player.x,pulse.z-player.z,c,s);
    g.beginPath();g.arc(C+dx*R/range,C+dz*R/range,5+pulse.age*14,0,Math.PI*2);
    g.lineWidth=2;g.strokeStyle='#ffc066';g.stroke();
  }
  for(const a of horde){
    if(a.hp<=0||!a.mesh.visible)continue;
    const dx=a.mesh.position.x-player.x,dz=a.mesh.position.z-player.z;
    if(dx*dx+dz*dz>range*range)continue;
    const [x,y]=radarOffset(dx,dz,c,s);
    g.beginPath();g.arc(C+x*R/range,C+y*R/range,a.kind==='boss'||a.kind==='tank'?7:5,0,Math.PI*2);
    g.fillStyle=a.kind==='boss'||a.kind==='tank'?'#ffb45d':a.kind==='runner'?'#ffdf7e':a.kind==='spitter'?'#a7ef70':a.kind==='screamer'?'#e6a3ff':a.kind==='crawler'?'#ffae82':'#ff725e';g.fill();
  }
  g.beginPath();g.moveTo(C,C-10);g.lineTo(C+7,C+7);g.lineTo(C,C+4);g.lineTo(C-7,C+7);g.closePath();
  g.fillStyle='#f5fffa';g.fill();
}
function hud(){
  if($('rankLine'))updateLabel('rankLine',rankFor(profile.xp).name.toUpperCase()+' · '+profile.xp+' XP');
  const arrow=$('damage');
  arrow.hidden=damageTimer<=0;
  if(damageTimer>0){
    const angle=Math.atan2(fromX-player.x,player.z-fromZ)+yaw;
    arrow.style.transform='translate(-50%,-50%) rotate('+angle+'rad)';
    arrow.style.opacity=min(1,damageTimer*3);
  }
  const reticle=$('reticle');
  const marker=hit?hitType:'';
  if(reticle.dataset.hit!==marker)reticle.dataset.hit=marker;
  reticle.classList.toggle('zoom',aim>.85);
  const scopeEl=$('scope'),scoped=running&&!!GUNS[equipped]&&aim>.8;
  const vision=scoped&&scopeMode!=='normal';
  document.body.classList.toggle('scope-night',vision&&scopeMode==='night');
  document.body.classList.toggle('scope-thermal',vision&&scopeMode==='thermal');
  if(scopeEl){
    scopeEl.hidden=!scoped;
    const s=scopeFor(GUNS[equipped]?equipped:gunId);
    scopeEl.className=(scopeMode==='night'?'night':scopeMode==='thermal'?'thermal':'')+' '+(s.overlay||'');
    scopeEl.dataset.scope=s.overlay||'sights';
    updateLabel('scopeLabel',s.name.toUpperCase()+' · '+scopeMode.toUpperCase());
  }
  const scopeBtn=$('scopeBtn');
  if(scopeBtn){scopeBtn.hidden=!(running&&!!GUNS[equipped]);updateLabel('scopeBtn','SCOPE · '+scopeMode.toUpperCase())}
  const beaconBtn=$('beacon');
  if(beaconBtn){const showBeacon=running&&mode==='openworld';beaconBtn.hidden=!showBeacon;if(showBeacon)updateLabel('beacon',beaconCool>0?'SIGNAL '+Math.ceil(beaconCool):'BEACON')}
  updateSleepButton();
  $('notice').hidden=notice<=0;
  $('headshot').hidden=headshotPop<=0;
  const waveEl=$('wave'),waveVisible=waveBanner>0;
  waveEl.hidden=!waveVisible;
  if(waveVisible)updateLabel('wave','WAVE '+wave);
  if(mode==='level'&&chosen)updateLabel('objective','L'+chosen.id+' · WAVE '+min(wave,chosen.waves)+'/'+chosen.waves+' · ★ '+goalText(chosen.two));
  else if(mode==='daily')updateLabel('objective','DAILY · TARGET '+daily.target+' · '+score+'/'+daily.target);
  else if(mode==='openworld'){updateLabel('next',clockText()+' · '+clockLabel(storyClock.phase.hour));updateLabel('objective',storyObjective())}
  else updateLabel('objective','ENDLESS · BEST WAVE '+(best.wave||'—'));
  if(hintCard&&!$('hintCard').hidden)updateLabel('hintDist',formatDistance(hintDistance(player,hintCard)));
  updateLabel('hp',displayHealth(hp));
  $('health').style.transform='scaleX('+hp/100+')';
  $('vitals').classList.toggle('critical',hp<=30);
  updateLabel('armor',(kit.armor?'+'+kit.armor+' ARMOR · ':'')+'LIGHT '+Math.ceil(battery)+'% '+(battery<=20?'LOW':torchOn?'ON':'OFF'));
  $('armor').classList.toggle('low-battery',battery<=20);
  updateLabel('ammo',ammo);updateLabel('capacity',reserve);
  $('reload').classList.toggle('empty',ammo<=5&&!reload);
  updateLabel('load',reload?'Reloading':!ammo?'Find ammo':!reserve?'Last mag':stats.short);
  $('rounds').style.transform='scaleX('+(reload?1-reload/stats.reloadTime:ammo/stats.mag)+')';
  const stealthEl=$('stealthHud');
  if(stealthEl){
    stealthEl.hidden=!(mode==='openworld');
    stealthEl.classList.toggle('noisy',stealthNoise>.22);
    stealthEl.classList.toggle('stealth-on',stealthNight());
    $('stealthNoiseBar').style.transform='scaleX('+clamp(stealthNoise,0,1)+')';
  }
}
function updateWorldZone(real){
  const popup=$('zonePopup');
  if(area!=='openworld'||!running){popup.hidden=true;return}
  const zone=zoneAt(player.x,player.z);
  if(zone&&zone!==worldZone){
    recordVisit(attempt,zone.id);
    if(worldZone)saveStory();
    worldZone=zone;zoneTimer=2.8;
    popup.textContent=zone.name.toUpperCase();
  }
  popup.hidden=zoneTimer<=0;
  if(zoneTimer>0){
    popup.style.opacity=String(min(1,zoneTimer/.55,(2.8-zoneTimer+.05)/.25));
    zoneTimer=max(0,zoneTimer-real);
  }
}
let fpsCount=0,fpsTime=0;
// Real foreground play time: independent of animation slow-mo or frame cap.
function stepPlayerRecovery(seconds){
  if(running&&!reportOpen&&!levelDone&&!film&&!document.hidden)hp=healthRecovery.step(hp,seconds);
}
function frame(now){
  // Keep the last frame as the report backdrop; no sim, GPU work or clock ticks.
  if(reportOpen){last=now;requestAnimationFrame(frame);return}
  const elapsed=(now-last)/1000,raw=clamp(elapsed,0,.083);
  let slow=false;
  if(running&&slowTimer>0){slowTimer=max(0,slowTimer-raw);slow=slowTimer>0}
  const dt=started&&!running?0:raw*(running&&slow?SLOW_SCALE:1);
  const real=running?raw:0;
  last=now;time+=dt;
  if(film){
    if(!document.hidden)filmTime+=Math.max(0,elapsed);
    refreshClimate(now,false,true);weather(raw,camera.position);film.draw(filmTime);
    sound.update(raw,0,100,false);
    window.__dzStats=()=>{const stats=countScene(ctx.scene,street,horde);return {...stats,ok:entityHealth(stats)}};
    renderFrame(time,elapsed);requestAnimationFrame(frame);return;
  }
  if(running&&!levelDone){
    runTime+=real;
    if(mode==='openworld'&&!document.hidden)attempt.seconds+=Math.max(0,elapsed);
    if(!document.hidden){
      const seconds=clamp(elapsed,0,.5);
      storySeconds=cleanStorySeconds(storySeconds+seconds);
      if(storyProgress.chapter===3)storyProgress.waveRest=Math.max(0,storyProgress.waveRest-seconds);
      const transition=storyClock.advance(seconds,storyProgress.chapter!==3||nightComplete(storyProgress));
      checkpointAge+=seconds;
      if(transition==='sunrise'){if(storyProgress.chapter===3)chapterStart(4,'Find six boat parts. Key at the panchayat; remaining parts at the boat shed.');syncToggles();refreshClimate(now,true)}
      else if(transition==='hold'){saveStory();refreshClimate(now,true)}
    }
  }
  refreshClimate(now);
  if(started&&mode==='openworld')enforceOutdoorPhase();
  if(!running&&started&&hp<=0&&retryLock>0){
    retryLock=max(0,retryLock-raw);
    if(retryLock<=0)$('retry').disabled=false;
  }
  const active=running?dt:0;
  const {dx,dy,x,z,sprint,crouch,fire:held,aim:aimHeld}=input.sample(active,true);
  const fire=running&&!!equipped&&held,zoom=running&&!!GUNS[equipped]&&aimHeld;
  // Resolve the current look direction before raycasting even during a burst.
  aim+=((zoom?1:0)-aim)*(1-Math.exp(-dt*16));
  const sens=1-.5*aim;
  yaw-=dx*sens;pitch=clamp(pitch-dy*sens,-1.47,1.16);
  const blur=sens*(fire ? .115 : .39);
  u.turn.value.set(-dx*blur,dy*blur);
  camera.zoom=1+aim*(scopeFor(GUNS[equipped]?equipped:gunId).zoom-1);camera.updateProjectionMatrix();
  const grip=street.surfaceGrip?street.surfaceGrip(player.x,player.z):street.mods?.move??1;
  let {stamina,tired}=gait.step(active*grip,x,z,yaw,sprint,crouch,zoom);
  stance+=((crouch?1:0)-stance)*(1-Math.exp(-active*11));
  const prevX=player.x,prevZ=player.z;
  if(area==='openworld'){
    if(terrace){
      const dx=velocity.x*active*grip,dz=velocity.z*active*grip;
      player.x=clamp(player.x+dx,terrace.x-terrace.halfW,terrace.x+terrace.halfW);
      player.z=clamp(player.z+dz,terrace.z-terrace.halfD,terrace.z+terrace.halfD);
    }else if(running){
      const dx=velocity.x*active*grip,dz=velocity.z*active*grip;
      moveBuildingPlayer(dx,dz,active);
      if(street.traffic&&(Math.abs(player.x-prevX-dx)+Math.abs(player.z-prevZ-dz)>.015))
        street.traffic.bump(prevX,prevZ,prevX+dx,prevZ+dz,player);
    }
  }else{
    player.addScaledVector(velocity,active);collide(player);
  }
  if(running&&!terrace&&!buildingFloor&&!(buildingRoom?.levels>1)&&ensureNavigation&&!ensureNavigation().clear(player.x,player.z))ensureNavigation().place(player);
  const bounds=street.bounds||{xMin:-4.95,xMax:4.95,zMin:-18,zMax:12};
  player.x=clamp(player.x,bounds.xMin,bounds.xMax);player.z=clamp(player.z,bounds.zMin,bounds.zMax);
  if(running&&mode==='openworld')attempt.distance+=hypot(player.x-prevX,player.z-prevZ);
  const speed=active?min(6,hypot(player.x-prevX,player.z-prevZ)/active):0;
  const stride=min(1,speed/3.55);
  const strideLength=.96+speed*.095,landing=jump.step(active,jumpQueued,running&&!crouch);jumpQueued=false;
  step+=active*speed*2*Math.PI/strideLength;
  player.y=1.53-.51*stance+landing.height-landing.compression+(reduceMotion?0:.024*stride*sin(step))+terraceY+buildingY;
  updateInteriorLight();
  lean+=(clamp(-dx*2,-.065,.065)*stride-lean)*ease(active,8);
  damageTimer=max(0,damageTimer-active);
  stepPlayerRecovery(elapsed);
  lowerBody(player,yaw,pitch,step,stride,stance,{dt:active,speed,strideLength,...landing});
  u.wound.value=max(0,u.wound.value-dt*2.5);
  u.flash.value=max(0,u.flash.value-dt*18);
  heat=max(0,heat-active*.92);
  kick*=Math.exp(-active*4.6);drift*=Math.exp(-active*5);
  shakeAmt*=Math.exp(-active*9);
  const tremble=shakeOn&&!reduceMotion?shakeAmt:0;
  camera.rotation.set(pitch+kick+.039*u.wound.value+sin(time*67)*.014*tremble,
    yaw+drift+sin(time*83+1.7)*.011*tremble,
    .033*u.wound.value+sin(time*71+3.1)*.008*tremble+(reduceMotion?0:lean));
  if(!started){
    const t=time*.32;
    player.set(sin(t*.33)*1.35,1.72+.08*sin(t*.57),-153+sin(t*.18)*2.2);
    camera.rotation.set(-.07+sin(t*.24)*.025,Math.PI+.16+sin(t*.19)*.24,0);
  }
  deadTime=max(0,deadTime-active);hit=max(0,hit-active);notice=max(0,notice-active);headshotPop=max(0,headshotPop-active);waveBanner=max(0,waveBanner-real);beaconCool=max(0,beaconCool-active);
  $('wave').style.opacity=max(0,min(1,(2.8-waveBanner)/.7,waveBanner/.7));
  if(!waveBanner)$('wave').hidden=true;
  updateFloats(active);
  // Carry fractional cooldown across frames for a steady fire rate at low FPS.
  fireDelay=fire&&fireDelay>0?fireDelay-active:max(0,fireDelay-active);
  if(reload){
    reload=max(0,reload-active);
    if(reload<stats.reloadTime*.34&&reload+active>=stats.reloadTime*.34)sound.click(1.12);
    if(!reload){[ammo,reserve]=refillMagazine(ammo,reserve,stats.mag);sound.click(.92)}
  }
  if(running){
    if(!document.hidden)battery=stepBattery(battery,torchOn,clamp(elapsed,0,.5));
    if(torchOn&&!battery)light(false);
    // Torch flickers and dims when an infected is very close.
    torchGrace=max(0,torchGrace-active);
    let torchVisible=torchOn,close=99;
    if(torchOn){
      for(const a of horde)if(a.hp>0){const d=hypot(a.mesh.position.x-player.x,a.mesh.position.z-player.z);if(d<close)close=d}
      if(close<3.2&&!torchGrace)torchVisible=Math.sin(time*47+Math.sin(time*19)*3.1)>.12;
    }
    u.torch.value=torchVisible;
    if(mode!=='openworld'&&breakTimer>=0){
      if(!shopOpen)breakTimer-=real;
      if(breakTimer<=0)beginWave(wave+1);
    }else if(mode!=='openworld'&&!levelDone){
      let alive=0;
      for(let i=0;i<waveEnemies(wave);i++)if(horde[i].hp>0)alive++;
      if(!alive){
        if(mode==='level'&&chosen&&wave>=chosen.waves)finishLevel();
        else{breakTimer=3;waveBanner=0;renderShop();$('shopBtn').hidden=false}
      }
    }
    navigate(now);
    if(mode==='openworld'){
      noise=Math.max(0,noise-active);
      if(sprint&&speed>1.5)noise=2;
      const daytime=['sunrise','day'].includes(storyClock.phase.phase);
      if(storyProgress.chapter===5&&!storyProgress.completed&&boatPartsReady(bag)&&daytime&&boatFinaleNear(player.x,player.z)&&buildingY<.55&&!terrace){
        noise=Math.max(noise,BOAT_FINALE.noise);
        if(!storyProgress.engineStarted){
          storyProgress.engineStarted=true;storySpawnWait=0;
          updateLabel('reward','BOAT ENGINE STARTING');updateLabel('effect','Defend the jetty until the engine is ready.');notice=3;saveStory();
        }
        boatEngineOn=true;
        storyProgress.engineSeconds=Math.min(ENGINE_SECONDS,storyProgress.engineSeconds+active);
      }else boatEngineOn=false;
      sound.setEngine(boatEngineOn);
      noiseProps.update(active,player,buildingY<.55&&!terrace&&!landing.height,street.traffic?.active?.at(-1));
      updateHearing(active,now,speed,crouch,hypot(x,z),sprint);
      hearingActivity.noise=noise;hearingActivity.speed=speed;hearingActivity.crouching=stance>.5;
      populateWorld(active);stepStoryWave(active);
      const next=nextWeapon(collected);
      updateCompanion(active,speed);
      if(buildingY<.55&&pickupInReach(player,next,navigation.clear,.95))collectWeapon(next);
    }
    if(buildingY<.55&&!terrace)for(const crate of street.supplies){
      if(!crate.visible){crate.userData.wait-=active;crate.visible=crate.userData.wait<=0;continue}
      if((reserve>=144&&battery>70&&hp>85)||Math.hypot(player.x-crate.position.x,player.z-crate.position.z)>1.28)continue;
      const gained=max(0,min(36,144-reserve));
      battery=100;hp=min(100,hp+15);
      reserve+=gained;crate.visible=false;crate.userData.wait=24;
      $('reward').textContent='Supplies: ammo, battery, +15 HP';$('effect').textContent='+'+gained+' reserve rounds';notice=1.6;
      sound.click(1.4);if(!ammo)refill();
    }
  }
  if(running){
    shoveTime=max(0,shoveTime-active);
    if(buildingY<.55&&sprint&&!crouch&&!zoom&&!tired&&hypot(x,z)>.25&&!shoveTime){
      const nearby=horde.filter(a=>a.hp>0&&hypot(a.mesh.position.x-player.x,a.mesh.position.z-player.z)<1.85);
      if(nearby.length&&gait.spend(.22)){
        stamina=max(0,stamina-.22);shoveTime=1.15;noise=max(noise,2);shakeAmt=min(1,shakeAmt+.18);sound.smack();emitStealthNoise('shove',player.x,player.z);
        for(const a of nearby){
          const p=a.mesh.position,dx=p.x-player.x,dz=p.z-player.z,d=max(.001,hypot(dx,dz)),px=p.x,pz=p.z;
          navigation.move(p,dx/d*1.15,dz/d*1.15);if(safeWorld(p.x,p.z)||(a.indoor&&!roomContains(indoorRoom(a),p.x,p.z,.46))){p.x=px;p.z=pz}
          a.shoved=.7;a.flinch=1;a.alertLeft=9;if(a.stealth)alertZombie(a.stealth,player.x,player.z);
        }
        $('reward').textContent='SHOVE · ESCAPE';$('effect').textContent='Stamina used';notice=1.15;
      }
    }
    if(stealthNight())for(const a of horde)if(a.stealth&&a.stealth.state!=='alert')a.attackSlot=false;
    assignAttackers(stealthNight()?horde.filter(a=>!a.stealth||a.stealth.state==='alert'||a.indoor):horde,player,velocity.x,velocity.z,navigation.clear);
    // Daylight indoor actors cannot be pushed outside by crowd separation.
    if(buildingY<.55&&!terrace){
      if(outdoorThreatsAllowed())separateCrowd(horde,player,navigation,active,safeWorld,nightStealth());
      else if(horde.some(a=>a.hp>0&&missionActorAllowed(a)))separateCrowd(horde.filter(a=>a.hp>0&&missionActorAllowed(a)),player,navigation,active,safeWorld);
      else for(const a of horde)if(indoorThreat(a)){
        const p=a.mesh.position,before={x:p.x,z:p.z};
        separateCrowd([a],player,navigation,active,safeWorld);
        if(!roomContains(indoorRoom(a),p.x,p.z,.46))Object.assign(p,before);
      }
    }
  }
  for(const a of horde)animateWalker(a,running?dt:dt*.36);
  updateStealthMarks();
  if(running)updateAcid(active);enemyWarning=max(0,enemyWarning-active);$('attackWarn').hidden=!running||enemyWarning<=0;
  if(!hp&&running)play(false);
  const radius=spread(aim,speed,stance,heat);
  if(running&&fire&&GUNS[equipped]&&ammo>0&&!reload&&fireDelay<=0){
    noise=5;emitNoise(player,32,true,'shot');
    for(const a of horde)a.mesh.updateMatrixWorld();
    shoot(radius);
  }
  if(running&&equipped&&!GUNS[equipped]){
    swing=melee.step(active,fire,equipped,()=>{noise=1.4;emitNoise(player,8,true,'swing');shots++;sound.swing()},meleeHit);
  }
  ctx.gunScene.visible=started&&!!equipped;
  equipment.update(player,collected,equipped,time,swing,weaponHints,{dt:active,stride:reduceMotion?0:stride,step,lean,progress:melee.progress,active:melee.active});
  if(running)updateWeaponGuide();
  let guideNext=null;
  const target=storyTarget(),guideVisible=hologramGuide&&running&&mode==='openworld'&&!!target;
  if(guideVisible){
    if(!guideField||guideNav!==navigation){guideField=navigation.forkGoal(120);guideNav=navigation}
    guideField.update(target,now,2500);
    if(!guideField.building)guideNext=guideField.target(player,target);
  }
  guide.update(player,target,guideNext,guideVisible,time,running&&mode==='openworld');
  bodies.update(active);
  for(const w of Object.values(weapons))w.physics(active,sound);
  gun.move(time,step,reduceMotion?0:stride,clamp(fireDelay/stats.interval),reload/stats.reloadTime,aim,
    clamp(dx*.056*(reduceMotion?.35:1),-.02,.02),clamp(dy*.056*(reduceMotion?.35:1),-.02,.02));
  sound.update(active,speed,hp,stance>.5);
  const duskClock=storyClock.phase;
  const realtime=lightingMode()==='realtime',evening=realtime&&climate.hour>=18&&climate.hour<19.5;
  const phase=evening?'sunset':lightingMode()==='story'?duskClock.phase:null;
  fx.dusk(active,time,running&&mode==='openworld'?phase:null,evening?(19.5-climate.hour)*72000:duskClock.remaining,player,sound);
  fx.update(dt,time);weather(dt,area==='openworld'?player:null);
  street.updateVisibility?.(player,u.quality.value);
  lootMarkers?.update(player,lootState,time,area==='openworld'&&started);
  if(running&&area==='openworld'){
    // Fog of war clears around the player as they explore, saved in short bursts.
    fogTimer+=real;fogSaved+=real;
    if(fogTimer>=.5){fogTimer=0;if(markVisited(fog,player.x,player.z,12)&&fogSaved>=3){fogSaved=0;saveFog(localStorage,fog)}}
    if(fogSaved>=6){fogSaved=0;saveFog(localStorage,fog)}
  }
  updateWorldZone(real);
  updateTerracePrompt();
  updateTraffic(real);showAwareness();updateGateAttack();
  stepGrenades(real);
  if(running&&!hp)play(false);
  if(running&&mode==='openworld'&&hp>0){
    if(storyProgress.chapter===1&&zoneAt(player.x,player.z)?.id!=='busstand')chapterStart(2,'Reach home.');
    if(!homeCompleted&&reachedHome(player,OBJECTIVE)){
      // A player may go straight home instead of taking the rod.
      if(storyProgress.chapter===1)chapterStart(2);
      recordGoal(attempt,'home');homeCompleted=true;storyClock.arriveHome();
      chapterStart(3);refreshClimate(now,true);play(false);showSurvivalReport('home');
    }else if(storyProgress.chapter===4&&boatPartsReady(bag)){
      recordGoal(attempt,'boat-parts');chapterStart(5,'Reach the jetty by daylight. Bring the boat parts.');
    }else if(boatEngineOn&&escapeReady(storyProgress,bag)){
      recordGoal(attempt,'engine-defence');recordGoal(attempt,'escape');storyProgress.completed=true;
      saveStory();play(false);showSurvivalReport('victory','escaped');
    }
  }
  if(running){
    if(!document.hidden&&checkpointAge>=15&&hp>0)saveStory();
    if(elapsed>0&&elapsed<1){
      fpsTime+=elapsed;fpsCount++;
      if(fpsTime>=1){
        const fps=Math.round(fpsCount/fpsTime);
        fpsCount=fpsTime=0;
        // Adaptive quality: step one effect level down if FPS stays low.
        lowFpsStreak=isLowFps(fps)?lowFpsStreak+1:0;
        const next=nextAdaptiveLevel(u.quality.value,fps,lowFpsStreak);
        if(next!==u.quality.value){lowFpsStreak=0;preset(next)}
      }
    }
    $('stamina').style.transform='scaleX('+stamina+')';
    $('stamina').classList.toggle('tired',tired);
    $('reticle').style.setProperty('--bloom',String(1+min(1.2,radius*13)));
    hud();drawRadar(now,noiseProps.pulse);
  }
  window.__dzStats=()=>{const stats=countScene(ctx.scene,street,horde);return {...stats,ok:entityHealth(stats)}};
  renderFrame(time,elapsed);
  requestAnimationFrame(frame);
}
await loading(94);
frame(last);
await loading(100);
updateMenu();updateAccountUI();
if(cloudConfigured())watchAuth(user=>{if(user)applyCloudSave(user);else{cloudUser=null;updateAccountUI();if(!$('boards').hidden)refreshBoard()}}).catch(error=>console.warn('Cloud auth',error?.message||error));
$('start').disabled=false;
document.body.classList.add('ready');
