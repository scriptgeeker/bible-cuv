"use strict";
const CACHE = "bible-cuv-v2";
const BASE = new URL("./", self.location.href);
const INDEX = new URL("index.html", BASE).href;
const CORE = [
  INDEX,
  new URL("css/app.css", BASE).href,
  new URL("js/core.js", BASE).href,
  new URL("js/data.js", BASE).href,
  new URL("js/theme.js", BASE).href,
  new URL("js/reader.js", BASE).href,
  new URL("js/selection.js", BASE).href,
  new URL("js/pinyin.js", BASE).href,
  new URL("js/drawer.js", BASE).href,
  new URL("js/app.js", BASE).href,
  new URL("data/cuv/hans.js", BASE).href,
  new URL("manifest.webmanifest", BASE).href,
  new URL("assets/fonts/bible-serif.woff2", BASE).href,
  new URL("assets/fonts/bible-kai.woff2", BASE).href,
  new URL("assets/fonts/bible-fangsong.woff2", BASE).href,
  new URL("assets/fonts/bible-hei.woff2", BASE).href,
  new URL("assets/icons/icon-192.png", BASE).href,
  new URL("assets/icons/icon-512.png", BASE).href,
  new URL("assets/icons/icon-maskable-512.png", BASE).href,
  new URL("assets/icons/apple-touch-icon.png", BASE).href,
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(CORE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(INDEX, copy)).catch(() => {});
          }
          return res;
        })
        .catch(async () => (await caches.match(INDEX)) || Response.error())
    );
    return;
  }

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(async () => (await caches.match(req)) || Response.error())
  );
});
