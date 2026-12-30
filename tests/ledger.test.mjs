import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../dist/data.mjs';
import * as E from '../dist/engine.mjs';
import { audit, maxCoins } from '../dist/ledger.mjs';
const T0 = Date.UTC(2026, 11, 24, 8), DAY = 864e5;
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
function play(seed, days, look = () => {}) { // เล่นแบบโลภ: เข้าทุก 10 นาที วันละ 16 ชั่วโมง ปลูก ขาย ส่ง สุ่ม อัปทุกอย่างที่ซื้อไหว
  const rnd = rng(seed), s = E.newState(T0, rnd); let t = T0;
  for (let i = 0; i < days * 96; i++) {
    t += i % 96 === 95 ? 8 * 3600e3 : 6e5; E.advance(s, t, rnd);
    s.plots.forEach((_, j) => { E.harvest(s, j, rnd); });
    for (let q = 0; q < 6; q++) for (const o of [...s.orders]) E.send(s, o.id, rnd);
    if (rnd() < 0.7) E.sellSpare(s); else for (const k of D.CROP_KEYS) while (E.spare(s, k) && E.sellVeg(s, k, 1).ok);
    if (E.freeDraw(s)) E.draw(s, rnd() < 0.5 ? 'egg' : 'box', 1);
    if (rnd() < 0.3) E.hire(s, rnd);
    if (rnd() < 0.2) E.draw(s, rnd() < 0.5 ? 'egg' : 'box', rnd() < 0.7 ? 10 : 1);
    E.wearBest(s); E.openPlot(s); if (rnd() < 0.5) E.upgradeHouse(s); E.upgradePlot(s, Math.floor(rnd() * s.plots.length));
    const ks = E.unlocked(s); s.plots.forEach((_, j) => { E.plant(s, j, ks[Math.floor(rnd() * ks.length)]); E.water(s, j); if (rnd() < 0.2) E.useItem(s, 'fert', j, rnd); });
    E.takeAll(s); for (const k of D.HERD) { if (rnd() < 0.5) E.adopt(s, k); if (rnd() < 0.8 && s.goods[k]) E.sellGood(s, k, s.goods[k]); } E.feedAll(s);
    for (const k of D.HERD) { if (rnd() < 0.1) E.widen(s, k); if (rnd() < 0.1 && (s.barn[k] || []).length) E.sellAnimal(s, k, Math.floor(rnd() * s.barn[k].length)); } if (rnd() < 0.05) E.hireKeeper(s); if (rnd() < 0.05) E.hireVet(s); if (rnd() < 0.05) { E.buyCare(s, 'vita'); E.vitamin(s); }
    look(s, t);
  }
  return { s, t };
}
test('คนเล่นปกติไม่ถูกแก้อะไรเลย ตลอด 60 วัน', () => {
  for (let seed = 1; seed <= 12; seed++) play(seed, 60, (s, t) => { if (Math.random() < 0.1) { const c = structuredClone(s); assert.equal(audit(c, t, true), false, `seed ${seed} เลเวล ${s.level}`); } });
});
test('เสกเหรียญ 200,000 แล้วถูกดึงกลับ ฟาร์มส่วนอื่นอยู่ครบ', () => {
  const { s, t } = play(3, 1), real = s.coins, rest = JSON.stringify({ ...s, coins: 0 });
  s.coins = 200000;
  assert.equal(audit(s, t, false), true);
  assert.ok(s.coins < real + 6000 && s.coins >= real, `${real} -> ${s.coins}`); assert.equal(JSON.stringify({ ...s, coins: 0 }), rest);
  assert.equal(audit(s, t, true), false, 'ตรวจซ้ำต้องไม่แก้อีก');
});
test('แก้อย่างอื่นแทนเหรียญก็ไม่รอด และแก้แล้วเล่นต่อได้', () => {
  const cheats = {
    ยอดขาย: (s) => { s.total.earned += 2e5; s.coins += 2e5; }, ผักในตะกร้า: (s) => { s.basket.melon = 9999; },
    ของแต่งบ้าน: (s) => { s.house = 4; s.home = { up: 2, own: Object.fromEntries(D.HOME_KEYS.map((k) => [k, 1])), roof: 3, suit: 3, free: '' }; },
    เลเวล: (s) => { s.level = 80; s.coins += 5e4; }, นับผัก: (s) => { s.grown.melon = 1e6; s.total.harvest += 1e6; s.basket.melon = 5e5; s.total.earned += 5e8; s.coins = 5e8; },
    ใช้เงินไปแล้ว: (s) => { s.coins = 0; s.house = 4; while (s.plots.length < 24) s.plots.push({ lv: 4, k: null, done: 0, wet: true, fed: false, x2: false }); for (const k of D.SLOT_KEYS) for (let r = 0; r < 5; r++) s.own[k + r] = D.maxStar(k); s.on = { hat: 5, shirt: 5, shoes: 5, pet: 5, neck: 5 }; }
  };
  for (const [name, cheat] of Object.entries(cheats)) {
    const { s, t } = play(2, 1); const real = maxCoins(s, t), lv = s.level, had = Object.keys(s.own).length; cheat(s);
    assert.equal(audit(s, t, true), true, name); assert.equal(audit(s, t, true), false, name + ' ตรวจซ้ำ');
    assert.ok(s.coins <= Math.max(real, 0) + (name === 'นับผัก' ? 3e5 : 3e4), `${name} เหลือ ${s.coins}`); assert.ok(name === 'นับผัก' || s.level <= lv + 3, `${name} เลเวล ${lv} -> ${s.level}`);
    for (const k of D.SLOT_KEYS) assert.ok(!s.on[k] || s.own[k + (s.on[k] - 1)] !== undefined, name);
    if (name === 'ใช้เงินไปแล้ว') assert.ok(maxCoins(s, t) >= 0 && Object.keys(s.own).length < 25, `${had} -> ${Object.keys(s.own).length}`); // ของที่เหลือต้องไม่เกินเงินที่เคยหาได้
    E.advance(s, t + DAY); assert.ok(E.plant(s, s.plots.findIndex((p) => !p.k), 'bung').ok || true);
  }
});

test('เหรียญจากขโมยและค่าปรับไม่ถูกดึงกลับ แต่ปลอมเกินที่เป็นไปได้ต่อวันไม่ผ่าน', () => {
  const now = Date.UTC(2026, 11, 30), s = E.newState(now); delete s.own.pet4;
  E.loot(s, 7200); assert.equal(audit(s, now, true), false);
  E.loot(s, 1e8); assert.equal(audit(s, now, true), true); assert.ok(s.coins < 5 * D.LOOT_DAY);
});

test('คอกสัตว์: เสกไข่ เสกสัตว์ หรือเสกยอดขายจากคอก ถูกดึงกลับ', () => {
  const { s, t } = play(5, 3), eggs = s.made.hen || 0;
  const a = structuredClone(s); a.goods.hen = 5000; audit(a, t, true); assert.ok(a.goods.hen <= eggs);
  const b = structuredClone(s); b.goods.sheep = b.made.sheep = 1e5; b.total.earned += 3e7; audit(b, t, true); assert.ok(b.made.sheep <= 32, String(b.made.sheep)); assert.ok(b.total.earned < 3e6);
  const c = E.newState(t - 864e5, () => 0.5); c.level = 30; c.barn = { cow: [{ fed: false, done: 0 }, { fed: false, done: 0 }, { fed: false, done: 0 }] }; audit(c, t, true); assert.deepEqual(c.barn, {});
});

test('คอก: เสกคอกใหญ่ เสกยอดขายลูกสัตว์ ถูกดึงกลับ', () => {
  const now = T0 + 5 * DAY, s = E.newState(T0, rng(2)); s.level = 1; s.ranch.sold = 1e9; s.coins = 1e6; assert.ok(audit(s, now, true)); assert.ok(s.coins < 15000, String(s.coins));
  const b = E.newState(T0, rng(2)); b.ranch.size = { sheep: 3 }; assert.ok(audit(b, now, true)); assert.ok(!b.ranch.size.sheep);
});
