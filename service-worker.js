const CACHE = 'avtovip-shell-vg39-static-1';
const CATALOG_CACHE='avtovip-catalog-art-vg38';
const STATIC = [
  "./assets/i18n/core.js?av=vg39",
  "./assets/i18n/ui.css?v=24",
  "./assets/img/flags/az.svg",
  "./assets/img/flags/en.svg",
  "./assets/img/flags/tr.svg",
  "./assets/img/flags/ka.svg",
  "./assets/img/flags/ru.svg",
  "./assets/img/flags/countries.svg",
  "./assets/img/flags/ar.svg",

  "./assets/i18n/ui-vg39.json?v=39",
  "./assets/i18n/az.json?v=39",
  "./assets/i18n/en.json?v=39",
  "./assets/i18n/ru.json?v=39",
  "./assets/i18n/tr.json?v=39",
  "./assets/i18n/ka.json?v=39",
  "./assets/i18n/ar.json?v=39",

  "./admin/css/admin.css?av=524957ac547a",
  "./admin/js/admin-places.js?av=vg28",
  "./admin/js/admin.js?av=vg28",
  "./admin/js/languages.js?av=vg39",
  "./assets/css/app.css?av=3b6ed49f2a29",
  "./assets/css/chat-emoji.css?av=214056f56358",
  "./assets/css/detail-final-v124.css?av=vg38",
  "./assets/css/patch11.css?av=03817c3c1c54",
  "./assets/css/places/places.css?av=vg37",
  "./assets/css/profile-final.css?av=vg31",
  "./assets/css/profile-final.css?av=vg35",
  "./assets/css/ui-pro.css?av=vg37",
  "./assets/css/vehicle-categories.css?av=996c2945047b",
  "./assets/data/places/categories.js?av=a4cbb381928a",
  "./assets/data/places/regional-pois.js?av=vg32",
  "./assets/img/brand/AvtoVIP-like-logo.webp",
  "./assets/img/brand/icon-192.png",
  "./assets/img/brand/icon-512.png",
  "./assets/img/brand/logo.png",
  "./assets/img/loading/world.webp",
  "./assets/js/app.js?av=vg38",
  "./assets/js/chat-emoji.js?av=df47cd086fc4",
  "./assets/js/feed-v20.js?av=vg37",
  "./assets/js/reel-posters.js?av=vg33",
  "./assets/css/reels-ios.css?av=vg34",
  "./assets/js/international.js?av=vg31",
  "./assets/js/patch11.js?av=vg28",
  "./assets/js/places/place-add.js?av=vg25",
  "./assets/js/places/place-i18n.js?av=vg38",
  "./assets/js/places/places.js?av=vg37",
  "./assets/js/places/profile-places.js?av=e1e0c81d7191",
  "./assets/js/profile-final.js?av=vg39",
  "./assets/js/settings-policies.js?av=vg29",
  "./assets/js/social.js?av=vg38",
  "./assets/js/supabase.js?av=vg32",
  "./assets/js/ui-pro.js?av=vg39",
  "./assets/js/vehicle-categories.js?av=vg38",
  "./assets/js/velozago.js?av=9f802a9b6abd",
  "./assets/js/plans.js?av=vg39",
  "./assets/img/identity/vip-frame.webp",
  "./assets/img/identity/premium-frame.webp",
  "./assets/img/identity/vip-frame.gif",
  "./assets/img/identity/premium-frame.gif",
  "./assets/img/identity/velozago-verified-dealer.webp",
  "./site.webmanifest"
];
const scope = self.registration.scope;
const shellUrls = new Set([
  "./ayarlar.html",
  "./elan-ver.html",
  "./elan.html",
  "./explore.html",
  "./hekaye-ver.html",
  "./index.html",
  "./lent.html",
  "./login.html",
  "./logo-yoxlama-8f3c.html",
  "./mesajlar.html",
  "./muqayise.html",
  "./place-add.html",
  "./places.html",
  "./post-ver.html",
  "./profile.html",
  "./reels.html",
  "./reset-password.html",
  "./sevimliler.html",
  "./user.html"
].map(path => new URL(path, scope).href));
shellUrls.add(scope);
const staticUrls = new Set(STATIC.map(path => new URL(path, scope).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Fetch all release assets together. An incomplete release leaves the active Worker intact.
    await cache.addAll([...staticUrls].map(url => new Request(url, {cache:'reload'})));
    const art=await caches.open(CATALOG_CACHE);
    await Promise.allSettled(["assets/img/vehicle-categories/agriculture.webp", "assets/img/vehicle-categories/aircraft.webp", "assets/img/vehicle-categories/car.webp", "assets/img/vehicle-categories/caravan-other.webp", "assets/img/vehicle-categories/commercial.webp", "assets/img/vehicle-categories/construction.webp", "assets/img/vehicle-categories/motorcycle.webp", "assets/img/vehicle-categories/watercraft.webp"].map(path=>art.add(new URL(path,scope).href)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name !== CACHE && name !== CATALOG_CACHE && name.startsWith('avtovip-')) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

async function networkFirst(request, cacheKey) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request, {cache:'no-cache'});
    if (response.ok && !response.redirected) void cache.put(cacheKey,response.clone()).catch(() => {});
    return response;
  } catch {
    return await cache.match(cacheKey) || Response.error();
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('Authorization') || request.headers.has('Range') || request.destination==='video' || request.destination==='audio') return;
  const url = new URL(request.url);
  if (url.origin!==self.location.origin){
    const fonts=url.origin==='https://cdnjs.cloudflare.com'&&url.pathname.startsWith('/ajax/libs/font-awesome/6.7.2/');
    const sdk=url.href==='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
    if((fonts||sdk)&&request.credentials!=='include')event.respondWith(asset(request,sdk));
    return;
  }
  if (!url.href.startsWith(scope)) return;
  if(/^\/assets\/i18n\/[a-zA-Z0-9-]+\.json$/.test(url.pathname)){
    event.respondWith(networkFirst(request,request));return
  }
  if(/^\/assets\/img\/(?:vehicle-categories|brand-logos)\//.test(url.pathname)){
    event.respondWith(catalogArt(request));return
  }
  if(url.pathname.startsWith('/assets/img/flags/')){
    event.respondWith(asset(request));return
  }

  if (request.mode === 'navigate') {
    const shell = new URL(url.pathname,url.origin).href;
    if (shellUrls.has(shell)) {
      // Never persist redirects or callback/query-specific responses.
      if (!url.search) event.respondWith(networkFirst(request,shell));
      else event.respondWith(fetch(request,{cache:'no-cache'}).catch(async () => (await caches.open(CACHE)).match(shell).then(hit => hit || Response.error())));
    }
    return;
  }

  if (!staticUrls.has(url.href) && !/\.(?:css|js|webmanifest|png|jpg|jpeg|webp|svg|ico)$/.test(url.pathname)) return;
  if (staticUrls.has(url.href)) {
    event.respondWith((async () => (await (await caches.open(CACHE)).match(request)) || fetch(request))());
  } else {
    event.respondWith(networkFirst(request,request));
  }
});

async function asset(request,refresh=false){
 const cache=await caches.open(CACHE),hit=await cache.match(request);
 if(hit&&(!refresh||Date.now()-Date.parse(hit.headers.get('date')||'')<3600000))return hit;
 try{
   const res=await fetch(request);
   if(res.ok||res.type==='opaque')await cache.put(request,res.clone()).catch(()=>{});
   else if(hit)return hit;
   return res
 }catch(e){if(hit)return hit;throw e}
}

async function catalogArt(request){const cache=await caches.open(CATALOG_CACHE);const hit=await cache.match(request);if(hit)return hit;const res=await fetch(request);if(res.ok&&!res.redirected)await cache.put(request,res.clone()).catch(()=>{});return res}
