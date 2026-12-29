// กันโกงเท่าที่ทำได้ในเครื่องคนเล่น: ผลสุ่มล็อกกับเซฟ ของรายวันกับนาฬิกาที่ถอย เวลาจากเว็บ และคนสวนที่ทำงานตอนปิดเกม
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../dist/data.mjs';
import * as E from '../dist/engine.mjs';
import { revive, toCode, fromCode, webSkew } from '../dist/save.mjs';

const T0 = Date.UTC(2026, 11, 24, 5), DAY = 86400000;
const rng = (seed = 1) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const copy = (s) => JSON.parse(JSON.stringify(s));
const start = (seed = 7) => Object.assign(E.newState(T0, rng(seed)), { tut: 99, coins: 1e9 });

// ---------- ผลสุ่ม ----------
test('เซฟเดียวกันสุ่มกี่ครั้งก็ได้ผลเดิม: คัดลอก กู้รหัส ปิดเปิดเกม ไม่ช่วยให้ได้ของดีขึ้น', () => {
  const s = start();
  for (const m of ['egg', 'box']) {
    const a = E.draw(copy(s), m, 10).got;
    for (const again of [copy(s), fromCode(toCode(s), T0), revive(copy(s), T0)]) assert.deepEqual(E.draw(again, m, 10).got, a);
  }
  assert.notDeepEqual(E.draw(copy(s), 'box', 10).got, E.draw(start(8), 'box', 10).got, 'คนละเซฟได้คนละผล');
});
test('สุ่ม 10 ครั้งได้ของเดียวกับสุ่มทีละ 1 จำนวน 10 ครั้ง และสลับตู้ไปมาก็ไม่เปลี่ยนผล', () => {
  for (let seed = 0; seed < 300; seed++) {
    const s = start(seed); s.seed = seed; s.freeDay = s.day;
    for (const m of ['egg', 'box']) {
      const ten = copy(s), one = copy(s), mix = copy(s), a = E.draw(ten, m, 10).got, b = [], c = [];
      for (let i = 0; i < 10; i++) { b.push(...E.draw(one, m, 1).got); E.draw(mix, m === 'egg' ? 'box' : 'egg', 1); c.push(...E.draw(mix, m, 1).got); }
      assert.deepEqual(b, a); assert.deepEqual(c, a);
      assert.deepEqual([ten.own, ten.pity, ten.pulls], [one.own, one.pity, one.pulls]);
      assert.equal(ten.pulls[m], 10);
    }
  }
});
test('นับใบที่สุ่มทุกครั้ง แม้เทสต์ส่งตัวสุ่มมาเอง และสุ่มไม่สำเร็จไม่นับ', () => {
  const s = start(); s.freeDay = s.day;
  E.draw(s, 'egg', 10, rng(3)); E.draw(s, 'box', 1);
  assert.deepEqual(s.pulls, { egg: 10, box: 1 });
  s.coins = 0;
  assert.equal(E.draw(s, 'egg', 1).ok, false);
  assert.deepEqual(s.pulls, { egg: 10, box: 1 });
});
test('ผลสุ่มที่ล็อกไว้ยังออกตามอัตรา: seed เรียงกัน 40,000 เซฟ และเซฟเดียวสุ่มยาว 60,000 ใบ', () => {
  const N = 40000, near = (got, want, tol, t) => got.forEach((n, i) => assert.ok(Math.abs(n - want[i]) < tol, `${t} rank ${D.RANKS[i]} ${n.toFixed(2)} ควรใกล้ ${want[i]}`));
  for (const m of ['egg', 'box']) for (const n of [0, 1, 7]) { // ใบเดียวกันข้ามเซฟ ไม่มีการันตีมาเกี่ยว
    const seen = [0, 0, 0, 0, 0], slot = {};
    for (let seed = 0; seed < N; seed++) { const r = E.pullRnd(seed, m, n), rank = E.rollRank({ a: 0, ss: 0 }, r), q = Math.floor(r() * 4); seen[rank]++; slot[q] = (slot[q] || 0) + 1; }
    near(seen.map((q) => (q / N) * 100), D.RATE, 0.9, `ตู้ ${m} ใบที่ ${n}`);
    for (const q in slot) assert.ok(Math.abs(slot[q] / N - 0.25) < 0.012, 'ช่องของกระจายเท่ากัน');
  }
  for (const m of ['egg', 'box']) {
    const s = start(); const seen = [0, 0, 0, 0, 0]; let after = 0, high = 0, last = false;
    for (let i = 0; i < 6000; i++) for (const g of E.draw(s, m, 10).got) { const q = D.rankOf(g.r); seen[q]++; if (last) { high++; if (q >= 2) after++; } last = q >= 2; }
    near(seen.map((q) => q / 600), [48.2, 28.9, 16.1, 4.95, 1.8], 1.2, `ตู้ ${m} สุ่มยาว`); // การันตีทำให้ A และ SS มากกว่าที่เขียนไว้เล็กน้อย
    assert.ok(Math.abs(after / high - 0.2) < 0.015, `ใบถัดจาก A ขึ้นไป ได้ A ขึ้นไป ${((after / high) * 100).toFixed(1)}% ควรใกล้ 20%`);
  }
});

// ---------- วันและนาฬิกา ----------
const at = (y, m, d, h = 12) => Date.UTC(y, m - 1, d, h - 7); // เวลาไทย
function used(now) { const s = E.newState(now, rng(4)); Object.assign(s, { tut: 99, coins: 1e6, sent: 3, gift: true, bought: { giant: 2 }, freeDay: s.day }); return s; }
const daily = (s) => [s.sent === 0, s.gift === false, !s.bought.giant, E.freeDraw(s)];
const NEW = [true, true, true, true], NONE = [false, false, false, false];
test('วันใหม่ได้ของรายวันใหม่ ข้ามเดือน ข้ามปี และหายไป 30 วันก็ถูกต้อง', () => {
  for (const [a, b] of [[at(2026, 12, 9), at(2026, 12, 10)], [at(2026, 12, 31, 23), at(2027, 1, 1, 0)], [at(2028, 2, 28), at(2028, 2, 29)], [at(2026, 12, 24), at(2027, 1, 23)]]) { const s = used(a); E.advance(s, b); assert.deepEqual(daily(s), NEW); }
  const s = used(at(2026, 12, 24, 1)); E.advance(s, at(2026, 12, 24, 23)); assert.deepEqual(daily(s), NONE, 'วันเดิม');
});
test('ถอยนาฬิกา 1 วันไม่ได้ของเพิ่ม เดินหน้ากลับมาก็ไม่ได้ซ้ำ ได้ใหม่เมื่อถึงวันใหม่จริง', () => {
  const s = used(at(2026, 12, 24));
  for (let i = 0; i < 5; i++) { E.advance(s, at(2026, 12, 23)); assert.deepEqual(daily(s), NONE); E.advance(s, at(2026, 12, 24)); assert.deepEqual(daily(s), NONE); }
  E.advance(s, at(2026, 12, 25));
  assert.deepEqual(daily(s), NEW);
});
test('นาฬิกาเคยล้ำไปเป็นเดือนแล้วถูกแก้กลับ: วันนี้ไม่ได้เพิ่ม แต่พรุ่งนี้ได้ตามปกติ ไม่ถูกล็อก', () => {
  for (const far of [at(2027, 1, 24), at(2026, 12, 26), at(2036, 1, 1)]) {
    const s = used(far);
    E.advance(s, at(2026, 12, 24)); assert.deepEqual(daily(s), NONE);
    E.advance(s, at(2026, 12, 25)); assert.deepEqual(daily(s), NEW);
  }
  const s = used(at(2026, 12, 24)); s.day = 'เพี้ยน'; E.advance(s, at(2026, 12, 24)); assert.equal(s.day, '2026-12-24');
});
test('ยังไม่ใช้สิทธิ์สุ่มฟรี ถอยวันแล้วสิทธิ์ยังอยู่ ไม่หายและไม่งอก', () => {
  const s = used(at(2026, 12, 28)); s.freeDay = '';
  E.advance(s, at(2026, 12, 24)); assert.ok(E.freeDraw(s));
  E.draw(s, 'egg', 1); assert.ok(!E.freeDraw(s));
  E.advance(s, at(2026, 12, 23)); assert.ok(!E.freeDraw(s));
});
test('สปริงเกลอร์หมดเวลาระหว่างปิดเกม ผักที่ปลูกตอนฝนตกยังชุ่มจนเก็บ เก็บแล้วดินแห้ง', () => {
  let s = Object.assign(start(), { level: 20, items: { rain: 1 } });
  assert.ok(E.useItem(s, 'rain').ok); E.plant(s, 0, 'melon');
  E.advance(s, T0 + 3600000);
  s = revive(copy(s), T0 + 10 * 3600000); // ปิดเกม เปิดใหม่หลังฝนหยุดไปแล้ว
  E.advance(s, T0 + 7.9 * 3600000 + 2 * 3600000);
  assert.ok(s.at > s.rainUntil && s.plots[0].wet);
  assert.ok(E.isRipe(s.plots[0]), 'โตเต็มความเร็วตลอดทาง');
  E.harvest(s, 0); assert.equal(s.plots[0].wet, false);
});

// ---------- เวลาจากเว็บ ----------
const web = (off, wait = 0) => () => new Promise((ok) => setTimeout(() => ok({ headers: { get: () => new Date(Date.now() + off).toUTCString() } }), wait));
test('นาฬิกาเครื่องเพี้ยนเกิน 15 นาทีใช้เวลาเว็บ ไม่เกินใช้ของเครื่อง', async () => {
  for (const off of [0, 14 * 60000, -14 * 60000]) assert.equal(await webSkew(web(off)), 0);
  for (const off of [16 * 60000, -DAY, 30 * DAY]) assert.ok(Math.abs((await webSkew(web(off))) - off) < 2000);
});
test('ออฟไลน์ อ่านไม่ได้ หรือช้าเกินกำหนด ไม่ค้างและไม่ error', async () => {
  const bad = { headers: { get: () => null } };
  for (const ask of [async () => { throw new TypeError('ออฟไลน์'); }, async () => bad, async () => ({}), () => { throw new Error('ไม่มี fetch'); }, undefined && null]) if (ask) assert.equal(await webSkew(ask), null);
  const t = performance.now();
  assert.equal(await webSkew(() => new Promise(() => {}), 120), null);
  assert.ok(performance.now() - t < 400);
});

// ---------- คนสวน ----------
const farm = () => { const s = Object.assign(start(), { level: 20, house: 4 }); s.plots = Array.from({ length: 24 }, (_, i) => ({ lv: 1 + (i % 4), k: null, done: 0, wet: i % 4 === 3, fed: false, x2: false, bug: null })); for (const k of D.CROP_KEYS) s.seeds[k] = 200; s.plots.forEach((_, i) => E.plant(s, i, D.CROP_KEYS[i % 8])); return s; };
const flat = (s) => { const c = copy(s); for (const p of c.plots) p.done = Math.round(p.done); c.at = Math.round(c.at); return c; };
test('คนสวน: หายไปทีเดียวหรือเปิดค้างไว้ทีละวินาที ได้งานเท่ากัน', () => {
  const a = farm(), b = copy(a); // ตัวสุ่มคงที่ ไม่ให้โชคมีผล
  E.hire(a, () => 0.999); E.hire(b, () => 0.999);
  const one = E.advance(a, T0 + 5 * 3600000, () => 0.999).picked.length;
  let many = 0; for (let t = 5; t <= 5 * 3600; t += 5) many += E.advance(b, T0 + t * 1000, () => 0.999).picked.length;
  assert.equal(one, many); assert.ok(one > 20);
  assert.deepEqual([a.basket, a.level, a.xp, a.coins, a.seeds, a.helper.left], [b.basket, b.level, b.xp, b.coins, b.seeds, b.helper.left]);
});
test('คนสวน: ปิดเกม บันทึก กู้รหัส แล้วทำงานต่อจากเดิม ไม่ได้ของเพิ่ม', () => {
  const s = farm(); E.hire(s, () => 0.999); E.advance(s, T0 + 600000, () => 0.999);
  const go = (x) => { E.advance(x, T0 + 12 * 3600000, () => 0.999); return flat(x); };
  const want = go(copy(s));
  assert.deepEqual(go(revive(copy(s), T0 + 12 * 3600000)), want);
  assert.deepEqual(go(fromCode(toCode(s), T0 + 12 * 3600000)), want);
});
test('คนสวน: ทำงานไม่เกินที่จ้าง ไม่เกิน 24 ชั่วโมง เมล็ดไม่ติดลบ และนาฬิกาถอยไม่ทำให้พัง', () => {
  const s = farm(), cap = E.helperCap(s); E.hire(s);
  const r = E.advance(s, T0 + 30 * DAY);
  assert.ok(r.picked.length <= cap && s.helper.left >= 0 && !E.helperOn(s));
  for (const k of D.CROP_KEYS) assert.ok(s.seeds[k] >= 0 && Number.isInteger(s.seeds[k]));
  assert.equal(s.at, T0 + 30 * DAY);
  const b = farm(); E.hire(b); E.advance(b, T0 + 3600000); const left = b.helper.left;
  assert.equal(E.advance(b, T0 - 5 * DAY).picked.length, 0); assert.equal(b.helper.left, left);
  assert.ok(revive(copy(b), T0 - 5 * DAY).helper.until <= T0 - 5 * DAY + D.HELPER.hours * 3600000, 'โหลดใหม่แล้วไม่ได้จ้างยาวเกิน 1 วัน');
});
test('คนสวน: หายไป 30 วันคำนวณเสร็จไว และเลเวลขึ้นหลายขั้นได้ครบทุกขั้น', () => {
  const s = farm(); s.level = 15; s.plots.forEach((p) => { p.k = null; }); s.plots.forEach((_, i) => E.plant(s, i, 'melon')); E.hire(s);
  const t = performance.now(), r = E.advance(s, T0 + 30 * DAY), ms = performance.now() - t;
  assert.ok(ms < 100, ms.toFixed(1) + ' ms');
  assert.ok(r.ups.length >= 3);
  assert.deepEqual(r.ups.map((u) => u.level), r.ups.map((_, i) => 16 + i));
  assert.equal(s.level, 15 + r.ups.length);
});
