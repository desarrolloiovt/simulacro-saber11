/* sw.js — service worker de Simulacro Saber 11.
   Deja la app instalada y usable sin conexión: precachea el armazón (HTML, CSS,
   scripts y el banco de preguntas, que ya viaja dentro de banco-seed.js) y va
   guardando las figuras a medida que se piden. No toca nada de otros dominios
   (anuncios, Supabase, Google): esas peticiones pasan directo a la red. */
const VERSION = "1.28.0";
const CACHE = "saber11-" + VERSION;
const CACHE_IMG = "saber11-img";
const MAX_IMG = 400;

const SHELL = [
  "/",
  "/index.html",
  "/estilos.css?v=1.26.0",
  "/banco-seed.js?v=1.33.0",
  "/taxonomia.js?v=1.33.0",
  "/config-nube.js?v=1.33.0",
  "/banco-carga.js?v=1.33.0",
  "/cuenta.js?v=1.33.0",
  "/config-anuncios.js?v=1.33.0",
  "/anuncios.js?v=1.33.0",
  "/energia.js?v=1.33.0",
  "/app.js?v=1.33.0",
  "/manifest.json",
  "/imagenes/icono-192.png",
  "/imagenes/icono-512.png"
];

self.addEventListener("install", (ev) => {
  ev.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (ev) => {
  ev.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(
        ks.filter((k) => k.startsWith("saber11-") && k !== CACHE && k !== CACHE_IMG)
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (ev) => {
  const req = ev.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // anuncios, Supabase, Google: sin tocar

  /* Navegación: red primero (para recibir la versión nueva) y, si no hay red, el HTML guardado. */
  if (req.mode === "navigate") {
    ev.respondWith(
      fetch(req)
        .then((r) => { guardar(req, r, CACHE); return r; })
        .catch(() => caches.match("/index.html").then((x) => x || caches.match("/")))
    );
    return;
  }

  /* Recursos propios: caché primero y se refresca en segundo plano. */
  ev.respondWith(
    caches.match(req).then((hit) => {
      const red = fetch(req)
        .then((r) => { guardar(req, r); return r; })
        .catch(() => hit);
      return hit || red;
    })
  );
});

function guardar(req, res) {
  if (!res || !res.ok || res.type === "opaque") return;
  const ruta = new URL(req.url).pathname;
  const esImagen = /\.(webp|png|jpg|jpeg|gif|svg)$/i.test(ruta);
  if (!esImagen) { caches.open(CACHE).then((c) => c.put(req, res.clone())).catch(() => {}); return; }
  caches.open(CACHE_IMG).then((c) => c.put(req, res.clone()).then(() => limitar(c)).catch(() => {}));
}

function limitar(cache) {
  cache.keys().then((ks) => {
    if (ks.length <= MAX_IMG) return;
    Promise.all(ks.slice(0, ks.length - MAX_IMG + 50).map((k) => cache.delete(k))).catch(() => {});
  }).catch(() => {});
}
