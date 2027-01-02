import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../dist/data.mjs';
import * as E from '../dist/engine.mjs';
import * as S from '../dist/save.mjs';
const { revive, toCode, fromCode, KEY } = S;

const T0 = Date.UTC(2026, 11, 24, 5);
const sample = () => { const s = E.newState(T0); s.tut = 99; s.coins = 500; E.plant(s, 0, 'bung'); E.water(s, 0); s.own.pet4 = 2; s.on.pet = 5; s.basket.bung = 4; return s; };

test('เซฟแล้วโหลดกลับได้เหมือนเดิม', () => {
  const s = sample();
  assert.deepEqual(revive(JSON.parse(JSON.stringify(s)), T0), s);
});
test('รหัสสำรองใช้ย้ายเครื่องได้ รหัสผิดไม่ทับเซฟ', () => {
  const s = sample(), c = toCode(s);
  assert.deepEqual(fromCode('  ' + c.slice(0, 40) + '\n' + c.slice(40), T0), s);
  assert.equal(fromCode(c.slice(0, -4), T0), null);
  assert.equal(fromCode('อะไรก็ไม่รู้', T0), null);
  assert.equal(fromCode('', T0), null);
});
test('เซฟเพี้ยนไม่ทำให้เกมพัง', () => {
  for (const bad of [null, 5, 'x', [], { v: 9 }]) assert.equal(revive(bad, T0), null);
  const s = revive({ v: 1, coins: 'NaN', level: -4, plots: [{ lv: 99, k: 'xxx', done: -5 }, null], orders: 'no', own: { hat0: 77 }, on: { hat: 1, pet: 5 }, rainUntil: 1e20, at: 1e20 }, T0);
  assert.equal(s.level, 1);
  assert.equal(s.plots.length, D.START.plots);
  assert.equal(s.plots[0].k, null);
  assert.equal(s.own.hat0, D.maxStar('hat'));
  assert.equal(s.on.pet, 0, 'ใส่ของที่ไม่มีไม่ได้');
  assert.equal(s.at, T0);
  assert.equal(s.orders.length, 3);
  E.advance(s, T0 + 1000);
});
test('ชื่อคีย์เซฟแยกเฉพาะเกมนี้', () => assert.match(KEY, /^veggie-farm:/));

// ---------- เซฟเพี้ยน ----------
const rng = (seed = 1) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const plain = (o) => JSON.parse(JSON.stringify(o));
function rich() { // เซฟช่วงท้ายเกมที่ทุกฟิลด์มีค่า
  const s = E.newState(T0, rng(5));
  Object.assign(s, { tut: 99, run: 9e5, born: T0 - 5, level: 23, xp: 40, coins: 5000, house: 4, sent: 2, gift: true, rainUntil: T0 + 9e5, freeDay: s.day });
  s.plots = Array.from({ length: 24 }, (_, i) => { const k = D.CROP_KEYS[i % 8]; return { lv: 1 + (i % 4), k, done: D.CROPS[k].time * [1, 0.6, 0.3][i % 3], wet: true, fed: i % 2 === 0, x2: i % 3 === 0, bug: i === 5 ? { k: 'worm', from: 'สวน ก' } : null }; });
  for (const k of D.CROP_KEYS) { s.seeds[k] = 8; s.basket[k] = 14; s.grown[k] = 33; s.today[k] = 3; }
  for (const k of D.ITEM_KEYS) { s.items[k] = 5; s.bought[k] = 1; }
  s.orders = [1, 2, 3].map((id) => ({ ...E.makeOrder(s, rng(id)), id })); s.orderId = 9;
  for (const slot of D.SLOT_KEYS) for (let r = 0; r < D.countOf(slot); r++) s.own[slot + r] = r % 4;
  for (const slot of D.SLOT_KEYS) s.on[slot] = D.countOf(slot);
  for (const m in s.pity) { s.pity[m] = { a: 4, ss: 33 }; s.pulls[m] = 21; }
  for (const k in s.total) s.total[k] = 77;
  s.bugs = [{ k: 'locust', from: 'สวน ข' }];
  s.helper = { until: T0 + 6e6, left: 30, cap: 72, got: { bung: 4 }, paid: 12, owe: 3 };
  s.set = { sound: false, buzz: false, music: false }; s.met = true; s.barn = { hen: [{ fed: true, done: 600 }, { fed: false, done: 0 }], sheep: [{ fed: true, done: 90 }] }; s.goods = { hen: 2 }; s.event = { ny27: 1 }; s.season = { w: 4, n: 120, got: { kite: 1 }, due: { frog: 1 } }; s.home = { up: 2, own: { fence: 1, pond: 0, roof3: 1, suit2: 1, suit4: 1, kite: 1 }, roof: 3, suit: 2, free: '2026-12-29' }; s.made = { hen: 5, sheep: 1 }; s.ranch = { size: { hen: 1 }, bag: { pellet: 3, med: 1 }, vita: T0 + 9e6, vet: T0 + 5e6, calm: T0 + 7e6, sold: 250, keep: { until: T0 + 4e6, got: { hen: 2 }, paid: 30, owe: 4 }, hen: [{ hung: 0, sick: false, left: 0, baby: 0, born: false }, { hung: 86400, sick: true, left: 500, baby: 0, born: true }], sheep: [{ hung: 0, sick: false, left: 0, baby: 900, born: true }] }; s.meadow = { pals: { hen: [{ n: 'ทองดี', l: 20, d: 20811, c: 0 }, { n: '', l: 3, d: 0, c: 2 }], sheep: [{ n: '', l: 0, d: 0, c: 1 }] }, gold: { hen: 1 }, shine: { hen: 2 }, seen: { hen2: 1, sheep1: 1 }, buf: null }; s.feed = { mash: 40, hay: 7, gift: true }; s.quest = { n: 3, on: false, from: 0, took: '2026-12-24' }; s.pals = { a: 6, j: 2 }; s.boss = '2026-12-24'; s.swapDay = '2026-12-24'; s.guard = { k: 1, until: T0 + 6e6 }; s.police = T0 + 5e6; s.loot = 321;
  return s;
}
test('ทุกฟิลด์ในเซฟอยู่ครบหลังบันทึก โหลด และย้ายเครื่อง', () => {
  const s = rich(), start = E.newState(T0, rng(1));
  for (const k of Object.keys(start)) if (k !== 'v' && k !== 'at' && k !== 'day') assert.notDeepEqual(s[k], start[k], 'ข้อมูลทดสอบต้องตั้งค่า ' + k + ' ให้ต่างจากค่าเริ่มต้น');
  assert.deepEqual(revive(plain(s), T0), s);
  assert.deepEqual(fromCode(toCode(s), T0), s);
});
test('ชื่อที่ซ่อนอยู่ในทุก object ผักซ้ำในใบเดียว และเลขใบซ้ำ ไม่ทำให้เซฟหายหรือค่าติดลบ', () => {
  for (const bad of ['constructor', '__proto__', 'toString', 'hasOwnProperty']) {
    const a = plain(rich()); a.plots[0].k = bad; a.orders[0].who = bad; a.orders[1].need[0].k = bad;
    const s = revive(a, T0, rng(2));
    assert.equal(s.level, 23, 'เซฟต้องไม่หายทั้งก้อน');
    assert.equal(s.plots[0].k, null);
    assert.equal(s.orders.length, 3);
    assert.deepEqual(s.orders[0], rich().orders[2], 'ใบที่ดียังอยู่');
  }
  const b = plain(rich()); b.basket = { bung: 5 }; b.orders[0].need = [{ k: 'bung', n: 5 }, { k: 'bung', n: 5 }]; for (const o of b.orders) o.id = 1;
  const s = revive(b, T0);
  assert.equal(new Set(s.orders.map((o) => o.id)).size, 3);
  E.send(s, s.orders[0].id);
  assert.equal(s.basket.bung, 0);
});
test('แปลงที่มีอยู่แล้วเข้าถึงได้ครบแม้ขั้นบ้านหายไปจากเซฟ และชุดเริ่มต้นไม่หาย', () => {
  const a = plain(rich()); delete a.house; delete a.own; delete a.grown;
  const s = revive(a, T0);
  assert.ok(D.HOUSES[s.house - 1].plots >= s.plots.length);
  assert.deepEqual(s.own, E.newState(T0).own);
  assert.deepEqual(s.grown, {}, 'เซฟรุ่นเก่าที่ยังไม่มีสมุดนับ');
});
test('สุ่มใส่ค่าประหลาดลงทุกฟิลด์ 3,000 เซฟ: เปิดได้ เล่นต่อได้ ไม่มี NaN ไม่ติดลบ ออเดอร์ 3 ใบ', () => {
  const r = rng(99), pick = (l) => l[Math.floor(r() * l.length)];
  const bad = () => pick([null, true, 0, -1, -5e9, 1e308, 0.5, '', '12', 'NaN', '<img src=x onerror=1>', 'constructor', '__proto__', [], {}, [null], ['bung'], undefined]);
  const paths = []; (function walk(o, p) { for (const k in o) { paths.push([...p, k]); if (o[k] && typeof o[k] === 'object') walk(o[k], [...p, k]); } })(rich(), []);
  const check = (o, at) => { for (const k in o) { if (typeof o[k] === 'number') assert.ok(Number.isFinite(o[k]) && o[k] >= 0, `${at}.${k} = ${o[k]}`); else if (o[k] && typeof o[k] === 'object') check(o[k], at + '.' + k); else assert.doesNotMatch(String(o[k]), /</); } };
  for (let i = 0; i < 3000; i++) {
    const raw = plain(rich());
    for (let j = 0; j < 1 + r() * 6; j++) { const p = pick(paths).filter((k) => k !== 'v'); let o = raw; for (const k of p.slice(0, -1)) o = o && typeof o === 'object' ? o[k] : null; if (p.length && o && typeof o === 'object') o[p.at(-1)] = bad(); }
    const s = revive(plain(raw), T0, r);
    E.advance(s, T0 + 5000, r); E.harvest(s, 0, r); E.sellSpare(s); for (const o of [...s.orders]) E.send(s, o.id, r); E.draw(s, 'box', 1);
    assert.equal(s.orders.length, 3);
    check(s, 's');
  }
});

// ---------- รหัสเซฟ ----------
const oldSum = (t) => { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h.toString(36); };
const oldCode = (raw) => { const b = btoa(JSON.stringify(raw)); return 'VF1.' + oldSum(b) + '.' + b; };
const old = () => { const a = plain(rich()); for (const k of ['seed', 'pulls', 'today', 'helper', 'bugs', 'met', 'pals', 'boss', 'swapDay', 'barn', 'goods', 'made', 'ranch', 'meadow', 'quest', 'guard', 'police', 'loot']) delete a[k]; a.plots.forEach((p) => delete p.bug); return a; }; // หน้าตาเซฟของรุ่น 0.1.0-0.1.1
test('รหัส VF1 ของรุ่นแรกยังกู้ได้ กู้กี่ครั้งก็ได้ผลสุ่มเดิม แต่ปลอม VF1 ใส่ seed เองไม่ได้', () => {
  const c = oldCode(old()), a = fromCode(c, T0), b = fromCode(c, T0);
  assert.equal(a.level, 23);
  assert.deepEqual(a.own, rich().own);
  assert.equal(a.seed, b.seed);
  assert.deepEqual(E.draw(a, 'egg', 10).got, E.draw(b, 'egg', 10).got);
  assert.equal(fromCode(oldCode({ ...old(), seed: 5 }), T0), null);
});
test('รหัสที่ผ่านแอปแชตมายังใช้ได้ แก้แม้แต่ตัวเดียวใช้ไม่ได้', () => {
  const s = rich(), c = toCode(s), every = (n, j) => c.match(new RegExp(`.{1,${n}}`, 'g')).join(j);
  for (const t of [every(60, '\n'), every(76, '\r\n'), every(40, ' '), '\u200b' + every(99, '\u200b') + '\u2060', 'รหัสเซฟของฉัน: ' + c, '“' + c + '”']) assert.deepEqual(fromCode(t, T0), s);
  for (const i of [5, 60, 900, c.length - 9]) assert.equal(fromCode(c.slice(0, i) + (c[i] === 'A' ? 'B' : 'A') + c.slice(i + 1), T0), null);
  const [, , body] = c.split('.'), rich2 = btoa(atob(body).replace('"coins":5000', '"coins":9999'));
  assert.equal(fromCode(c.replace(body, rich2), T0), null, 'แก้เหรียญในรหัส');
});

// ---------- ที่เก็บในเครื่อง ----------
const box = new Map(), BAK = KEY + ':bak', BROKEN = KEY + ':broken';
let full = false;
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k) => (box.has(k) ? box.get(k) : null), setItem: (k, v) => { if (full) throw new Error('เต็ม'); box.set(k, String(v)); }, removeItem: (k) => { box.delete(k); } } });
const fresh = () => { box.clear(); full = false; S.wipe(); };
const step = (s, coins) => { s.coins = coins; assert.ok(S.save(s)); };
test('เซฟดิบของรุ่น 0.1.0-0.1.1 เปิดได้ครบ แปลงเป็นแบบมีลายเซ็น และเก็บข้อความเดิมไว้', () => {
  fresh();
  const raw = JSON.stringify(old());
  box.set(KEY, raw);
  const s = S.load(T0);
  assert.equal(S.trouble, '');
  for (const k of ['coins', 'level', 'xp', 'plots', 'seeds', 'basket', 'grown', 'items', 'house', 'orders', 'own', 'on', 'pity', 'total', 'set']) assert.deepEqual(s[k], k === 'plots' ? rich().plots.map((p) => ({ ...p, bug: null })) : rich()[k], k);
  assert.ok(S.save(s));
  assert.match(box.get(KEY), /^VF2\./);
  assert.equal(box.get(BROKEN), raw);
  assert.deepEqual(S.load(T0), s);
});
test('แก้ตัวเลขในเซฟแล้วไม่ผ่าน ใช้ชุดสำรองที่ถูกต้องก่อนหน้า ตัดครึ่งก็เช่นกัน', () => {
  for (const break_ of [(t) => t.replace('"coins":300', '"coins":999999'), (t) => t.slice(0, t.length / 2), (t) => JSON.stringify({ ...JSON.parse(t.slice(t.indexOf('{'))), coins: 999999 }), () => 'มั่ว']) {
    fresh();
    const s = rich(); step(s, 100); step(s, 200); step(s, 300);
    box.set(KEY, break_(box.get(KEY)));
    const got = S.load(T0);
    assert.equal(got.coins, 200);
    assert.equal(S.trouble, 'bak');
    step(got, 201); // เล่นต่อแล้วเซฟกลับมาดีทั้งสองชุด
    assert.equal(S.load(T0).coins, 201);
    assert.equal(S.trouble, '');
  }
});
test('ไม่มีชุดสำรองที่ผ่าน: เปิดตัวหลักแบบกรองค่า อ่านไม่ออกเลยถึงเริ่มใหม่ และไม่ทิ้งข้อความเดิม', () => {
  fresh();
  step(rich(), 300); box.delete(BAK); box.set(KEY, box.get(KEY).replace('"coins":300', '"coins":-7'));
  assert.equal(S.load(T0).coins, 0);
  fresh(); box.set(KEY, 'VF2.abc.{"v":1,"coi'); box.set(BAK, 'พัง');
  assert.equal(S.load(T0), null);
  assert.equal(S.trouble, 'lost');
  assert.equal(box.get(BROKEN), 'VF2.abc.{"v":1,"coi');
  fresh(); step(rich(), 300); box.delete(KEY);
  assert.equal(S.load(T0).coins, 300, 'ตัวหลักหาย ใช้ชุดสำรอง');
});
test('แท็บรุ่นเก่าที่ยังเปิดค้างเขียนเซฟดิบทับ: เล่นไปไกลกว่าใช้ของแท็บนั้น ถ้าเก่ากว่าใช้ของเรา', () => {
  for (const [more, coins] of [[1, 777], [-1, 300]]) {
    fresh();
    step(rich(), 300);
    const raw = { ...old(), coins: 777 }; raw.total = { ...raw.total, harvest: raw.total.harvest + more };
    box.set(KEY, JSON.stringify(raw));
    const s = S.load(T0);
    assert.equal(s.coins, coins);
    assert.equal(s.seed, rich().seed, 'ผลสุ่มยังล็อกอยู่');
  }
});
test('เปิดสองแท็บ: แท็บเก่ารับเซฟของแท็บใหม่ ไม่เห็นของตัวเองเป็นของแปลก และไม่รับเซฟที่ถูกแก้', async () => {
  fresh();
  const B = await import('../dist/save.mjs?tab=2'), s = rich();
  step(s, 100);
  assert.equal(S.fresher(T0), null, 'เซฟที่เพิ่งเขียนเอง');
  const b = B.load(T0); b.coins = 150; assert.ok(B.save(b));
  assert.equal(S.fresher(T0).coins, 150);
  assert.equal(S.fresher(T0), null, 'รับครั้งเดียว');
  box.set(KEY, box.get(KEY).replace('"coins":150', '"coins":15000'));
  assert.equal(S.fresher(T0), null);
});
test('ที่เก็บเต็ม ถูกปิด หรือไม่มี: เกมไม่พัง แค่บอกว่าบันทึกไม่ได้', () => {
  fresh(); full = true;
  assert.equal(S.save(rich()), false);
  full = false;
  assert.equal(S.save(rich()), true);
  const keep = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  for (const d of [{ get() { throw new Error('ปิด'); } }, { value: null }]) {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, ...d });
    assert.equal(S.load(T0), null); assert.equal(S.trouble, ''); assert.equal(S.save(rich()), false); assert.equal(S.lastAt(), 0); assert.equal(S.fresher(T0), null); S.wipe();
  }
  Object.defineProperty(globalThis, 'localStorage', keep);
});

test('แมลงอยู่ในเซฟ เซฟเก่าที่ไม่มีเปิดได้ ค่าเพี้ยนไม่พัง', () => {
  const s = E.newState(T0, () => 0.3), a = { k: 'worm', from: 'สวน ก' };
  s.plots[0].k = 'bung'; s.plots[0].bug = a; s.bugs = [a];
  const b = S.fromCode(S.toCode(s), T0);
  assert.deepEqual(b.plots[0].bug, a); assert.deepEqual(b.bugs, [a]);
  const raw = JSON.parse(JSON.stringify(s)); delete raw.bugs; raw.plots.forEach((p) => delete p.bug);
  const old = S.revive(raw, T0); assert.deepEqual(old.bugs, []); assert.equal(old.plots[0].bug, null);
  const bad = S.revive({ ...raw, bugs: [1, null, {}, { k: 'storm', from: 'ก' }, { k: 'constructor' }, ...Array(50).fill({ k: 'worm', from: '<img src=x>'.repeat(9) })], plots: [{ lv: 1, k: null, bug: a }, { lv: 1, k: 'bung', bug: 'worm' }] }, T0);
  assert.equal(bad.bugs.length, 18); assert.ok(bad.bugs.every((w) => w.k === 'worm' && w.from.length <= 20 && !w.from.includes('<')));
  assert.equal(bad.plots[0].bug, null); assert.equal(bad.plots[1].bug, null);
});

test('เพลงเปิดเป็นค่าเริ่มต้น แต่คนที่ปิดเสียงไว้ก่อนมีเพลงต้องเงียบเหมือนเดิม', () => {
  const at = (set) => S.revive({ ...JSON.parse(JSON.stringify(E.newState(T0))), set }, T0).set.music;
  assert.deepEqual([at({}), at({ sound: false }), at({ sound: true }), at({ sound: false, music: true }), at({ sound: true, music: false })], [true, false, true, true, false]);
});

test('เกมรุ่นเก่าทิ้งช่องใหม่ แล้วหัวใจลูกค้าไม่หาย และไม่ปนไปฟาร์มอื่น', () => {
  box.clear();
  const s = sample(); s.pals = { a: 19, j: 12 }; s.boss = s.swapDay = s.day; assert.ok(S.save(s));
  const old = JSON.parse(JSON.stringify(s)); s.barn = { hen: [{ fed: true, done: 60 }] }; s.goods = { hen: 1 }; s.made = { hen: 3 }; assert.ok(S.save(s)); for (const k of ['pals', 'boss', 'swapDay', 'barn', 'goods', 'made', 'ranch', 'meadow']) delete old[k]; old.coins = 777;
  const back = fromCode(toCode(old), T0); assert.deepEqual([back.coins, back.pals, back.boss, back.swapDay], [777, s.pals, s.day, s.day], 'ผ่านเซฟออนไลน์'); assert.deepEqual(back.barn, {}, 'รหัสจากเครื่องอื่นไม่ได้สัตว์ฟรี');
  const side = box.get(KEY + ':side'); S.save(old); box.set(KEY + ':side', side); const tab = S.load(T0); assert.deepEqual([tab.barn, tab.goods, tab.made, tab.pals], [s.barn, s.goods, s.made, s.pals], 'แท็บรุ่นเก่าในเครื่องเดียวกันเขียนทับ สัตว์ยังอยู่');
  old.run = s.run - 1; assert.deepEqual(fromCode(toCode(old), T0).pals, {}, 'ย้อนเซฟแล้วไม่เติม'); old.run = s.run;
  const now = JSON.parse(JSON.stringify(s)); now.pals = {}; assert.deepEqual(fromCode(toCode(now), T0).pals, {}, 'มีช่องนี้มาแล้วไม่เติมทับ');
  old.seed = s.seed + 1; assert.deepEqual(fromCode(toCode(old), T0).pals, {}, 'คนละฟาร์ม');
  S.wipe(); old.seed = s.seed; assert.deepEqual(fromCode(toCode(old), T0).pals, {}, 'เริ่มใหม่แล้วไม่มีของค้าง');
});
test('ช่องของเกมรุ่นใหม่กว่าถูกพกต่อ แต่ของใหญ่ผิดปกติหรือชื่อแปลกไม่รับ', () => {
  const raw = JSON.parse(JSON.stringify(sample())); raw.zoo = { hen: [1, 2] };
  assert.deepEqual(fromCode(toCode(revive(raw, T0)), T0).zoo, { hen: [1, 2] });
  assert.equal(revive({ ...raw, zoo: 'x'.repeat(4000) }, T0).zoo, undefined);
  const odd = revive(JSON.parse(JSON.stringify(raw).replace('{', '{"__proto__":{"zz":1},"constructor":1,')), T0); assert.equal(odd.zz, undefined); assert.equal(typeof odd.constructor, 'function');
});

test('คอก 0.15: เซฟเก่าได้เวลาเตรียมตัว 3 วัน และเกมรุ่นเก่าที่ตัดตัวที่ 4 ทิ้งไม่ทำสัตว์หาย', () => {
  const s = E.newState(T0, rng(4)); s.level = 20; s.barn = { hen: [{ fed: true, done: 9 }, { fed: false, done: 0 }] }; const was = plain(s); delete was.ranch;
  const a = revive(was, T0); assert.equal(a.ranch.calm, T0 + D.RANCH.calm * 1000); assert.equal(a.barn.hen.length, 2); assert.equal(a.ranch.hen.length, 2);
  Object.assign(s, { coins: 1e6 }); for (let i = 0; i < 3; i++) E.widen(s, 'hen'); while (E.adopt(s, 'hen').ok); assert.equal(s.barn.hen.length, 6);
  const cut = plain(s); cut.barn.hen.length = 3; assert.equal(revive(cut, T0).barn.hen.length, 6);
  const over = plain(s); over.ranch.size.hen = 99; over.barn.hen = Array(50).fill({ fed: true, done: 1e9 }); over.ranch.hen[0] = { left: -5, sick: 'x', baby: NaN, hung: 1e99 }; over.ranch.vet = 1e99;
  const b = revive(over, T0); assert.equal(b.barn.hen.length, 6); assert.equal(b.ranch.vet, T0 + D.DUTY * 1000); assert.equal(b.ranch.hen[0].sick, false);
  for (const junk of [null, [], 'x', { size: [], bag: null, hen: 'a', keep: [] }, { hen: [null, 3] }]) assert.ok(revive({ ...plain(s), ranch: junk }, T0));
});

test('บ้านเพี้ยน: ใช้สีหรือชุดที่ไม่มี ข้ามขั้นบ้าน หรือของแปลก ถูกปัดทิ้ง', () => {
  const a = plain(rich()); a.event = {}; a.season = {}; a.home = { up: 99, own: { constructor: 1, fence: 1, roof9: 1 }, roof: 2, suit: 7, free: 'x' };
  assert.deepEqual(revive(a, T0).home, { up: 2, own: { fence: 1 }, roof: 0, suit: 0, free: '' });
  a.house = 2; a.plots.length = 10; assert.equal(revive(a, T0).home.up, 0);
  for (const bad of [null, 5, 'x', [], { own: null }, { own: 5 }]) { a.home = bad; assert.equal(revive(a, T0).home.suit, 0); }
});

test('ชุดปีใหม่: เกมรุ่นเก่าตัดชุดทิ้งแต่พก event กลับมา ชุดต้องไม่หาย', () => {
  const s = rich(); s.home.own.suit4 = 1; s.event = { ny27: 1 };
  const old = plain(s); delete old.home.own.suit4;
  const b = revive(old, T0); assert.equal(b.home.own.suit4, 1); assert.deepEqual(b.event, { ny27: 1 });
  for (const bad of [null, 5, 'ny27', [], { constructor: 1 }]) { const a = plain(rich()); delete a.home.own.suit4; a.event = bad; assert.deepEqual(revive(a, T0).event, {}); }
});
test('ควาย: เกมก่อน 0.19 ตัดทิ้ง กลับมารุ่นใหม่แล้วยังอยู่ แต่ขายหมดแล้วไม่ฟื้น', () => {
  const s = sample(); Object.assign(s, { level: 30, coins: 1e6 }); E.adopt(s, 'buffalo'); E.adopt(s, 'buffalo'); s.goods.buffalo = 2; s.made.buffalo = 9; s.ranch.size.buffalo = 1; s.meadow.pals.buffalo[1].n = 'ทุย';
  const cut = JSON.parse(JSON.stringify(fromCode(toCode(s), T0))); for (const o of [cut.barn, cut.goods, cut.made, cut.ranch, cut.ranch.size]) delete o.buffalo;
  const back = revive(cut, T0); // ข้อความเซฟที่เกมรุ่นเก่าเขียน
  assert.equal(back.barn.buffalo.length, 2); assert.deepEqual([back.goods.buffalo, back.made.buffalo, back.ranch.size.buffalo, back.meadow.pals.buffalo[1].n], [2, 9, 1, 'ทุย']);
  E.sellAnimal(s, 'buffalo', 0); E.sellAnimal(s, 'buffalo', 0); assert.equal(fromCode(toCode(s), T0).barn.buffalo, undefined);
});

test('เซฟก่อน 0.20 ที่มีสัตว์ได้อาหาร 3 มื้อครั้งเดียว โหลดซ้ำหรือผ่านเกมรุ่นเก่าแล้วไม่ได้อีก', () => {
  const s = rich(); delete s.feed; const a = revive(plain(s), T0); assert.deepEqual(a.feed, { mash: 6, hay: 3, gift: true });
  a.feed.mash = 1; assert.equal(revive(plain(a), T0).feed.mash, 1); assert.deepEqual(revive({ ...plain(s), feed: 'x' }, T0).feed, { mash: 6, hay: 3, gift: true }); assert.equal(revive({ ...plain(a), feed: { mash: 1e9, hay: -4, gift: true } }, T0).feed.mash, 300);
  const none = rich(); none.barn = {}; delete none.feed; assert.deepEqual(revive(plain(none), T0).feed, { gift: false });
});
