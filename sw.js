// Офлайн-режим: сначала сеть, при её отсутствии — сохранённая копия. Ничего не отправляет.
const CACHE = "tramplin-202612231324";
const CORE = ["./", "index.html", "podbor.html", "vezd.html", "s-nulya.html", "srochno.html", "marshrut.html", "bezopasnost.html", "podgotovka.html", "shablony.html", "kochevaya.html", "raschet.html", "strany.html", "strana.html", "zhilyo.html", "sravnit.html", "o-proekte.html", "istochniki.html", "search.js", "data/routes.json", "data/world.json", "data/freedom.json", "manifest.json"];
// Стили, скрипты и шрифты: без них сохранённая страница открылась бы голым текстом
const V = CACHE.split("-")[1];
const ASSETS = ["style.css", ...["common", "search", "globe", "app", "home", "route", "builder", "calc", "countries", "compare", "entry", "zero", "country", "urgent", "safe", "housing", "nomad", "prep", "templates", "sources", "about"].map((n) => `${n}.js`)].map((f) => `${f}?v=${V}`)
  .concat(["onest-cyrillic", "onest-latin", "unbounded-cyrillic", "unbounded-latin"].map((f) => `fonts/${f}.woff2`), ["am", "ge", "rs", "fr", "kg", "kz", "tr", "hu", "uz", "ba", "ar"].map((f) => `flags/${f}.svg`));
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([...CORE, ...ASSETS])).then(() => self.skipWaiting()));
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
