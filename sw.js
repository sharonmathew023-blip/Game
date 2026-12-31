// Cache the whole offline shell. Bump VERSION after any content change.
// Network-first keeps online players on the newest files. The new worker takes
// over at once, clears old Dead Zone caches and reloads pages that old workers held.
const VERSION='dz71';
const PREFIX='dead-zone-shell-';
const SHELL=PREFIX+VERSION;
const ASSETS=[
  './index.html',
  './manifest.webmanifest',
  './street/main.js',
  './street/gameplay.js',
  './street/motion.js',
  './street/enemy-combat.js',
  './street/vehicle-detail.js',
  './street/climate.js',
  './street/story-clock.js',
  './street/story-path.js',
  './street/survival-report.js',
  './street/health.js',
  './street/buildings.js',
  './street/architecture.js',
  './assets/fonts/NotoSansMalayalam-Regular.ttf',
  './street/world-layout.js',
  './street/companion.js',
  './street/story-kit.js',
  './street/opening.js',
  './street/cloud.js',
  './street/firebase-config.js',
  './street/blocks.js',
  './street/ragdolls.js',
  './street/progress.js',
  './street/meta.js',
  './street/kerala.js',
  './street/navigation.js',
  './street/open-world.js',
  './street/traffic.js',
  './street/levels.js',
  './street/models.js',
  './street/infected.js',
  './street/renderer.js',
  './street/shaders.js',
  './street/storm.js',
  './street/effects.js',
  './street/dusk.js',
  './street/stealth.js',
  './street/crows.js',
  './street/noises.js',
  './street/people.js',
  './street/sound-spots.js',
  './street/weapon.js',
  './street/guns.js',
  './street/upgrades.js',
  './street/waves.js',
  './street/ballistics.js',
  './street/hits.js',
  './street/body.js',
  './street/spawns.js',
  './street/hazards.js',
  './street/arsenal.js',
  './street/guide.js',
  './street/controls.js',
  './street/audio.js',
  './street/loot.js',
  './street/settings.js',
  './street/geometry.js',
  './street/textures.js',
  './street/map.js',
  './street/hints.js',
  './street/lod.js',
  './street/quality.js',
  './street/scene-check.js',
  './street/name-entry.js',
  './street/dressing.js',
  './vendor/three.module.min.js'
];
const OPTIONAL=[
  './assets/infected.glb.gz',
  './assets/tank.glb.gz',
  './assets/road.webp',
  './assets/wall.webp',
  ...['explosion','frog-1','frog-2','groan-1','groan-2','groan-3',
    'rain','shot-rifle','shot-shotgun','shot-sniper'].map(name=>'./assets/audio/'+name+'.ogg'),
  './classic.html',
  './assets/pwa/icon-192.png',
  './assets/pwa/icon-512.png',
  './assets/pwa/maskable-512.png'
];

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(SHELL);
    const fresh=url=>new Request(url,{cache:'reload'});
    await cache.addAll(ASSETS.map(fresh));
    await Promise.allSettled(OPTIONAL.map(url=>cache.add(fresh(url))));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    // Keep other apps on the same GitHub Pages origin intact.
    await Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==SHELL).map(key=>caches.delete(key)));
    await self.clients.claim();
    const pages=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const page of pages){try{page.postMessage({type:'DZ_SW_ACTIVATED',version:VERSION})}catch{}}
    // Pages controlled by an older worker reload once to drop old files.
    const hadOld=keys.some(k=>k.startsWith(PREFIX)&&k!==SHELL);
    // Do not await navigation: activate must finish or the navigation stalls.
    if(hadOld)for(const page of pages){try{page.navigate(page.url).catch(()=>{})}catch{}}
  })());
});

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||!request.url.startsWith(self.registration.scope))return;
  const url=new URL(request.url);
  const home=request.mode==='navigate'&&url.pathname===new URL(self.registration.scope).pathname;
  // Network-first: online players get fresh files, offline falls back to cache.
  event.respondWith((async()=>{
    try{
      const fresh=await fetch(request,{cache:'no-cache'});
      if(fresh&&fresh.ok){
        try{const cache=await caches.open(SHELL);await cache.put(home?'./index.html':request,fresh.clone())}catch{}
      }
      return fresh;
    }catch{
      const cache=await caches.open(SHELL);
      const cached=await cache.match(home?'./index.html':request,{ignoreSearch:true});
      if(cached)return cached;
      return new Response('Offline',{status:503,headers:{'Content-Type':'text/plain'}});
    }
  })());
});
