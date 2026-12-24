// Tạo bởi tools/dong.py ban từ tools/sw-mau.js. Phần lõi lưu sẵn; gói tiếng và hình lưu khi dùng tới hoặc khi bấm "Tải hết".
const APP = 'ttdl-app-e03f5353', TIENG = 'ttdl-tieng-d5d5b88a', LOI = ["./", "index.html", "manifest.webmanifest", "css/app.css", "js/bai.js", "js/data.js", "js/goi.js", "js/hanzi-writer.min.js", "js/man.js", "js/nen.js", "js/noi.js", "js/ten.js", "fonts/archivo.woff2", "fonts/khai.woff2", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-mask.png"];
self.addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(LOI.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== APP && x !== TIENG && /^ttdl-(app|tieng)-[0-9a-f]{8}$/.test(x)).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const goi = /\/(audio|js\/net)\/[^/]+\.js$|\/img\/[^/]+\.webp$/.test(u.pathname);
  e.respondWith((async () => {
    const c = await caches.open(goi ? TIENG : APP), co = await c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true });
    if (co) return co;
    const r = await fetch(e.request);
    if (r.ok && goi) c.put(e.request, r.clone());
    return r;
  })());
});
