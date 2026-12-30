// เล่นออฟไลน์ได้: โค้ดเอาของใหม่จากเน็ตก่อน ภาพ ฟอนต์ และไอคอนใช้ที่เก็บไว้ก่อน
const VERSION = '0.19.2';
const PREFIX = 'veggie-farm-', CACHE = PREFIX + VERSION; // โดเมนนี้มีเกมอื่นด้วย ลบเฉพาะแคชที่ขึ้นต้นด้วยชื่อเกมนี้
const same = async (res, sum) => { // เนื้อไฟล์ตรงกับลายนิ้วมือของรุ่นใหม่ไหม
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', await res.clone().arrayBuffer()));
  return [...d.slice(0, 8)].map((x) => x.toString(16).padStart(2, '0')).join('') === sum;
};
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const list = await (await fetch('files.json', { cache: 'no-store' })).json();
  const box = await caches.open(CACHE), olds = [];
  for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) olds.push(await caches.open(k));
  const need = ['./', 'files.json'];
  for (const [f, sum] of Object.entries(list)) { // ภาพที่ไม่เปลี่ยนยกมาจากรุ่นก่อน อัปเดตเลยโหลดแค่ไฟล์ที่แก้
    let hit = null;
    if (/^(art|font|icon)\//.test(f)) for (const o of olds) { const r = await o.match(f).catch(() => null); if (r && r.ok && await same(r, sum)) { hit = r; break; } }
    if (hit) await box.put(f, hit); else need.push(f);
  }
  await box.addAll(need.map((u) => new Request(u, { cache: 'reload' })));
  await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
let poor = 0; // เน็ตเพิ่งช้าหรือหลุด: ช่วงสั้น ๆ นี้ใช้ไฟล์ที่เก็บไว้ทั้งชุด ไม่ต้องรอทีละไฟล์ และไม่ปนรุ่นกัน
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url), here = new URL('./', self.location);
  if (e.request.method !== 'GET' || url.origin !== here.origin || !url.pathname.startsWith(here.pathname)) return;
  e.respondWith((async () => {
    const box = await caches.open(CACHE);
    const old = () => box.match(e.request, { ignoreSearch: true });
    if (Date.now() < poor || /\/(art|font|icon|music)\//.test(url.pathname)) { const hit = await old(); if (hit) return hit; }
    let kept;
    const net = fetch(e.request.mode === 'navigate' ? e.request : new Request(e.request, { cache: 'no-cache' })).then((res) => { if (res.ok) kept = box.put(e.request, res.clone()); return res; });
    e.waitUntil(net.then(() => kept).catch(() => {}));
    const res = await Promise.race([net.catch(() => null), new Promise((r) => setTimeout(r, 4000))]); // เน็ตค้างเกิน 4 วินาทีก็เล่นจากที่เก็บไว้ก่อน
    if (res && res.ok) return res;
    const hit = (await old()) || (e.request.mode === 'navigate' && (await box.match('./')));
    if (hit) { poor = Date.now() + 15000; return hit; }
    return net;
  })());
});
