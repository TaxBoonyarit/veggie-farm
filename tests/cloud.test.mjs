import test from 'node:test';
import assert from 'node:assert/strict';

// เลียนแบบฟังก์ชัน farm_get / farm_put ในฐานข้อมูล และเครื่องหลายเครื่อง
const db = new Map(), disks = {};
let disk, mode = '';
globalThis.localStorage = { getItem: (k) => disks[disk][k] ?? null, setItem: (k, v) => { disks[disk][k] = v; }, removeItem: (k) => { delete disks[disk][k]; } };
globalThis.fetch = async (url, o) => {
  if (mode === 'offline') throw new Error('offline');
  const b = JSON.parse(o.body), row = db.get(b.code), at = '2026-12-25T01:00:00Z';
  let out;
  if (url.endsWith('farm_get')) out = row ? { ...row, at } : null;
  else if (row && row.ver !== b.ver) out = { ok: false, ...row, at };
  else { db.set(b.code, { ver: row ? row.ver + 1 : 1, save: b.save }); out = { ok: true, ver: db.get(b.code).ver }; }
  if (mode === 'lost') throw new Error('คำตอบหาย');
  return { ok: true, json: async () => out };
};
const C = await import('../dist/cloud.mjs');
const on = (d) => { disk = d; disks[d] ||= {}; };
const save = (n) => () => `VF2.sig${n}.body${n}`;

test('รหัสฟาร์มไม่ซ้ำ อ่านกลับได้แม้พิมพ์เล็กหรือไม่มีขีด และไม่ปนกับรหัสเซฟ', () => {
  const list = new Set(Array.from({ length: 500 }, C.newCode));
  assert.equal(list.size, 500);
  for (const c of list) { assert.equal(C.parse(c), c); assert.equal(C.parse(' ' + c.toLowerCase().replaceAll('-', ' ') + '\n'), c); }
  for (const t of ['', 'VF2.abc.def', 'FARM-ABCDE', 'FARM-IIIII-OOOOO-11111-00000-AAAAA']) assert.equal(C.parse(t), null);
});

test('สองเครื่อง: เครื่องที่ไม่มีอะไรค้างรับเซฟใหม่ เล่นทั้งคู่ต้องถาม และไม่มีใครทับใครเอง', async () => {
  const code = C.newCode();
  on('A'); C.link(code, 0, true);
  assert.equal((await C.sync(save(1))).state, 'ok');
  on('B'); const g = await C.look(code); C.link(code, g.ver, false);
  C.touch(); assert.equal((await C.sync(save(2))).state, 'ok');
  on('A'); let r = await C.sync(save(1), true);
  assert.deepEqual([r.state, r.save], ['take', save(2)()]);
  C.took(r.ver);
  C.touch(); await C.sync(save(3));
  on('B'); C.touch(); r = await C.sync(save(4));
  assert.deepEqual([r.state, r.save, C.info().dirty], ['ask', save(3)(), 1]);
  assert.equal(db.get(code.replace(/^FARM|-/g, '')).save, save(3)());
  C.keepMine(r.ver);
  assert.equal((await C.sync(save(4))).state, 'ok');
  assert.equal(db.get(code.replace(/^FARM|-/g, '')).save, save(4)());
});

test('ออฟไลน์แล้วส่งใหม่ทีหลัง และคำตอบหายตอนปิดเว็บไม่ทำให้ถามเรื่องเซฟของตัวเอง', async () => {
  on('C'); C.link(C.newCode(), 0, true);
  mode = 'offline'; assert.equal((await C.sync(save(1))).state, 'off'); assert.equal(C.info().dirty, 1);
  mode = 'lost'; assert.equal((await C.sync(save(1))).state, 'off');
  mode = ''; C.touch();
  assert.equal((await C.sync(save(2), true)).state, 'ok');
  assert.deepEqual([C.info().ver, C.info().dirty], [2, 0]);
});

test('ปิดเว็บระหว่างส่ง: ยังถือว่าค้างอยู่ เซฟในเครื่องต้องไม่ถูกแทนเงียบ ๆ และเล่นต่อระหว่างส่งต้องส่งซ้ำ', async () => {
  const code = C.newCode();
  on('D'); C.link(code, 0, true); await C.sync(save(1));
  on('E'); C.link(code, 1, true); await C.sync(save(2));
  on('D'); C.touch();
  const real = globalThis.fetch; globalThis.fetch = () => new Promise(() => {});
  C.sync(save(3)); // ค้างไม่มีวันจบ เหมือนหน้าเว็บถูกปิด
  assert.equal(C.info().dirty, 1);
  globalThis.fetch = real;
  const D = await import('../dist/cloud.mjs?reload');
  assert.equal((await D.sync(save(3), true)).state, 'ask');
  D.keepMine(2); let n = 0;
  await D.sync(() => { if (!n++) setTimeout(() => {}, 0), queueMicrotask(() => D.touch()); return save(3 + n)(); });
  assert.deepEqual([n, D.info().dirty], [2, 0]);
});
