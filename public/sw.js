/*
 * LEXIGRID — service worker (RF-93). Offline tras la primera carga: en
 * `install` se precargan las rutas fijas y los assets construidos que
 * referencia el index.html del build. Las navegaciones van primero a la red
 * (un build nuevo llega sin esperar al SW) y caen al índice cacheado sin red;
 * los assets con hash son inmutables y se sirven cache-first. Las búsquedas
 * ignoran `Vary`: con `Vary: Origin` (vite preview) una petición con `Origin`
 * no coincidía con la entrada precargada sin él y el offline quedaba en blanco.
 * Sin backend ni servicios externos. Estrategia completa: docs/DESIGN.md.
 */
const CACHE = "lexigrid-v1";
const FIJOS = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/favicon.svg",
  "/fonts/fira-sans-400.woff2",
  "/fonts/fira-sans-500.woff2",
  "/fonts/fira-sans-600.woff2",
  "/fonts/fira-sans-700.woff2",
  "/fonts/inconsolata-var.woff2",
];

self.addEventListener("install", (evento) => {
  evento.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(FIJOS);
      // Los assets llevan hash: se descubren leyendo el index.html construido.
      const html = await (await fetch("/index.html")).text();
      const assets = new Set(html.match(/\/assets\/[^"'()\s]+/g) ?? []);
      await Promise.all([...assets].map((url) => cache.add(url).catch(() => undefined)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    (async () => {
      const claves = await caches.keys();
      await Promise.all(claves.filter((clave) => clave !== CACHE).map((clave) => caches.delete(clave)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (evento) => {
  const { request } = evento;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  evento.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      // Navegación primero por red: un build nuevo llega sin esperar al SW; sin
      // red se sirve el índice precargado. Los assets con hash son inmutables.
      if (request.mode === "navigate") {
        try {
          const respuesta = await fetch(request);
          if (respuesta.ok) await cache.put("/index.html", respuesta.clone());
          return respuesta;
        } catch {
          return (await cache.match("/index.html", { ignoreVary: true })) ?? Response.error();
        }
      }
      const guardada = await cache.match(request, { ignoreVary: true });
      if (guardada) return guardada;
      try {
        const respuesta = await fetch(request);
        if (respuesta.ok) await cache.put(request, respuesta.clone());
        return respuesta;
      } catch {
        return Response.error();
      }
    })(),
  );
});
