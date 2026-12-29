// Cache the whole offline shell. Bump VERSION after any content change so the
// new copy replaces the old one on the next visit.
const VERSION='dz-v17';
const PREFIX='dead-zone-shell-';
const SHELL=PREFIX+VERSION;
const ASSETS=[
  './index.html',
  './manifest.webmanifest',
  './street/main.js',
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
  './street/weapon.js',
  './street/guns.js',
  './street/upgrades.js',
  './street/waves.js',
  './street/ballistics.js',
  './street/hits.js',
  './street/body.js',
  './street/spawns.js',
  './street/controls.js',
  './street/audio.js',
  './street/settings.js',
  './street/geometry.js',
  './street/textures.js',
  './street/map.js',
  './street/hints.js',
  './street/lod.js',
  './street/quality.js',
  './street/dressing.js',
  './street/scene-check.js',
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
    // Switch versions only once the HTML and its entire module graph are cached.
    const fresh=url=>new Request(url,{cache:'reload'});
    await cache.addAll(ASSETS.map(fresh));
    await Promise.allSettled(OPTIONAL.map(url=>cache.add(fresh(url))));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    const retired=keys.filter(k=>k.startsWith(PREFIX)&&k!==SHELL);
    await Promise.all(retired.map(key=>caches.delete(key)));
    await self.clients.claim();
    // Only the broken v1 page needs an automatic reload. It already listens for this message.
    if(retired.includes(PREFIX+'dz-v1')){
      const pages=await self.clients.matchAll({type:'window'});
      for(const page of pages)page.postMessage('SKIP_WAITING');
    }
  })());
});

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||!request.url.startsWith(self.registration.scope))return;
  const url=new URL(request.url);
  const home=request.mode==='navigate'&&url.pathname===new URL(self.registration.scope).pathname;
  // Match the requested page so Classic never opens the main menu by mistake.
  event.respondWith((async()=>{
    const cache=await caches.open(SHELL);
    const cached=await cache.match(home?'./index.html':request,{ignoreSearch:true});
    if(cached)return cached;
    try{return await fetch(request)}
    catch{return new Response('Offline',{status:503,headers:{'Content-Type':'text/plain'}})}
  })());
});
