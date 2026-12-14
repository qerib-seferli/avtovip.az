const CACHE = 'avtovip-shell-20261214-google-profile';
const STATIC = [
  "./assets/img/brand/AvtoVIP-like-logo.webp",
  "./assets/js/social.js?av=7800e11542d2",
  "./assets/js/patch11.js?av=9b8a4f139193",
  "./assets/js/app.js?av=3a78cd07df75",
  "./assets/js/app.js?av=579ac8938a03",
  "./assets/js/app.js?av=91724d5f4d95",
  "./assets/css/ui-pro.css?av=a684a43a6c4d",
  "./assets/js/app.js?av=957de81435ee",
  "./assets/js/social.js?av=3909dcc9c9a2",
  "./assets/css/ui-pro.css?av=daefa24ab2b4",
  "./assets/js/app.js?av=033634479df7",
  "./assets/js/supabase.js?av=fe7e489d4b1a",
  "./assets/js/app.js?av=9941d8a90d84",
  "./assets/js/feed-v20.js?av=5b611dfb2c00",
  "./assets/js/social.js?av=3623e7a38800",
  "./assets/js/app.js?av=2e313bf86cc4",
  "./assets/css/chat-emoji.css?av=214056f56358",
  "./assets/js/chat-emoji.js?av=df47cd086fc4",
  "./admin/css/admin.css?av=524957ac547a",
  "./admin/js/admin-places.js?av=855110e68fa3",
  "./admin/js/admin.js?av=62bb5103387d",
  "./assets/css/app.css?av=3b6ed49f2a29",
  "./assets/css/detail-final-v124.css?av=c6e8f0bcabd1",
  "./assets/css/patch11.css?av=03817c3c1c54",
  "./assets/css/places/places.css?av=cf70c7430ebe",
  "./assets/css/profile-final.css?av=84a2b26d2a85",
  "./assets/css/ui-pro.css?av=f707894a1bf6",
  "./assets/css/ui-pro.css?av=85a1bf9aa620",
  "./assets/css/vehicle-categories.css?av=996c2945047b",
  "./assets/data/places/categories.js?av=a4cbb381928a",
  "./assets/img/brand/icon-192.png",
  "./assets/img/brand/icon-512.png",
  "./assets/img/brand/logo.png",
  "./assets/img/loading/world.webp",
  "./assets/js/app.js?av=1fffba9e7c4d",
  "./assets/js/app.js?av=5b51cc4afcb3",
  "./assets/js/feed-v20.js?av=33b140eb9506",
  "./assets/js/international.js?av=f609b8cefcdb",
  "./assets/js/patch11.js?av=d50b31fd410a",
  "./assets/js/places/place-add.js?av=1db30b6aa285",
  "./assets/js/places/place-i18n.js?av=b653a4a80b4a",
  "./assets/js/places/places.js?av=90a18e483b97",
  "./assets/js/places/profile-places.js?av=e1e0c81d7191",
  "./assets/js/profile-final.js?av=fbdb5299fed6",
  "./assets/js/social.js?av=0435e5688ff9",
  "./assets/js/supabase.js?av=dad8abf6266d",
  "./assets/js/ui-pro.js?av=ea9b4b876151",
  "./assets/js/vehicle-categories.js?av=869e8c4b5f6e",
  "./site.webmanifest"
];
const scope = self.registration.scope;
const shellUrls = new Set([
  "./assets/js/settings-policies.js?av=e225eb0a42ac",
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
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name !== CACHE && name.startsWith('avtovip-')) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

async function networkFirst(request, cacheKey) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request, {cache:'no-cache'});
    if (response.ok && !response.redirected) await cache.put(cacheKey,response.clone()).catch(() => {});
    return response;
  } catch {
    return await cache.match(cacheKey) || Response.error();
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('Authorization')) return;
  const url = new URL(request.url);
  if (!url.href.startsWith(scope)) return;

  if (request.mode === 'navigate') {
    const shell = new URL(url.pathname,url.origin).href;
    if (shellUrls.has(shell)) {
      // Never persist redirects or callback/query-specific responses.
      if (!url.search) event.respondWith(networkFirst(request,shell));
      else event.respondWith(fetch(request,{cache:'no-cache'}).catch(async () => (await caches.open(CACHE)).match(shell).then(hit => hit || Response.error())));
    }
    return;
  }

  if (!/\.(?:css|js|webmanifest|png|jpg|jpeg|webp|svg|ico)$/.test(url.pathname)) return;
  if (staticUrls.has(url.href)) {
    event.respondWith((async () => (await (await caches.open(CACHE)).match(request)) || fetch(request))());
  } else {
    event.respondWith(networkFirst(request,request));
  }
});
