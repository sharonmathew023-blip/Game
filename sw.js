// Cache the whole offline shell. Bump VERSION after any content change so the
// new copy replaces the old one on the next visit.
const VERSION='dz-v3';
const SHELL='dead-zone-shell-'+VERSION;
const ASSETS=[
  './',
  './index.html',
  './manifest.webmanifest',
  './street/main.js',
  './street/cloud.js',
  './street/progress.js',
  './street/meta.js',
  './street/kerala.js',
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
  './vendor/three.module.min.js',
  './classic.html',
  './assets/pwa/icon-192.png',
  './assets/pwa/icon-512.png',
  './assets/pwa/maskable-512.png'
];

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(SHELL);
    // Add one file at a time so a single missing asset does not block the whole install.
    for(const url of ASSETS){
      try{await cache.add(new Request(url,{cache:'reload'}))}catch(err){console.warn('Could not cache',url)}
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k!==SHELL).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin)return;

  // App navigation: offline first, then network for a fresh copy.
  if(request.mode==='navigate'){
    event.respondWith((async()=>{
      const cache=await caches.match('./index.html',{ignoreSearch:true});
      if(cache)return cache;
      try{return await fetch(request)}catch{return new Response('Offline',{status:503,headers:{'Content-Type':'text/plain'}})}
    })());
    return;
  }

  // Everything else: cache first, then network, and save a copy for the next visit.
  event.respondWith((async()=>{
    const cache=await caches.open(SHELL);
    const cached=await cache.match(request,{ignoreSearch:true});
    if(cached)return cached;
    try{
      const response=await fetch(request);
      if(response&&response.ok&&response.type==='basic')cache.put(request,response.clone());
      return response;
    }catch{
      return new Response('',{status:504,statusText:'Offline'});
    }
  })());
});

self.addEventListener('message',event=>{
  if(event.data==='SKIP_WAITING')self.skipWaiting();
});
