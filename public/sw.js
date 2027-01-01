/* Minimal offline-first service worker: caches the app shell and same-origin GETs. */
const CACHE = "lumora-v3";
const SHARE = "lumorama-share";
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["./", "./index.html", "./manifest.webmanifest", "./icon.svg"])).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== SHARE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method === "POST" && new URL(req.url).pathname.endsWith("/share-target")) {
    e.respondWith((async () => {
      try {
        const form = await req.formData();
        const c = await caches.open(SHARE);
        let i = 0;
        for (const f of form.getAll("photos")) await c.put("./shared/" + Date.now() + "-" + i++, new Response(f, { headers: { "content-type": f.type, "x-time": String(Date.now()) } }));
      } catch (err) { console.error(err); }
      return Response.redirect("./#/app/editor/new", 303);
    })());
    return;
  }
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin && url.pathname.startsWith("/cinematic/") && url.pathname.endsWith(".mp4")) return;
  if (url.origin !== location.origin && !/picsum|fonts\.(googleapis|gstatic)/.test(url.host)) return;
  // Pages: newest version first, saved copy only when offline.
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then((res) => {
        if (res.ok && (res.headers.get("content-type") || "").includes("text/html")) {
          const copy = res.clone();
          e.waitUntil(caches.open(CACHE).then((c) => c.put("./index.html", copy)));
        }
        return res;
      }).catch(() => caches.match("./index.html").then((hit) => hit || Response.error()))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => hit || (req.mode === "navigate" ? caches.match("./index.html") : Response.error()));
      return hit || net;
    })
  );
});
