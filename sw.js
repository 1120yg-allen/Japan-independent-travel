/* 離線版：有網路時永遠抓最新頁面，沒網路（或 4 秒內連不上）才用手機裡存的版本 */
const CACHE = "yz-trip-v1";
const HOME = new URL("./", self.registration.scope).href;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.add(new Request(HOME, {cache:"reload"}))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith("yz-trip-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function page(req){
  const cache = await caches.open(CACHE);
  const saved = await cache.match(HOME);
  const net = fetch(req, {cache:"no-cache"}).then(async r => {
    if (r.ok && r.type === "basic" && !r.redirected) await cache.put(HOME, r.clone());
    return r;
  });
  if (!saved) return net;
  net.catch(() => {});
  const late = new Promise(ok => setTimeout(() => ok(saved.clone()), 4000));
  return Promise.race([net.then(r => r.status >= 500 ? saved.clone() : r).catch(() => saved.clone()), late]);
}
async function font(req){
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok || r.type === "opaque") cache.put(req, r.clone());
  return r;
}
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (e.request.mode === "navigate" && (u.origin + u.pathname === HOME || u.origin + u.pathname === HOME + "index.html")) e.respondWith(page(e.request));
  else if (u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com") e.respondWith(font(e.request));
});
