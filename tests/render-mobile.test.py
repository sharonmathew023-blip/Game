"""Render actual scene objects, not just scene-graph counts.

Chromium/ANGLE exercises WebGL 2 and forced WebGL 1. A reported 16-unit cap
and active-uniform inspection check the minimum WebGL 2 fragment budget.
"""
import functools
import http.server
import json
import os
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOOK = r"""({legacy,fail})=>{
  window.gpuAudit={programs:[],contexts:[]};
  const original=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args){
    if(legacy&&type==='webgl2')return null;
    const gl=original.call(this,type,...args);
    if(!gl||!['webgl2','webgl','experimental-webgl'].includes(type)||gl.__checked)return gl;
    gl.__checked=true;
    const get=gl.getParameter.bind(gl);
    window.gpuAudit.contexts.push({type,fragment:get(gl.MAX_TEXTURE_IMAGE_UNITS),vertex:get(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)});
    if(!legacy)gl.getParameter=n=>n===gl.MAX_TEXTURE_IMAGE_UNITS?16:get(n);
    const source=gl.shaderSource.bind(gl);
    gl.shaderSource=(shader,text)=>source(shader,fail&&text.includes('uniform highp sampler2DArray procSurface')?text+'\n intentional_compile_error':text);
    const link=gl.linkProgram.bind(gl);
    gl.linkProgram=program=>{
      link(program);
      const ok=gl.getProgramParameter(program,gl.LINK_STATUS);
      const ss=gl.getAttachedShaders(program);
      const frag=ss.find(s=>gl.getShaderParameter(s,gl.SHADER_TYPE)===gl.FRAGMENT_SHADER);
      const text=gl.getShaderSource(frag);
      let fragmentSamplers=0;
      if(ok)for(let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++){
        const u=gl.getActiveUniform(program,i);
        if([gl.SAMPLER_2D,gl.SAMPLER_CUBE,gl.SAMPLER_2D_ARRAY,gl.SAMPLER_2D_SHADOW].includes(u.type)&&
           new RegExp('\\b'+u.name.replace(/\[0\]$/,'')+'\\b').test(text))fragmentSamplers+=u.size;
      }
      window.gpuAudit.programs.push({ok,fragmentSamplers,surface:text.includes('varying vec3 wp,wn,local'),
        full:text.includes('sampler2DArray procSurface'),logs:ss.map(s=>gl.getShaderInfoLog(s))});
    };
    return gl;
  };
}"""
# Instrument the local test copy only. Read actual framebuffer pixels immediately
# after drawing, while the default drawing buffer is still valid.
PROBE = r"""
import {lightAt,WEATHER} from './climate.js?v=dz68';
window.__weatherFrame=(hour,id,on=true,level=0)=>{
  // Fixed player viewpoint on the paddy road for repeatable weather comparisons.
  // This hook exists only in the intercepted test module, never in production.
  climateNext=performance.now()+120000;
  climate=lightAt(hour,{...WEATHER[id],id});weatherEffects=on;
  preset(level);
  player.set(0,1.53,-30);yaw=Math.PI;pitch=.20;
  camera.rotation.set(pitch,yaw,0);
  street.updateVisibility(player,u.quality.value,true);
  ctx.setClimate(climate,on,street.mods?.fog??1,street.mods?.rain??1);
  sound.setWeather(climate.rain);light(hour<5||hour>=19);
  for(const [sprite,base] of nightGlows)sprite.material.opacity=base*climate.lights;
  updateLabel('climateStatus',String(hour)+' · '+climate.name);
  weather(0,player);hud();
  const gl=ctx.renderer.getContext();
  ctx.render(time,0);
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
  const pixels=new Uint8Array(16*16*4);
  gl.readPixels(Math.floor(w*.48),Math.floor(h*.89),16,16,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  let brightness=0;
  for(let i=0;i<pixels.length;i+=4)brightness+=(pixels[i]+pixels[i+1]+pixels[i+2])/3;
  const drops=ctx.scene.children.find(x=>x.isLineSegments&&x.material.uniforms?.rainAmount);
  return {brightness:brightness/256,drops:drops.geometry.drawRange.count,volume:u.volumeEnabled.value,error:gl.getError()};
};
// Deterministic encounter setup only. Every movement, hit and death uses
// the production frame loop, with a fixed map location and real touch events.
window.__hotfixState=()=>({
  hp,shots,hitShots,swing,torchOn,torchUniform:u.torch.value,shoveTime,
  x:player.x,z:player.z,clear:navigation.clear(player.x,player.z),
  close:horde.filter(a=>a.hp>0&&a.attackSlot).length,
  nearest:Math.min(...horde.filter(a=>a.hp>0).map(a=>hypot(a.mesh.position.x-player.x,a.mesh.position.z-player.z))),
  alive:horde.filter(a=>a.hp>0).length
});
window.__hotfixScenario=(kind)=>{
  for(const a of horde){a.hp=0;a.mesh.visible=a.shade.visible=false}
  encounters.enter(zoneAt(0,-30)?.id);spawnWait=600;hp=100;kit.armor=0;deadTime=0;gait.reset();unstuck.reset();shoveTime=0;
  setStoryWeapon('iron-rod');melee.reset();shots=hitShots=0;
  __weatherFrame(12,'clear',false,0);
  player.set(0,1.53,-30);yaw=Math.PI;pitch=0;camera.rotation.set(0,yaw,0);
  const living=horde.filter(a=>a.kind!=='boss');
  const count=kind==='crowd'?6:1;
  for(let i=0;i<count;i++){
    const a=kind==='rod'||kind==='damage'?living.find(a=>a.kind==='walker'):living[i];
    const angle=kind==='crowd'?(i-.5)*Math.PI/3:0,d=kind==='rod'?1.85:kind==='crowd'?2.0:1.46;
    spawn(a,Math.sin(angle)*d,-30+Math.cos(angle)*d);a.navPlaced=navigation.clear(a.mesh.position.x,a.mesh.position.z);a.alertLeft=9;
    if(kind==='rod'||kind==='crowd')a.recover=30;
  }
  if(kind==='crowd'){assignAttackers(horde,player,0,0,navigation.clear);for(let i=0;i<25;i++)separateCrowd(horde,player,navigation,.04,safeWorld)}
  hud();
  return __hotfixState();
};
window.__vehicleFrame=kind=>{
  for(const a of horde){a.hp=0;a.mesh.visible=a.shade.visible=false}
  spawnWait=600;setStoryWeapon(null);gait.reset();unstuck.reset();
  const car=(kind==='bus'?street.vehicles.find(a=>a.kind===kind&&!a.root):null)||street.vehicles.find(a=>a.kind===kind&&!a.fallen);
  u.wound.value=u.flash.value=0;u.turn.value.set(0,0);kick=drift=shakeAmt=damageTimer=notice=0;
  if(!car)return false;
  const dist=kind==='bus'?7.4:kind==='lorry'?7.4:kind==='bike'?2.6:kind==='auto'?3.1:4.2;
  // Sample front-quarter and side viewpoints outside every collider. Keep
  // camera in accessible map space and use the actual in-game lighting.
  let spot=null;
  for(const off of [1.05,-1.05,.83,-.83,1.35,-1.35,1.65,-1.65,2.3,-2.3,0]){
    const a=car.yaw+off,x=car.x+Math.sin(a)*dist,z=car.z+Math.cos(a)*dist;
    if(navigation.clear(x,z)&&navigation.clear(x,z,x+(car.x-x)*.35,z+(car.z-z)*.35)){spot={x,z};break}
  }
  if(!spot)return false;
  player.set(spot.x,1.53,spot.z);
  yaw=Math.atan2(player.x-car.x,player.z-car.z);pitch=kind==='bike'?-.22:kind==='auto'||kind==='car'?-.12:0;
  camera.rotation.set(pitch,yaw,0);street.updateVisibility(player,u.quality.value,true);
  ctx.render(time,0);
  return {kind,x:car.x,z:car.z,view:spot};
};
window.__fatalHotfix=()=>{
  const a=horde.find(a=>a.hp>0);
  let ticks=0;
  // Use the production attack routine and timer, not a synthetic HP setter.
  // First actual touch-play hit is verified separately. Fixed simulated ticks
  // give a deterministic time-to-death assertion even on software WebGL.
  while(hp>0&&ticks<400){
    deadTime=Math.max(0,deadTime-.05);
    assignAttackers(horde,player,0,0,navigation.clear);
    animateWalker(a,.05);ticks++;
  }
  if(hp<=0)play(false);
  return {hp,seconds:ticks*.05,report:reportOpen};
};
window.__clockState=()=>({clock:storyClock.snapshot(),phase:storyClock.phase.phase,held:storyClock.held,battery,torchOn,
  saved:JSON.parse(localStorage.getItem(saveKey)),lighting:climate.hour,settingsLocked:timeModeInput.disabled});
window.__clockHold=()=>{storyClock.advance(90);refreshClimate(performance.now(),true);hud();saveStory();return __clockState()};
window.__hotfixReset=()=>{
  // Reset the independent scripted test encounter before report regression.
  reportOpen=false;$('survivalReport').hidden=true;document.body.classList.remove('reporting','dead');
  running=true;document.body.classList.add('playing');$('death').hidden=true;buildingRoom=null;buildingFloor=buildingY=0;
  hp=100;u.wound.value=u.flash.value=0;shakeAmt=damageTimer=notice=0;attempt=newAttempt();collected=[];setStoryWeapon(null);homeCompleted=false;spawnWait=600;hud();
};
window.__reportScenario=kind=>{
  if(kind==='prepare'){
    // Scripted test encounter. Set the positions and exercise production pickup,
    // kill, damage and report code; no test hooks ship in the game.
    for(const a of horde){a.hp=0;a.mesh.visible=a.shade.visible=false}
    encounters.enter('village');spawnWait=600;
    // Select by weapon ID; the pistol inserted before the rifle changed array indices.
    for(const id of ['iron-rod','vettukathi','rifle']){
      const w=STORY_WEAPONS.find(w=>w.id===id);
      player.set(w.x,1.53,w.z);updateWorldZone(0);collectWeapon(w);
    }
    player.set(0,1.53,-72);updateWorldZone(0);
    player.set(0,1.53,-30);updateWorldZone(0);
    for(const kind of ['walker','walker','runner','tank']){
      const a=horde.find(a=>a.kind===kind&&a.hp<=0);
      spawn(a,0,-25);a.hp=0;registerKill(a,kind==='walker');
    }
    attempt.seconds=203;attempt.distance=168.6;shots=8;hitShots=5;
    // Front of camera, within actual attack range, clear pavement.
    const a=horde.find(a=>a.kind==='runner'&&a.hp<=0);
    spawn(a,0,-29.25);a.navPlaced=true;a.cool=0;
    hp=1;kit.armor=0;deadTime=0;camera.rotation.set(0,Math.PI,0);yaw=Math.PI;pitch=0;
    street.updateVisibility(player,u.quality.value,true);
  }else if(kind==='home'){
    player.set(-12.4,1.53,-43);street.updateVisibility(player,u.quality.value,true);
    return navigation.clear(player.x,player.z);
  }
};
window.__reportState=()=>({open:reportOpen,running,hp,homeCompleted,
  x:player.x,z:player.z,clock:storyClock.snapshot(),checkpoint:checkpoint&&{x:checkpoint.x,z:checkpoint.z,homeCompleted:checkpoint.homeCompleted,clock:checkpoint.clock,chapters:Object.keys(checkpoint.chapterCheckpoints||{})},
  chapterStart:chapterCheckpoints[String(storyProgress.chapter)]||null,
  result:survivalResult,attempt:{seconds:attempt.seconds,distance:attempt.distance,kills:attempt.kills,goals:[...attempt.goals]},
  best:localStorage.getItem('dz-story-best-score-v1')});
// Deterministic mobile route rehearsal: same production movement, navigation,
 // spawn, combat and companion functions, accelerated in simulation time.
 // Player starts at the real opening checkpoint; no position teleports.
window.__speciesRoute=()=>{
  const randomBefore=Math.random;let seed=49;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  preset(0);const start={x:player.x,z:player.z},goal={x:0,z:-104};
  const field=navigation.forkGoal(360),dt=.05;
  let now=performance.now(),ticks=0,seen={},spawned={},dogMax=0,dogVisible=true,walked=0,blocked=0,enteredTown=0;
  for(let i=0;i<100;i++){field.update(goal,now+i*20,12000);if(!field.building)break}
  for(;ticks<650&&hp>0;ticks++){
    now+=dt*1000;
    const inTown=zoneAt(player.x,player.z)?.id==='town';
    if(inTown)enteredTown++;
    if(enteredTown>220&&encounters.pending===0)break;
    const reached=hypot(goal.x-player.x,goal.z-player.z)<1.0;
    const target=field.target(player,goal),oldX=player.x,oldZ=player.z;
    if(target&&!reached){
      const dx=target.x-player.x,dz=target.z-player.z;
      if(hypot(dx,dz)>.02)yaw=Math.atan2(-dx,-dz);
      gait.step(dt,0,-1,yaw,false,false,false);
      unstuck.step(navigation,player,velocity.x*dt,velocity.z*dt,dt);
    }else{
      gait.step(dt,0,0,yaw,false,false,false);
      // Stop and turn to inspect the real enemies approaching from behind.
      yaw+=dt*.68;
    }
    const dist=hypot(player.x-oldX,player.z-oldZ);
    walked+=dist;blocked+=!navigation.clear(player.x,player.z);
    navigate(now);populateWorld(dt);
    deadTime=Math.max(0,deadTime-dt);
    assignAttackers(horde,player,velocity.x,velocity.z,navigation.clear);
    separateCrowd(horde,player,navigation,dt,safeWorld);
    for(const a of horde){
      animateWalker(a,dt);
      if(a.hp<=0)continue;
      if(a.spawnZone){(spawned[a.spawnZone]??=new Set()).add(a.kind)}
      const p=a.mesh.position,dx=p.x-player.x,dz=p.z-player.z,d=hypot(dx,dz);
      if(d<24&&-dx*Math.sin(yaw)-dz*Math.cos(yaw)>d*.55&&navigation.clear(player.x,player.z,p.x,p.z)){
        (seen[zoneAt(player.x,player.z)?.id]??=new Set()).add(a.kind);
      }
    }
    updateAcid(dt);
    dog.update(dt,player,navigation,horde,null,sound,yaw,dist/dt);
    dogMax=Math.max(dogMax,hypot(dog.root.position.x-player.x,dog.root.position.z-player.z));
    dogVisible&&=dog.root.visible;
  }
  camera.rotation.set(0,yaw,0);street.updateVisibility(player,u.quality.value,true);ctx.render(time,0);
  Math.random=randomBefore;return {start,end:{x:player.x,z:player.z},ticks,walked,blocked,hp,zone:zoneAt(player.x,player.z)?.id,dogMax,dogVisible,
    seen:Object.fromEntries(Object.entries(seen).map(([k,v])=>[k,[...v]])),
    spawned:Object.fromEntries(Object.entries(spawned).map(([k,v])=>[k,[...v]]))};
};
window.__speciesProof=(kind)=>{
  for(const a of horde){a.hp=0;a.mesh.visible=a.shade.visible=false}
  const a=horde.find(a=>a.kind===kind);
  __weatherFrame(12,'clear',false,0);
  encounters.enter(zoneAt(0,-30)?.id);spawnWait=600;
  player.set(0,1.53,-30);yaw=Math.PI;pitch=-.09;camera.rotation.set(pitch,yaw,0);
  spawn(a,0,-26.7);a.navPlaced=true;a.recover=30;a.alertLeft=9;
  a.mesh.rotation.y=Math.PI;
  a.pose(time,.7,0,0,0,{dt:.05,speed:.8,stride:.7,turn:0});
  const label=document.getElementById('testSpecies')||document.body.appendChild(document.createElement('div'));
  label.id='testSpecies';label.style='position:fixed;z-index:100;left:50%;top:9px;transform:translateX(-50%);color:#fff2d9;background:#10191e;padding:6px 12px;font:700 13px system-ui;letter-spacing:.12em;pointer-events:none';
  label.textContent='TEST · '+(kind==='tank'?'BRUTE':kind.toUpperCase());
  $('dogWarn').hidden=true;$('attackWarn').hidden=true;$('weaponGuide').hidden=true;$('trafficLoot').hidden=true;$('zonePopup').hidden=true;
  ctx.render(time,0);window.__freeze=true;
  return {kind:a.kind,crawl:a.crawl,hp:a.hp,visible:a.mesh.visible};
};
window.__dogProof=()=>{
  camera.lookAt(dog.root.position.clone().setY(.42));
  $('weaponGuide').hidden=true;$('dogWarn').hidden=true;$('attackWarn').hidden=true;ctx.render(time,0);window.__freeze=true;
};
window.__motionProof=(kind)=>{
  for(const a of horde){a.hp=0;a.mesh.visible=a.shade.visible=false}
  if(!running)__hotfixReset();
  encounters.enter(zoneAt(0,-30)?.id);spawnWait=600;
  player.set(0,1.53,-30);yaw=Math.PI;pitch=-1.23;
  const fast=kind==='sprint',j=kind==='jump';
  gait.reset();lowerBody.reset();jump.reset();let motion;
  for(let i=0;i<16;i++){
    const dt=.035;
    gait.step(dt,0,-1,yaw,fast,false,false);
    const x=player.x,z=player.z;unstuck.step(navigation,player,velocity.x*dt,velocity.z*dt,dt);
    const speed=hypot(x-player.x,z-player.z)/dt,strideLength=.96+speed*.095;
    const landing=jump.step(dt,j&&i===4);
    player.y=1.53+landing.height-landing.compression;step+=speed*dt*2*Math.PI/strideLength;
    motion={dt,speed,strideLength,...landing};
    lowerBody(player,yaw,pitch,step,Math.min(1,speed/3.55),0,motion);
  }
  if(kind==='rod'){
    setStoryWeapon('iron-rod');pitch=-.07;melee.reset();melee.step(.013,true,'iron-rod',()=>{},()=>{});
    swing=melee.step(.105,false,'iron-rod',()=>{},()=>{});
  }else setStoryWeapon(null);
  camera.rotation.set(pitch,yaw,0);camera.updateMatrixWorld(true);
  equipment.update(player,collected,equipped,time,swing,weaponHints,{dt:.08,stride:1,step,lean:0,progress:melee.progress,active:melee.active});
  $('dogWarn').hidden=true;$('attackWarn').hidden=true;$('weaponGuide').hidden=true;$('trafficLoot').hidden=true;
  const label=document.getElementById('testSpecies');
  if(label)label.textContent='TEST · '+kind.toUpperCase();
  ctx.render(time,0);window.__freeze=true;
  return motion;
};
// Exercise the production spawn, recall, attack and projectile code at the
// real clock's 20 ticks/s. Clock/position are accelerated only in this harness.
window.__daylightProof=()=>{
  __hotfixReset();homeCompleted=true;timeMode='story';preset(0);
  const point={x:0,z:-145},dt=.05;
  player.set(point.x,1.53,point.z);yaw=-Math.PI/2;pitch=0;
  storyClock=createStoryClock({version:1,tick:22199,stage:'explore'});
  const a=horde.find(a=>a.kind==='runner'),spitter=horde.find(a=>a.kind==='spitter');
  for(const b of horde){b.hp=0;b.mesh.visible=b.shade.visible=false}
  spawn(a,point.x,point.z-1.2);a.alertLeft=18;a.attackSlot=true;a.wind=.01;a.attackTarget={...point};
  spawn(spitter,point.x,point.z-4);spitter.alertLeft=18;
  // A retired pool actor may retain a windup from the preceding encounter.
  const retired=horde.find(b=>b.kind==='walker'&&b.hp<=0);retired.wind=.02;retired.attackTarget={...point};
  Object.assign(acid[0],{a:spitter,left:.01,x:point.x,z:point.z-4,tx:point.x,tz:point.z});acid[0].mesh.visible=true;
  const alarm=street.traffic.cars.find(c=>c.alarm);
  street.traffic.activate(alarm,player);
  const results=[];
  for(const start of [22200,400]){
    let maxAlive=0,maxVisible=0,maxShots=0,maxWind=0,maxTraps=0,damage=0,phases={};
    // First interval crosses dawn into day (sunrise is canonically 90s).
    if(start===22200)storyClock.advance(dt);else storyClock=createStoryClock({version:1,tick:start,stage:'explore'});
    for(let i=0;i<2400;i++){
      const phase=storyClock.phase.phase;phases[phase]=(phases[phase]||0)+1;
      // Move between bus stand, town, pharmacy and village. Test all quality
      // caps and maximum noise including the boat/engine and alarm path.
      if(i%600===0){
        const p=[point,{x:0,z:-104},{x:0,z:-72},{x:0,z:-30}][i/600];
        player.set(p.x,1.53,p.z);u.quality.value=i%1800===0?0:i%1800===600?1:2;
      }
      noise=5;hearingActivity={noise:5,speed:4,crouching:false};
      deadTime=0;enforceOutdoorPhase();populateWorld(dt);
      for(const b of horde)animateWalker(b,dt);
      updateAcid(dt);enemyDamage(a); // a stale callback must also be harmless.
      street.traffic.update(dt,player,sound,outdoorThreatsAllowed());
      maxAlive=Math.max(maxAlive,horde.filter(b=>b.hp>0&&!b.indoor).length);
      maxVisible=Math.max(maxVisible,horde.filter(b=>!b.indoor&&(b.mesh.visible||b.shade.visible)).length);
      maxShots=Math.max(maxShots,acid.filter(b=>b.left||b.mesh.visible).length);
      maxWind=Math.max(maxWind,horde.filter(b=>b.wind>0).length);
      maxTraps=Math.max(maxTraps,street.traffic.cars.filter(c=>c.infected&&(c.infected.head.visible||c.infected.body.visible||c.infected.hands.visible)).length);
      damage=Math.max(damage,100-hp);storyClock.advance(dt);
    }
    results.push({start,phases,maxAlive,maxVisible,maxShots,maxWind,maxTraps,damage});
  }
  preset(0);return results;
};
window.__daylightScene=(phase)=>{
  window.__freeze=true;__hotfixReset();window.__freeze=true;homeCompleted=true;timeMode='story';preset(0);
  const point={x:0,z:-145},dt=.05;
  player.set(point.x,1.53,point.z);yaw=-Math.PI/2;pitch=0;
  if(!ensureNavigation().clear(point.x,point.z))throw Error('proof location blocked');
  for(const b of horde){b.hp=0;b.mesh.visible=b.shade.visible=false}
  encounters.reset();spawnWait=0;daylightCleared=false;enemyWarning=0;
  storyClock=createStoryClock({version:1,tick:12090,stage:'explore'});
  const oldRandom=Math.random;let seed=59;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  refreshClimate(performance.now(),true);
  let now=performance.now();
  // Seed a real dusk encounter from the production cover-biased spawn logic.
  for(let i=0;i<65;i++){
    now+=50;navigate(now);populateWorld(dt);
    assignAttackers(horde,player,0,0,navigation.clear);
    for(const b of horde)animateWalker(b,dt);
  }
  const living=horde.filter(b=>b.hp>0);
  const chosen=living.filter(b=>b.spawnOrigin==='bus'&&navigation.clear(point.x,point.z,b.mesh.position.x,b.mesh.position.z))[0]||
    living.filter(b=>navigation.clear(point.x,point.z,b.mesh.position.x,b.mesh.position.z))[0]||living[0];
  if(!chosen)throw Error('no dusk actor');
  yaw=Math.atan2(point.x-chosen.mesh.position.x,point.z-chosen.mesh.position.z);pitch=-.045;
  const origin=chosen.spawnOrigin;
  // All three screenshots use the same seeded scene and camera.
  if(phase==='sunrise'){
    storyClock=createStoryClock({version:1,tick:23100,stage:'explore'});enforceOutdoorPhase();
  }else if(phase==='night'){
    storyClock=createStoryClock({version:1,tick:16000,stage:'explore'});
    light(true); // An exposed player remains vulnerable at night.
    for(let i=0;i<260&&hp===100;i++){
      now+=50;time+=dt;deadTime=Math.max(0,deadTime-dt);
      navigate(now);populateWorld(dt);assignAttackers(horde,player,0,0,navigation.clear);
      separateCrowd(horde,player,navigation,dt,safeWorld);
      for(const b of horde)animateWalker(b,dt);
      updateAcid(dt);
    }
  }
  Math.random=oldRandom;storySeconds=70;refreshClimate(performance.now(),true);light(phase==='night');
  u.torch.value=phase==='night';camera.rotation.set(pitch,yaw,0);
  street.updateVisibility(player,u.quality.value,true);updateWorldZone(0);
  $('zonePopup').hidden=true;$('weaponGuide').hidden=true;$('dogWarn').hidden=true;$('trafficLoot').hidden=true;
  $('attackWarn').hidden=phase!=='night'||enemyWarning<=0;
  hud();drawRadar(performance.now()+1000);ctx.render(time,0);
  return {phase:storyClock.phase.phase,x:player.x,z:player.z,yaw,origin,alive:horde.filter(b=>b.hp>0).length,hp,warning:enemyWarning};
};
// Deterministic health regression: actual damage, active-play recovery,
// pause/resume and real HUD/inventory/report rendering. No hooks ship.
window.__stealthScene=kind=>{
  window.__freeze=true;__hotfixReset();preset(0);homeCompleted=true;timeMode='story';
  const sunset=kind==='sunset',glass=kind==='glass',alert=kind==='alert';
  storyClock=createStoryClock({version:1,tick:sunset?12100:15800,stage:'explore'});
  storySeconds=20;refreshClimate(performance.now(),true);light(alert);u.torch.value=alert?1:0;
  noiseProps.reset();stimulus=fieldCue=null;stepDelay=0;enemyWarning=0;
  $('attackWarn').hidden=true;$('zonePopup').hidden=true;$('hintCard').hidden=true;
  for(const a of horde){a.hp=0;a.indoor=null;a.mesh.visible=a.shade.visible=false}
  const a=horde.find(a=>a.kind==='walker');
  player.set(0,1.53,sunset?-153:glass?-145.5:-149);yaw=sunset?0:Math.PI;pitch=sunset?.29:glass?-.52:-.085;
  const nav=ensureNavigation();dog.reset(player,nav,yaw);gait.reset();
  if(!sunset){
    spawn(a,0,-143);a.navPlaced=nav.clear(0,-143);a.mesh.rotation.y=Math.PI;
    if(kind==='suspicious'){
      if(!noiseProps.toss(player,yaw,nav.clear))throw Error('stone blocked');
      noiseProps.update(.65,player,true);
    }
    noiseProps.update(.05,player,true);
    if(glass)noiseProps.update(.43,player,true);
    for(let i=0;i<6;i++){
      assignAttackers(horde,player,0,0,nav.clear);animateWalker(a,.05);
    }
  }
  updateCompanion(.05,0);
  camera.rotation.set(pitch,yaw,0);street.updateVisibility(player,0,true);
  fx.dusk(.05,time,storyClock.phase.phase,storyClock.phase.remaining,player,sound);
  updateTraffic(.05);showAwareness();hud();radarNext=0;drawRadar(performance.now(),noiseProps.pulse);
  ctx.render(time,0);
  return {state:a.state,sign:!!a.sign?.visible,focus:a.focus?.z,phase:storyClock.phase.phase,hp,ring:noiseProps.pulse?.kind};
};
window.__healthProof=(action)=>{
  window.__freeze=true;
  if(action==='start'){
    __hotfixReset();kit=loadout();healthRecovery.reset();deadTime=0;terrace=null;
    storyClock=createStoryClock({version:1,tick:13000,stage:'arrival'});timeMode='story';homeCompleted=true;
    player.set(0,1.53,-145);yaw=Math.PI/2;pitch=0;
    camera.rotation.set(pitch,yaw,0);refreshClimate(performance.now(),true);light(false);
    for(const b of horde){b.hp=0;b.mesh.visible=b.shade.visible=false}
    const a=horde.find(b=>b.kind==='walker');
    spawn(a,-1.2,-145);enemyDamage(a);
    a.hp=0;a.mesh.visible=a.shade.visible=false;
  }else if(action==='wait'){
    for(let i=0;i<480;i++)stepPlayerRecovery(1/60);
  }else if(action==='pause'){
    play(false);for(let i=0;i<300;i++)stepPlayerRecovery(1/30);
    play(true);
  }else if(action==='heal'){
    for(let i=0;i<300;i++)stepPlayerRecovery(1/30);
  }else if(action==='bag'){
    openInventory();
  }else if(action==='restart'){
    closeInventory();
    const a=horde.find(b=>b.kind==='walker');
    spawn(a,-1.2,-145);deadTime=0;enemyDamage(a);const first=hp;
    for(let i=0;i<180;i++)stepPlayerRecovery(1/30);
    deadTime=0;enemyDamage(a);const second=hp;
    a.hp=0;a.mesh.visible=a.shade.visible=false;
    for(let i=0;i<240;i++)stepPlayerRecovery(1/30);
    const waiting=hp;
    stepPlayerRecovery(1);
    return {first,second,waiting,healed:hp};
  }else if(action==='barrel'){
    const barrel=street.barrels.find(b=>b.alive);
    player.set(barrel.mesh.position.x+1,1.53,barrel.mesh.position.z);
    const before=hp;destroyBarrel(barrel);const hit=hp;
    stepPlayerRecovery(8);const waiting=hp;
    stepPlayerRecovery(10);
    return {before,hit,waiting,healed:hp};
  }else if(action==='kill'){
    const a=horde.find(b=>b.kind==='walker');
    spawn(a,player.x+2,player.z);a.hp=0;
    const before=hp,random=Math.random;
    try{Math.random=()=>.1;registerKill(a,false)}finally{Math.random=random}
    return {before,after:hp};
  }else if(action==='ranked-kill'){
    const prior=mode;mode='endless';kit=loadout();kit.level=4;kills=19;
    const a=horde.find(b=>b.kind==='walker');spawn(a,player.x+2,player.z);a.hp=0;
    const before=hp,random=Math.random;
    try{Math.random=()=>.1;registerKill(a,false)}finally{Math.random=random;mode=prior}
    return {before,after:hp,armor:kit.armor};
  }else if(action==='fraction'){
    hp=.25;openInventory();
  }else if(action==='report'){
    closeInventory();showSurvivalReport('home');
    return {health:survivalResult.health,text:$('report-player').textContent,share:resultText(survivalResult)};
  }
  if(action!=='start'){damageTimer=0;u.wound.value=0;u.flash.value=0}
  $('zonePopup').hidden=true;$('weaponGuide').hidden=true;$('dogWarn').hidden=true;
  street.updateVisibility(player,u.quality.value,true);hud();ctx.render(time,0);
  return {hp,text:$('hp').textContent,bag:[...$('inventoryList').querySelectorAll('.inv-row')].find(el=>el.firstChild?.textContent==='HEALTH')?.lastChild.textContent};
};
// Exercise the same movement and elevation logic used by touch/keyboard input.
window.__buildingProof=(id,action)=>{
  window.__freeze=true;
  const b=street.buildings.find(r=>r.id===id);
  const draw=(torch=false)=>{
    player.y=1.53+buildingY;camera.rotation.set(pitch,yaw,0);updateInteriorLight();light(torch);
    street.updateVisibility(player,0,true);hud();ctx.render(time,0);
  };
  const walk=(x,z)=>{
    let field=null,priorNav=null;
    // Use the production floor grid and movement, route around furniture.
    for(let i=0;i<480;i++){
      const d=hypot(x-player.x,z-player.z);if(d<.08)return true;
      const nav=buildingRoom?.levels>1?upperNavigation(buildingRoom,buildingFloor):ensureNavigation();
      if(nav!==priorNav){field=nav.forkGoal();priorNav=nav}
      field.update({x,z},i*200+performance.now(),200000);
      const goal=field.target(player,{x,z});
      if(!goal)return false;
      const n=hypot(goal.x-player.x,goal.z-player.z);
      if(n<.0001)return false;
      moveBuildingPlayer((goal.x-player.x)/n*Math.min(.075,n),(goal.z-player.z)/n*Math.min(.075,n),.04);
    }
    return false;
  };
  if(action==='exterior'||action==='setup'||action==='sunrise-setup'){
    __hotfixReset();window.__freeze=true;kit=loadout();healthRecovery.reset();deadTime=0;homeCompleted=true;timeMode='story';preset(0);
    storyClock=createStoryClock({version:1,tick:action==='sunrise-setup'?22400:4500,stage:'explore'});
    refreshClimate(performance.now(),true);buildingRoom=null;buildingFloor=buildingY=0;terrace=null;terraceY=0;unstuck.reset();
    for(const a of horde){a.hp=0;a.mesh.visible=a.shade.visible=false;a.indoor=null}
    indoorDefeated.clear();daylightCleared=false;
    player.set(b.entry.x-b.side*(action==='exterior'?5.5:0),1.53,b.z+(action==='exterior'?2.5:0));
    yaw=-b.side*Math.PI/2;pitch=action==='exterior'?.12:0;
    if(action==='exterior'){yaw=Math.atan2(-(b.x-player.x),-(b.z-player.z));pitch=.07;draw(false);return {id:b.id}}
    player.set(b.entry.x,1.53,b.z);ensureNavigation().place(player);dog.reset(player,navigation,yaw);updateCompanion(.05,0);populateWorld(.05);
    const entered=walk(b.inside.x,b.inside.z);draw(false);
    return {entered,room:buildingRoom?.id,alive:horde.filter(a=>a.hp>0&&a.indoor===id).length};
  }
  if(action==='stairs'){
    const reached=[];
    indoorDefeated.add(id);for(const a of horde){a.hp=0;a.mesh.visible=a.shade.visible=false}
    for(let f=0;f<b.levels;f++){
      const t=stairFor(b,f),low={x:t.start-.45,z:t.z},high={x:t.end+.45,z:t.z};
      const approach=f===0||walk(player.x,b.z-2.05)&&walk(low.x,b.z-2.05);
      const ok=approach&&walk(low.x,low.z);
      const up=ok&&walk(high.x,high.z);
      reached.push({ok,up,floor:buildingFloor,height:buildingY,x:player.x,z:player.z});
      if(!ok||!up)break;
    }
    let state='';
    for(let i=0;i<560;i++)state=updateCompanion(.05,1);
    reached[reached.length-1].dogClimbed=dog.root.visible&&Math.abs(dog.root.position.y-buildingY)<.25&&Math.hypot(dog.root.position.x-player.x,dog.root.position.z-player.z)<3;
    reached[reached.length-1].dogY=dog.root.position.y;
    yaw=Math.PI/2;pitch=.10;draw(false);
    return reached;
  }
  if(action==='save'){
    const prev=checkpoint,px=player.x,pz=player.z,floor=buildingFloor;
    saveStory();const saved=checkpoint;buildingRoom=null;buildingFloor=buildingY=0;
    player.set(saved.x,1.53,saved.z);restoreBuilding();
    const result={floor:buildingFloor,height:buildingY,unchanged:hypot(player.x-px,player.z-pz)<.01,savedFloor:saved.buildingFloor,expected:floor};
    checkpoint=prev;draw(false);return result;
  }
  if(action==='descent'){
    const reached=[];
    for(let f=b.levels-1;f>=0;f--){
      const t=stairFor(b,f),high={x:t.end+.45,z:t.z},low={x:t.start-.45,z:t.z};
      const approach=f===b.levels-1||walk(player.x,b.z-2.05)&&walk(high.x,b.z-2.05);
      const ok=approach&&walk(high.x,high.z),down=ok&&walk(low.x,low.z);
      reached.push({ok,down,floor:buildingFloor,height:buildingY,x:player.x,z:player.z});
      if(!ok||!down)break;
    }
    const exit=buildingFloor===0&&walk(b.entry.x,b.entry.z);draw(false);return {reached,exit};
  }
  if(action==='stairshot'){
    const t=stairFor(b,0);buildingRoom=b;buildingFloor=0;buildingY=0;
    player.set(t.start-.45,1.53,t.z);yaw=-Math.PI/2;pitch=-.21;draw(true);return {id};
  }
  if(action==='indoor'){
    const a=horde.find(a=>a.hp>0&&a.indoor===id);
    if(!a)return {error:'no indoor actor'};
    const p=a.mesh.position;
    // Stand in a clear part of the rear room; real AI then closes/attacks.
    const target={x:p.x-b.side*.75,z:p.z+1.05};
    const reached=walk(target.x,target.z);
    for(let i=0;i<45;i++){
      navigate(performance.now()+i*200);
      deadTime=Math.max(0,deadTime-.05);
      assignAttackers(horde,player,0,0,navigation.clear);
      animateWalker(a,.05);
    }
    yaw=Math.atan2(-(p.x-player.x),-(p.z-player.z));pitch=0;
    draw(true);return {reached,hp,live:a.hp,contained:roomContains(b,p.x,p.z,.46)};
  }
  if(action==='escape'){
    const a=horde.find(a=>a.hp>0&&a.indoor===id),exit=walk(b.entry.x,b.entry.z),before=hp;
    // Outside a door the stale callback must be harmless, even at close range.
    for(let i=0;i<200;i++){
      deadTime=0;enforceOutdoorPhase();populateWorld(.05);animateWalker(a,.05);enemyDamage(a);
    }
    const outside=walk(b.entry.x-b.side*1.5,b.entry.z);
    damageTimer=enemyWarning=0;u.wound.value=0;$('attackWarn').hidden=true;
    yaw=-b.side*Math.PI/2;pitch=0;draw(false);
    return {exit,outside,before,after:hp,contained:roomContains(b,a.mesh.position.x,a.mesh.position.z,.46),outdoors:horde.filter(x=>x.hp>0&&!indoorRoom(x)).length};
  }
};
window.__sleepProof=kind=>{
  window.__freeze=true;
  const resetNight=(kills)=>{
    __hotfixReset();window.__freeze=true;homeCompleted=true;timeMode='story';preset(0);
    enemyWarning=0;$('attackWarn').hidden=true;$('zonePopup').hidden=true;
    for(const a of horde){a.hp=0;a.mesh.visible=a.shade.visible=false;a.storyWave=null;a.storySite=null;a.siegeMode=false}
    player.set(-12.4,1.53,-43);yaw=-Math.PI/2;pitch=-.04;
    storyClock=createStoryClock({version:1,tick:15000,stage:'home-night'});
    storyProgress=createStoryProgress({version:2,chapter:3,nightKills:kills,barricades:{front:{built:true,health:100},rear:{built:true,health:100}},familyHP:100,waveRest:0},storyClock,{homeCompleted:true});
    chapterCheckpoints={};checkpoint=null;
    try{localStorage.removeItem(saveKey)}catch{}
    street.updateVisibility(player,u.quality.value,true);
    refreshClimate(performance.now(),true);
  };
  const state=()=>({chapter:storyProgress.chapter,nightKills:storyProgress.nightKills,clock:storyClock.snapshot(),phase:storyClock.phase.phase,
    sleep:{hidden:$('sleepBtn').hidden,disabled:$('sleepBtn').disabled,label:$('sleepBtn').textContent},
    gate:{hidden:$('gateAttack').hidden,label:$('gateLabel').textContent,site:$('gateAttack').dataset.site||null,arrow:$('gateArrow').style.transform},
    saved:JSON.parse(localStorage.getItem(saveKey)||'null')});
  if(kind==='pending'){
    resetNight(8);hud();updateGateAttack();
    const tryResult=sleepThroughNight();
    return {...state(),tryResult};
  }
  if(kind==='live'){
    resetNight(9);
    const a=horde.find(x=>x.kind==='walker');
    a.hp=1;a.mesh.visible=true;a.shade.visible=true;a.mesh.position.set(6,0,-70);
    hud();updateGateAttack();
    const tryResult=sleepThroughNight();
    return {...state(),tryResult};
  }
  if(kind==='ready'){
    resetNight(9);hud();updateGateAttack();
    camera.rotation.set(pitch,yaw,0);ctx.render(time,0);
    return state();
  }
  if(kind==='state'){
    hud();updateGateAttack();
    return state();
  }
  if(kind==='draw'){
    hud();updateGateAttack();ctx.render(time,0);
    return state();
  }
  if(kind==='cleanup'){
    storyClock=createStoryClock({version:1,tick:13000,stage:'arrival'});
    storyProgress=createStoryProgress({version:2,chapter:1,nightKills:0,familyHP:100,waveRest:0},storyClock,{homeCompleted:false});
    chapterCheckpoints={};checkpoint=null;storySeconds=0;homeCompleted=false;timeMode='story';
    for(const a of horde){a.hp=0;a.mesh.visible=a.shade.visible=false;a.storyWave=null;a.storySite=null;a.siegeMode=false}
    player.set(0,1.53,-145);yaw=Math.PI/2;pitch=0;
    try{localStorage.removeItem(saveKey)}catch{}
    $('sleepBtn').hidden=true;$('gateAttack').hidden=true;$('weaponGuide').hidden=true;
    refreshClimate(performance.now(),true);hud();window.__freeze=false;
    return state();
  }
  if(kind==='restore'){
    const saved=JSON.parse(localStorage.getItem(saveKey)||'null');
    if(!saved)return {saved:null};
    const clock=createStoryClock(saved.clock,saved.homeCompleted,0);
    const progress=createStoryProgress(saved.storyProgress,clock,saved);
    return {chapter:progress.chapter,nightKills:progress.nightKills,clock:clock.snapshot(),phase:clock.phase.phase,chapters:Object.keys(saved.chapterCheckpoints||{}),
      savedChapter:saved.storyProgress?.chapter,savedClock:saved.clock,checkpoint4:saved.chapterCheckpoints?.['4']?.storyProgress?.chapter||null};
  }
  return state();
};
window.__pixelProbe=kind=>{
  const gl=ctx.renderer.getContext();
  const pixels=()=>{ctx.render(time,0);const p=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
    gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,p);return p};
  const savedPosition=camera.position.clone(),savedRotation=camera.quaternion.clone(),savedQuality=u.quality.value;
  const selected=[];let zombiePose=null;
  if(kind==='film'){
    film.draw(14);
    ctx.scene.traverse(o=>{if(o.isMesh&&o.material===ctx.world&&o.visible)selected.push(o)});
  }else if(kind==='dog'){
    film.draw(14);const dog=ctx.scene.getObjectByName('Infected street dog');
    if(!dog||!dog.visible)return {different:0,error:0};selected.push(dog);
  }else if(kind==='map'){
    ctx.quality(1);
    for(const o of street.hard)if(o.isMesh&&o.material===ctx.world&&o.visible)selected.push(o);
  }else if(kind==='zombie'){
    const actor=horde.find(a=>a.hp>0&&a.mesh.visible);
    if(!actor)return {different:0,error:0};
    // Local spawns can be behind terminal walls. Choose a clear camera
    // line rather than sampling the back of a solid building.
    const p=actor.mesh.position;
    zombiePose=[actor,p.clone()];
    let found=false;
    for(let i=0;i<12;i++){
      const x=p.x+Math.sin(i*Math.PI/6)*3,z=p.z+Math.cos(i*Math.PI/6)*3;
      if(navigation.clear(x,z,p.x,p.z)){camera.position.set(x,1.35,z);found=true;break}
    }
    if(!found){p.set(0,0,-149);camera.position.set(0,1.35,-152)}
    camera.lookAt(p.clone().add(new T.Vector3(0,1,0)));
    selected.push(actor.mesh);
  }
  const first=pixels();
  for(const o of selected)o.visible=false;
  const second=pixels();
  for(const o of selected)o.visible=true;
  if(zombiePose)zombiePose[0].mesh.position.copy(zombiePose[1]);
  camera.position.copy(savedPosition);camera.quaternion.copy(savedRotation);
  if(savedQuality!==u.quality.value)ctx.quality(savedQuality);
  let different=0;
  for(let i=0;i<first.length;i+=4)if(Math.abs(first[i]-second[i])+Math.abs(first[i+1]-second[i+1])+Math.abs(first[i+2]-second[i+2])>18)different++;
  return {different,pixels:first.length/4,objects:selected.length,error:gl.getError()};
};
"""
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def verify_sleep(page):
    pending=page.evaluate("__sleepProof('pending')")
    assert pending["chapter"]==3 and pending["nightKills"]==8 and pending["tryResult"] is False,pending
    assert pending["sleep"]["hidden"] and pending["sleep"]["disabled"],pending
    assert pending["clock"]["stage"]=="home-night" and pending["saved"] is None,pending
    live=page.evaluate("__sleepProof('live')")
    assert live["chapter"]==3 and live["nightKills"]==9 and live["tryResult"] is False,live
    assert live["sleep"]["hidden"] and live["sleep"]["disabled"],live
    assert live["clock"]["stage"]=="home-night" and live["saved"] is None,live
    ready=page.evaluate("__sleepProof('ready')")
    assert ready["chapter"]==3 and ready["clock"]["stage"]=="home-night" and not ready["sleep"]["hidden"] and not ready["sleep"]["disabled"],ready
    dest=os.environ.get("DZ_SLEEP_SHOTS")
    if dest:
        Path(dest).mkdir(parents=True,exist_ok=True)
        page.screenshot(path=str(Path(dest)/"dz71-sleep-ready.jpg"),type="jpeg",quality=90,timeout=30000)
    page.locator("#sleepBtn").tap()
    after=page.evaluate("__sleepProof('state')")
    saved=after["saved"]
    assert after["chapter"]==4 and after["clock"]=={"version":1,"tick":22200,"stage":"explore"} and after["phase"]=="sunrise",after
    assert after["sleep"]["hidden"] and saved and saved["storyProgress"]["chapter"]==4,saved
    assert saved["clock"]=={"version":1,"tick":22200,"stage":"explore"} and saved["homeCompleted"],saved
    assert saved["chapterCheckpoints"]["4"]["storyProgress"]["chapter"]==4 and saved["chapterCheckpoints"]["4"]["clock"]==saved["clock"],saved
    restored=page.evaluate("__sleepProof('restore')")
    assert restored["chapter"]==4 and restored["nightKills"]==9 and restored["phase"]=="sunrise" and restored["clock"]=={"version":1,"tick":22200,"stage":"explore"} and restored["chapters"]==["4"],restored
    if dest:
        page.evaluate("__sleepProof('draw')")
        page.screenshot(path=str(Path(dest)/"dz71-after-sleep.jpg"),type="jpeg",quality=90,timeout=30000)
    page.evaluate("__sleepProof('cleanup')")
    print("PASS SLEEP blocked while a wave is pending or an infected is alive; sleeps to sunrise and saves Chapter 4",pending,ready,restored,flush=True)

def verify_report(page):
    # Use the actual app's death handling after a controlled encounter.
    page.evaluate("__weatherFrame(18,'clear')")
    page.evaluate("__reportScenario('prepare')")
    page.locator("#survivalReport").wait_for(state="visible",timeout=30000)
    page.evaluate("document.fonts.ready")
    assert page.evaluate("""document.fonts.check('14px "DZ Malayalam"','വീട്ടിലെത്തി')""")
    state=page.evaluate("__reportState()")
    assert state["result"]["type"]=="death" and state["result"]["reason"]=="Runner attack",state
    assert state["result"]["byType"]=={"walker":2,"runner":1,"tank":1,"boss":0,"spitter":0,"screamer":0,"crawler":0},state
    assert state["result"]["accuracy"]==63 and state["result"]["headshots"]==2,state
    assert state["result"]["goals"]==["Iron rod","Vettukathi","Rifle"],state
    assert int(state["best"])==state["result"]["score"],state
    dest=os.environ.get("DZ_REPORT_SHOTS")
    for width,height in [(360,640),(390,844),(412,915),(844,390),(915,300),(1280,720)]:
        page.set_viewport_size({"width":width,"height":height})
        page.evaluate("""()=>{const r=document.querySelector('#survivalReport');
          document.documentElement.style.setProperty('--safe-left','12px');
          document.documentElement.style.setProperty('--safe-bottom','12px');r.scrollTop=0;}""")
        page.wait_for_timeout(80)
        # Report can scroll on short viewports, but never horizontally and all
        # of the three actions need 44-pixel hit areas, clear of one another.
        layout=page.evaluate("""()=>{
          const r=document.querySelector('#survivalReport'),buttons=[...r.querySelectorAll('.report-actions button')];
          const rects=buttons.map(b=>{const x=b.getBoundingClientRect();return {x:x.x,y:x.y,w:x.width,h:x.height,right:x.right,bottom:x.bottom}});
          return {width:r.clientWidth,scroll:r.scrollWidth,rects,
            overlap:rects.some((a,i)=>rects.some((b,j)=>i<j&&a.x<b.right-.3&&a.right>b.x+.3&&a.y<b.bottom-.3&&a.bottom>b.y+.3))}
        }""")
        assert layout["scroll"]<=layout["width"]+1 and not layout["overlap"],(width,height,layout)
        assert all(b["h"]>=44 and b["w"]>=44 for b in layout["rects"]),(width,height,layout)
        for id in ["report-primary","report-menu","report-share"]:
            page.locator("#"+id).scroll_into_view_if_needed()
            assert page.locator("#"+id).evaluate("""b=>{const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}"""),(width,height,id)
        if dest and (width,height) in [(390,844),(844,390)]:
            page.evaluate("document.querySelector('#survivalReport').scrollTop=0")
            page.screenshot(path=str(Path(dest)/f"phase3-death-{width}.jpg"),type="jpeg",quality=91)
    page.set_viewport_size({"width":844,"height":390})
    page.locator("#report-share").tap()
    page.locator("#share").wait_for(state="visible")
    page.wait_for_function("!document.querySelector('#shareDownload').disabled")
    with page.expect_download() as download:
        page.locator("#shareDownload").tap()
    file=download.value.path()
    assert file and Path(file).read_bytes().startswith(b"\x89PNG"),"share PNG not generated"
    if dest:download.value.save_as(str(Path(dest)/"phase3-export.png"))
    # Exercise text fallback without native share or clipboard permissions.
    page.evaluate("""()=>{Object.defineProperty(navigator,'share',{value:undefined,configurable:true});
        Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true})}""")
    page.locator("#shareTextBtn").tap()
    assert "Runner attack" in page.locator("#shareTextFallback").input_value()
    if dest:
        page.locator("#shareTextFallback").evaluate("e=>e.hidden=true")
        page.screenshot(path=str(Path(dest)/"phase3-share.jpg"),type="jpeg",quality=91)
    page.locator("#share-done").tap()
    # Check time/distance frozen while a report is open, even after sharing.
    assert page.evaluate("__reportState().attempt.seconds")==state["attempt"]["seconds"]
    page.locator("#report-primary").tap()
    page.wait_for_function("__reportState().running")
    retry=page.evaluate("__reportState()")
    assert retry["hp"]==100 and retry["attempt"]["kills"]=={"walker":0,"runner":0,"tank":0,"boss":0,"spitter":0,"screamer":0,"crawler":0},retry
    start=state["chapterStart"] or state["checkpoint"]
    assert abs(retry["x"]-start["x"])<.1 and abs(retry["z"]-start["z"])<.1,retry
    assert retry["best"]==state["best"],retry
    assert page.evaluate("__reportScenario('home')")
    page.locator("#survivalReport").wait_for(state="visible",timeout=20000)
    home=page.evaluate("__reportState()")
    assert home["result"]["type"]=="home" and home["homeCompleted"] and home["checkpoint"]["homeCompleted"],home
    assert home["result"]["goals"]==["Reach home"],home
    assert home["clock"]["stage"]=="home-night" and home["clock"]["tick"]==13800,home
    assert "3" in home["checkpoint"]["chapters"],home
    if dest:
        page.screenshot(path=str(Path(dest)/"phase3-home.jpg"),type="jpeg",quality=91)
    page.locator("#report-primary").tap()
    page.wait_for_function("__reportState().running")
    page.wait_for_timeout(200)
    assert not page.locator("#survivalReport").is_visible(),"home repeated"
    print("PASS mobile death report, all six layouts, local best, PNG/text export, checkpoint retry and reachable home report",flush=True)

def verify_hotfix(page):
    dest=os.environ.get("DZ_HOTFIX_SHOTS")
    if dest:Path(dest).mkdir(parents=True,exist_ok=True)
    def shot(name):
        if dest:page.screenshot(path=str(Path(dest)/f"dz48-{name}.jpg"),type="jpeg",quality=82,timeout=30000)
    page.evaluate("__hotfixScenario('rod')")
    # Touch the actual attack button. A fresh swing starts before impact, and
    # target HP/accuracy change at the arc, even on a quick tap.
    page.locator("#fire").tap()
    page.wait_for_function("__hotfixState().shots===1",timeout=10000)
    shot("iron-rod-swing")
    page.wait_for_function("__hotfixState().hitShots===1",timeout=10000)
    # Torch must turn off/on through the touch UI, including close-zombie flicker.
    before=page.evaluate("__hotfixState().torchOn")
    page.locator("#torch").tap()
    page.wait_for_function(f"__hotfixState().torchOn==={str(not before).lower()}",timeout=5000)
    page.locator("#torch").tap()
    page.wait_for_function(f"__hotfixState().torchOn==={str(before).lower()}",timeout=5000)
    crowd=page.evaluate("__hotfixScenario('crowd')")
    assert crowd["close"]<=4 and crowd["nearest"]>=.75,crowd
    shot("crowd-before")
    page.locator("#sprint").tap()
    # Hold the real virtual joystick forward; in landscape this moves away
    # from the original position while the sprint shove clears the crowd.
    box=page.locator("#stick").bounding_box()
    cdp=page.context.new_cdp_session(page)
    x=box["x"]+box["width"]/2;y=box["y"]+box["height"]*.12
    cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":x,"y":y,"id":13}]})
    try:
        page.wait_for_function("Math.hypot(__hotfixState().x,__hotfixState().z+30)>1.1",timeout=18000)
        escaped=page.evaluate("__hotfixState()")
        assert escaped["clear"] and escaped["close"]<=4,escaped
        shot("crowd-escape")
    finally:
        cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
        cdp.detach()
    page.evaluate("__hotfixScenario('damage')")
    page.wait_for_function("__hotfixState().hp<100",timeout=18000)
    damage=page.evaluate("__hotfixState()")
    assert 0<damage["hp"]<100,damage
    shot("hp-dropping")
    death=page.evaluate("__fatalHotfix()")
    assert death["hp"]==0 and death["report"] and death["seconds"]<=20,death
    shot("death")
    print("PASS gameplay: real touch melee, torch, crowd escape, HP damage, single-walker death",damage,death,flush=True)
    page.evaluate("__hotfixReset()")
    for kind in ["bus","auto","lorry","jeep","car","bike"]:
        frame=page.evaluate(f"__vehicleFrame('{kind}')")
        assert frame,kind
        if dest:shot("vehicle-"+kind)
    page.evaluate("__hotfixReset()")

def run():
    server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(ROOT)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f"http://127.0.0.1:{server.server_port}/"
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get("HUD_CHROME") or None,
            args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        for legacy,fail in [(False,False),(True,False),(False,True)]:
            tag=f"WebGL {'1' if legacy else '2'}"+(" injected shader failure" if fail else "")
            viewport={"width":390,"height":844} if legacy else {"width":844,"height":390}
            context=browser.new_context(viewport=viewport,is_mobile=True,has_touch=True,device_scale_factor=1,service_workers="block")
            page=context.new_page(); errors=[]; bad=[]; logs=[]
            page.add_init_script(script="("+HOOK+")("+json.dumps(dict(legacy=legacy,fail=fail))+")")
            page.route("**/street/main.js*",lambda r:r.fulfill(content_type="text/javascript",body=(ROOT/"street/main.js").read_text().replace("function frame(now){","function frame(now){if(window.__freeze){last=now;requestAnimationFrame(frame);return}")+PROBE))
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.on("response",lambda r:bad.append([r.status,r.url]) if r.status>=400 else None)
            page.on("requestfailed",lambda r:bad.append([r.failure,r.url]))
            page.on("console",lambda m:logs.append(m.text[:300]) if m.type=="error" else None)
            cdp=context.new_cdp_session(page)
            cdp.send("Network.enable")
            cdp.send("Network.emulateNetworkConditions",dict(offline=False,latency=80,downloadThroughput=500000,uploadThroughput=100000))
            page.goto(url,wait_until="domcontentloaded")
            page.wait_for_function("document.body.classList.contains('ready')",timeout=90000)
            # Empty name must leave the menu accessible. Then test both keyboard
            # submission and the same native form through tapping Start.
            page.locator("#start").tap()
            assert page.locator("#nameErr").is_visible(),tag
            page.locator("#heroName").fill("Anu" if legacy else "Sharon")
            page.locator("[data-sex=female]").tap()
            if legacy:page.locator("#start").tap()
            else:page.locator("#heroName").press("Enter")
            page.wait_for_function("document.body.classList.contains('cinema')",timeout=15000)
            # Intentional failure can leave a GL error from the rejected program.
            # Drain it before the frame probes (the real game has already recovered).
            page.evaluate("()=>{const g=document.querySelector('canvas').getContext('webgl2')||document.querySelector('canvas').getContext('webgl');for(let i=0;i<16&&g.getError();i++){}}")
            film=page.evaluate("__pixelProbe('film')")
            assert film["different"]>50 and not film["error"],(tag,film)
            dog=page.evaluate("__pixelProbe('dog')")
            assert dog["different"]>10 and not dog["error"],(tag,dog)
            page.locator("#skipFilm").tap()
            page.wait_for_function("document.body.classList.contains('playing')",timeout=15000)
            page.wait_for_function("window.__dzStats?.().hordeVisible>=1",timeout=30000)
            assert page.evaluate("!!document.querySelector('#weaponGuide').offsetWidth"),tag
            arrival=page.evaluate("__clockState()")
            assert arrival["phase"]=="sunset" and arrival["settingsLocked"] and "1" in arrival["saved"]["chapterCheckpoints"],arrival
            assert not arrival["torchOn"],arrival
            if not legacy and not fail:
                page.locator("#torch").tap()
                page.wait_for_function("__clockState().battery<100",timeout=10000)
                page.locator("#pause").tap()
                frozen=page.evaluate("__clockState()")
                assert frozen["saved"]["torchOn"] and frozen["saved"]["battery"]<100,frozen
                page.wait_for_timeout(250)
                assert page.evaluate("__clockState().clock.tick")==frozen["clock"]["tick"],frozen
                page.locator("#action").tap()
                page.wait_for_function("document.body.classList.contains('playing')")
                held=page.evaluate("__clockHold()")
                assert held["held"] and held["clock"]["tick"]==13800,held
                page.locator("#torch").tap()
                print("PASS sunset, torch drain, pause/checkpoint persistence and early-night hold",flush=True)
            world=page.evaluate("__pixelProbe('map')")
            zombie=page.evaluate("__pixelProbe('zombie')")
            assert world["different"]>50 and not world["error"],(tag,world)
            assert zombie["different"]>10 and not zombie["error"],(tag,zombie)
            if not legacy and not fail:
                route=page.evaluate("__speciesRoute()")
                print("ROUTE",route,flush=True)
                assert route["zone"]=="town" and route["walked"]>39 and not route["blocked"] and route["dogVisible"],route
                assert {"walker","runner","tank"} <= set(route["spawned"].get("town",[])),route
                assert route["dogMax"]<9,route
                page.locator("#whistle").tap()
                page.wait_for_function("document.getElementById('dogWarn').textContent.includes('COMING')",timeout=12000)
                page.evaluate("__hotfixReset()")
                dest=os.environ.get("DZ_ANIMATION_SHOTS")
                if dest:
                    Path(dest).mkdir(parents=True,exist_ok=True)
                    page.evaluate("__dogProof()")
                    page.screenshot(path=str(Path(dest)/"dz49-kuttan.jpg"),type="jpeg",quality=83,timeout=30000)
                    page.evaluate("window.__freeze=false")
                    for kind in ["walker","runner","tank","spitter","screamer","crawler"]:
                        info=page.evaluate(f"__speciesProof('{kind}')")
                        assert info["visible"] and info["kind"]==kind,info
                        page.screenshot(path=str(Path(dest)/f"dz49-{kind}.jpg"),type="jpeg",quality=83,timeout=30000)
                    for kind in ["walk","sprint","jump","rod"]:
                        motion=page.evaluate(f"__motionProof('{kind}')")
                        if kind=="jump": assert motion["height"]>0,motion
                        page.screenshot(path=str(Path(dest)/f"dz49-{kind}-pose.jpg"),type="jpeg",quality=83,timeout=30000)
                    page.evaluate("window.__freeze=false;document.getElementById('testSpecies')?.remove()")
            if os.environ.get('DZ_FOCUS_ANIMATION') and not legacy and not fail:
                browser.close();return
            night=page.evaluate("__weatherFrame(23,'clear')")
            day=page.evaluate("__weatherFrame(12,'clear')")
            rain=page.evaluate("__weatherFrame(12,'heavy')")
            off=page.evaluate("__weatherFrame(12,'heavy',false)")
            assert day["brightness"]>night["brightness"]+15,(tag,day,night)
            assert day["drops"]==night["drops"]==off["drops"]==0 and rain["drops"]>0,(tag,day,night,rain,off)
            assert not any(v["volume"] or v["error"] for v in [night,day,rain,off]),(tag,day,night,rain,off)
            print("PASS",tag,"weather pixels and Low rain toggle",day,night,rain,off,flush=True)
            if not legacy and not fail and os.environ.get("DZ_WEATHER_SHOTS"):
                dest=Path(os.environ["DZ_WEATHER_SHOTS"]);dest.mkdir(parents=True,exist_ok=True)
                for label,hour,condition in [('morning',6.5,'clear'),('noon',12,'clear'),('evening',18,'clear'),('night',23,'clear'),('rain',12,'heavy')]:
                    page.evaluate(f"__weatherFrame({hour},'{condition}')")
                    page.screenshot(path=str(dest/f"phase2-{label}.jpg"),type="jpeg",quality=91,timeout=30000)
            if not legacy and not fail:
                verify_hotfix(page)
                verify_sleep(page)
                verify_report(page)
                samples=page.evaluate("__daylightProof()")
                assert samples[0]["phases"]=={"sunrise":1800,"day":600},samples
                assert samples[1]["phases"]=={"day":2400},samples
                assert all(not any(v[k] for k in ["maxAlive","maxVisible","maxShots","maxWind","maxTraps","damage"]) for v in samples),samples
                assert not page.locator("#fps,#fpsBadge").count()
                print("PASS 120 seconds from sunrise + 120 seconds daytime, all outdoor infected and attacks zero",samples,flush=True)
                dest=os.environ.get("DZ_DAYLIGHT_SHOTS")
                proofs=[]
                for phase in ["sunrise","sunset","night"]:
                    info=page.evaluate(f"__daylightScene('{phase}')")
                    assert info["phase"]==phase,info
                    assert (info["alive"]==0 and info["hp"]==100) if phase=="sunrise" else (info["alive"]>0 and info["hp"]==100),info  # night infected are blind: a silent player takes no damage
                    proofs.append(info)
                    if dest:
                        Path(dest).mkdir(parents=True,exist_ok=True)
                        page.screenshot(path=str(Path(dest)/f"dz59-{phase}.jpg"),type="jpeg",quality=83,timeout=30000)
                assert all(abs(v["x"]-proofs[0]["x"])<.01 and abs(v["z"]-proofs[0]["z"])<.01 and abs(v["yaw"]-proofs[0]["yaw"])<.01 for v in proofs),proofs
                print("PASS same-location sunrise, dusk emergence and blind night infected",proofs,flush=True)
                health_dest=os.environ.get("DZ_HEALTH_SHOTS")
                if health_dest:Path(health_dest).mkdir(parents=True,exist_ok=True)
                for action,expected in [("start",88),("pause",88),("wait",88),("pause",88),("heal",98),("bag",98)]:
                    info=page.evaluate(f"__healthProof('{action}')")
                    assert info["hp"]==expected and info["text"]==str(expected),info
                    if action=="bag":assert info["bag"]=="98%",info
                    if health_dest and action in ["start","wait","heal","bag"]:
                        page.screenshot(path=str(Path(health_dest)/f"dz60-hp-{action}.jpg"),type="jpeg",quality=83,timeout=30000)
                restart=page.evaluate("__healthProof('restart')")
                assert restart=={"first":86,"second":74,"waiting":74,"healed":75},restart
                barrel=page.evaluate("__healthProof('barrel')")
                assert barrel=={"before":75,"hit":58,"waiting":58,"healed":68},barrel
                kill=page.evaluate("__healthProof('kill')")
                assert kill=={"before":68,"after":68},kill
                ranked=page.evaluate("__healthProof('ranked-kill')")
                assert ranked=={"before":68,"after":68,"armor":20},ranked
                fraction=page.evaluate("__healthProof('fraction')")
                assert fraction=={"hp":.25,"text":"1","bag":"1%"},fraction
                report=page.evaluate("__healthProof('report')")
                assert report["health"]==1 and "HP 1%" in report["text"] and "HP 1%" in report["share"],report
                if health_dest:page.screenshot(path=str(Path(health_dest)/"dz60-hp-report.jpg"),type="jpeg",quality=83,timeout=30000)
                print("PASS 8s post-hit wait, +10 HP in next 10s, pause, new-hit restart, integer HUD/bag/report",restart,fraction,report["text"],flush=True)
                for name in ["school","panchayat","big-house"]:
                    entered=page.evaluate(f"__buildingProof('{name}','setup')")
                    assert entered["entered"] and entered["alive"]==1,entered
                    climbs=page.evaluate(f"__buildingProof('{name}','stairs')")
                    assert len(climbs)==2 and all(c["up"] for c in climbs) and climbs[-1]["height"]==5.7 and climbs[-1]["dogClimbed"],climbs
                    saved=page.evaluate(f"__buildingProof('{name}','save')")
                    assert saved=={"floor":2,"height":5.7,"unchanged":True,"savedFloor":2,"expected":2},saved
                    down=page.evaluate(f"__buildingProof('{name}','descent')")
                    assert down["exit"] and down["reached"][-1]["height"]==0,down
                entered=page.evaluate("__buildingProof('medical-store','setup')")
                assert entered["entered"] and entered["alive"]==1,entered
                inside=page.evaluate("__buildingProof('medical-store','indoor')")
                assert inside["reached"] and inside["hp"]<100 and inside["contained"],inside
                escape=page.evaluate("__buildingProof('medical-store','escape')")
                assert escape["exit"] and escape["outside"] and escape["before"]==escape["after"] and escape["contained"] and escape["outdoors"]==0,escape
                entered=page.evaluate("__buildingProof('medical-store','sunrise-setup')")
                assert entered["entered"] and entered["alive"]==1,entered
                dawn=page.evaluate("__buildingProof('medical-store','indoor')")
                assert dawn["reached"] and dawn["hp"]<100 and dawn["contained"],dawn
                dawn_escape=page.evaluate("__buildingProof('medical-store','escape')")
                assert dawn_escape["exit"] and dawn_escape["before"]==dawn_escape["after"] and dawn_escape["contained"] and dawn_escape["outdoors"]==0,dawn_escape
                print("PASS three real building stair routes, Kuttan climbs with the player, saved floors and indoor-only sunrise/day attacks",inside,escape,dawn_escape,flush=True)
                proof_dir=os.environ.get("DZ_STEALTH_SHOTS")
                for kind in ["sunset","quiet","suspicious","alert","glass"]:
                    result=page.evaluate(f"__stealthScene('{kind}')")
                    assert result["hp"]==100,result
                    if kind=="sunset":assert result["phase"]=="sunset",result
                    elif kind=="quiet":assert result["state"]=="unaware" and not result["sign"],result
                    elif kind=="glass":assert result["ring"]=="glass" and result["focus"]==-145,result
                    elif kind=="alert":assert result["state"]=="unaware" and not result["sign"],result  # torchlight is blind now
                    else:
                        assert result["state"]==kind and result["sign"],result
                        if kind=="suspicious":assert result["ring"]=="stone" and result["focus"]==-139,result
                    print("PASS dz63",kind,result,flush=True)
                    if proof_dir and kind!="quiet":
                        page.screenshot(path=str(Path(proof_dir)/f"dz63-{kind}.jpg"),type="jpeg",quality=92)
                page.evaluate("window.__freeze=false")
            audit=page.evaluate("window.gpuAudit")
            surfaces=[s for s in audit["programs"] if s["surface"]]
            graphics=page.evaluate("__dzGraphics()")
            assert surfaces,tag
            assert graphics["compatibility"]==(legacy or fail),(tag,graphics)
            assert all(s["fragmentSamplers"]<=16 for s in surfaces),(tag,surfaces)
            if not fail:
                assert all(s["ok"] for s in audit["programs"]),(tag,audit)
                assert not graphics["shaderErrors"] and not logs,(tag,graphics,logs)
            if not legacy and not fail:
                assert max(s["fragmentSamplers"] for s in surfaces)==7,(tag,surfaces)
            assert not errors and not bad,(tag,errors,bad)
            print("PASS",tag,"pixel differences",film["different"],world["different"],zombie["different"],
                  "surface samplers",max(s["fragmentSamplers"] for s in surfaces),flush=True)
            context.close()
        browser.close()
    server.shutdown()
if __name__=="__main__":
    run()
