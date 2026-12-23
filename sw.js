// Офлайн-режим: сначала сеть, при её отсутствии — сохранённая копия. Ничего не отправляет.
const CACHE = "tramplin-202612230702";
const CORE = ["./", "index.html", "srochno.html", "marshrut.html", "bezopasnost.html", "podgotovka.html", "shablony.html", "kochevaya.html", "raschet.html", "strany.html", "strana.html", "zhilyo.html", "sravnit.html", "o-proekte.html", "istochniki.html", "search.js", "data/routes.json", "data/world.json", "data/freedom.json", "manifest.json"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: url.pathname.endsWith(".html") || url.pathname.endsWith("/") }))
  );
});
