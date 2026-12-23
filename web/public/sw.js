/* Service worker do Fala Canadá.
 * - Página: rede primeiro (sempre a versão mais nova), cópia guardada se estiver sem internet.
 * - Arquivos do próprio site (scripts com hash, ícones, motor de fonemas): guardados no primeiro uso.
 * - Nada de outros sites passa por aqui: chamadas ao servidor da tutora e ao Hugging Face
 *   seguem direto, sem cache (o modelo de fonemas tem cache próprio do navegador).
 */
const CACHE = "fc-app-v5";
/* gravações das aulas: ficam guardadas mesmo quando o app é atualizado (o ?v= muda se forem regravadas) */
const VOZ = "fc-voz-v1";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["./", "./manifest.webmanifest", "./icon-192.png"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("fc-app-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put("./", copy));
          return res;
        })
        .catch(() => caches.match("./")),
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && res.type === "basic") {
            const copy = res.clone();
            caches.open(url.pathname.includes("/voz/") ? VOZ : CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        }),
    ),
  );
});
