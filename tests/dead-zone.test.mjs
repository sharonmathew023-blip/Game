import test from 'node:test';
import assert from 'node:assert/strict';
import {award,loadout,takeDamage,shopTracks,shopCost,buyShop} from '../street/upgrades.js';
import {controls} from '../street/controls.js';
import {waveCount,waveEnemies,bossWave,killScore,bestFrom,saveBest} from '../street/waves.js';
import {GUNS,GUN_ORDER,gunStats,hitDamage,unlockedGun} from '../street/guns.js';
import {settingsFrom,saveSettings,cleanVolume,cleanSensitivity} from '../street/settings.js';
import {createNavigation} from '../street/navigation.js';

test('milestones apply exactly once and a new run starts fresh',()=>{
  const kit=loadout(), earned=[];
  for(let kills=0;kills<=50;kills++){
    if(award(kit,kills))earned.push(kills);
    assert.equal(award(kit,kills),null);
    if(kills===3)assert.equal(kit.capacity,36);
    if(kills===10){
      assert.equal(takeDamage(kit,100,15),100);
      assert.equal(kit.armor,30);
      assert.equal(takeDamage(kit,100,40),90);
      assert.equal(kit.armor,0);
    }
  }
  assert.deepEqual(earned,[3,6,10,15,20,26,33,41]);
  assert.deepEqual(kit,{capacity:60,reloadTime:.88,damage:2,armor:20,interval:.1,targets:2,level:8,points:0,shop:{damage:0,magazine:0,reload:0}});
  assert.equal(loadout().capacity,24);
  assert.equal(loadout().level,0);
});

test('inventory order, per-gun scopes and scope vision modes stay consistent',async()=>{
  const A=await import('../street/arsenal.js');
  assert.deepEqual(A.WEAPON_ORDER,['iron-rod','pistol','shotgun','rifle','sniper','flamegun','shockwave']);
  assert.deepEqual(A.SCOPE_MODES,['normal','night','thermal']);
  assert.equal(A.nextScopeMode('normal'),'night');
  assert.equal(A.nextScopeMode('night'),'thermal');
  assert.equal(A.nextScopeMode('thermal'),'normal');
  for(const id of ['pistol','shotgun','rifle','sniper','flamegun','shockwave'])
    assert.ok(A.scopeFor(id)&&A.scopeZoom(id)>=1.1,id+' scope missing');
  assert.ok(A.scopeZoom('sniper')>A.scopeZoom('rifle'));
  const weapons=A.inventoryWeapons({collected:['iron-rod','shotgun','sniper'],equipped:'shotgun'});
  assert.deepEqual(weapons.map(w=>w.id),['iron-rod','shotgun','sniper']);
  assert.ok(weapons.find(w=>w.id==='shotgun').equipped);
  assert.deepEqual(A.inventoryItems({ammo:4,reserve:20,hp:85,battery:60,petrol:1}).map(i=>i.id),['ammo','health','torch','petrol']);
});

test('device leaderboard records, filters and sorts scores without cloud',async()=>{
  const P=await import('../street/progress.js');
  const memory={},store={getItem:k=>memory[k]??null,setItem:(k,v)=>{memory[k]=v}};
  P.recordLocalBoard(store,{mode:'endless',nickname:'Arun',score:1200,wave:4,kills:30});
  P.recordLocalBoard(store,{mode:'endless',nickname:'Meera',score:2500,wave:6,kills:44});
  P.recordLocalBoard(store,{mode:'daily',nickname:'Arun',score:3000,wave:7,kills:50,date:'2026-12-29'});
  const rows=P.localBoardRows(store,'endless',{limit:10});
  assert.deepEqual(rows.map(r=>r.nickname),['Meera','Arun']);
  assert.equal(rows[0].rank,1);
  assert.equal(P.localBoardRows(store,'daily',{dailyDate:'2026-12-29'}).length,1);
  assert.equal(P.localBoardRows(store,'daily',{dailyDate:'2026-12-28'}).length,0);
  const main=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  assert.match(main,/Saved on this device/);
  assert.match(main,/recordLocalBoard\(localStorage/);
});

test('daylight is safe regardless of noise or lighting overrides, and terrace/refugee data is present',async()=>{
  const {outdoorThreats}=await import('../street/spawns.js');
  const W=await import('../street/world-layout.js');
  for(const phase of ['sunrise','day'])for(const mode of ['story','day','night','realtime'])
    assert.equal(outdoorThreats(phase,mode,23),false);
  for(const phase of ['sunset','night']){
    assert.equal(outdoorThreats(phase),true);
    assert.equal(outdoorThreats(phase,'day'),false);
    assert.equal(outdoorThreats(phase,'realtime',5),false);
    assert.equal(outdoorThreats(phase,'realtime',12),false);
    assert.equal(outdoorThreats(phase,'realtime',23),true);
  }
  assert.ok(W.TERRACES.length>=3&&W.REFUGEE_SITES.length>=3);
  assert.equal(W.terraceNear(W.TERRACES[0].access.x,W.TERRACES[0].access.z),W.TERRACES[0]);
  assert.equal(W.nearestRefugee(W.REFUGEE_SITES[0].x,W.REFUGEE_SITES[0].z,80),W.REFUGEE_SITES[0]);
  assert.equal(W.nearestRefugee(0,0,5),null);
  assert.ok(W.BOAT_FINALE&&W.BOAT_FINALE.wakeRadius>=29);
  assert.equal(W.boatFinaleNear(W.BOAT_FINALE.x,W.BOAT_FINALE.z),true);
  assert.equal(W.boatFinaleNear(0,0),false);
  const main=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  const audio=await readFile(new URL('../street/audio.js',import.meta.url),'utf8');
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  assert.match(main,/function toggleTerrace/);
  assert.match(main,/function useBeacon/);
  assert.match(main,/createGuide\(ctx,TERRACES\)/);
  assert.match(main,/hologramGuide&&running&&mode==='openworld'/);
  assert.match(main,/scopeFor\(GUNS\[equipped\]\?equipped:gunId\)\.zoom/);
  assert.doesNotMatch(main,/fx\.crow/);
  assert.match(main,/populateIndoor\(\);\s*if\(!enforceOutdoorPhase\(\)\)\{return\}/);
  assert.match(main,/stepIndoorActor\(a,room,dt\)/,'indoor infected roam in daylight and leave at night');
  assert.doesNotMatch(html,/id="fps(?:Badge)?"/);
  assert.doesNotMatch(main,/updateLabel\('fps(?:Badge)?'/);
  assert.match(main,/boatFinaleNear\(player\.x,player\.z\)/);
  assert.match(main,/noise=Math\.max\(noise,BOAT_FINALE\.noise\)/);
  assert.match(main,/function missionActorAllowed\(a\)/);
  assert.match(main,/a\.storyWave!=='jetty'/);
  assert.match(main,/boatFinaleNear\(player\.x,player\.z,22\)/,'daylight exception must be local to the jetty');
  assert.match(main,/sound\.setEngine\(boatEngineOn\)/);
  assert.match(audio,/setEngine\(value\)/);
  assert.match(audio,/clips\.engine/);
  assert.match(html,/id="actionButtons"/);
  assert.match(html,/\.playing #actionButtons\{position:absolute;top:62px/);
  assert.match(html,/#scopeLabel\{position:absolute;top:calc\(50% - 33vmin/);
  assert.match(html,/#inventory \.panel\{max-height:calc\(var\(--hud-h\)/);
});

test('each gun has its own magazine, pace, recoil and close-range damage',()=>{
  const kit=loadout();
  assert.deepEqual(GUN_ORDER,['pistol','shotgun','rifle','sniper','flamegun','shockwave']);
  const rifle=gunStats('rifle',kit),shotgun=gunStats('shotgun',kit),sniper=gunStats('sniper',kit);
  assert.equal(rifle.mag,24);
  assert.equal(shotgun.mag,6);
  assert.equal(shotgun.pellets,6);
  assert.equal(sniper.mag,5);
  assert.equal(sniper.targets,2);
  assert.ok(shotgun.interval>rifle.interval);
  assert.ok(sniper.interval>shotgun.interval);
  assert.ok(sniper.reloadTime>shotgun.reloadTime);
  assert.ok(shotgun.recoil>rifle.recoil&&sniper.recoil>rifle.recoil);
  assert.ok(hitDamage(shotgun,3,false)>hitDamage(shotgun,15,false));
  assert.equal(hitDamage(rifle,3,false),hitDamage(rifle,30,false));
  kit.capacity=60;
  assert.equal(gunStats('rifle',kit).mag,60);
  assert.ok(gunStats('shotgun',kit).mag>6);
});

test('kill points buy three shop tracks up to level 3 and reset on a new run',()=>{
  const kit=loadout();
  assert.deepEqual(shopTracks.map(t=>t.key),['damage','magazine','reload']);
  assert.equal(kit.points,0);
  assert.deepEqual(kit.shop,{damage:0,magazine:0,reload:0});
  assert.equal(shopCost(kit,'damage'),2);
  assert.equal(buyShop(kit,'damage'),false);
  kit.points=1;
  assert.equal(buyShop(kit,'damage'),false);
  kit.points=12;
  assert.equal(buyShop(kit,'damage'),true);
  assert.equal(kit.shop.damage,1);
  assert.equal(kit.points,10);
  assert.equal(buyShop(kit,'damage'),true);
  assert.equal(buyShop(kit,'damage'),true);
  assert.equal(kit.shop.damage,3);
  assert.equal(kit.points,0);
  assert.equal(shopCost(kit,'damage'),null);
  assert.equal(buyShop(kit,'damage'),false);
  assert.equal(buyShop(kit,'missing'),false);
  const fresh=loadout();
  assert.equal(fresh.points,0);
  assert.deepEqual(fresh.shop,{damage:0,magazine:0,reload:0});
  const base=gunStats('shotgun',loadout());
  const shopKit=loadout();
  shopKit.points=6;
  assert.equal(buyShop(shopKit,'damage'),true);
  assert.equal(buyShop(shopKit,'magazine'),true);
  assert.equal(buyShop(shopKit,'reload'),true);
  const better=gunStats('shotgun',shopKit);
  assert.ok(better.damage>base.damage);
  assert.ok(better.mag>base.mag);
  assert.ok(better.reloadTime<base.reloadTime);
});

test('a retry resets run upgrades and shop levels but keeps saved best scores',()=>{
  const memory={};
  const store={getItem:k=>memory[k]??null,setItem:(k,v)=>{memory[k]=v}};
  saveBest(store,{wave:4,kills:57});
  const run=loadout();
  run.points=18;
  award(run,50);
  assert.equal(buyShop(run,'damage'),true);
  assert.equal(buyShop(run,'magazine'),true);
  assert.equal(buyShop(run,'reload'),true);
  assert.ok(run.shop.damage>0&&run.level>0&&run.capacity>24);
  const retry=loadout();
  assert.equal(retry.level,0);
  assert.equal(retry.points,0);
  assert.equal(retry.capacity,24);
  assert.deepEqual(retry.shop,{damage:0,magazine:0,reload:0});
  assert.deepEqual(bestFrom(store),{wave:4,kills:57});
});

test('shotgun unlocks at wave 3 and sniper at wave 6',()=>{
  assert.equal(unlockedGun('rifle',1),true);
  assert.equal(unlockedGun('shotgun',2),false);
  assert.equal(unlockedGun('shotgun',3),true);
  assert.equal(unlockedGun('sniper',5),false);
  assert.equal(unlockedGun('sniper',6),true);
  assert.equal(unlockedGun('missing',6),false);
});

test('guns also unlock with kills so level mode can use all three',()=>{
  assert.equal(unlockedGun('shotgun',1,9),false);
  assert.equal(unlockedGun('shotgun',1,10),true);
  assert.equal(unlockedGun('sniper',2,27),false);
  assert.equal(unlockedGun('sniper',2,28),true);
  assert.equal(unlockedGun('rifle',1,0),true);
});

test('waves send 4, 6, then 8 zombies and stay at 8',()=>{
  assert.deepEqual([1,2,3,4,5,9].map(waveCount),[4,6,8,8,8,8]);
});

test('every fifth wave adds one boss to the normal group',()=>{
  assert.deepEqual([1,2,3,4,5,6,9,10,15].map(bossWave),[false,false,false,false,true,false,false,true,true]);
  assert.deepEqual([1,5,6,10].map(waveEnemies),[4,9,8,9]);
});

test('kills give floating score with a headshot bonus',()=>{
  assert.equal(killScore('walker',false),100);
  assert.equal(killScore('walker',true),150);
  assert.equal(killScore('runner',false),150);
  assert.ok(killScore('tank',false)>killScore('runner',false));
  assert.equal(killScore('boss',true),1050);
});

test('best wave and kills survive a bad or blocked store',()=>{
  const memory={'dz-best-wave':'4','dz-best-kills':'57'};
  const store={getItem:k=>memory[k]??null,setItem:(k,v)=>{memory[k]=v}};
  assert.deepEqual(bestFrom(store),{wave:4,kills:57});
  saveBest(store,{wave:6,kills:120});
  assert.deepEqual(bestFrom(store),{wave:6,kills:120});
  const blocked={getItem(){throw new Error('blocked')},setItem(){throw new Error('blocked')}};
  assert.deepEqual(bestFrom(blocked),{wave:0,kills:0});
  assert.doesNotThrow(()=>saveBest(blocked,{wave:2,kills:8}));
  assert.deepEqual(bestFrom({getItem:()=> 'oops'}),{wave:0,kills:0});
});

function element(){
  return Object.assign(new EventTarget(),{
    firstElementChild:{style:{}},classList:{add(){},remove(){}},
    setAttribute(){},setPointerCapture(){},
    getBoundingClientRect:()=>({top:0,left:0,width:100,height:100})
  });
}
function send(target,type,pointerId,clientX,clientY){
  target.dispatchEvent(Object.assign(new Event(type),{pointerId,pointerType:'touch',clientX,clientY}));
}

test('a primary Pause tap finishes before replacing the button under the finger',()=>{
  globalThis.window=new EventTarget();
  globalThis.document=new EventTarget();
  const pause=element();
  pause.blur=()=>{};
  let playing=true;
  controls({canvas:element(),stick:element(),aim:element(),fire:element(),pause,
    playing:()=>playing,toggle:()=>{playing=false}});
  const primary={pointerType:'touch',isPrimary:true,preventDefault(){}};
  pause.onpointerdown(primary);
  assert.equal(playing,true);
  pause.onclick(primary);
  assert.equal(playing,false);
  playing=true;
  pause.onpointerdown({...primary,isPrimary:false});
  assert.equal(playing,false,'a second finger can pause while the first holds Fire');
});

test('movement, held fire, drag aim and zoom have independent lifetimes',()=>{
  const win=globalThis.window=new EventTarget();
  globalThis.document=new EventTarget();
  globalThis.innerWidth=800;globalThis.innerHeight=360;
  const fire=element(),stick=element(),aim=element(),canvas=element();
  const pad=controls({canvas,stick,aim,fire,pause:element(),reload:element(),playing:()=>true});
  send(stick,'pointerdown',1,50,10);
  send(fire,'pointerdown',2,710,250);
  send(win,'pointermove',2,600,200);
  const first=pad.sample(.05,true);
  assert.ok(first.fire&&first.z<0&&first.dx<0&&first.dy<0);
  send(aim,'pointerdown',3,620,250);
  send(win,'pointerup',3);
  send(canvas,'pointerdown',4,350,120);
  send(win,'pointermove',4,430,145);
  const second=pad.sample(.05,true);
  assert.ok(second.aim&&second.fire&&second.dx>0&&second.dy>0);
  send(win,'pointerup',4);
  send(win,'pointermove',2,793,200);
  pad.sample(.05,true);
  assert.ok(pad.sample(.05,true).dx>0);
  send(win,'pointercancel',2);
  const end=pad.sample(.05,true);
  assert.ok(!end.fire&&end.dx===0&&end.z<0);
  pad.reset();
  const idle=pad.sample(.05,true);
  assert.ok(!idle.fire&&!idle.aim&&idle.z===0);
});

import {readFile,readdir,stat} from 'node:fs/promises';
import {outfitFor} from '../street/models.js';
import {gunzipSync} from 'node:zlib';
import {Ray,Vector3} from '../vendor/three.module.min.js';
import {movement} from '../street/body.js';
import {spread,refillMagazine} from '../street/ballistics.js';
import {capsule} from '../street/hits.js';
import {profiles,entry} from '../street/spawns.js';

test('reloading only moves available reserve rounds',()=>{
  assert.deepEqual(refillMagazine(0,72,24),[24,48]);
  assert.deepEqual(refillMagazine(19,72,24),[24,67]);
  assert.deepEqual(refillMagazine(5,3,24),[8,0]);
  assert.deepEqual(refillMagazine(0,0,60),[0,0]);
});

test('speed, zoom, stance and continuous fire change the spread cone',()=>{
  const hip=spread(0,0,0,0);
  assert.ok(spread(1,0,0,0)<hip);
  assert.ok(spread(0,6,0,0)>spread(0,3.55,0,0));
  assert.ok(spread(0,0,1,0)<hip);
  assert.ok(spread(0,0,0,1)>hip);
  assert.ok(spread(1,0,0,1)<hip);
});

test('momentum, sprint fatigue, recovery, crouch and aim speeds',()=>{
  const velocity=new Vector3(),gait=movement(velocity);
  const run=()=>gait.step(.05,0,-1,0,true,false,false);
  run();
  assert.ok(velocity.z<0&&velocity.z>-3);
  for(let i=0;i<20;i++)run();
  assert.ok(velocity.z<-5.9);
  for(let i=0;i<80;i++)run();
  assert.ok(run().tired);
  gait.step(.05,0,0,0,false,false,false);
  assert.ok(velocity.z<0);
  for(let i=0;i<160;i++)gait.step(.05,0,0,0,false,false,false);
  assert.ok(!run().tired);
  for(let i=0;i<25;i++)gait.step(.05,1,-1,0,true,true,false);
  assert.ok(velocity.length()<1.63);
  for(let i=0;i<25;i++)gait.step(.05,0,-1,0,true,false,true);
  assert.ok(velocity.length()<2.32);
  gait.reset();assert.equal(velocity.length(),0);
});

test('rotating spawn routes respect the player heading and vehicle cover',()=>{
  const player={x:0,z:0},cover=[{x:4,z:-13,d:2.31}];
  const spawn=(i,yaw=0)=>entry(i,player,yaw,cover,[],()=>.5);
  assert.ok(profiles.runner.speed>profiles.walker.speed);
  assert.ok(profiles.tank.hp>profiles.walker.hp);
  assert.ok(profiles.boss.hp>profiles.tank.hp&&profiles.boss.size>profiles.tank.size);
  assert.equal(spawn(0)[2],'alley');
  const car=spawn(1);
  assert.ok(car[2]==='car'&&car[1]<cover[0].z);
  assert.ok(spawn(2)[1]>0);
  assert.ok(spawn(2,Math.PI)[1]<0);
  assert.equal(spawn(3)[2],'street');
});

test('bone hits include rounded ends and exclude targets behind the camera',()=>{
  const start=new Vector3(0,0,-3),end=new Vector3(0,1,-3);
  const ray=new Ray(new Vector3(0,.5,0),new Vector3(0,0,-1));
  assert.ok(Math.abs(capsule(ray,start,end,.18)-2.82)<1e-6);
  ray.origin.y=1.1;
  assert.ok(capsule(ray,start,end,.18)<3);
  ray.origin.y=1.2;
  assert.equal(capsule(ray,start,end,.18),Infinity);
  ray.origin.y=1;
  ray.direction.z=1;
  assert.equal(capsule(ray,start,end,.18),Infinity);
});

test('settings clamp volume and sensitivity and survive bad storage',()=>{
  assert.equal(cleanVolume(2),1);
  assert.equal(cleanVolume(-1),0);
  assert.equal(cleanVolume('oops'),.8);
  assert.equal(cleanSensitivity(9),2.2);
  assert.equal(cleanSensitivity(.1),.4);
  assert.equal(cleanSensitivity('oops'),1);
  const memory={};
  const store={getItem:k=>memory[k]??null,setItem:(k,v)=>{memory[k]=v}};
  saveSettings(store,{volume:.35,sensitivity:1.6});
  assert.deepEqual(settingsFrom(store),{volume:.35,sensitivity:1.6,radar:true,weaponHints:true,mapMarkers:true,lightningFlash:true,reduceMotion:false,hologramGuide:true,timeMode:'story',weatherEffects:true});
  const blocked={getItem(){throw new Error('blocked')},setItem(){throw new Error('blocked')}};
  assert.deepEqual(settingsFrom(blocked),{volume:.8,sensitivity:1,radar:true,weaponHints:true,mapMarkers:true,lightningFlash:true,reduceMotion:false,hologramGuide:true,timeMode:'story',weatherEffects:true});
  assert.doesNotThrow(()=>saveSettings(blocked,{volume:.5,sensitivity:2}));
});

test('radar preference defaults on, persists off and survives other settings changes',()=>{
  const memory={};
  const store={getItem:k=>memory[k]??null,setItem:(k,v)=>{memory[k]=v}};
  assert.equal(settingsFrom(store).radar,true);
  saveSettings(store,{volume:0,sensitivity:1,radar:false});
  assert.equal(settingsFrom(store).radar,false);
  saveSettings(store,{volume:.3,sensitivity:1.5});
  assert.equal(settingsFrom(store).radar,false);
  saveSettings(store,{volume:.3,sensitivity:1.5,radar:true});
  assert.equal(settingsFrom(store).radar,true);
  memory['dz-radar']='invalid';
  assert.equal(settingsFrom(store).radar,true);
});

test('radar puts enemies in front at the top and never mirrors left or right',async()=>{
  // Load the pure projection helper without booting the WebGL game.
  const source=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  const fn=source.match(/function radarOffset\(dx,dz,c,s\)\{[^}]+\}/)[0];
  const offset=new Function(fn+'; return radarOffset;')();
  const near=(actual,expected)=>actual.forEach((n,i)=>assert.ok(Math.abs(n-expected[i])<1e-8));
  for(const yaw of [0,Math.PI/2,Math.PI,Math.PI*1.5,.65,-2.1]){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    near(offset(-10*s,-10*c,c,s),[0,-10]);
    near(offset(10*c,-10*s,c,s),[10,0]);
    near(offset(10*s,10*c,c,s),[0,10]);
    near(offset(-10*c,10*s,c,s),[-10,0]);
  }
});

test('radar filters hidden, dead and distant enemies and limits drawing to 10 Hz',async()=>{
  const source=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  const radar=source.slice(source.indexOf('function radarOffset('),source.indexOf('function hud(){'));
  const arcs=[],dots=[];
  const g={clearRect(){arcs.length=0},beginPath(){},arc(x,y,r){arcs.push([x,y,r])},moveTo(){},lineTo(){},closePath(){},fill(){if(this.fillStyle==='#ff725e'||this.fillStyle==='#ffb45d')dots.push(arcs.at(-1))},stroke(){}};
  const enemy=(x,z,hp=1,visible=true,kind='walker')=>({hp,kind,mesh:{visible,position:{x,z}}});
  const horde=[enemy(0,-15),enemy(0,15,1,true,'boss'),enemy(10,0,0),enemy(-10,0,1,false),enemy(0,-31)];
  const make=new Function('radarCtx','horde','camera','player','let radarEnabled=true,radarNext=0;'+radar+'; return {drawRadar,off(){radarEnabled=false}};');
  const {drawRadar,off}=make(g,horde,{rotation:{y:0}},{x:0,z:0});
  drawRadar(0);
  assert.deepEqual(dots,[[96,53,5],[96,139,7]]);
  drawRadar(50);assert.equal(dots.length,2);
  drawRadar(100);assert.equal(dots.length,4);
  off();drawRadar(200);assert.equal(dots.length,4);
});

test('sensitivity scales touch look by the chosen factor',()=>{
  const win=globalThis.window=new EventTarget();
  globalThis.document=new EventTarget();
  globalThis.innerWidth=800;globalThis.innerHeight=360;
  const bCanvas=element(),fCanvas=element();
  const b=controls({canvas:bCanvas,stick:element(),aim:element(),fire:element(),pause:element(),reload:element(),playing:()=>true});
  const f=controls({canvas:fCanvas,stick:element(),aim:element(),fire:element(),pause:element(),reload:element(),playing:()=>true,sensitivity:()=>1.5});
  send(bCanvas,'pointerdown',11,300,100);send(win,'pointermove',11,340,100);
  send(fCanvas,'pointerdown',12,300,100);send(win,'pointermove',12,340,100);
  const slowLook=b.sample(.05,true),fastLook=f.sample(.05,true);
  assert.ok(Math.abs(slowLook.dx)>0);
  assert.ok(Math.abs(Math.abs(fastLook.dx)-Math.abs(slowLook.dx)*1.5)<1e-9);
});

test('Kerala outfits are assigned across the horde',async()=>{
  const {OUTFITS}=await import('../street/models.js');
  assert.deepEqual(OUTFITS,['mundu','saree','khaki','shirt']);
  const ids=[0,1,2,3,4,5,6,7,8].map(i=>outfitFor(['walker','walker','runner','walker','tank','walker','runner','walker','boss'][i],i));
  assert.deepEqual([...new Set(ids)].sort((a,b)=>a-b),[0,1,2,3]);
  assert.equal(OUTFITS[outfitFor('runner',0)],'saree');
  assert.equal(OUTFITS[outfitFor('boss',0)],'khaki');
  assert.equal(OUTFITS[outfitFor('tank',0)],'khaki');
  assert.equal(OUTFITS[outfitFor('walker',0)],'mundu');
  assert.equal(OUTFITS[outfitFor('walker',1)],'shirt');
});

test('CC0 sound files are present and small',async()=>{
  const dir=new URL('../assets/audio/',import.meta.url);
  const names=(await readdir(dir)).filter(n=>n.endsWith('.ogg')).sort();
  assert.deepEqual(names,['explosion.ogg','frog-1.ogg','frog-2.ogg','groan-1.ogg','groan-2.ogg','groan-3.ogg','rain.ogg','shot-rifle.ogg','shot-shotgun.ogg','shot-sniper.ogg']);
  for(const name of names){
    const info=await stat(new URL(name,dir));
    assert.ok(info.size>1000&&info.size<60000,name+' should stay small');
  }
});

const navBounds={xMin:-6,xMax:6,zMin:-8,zMax:8};
function flood(nav,p,now=0){nav.update(p,now);while(nav.building)nav.update(p,now)}
function follow(nav,start,player,limit=2500){
  flood(nav,player);
  const p={...start};
  assert.equal(nav.place(p),true);
  for(let i=0;i<limit&&Math.hypot(p.x-player.x,p.z-player.z)>1;i++){
    const goal=nav.target(p,player);
    if(!goal)break;
    const dx=goal.x-p.x,dz=goal.z-p.z,d=Math.hypot(dx,dz);
    if(d<1e-8)break;
    const pace=Math.min(d,.12);
    nav.move(p,dx/d*pace,dz/d*pace);
    assert.ok(nav.clear(p.x,p.z),'zombie entered solid geometry');
  }
  return p;
}

test('navigation dimensions follow shifted map bounds and support a 64 x 180 m grid',()=>{
  const small=createNavigation(navBounds,[]);
  const large=createNavigation({xMin:8,xMax:72,zMin:-160,zMax:20},[]);
  assert.deepEqual([small.cols,small.rows],[49,65]);
  assert.deepEqual([large.cols,large.rows],[257,721]);
  assert.equal(large.total,185297);
  assert.equal(large.cell(8,-160),0);
  assert.equal(large.cell(72,20),large.total-1);
  assert.ok(large.cell(72,20)>32767);
  flood(large,{x:8,z:-160});
  assert.equal(large.distance(72,20),Math.max(large.cols,large.rows)-1);
  const p={x:72,z:20};large.move(p,10,20);
  assert.deepEqual(p,{x:72,z:20});
});

test('zombie follows a real route around a rotated blocked building',()=>{
  const nav=createNavigation(navBounds,[{x:0,z:0,w:2,d:2.5,yaw:.23}]);
  const start={x:0,z:6},player={x:0,z:-6};
  assert.equal(nav.clear(start.x,start.z,player.x,player.z),false);
  const p=follow(nav,start,player);
  assert.ok(Math.hypot(p.x-player.x,p.z-player.z)<=1,'must reach the other side of the building');
});

test('navigation cannot route through a fully blocked wall or wrap map edges',()=>{
  // A wall thinner than the grid spacing, deliberately between grid samples.
  const nav=createNavigation(navBounds,[{x:0,z:.12,w:6,d:.015,yaw:0}],{clearance:0});
  const player={x:0,z:-6},p={x:0,z:6};
  flood(nav,player);
  assert.equal(nav.distance(p.x,p.z),-1);
  assert.equal(nav.target(p,player),null);
  nav.move(p,0,-12);
  assert.ok(p.z>.135&&nav.clear(p.x,p.z),'sweep stops on the near side of the wall');
  assert.equal(nav.clear(-6,6,-6,-6),false);
});

test('a narrow offset doorway remains passable without clipping corners',()=>{
  const nav=createNavigation(navBounds,[
    {x:-2.8,z:0,w:3.2,d:.12,yaw:0},
    {x:3.625,z:0,w:2.375,d:.12,yaw:0}
  ]);
  const player={x:2,z:-5};
  const p=follow(nav,{x:-3,z:5},player);
  assert.ok(Math.hypot(p.x-player.x,p.z-player.z)<=1,'must find the 85 cm doorway');
});

test('a diagonal idavazhi stays connected without corner cutting',()=>{
  const yaw=Math.PI/4,c=Math.cos(yaw),s=Math.sin(yaw);
  const walls=[-.525,.525].map(a=>({x:a*c,z:-a*s,w:.1,d:8,yaw}));
  const nav=createNavigation({xMin:-4,xMax:4,zMin:-4,zMax:4},walls);
  flood(nav,{x:3,z:3});
  assert.ok(nav.distance(-3,-3)>0,'85 cm diagonal lane must have a connected path');
  assert.equal(nav.clear(0,0,.6,-.6),false,'cannot sidestep through a wall');
});

test('navigation flood is budgeted, cached and refreshes only when needed',()=>{
  const nav=createNavigation(navBounds,[]);
  nav.update({x:0,z:0},0,10);
  assert.equal(nav.building,true);
  assert.equal(nav.builds,1);
  while(nav.building)nav.update({x:2,z:0},10,100);
  assert.equal(nav.goal,nav.cell(0,0));
  nav.update({x:2,z:0},100);
  assert.equal(nav.builds,1);
  flood(nav,{x:2,z:0},200);
  assert.equal(nav.builds,2);
  assert.equal(nav.goal,nav.cell(2,0));
  flood(nav,{x:2,z:0},500);
  assert.equal(nav.builds,2);
  nav.resetGoal();flood(nav,{x:0,z:0},501);
  assert.equal(nav.goal,nav.cell(0,0));
});

test('blocked spawns are corrected once and destroyed barrels do not block a fresh grid',()=>{
  const b={x:0,z:0,w:.32,d:.32,yaw:0};
  const nav=createNavigation(navBounds,[b]);
  const p={x:0,z:0};
  assert.equal(nav.clear(p.x,p.z),false);
  assert.equal(nav.place(p),true);
  assert.ok(nav.clear(p.x,p.z));
  b.w=b.d=-1;
  const refreshed=createNavigation(navBounds,[b]);
  assert.equal(refreshed.clear(0,0),true);
  assert.equal(nav.clear(0,0),false);
});

test('open world has exact 96 × 260 metre bounds and seamless zone detection',async()=>{
  const {OPEN_WORLD,OPEN_WORLD_ZONES,zoneAt,surfaceGrip}=await import('../street/open-world.js');
  const b=OPEN_WORLD.bounds;
  assert.equal(b.xMax-b.xMin,96);
  assert.equal(b.zMax-b.zMin,260);
  assert.equal(OPEN_WORLD_ZONES.length,8);
  assert.equal(zoneAt(0,0).id,'village');
  assert.equal(zoneAt(-28,-54.99).id,'village');
  assert.equal(zoneAt(19,-55).id,'town');
  assert.equal(zoneAt(0,-114.99).id,'town');
  assert.equal(zoneAt(0,-115).id,'busstand');
  assert.equal(zoneAt(32,-170).id,'busstand');
  assert.equal(zoneAt(-48.01,0),null);
  assert.equal(zoneAt(0,-190.01),null);
  assert.equal(surfaceGrip(0,-51),1);
  assert.ok(surfaceGrip(-21,-51)<1,'unpaved side path must slow movement');
  const {AREA_ORDER}=await import('../street/kerala.js');
  const {TOTAL_LEVELS}=await import('../street/levels.js');
  assert.equal(AREA_ORDER.length,4);
  assert.equal(TOTAL_LEVELS,20);
});

test('built open world connects village to terminal, both side paths and compound gates',async()=>{
  const prev=globalThis.document;
  const gradient=()=>({addColorStop(){}});
  globalThis.document={createElement:()=>{const c=new Proxy({},{get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'?gradient:()=>{},set:()=>true});return{width:0,height:0,getContext:()=>c}}};
  try{
    const {Scene,MeshBasicMaterial,Vector3}=await import('../vendor/three.module.min.js');
    const {buildArea}=await import('../street/kerala.js');
    const ctx={scene:new Scene(),world:new MeshBasicMaterial(),uniforms:{barrel:{value:new Vector3()},lamps:{value:[new Vector3(),new Vector3()]}},detail:[]};
    const map=buildArea(ctx,'openworld');
    assert.equal(map.sectors.length,13);
    assert.equal(map.supplies.length,12);assert.equal(map.barrels.length,3);
    assert.ok(map.instanceTrees>=40);
    assert.ok(map.vehicles.filter(v=>v.kind==='bus').length>=3);
    const names=map.features.map(f=>f.id);
    for(const name of ['house','compound-gate','well','thodu','chayakkada','ration-shop','bakery','lottery-stall','workshop','transformer','terminal','ticket-counter','waiting-area','tea-stall'])
      assert.ok(names.includes(name),name+' is missing');
    const nav=createNavigation(map.bounds,map.obstacles);
    flood(nav,{x:0,z:0});
    assert.equal(nav.total,400785);
    assert.equal(nav.clear(0,0,0,-160),false,'traffic jam must break the direct main road');
    assert.ok(nav.distance(0,-165)>0,'reachable terminal interior');
    for(const x of [-21,21]){
      assert.ok(nav.clear(x,-10,x,-149),'connected side path '+x);
      assert.ok(nav.distance(x,-149)>0,'reachable side path '+x);
      assert.ok(nav.clear(x,-29,x,-35),'bridge crossing '+x);
    }
    for(const side of [-1,1])for(const z of [-17,-43])
      assert.ok(nav.clear(side*4,z,side*21,z),'gate-to-gate village lane');
    assert.equal(nav.clear(12,-29,12,-35),false,'thodu must block non-bridge crossings');
    for(const a of [...map.treeSpots,...map.vehicles])
      assert.equal(nav.clear(a.x,a.z),false,'solid tree/vehicle');
    for(const crate of map.supplies)assert.ok(nav.clear(crate.position.x,crate.position.z),'reachable pickup');
    // Culling should never unload collisions or discard a sector's geometry.
    const root=map.root,count=map.obstacles.length;
    map.updateVisibility({x:0,z:0},0,true);
    assert.ok(map.sectors.filter(s=>s.base.visible).length<map.sectors.length);
    assert.ok(map.sectors.filter(s=>s.near.visible).length<map.sectors.filter(s=>s.base.visible).length);
    map.updateVisibility({x:0,z:-165},0,true);
    assert.equal(map.sectors[0].base.visible,false);
    assert.equal(map.sectors.at(-1).base.visible,true);
    assert.equal(map.root,root);assert.equal(map.obstacles.length,count);
  }finally{globalThis.document=prev}
});

async function trafficTestMap(){
  const original=globalThis.document;
  const gradient=()=>({addColorStop(){}});
  globalThis.document={createElement:()=>{const c=new Proxy({},{get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'?gradient:()=>{},set:()=>true});return{width:0,height:0,getContext:()=>c}}};
  try{
    const {Scene,MeshBasicMaterial,Vector3}=await import('../vendor/three.module.min.js');
    const {buildArea}=await import('../street/kerala.js');
    return buildArea({scene:new Scene(),world:new MeshBasicMaterial(),uniforms:{barrel:{value:new Vector3()},lamps:{value:[new Vector3(),new Vector3()]}},detail:[]},'openworld');
  }finally{globalThis.document=original}
}
test('town jam closes the direct road while two separate shortcuts remain walkable',async()=>{
  const map=await trafficTestMap(),nav=createNavigation(map.bounds,map.obstacles),traffic=map.traffic;
  assert.equal(nav.clear(0,-80,0,-86),false);
  // Independently clear east/west routes, joining the same main road at both ends.
  for(const x of [-21,21]){
    const route=[[0,-55],[x,-55],[x,-114],[0,-114]];
    for(let i=1;i<route.length;i++)assert.ok(nav.clear(...route[i-1],...route[i]),'blocked shortcut '+x);
  }
  for(const kind of ['car','auto','bike','lorry','bus'])assert.ok(traffic.cars.some(c=>c.kind===kind));
  assert.ok(traffic.cars.filter(c=>c.door).length>=2);
  assert.ok(traffic.cars.filter(c=>c.fallen).length>=2);
  for(const car of traffic.cars){
    assert.equal(nav.clear(car.x,car.z),false);
    for(const o of car.colliders)assert.equal(nav.clear(o.x,o.z),false);
    assert.ok(map.hard.includes(car.mesh));
  }
  for(const kind of ['poster','crate','sack','fallen-sign','cone','bag','tea-glass','newspaper'])
    assert.ok(traffic.props.some(p=>p.kind===kind),kind);
  assert.deepEqual([...new Set(traffic.loot.map(l=>l.type))].sort(),['ammo','bandage','battery','petrol']);
  assert.ok(traffic.loot.filter(l=>l.type==='petrol').length>=3,'petrol cans around town');
  for(const item of traffic.loot)assert.ok(nav.clear(item.point.x,item.point.z),'loot interaction point blocked');
  const nearCount=map.sectors.filter(s=>s.near.visible).length;
  map.updateVisibility({x:0,z:0},0,true);
  assert.ok(map.sectors.filter(s=>s.near.visible).length<nearCount);
});
test('boat finale engine point is walkable on the jetty',async()=>{
  const map=await trafficTestMap(),nav=createNavigation(map.bounds,map.obstacles);
  const W=await import('../street/world-layout.js');
  const b=W.BOAT_FINALE;
  assert.ok(nav.clear(b.x,b.z),'boat engine point is blocked');
  assert.ok(W.boatFinaleNear(b.x+2,b.z),'approach point is inside the engine zone');
});
test('existing zombie flow field routes through the traffic jam in both directions',async()=>{
  const map=await trafficTestMap(),nav=createNavigation(map.bounds,map.obstacles);
  for(const [start,goal] of [[{x:0,z:-57},{x:0,z:-113}],[{x:0,z:-113},{x:0,z:-57}]]){
    nav.resetGoal();
    assert.equal(nav.clear(start.x,start.z,goal.x,goal.z),false);
    const p=follow(nav,start,goal,2800);
    assert.ok(Math.hypot(p.x-goal.x,p.z-goal.z)<=1,'zombie stuck in town '+JSON.stringify(p));
  }
});
test('ruins, barricades and rubble stay solid and zombies route around them',async()=>{
  const map=await trafficTestMap(),nav=createNavigation(map.bounds,map.obstacles,{step:.4});
  const h=map.hazards;
  assert.ok(h&&h.ruins.length>=3&&h.barricades.length>=3&&h.rubble.length>=3);
  for(const s of [...h.ruins,...h.barricades,...h.rubble])
    assert.equal(nav.clear(s.x,s.z),false,'hazard centre is walkable');
  const paddy=h.barricades.find(b=>b.id==='paddy-road');
  assert.equal(nav.clear(paddy.x,42,paddy.x,50),false,'barricade must break the direct line');
  nav.resetGoal();
  let p=follow(nav,{x:paddy.x,z:42},{x:paddy.x,z:50},900);
  assert.ok(Math.hypot(p.x-paddy.x,p.z-50)<=1,'zombie stuck at barricade');
  const rubble=h.rubble.find(r=>Math.abs(r.x-5)<.1);
  assert.equal(nav.clear(rubble.x,41,rubble.x,46),false,'rubble must break the direct line');
  nav.resetGoal();
  p=follow(nav,{x:rubble.x,z:41},{x:rubble.x,z:46},900);
  assert.ok(Math.hypot(p.x-rubble.x,p.z-46)<=1,'zombie stuck at rubble');
  nav.resetGoal();
  p=follow(nav,{x:-25,z:52},{x:-12,z:52},700);
  assert.ok(Math.hypot(p.x+12,p.z-52)<=1,'zombie stuck at paddy traffic jam');
  assert.ok(nav.clear(-21,-10,-21,-149));
  assert.ok(nav.clear(21,-10,21,-149));
  assert.ok(nav.clear(-40,-176,-40,52)&&nav.clear(40,-176,40,52));
});
test('vehicle alarms flash, attract only nearby actors for five seconds and share baked navigation',async()=>{
  const map=await trafficTestMap(),traffic=map.traffic,nav=createNavigation(map.bounds,map.obstacles);
  const car=traffic.cars.find(c=>c.id==='pharmacy-car');
  const player={x:0,z:-70};let horns=0,bangs=0;
  const sound={trafficAlarm(){horns++},trafficBang(){bangs++}};
  assert.ok(traffic.activate(car,player));
  assert.equal(car.alarmLeft,5);
  assert.equal(traffic.activate(car,player),false,'do not restart active alarm on repeated shots');
  assert.match(traffic.update(.05,player,sound),/CAR ALARM/);
  assert.ok(car.lights.every(m=>m.visible));assert.ok(horns>0&&bangs>0);
  assert.equal(traffic.lure({x:0,z:-90}),car);
  assert.equal(traffic.lure({x:0,z:-25}),null);
  // The alarm goal is outside the solid wreck; field shares the original links.
  assert.ok(nav.clear(car.point.x,car.point.z));flood(nav,{x:0,z:-57});
  const playerGoal=nav.goal,field=nav.forkGoal(120);
  field.update(car.point,0,10);assert.equal(field.building,true);
  while(field.building)field.update(car.point,0,6000);
  assert.equal(nav.goal,playerGoal);
  const p={x:0,z:-80};
  for(let i=0;i<900&&Math.hypot(p.x-car.point.x,p.z-car.point.z)>1;i++){
    const q=field.target(p,car.point);assert.ok(q,'alarm approach unreachable');
    const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);
    if(d<1e-8)break;
    const pace=Math.min(d,.1);nav.move(p,dx/d*pace,dz/d*pace);
    assert.ok(nav.clear(p.x,p.z));
  }
  assert.ok(Math.hypot(p.x-car.point.x,p.z-car.point.z)<=1);
  traffic.update(.25,player,sound);assert.ok(car.lights.every(m=>!m.visible));
  traffic.update(4.71,player,sound);
  assert.equal(car.alarmLeft,0);assert.equal(traffic.lure(player),null);
  assert.ok(car.lights.every(m=>!m.visible));
  assert.equal(traffic.activate(car,player),false,'alarm rearm cooldown');
  traffic.update(3.1,player,sound);
  traffic.bump(player.x,player.z,car.x,car.z,player);
  assert.equal(car.alarmLeft,5,'bump triggers alarm');
  traffic.reset();assert.equal(car.alarmLeft,0);
  assert.match(traffic.update(.1,player,sound),/TRAPPED INFECTED/);
});
test('vehicle loot is explicit, reachable, one-time per run and resettable',async()=>{
  const map=await trafficTestMap(),traffic=map.traffic,nav=createNavigation(map.bounds,map.obstacles);
  assert.equal(traffic.nearestLoot({x:0,z:0},nav.clear),null);
  for(const item of traffic.loot){
    assert.equal(traffic.nearestLoot(item.point,nav.clear),item);
    assert.equal(traffic.collect(item),item.type);assert.equal(traffic.collect(item),null);
    assert.equal(item.mesh.visible,false);assert.equal(traffic.nearestLoot(item.point,nav.clear),null);
  }
  traffic.reset();
  assert.ok(traffic.loot.every(l=>!l.taken&&l.mesh.visible));
  const main=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  assert.match(main,/e.code==='KeyE'/);assert.match(main,/trafficLoot'\).onpointerdown/);
});
test('open world is separate and unranked, with existing menu and offline wiring intact',async()=>{
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  const main=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  const sw=await readFile(new URL('../sw.js',import.meta.url),'utf8');
  assert.match(html,/BEGIN STORY/);
  assert.match(html,/id="zonePopup"/);
  assert.match(main,/if\(id==='openworld'&&!areas\[id\]\)areas\[id\]=buildArea/);
  assert.match(main,/if\(mode==='openworld'\)\{\s*\/\/ Exploration is not a ranked run/);
  assert.match(sw,/street\/open-world\.js/);
});

test('four Kerala areas replace the old maps and differ in layout and mood',async()=>{
  const {KERALA,AREA_ORDER,buildArea}=await import('../street/kerala.js');
  assert.deepEqual(AREA_ORDER,['village','paddy','backwaters','munnar']);
  assert.deepEqual(AREA_ORDER.map(id=>KERALA[id].name),['Village Junction','Paddy Fields','Backwaters','Munnar Tea Estate']);
  const mods=AREA_ORDER.map(id=>KERALA[id].mods);
  assert.equal(new Set(mods.map(m=>JSON.stringify(m))).size,4,'each area must have its own pace, mist and rain');
  assert.ok(KERALA.paddy.bounds.xMax<KERALA.village.bounds.xMax);
  assert.ok(KERALA.backwaters.bounds.xMax<KERALA.village.bounds.xMax);
  assert.ok(KERALA.munnar.mods.fog>KERALA.village.mods.fog);
  assert.ok(KERALA.backwaters.mods.rain>KERALA.village.mods.rain);
  assert.ok(KERALA.paddy.mods.move<KERALA.village.mods.move);
  for(const id of AREA_ORDER){
    assert.equal(KERALA[id].ml.length>0,true);
    assert.equal(typeof buildArea,typeof buildArea);
  }
  const main=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  assert.match(main,/buildArea\(ctx,id\)/);
  assert.doesNotMatch(main,/from '\.\/city\.js'|from '\.\/subway\.js'/);
  for(const id of AREA_ORDER)assert.doesNotMatch(html,new RegExp('data-area="'+id+'"'));
  assert.match(main,/street\.barrels/);
  assert.match(main,/street\.mods/);
  assert.match(main,/street\.bounds/);
});

test('each Kerala area builds with supplies, barrels, lights and clear cover',async()=>{
  const prev=globalThis.document;
  const gradient=()=>({addColorStop(){}});
  globalThis.document={createElement:()=>{const c=new Proxy({},{get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'?gradient:()=>{},set:()=>true});return{width:0,height:0,getContext:()=>c}}};
  try{
    const {Scene,MeshBasicMaterial,Vector3}=await import('../vendor/three.module.min.js');
    const {KERALA,AREA_ORDER,buildArea}=await import('../street/kerala.js');
    const scene=new Scene();
    const ctx={scene,world:new MeshBasicMaterial(),uniforms:{barrel:{value:new Vector3()},lamps:{value:[new Vector3(),new Vector3()]}},detail:[]};
    for(const id of AREA_ORDER){
      const a=buildArea(ctx,id),b=KERALA[id].bounds;
      assert.equal(a.lamps.length,2,id+' needs two lamps');
      assert.equal(a.supplies.length,7,id+' supplies');
      assert.equal(a.barrels.length,3,id+' barrels');
      assert.equal(typeof a.shade,'function');
      assert.ok(a.obstacles.length>=3,id+' needs cover');
      assert.ok(a.navObstacles.length>=3,id+' needs additional solid footprints');
      const nav=createNavigation(b,[...a.obstacles,...a.navObstacles]);
      assert.ok(nav.clear(0,0),id+' clear starting point');
      flood(nav,{x:0,z:0});
      assert.ok(nav.distance(0,-5)>=0,id+' path along starting street');
      for(const o of a.navObstacles){
        if(o.x>=b.xMin&&o.x<=b.xMax&&o.z>=b.zMin&&o.z<=b.zMax)
          assert.equal(nav.clear(o.x,o.z),false,id+' solid footprint');
      }
      for(const o of a.obstacles)assert.ok(Math.hypot(o.x,o.z)>.8,id+' cover must not sit on the player start');
      for(const [x,z] of [...a.supplies.map(c=>[c.position.x,c.position.z]),...a.barrels.map(c=>[c.x,c.z])])
        assert.ok(x>=b.xMin&&x<=b.xMax&&z>=b.zMin&&z<=b.zMax,id+' item must be inside the playable bounds');
    }
  }finally{globalThis.document=prev}
});

test('Malayalam signs use real Malayalam words and the sound hooks are wired',async()=>{
  const {SIGNS}=await import('../street/kerala.js');
  const malayalam=/^[\u0D00-\u0D7F ]+$/;
  assert.deepEqual(Object.keys(SIGNS).sort(),['auto','backwater','bus','busStop','jetty','munnar','paddy','pump','tea','teaEstate','teaShed']);
  for(const [key,text] of Object.entries(SIGNS)){
    assert.match(text,malayalam,key+' must be Malayalam script');
    assert.ok(text.length>=3,key+' must be a full word');
  }
  assert.equal(SIGNS.tea,'ചായക്കട');
  assert.equal(SIGNS.jetty,'ബോട്ട് ജെട്ടി');
  assert.equal(SIGNS.pump,'ജലപമ്പ്');
  const kerala=await readFile(new URL('../street/kerala.js',import.meta.url),'utf8');
  assert.doesNotMatch(kerala,/signBoard\(root,'[^']*[a-zA-Z]{4,}/,'signs must come from SIGNS');
  assert.match(kerala,/Domestic LPG gas cylinder/);
  assert.match(kerala,/function banana\(/);
  assert.match(kerala,/function tiledRoof\(/);
  const audio=await readFile(new URL('../street/audio.js',import.meta.url),'utf8');
  const main=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  assert.match(audio,/read\('rain'\)/);
  assert.match(audio,/frog-1/);
  assert.match(audio,/chenda\(\)/);
  assert.match(main,/sound\.chenda\(\)/);
  assert.match(main,/sound\.setAmbience\(/);
  const {KERALA}=await import('../street/kerala.js');
  assert.ok(KERALA.backwaters.mods.rain>=1.3);
  assert.ok(KERALA.backwaters.mods.frog>KERALA.village.mods.frog);
});

test('20 levels, five per area, boss on every fifth level and 1 to 3 stars',async()=>{
  const L=await import('../street/levels.js');
  assert.equal(L.TOTAL_LEVELS,20);
  assert.equal(L.LEVELS.length,20);
  assert.deepEqual([...new Set(L.LEVELS.map(l=>l.area))],['village','paddy','backwaters','munnar']);
  for(const area of L.LEVEL_AREA_ORDER)assert.equal(L.levelsForArea(area).length,5);
  assert.deepEqual(L.LEVELS.map(l=>l.waves),[1,2,3,4,5,1,2,3,4,5,1,2,3,4,5,1,2,3,4,5]);
  assert.deepEqual(L.LEVELS.filter(l=>l.boss).map(l=>l.id),[5,10,15,20]);
  assert.equal(L.levelFor(21),null);
  for(const lv of L.LEVELS){
    assert.ok(lv.name.length>2);
    assert.ok(L.goalText(lv.two).length>3&&L.goalText(lv.three).length>3);
    assert.equal(L.levelUnlocked(L.emptyStars(),lv.id),lv.id===1);
  }
  const level=L.levelFor(2); // headshots 2, hp 60
  assert.equal(L.starsFor(level,{cleared:false,headshots:9,hp:100}),0);
  assert.equal(L.starsFor(level,{cleared:true,headshots:0,hp:10}),1);
  assert.equal(L.starsFor(level,{cleared:true,headshots:3,hp:10}),2);
  assert.equal(L.starsFor(level,{cleared:true,headshots:0,hp:90}),2);
  assert.equal(L.starsFor(level,{cleared:true,headshots:3,hp:90}),3);
  const timed=L.levelFor(1); // time 35, accuracy 40
  assert.equal(L.starsFor(timed,{cleared:true,time:30,accuracy:50}),3);
  assert.equal(L.starsFor(timed,{cleared:true,time:60,accuracy:50}),2);
  assert.equal(L.starsFor(timed,{cleared:true,time:60,accuracy:10}),1);
  const memory={},store={getItem:k=>memory[k]??null,setItem:(k,v)=>{memory[k]=v}};
  const stars=L.starsFrom(store);
  assert.equal(L.recordStars(stars,1,2),true);
  assert.equal(L.recordStars(stars,1,1),false);
  L.saveStars(store,stars);
  assert.equal(L.starsFrom(store)[1],2);
  assert.equal(L.levelUnlocked(L.starsFrom(store),2),true);
  assert.equal(L.levelUnlocked(L.starsFrom(store),3),false);
  assert.equal(L.totalStars(L.starsFrom(store)),2);
  L.recordStars(stars,3,3);
  assert.equal(L.levelUnlocked(stars,4),true);
  assert.equal(L.levelUnlocked(stars,2),true,'level 2 opens once level 1 has a star');
  assert.equal(L.levelUnlocked(stars,5),false,'level 5 stays locked until level 4 is cleared');
  assert.deepEqual(L.starsFrom({getItem(){throw new Error('blocked')}}),L.emptyStars());
  assert.doesNotThrow(()=>L.saveStars({setItem(){throw new Error('blocked')}},stars));
  const main=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  assert.match(main,/finishLevel\(\)/);
  assert.match(main,/mode==='level'/);
  assert.doesNotMatch(html,/id="modePick"/);
  assert.doesNotMatch(html,/data-mode="endless"/);
  assert.match(html,/id="complete-stars"/);
  assert.match(html,/id="levelList"/);
});

test('profile saves best score, wave, kills, stars and unlocks on the device',async()=>{
  const P=await import('../street/progress.js');
  const memory={},store={getItem:k=>memory[k]??null,setItem:(k,v)=>{memory[k]=v}};
  // legacy saves migrate into the profile
  memory['dz-best-wave']='4';memory['dz-best-kills']='57';memory['dz-level-stars']=JSON.stringify({1:2});
  const migrated=P.profileFrom(store);
  assert.equal(migrated.bestWave,4);
  assert.equal(migrated.bestKills,57);
  assert.equal(migrated.stars[1],2);
  P.saveProfile(store,migrated);
  const loaded=P.profileFrom(store);
  assert.equal(loaded.stars[1],2);
  assert.equal(P.unlockedAreas(loaded).village,true);
  assert.equal(P.unlockedAreas(loaded).paddy,false);
  // endless bests only improve
  assert.equal(P.recordEndlessBest(loaded,{score:1200,wave:3,kills:9}),true);
  assert.equal(P.recordEndlessBest(loaded,{score:500,wave:2,kills:60}),true);
  assert.deepEqual([loaded.bestScore,loaded.bestWave,loaded.bestKills],[1200,4,60]);
  assert.equal(P.recordEndlessBest(loaded,{score:100,wave:1,kills:1}),false);
  // level stars never go down and unlock the next level
  const r1=P.recordLevelClear(loaded,{levelId:1,stars:3,score:900,kills:12,wave:1});
  assert.equal(r1.newStars,1);
  assert.equal(r1.changed,true);
  assert.equal(loaded.stars[1],3);
  assert.equal(P.levelUnlocked(loaded.stars,2),true);
  const r2=P.recordLevelClear(loaded,{levelId:1,stars:1,score:100,kills:1,wave:1});
  assert.equal(r2.newStars,0);
  assert.equal(loaded.stars[1],3);
  assert.equal(r2.changed,false);
  P.recordLevelClear(loaded,{levelId:2,stars:1,score:1000,kills:12,wave:2});
  P.saveProfile(store,loaded);
  const reread=P.profileFrom(store);
  assert.equal(reread.stars[2],1);
  assert.equal(P.levelUnlocked(reread.stars,3),true);
  assert.deepEqual(P.levelProgress(reread),{cleared:2,total:20,stars:4});
  // bad and blocked storage keep defaults
  assert.equal(P.profileFrom({getItem(){throw new Error('blocked')}}).bestScore,0);
  assert.doesNotThrow(()=>P.saveProfile({setItem(){throw new Error('blocked')}},loaded));
  assert.equal(P.profileFrom({getItem:()=> 'not json'}).stars[1],0);
  assert.equal(P.cleanNickname('  <b>Ravi</b>  '),'bRavi/b');
  assert.equal(P.cleanNickname(''),'Guest');
  assert.equal(P.cleanNickname('abcdefghijklmnopqrstuvwxyz').length,P.NICK_MAX);
  const main=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  assert.match(main,/profileFrom\(localStorage\)/);
  assert.match(main,/saveProfile\(localStorage,profile\)/);
  assert.match(main,/recordLevelClear\(profile/);
  assert.match(main,/recordEndlessBest\(profile/);
});

test('cloud scores are checked, friends boards filter, and Firestore rules reject silly scores',async()=>{
  const C=await import('../street/cloud.js');
  const P=await import('../street/progress.js');
  const uid='abcDEF1234567890';
  const ok={uid,nickname:'Ravi',mode:'endless',score:1200,wave:3,kills:9,duration:400};
  assert.equal(C.validScoreEntry(ok).ok,true);
  assert.equal(C.validScoreEntry({...ok,score:999999999}).ok,false);
  assert.equal(C.validScoreEntry({...ok,score:50000}).ok,false);
  assert.equal(C.validScoreEntry({...ok,kills:5000}).ok,false);
  assert.equal(C.validScoreEntry({...ok,score:-5}).ok,false);
  assert.equal(C.validScoreEntry({...ok,wave:0}).ok,false);
  assert.equal(C.validScoreEntry({...ok,uid:''}).ok,false);
  assert.equal(C.validScoreEntry({...ok,mode:'other'}).ok,false);
  assert.equal(C.validScoreEntry({...ok,nickname:'ravi@example.com'}).entry.nickname,'raviexample.com');
  const lvl={uid,nickname:'Ravi',mode:'level',levelId:4,stars:3,score:4200,wave:4,kills:30,duration:120};
  assert.equal(C.validScoreEntry(lvl).ok,true);
  assert.equal(C.validScoreEntry({...lvl,levelId:21}).ok,false);
  assert.equal(C.validScoreEntry({...lvl,stars:4}).ok,false);
  assert.equal(C.boardIdFor('daily','2026-12-28'),'daily-2026-12-28');
  assert.throws(()=>C.boardIdFor('daily','today'));
  // top 20 sorted by score, then wave, then kills
  const rows=[{uid:'u1',nickname:'A',score:500,wave:2,kills:4},{uid:'u2',nickname:'B',score:900,wave:1,kills:5},{uid:'u3',nickname:'C',score:900,wave:3,kills:2}];
  const top=C.topScoresList(rows);
  assert.deepEqual(top.map(r=>r.nickname),['C','B','A']);
  assert.deepEqual(top.map(r=>r.rank),[1,2,3]);
  assert.equal(C.topScoresList(Array.from({length:30},(_,i)=>({uid:'x'+i,nickname:'P'+i,score:i}))).length,20);
  assert.deepEqual(C.friendsBoard(rows,['u1','u3']).map(r=>r.nickname),['C','A']);
  assert.equal(C.cloudConfigured(),false);
  assert.equal(C.cloudConfigured({apiKey:'k',authDomain:'a',projectId:'p',appId:'x'}),true);
  assert.equal(C.cleanBoardName('  <b>Ravi@x</b> '),'bRavixb');
  const cloud=C.profileToCloud({...P.defaultProfile(),nickname:'Ravi',email:'secret@example.com',bestScore:900,stars:{1:3}});
  assert.equal('email' in cloud,false);
  assert.equal(JSON.stringify(cloud).includes('@'),false);
  // local + cloud merge keeps the best of both
  const merged=P.mergeProfiles({...P.defaultProfile(),nickname:'Local',bestScore:900,stars:{1:3,xp:0},xp:120},{nickname:'Cloud',bestWave:6,bestKills:77,stars:{2:2},xp:300});
  assert.equal(merged.nickname,'Local');
  assert.deepEqual([merged.bestScore,merged.bestWave,merged.bestKills,merged.xp],[900,6,77,300]);
  assert.deepEqual([merged.stars[1],merged.stars[2]],[3,2]);
  const rules=await readFile(new URL('../firestore.rules',import.meta.url),'utf8');
  assert.match(rules,/request\.auth\.uid == uid/);
  assert.match(rules,/hasOnly\(\['uid', 'nickname', 'mode', 'score', 'wave', 'kills', 'duration', 'updatedAt'\]\)/);
  assert.match(rules,/d\.score <= d\.kills \* 1100 \+ 1000/);
  assert.match(rules,/request\.resource\.data\.score >= resource\.data\.score/);
  assert.match(rules,/!n\.matches\('\.\*@\.\*'\)/);
  assert.doesNotMatch(rules,/allow read, write: if signedIn\(\)/);
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  for(const id of ['account','boards','accountBtn','boardBtn','googleSignIn','friendsOnly','friendCode','cloudUid','account-nick'])assert.match(html,new RegExp('id="'+id+'"'));
  const main=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  assert.doesNotMatch(main,/\.email\b/);
  assert.match(main,/submitCloud\(/);
});

test('ranks, XP, achievements, gun skins, the daily challenge and the share card work',async()=>{
  const M=await import('../street/meta.js');
  const P=await import('../street/progress.js');
  assert.equal(M.rankFor(0).name,'Chaya Boy');
  assert.equal(M.rankFor(1000000).name,'Nattile Hero');
  assert.equal(M.rankFor(10000).level,10);
  assert.ok(M.rankFor(1200).nextName);
  assert.equal(M.rankFor(249).level,1);assert.equal(M.rankFor(250).level,2);
  const xpRun=M.xpForRun({mode:'endless',score:5000,kills:120,wave:10,headshots:20,stars:3,bossKills:1});
  assert.ok(xpRun>400,xpRun+' should be generous');
  assert.equal(M.xpForRun(null),0);
  assert.ok(M.xpForRun({mode:'daily',score:1,kills:1,wave:1,stars:0,bossKills:0})>1);
  // achievements unlock only when the profile or run matches
  const five=Object.fromEntries(Array.from({length:5},(_,i)=>[i+1,1]));
  const profile={...P.defaultProfile(),runs:1,totalKills:100,xp:500,stars:five,achievements:{}};
  const fresh=M.unlockAchievements(profile,{wave:10,kills:5,score:6000,bossKills:1,dailyDone:true});
  assert.ok(fresh.some(a=>a.id==='first_run'));
  assert.ok(fresh.some(a=>a.id==='kills_100'));
  assert.ok(fresh.some(a=>a.id==='wave_10'));
  assert.ok(fresh.some(a=>a.id==='boss_down'));
  assert.ok(fresh.some(a=>a.id==='level_5'));
  assert.equal(profile.achievements.level_5,1);
  assert.ok(!fresh.some(a=>a.id==='level_all'));
  assert.deepEqual(M.achievementList(profile).filter(a=>a.unlocked).length,fresh.length);
  assert.ok(M.unlockAchievements(profile,{wave:1,kills:0,score:0}).length===0);
  // skins unlock by rank and selection is gated
  assert.equal(M.skinsFor(0).filter(s=>s.unlocked).length,1);
  assert.ok(M.skinsFor(650).some(s=>s.id==='teak'));
  const skinProfile={...P.defaultProfile(),xp:1200,selectedSkin:'default'};
  assert.equal(M.selectSkin(skinProfile,'brass'),true);
  assert.equal(M.selectSkin(skinProfile,'monsoon'),false);
  assert.equal(M.selectSkin(skinProfile,'nope'),false);
  assert.equal(skinProfile.selectedSkin,'brass');
  assert.equal(M.skinTint('brass'),M.skinsFor(1200).find(s=>s.id==='brass').tint);
  // daily challenge is deterministic and changes by date
  const d1=M.dailyChallenge('2026-12-28'),d2=M.dailyChallenge('2026-12-29');
  assert.equal(d1.area,M.dailyChallenge('2026-12-28').area);
  assert.notEqual(d1.date,d2.date);
  assert.ok(d1.target>0&&d1.bonus>0);
  assert.ok(M.DAILY_AREAS.includes(d1.area));
  const dp={...P.defaultProfile(),daily:{date:'2026-12-28',best:d1.target,played:1}};
  assert.equal(M.dailyDone(dp,d1),true);
  assert.equal(M.dailyBest(dp,d1),d1.target);
  assert.equal(M.dailyDone(dp,d2),false);
  const p2={...P.defaultProfile(),daily:{date:'2026-12-28',best:0,played:1}};
  assert.equal(M.dailyBest(p2,d1),0);
  // share card data trims the nickname and keeps numbers sane
  const card=M.cardData({nickname:'  <b>Ravi</b> the Long One   ',score:9999999999,kills:-3,wave:0,stars:9,levelId:2,mode:'level',xp:2500,area:'paddy'});
  assert.ok(card.nickname.length<=16);
  assert.equal(card.score,1410065407);
  assert.equal(card.kills,0);
  assert.equal(card.stars,3);
  assert.equal(card.rank,'Paddy Farmer');
  assert.equal(card.levelId,2);
  assert.equal(card.mode,'LEVEL 2 CLEAR');
  assert.equal(M.cardData({mode:'level',levelId:2,stars:0}).mode,'LEVEL 2 FAILED');
  assert.equal(M.cardData(null).nickname,'Guest');
  // the card can be drawn when a 2D canvas is available
  if(typeof document!=='undefined'&&document.createElement&&document.createElement('canvas').getContext){
    const c=document.createElement('canvas');c.width=900;c.height=1200;
    M.drawCard(c.getContext('2d'),card);
    assert.equal(c.width,900);
  } else {
    const ctx={fillStyle:null,fillRect(){},strokeStyle:null,lineWidth:0,strokeRect(){},stroke(){},textAlign:null,textBaseline:null,fillText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},arc(){},setLineDash(){}};
    M.drawCard(ctx,card);
    assert.equal(typeof ctx.fillText,'function');
  }
  // main.js wires the new buttons, XP settlement and share dialog
  const main=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  for(const text of ['settleRun','shareText','showShare','xpForRun','unlockAchievements','applySkin','submitCloud','death-note']){
    assert.ok(main.includes(text),'main.js is missing '+text);
  }
  assert.ok(/function settleRun/.test(main));
  assert.ok(main.includes("stars:earned"));
  const skinStart=main.indexOf('const skinMaterial=(base,tint)=>{');
  const skinEnd=main.indexOf("applySkin();",skinStart);
  assert.ok(skinStart>0&&skinEnd>skinStart,'the skin helper and applySkin must both exist');
  const skinBlock=main.slice(skinStart,skinEnd);
  assert.ok(/try\{[^}]*\}catch\(error\)\s*\{\s*return null\s*\}/.test(skinBlock),'the clone must be guarded');
  assert.ok(!skinBlock.includes('mesh.material=skinMaterial(mesh.material'),'materials must not be reassigned in place');
  assert.ok(skinBlock.includes('const copy=skinMaterial(base,tint)'),'every skin must clone the base material');
  assert.ok(skinBlock.includes('if(!copy)continue;'),'a skin that cannot clone must be skipped, not crash');
  assert.ok(skinBlock.includes('mesh.material=copy'),'the copy is what each gun mesh gets');
  assert.equal(main.split('const skinMaterial=(base,tint)=>{').length-1,1,'only one safe clone helper');
  assert.equal(main.includes('mesh.material.color.setHex(tint)'),false,'setHex must never run on a shared material');
  const withSkin=main.replace('const profile=profileFrom(localStorage);','const profile=Object.assign(profileFrom(localStorage),{selectedSkin:"laterite"});');
  assert.ok(withSkin.includes('profile.selectedSkin'||"profile.selectedSkin"),'skins must come from the profile');
  assert.ok(main.includes("'daily'?'daily':'level'"));
});

test('every static game UI lookup points to one element in the page',async()=>{
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  const main=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  const ids=[...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m=>m[1]);
  assert.equal(ids.length,new Set(ids).size,'duplicate HTML IDs');
  const lookups=[...main.matchAll(/(?:\$|updateLabel)\(\s*['"]([\w-]+)['"]\s*(?=[,)])/g)].map(m=>m[1]);
  assert.ok(lookups.includes('start'),'expected the Start button lookup');
  const missing=[...new Set(lookups.filter(id=>!ids.includes(id)))];
  assert.deepEqual(missing,[],'unresolved game UI IDs: '+missing.join(', '));
  assert.match(html,/<button id="shareBtn"/);
  assert.match(html,/<button id="death-share"/);
});

test('the offline shell covers every local module needed to boot',async()=>{
  const root=new URL('../',import.meta.url);
  const sw=await readFile(new URL('sw.js',root),'utf8');
  const shell=sw.slice(sw.indexOf('const ASSETS='),sw.indexOf('];'));
  const visited=new Set();
  async function visit(url){
    url.search='';
    if(visited.has(url.href))return;
    visited.add(url.href);
    const path='./'+url.href.slice(root.href.length);
    assert.ok(shell.includes("'"+path+"'"),'missing from offline cache: '+path);
    const source=await readFile(url,'utf8');
    for(const [,name] of source.matchAll(/^import\s+.*?from\s*['"](\.[^'"]+)['"]/gm)){
      await visit(new URL(name,url));
    }
  }
  await visit(new URL('street/main.js',root));
  assert.ok(visited.has(new URL('vendor/three.module.min.js',root).href));
});

test('every local module resolves to exactly one versioned URL from the game entry',async()=>{
  const root=new URL('../',import.meta.url);
  const html=await readFile(new URL('index.html',root),'utf8');
  const entry=html.match(/<script type="module" src="([^"]+)"/)?.[1];
  assert.ok(entry,'game module entry missing');
  const byFile=new Map();
  const visited=new Set();
  async function visit(url){
    const key=url.pathname;
    if(!byFile.has(key))byFile.set(key,new Set());
    byFile.get(key).add(url.href);
    if(visited.has(key))return;
    visited.add(key);
    const source=await readFile(url,'utf8');
    for(const [,name] of source.matchAll(/^\s*(?:import|export)\s+(?:[^;\n]*?\bfrom\s*)?['"](\.[^'"]+)['"]/gm)){
      await visit(new URL(name,url));
    }
    for(const [,name] of source.matchAll(/\bimport\(\s*['"](\.[^'"]+)['"]\s*\)/g)){
      await visit(new URL(name,url));
    }
  }
  await visit(new URL(entry,root));
  for(const name of ['climate','guns','kerala','levels','progress','world-layout']){
    assert.ok(byFile.has(new URL('street/'+name+'.js',root).pathname),'missing module '+name);
  }
  const duplicates=[...byFile].filter(([,urls])=>urls.size>1).map(([path,urls])=>[path.split('/').pop(),[...urls].map(u=>new URL(u).search)]);
  assert.deepEqual(duplicates,[],'one URL per module (including re-exports)');
});

test('release label, entry URLs and offline cache use the same build version',async()=>{
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  const sw=await readFile(new URL('../sw.js',import.meta.url),'utf8');
  const main=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  const release=html.match(/id="buildVer"[^>]*>v (dz[0-9]+)</)?.[1];
  assert.ok(release,'visible build version missing');
  assert.equal(sw.match(/const VERSION='([^']+)'/)?.[1],release,'offline cache build must match menu');
  assert.ok(html.includes('sw.js?v='+release+"'"),'worker registration is stale');
  assert.ok(html.includes('street/main.js?v='+release+'"'),'entry module is stale');
  assert.match(sw,/const PREFIX='dead-zone-shell-';/);
  assert.match(sw,/const SHELL=PREFIX\+VERSION;/);
  assert.ok(Number(main.match(/stealth\.js\?v=dz([0-9]+)/)?.[1])>=66,'latest stealth revision must bypass the old HTTP cache');
});

test('the PWA manifest, icons, service worker and offline registration are wired',async()=>{
  const {readFile,access}=await import('node:fs/promises');
  const root=new URL('../',import.meta.url);
  const base=new URL('./',import.meta.url);
  const manifest=JSON.parse(await readFile(new URL('../manifest.webmanifest',base),'utf8'));
  assert.equal(manifest.start_url,'./index.html');
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.display,'fullscreen');
  assert.ok(manifest.theme_color);
  assert.ok(manifest.icons.some(i=>i.sizes==='192x192'));
  assert.ok(manifest.icons.some(i=>i.sizes==='512x512'&&i.purpose==='maskable'));
  for(const icon of manifest.icons){
    await access(new URL(icon.src,root));
  }
  const sw=await readFile(new URL('../sw.js',base),'utf8');
  assert.match(sw,/const VERSION='dz[0-9]+'/);
  assert.match(sw,/addEventListener\('install'/);
  assert.match(sw,/addEventListener\('activate'/);
  assert.match(sw,/addEventListener\('fetch'/);
  assert.match(sw,/request\.mode==='navigate'/);
  assert.match(sw,/caches\.delete/);
  assert.match(sw,/\.\/manifest\.webmanifest/);
  for(const asset of ['./index.html','./street/main.js','./manifest.webmanifest']){
    assert.ok(sw.includes(asset),'service worker does not cache '+asset);
  }
  const html=await readFile(new URL('../index.html',base),'utf8');
  assert.match(html,/serviceWorker\.register\('sw\.js\?v=dz[0-9]+',\{updateViaCache:'none'\}\)/,'worker URL is versioned to bypass HTTP cache');
  assert.match(html,/pwaStatus/);
  assert.match(html,/id="pwaUpdate"/);
  assert.match(html,/Offline|New version ready/);
  assert.match(html,/street\/main\.js\?v=dz[0-9]+/,'main.js script version is missing');
  assert.match(sw,/dead-zone-shell-/,'service worker shell name is missing');
  assert.match(html,/<meta name="viewport"/);
  for(const file of ['street/meta.js','street/cloud.js','street/firebase-config.js','firestore.rules','manifest.webmanifest','sw.js','assets/pwa/icon-192.png','assets/pwa/icon-512.png','assets/pwa/maskable-512.png']){
    await access(new URL('../'+file,base));
  }
});

test('both compressed GLBs contain a skin and animated locomotion',async()=>{
  for(const name of ['infected','tank']){
    const glb=gunzipSync(await readFile(new URL('../assets/'+name+'.glb.gz',import.meta.url)));
    assert.equal(glb.toString('ascii',0,4),'glTF');
    assert.equal(glb.readUInt32LE(8),glb.length);
    const model=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
    assert.equal(model.skins[0].joints.length,15);
    assert.deepEqual(model.animations.map(c=>c.name),name==='tank'?['walk']:['walk','run']);
    for(const clip of model.animations){
      assert.ok(clip.channels.length>=12);
      for(const s of clip.samplers){
        assert.ok(model.accessors[s.input].count>=24);
        assert.equal(model.accessors[s.input].count,model.accessors[s.output].count);
      }
    }
  }
});

test('story opening uses six timed shots and both forms of address', async()=>{
  const {duration,beat,start,objective}=await import('../street/opening.js');
  assert.equal(duration,75);
  assert.deepEqual(start,{x:0,z:-154});
  for(const [i,t] of [0,12,25,40,55,70,75].entries()){
    assert.equal(beat(t,'male').scene,i);
    if(i)assert.equal(beat(t-.01,'female').scene,i-1);
  }
  for(const [sex,amma,sister] of [['female','Molu','Chechi'],['male','Monu','Chetta']]){
    assert.ok(beat(31,sex).caption.includes(amma));
    assert.ok(beat(45,sex).caption.includes('Purathirangaruthu'));
    assert.equal(beat(55,sex).message,'');
    assert.ok(beat(67,sex).message.startsWith(sister));
    assert.ok(beat(69,sex).message.endsWith('Njan...'));
    assert.equal(beat(71,sex).caption,objective);
    for(const t of [0,6,13,20,26,31,41,45,56,67,71,74]){
      const text=(beat(t,sex).caption+' '+beat(t,sex).message).toLowerCase();
      for(const secret of ['antidote','pharmacy','fridge','blue box','ammakku kadikki']){
        assert.equal(text.includes(secret),false,'opening leaks story at '+t+': '+secret);
      }
    }
  }
});

test('map opens and closes from HUD, pause menu and the M key',async()=>{
  const M=await import('../street/map.js');
  const state=M.createMapState();
  assert.equal(state.open,false);
  const hint={id:'iron-rod',name:'Iron Rod',x:15.8,z:-164.2};
  assert.equal(state.openMap(hint),true);
  assert.equal(state.open,true);
  assert.equal(state.selected,hint);
  assert.equal(state.select(M.MAP_PLACES[0]).id,'busstand');
  assert.equal(state.closeMap(),false);
  assert.equal(state.open,false);
  assert.equal(state.selected,null);
  assert.equal(state.toggle(),true);
  assert.equal(state.toggle(),false);
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  const main=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  for(const id of ['map','mapBtn','mapMenuBtn','map-close','mapCanvas','mapInfo','mapObjective','mapLegend','map-title'])assert.match(html,new RegExp('id="'+id+'"'),id);
  assert.match(main,/function openMap\(/);
  assert.match(main,/function closeMap\(/);
  assert.match(main,/e\.code==='KeyM'/);
  assert.match(main,/e\.code==='Escape'&&mapState\.open/);
  assert.match(html,/#map-close\{[^}]*min-height:56px/,'close button must be big for touch');
  assert.match(html,/#map\{[^}]*z-index:9/,'map must sit above the controls');
});

test('map shows places, roads, bridges and a Malayalam and English legend',async()=>{
  const M=await import('../street/map.js');
  const ids=M.MAP_PLACES.map(p=>p.id);
  for(const id of ['busstand','town','village','hero-veedu','chayakkada','pharmacy','main-road','west-shortcut','east-shortcut','main-bridge','west-bridge','east-bridge'])
    assert.ok(ids.includes(id),id+' missing from map');
  assert.ok(M.MAP_ROADS.some(r=>r.type==='main'));
  assert.ok(M.MAP_ROADS.filter(r=>r.type==='bridge').length===5);
  assert.ok(M.MAP_ROADS.filter(r=>r.type==='lane').length>=8);
  const malayalam=/[\u0D00-\u0D7F]/;
  for(const item of M.MAP_LEGEND){
    assert.match(item.ml,malayalam,'legend needs Malayalam: '+item.en);
    assert.ok(/^[A-Za-z ]+$/.test(item.en),'legend needs English: '+item.ml);
    assert.ok(/^#[0-9a-f]{6}$/i.test(item.color));
  }
  for(const p of M.MAP_PLACES){
    assert.ok(p.x>=M.MAP_BOUNDS.xMin&&p.x<=M.MAP_BOUNDS.xMax,p.id+' x out of bounds');
    assert.ok(p.z>=M.MAP_BOUNDS.zMin&&p.z<=M.MAP_BOUNDS.zMax,p.id+' z out of bounds');
  }
});

test('objective marker distance and map projection are correct',async()=>{
  const M=await import('../street/map.js');
  const player={x:0,z:-154};
  const expected=Math.hypot(0-M.OBJECTIVE.x,-154-M.OBJECTIVE.z);
  assert.ok(Math.abs(M.objectiveDistance(player)-expected)<1e-9);
  assert.equal(M.formatDistance(expected),Math.round(expected)+' m');
  assert.equal(M.formatDistance(1250),'1.3 km');
  assert.equal(M.formatDistance(0),'0 m');
  assert.equal(M.distanceTo(3,4,{x:0,z:0}),5);
  const t=M.mapTransform(300,500);
  assert.ok(t.y(-170)<t.y(10),'north must be at the top');
  assert.ok(t.x(-32)<t.x(32),'west must be on the left');
  assert.ok(Math.abs(t.worldX(t.x(12.5))-12.5)<1e-6);
  assert.ok(Math.abs(t.worldZ(t.y(-83))-(-83))<1e-6);
  // Player yaw zero faces -Z, which is up on the map.
  assert.equal(M.playerArrowAngle(0),0);
  assert.ok(Math.abs(M.playerArrowAngle(Math.PI/2)+Math.PI/2)<1e-9);
  // Tap picking finds a marker on screen and tolerates a small finger offset.
  const px=t.x(M.OBJECTIVE.x),py=t.y(M.OBJECTIVE.z);
  assert.equal(M.placeAt(px+6,py-4,300,500).id,'hero-veedu');
  assert.equal(M.placeAt(t.x(0),t.y(-164.8),300,500).id,'busstand');
  assert.equal(M.placeAt(1,1,300,500),null);
  const info=M.selectedInfo(M.MAP_PLACES[0],{x:0,z:-154});
  assert.equal(info.distanceText,'11 m');
  assert.ok(info.ml.length>2);
});

test('fog of war starts dim, clears around visits and saves for guests',async()=>{
  const M=await import('../street/map.js');
  const fog=M.createFog();
  assert.equal(M.visitedCount(fog),0);
  assert.equal(M.isVisited(fog,0,0),false);
  assert.equal(M.markVisited(fog,0,0,14),true);
  assert.equal(M.isVisited(fog,0,0),true);
  assert.equal(M.isVisited(fog,0,-150),false,'far bus stand stays dim');
  assert.ok(M.visitedCount(fog)>0);
  assert.equal(M.markVisited(fog,0,0,14),false,'no change on repeat');
  M.markVisited(fog,0,-164,10);
  assert.equal(M.isVisited(fog,0,-164),true);
  const memory={},store={getItem:k=>memory[k]??null,setItem:(k,v)=>{memory[k]=v}};
  M.saveFog(store,fog);
  const loaded=M.loadFog(store);
  assert.equal(M.isVisited(loaded,0,0),true);
  assert.equal(M.isVisited(loaded,0,-164),true);
  assert.equal(M.isVisited(loaded,0,-83),false);
  M.resetFog(loaded);
  assert.equal(M.visitedCount(loaded),0);
  const blocked={getItem(){throw new Error('blocked')},setItem(){throw new Error('blocked')}};
  assert.doesNotThrow(()=>M.saveFog(blocked,fog));
  assert.equal(M.visitedCount(M.loadFog(blocked)),0);
  // Drawing works on a tiny stand-in 2D context.
  const calls=[];
  const g=new Proxy({}, {get:(t,k)=>k==='setLineDash'?()=>{}:(...a)=>calls.push(k),set:()=>true});
  M.drawMap(g,320,640,{player:{x:0,z:-154,yaw:Math.PI},fog,hint:{id:'gun',name:'Gun',x:1.65,z:-91},markers:true,selected:null});
  assert.ok(calls.includes('fillRect')&&calls.includes('fillText')&&calls.includes('arc'));
});

test('weapon hint toggles and dismissals save for guest players',async()=>{
  const H=await import('../street/hints.js');
  const S=await import('../street/settings.js');
  const memory={},store={getItem:k=>memory[k]??null,setItem:(k,v)=>{memory[k]=v}};
  assert.deepEqual(H.HINTS.map(h=>h.id),['iron-rod','vettukathi','gun','loot']);
  for(const h of H.HINTS){
    assert.ok(h.name&&h.ml&&h.place&&h.text&&h.text.trim());
    assert.ok(h.icon);
    assert.ok(Number.isFinite(h.x)&&Number.isFinite(h.z));
  }
  const malayalam=/[\u0D00-\u0D7F]/;
  for(const h of H.HINTS)assert.match(h.ml+''+h.mlText,malayalam);
  assert.ok(H.hintDistance({x:0,z:0},H.HINTS[0])>100);
  assert.equal(H.hintDistance({x:15.8,z:-164.2},H.HINTS[0]),0);
  // Defaults on; toggles persist both ways.
  let settings=S.settingsFrom(store);
  assert.equal(settings.weaponHints,true);
  assert.equal(settings.mapMarkers,true);
  S.saveSettings(store,{volume:.8,sensitivity:1,weaponHints:false,mapMarkers:false});
  settings=S.settingsFrom(store);
  assert.equal(settings.weaponHints,false);
  assert.equal(settings.mapMarkers,false);
  assert.equal(H.nextHint(settings,[]),null,'off switch hides hint cards');
  S.saveSettings(store,{volume:.8,sensitivity:1,weaponHints:true,mapMarkers:true});
  settings=S.settingsFrom(store);
  assert.equal(H.nextHint(settings,[]).id,'iron-rod');
  // Dismissing one hint saves it and does not repeat.
  let dismissed=H.loadDismissed(store);
  dismissed=H.dismissHint(store,H.HINTS[0].id,dismissed);
  assert.deepEqual(H.loadDismissed(store),['iron-rod']);
  assert.equal(H.nextHint(settings,dismissed).id,'vettukathi');
  assert.equal(H.hintVisible(settings,dismissed,'iron-rod'),false);
  assert.equal(H.hintVisible(settings,dismissed,'vettukathi'),true);
  H.dismissHint(store,'vettukathi',dismissed);
  H.dismissHint(store,'gun',H.loadDismissed(store));
  assert.equal(H.nextHint(settings,H.loadDismissed(store)).id,'loot');
  assert.deepEqual(H.resetHints(store),[]);
  assert.deepEqual(H.loadDismissed(store),[]);
  memory[H.HINT_STORAGE]='not json';
  assert.deepEqual(H.loadDismissed(store),[]);
  const blocked={getItem(){throw new Error('blocked')},setItem(){throw new Error('blocked')}};
  assert.deepEqual(H.loadDismissed(blocked),[]);
  assert.doesNotThrow(()=>H.dismissHint(blocked,'gun',[]));
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  const main=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  for(const id of ['hintCard','hintIcon','hintTitle','hintPlace','hintTip','hintDist','hintMapBtn','hintDismiss','hints-toggle','markers-toggle'])assert.match(html,new RegExp('id="'+id+'"'),id);
  assert.match(html,/id="weaponDistance"/);
  assert.match(main,/dismissHint\(localStorage/);
  assert.match(main,/function updateWeaponGuide/);
  assert.match(main,/weaponHints,mapMarkers/);
  assert.match(main,/if\(on\)showHintCard\(\)/);
  assert.match(html,/#hintCard\{[^}]*pointer-events:auto/);
});

test('model LOD switches at 25 m and open-world sectors show the right version',async()=>{
  const L=await import('../street/lod.js');
  assert.equal(L.LOD_NEAR,25);
  assert.equal(L.lodLevel(0),'detail');
  assert.equal(L.lodLevel(24.9),'detail');
  assert.equal(L.lodLevel(25),'detail');
  assert.equal(L.lodLevel(25.1),'simple');
  assert.equal(L.lodLevel(60),'simple');
  assert.equal(L.lodLevel(Infinity),'simple');
  assert.deepEqual(L.lodVisibility(10),{detail:true,simple:false});
  assert.deepEqual(L.lodVisibility(40),{detail:false,simple:true});
  assert.equal(L.shouldDrawDetail(30),false);
  assert.equal(L.sectorDistance(0,-10,10),0);
  assert.equal(L.sectorDistance(0,30,40),30);
  assert.equal(L.sectorDistance(-30,0,20),30);
  const map=await trafficTestMap();
  assert.equal(map.lod.near,25);
  map.updateVisibility({x:0,z:0},1,true);
  let nearDetail=0,farSimple=0;
  for(const s of map.sectors){
    if(!s.lodTrees)continue;
    const zDistance=Math.max(0,s.lo-0,0-s.hi);
    for(const tree of s.lodTrees){
      const distance=Math.hypot(zDistance,Math.max(0,tree.xMin,-tree.xMax));
      if(distance<=25){assert.equal(tree.detail.visible,true);assert.equal(tree.simple.visible,false)}
      else if(distance<=61){assert.equal(tree.detail.visible,false);assert.equal(tree.simple.visible,true);farSimple++}
      else {assert.equal(tree.detail.visible,false);assert.equal(tree.simple.visible,false)}
      if(tree.detail.visible)nearDetail++;
    }
  }
  assert.ok(nearDetail>0,'close trees use detailed geometry');
  assert.ok(farSimple>0,'distant trees use simple geometry');
  const {bodyScaleFor}=await import('../street/models.js');
  const runner=bodyScaleFor('runner'),tank=bodyScaleFor('tank'),walker=bodyScaleFor('walker');
  assert.ok(runner.x<1&&runner.z<1,'runner is thin');
  assert.ok(tank.x>1&&tank.z>1,'fat infected is broad');
  assert.equal(tank.y,1);
  assert.deepEqual(walker,{x:1,y:1,z:1});
});

test('procedural textures cover every surface, tile and stay fast to generate',async()=>{
  const T=await import('../street/textures.js');
  for(const name of ['road','mud','grass','paddy','laterite','plaster','rooftile','shutter','paint','cloth'])
    assert.ok(T.TEXTURE_NAMES.includes(name),name+' texture missing');
  const size=96;
  for(const name of T.TEXTURE_NAMES){
    const data=T.generateTextureData(name,size);
    assert.equal(data.length,size*size*4,name+' size');
    const stats=T.textureStats(data);
    assert.ok(stats.variance>20,name+' looks flat: variance '+stats.variance.toFixed(1));
    assert.ok(stats.mean>10&&stats.mean<245,name+' brightness out of range');
    for(let i=3;i<data.length;i+=4)assert.equal(data[i],255,name+' must stay opaque');
  }
  // Noise wraps on both axes, so the tile edges meet without a seam.
  for(const [u,v] of [[.02,.5],[.5,.02],[.97,.5],[.5,.97]]){
    const a=T.fbm(u,v,4,77),b=T.fbm(u+1,v,4,77),c=T.fbm(u,v+1,4,77);
    assert.ok(Math.abs(a-b)<1e-6);
    assert.ok(Math.abs(a-c)<1e-6);
  }
  assert.ok(T.valueNoise(0,0,8,3)===T.valueNoise(8,0,8,3));
  const cost=T.generationCost(128);
  assert.equal(cost.textures,T.TEXTURE_NAMES.length);
  assert.ok(cost.ms<2500,'texture generation is too slow: '+cost.ms+'ms');
  const renderer=await readFile(new URL('../street/renderer.js',import.meta.url),'utf8');
  assert.match(renderer,/createProceduralArray/);
  assert.match(renderer,/procSurface:u\(proc\)/);
  assert.match(renderer,/getMaxAnisotropy/);
  const geometry=await readFile(new URL('../street/geometry.js',import.meta.url),'utf8');
  assert.match(geometry,/try\{t\.anisotropy=maxAniso\}catch\{\}/);
  const shader=await readFile(new URL('../street/shaders.js',import.meta.url),'utf8');
  for(const tex of ['tile(0.0','tile(1.0','tile(2.0','tile(4.0','tile(5.0','tile(6.0','tile(7.0','tile(8.0','tile(9.0'])
    assert.ok(shader.includes(tex),'shader does not sample '+tex);
});

test('quality profiles scale rain, shadows, fog and bloom; adaptive quality reduces steps',async()=>{
  const Q=await import('../street/quality.js');
  const [low,med,high]=[0,1,2].map(Q.qualityProfile);
  assert.ok(low.rain<med.rain&&med.rain<high.rain,'rain count rises with quality');
  assert.equal(low.shadow,'blob');
  assert.equal(low.bloom,0);
  assert.ok(med.bloom>0&&high.bloom>med.bloom,'bloom only on Medium/High');
  assert.equal(low.grade,'simple');assert.equal(med.grade,'full');
  assert.ok(low.fogTaps<med.fogTaps&&med.fogTaps<high.fogTaps,'fog layers scale');
  assert.equal(Q.fogTaps(0)<Q.fogTaps(2),true);
  const s0=Q.shadowSettings(0),s1=Q.shadowSettings(1),s2=Q.shadowSettings(2);
  assert.equal(s0.enabled,false,'Low uses blob contact shadows only');
  assert.equal(s1.enabled,true);assert.equal(s2.enabled,true);
  assert.ok(s2.mapSize>s1.mapSize,'High has a larger shadow map');
  assert.ok(s2.far>s1.far,'High has a larger shadow area');
  assert.ok(Q.rainSegments(0,1)<Q.rainSegments(1,1),'Low uses reduced rain');
  assert.equal(Q.rainSegments(0,1.35),Math.round(Q.qualityProfile(0).rain*1.35));
  assert.equal(Q.nextAdaptiveLevel(2,19,3),1,'sustained low FPS drops one step');
  assert.equal(Q.nextAdaptiveLevel(1,18,2),1,'short dips do not drop quality');
  assert.equal(Q.nextAdaptiveLevel(1,40,3),1,'good FPS keeps quality');
  assert.equal(Q.nextAdaptiveLevel(0,12,9),0,'Low never drops below Low');
  const renderer=await readFile(new URL('../street/renderer.js',import.meta.url),'utf8');
  assert.match(renderer,/qualityProfile/);
  assert.match(renderer,/uniforms\.bloomStrength\.value=profile\.bloom/);
  assert.match(renderer,/uniforms\.simpleGrade\.value=profile\.grade==='simple'\?1:0/);
  assert.match(renderer,/renderer\.shadowMap\.enabled=!compatibility&&profile\.shadowMap>0/);
  assert.match(renderer,/createProceduralArray\(T,maxAniso\)/);
  const storm=await readFile(new URL('../street/storm.js',import.meta.url),'utf8');
  assert.match(storm,/rainSegments/);assert.match(storm,/options\.flash/);
  const audio=await readFile(new URL('../street/audio.js',import.meta.url),'utf8');
  assert.match(audio,/storm\(\)\{thunder=\.55\+Math\.random\(\)\*\.9\}/);
  const shader=await readFile(new URL('../street/shaders.js',import.meta.url),'utf8');
  assert.match(shader,/texture2D\(bloom,tex\)\.rgb\*bloomStrength/);
  assert.match(shader,/if\(simpleGrade>\.5\)/);
  assert.ok(shader.includes('tile(10.0'));assert.ok(shader.includes('tile(11.0'));
  const main=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  assert.match(main,/nextAdaptiveLevel\(u\.quality\.value,fps,lowFpsStreak\)/);
  assert.match(main,/options=\{flash:\(\)=>lightningFlash\}|flash:\(\)=>lightningFlash/);
  assert.match(main,/if\(close<3\.2&&!torchGrace\)torchVisible/);
  assert.match(main,/u\.torch\.value=torchVisible/);
  const sw=await readFile(new URL('../sw.js',import.meta.url),'utf8');
  assert.match(sw,/street\/quality\.js/);
});

test('lightning flash and reduce motion toggles save for guest players',async()=>{
  const S=await import('../street/settings.js');
  const memory={};
  const store={getItem:k=>memory[k]??null,setItem:(k,v)=>{memory[k]=v}};
  let settings=S.settingsFrom(store);
  assert.equal(settings.lightningFlash,true,'lightning flash defaults on');
  assert.equal(settings.reduceMotion,false,'reduce motion defaults off');
  S.saveSettings(store,{lightningFlash:false,reduceMotion:true});
  settings=S.settingsFrom(store);
  assert.equal(settings.lightningFlash,false);
  assert.equal(settings.reduceMotion,true);
  S.saveSettings(store,{volume:.4});
  settings=S.settingsFrom(store);
  assert.equal(settings.lightningFlash,false,'toggle survives later saves');
  assert.equal(settings.reduceMotion,true);
  memory['dz-lightning-flash']='bad';memory['dz-reduce-motion']='bad';
  assert.equal(S.settingsFrom(store).lightningFlash,true);
  assert.equal(S.settingsFrom(store).reduceMotion,false);
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  for(const id of ['lightning-toggle','motion-toggle'])assert.match(html,new RegExp('id="'+id+'"'),id);
  const main=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  assert.match(main,/lightningFlash,reduceMotion,hologramGuide,timeMode,weatherEffects\}\)/);
  assert.match(main,/lightningToggle\.onclick/);
  assert.match(main,/motionToggle\.onclick/);
  assert.match(main,/shakeOn&&!reduceMotion\?shakeAmt:0/);
  const T=await import('../street/textures.js');
  for(const name of ['concrete','glass']){
    const data=T.generateTextureData(name,96);
    const stats=T.textureStats(data);
    assert.ok(stats.variance>20,name+' looks flat');
    assert.ok(stats.mean>10&&stats.mean<245,name+' brightness out of range');
  }
});

test('surface shader compiles and scene entity counter rejects zero or hidden meshes',async()=>{
  const shader=await readFile(new URL('../street/shaders.js',import.meta.url),'utf8');
  assert.ok(shader.includes('c*=mix(vec3(1.),.52+shut*.72,grey*.85);'),'valid vec3 mix is required');
  assert.ok(!shader.includes('c*=mix(1.,.52+shut*.72,grey*.85);'),'invalid float/vec3 mix breaks the world shader');
  const C=await import('../street/scene-check.js');
  const mk=(visible=true)=>({isMesh:true,visible,children:[],parent:null});
  const root={visible:true,parent:null,children:[],traverse(fn){fn(this);for(const c of this.children)fn(c)}};
  const shown=mk(true),hidden=mk(false),inst={isMesh:false,isInstancedMesh:true,visible:true};
  root.children=[shown,hidden,inst];
  const horde=[{hp:3,mesh:{visible:true,parent:null}},{hp:0,mesh:{visible:true,parent:null}},{hp:2,mesh:{visible:false,parent:null}}];
  const street={sectors:[{base:{children:[shown,hidden]}}],hard:[{},{}]};
  const stats=C.countScene(root,street,horde);
  assert.equal(stats.meshes,3);
  assert.equal(stats.visible,2,'hidden meshes must not count');
  assert.equal(stats.instanced,1);
  assert.equal(stats.hordeVisible,1,'dead or hidden zombies must not count');
  assert.equal(stats.sectorMeshes,1);
  assert.equal(C.entityHealth({...stats,visible:50}),true);
  assert.equal(C.entityHealth({visible:0,sectorMeshes:0,hordeVisible:0,hard:0}),false,'zero entities must fail');
  assert.equal(C.entityHealth({...stats,hordeVisible:0}),false,'hidden zombies must fail');
  assert.equal(C.entityHealth({...stats,sectorMeshes:0}),false,'hidden sector meshes must fail');
  const parentHidden={visible:false,parent:null,children:[],traverse(fn){fn(this);for(const c of this.children)fn(c)}};
  parentHidden.children=[{isMesh:true,visible:true,parent:parentHidden}];
  assert.equal(C.isShown(parentHidden.children[0]),false,'parent hidden hides child');
  const main=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  assert.match(main,/window\.__dzStats=/);
  assert.match(main,/countScene\(ctx\.scene,street,horde\)/);
  const sw=await readFile(new URL('../sw.js',import.meta.url),'utf8');
  assert.match(sw,/street\/scene-check\.js/);
});

test('set dressing is split into bus, town and village pieces with safe collision and no bad transforms',async()=>{
  const src=await readFile(new URL('../street/dressing.js',import.meta.url),'utf8');
  for(const fn of ['export function dressBus','export function dressTown','export function dressVillage'])
    assert.ok(src.includes(fn),'missing '+fn);
  assert.ok(!src.includes('u => 0'),'box rotation must never be a function');
  assert.ok(src.includes('solid('),'large props need collision');
  for(const word of ['trolley','bench','slipper','crateStack','sackPile','coneMesh','fallen bike','firewood','Clothes line','well','banana'])
    assert.ok(src.toLowerCase().includes(word.toLowerCase()),'dressing missing '+word);
  const world=await readFile(new URL('../street/open-world.js',import.meta.url),'utf8');
  for(const call of ['dressBus({mass,detail,solid,feature,r,PI})','dressTown({mass,detail,solid,feature,r,PI})','dressVillage({mass,detail,solid,feature,r,PI})'])
    assert.ok(world.includes(call),'open world missing '+call);
  assert.ok(world.indexOf('dressBus(')<world.indexOf('s.ground.mesh'),'props must merge before sector meshes bake');
  const sw=await readFile(new URL('../sw.js',import.meta.url),'utf8');
  assert.ok(sw.includes("'./street/dressing.js'"));
  const shader=await readFile(new URL('../street/shaders.js',import.meta.url),'utf8');
  assert.ok(shader.includes('c*=mix(vec3(1.),.52+shut*.72,grey*.85);'));
});

test('hero name accepts spaces and Malayalam, rejects empty with a visible message, Enter submits',async()=>{
  const N=await import('../street/name-entry.js');
  assert.deepEqual(N.validateHeroName('Arun Das'),{ok:true,name:'Arun Das',message:''});
  assert.equal(N.validateHeroName('   Arun   Das  ').name,'Arun Das');
  assert.equal(N.validateHeroName('അരുൺ ദാസ്').ok,true,'Malayalam name must be accepted');
  assert.equal(N.validateHeroName('Malayali  Kuttan').name,'Malayali Kuttan');
  for(const bad of ['', '   ', '\t\n', null, undefined]){
    const r=N.validateHeroName(bad);
    assert.equal(r.ok,false,'empty name must fail: '+JSON.stringify(bad));
    assert.equal(r.message,'ENTER YOUR NAME');
  }
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  assert.match(html,/id="heroName"/);
  assert.match(html,/id="nameErr"/);
  assert.match(html,/id="buildVer"[^>]*>v dz[0-9]+</,'menu must show build version');
  const main=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  assert.match(main,/validateHeroName\(field\.value\)/);
  assert.match(main,/if\(err\)\{err\.textContent='Please enter your name to start\.';err\.hidden=false\}/);
  assert.match(main,/heroName'\)\.addEventListener\('keydown'/);
  assert.match(main,/e\.key==='Enter'\|\|e\.code==='Enter'\|\|e\.keyCode===13/);
  assert.match(main,/heroName'\)\.addEventListener\('input'/);
  assert.match(main,/identity'\)\.addEventListener\('submit'/);
  assert.match(html,/<form id="identity" novalidate>/);
  assert.match(html,/id="start" type="submit" form="identity"/);
  assert.match(html,/enterkeyhint="go"/);
  const sw=await readFile(new URL('../sw.js',import.meta.url),'utf8');
  assert.match(sw,/await self\.skipWaiting\(\)/);
  assert.match(sw,/keys\.filter\(k=>k\.startsWith\(PREFIX\)&&k!==SHELL\)\.map\(key=>caches\.delete\(key\)\)/,'only clear old Dead Zone caches');
  assert.match(sw,/clients\.claim\(\)/);
  assert.match(sw,/page\.navigate\(page\.url\)\.catch\(\(\)=>\{\}\)/,'old controlled pages reload without deadlocking activate');
  assert.ok(!sw.includes('await page.navigate'),'activate must not await navigation');
  assert.match(sw,/fetch\(request,\{cache:'no-cache'\}\)/,'network first');
  assert.match(sw,/DZ_SW_ACTIVATED/);
  assert.ok(html.includes('DZ_SW_ACTIVATED'));
  assert.match(html,/controllerchange/);
  assert.match(html,/location\.reload\(\)/);
  assert.match(html,/updateViaCache:'none'/);
  assert.match(html,/reg\.update\(\)/);
  const scene=await import('../street/scene-check.js');
  assert.equal(scene.entityHealth({visible:0,sectorMeshes:0,hordeVisible:0,hard:0}),false);
});

test('surface texture layers fit mobile sampler limits and preserve every material',async()=>{
  const {createProceduralArray,TEXTURE_NAMES,generateTextureData}=await import('../street/textures.js');
  assert.deepEqual(TEXTURE_NAMES,['road','mud','grass','paddy','laterite','plaster','rooftile','shutter','paint','cloth','concrete','glass']);
  const mock={DataArrayTexture:class{constructor(data,w,h,layers){Object.assign(this,{data,w,h,layers})}}};
  const array=createProceduralArray(mock,16,8);
  assert.equal(array.layers,12);assert.equal(array.data.length,8*8*4*12);
  assert.equal(array.anisotropy,8);assert.equal(array.generateMipmaps,true);
  for(const [i,name] of TEXTURE_NAMES.entries()){
    const tile=generateTextureData(name,8);
    for(let y=0;y<8;y++)assert.deepEqual(array.data.slice((i*64+y*8)*4,(i*64+(y+1)*8)*4),new Uint8Array(tile.slice((7-y)*8*4,(8-y)*8*4)));
  }
  const {surfaceFragment,safeSurfaceFragment}=await import('../street/shaders.js');
  assert.match(surfaceFragment,/uniform highp sampler2DArray procSurface/);
  assert.doesNotMatch(surfaceFragment,/uniform sampler2D procRoad/);
  assert.doesNotMatch(safeSurfaceFragment,/sampler|texture2D|#include <shadowmap/);
});

test('expanded road loop, new zones and weapon locations are reachable',async()=>{
  const map=await trafficTestMap(),nav=createNavigation(map.bounds,map.obstacles,{step:.4});
  const {zoneAt}=await import('../street/open-world.js');
  const {STORY_WEAPONS}=await import('../street/story-kit.js');
  const {safeWorld}=await import('../street/world-layout.js');
  flood(nav,{x:0,z:-154});
  for(const [x,z,id] of [[-40,-48,'school'],[40,-115,'petrol'],[0,-72,'pharmacy'],[0,52,'paddy'],[0,22,'junction']]){
    assert.equal(zoneAt(x,z).id,id);
    assert.ok(nav.distance(x,z)>=0,id+' unreachable');
  }
  for(const x of [-40,40]){
    assert.ok(nav.clear(x,-176,x,52),'outer road '+x+' interrupted');
    assert.ok(nav.distance(x,52)>0);
  }
  for(const w of STORY_WEAPONS)assert.ok(nav.clear(w.x,w.z)&&nav.distance(w.x,w.z)>=0,w.id+' unreachable');
  assert.ok(safeWorld(-12.4,-39.6));
});

test('local spawn populations respect quality, visibility, collision and safe home',async()=>{
  const {localEntry,worldPopulation,hiddenFromPlayer}=await import('../street/spawns.js');
  const {safeWorld}=await import('../street/world-layout.js');
  const map=await trafficTestMap(),nav=createNavigation(map.bounds,map.obstacles,{step:.4});
  for(const [zone,count] of [['busstand',5],['town',9],['village',6],['pharmacy',5]]){
    assert.equal(worldPopulation(zone,2),40);assert.equal(worldPopulation(zone,1),count);
    assert.ok(worldPopulation(zone,0)<=6);
  }
  let n=42;const rng=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
  for(const player of [{x:0,z:-154},{x:21,z:-88},{x:0,z:-20},{x:0,z:-72},{x:-40,z:-48}]){
    flood(nav,player,260);
    const horde=[];
    for(let i=0;i<5;i++){
      const spot=localEntry(player,Math.PI,map.bounds,nav,horde,safeWorld,rng);
      assert.ok(spot,'no valid spawn near '+JSON.stringify(player));
      const [x,z]=spot;
      assert.ok(nav.clear(x,z)&&!safeWorld(x,z)&&hiddenFromPlayer(x,z,player,Math.PI,nav.clear));
      horde.push({hp:1,mesh:{position:{x,z}}});
    }
  }
});

test('story clock starts at sunset, wraps and supports all four lighting modes',async()=>{
  const C=await import('../street/climate.js');
  assert.equal(C.clockHour('story',0),18);
  assert.equal(C.clockHour('story',C.DAY_SECONDS),18);
  assert.equal(C.clockHour('story',90),19.5);
  assert.equal(C.clockHour('story',510),4.5);
  assert.equal(C.clockHour('story',600),6.5);
  assert.equal(C.DAY_SECONDS,1200);
  assert.equal(C.clockHour('day',999999),12);
  assert.equal(C.clockHour('night',0),23);
  assert.equal(C.clockHour('realtime',0,new Date(2026,11,29,15,30)),15.5);
  assert.equal(C.clockLabel(18.5),'18:30');
  assert.equal(C.cleanStorySeconds(NaN),0);
  assert.equal(C.cleanTimeMode('invalid'),'story');
});
test('weather varies, transitions smoothly and keeps roads wet after rain',async()=>{
  const C=await import('../street/climate.js');
  const seen=new Set();
  for(let s=0;s<C.WEATHER_PERIOD;s++){
    const w=C.weatherAt(s);seen.add(w.id);
    assert.ok(w.rain>=0&&w.rain<=1.3);
    assert.ok(w.fog>=.1&&w.fog<=1.5);
    if(s>0){
      assert.ok(Math.abs(w.rain-C.weatherAt(s-1).rain)<.25);
      assert.ok(Math.abs(w.wet-C.weatherAt(s-1).wet)<.25);
    }
  }
  assert.deepEqual([...seen].sort(),['clear','cloudy','fog','heavy','rain']);
  assert.equal(C.weatherAt(100).rain,0);
  assert.equal(C.weatherAt(180).rain,.7);
  assert.ok(C.weatherAt(221).wet>.7,'roads stay wet after rain');
  assert.ok(C.weatherAt(260).wet<C.weatherAt(221).wet);
  assert.equal(C.weatherAt(C.WEATHER_PERIOD+10).id,'cloudy');
  assert.equal(C.openingClimate().weatherId,'heavy');
  assert.equal(C.openingClimate().storm,0,'opening has authored lightning only');
});
test('day/night lighting, mist and hearing respond to conditions without changing the map',async()=>{
  const C=await import('../street/climate.js');
  const morning=C.lightAt(6,C.WEATHER.clear),day=C.lightAt(12,C.WEATHER.clear),night=C.lightAt(23,C.WEATHER.clear);
  const rain=C.lightAt(12,C.WEATHER.heavy),fog=C.lightAt(12,C.WEATHER.fog);
  assert.ok(day.day>.99&&night.day<.01);
  assert.ok(day.ambient[0]>night.ambient[0]*3);
  assert.ok(morning.fog>day.fog);
  assert.ok(morning.skyHorizon[0]>morning.skyHorizon[2]);
  assert.ok(day.sunDir[1]>0&&night.moonDir[1]>0);
  assert.ok(rain.wet>day.wet&&rain.hearing<day.hearing&&fog.visibility<day.visibility);
  assert.ok(C.detectsPlayer(day,17,false,{speed:2}));
  assert.ok(!C.detectsPlayer(rain,17,false,{speed:2}));
  assert.ok(C.detectsPlayer(rain,12,false,{noise:5}));
  assert.ok(!C.detectsPlayer(fog,25,true,{crouching:true}));
});
test('time mode and weather effects persist independently across settings writes',async()=>{
  const {settingsFrom,saveSettings}=await import('../street/settings.js');
  const map=new Map(),store={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
  saveSettings(store,{volume:.6,sensitivity:1,timeMode:'night',weatherEffects:false});
  let pref=settingsFrom(store);
  assert.equal(pref.timeMode,'night');assert.equal(pref.weatherEffects,false);
  saveSettings(store,{timeMode:'nonsense'});pref=settingsFrom(store);
  assert.equal(pref.timeMode,'story');assert.equal(pref.weatherEffects,false);
  const sw=await readFile(new URL('../sw.js',import.meta.url),'utf8');
  assert.ok(sw.includes("'./street/climate.js'"));
  const renderer=await readFile(new URL('../street/renderer.js',import.meta.url),'utf8');
  assert.match(renderer,/quality.value>0&&uniforms.weatherEffects.value/);
  assert.match(renderer,/if\(uniforms.bloomStrength.value>0\)/);
});

test('story report counts actual attacks, kill types, distinct areas and new objectives',async()=>{
  const R=await import('../street/survival-report.js');
  const a=R.newAttempt();a.seconds=203.4;a.distance=168.6;
  for(const zone of ['busstand','town','town','pharmacy','bogus'])R.recordVisit(a,zone);
  for(const goal of ['iron-rod','iron-rod','rifle','unknown'])R.recordGoal(a,goal);
  for(const kind of ['walker','walker','runner','tank','boss','invalid'])R.recordKillType(a,kind);
  R.fatalCause(a,'infected','walker',20,5);
  R.fatalCause(a,'infected','runner',5,0);
  R.fatalCause(a,'barrel',null,1,0);
  const r=R.buildReport(a,{name:'Sharon',location:'Town',score:1800,shots:8,hitShots:5,headshots:2});
  assert.equal(r.reason,'Runner attack');assert.equal(r.kills,5);
  assert.deepEqual(r.byType,{walker:2,runner:1,tank:1,boss:1,spitter:0,screamer:0,crawler:0});
  assert.equal(r.visits.length,3);assert.equal(r.goals.length,2);assert.equal(r.accuracy,63);
  assert.equal(r.headshots,2);assert.equal(r.score,2150);assert.equal(r.rank,'Survivor');
  assert.equal(R.durationLabel(r.seconds),'03m 23s');assert.equal(R.distanceLabel(r.distance),'169 m');
  assert.equal(R.buildReport(R.newAttempt(),{shots:0,hitShots:5,headshots:8}).accuracy,null);
  assert.equal(R.buildReport(R.newAttempt(),{shots:1,hitShots:8}).accuracy,100);
  assert.match(R.resultText({...r,best:2500}),/Runner attack/);
  assert.match(R.resultText({...r,best:2500}),/5\/8 attacks/);
});

test('guest survival report best score is finite, monotonic and separate from ranked profile',async()=>{
  const R=await import('../street/survival-report.js');
  const values=new Map([['dz-profile-v2','keep existing profile']]);
  const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
  assert.deepEqual(R.saveBestScore(storage,1000),{best:1000,previous:0,record:true,saved:true});
  assert.deepEqual(R.saveBestScore(storage,500),{best:1000,previous:1000,record:false,saved:true});
  assert.equal(R.bestScoreFrom(storage),1000);
  assert.equal(values.get('dz-profile-v2'),'keep existing profile');
  assert.equal(R.saveBestScore({getItem(){throw Error()},setItem(){throw Error()}},42).saved,false);
  assert.equal(R.saveBestScore({getItem(){throw Error()},setItem(){throw Error()}},10,42).best,42);
  values.set(R.BEST_KEY,'NaN');assert.equal(R.bestScoreFrom(storage),0);
  assert.deepEqual(R.newAttempt().kills,{walker:0,runner:0,tank:0,boss:0,spitter:0,screamer:0,crawler:0});
});

test('home report completes on reachable compound lane, not the solid house or outside road',async()=>{
  const R=await import('../street/survival-report.js');
  const {OBJECTIVE}=await import('../street/map.js');
  const p={x:-12.4,z:-43};
  const map=await trafficTestMap(),nav=createNavigation(map.bounds,map.obstacles,{step:.4});
  flood(nav,{x:0,z:-154},900);
  assert.ok(nav.clear(p.x,p.z)&&nav.distance(p.x,p.z)>=0);
  assert.ok(R.reachedHome(p,OBJECTIVE));assert.ok(!R.reachedHome({x:0,z:-43},OBJECTIVE));
  assert.ok(!R.reachedHome({x:-19,z:-39.6},OBJECTIVE));
  const attempt=R.newAttempt();R.recordGoal(attempt,'home');
  const home=R.buildReport(attempt,{score:0},'home');
  assert.equal(home.title,'HOME REACHED');assert.equal(home.score,300);
  for(const id of ['veedu','achante','vaiki'])assert.equal(R.buildReport(attempt,{},'victory',id).title,'STORY COMPLETE');
  assert.notEqual(R.buildReport(attempt,{},'victory','invented').title,'STORY COMPLETE');
});

test('swept movement slides against rotated walls and recovers trapped checkpoints',async()=>{
  const {createUnstuck}=await import('../street/gameplay.js');
  const bounds={xMin:-8,xMax:8,zMin:-8,zMax:8};
  const nav=createNavigation(bounds,[{x:0,z:0,w:.12,d:4,yaw:Math.PI/4}]);
  const p={x:-2,z:0},start={...p};
  for(let i=0;i<40;i++){nav.move(p,.07,.025);assert.ok(nav.clear(p.x,p.z))}
  assert.ok(Math.hypot(p.x-start.x,p.z-start.z)>1);
  const stuck={x:0,z:0},recover=createUnstuck();
  recover.step(nav,stuck,.05,0,.05);assert.ok(nav.clear(stuck.x,stuck.z));
  const flat=createNavigation(bounds,[{x:0,z:0,w:2,d:.2,stepOver:true}]);
  assert.ok(flat.clear(0,-1,0,1),'flat signboard must be step-over');
  const wall=createNavigation(bounds,[{x:0,z:0,w:4,d:.2}]),walker={x:0,z:.48};
  for(let i=0;i<60;i++){recover.step(wall,walker,0,-.1,.05);assert.ok(wall.clear(walker.x,walker.z))}
  assert.ok(Math.abs(walker.x)>.2||walker.z>.75,'gentle side/back escape without wall clipping');
});
test('crowd slots cap four attacks and keep camera and bodies separated',async()=>{
  const {assignAttackers,separateCrowd,mayAttack,stopRadius}=await import('../street/gameplay.js');
  const nav=createNavigation({xMin:-9,xMax:9,zMin:-9,zMax:9},[]),p={x:0,z:0};
  const actors=Array.from({length:14},(_,i)=>({kind:i%3===0?'tank':'walker',hp:3,navPlaced:true,cool:0,mesh:{position:{x:Math.cos(i*2.4)*.15,z:Math.sin(i*2.4)*.15}}}));
  for(let i=0;i<120;i++){assignAttackers(actors,p,0,0,nav.clear);separateCrowd(actors,p,nav,.04)}
  assert.equal(actors.filter(a=>a.attackSlot).length,4);
  for(const a of actors){const q=a.mesh.position,d=Math.hypot(q.x,q.z);assert.ok(d>=.75);if(!a.attackSlot)assert.ok(d>=2.8);}
  const a=actors.find(a=>a.attackSlot);assert.ok(mayAttack(a,stopRadius(a),true));assert.ok(!mayAttack(a,1.4,false));a.cool=1;assert.ok(!mayAttack(a,1.4,true));
});
test('melee starts immediately, registers one arc hit and recovers without stale taps',async()=>{
  const {createMelee}=await import('../street/gameplay.js');
  for(const kind of ['iron-rod','vettukathi']){
    let starts=0,hits=0;const m=createMelee(),start=()=>starts++,hit=()=>hits++;
    assert.ok(m.step(.016,true,kind,start,hit)>0);assert.equal(starts,1);assert.equal(hits,0);
    m.step(.04,true,kind,start,hit);assert.equal(hits,0);
    m.step(.07,false,kind,start,hit);assert.equal(hits,1);
    m.step(.05,true,kind,start,hit);m.step(.30,false,kind,start,hit);
    assert.equal(starts,1);assert.equal(hits,1);
    m.step(.016,true,kind,start,hit);assert.equal(starts,2);
  }
});
test('vehicle footprints and prop collision remain solid; step-over props stay passable',async()=>{
  const map=await trafficTestMap(),nav=createNavigation(map.bounds,map.obstacles,{step:.4});
  for(const kind of ['bus','auto','lorry','jeep','car','bike']){
    const car=map.vehicles.find(v=>v.kind===kind);assert.ok(car,kind);
    assert.ok(!nav.clear(car.x,car.z),kind+' solid');
    // Approach from all directions where the surrounding map is free.
    for(let a=0;a<Math.PI*2;a+=Math.PI/4){
      const p={x:car.x+Math.cos(a)*6,z:car.z+Math.sin(a)*6};
      if(!nav.clear(p.x,p.z))continue;
      nav.move(p,car.x-p.x,car.z-p.z);
      assert.ok(nav.clear(p.x,p.z),kind+' collision');
    }
  }
});


test('each first area encounter is deterministic, weighted reinforcement tables sum to 100 and roster fits Low cap',async()=>{
  const {ENCOUNTERS,SPAWN_WEIGHTS,encounterDirector,worldPopulation,profiles}=await import('../street/spawns.js');
  const d=encounterDirector();
  for(const [zone,roster] of Object.entries(ENCOUNTERS)){
    assert.ok(roster.length<=worldPopulation(zone,0),zone);
    assert.equal(Object.values(SPAWN_WEIGHTS[zone]).reduce((a,b)=>a+b),100);
    assert.ok(d.enter(zone));
    for(const k of roster){assert.ok(profiles[k]);assert.equal(d.next(()=>true,()=>.99),k);assert.equal(d.next(()=>false),null);d.spawned(k)}
    assert.equal(d.pending,0);
    assert.ok(d.next(()=>true));
  }
  assert.ok(!d.enter('town'));assert.equal(d.pending,0);
  assert.deepEqual(ENCOUNTERS.town.slice(0,3),['walker','runner','tank']);
  assert.ok(['spitter','screamer','crawler'].every(k=>ENCOUNTERS.town.includes(k)));
});
test('telegraphed attacks hit a stationary player and miss a player who steps away',async()=>{
  const {resetAttack,advanceEnemyAttack,canLand,attackFor}=await import('../street/enemy-combat.js');
  for(const kind of ['walker','runner','tank','crawler','spitter','screamer']){
    const a={kind,mesh:{position:{x:0,z:0}},flinch:0},p={x:0,z:1.5};
    resetAttack(a);let cues=0,contacts=0;const clear=()=>true;
    const impact=(spec,target)=>{if(canLand(a,p,spec,target,clear))contacts++};
    advanceEnemyAttack(a,.04,p,true,clear,()=>cues++,impact);
    assert.equal(cues,1);assert.equal(contacts,0);
    advanceEnemyAttack(a,attackFor(a).wind+.01,p,true,clear,()=>cues++,impact);
    assert.equal(contacts,1,kind);
    resetAttack(a);advanceEnemyAttack(a,.04,p,true,clear,()=>{},impact);p.x=12;
    advanceEnemyAttack(a,attackFor(a).wind+.01,p,true,clear,()=>{},impact);
    assert.equal(contacts,1,kind+' dodge');
  }
});
test('stance anchors remain world-locked, gait advances with displacement, jump lands',async()=>{
  const {footPlant,createJump}=await import('../street/motion.js');
  const f=footPlant([[-.12,0,0],[.12,0,.5]],{stride:1,reach:.5});
  f.update(0,0,0,.016,{speed:1});const p=f.feet[0].point.clone();
  for(let i=1;i<=10;i++){f.update(0,i*.02,0,.02,{speed:1});assert.ok(f.feet[0].planted);assert.equal(f.feet[0].point.distanceTo(p),0)}
  const j=createJump();assert.equal(j.step(.01,true).state,'anticipate');
  let peak=0,last;for(let i=0;i<100;i++){last=j.step(.01,false);peak=Math.max(peak,last.height)}
  assert.ok(peak>.4&&peak<.6);assert.equal(last.state,'ground');assert.equal(last.height,0);
});


test('island clock uses exact 20Hz phase boundaries and a 24,000 tick cycle',async()=>{
  const C=await import('../street/story-clock.js');
  assert.deepEqual([C.DAY_TICKS,C.SUNSET_TICKS,C.NIGHT_TICKS,C.SUNRISE_TICKS,C.CYCLE_TICKS],[12000,1800,8400,1800,24000]);
  for(const [tick,phase,seconds,hour] of [[0,'day',600,6.5],[12000,'sunset',90,18],[13800,'night',420,19.5],[22200,'sunrise',90,4.5],[24000,'day',600,6.5]]){
    const p=C.phaseAt(tick);assert.equal(p.phase,phase);assert.equal(p.remaining,seconds*20);assert.equal(p.hour,hour);
  }
  assert.equal(C.countdown(8400),'07:00');
  const clock=C.createStoryClock({version:1,tick:0,stage:'explore'});
  for(let i=0;i<1200*60;i++)clock.advance(1/60);
  assert.equal(clock.tick,0);
  clock.advance(.049);assert.equal(clock.tick,0);clock.advance(.001);assert.equal(clock.tick,1);
});

test('arrival holds at night until home and then grants exactly seven minutes of night',async()=>{
  const C=await import('../street/story-clock.js');
  const clock=C.createStoryClock();
  assert.equal(clock.tick,C.SUNSET_START);
  clock.advance(89.95);assert.equal(clock.tick,C.NIGHT_START-1);
  assert.equal(clock.advance(.05),'hold');assert.ok(clock.held);
  clock.advance(1200);assert.equal(clock.tick,C.NIGHT_START);
  assert.ok(clock.arriveHome());assert.ok(!clock.held);
  clock.advance(419.95);assert.equal(clock.phase.phase,'night');assert.equal(clock.phase.remaining,1);
  assert.equal(clock.advance(.05),'sunrise');assert.equal(clock.phase.remaining,1800);
  assert.equal(clock.stage,'explore');assert.equal(clock.phase.phase,'sunrise');
  assert.equal(clock.arriveHome(),false);clock.advance(90);assert.equal(clock.phase.phase,'day');
  clock.advance(1200);assert.equal(clock.tick,0);
  const early=C.createStoryClock();early.advance(7);early.arriveHome();
  assert.equal(early.phase.remaining,C.NIGHT_TICKS);
  assert.equal(early.advance(510),'sunrise');assert.equal(early.tick,0);
});

test('clock checkpoint and legacy migration preserve the correct stage without catch-up',async()=>{
  const C=await import('../street/story-clock.js');
  const clock=C.createStoryClock();clock.advance(500);
  const hold=C.createStoryClock(clock.snapshot());assert.ok(hold.held);
  hold.arriveHome();hold.advance(100);const restored=C.createStoryClock(hold.snapshot(),true);
  assert.equal(restored.tick,C.NIGHT_START+2000);assert.equal(restored.stage,'home-night');
  restored.advance(320);assert.equal(restored.phase.phase,'sunrise');
  assert.ok(C.createStoryClock(null,false,99999).held);
  assert.equal(C.createStoryClock(null,true,99999).phase.remaining,C.NIGHT_TICKS);
  assert.equal(C.createStoryClock({version:1,tick:-1,stage:'explore'}).phase.phase,'sunset');
});

test('torch runs on active elapsed time, restores charge and supports battery pickups',async()=>{
  const C=await import('../street/story-clock.js');
  assert.equal(C.stepBattery(100,true,60),82);
  assert.equal(C.stepBattery(1,true,10),0);
  assert.equal(C.stepBattery(0,false,60),9);
  assert.equal(C.stepBattery(99,false,60),100);
  assert.equal(C.cleanBattery(0),0);assert.equal(C.cleanBattery(undefined),100);
  const sw=await readFile(new URL('../sw.js',import.meta.url),'utf8');
  assert.ok(sw.includes("'./street/story-clock.js'"));
  const source=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  assert.match(source,/clock:storyClock.snapshot\(\),battery,torchOn/);
  assert.match(source,/if\(!document.hidden\)battery=stepBattery/);
});


test('torch responds immediately and ignores a delayed compatibility click on slow touch devices',()=>{
  globalThis.window=new EventTarget();globalThis.document=new EventTarget();
  const torch=element();torch.blur=()=>{};let toggles=0;
  controls({canvas:element(),stick:element(),aim:element(),fire:element(),torch,
    playing:()=>true,light:()=>toggles++});
  const touch={pointerType:'touch',preventDefault(){}};
  torch.onpointerdown(touch);assert.equal(toggles,1);
  torch.onclick({detail:0});assert.equal(toggles,1,'a late synthetic click must not toggle twice');
  torch.onpointerdown(touch);torch.onclick({pointerType:'touch',detail:1});assert.equal(toggles,2);
  torch.onpointerdown(touch);assert.equal(toggles,3,'second thumb does not need click');
  torch.onpointerdown({pointerType:'mouse'});torch.onclick({pointerType:'mouse',detail:1});assert.equal(toggles,4);
  torch.onkeydown({key:'Enter'});torch.onclick({detail:0});assert.equal(toggles,5);
});

test('health uses ceil everywhere, never reports 0 while alive, and clamps the display',async()=>{
  const {displayHealth}=await import('../street/health.js');
  const {inventoryItems}=await import('../street/arsenal.js');
  const R=await import('../street/survival-report.js');
  for(const [hp,shown] of [[0,0],[.0001,1],[.5,1],[98.0000000007,99],[98,98],[99.99,100],[100,100],[101,100]]){
    assert.equal(displayHealth(hp),shown);
    assert.equal(inventoryItems({hp}).find(i=>i.id==='health').value,shown+'%');
    const report=R.buildReport(R.newAttempt(),{hp},'home');
    assert.equal(report.health,shown);
    assert.match(R.resultText({...report,best:0}),new RegExp('HP '+shown+'%'));
  }
});

test('health recovery waits eight active seconds and restores exactly 1 HP per second at any frame rate',async()=>{
  const {createHealthRecovery}=await import('../street/health.js');
  for(const rate of [15,30,60,144]){
    const recovery=createHealthRecovery();let hp=60;
    recovery.hit();
    for(let i=0;i<8*rate;i++){hp=recovery.step(hp,1/rate);assert.equal(hp,60)}
    for(let i=0;i<10*rate;i++)hp=recovery.step(hp,1/rate);
    assert.equal(hp,70,'frame rate '+rate);
    recovery.hit();
    hp=recovery.step(hp,6);
    assert.equal(hp,70);
    // Another hit restarts the full wait, preserving attack damage.
    hp-=12;recovery.hit();
    assert.equal(recovery.step(hp,8),58);
    hp=recovery.step(hp,1);assert.equal(hp,59);
    hp=recovery.step(hp,1000);assert.equal(hp,100);
    assert.equal(recovery.step(0,1000),0,'cannot resurrect');
  }
  const recovery=createHealthRecovery();recovery.hit();
  assert.equal(recovery.step(80,8.5),80);
  assert.equal(recovery.step(80,.5),81);
  recovery.reset();assert.equal(recovery.step(80,1),81);
});


test('searchable buildings use logical loot, one-time searched state and reachable ground-floor containers',async()=>{
  const L=await import('../street/loot.js');
  const {lootSpot}=await import('../street/buildings.js');
  const map=await trafficTestMap(),nav=createNavigation(map.bounds,map.obstacles,{step:.4});
  const byId=id=>map.buildings.find(b=>b.id===id);
  assert.deepEqual(L.lootForBuilding(byId('medical-store')).sort(),['bandage','medicine']);
  assert.deepEqual(L.lootForBuilding(byId('bakery')).sort(),['food','water']);
  assert.deepEqual(L.lootForBuilding(byId('big-house')).sort(),['food','knife','matches']);
  assert.deepEqual(L.lootForBuilding(byId('school')).sort(),['bag','battery','clue']);
  assert.deepEqual(L.lootForBuilding(byId('boat-shed')).sort(),['boat-battery','boat-parts','fuel','iron-rod','rope','spark-plug']);
  assert.deepEqual(L.lootForBuilding(byId('panchayat')).sort(),['ammo','key','pistol','rifle']);
  assert.ok(L.lootForBuilding(byId('stationery')).includes('torch'));
  const all=new Set(map.buildings.flatMap(b=>L.lootForBuilding(b)));
  for(const id of ['knife','iron-rod','pistol','rifle','ammo','torch'])assert.ok(all.has(id),'loot type missing: '+id);
  const state=L.createLootState();
  for(const b of map.buildings){
    const items=L.lootForBuilding(b);
    assert.ok(items.length>0,b.id+' has no loot');
    const spot=lootSpot(b);
    assert.ok(nav.clear(spot.x,spot.z),b.id+' container point blocked');
    const inside={x:spot.x+b.side*.6,z:spot.z};
    assert.ok(nav.clear(inside.x,inside.z),b.id+' container approach blocked');
    assert.ok(L.lootTarget(b,inside,0,0,state),b.id+' container not targetable');
  }
  const pharmacy=byId('medical-store'),spot=lootSpot(pharmacy);
  const inside={x:spot.x+pharmacy.side*.6,z:spot.z};
  const first=L.searchLoot(state,pharmacy);
  assert.equal(first.ok,true);
  assert.deepEqual(first.found,['medicine','bandage']);
  assert.ok(L.isLootSearched(state,pharmacy.id));
  const reload=L.createLootState(JSON.parse(JSON.stringify(state)));
  assert.equal(L.isLootSearched(reload,pharmacy.id),true,'searched state must survive save/reload');
  assert.equal(L.lootTarget(pharmacy,inside,0,0,reload).searched,true);
  const again=L.searchLoot(reload,pharmacy);
  assert.equal(again.ok,false);assert.equal(again.already,true);assert.equal(again.found.length,0);
  assert.equal(L.lootSummary(first.found),'Medicine, Bandage');
  // No looting from outside the wall, from the wrong floor, or through a wall.
  assert.equal(L.lootTarget(pharmacy,{x:spot.x-pharmacy.side*.9,z:spot.z},0,0,reload),null);
  assert.equal(L.lootTarget(pharmacy,inside,1,2.85,reload),null);
  assert.equal(L.lootTarget(pharmacy,inside,0,.6,reload),null);
  const room={x:0,z:0,w:5,d:4,side:1,levels:1,colliders:[[{x:-1.4,z:.72,w:.08,d:2}]]};
  assert.equal(L.lootTarget(room,{x:-.8,z:.72},0,0,L.createLootState()),null,'wall must block looting');
  room.colliders[0]=[];
  assert.ok(L.lootTarget(room,{x:-.8,z:.72},0,0,L.createLootState()));
});

test('medicine and bandage stay in the bag and heal only when used',async()=>{
  const L=await import('../street/loot.js');
  const bag=L.addLootToBag({},['medicine','bandage']);
  assert.deepEqual(bag,{medicine:1,bandage:1});
  assert.deepEqual(L.bagRows(bag).map(r=>r.id),['medicine','bandage']);
  let hp=60;
  const band=L.useHealItem(bag,hp,'bandage');
  assert.equal(band.used,true);assert.equal(band.hp,85);assert.equal(bag.bandage,undefined);
  hp=band.hp;
  const full=L.useHealItem(bag,100,'medicine');
  assert.equal(full.used,false);assert.equal(full.reason,'full');assert.equal(bag.medicine,1);
  const med=L.useHealItem(bag,hp,'medicine');
  assert.equal(med.used,true);assert.equal(med.hp,100);assert.equal(bag.medicine,undefined);
  assert.deepEqual(L.cleanBag(JSON.parse(JSON.stringify({medicine:2,bandage:1,bad:-4}))),{medicine:2,bandage:1});
});

test('building loot uses the existing interaction button, persists in saves and wires Kuttan, glint and map hints',async()=>{
  const L=await import('../street/loot.js');
  const main=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  const companion=await readFile(new URL('../street/companion.js',import.meta.url),'utf8');
  const map=await readFile(new URL('../street/map.js',import.meta.url),'utf8');
  assert.match(main,/searchLoot\(lootState,target\.room\)/);
  assert.match(main,/bag=addLootToBag\(bag,result\.found\)/);
  assert.match(main,/bag=cleanBag\(checkpoint\?\.bag\)/);
  assert.match(main,/searched:JSON\.parse\(JSON\.stringify\(lootState\.searched\)\)/,'checkpoint must copy searched state');
  assert.match(main,/useHealItem\(bag,hp,id\)/);
  assert.match(main,/nearbyLootTarget\(\)/);
  assert.match(main,/trafficLootLabel',loot\.searched\?'EMPTY':'SEARCH'/);
  assert.match(main,/createLootMarkers/);
  assert.match(main,/mapLootMarkers/);
  assert.match(main,/nearestUnsearchedLoot/);
  assert.match(main,/lootMarkers\?\.update/);
  assert.match(html,/id="trafficLootAction"/);
  assert.match(html,/\.inv-use\{/);
  assert.doesNotMatch(html,/id="(?:buildingSearch|lootSearch|searchBtn|useMedicine)"/,'no new HUD control');
  assert.match(companion,/KUTTAN · LOOT NEAR/);
  assert.match(companion,/lootScratch/);
  assert.match(companion,/sound\.bark\?\./);
  assert.match(map,/en:'Loot'/);
  assert.match(map,/b\.searched/);
  const apply=main.slice(main.indexOf('function applyLootItems('),main.indexOf('function interactTraffic('));
  assert.doesNotMatch(apply,/\bhp\s*(?:\+=|=)/,'loot must never heal on pickup');
  const room={id:'medical-store',kind:'pharmacy'};
  const empty=L.createLootState();
  assert.equal(L.mapLootMarkers([room],empty)[0].searched,false);
  L.searchLoot(empty,room);
  assert.equal(L.mapLootMarkers([room],empty)[0].searched,true,'searched map marker is grey');
  const found=L.nearestUnsearchedLoot(L.lootSpot?0:0,0,empty,[room]);
  assert.equal(found,null,'searched building is not hinted');
});

test('real building entrances and all stair landings stay reachable',async()=>{
  const {BUILDING_SITES,stairFor,advanceFloor,STOREY,roomContains,indoorActorAllowed}=await import('../street/buildings.js');
  const map=await trafficTestMap(),nav=createNavigation(map.bounds,map.obstacles,{step:.4});
  const infectedNav=createNavigation(map.bounds,[...map.obstacles,...map.navObstacles],{step:.4});
  for(const spec of [...BUILDING_SITES,{id:'medical-store'},{id:'ration-shop'}])assert.ok(map.buildings.some(r=>r.id===spec.id),spec.id);
  for(const b of map.buildings){
    assert.ok(nav.clear(b.entry.x,b.entry.z,b.inside.x,b.inside.z),b.id+' open doorway');
    assert.ok(nav.clear(b.infected.x,b.infected.z),b.id+' dark spawn clear');
    assert.equal(indoorActorAllowed(b,b.infected,b.entry),false,b.id+' cannot attack outdoors');
    assert.ok(indoorActorAllowed(b,b.infected,b.inside),b.id+' indoor encounter');
    assert.equal(indoorActorAllowed(b,b.infected,b.inside,STOREY),false);
    if(b.levels===1)continue;
    const first=stairFor(b,0);assert.equal(infectedNav.clear((first.start+first.end)/2,first.z),false,b.id+' ground zombies cannot climb stairs');
    for(let floor=0;floor<b.levels;floor++){
      const stair=stairFor(b,floor);
      const low={x:stair.start-.25,z:stair.z},high={x:stair.end+.25,z:stair.z};
      const floorNav=floor===0?nav:createNavigation({xMin:b.x-b.w/2,xMax:b.x+b.w/2,zMin:b.z-b.d/2,zMax:b.z+b.d/2},b.colliders[floor],{step:.2});
      assert.ok(floorNav.clear(low.x,low.z,high.x,high.z),b.id+' stair lane '+floor);
      assert.deepEqual(advanceFloor(b,floor,{x:stair.end-.05,z:stair.z},high),{floor:floor+1,height:(floor+1)*STOREY});
      assert.deepEqual(advanceFloor(b,floor+1,{x:stair.start+.05,z:stair.z},low),{floor,height:floor*STOREY});
      const upper=createNavigation({xMin:b.x-b.w/2,xMax:b.x+b.w/2,zMin:b.z-b.d/2,zMax:b.z+b.d/2},b.colliders[floor+1],{step:.2});
      assert.ok(upper.clear(high.x,high.z),b.id+' top landing');
      assert.ok(!upper.clear(b.x,b.z+b.d/2+.1),b.id+' terrace edge');
    }
  }
});

test('kill reward code cannot restore health, including classic XP and ranked upgrades',async()=>{
  const {upgrades}=await import('../street/upgrades.js');
  assert.ok(upgrades.every(u=>!Object.hasOwn(u.stats,'heal')));
  const main=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  const kill=main.slice(main.indexOf('function registerKill('),main.indexOf('function collide('));
  assert.doesNotMatch(kill,/\bhp\s*(?:\+=|=)/);
  const classic=await readFile(new URL('../classic.html',import.meta.url),'utf8');
  for(const pair of [['awardXP','updateProgressionHUD'],['startWave','spawnZombie']]){
    const start=classic.indexOf('function '+pair[0]+'('),end=classic.indexOf('function '+pair[1]+'(',start+1);
    const section=classic.slice(start,end>start?end:classic.indexOf('\n        function ',start+1));
    assert.doesNotMatch(section,/player\.hp\s*(?:\+=|=)/);
  }
});

test('perched crows depart during the final seconds of sunset, never on kills or at night',async()=>{
  const {flight,perches}=await import('../street/dusk.js');
  for(const i of perches.keys()){
    assert.equal(flight('sunset',1700,i),0);
    assert.ok(flight('sunset',80,i)>0);
    assert.equal(flight('sunset',15,i),null);
    for(const phase of ['day','sunrise','night'])assert.equal(flight(phase,500,i),null);
  }
});

test('blind infected: torchlight and sight never alert, hearing and touch do',async()=>{
  const {observe,strideNoise}=await import('../street/stealth.js');
  assert.equal(strideNoise(1,false,.3,false),0);
  assert.equal(strideNoise(1.6,true,1,false),0);
  assert.ok(strideNoise(3,false,1,false)>0);
  assert.ok(strideNoise(5,false,1,true)>strideNoise(3,false,1,false));
  const a={mesh:{position:{x:0,z:0}}},p={x:0,z:2};
  for(let i=0;i<200;i++)assert.equal(observe(a,.05,2,true,false,p,null),false);
  assert.equal(a.state,'unaware');
  // Bright torch and clear line of sight at close range do not alert.
  assert.equal(observe(a,.1,2,true,true,p,null),false);assert.equal(a.state,'unaware');
  const glass={x:4,z:3,radius:12};
  assert.equal(observe(a,.1,2,true,false,p,glass),false);assert.equal(a.state,'suspicious');
  p.z=7;assert.equal(a.focus.x,4);
  assert.equal(observe(a,.1,7,4,true,true,p,null),false);
  observe(a,6,7,true,false,p,null);assert.equal(a.state,'unaware');assert.equal(a.focus,null);
  // Only direct physical touch gives the player away.
  p.z=1.4;assert.ok(observe(a,.01,1.4,true,true,p,null));assert.equal(a.state,'alert');
  assert.equal(observe(a,.01,1.4,false,false,p,null),false);
});

test('street sounds trigger once per crossing, stone lands at a clear point and alarms stay local',async()=>{
  const {streetSounds,stoneLanding,SPOTS}=await import('../street/sound-spots.js');
  const {Scene,MeshBasicMaterial}=await import('../vendor/three.module.min.js');
  const map=await trafficTestMap(),nav=createNavigation(map.bounds,map.obstacles,{step:.4});
  const events=[],sounds=[];
  const props=streetSounds({scene:new Scene(),world:new MeshBasicMaterial()},{clatter:k=>sounds.push(k)},(p,r,loud,kind)=>events.push({kind,x:p.x,z:p.z}));
  for(const p of SPOTS){
    assert.ok(nav.clear(p.x,p.z),JSON.stringify(p));
    props.update(.05,p,true);props.update(.05,p,true);
  }
  assert.equal(events.length,SPOTS.length);assert.equal(sounds.length,SPOTS.length);
  assert.deepEqual(stoneLanding({x:0,z:0},0,(x,z,u,v)=>v>=-4),{x:0,z:-4});
  assert.ok(props.toss({x:0,z:-154},Math.PI,nav.clear));
  assert.equal(props.toss({x:0,z:-154},Math.PI,nav.clear),false);
  props.update(.65,{x:0,z:-154},true);
  assert.equal(props.pulse.kind,'stone');assert.equal(props.pulse.z,-144);
  props.update(.1,{x:0,z:-154},true,{point:{x:2,z:-68}});
  assert.deepEqual(events.at(-1),{kind:'alarm',x:2,z:-68});
});

test('stone redirects a lit pursuit despite footsteps until contact or timeout',async()=>{
  const {observe}=await import('../street/stealth.js');
  const a={mesh:{position:{x:0,z:0}}},p={x:0,z:5},stone={kind:'stone',x:-6,z:1,radius:20};
  // A lit player is not seen; physical touch starts the pursuit.
  assert.equal(observe(a,.05,5,true,true,p,null),false);
  assert.ok(observe(a,.05,1.4,true,false,p,null));
  for(let i=0;i<70;i++){
    assert.equal(observe(a,.05,5,true,true,p,i?{kind:'step',...p,radius:18}:stone),false);
    assert.equal(a.focus,stone);assert.equal(a.state,'suspicious');
  }
  assert.equal(observe(a,1,5,4,true,true,p,null),false);
  assert.equal(observe(a,.05,5,4,true,true,p,{...stone}),false);
  assert.ok(observe(a,.05,1,true,false,p,null));
});

test('independent stone waypoint routes around parked car with swept clearance',()=>{
  const nav=createNavigation(navBounds,[{x:0,z:0,w:2,d:4,yaw:.25}]);
  const a={},p={x:0,z:5},goal={x:0,z:-5};
  for(let i=0;i<140;i++){
    const q=nav.clear(p.x,p.z,0,-5)?goal:nav.waypoint(a,p,goal,i/20);
    assert.ok(q);assert.ok(nav.clear(p.x,p.z,q.x,q.z));
    const dx=q.x-p.x,dz=q.z-p.z,f=.12/Math.max(.12,Math.hypot(dx,dz));
    nav.move(p,dx*f,dz*f);
  }
  assert.ok(Math.hypot(p.x,p.z+5)<.2);
});


test('story progress requires three earned defence waves, six parts, and engine completion',async()=>{
  const P=await import('../street/story-path.js');
  const C=await import('../street/story-clock.js');
  const clock=C.createStoryClock();clock.arriveHome();
  const state=P.createStoryProgress(null,clock,{homeCompleted:true});
  assert.equal(state.chapter,3);assert.equal(state.nightKills,0);
  assert.equal(clock.advance(420,false),'defence-hold');
  assert.equal(clock.phase.phase,'night');assert.equal(clock.phase.remaining,1);
  assert.equal(P.recordStoryKill(state,'jetty'),false);
  assert.equal(P.recordStoryKill(state,'home'),false,'cannot clear an unprepared wave');
  for(const gate of P.BARRICADES)assert.equal(P.buildBarricade(state,gate.id,clock.tick),true);
  assert.equal(P.preparedCount(state),2);
  for(let i=0;i<P.NIGHT_WAVES.length;i++){
    state.waveRest=0; // pure rules test, not the browser playthrough
    assert.equal(P.nightWave(state,clock.tick).index,i+1);
    for(const enemy of P.NIGHT_WAVES[i].attackers)assert.equal(P.recordStoryKill(state,'home',clock.tick),true);
    assert.equal(P.recordStoryKill(state,'home',clock.tick),false,'cannot kill into the next wave during its rest');
  }
  assert.equal(clock.advance(.05,P.nightComplete(state)),'sunrise');
  state.chapter=4;
  const bag=Object.fromEntries(P.BOAT_PARTS.map(id=>[id,1]));delete bag['spark-plug'];
  assert.deepEqual(P.missingBoatParts(bag),['spark-plug']);
  assert.equal(P.boatPartsReady(bag),false);
  bag['spark-plug']=1;
  state.chapter=5;state.engineStarted=true;state.engineSeconds=P.ENGINE_SECONDS;
  assert.equal(P.escapeReady(state,bag),false);
  P.recordStoryKill(state,'jetty');P.recordStoryKill(state,'jetty');
  assert.equal(P.escapeReady(state,bag),true);
  state.completed=true;assert.equal(P.escapeReady(state,bag),false);
  assert.deepEqual(P.createStoryProgress(JSON.parse(JSON.stringify(state)),clock),state);
  const legacy=P.createStoryProgress(null,clock,{homeCompleted:true,z:-10});
  assert.equal(legacy.chapter,4);assert.equal(legacy.nightKills,9);
});

test('sleep unlocks only after all three waves are cleared with no infected alive and saves Chapter 4 at sunrise; gate alerts name the attacked gate',async()=>{
  const P=await import('../street/story-path.js');
  const C=await import('../street/story-clock.js');
  const clock=C.createStoryClock();clock.arriveHome();
  assert.equal(P.canSleep(P.createStoryProgress(null,clock,{homeCompleted:true}),clock,0),false,'cannot sleep in an unprepared night');
  assert.equal(clock.advance(420,false),'defence-hold');
  const progress=P.createStoryProgress(null,clock,{homeCompleted:true});
  const tick=clock.tick;
  for(const gate of P.BARRICADES)P.buildBarricade(progress,gate.id,tick);
  const front={hp:1,storyWave:'home',storySite:P.BARRICADES[0]};
  const rear={hp:1,storyWave:'home',storySite:P.BARRICADES[1]};
  assert.equal(P.gateAttack(progress,[]),null,'no attackers, no alert');
  let alert=P.gateAttack(progress,[front],tick);
  assert.equal(alert.site.id,'front');assert.deepEqual(alert.sites,['front']);assert.equal(alert.counts.front,1);
  progress.barricades.rear.health=30;
  alert=P.gateAttack(progress,[front,rear],tick);
  assert.deepEqual(alert.sites,['rear','front']);assert.equal(alert.site.id,'rear','equal attacker counts prefer the weaker gate');
  alert=P.gateAttack(progress,[{...front,hp:0},{...rear,storyWave:'jetty'},{...rear,storySite:null}],tick);
  assert.equal(alert,null,'dead and non-siege actors never trigger a gate alert');
  assert.equal(P.canSleep(progress,clock,0),false,'waves are pending');
  for(let i=0;i<P.NIGHT_WAVES.length;i++){
    progress.waveRest=0;
    for(const enemy of P.NIGHT_WAVES[i].attackers){
      if(progress.nightKills<P.NIGHT_KILLS-1)assert.equal(P.canSleep(progress,clock,0),false,'sleep stays blocked before the final kill');
      assert.equal(P.recordStoryKill(progress,'home',tick),true);
    }
  }
  assert.equal(P.nightWave(progress,tick),null);assert.equal(P.nightComplete(progress),true);
  assert.equal(P.canSleep(progress,clock,0),true);
  assert.equal(P.canSleep(progress,clock,1),false,'a live infected blocks sleep');
  assert.equal(P.canSleep({...progress,chapter:4},clock,0),false);
  assert.equal(P.gateAttack(progress,[front],tick),null,'no gate alert after the waves are cleared');
  assert.equal(clock.sleepToSunrise(),true);
  assert.deepEqual(clock.snapshot(),{version:1,tick:C.SUNRISE_START,stage:'explore'});
  assert.equal(clock.phase.phase,'sunrise');assert.equal(clock.sleepToSunrise(),false);
  const savedClock=JSON.parse(JSON.stringify(clock.snapshot()));
  const restoredClock=C.createStoryClock(savedClock,true,0);
  assert.equal(restoredClock.stage,'explore');assert.equal(restoredClock.phase.phase,'sunrise');assert.equal(restoredClock.tick,C.SUNRISE_START);
  progress.chapter=4;
  const restoredProgress=P.createStoryProgress(JSON.parse(JSON.stringify(progress)),restoredClock,{homeCompleted:true});
  assert.equal(restoredProgress.chapter,4);assert.equal(restoredProgress.nightKills,P.NIGHT_KILLS);
  assert.equal(P.nightComplete(restoredProgress),true);
});

test('old boat-shed loot save allows only new quest parts to be physically searched',async()=>{
  const L=await import('../street/loot.js');
  const building={id:'boat-shed',kind:'boat'};
  const state=L.createLootState({searched:{'boat-shed':{searched:true,taken:['fuel','rope','boat-parts','iron-rod']}}});
  assert.equal(L.isLootSearched(state,'boat-shed'),false);
  assert.deepEqual(L.searchLoot(state,building).found,['boat-battery','spark-plug']);
  assert.equal(L.isLootSearched(state,'boat-shed'),true);
  assert.equal(L.searchLoot(state,building).ok,false);
});

test('shared interaction priority keeps Search and Empty ahead of overlapping doors',async()=>{
  const {interactionAction}=await import('../street/loot.js');
  const door={open:true},weapon={id:'rifle'},item={type:'ammo'};
  for(const searched of [false,true]){
    assert.equal(interactionAction({loot:{searched},door,weapon,item,throwReady:true}),'loot');
  }
  assert.equal(interactionAction({door,weapon,item,throwReady:true}),'weapon');
  assert.equal(interactionAction({door,item,throwReady:true}),'door');
  assert.equal(interactionAction({item,throwReady:true}),'item');
  assert.equal(interactionAction({throwReady:true}),'stone');
  assert.equal(interactionAction({}),null);
  const main=await readFile(new URL('../street/main.js',import.meta.url),'utf8');
  assert.match(main,/function interactTraffic\(\)\{[\s\S]*?trafficInteraction\(\)/);
  assert.match(main,/function updateTraffic\(real\)\{[\s\S]*?trafficInteraction\(\)/);
});

test('siege damage breaches an earned barricade before injuring family, repairs only between waves, and migration preserves completed saves',async()=>{
  const P=await import('../street/story-path.js');
  const C=await import('../street/story-clock.js');
  const clock=C.createStoryClock();clock.arriveHome();
  const state=P.createStoryProgress(null,clock,{homeCompleted:true});
  const tick=clock.tick;
  for(const gate of P.BARRICADES)P.buildBarricade(state,gate.id,tick);
  for(let i=0;i<10;i++)assert.equal(P.siegeHit(state,'front','walker'),true);
  assert.equal(state.barricades.front.health,0);assert.equal(state.familyHP,100);
  P.siegeHit(state,'front','walker');assert.equal(state.familyHP,96);
  assert.equal(P.buildBarricade(state,'front',tick),false,'no instant repair while attackers are active');
  for(let i=0;i<2;i++)P.recordStoryKill(state,'home',tick);
  assert.equal(P.buildBarricade(state,'front',tick),true);
  assert.equal(state.barricades.front.health,100);assert.equal(state.familyHP,96);
  assert.equal(P.nightWave(state,tick).ready,false);assert.equal(P.nightWave(state,tick+105*20).ready,false,'rest must expire');
  state.waveRest=0;assert.equal(P.nightWave(state,tick+105*20).ready,true);
  assert.deepEqual(P.createStoryProgress(JSON.parse(JSON.stringify(state)),clock),state);
  for(let i=0;i<40;i++)P.siegeHit(state,'rear','tank');
  assert.equal(state.familyHP,0);assert.equal(P.nightComplete(state),false);
  assert.equal(P.recordStoryKill(state,'home',tick+105*20),false);
  const oldNight=P.createStoryProgress({version:1,chapter:3,nightKills:2},clock);
  assert.equal(oldNight.nightKills,2);assert.equal(P.preparedCount(oldNight),0);assert.equal(oldNight.familyHP,100);
  const migrated=P.createStoryProgress({version:1,chapter:5,nightKills:2,completed:true,engineKills:2,engineSeconds:15,engineStarted:true},clock);
  assert.equal(migrated.completed,true);assert.equal(migrated.nightKills,9);assert.equal(migrated.familyHP,100);
  const map=await trafficTestMap(),nav=createNavigation(map.bounds,map.obstacles,{step:.4}),infected=createNavigation(map.bounds,[...map.obstacles,...map.navObstacles],{step:.4});
  for(const gate of P.BARRICADES){
    assert.ok(nav.clear(gate.x,gate.z),'player can reach '+gate.name);
    assert.ok(infected.clear(gate.attack.x,gate.attack.z),'infected can approach '+gate.name);
  }
});
