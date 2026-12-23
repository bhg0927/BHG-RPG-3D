// 오프라인 실행: 인터넷이 되면 항상 최신 게임을, 안 되거나 느리면 저장해 둔 게임을 연다
const CACHE = 'ash-crown-1', FILES = ['./', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'], WAIT = 4000;
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('ash-crown-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), root = new URL('./', self.location).pathname; if (e.request.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(root)) return;
  const page = e.request.mode === 'navigate', rest = u.pathname.slice(root.length); if (page ? !['', 'index.html'].includes(rest) : !FILES.includes(rest)) return;
  const key = page ? './' : e.request;
  const net = fetch(page ? u.href : e.request, { cache: 'no-cache' }).then(async (r) => { if (r.ok) { const c = await caches.open(CACHE); await c.put(key, r.clone()); } return r; });
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => { const old = await (await caches.open(CACHE)).match(key); if (!old) return net; const late = new Promise((ok) => setTimeout(() => ok(old), WAIT)); return Promise.race([net.then((r) => (r.ok ? r : old), () => old), late]); })());
});
