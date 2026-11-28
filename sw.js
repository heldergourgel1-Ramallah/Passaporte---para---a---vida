// Guarda a app para abrir sem internet
const CACHE = "passaporte-v1";
const ESSENCIAIS = ["./", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
const FOTOS = ["retrato.jpg", "capa.jpg"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(ESSENCIAIS);
    await Promise.allSettled(FOTOS.map(f => c.add(f)));
    await self.skipWaiting();
  }));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(async nomes => {
    // Apaga apenas versões antigas deste projeto
    await Promise.all(nomes
      .filter(n => n.startsWith("passaporte-") && n !== CACHE)
      .map(n => caches.delete(n)));
    await self.clients.claim();
  }));
});

// Primeiro a internet (para receber atualizações); sem ela, a cópia guardada
self.addEventListener("fetch", e => {
  const pedido = e.request;
  if (pedido.method !== "GET" || !pedido.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const resposta = await fetch(pedido);
      if (resposta.ok) e.waitUntil(cache.put(pedido, resposta.clone()));
      return resposta;
    } catch (erro) {
      const guardada = await cache.match(pedido, { ignoreSearch: true });
      if (guardada) return guardada;
      if (pedido.mode === "navigate") return cache.match("./");
      throw erro;
    }
  })());
});
