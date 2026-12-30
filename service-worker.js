const CACHE = 'avtovip-shell-vg45-1';
const PUBLIC_MEDIA_CACHE='avtovip-public-images-vg44';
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
  "./assets/css/detail-final-v124.css?av=vg45",
  "./assets/css/patch11.css?av=03817c3c1c54",
  "./assets/css/places/places.css?av=vg37",
  "./assets/css/profile-final.css?av=vg31",
  "./assets/css/profile-final.css?av=vg35",
  "./assets/css/ui-pro.css?av=vg45",
  "./assets/css/vehicle-categories.css?av=vg40",
  "./assets/data/places/categories.js?av=a4cbb381928a",
  "./assets/data/places/regional-pois.js?av=vg32",
  "./assets/img/brand/AvtoVIP-like-logo.webp",
  "./assets/img/brand/icon-192.png",
  "./assets/img/brand/icon-512.png",
  "./assets/img/brand/logo.png",
  "./assets/img/loading/world.webp",
  "./assets/js/app.js?av=vg45",
  "./assets/js/vg44-badge.js?av=vg44",
  "./assets/js/chat-emoji.js?av=df47cd086fc4",
  "./assets/js/feed-v20.js?av=vg44",
  "./assets/js/reel-posters.js?av=vg45",
  "./assets/css/reels-ios.css?av=vg34",
  "./assets/js/international.js?av=vg31",
  "./assets/js/patch11.js?av=vg28",
  "./assets/js/places/place-add.js?av=vg25",
  "./assets/js/places/place-i18n.js?av=vg38",
  "./assets/js/places/places.js?av=vg37",
  "./assets/js/places/profile-places.js?av=e1e0c81d7191",
  "./assets/js/profile-final.js?av=vg45",
  "./assets/js/settings-policies.js?av=vg29",
  "./assets/js/social.js?av=vg45",
  "./assets/js/supabase.js?av=vg44",
  "./assets/js/push.js?av=vg45",
  "./assets/js/ui-pro.js?av=vg45",
  "./assets/js/vehicle-categories.js?av=vg40",
  "./assets/js/velozago.js?av=9f802a9b6abd",
  "./assets/js/plans.js?av=vg45",
  "./assets/img/identity/vip-frame.webp",
  "./assets/img/identity/premium-frame.webp",
  "./assets/img/identity/vip-frame.gif",
  "./assets/img/identity/premium-frame.gif",
  "./assets/img/identity/velozago-verified-dealer.webp",
  "./assets/sounds/notification-01.mp3?av=vg42",
  "./assets/sounds/notification-02.mp3?av=vg42",
  "./assets/sounds/notification-03.mp3?av=vg42",
  "./assets/sounds/notification-04.mp3?av=vg42",
  "./assets/sounds/notification-05.mp3?av=vg42",
  "./assets/sounds/notification-06.mp3?av=vg42",
  "./assets/sounds/notification-07.mp3?av=vg42",
  "./assets/sounds/notification-08.mp3?av=vg42",
  "./assets/sounds/notification-09.mp3?av=vg42",
  "./assets/sounds/notification-10.mp3?av=vg42",
  "./assets/sounds/reaction.mp3?av=vg42",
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
      if (name !== CACHE && name !== CATALOG_CACHE && name !== PUBLIC_MEDIA_CACHE && name.startsWith('avtovip-')) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

async function networkFirst(request, cacheKey) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request, {cache:request.mode==='navigate'&&new URL(request.url).pathname.endsWith('/ayarlar.html')?'reload':'no-cache'});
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
    // Only anonymous, immutable-ID public images from the existing media hosts.
    // Never persist authenticated/private media, video, signed URLs or opaque responses.
    const publicMedia=(url.origin==='https://avtovip-media-api.seferovqerib09.workers.dev'&&/^\/v1\/media\/[0-9a-f-]{36}$/i.test(url.pathname))||(url.origin==='https://pihmvkhbeydfzfzjhjeb.supabase.co'&&url.pathname.startsWith('/storage/v1/object/public/'));
    if(publicMedia&&!url.search&&request.destination==='image'){event.respondWith(publicImage(request,event));return}

    const fonts=url.origin==='https://cdnjs.cloudflare.com'&&url.pathname.startsWith('/ajax/libs/font-awesome/6.7.2/');
    const sdk=url.href==='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
    if((fonts||sdk)&&request.credentials!=='include')event.respondWith(asset(request,sdk));
    return;
  }
  if (!url.href.startsWith(scope)) return;
  // Eyni adlı MP3 GitHub-da dəyişdirilərsə növbəti açılışda yenisi alınır. Offline halda keş saxlanılır.
  if(/^\/assets\/sounds\/(?:notification-(?:0[1-9]|10)|reaction)\.mp3$/.test(url.pathname)){
    event.respondWith(networkFirst(request,request));return
  }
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

// A hard size/count limit bounds disk use; only explicitly public responses are stored.
const MEDIA_MAX_BYTES=1024*1024,MEDIA_MAX_ITEMS=100;
let mediaWrites=Promise.resolve(),mediaPending=0;
async function publicImage(request,event){
  const key=new Request(request.url,{mode:'cors',credentials:'omit'});let cache;
  try{cache=await caches.open(PUBLIC_MEDIA_CACHE);const hit=await cache.match(key);if(hit){const expiry=Number(hit.headers.get('x-vg44-expiry'));if(expiry>Date.now())return hit;await cache.delete(key)}}catch{}
  let response;
  try{response=await fetch(key)}catch{return fetch(request)}
  if(!response.ok||response.redirected)return fetch(request);
  if(!cache)return response;
  const cc=response.headers.get('cache-control')||'',age=Number(cc.match(/(?:^|,)\s*max-age=(\d+)/i)?.[1]||0),type=response.headers.get('content-type')||'';
  if(!/^image\//i.test(type)||!/(?:^|,)\s*public(?:,|$)/i.test(cc)||/\b(?:private|no-store|no-cache)\b/i.test(cc)||!age||response.headers.get('vary')?.includes('*'))return response;
  const size=Number(response.headers.get('content-length')||0);
  if(size>MEDIA_MAX_BYTES||mediaPending>=4)return response;
  const clone=response.clone();mediaPending++;
  mediaWrites=mediaWrites.catch(()=>{}).then(async()=>{const reader=clone.body?.getReader();if(!reader)return;let total=0;const chunks=[];for(;;){const {value,done}=await reader.read();if(done)break;total+=value.byteLength;if(total>MEDIA_MAX_BYTES){void reader.cancel();return}chunks.push(value)}const blob=new Blob(chunks,{type});const headers=new Headers({'content-type':type,'x-vg44-expiry':String(Date.now()+Math.min(age,3600)*1000)});await cache.put(key,new Response(blob,{headers}));const keys=await cache.keys();for(const old of keys.slice(0,Math.max(0,keys.length-MEDIA_MAX_ITEMS)))await cache.delete(old)}).catch(()=>{}).finally(()=>mediaPending--);
  try{event.waitUntil(mediaWrites)}catch{}
  return response;
}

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

// VG41 — sistem bildirişləri və PWA ikonu sayğacı.
const PUSH_STATE_CACHE='vg-push-state-v1';
const PUSH_STATE_URL=new URL('/__vg_push_state__',self.location.origin).href;
const PUSH_LOGO=new URL('/assets/img/brand/icon-192.png',self.location.origin).href;
async function pushState(){
 try{const c=await caches.open(PUSH_STATE_CACHE);return await (await c.match(PUSH_STATE_URL))?.json()}catch{return null}
}
async function updatePushBadge(p){
 const s=await pushState();if(!s||s.uid!==p.recipient||s.sid!==p.subscription)return;
 const n=Math.max(0,Math.trunc(Number(p.count)||0)),at=Number(p.badgeAt)||0;
 if(at<Number(s.badgeAt||0))return; // Gec gələn köhnə paket sayğacı geri qaytarmasın.
 try{
  const c=await caches.open(PUSH_STATE_CACHE);await c.put(PUSH_STATE_URL,new Response(JSON.stringify({...s,count:n,badgeAt:at})));
 }catch{}
 try{if(n>0)await self.navigator.setAppBadge?.(n);else await self.navigator.clearAppBadge?.()}catch{}
}
function safePushUrl(value){
 try{const u=new URL(value,self.registration.scope);return u.origin===self.location.origin&&u.href.startsWith(self.registration.scope)&&!u.username&&!u.password?u.href:new URL('index.html?vgBell=1',self.registration.scope).href}catch{return self.registration.scope}
}
function safePushIcon(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:PUSH_LOGO}catch{return PUSH_LOGO}}
self.addEventListener('push',event=>event.waitUntil((async()=>{
 let p;try{p=event.data?.json()}catch{return}
 if(!p||p.v!==1||typeof p.body!=='string'||typeof p.tag!=='string')return;
 const s=await pushState();
 // Köhnə hesabın abunəliyinə gec çatan push şəxsi məlumat göstərməməlidir.
 if(!s||s.uid!==p.recipient||s.sid!==p.subscription)return;
 const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 // Açıq, fokuslu tətbiq MP3-ü səsləndirib cavab verərsə sistem səsi təkrarlanmır.
 // Cavab gəlmədikdə (kilid, bağlı tətbiq, autoplay bloklanması) OS bildirişi öz səsini saxlayır.
 const foreground=windows.find(c=>c.visibilityState==='visible'&&c.focused);
 let handled=false;
 if(foreground&&p.muted!==true){
  handled=await new Promise(resolve=>{
   const channel=new MessageChannel(),deadline=Date.now()+900;
   const done=value=>{clearTimeout(timer);channel.port1.close();resolve(value===true)};
   const timer=setTimeout(()=>done(false),1100);
   channel.port1.onmessage=e=>done(e.data);
   try{foreground.postMessage({type:'vg-push-sound',uid:p.recipient,sid:p.subscription,tag:p.tag,id:p.notification_id||p.tag,deadline},[channel.port2])}catch{done(false)}
  });
 }
 const current=await pushState();if(!current||current.uid!==p.recipient||current.sid!==p.subscription)return;
 const options={
  body:p.body.slice(0,700),icon:safePushIcon(p.icon),badge:PUSH_LOGO,
  tag:p.tag.slice(0,160),renotify:!!p.tag&&!handled&&p.silent!==true,silent:handled||p.silent===true,
  lang:String(p.lang||'az'),dir:p.dir==='rtl'?'rtl':'ltr',
  timestamp:Number(p.badgeAt)||Date.now(),
  data:{url:safePushUrl(p.url),recipient:p.recipient,subscription:p.subscription}
 };
 // Native OS seçdiyi formada brend adı, ikon/avatar və status nişanını göstərir.
 await self.registration.showNotification('VelozaGo',options);
 await updatePushBadge(p);
 windows.forEach(c=>c.postMessage({type:'vg-push-refresh'}));
})()));
self.addEventListener('notificationclick',event=>{
 if(!event.notification.tag.startsWith('vg-'))return;
 event.notification.close();
 event.waitUntil((async()=>{
  const s=await pushState(),d=event.notification.data||{};
  if(!s||s.uid!==d.recipient||s.sid!==d.subscription)return;
  const url=safePushUrl(d.url);
  const wins=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const exact=wins.find(c=>c.url===url);if(exact){await exact.focus();return}
  const existing=wins.find(c=>c.focused)||wins.find(c=>c.visibilityState==='visible')||wins[0];
  if(existing){try{const c=await existing.navigate(url);if(c){await c.focus();return}}catch{}}
  await self.clients.openWindow(url);
 })());
});
self.addEventListener('pushsubscriptionchange',event=>event.waitUntil((async()=>{
 // Yeni endpoint yalnız aktiv auth sessiyası ilə serverdə qeyd edilə bilər.
 const wins=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 wins.forEach(c=>c.postMessage({type:'vg-push-resubscribe'}));
})()));
