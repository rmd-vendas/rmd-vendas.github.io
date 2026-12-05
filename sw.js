/* Vendas RMD: guarda o app para abrir rápido e até sem internet (as páginas dos sistemas precisam de internet).
   Sempre busca a versão nova quando tem internet; sem internet, usa a cópia guardada. */
const CACHE = "vendas-rmd-13";
const ARQUIVOS = ["./", "index.html", "empresas.html", "empresas.js", "empresas-config.js", "monitor-visual.js", "sistemas.js", "prazo-links.js", "licencas-apps.js", "rede-vidro-admin.js", "manifest.webmanifest", "icones/icone-192.png", "icones/icone-512.png", "icones/icone-32.png"];
// Os vídeos NÃO são guardados (são grandes): vêm sempre da internet.
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS))); self.skipWaiting(); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ns) => Promise.all(ns.filter((n) => n.startsWith("vendas-rmd-") && n !== CACHE).map((n) => caches.delete(n)))));
  self.clients.claim();
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (u.pathname.indexOf("/videos/") >= 0 && !u.pathname.endsWith(".jpg")) return;
  if (e.request.headers.has("range")) return;
  e.respondWith(
    fetch(new Request(e.request, { cache: "no-store" }))
      .then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((x) => x || caches.match("index.html")))
  );
});
