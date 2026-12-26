// The build id is in this script's URL, so every deploy installs a new worker with its own cache.
const CACHE = `lnmb-${new URL(self.location.href).searchParams.get("v")}`;
const PAGES = ["/", "/grave", "/saved", "/about", "/account"];
const DATA = "/api/directory";

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const assets = new Set(["/icon-192.png", "/manifest.webmanifest"]);
    await Promise.all(PAGES.map(async (page) => {
      const response = await fetch(page, { cache: "reload" });
      if (!response.ok) throw new Error(`${page}: ${response.status}`);
      await cache.put(page, response.clone());
      for (const [path] of (await response.text()).matchAll(/\/_next\/static\/[^"'\\\s)]+/g)) assets.add(path);
    }));
    await cache.addAll([...assets]);
    // Search still works online without this, so it mustn't block the install.
    await cache.add(DATA).catch(() => {});
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith("lnmb-") && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

async function networkFirst(request, key) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok && !response.redirected) await cache.put(key, response.clone());
    return response;
  } catch (error) {
    const saved = await cache.match(key);
    if (saved) return saved;
    throw error;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  // Mapbox is never cached: its terms don't allow it. Accounts and photos stay out of the cache too.
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname === DATA) event.respondWith(networkFirst(request, DATA));
  else if (request.mode === "navigate" && PAGES.includes(url.pathname)) event.respondWith(networkFirst(request, url.pathname));
  else if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const saved = await cache.match(request);
      if (saved) return saved;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })());
  }
});
