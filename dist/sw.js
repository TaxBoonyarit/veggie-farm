// เล่นออฟไลน์ได้: โค้ดเอาของใหม่จากเน็ตก่อน ภาพ ฟอนต์ และไอคอนใช้ที่เก็บไว้ก่อน
const VERSION = '0.1.1';
const PREFIX = 'veggie-farm-', CACHE = PREFIX + VERSION; // โดเมนนี้มีเกมอื่นด้วย ลบเฉพาะแคชที่ขึ้นต้นด้วยชื่อเกมนี้
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const list = await (await fetch('files.json', { cache: 'no-store' })).json();
  const box = await caches.open(CACHE);
  await box.addAll(['./', 'files.json', ...list].map((u) => new Request(u, { cache: 'reload' })));
  await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url), here = new URL('./', self.location);
  if (e.request.method !== 'GET' || url.origin !== here.origin || !url.pathname.startsWith(here.pathname)) return;
  e.respondWith((async () => {
    const box = await caches.open(CACHE);
    const old = () => box.match(e.request, { ignoreSearch: true });
    if (/\/(art|font|icon)\//.test(url.pathname)) { const hit = await old(); if (hit) return hit; }
    try {
      const res = await fetch(e.request.mode === 'navigate' ? e.request : new Request(e.request, { cache: 'no-cache' }));
      if (res.ok) e.waitUntil(box.put(e.request, res.clone()).catch(() => {}));
      return res;
    } catch (err) {
      const hit = (await old()) || (e.request.mode === 'navigate' && (await box.match('./')));
      if (hit) return hit;
      throw err;
    }
  })());
});
