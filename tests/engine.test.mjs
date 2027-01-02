import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../dist/data.mjs';
import * as E from '../dist/engine.mjs';

const T0 = Date.UTC(2026, 11, 24, 5, 0, 0);
// ตัวสุ่มแบบกำหนดผลซ้ำได้
const rng = (seed = 1) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const fresh = () => { const s = E.newState(T0, rng(7)); s.tut = 99; return s; };
const go = (s, sec) => E.advance(s, s.at + sec * 1000);

test('เริ่มเกมมี 6 แปลง เมล็ดผักบุ้ง และออเดอร์ 3 ใบ', () => {
  const s = fresh();
  assert.equal(s.plots.length, 6);
  assert.equal(s.seeds.bung, 6);
  assert.equal(s.orders.length, 3);
  assert.deepEqual(s.orders[0].need, [{ k: 'bung', n: 3 }]);
});

test('ปลูก รดน้ำ รอ เก็บ แล้วผักเข้าตะกร้า', () => {
  const s = fresh();
  assert.ok(E.plant(s, 0, 'bung').ok);
  assert.equal(s.seeds.bung, 5);
  assert.ok(E.water(s, 0).ok);
  go(s, 29);
  assert.equal(E.harvest(s, 0).ok, false);
  go(s, 1);
  const r = E.harvest(s, 0, () => 0.99);
  assert.ok(r.ok);
  assert.equal(s.basket.bung, 1);
  assert.equal(s.plots[0].k, null);
  assert.equal(s.plots[0].wet, false, 'เก็บแล้วดินแห้ง');
});

test('ไม่รดน้ำโตช้าลงครึ่งหนึ่ง แต่ไม่ตาย', () => {
  const s = fresh();
  E.plant(s, 0, 'bung');
  go(s, 30);
  assert.ok(!E.isRipe(s.plots[0]));
  go(s, 30);
  assert.ok(E.isRipe(s.plots[0]));
  go(s, 30 * 86400);
  assert.ok(E.isRipe(s.plots[0]));
});

test('ผักโตตอนปิดเกม และนาฬิกาถอยหลังไม่ทำให้พัง', () => {
  const s = fresh();
  s.level = D.CROPS.melon.lv;
  s.coins = 1000;
  E.plant(s, 0, 'melon');
  E.water(s, 0);
  E.advance(s, T0 - 5e6);
  assert.equal(s.plots[0].done, 0);
  E.advance(s, s.at + 8 * 3600 * 1000);
  assert.ok(E.isRipe(s.plots[0]));
});

test('เมล็ดหมดแล้วซื้อให้อัตโนมัติถ้าเหรียญพอ ไม่พอก็บอก', () => {
  const s = fresh();
  s.seeds = {};
  s.coins = 5;
  const r = E.plant(s, 0, 'bung');
  assert.equal(r.paid, 5);
  assert.equal(s.coins, 0);
  assert.equal(E.plant(s, 1, 'bung').why, 'coins');
  assert.equal(E.plant(s, 1, 'melon').why, 'level');
});

test('ค่าพลังรวมถูกต้อง ช้างเพิ่มทุกค่า ดาวเพิ่มทีละ 1', () => {
  const s = fresh();
  Object.assign(s.own, { hat4: 3, shirt1: 1, shoes0: 0, pet4: 2, neck2: 0 });
  s.on = { hat: 5, shirt: 2, shoes: 1, pet: 5, neck: 3 };
  assert.deepEqual(E.power(s), { grow: 19 + 10, sell: 5 + 10, luck: 7 + 10, seed: 2 + 10 });
});

test('ค่าพลังมีผลจริง: โตไว ขายดี โชคดี คืนเมล็ด', () => {
  const s = fresh();
  const slow = E.speedOf(s, { ...s.plots[0], wet: true });
  s.own.hat4 = 0; s.on.hat = 5;
  assert.ok(Math.abs(E.speedOf(s, { ...s.plots[0], wet: true }) / slow - 1.16) < 1e-9);
  s.own.shirt4 = 0; s.on.shirt = 5;
  assert.equal(E.priceOf(s, 'tomato', 10), Math.round(D.CROPS.tomato.sell * 10 * 1.16));
  s.own.pet1 = 0; s.on.pet = 2; s.own.neck4 = 0; s.on.neck = 5; s.own.shoes4 = 0; s.on.shoes = 5;
  E.plant(s, 0, 'bung'); E.water(s, 0); go(s, 60);
  const r = E.harvest(s, 0, () => 0);
  assert.ok(r.lucky && r.back && r.n === 2);
});

test('ออเดอร์: ผักไม่ครบส่งไม่ได้ ส่งแล้วได้เงินมากกว่าขายร้าน และมีใบใหม่มาแทน', () => {
  const s = fresh();
  const o = s.orders[0];
  assert.equal(E.send(s, o.id).why, 'short');
  s.basket.bung = 3;
  const before = s.coins;
  const r = E.send(s, o.id, rng(3));
  assert.ok(r.ok);
  assert.ok(r.got > 3 * D.CROPS.bung.sell);
  assert.equal(s.coins, before + r.got + r.ups.reduce((a, u) => a + u.coins, 0));
  assert.equal(s.basket.bung, 0);
  assert.equal(s.orders.length, 3);
  assert.ok(!s.orders.some((q) => q.id === o.id));
});

test('ออเดอร์ที่สุ่มมาใช้เฉพาะผักที่ปลดล็อก และจ่ายดีกว่าขายร้านเสมอ', () => {
  const r = rng(11);
  for (let lv = 1; lv <= 14; lv++) {
    const s = fresh();
    s.level = lv;
    for (let i = 0; i < 300; i++) {
      const o = E.makeOrder(s, r);
      for (const q of o.need) { assert.ok(D.CROPS[q.k].lv <= lv); assert.ok(q.n >= 1); }
      assert.equal(new Set(o.need.map((q) => q.k)).size, o.need.length);
      assert.ok(o.pay > o.need.reduce((a, q) => a + D.CROPS[q.k].sell * q.n, 0) * 1.19);
    }
  }
});

test('ส่งครบ 3 ใบในวันเดียวได้ไอเทมครั้งเดียว วันใหม่เริ่มนับใหม่', () => {
  const s = fresh();
  let gifts = 0;
  for (let i = 0; i < 6; i++) { const o = s.orders[0]; for (const q of o.need) s.basket[q.k] = q.n; if (E.send(s, o.id, rng(i + 1)).gift) gifts++; }
  assert.equal(gifts, 1);
  E.advance(s, s.at + 86400000);
  assert.equal(s.sent, 0);
  assert.equal(s.gift, false);
});

test('ขายทั้งหมดเก็บผักที่ออเดอร์ต้องใช้ไว้ให้', () => {
  const s = fresh();
  s.orders = [{ id: 1, who: 'a', say: 0, need: [{ k: 'bung', n: 3 }], pay: 40, xp: 1 }];
  s.basket = { bung: 5, kad: 2 };
  const r = E.sellSpare(s);
  assert.equal(r.n, 4);
  assert.deepEqual([s.basket.bung, s.basket.kad], [3, 0]);
  assert.equal(E.sellSpare(s).why, 'none');
});

test('ปุ๋ยลดเวลาครึ่งหนึ่งได้รอบละครั้ง ยาผักยักษ์ได้ 2 เท่ารอบละครั้ง', () => {
  const s = fresh();
  s.items = { fert: 5, giant: 5 };
  assert.equal(E.useItem(s, 'fert', 0).why, 'grow');
  assert.equal(E.useItem(s, 'giant', 0).why, 'veg');
  E.plant(s, 0, 'bung'); E.water(s, 0); go(s, 10);
  assert.ok(E.useItem(s, 'fert', 0).ok);
  assert.equal(Math.round(E.leftOf(s, s.plots[0])), 10);
  assert.equal(E.useItem(s, 'fert', 0).why, 'fed');
  assert.ok(E.useItem(s, 'giant', 0).ok);
  assert.equal(E.useItem(s, 'giant', 0).why, 'x2');
  assert.deepEqual([s.items.fert, s.items.giant], [4, 4], 'ใช้ไม่ได้ต้องไม่เสียของ');
  go(s, 10);
  assert.equal(E.harvest(s, 0, () => 0.99).n, 2);
});

test('บัวทอง สปริงเกลอร์ กระดิ่ง และซองเมล็ด', () => {
  const s = fresh();
  s.items = { can: 2, rain: 2, bell: 1, seed: 1 };
  assert.equal(E.useItem(s, 'can').n, 6);
  assert.equal(E.useItem(s, 'can').why, 'wet');
  assert.ok(E.useItem(s, 'rain').ok);
  assert.equal(E.useItem(s, 'rain').why, 'raining');
  E.plant(s, 0, 'bung'); go(s, 40); E.harvest(s, 0);
  assert.equal(s.plots[0].wet, true, 'ฝนยังตก ดินชุ่มหลังเก็บ');
  E.plant(s, 0, 'bung');
  go(s, D.RAIN_SECONDS + 5);
  E.harvest(s, 0);
  assert.equal(s.plots[0].wet, false, 'สปริงเกลอร์หมดเวลา ดินแห้งหลังเก็บ');
  const id = s.orders[1].id;
  assert.ok(E.useItem(s, 'bell', id, rng(5)).ok);
  assert.ok(!s.orders.some((o) => o.id === id));
  assert.equal(E.useItem(s, 'seed', null, rng(5)).n, 3);
  assert.equal(E.useItem(s, 'seed').why, 'none');
});

test('ยาผักยักษ์ซื้อได้วันละ 2 ขวด', () => {
  const s = fresh();
  s.coins = 1000;
  assert.ok(E.buyItem(s, 'giant').ok);
  assert.ok(E.buyItem(s, 'giant').ok);
  assert.equal(E.buyItem(s, 'giant').why, 'daily');
  E.advance(s, s.at + 86400000);
  assert.ok(E.buyItem(s, 'giant').ok);
});

test('เปิดแปลงตามขั้นบ้าน และอัปแปลงมีผล', () => {
  const s = fresh();
  s.coins = 1e6;
  for (let i = 0; i < 6; i++) assert.ok(E.openPlot(s).ok);
  assert.equal(E.openPlot(s).why, 'house');
  for (let h = 2; h <= 4; h++) { assert.ok(E.upgradeHouse(s).ok); while (E.openPlot(s).ok); assert.equal(s.plots.length, D.HOUSES[h - 1].plots); }
  assert.equal(E.openPlot(s).why, 'full');
  const cap = E.helperCap(s);
  s.coins = 6e5;
  assert.ok(E.upgradeHouse(s).ok); assert.equal(E.helperCap(s), (cap / 3) * 4); assert.equal(E.openPlot(s).why, 'full');
  assert.equal(E.freeLeft(s), 1); assert.ok(E.upgradeHouse(s).ok); assert.equal(E.freeLeft(s), 2); assert.equal(s.house, 4); assert.equal(E.houseLv(s), 6);
  assert.equal(E.upgradeHouse(s).why, 'max'); assert.equal(s.coins, 50000);
  s.coins = 1e6;
  const base = E.speedOf(s, { ...s.plots[0], wet: true });
  E.upgradePlot(s, 0);
  assert.ok(Math.abs(E.speedOf(s, { ...s.plots[0], wet: true }) / base - 1.15) < 1e-9);
  E.upgradePlot(s, 0);
  E.plant(s, 0, 'bung'); go(s, 100);
  assert.equal(E.harvest(s, 0, () => 0.99).extra, Math.round(9 * 0.2));
  E.upgradePlot(s, 0);
  E.plant(s, 0, 'bung');
  assert.ok(E.isWet(s, s.plots[0]), 'น้ำหยดไม่ต้องรด');
  assert.equal(E.upgradePlot(s, 0).why, 'max');
});

test('เลเวลขึ้นได้หลายขั้นในครั้งเดียว และบอกผักที่ปลดล็อก', () => {
  const s = fresh();
  const ups = E.gainXp(s, D.xpNeed(1) + D.xpNeed(2) + 1);
  assert.deepEqual(ups.map((u) => u.level), [2, 3]);
  assert.deepEqual(ups.map((u) => u.crop), ['kad', 'chili']);
  assert.equal(s.xp, 1);
});

test('สุ่ม: อัตราออก การันตี ไม่ซ้ำ ดาว และเหรียญคืน', () => {
  for (const m of ['egg', 'box']) {
    const r = rng(m === 'egg' ? 21 : 22);
    const s = fresh();
    s.coins = 1e12; s.freeDay = s.day;
    const seen = [0, 0, 0, 0, 0];
    let sinceA = 0, sinceSS = 0;
    const N = 60000;
    for (let i = 0; i < N; i++) {
      const before = { ...s.own };
      const g = E.draw(s, m, 1, r).got[0], q = D.rankOf(g.r);
      seen[q]++;
      sinceA++; sinceSS++;
      if (q >= 2) { assert.ok(sinceA <= D.SURE_A); sinceA = 0; }
      if (q === 4) { assert.ok(sinceSS <= D.SURE_SS); sinceSS = 0; }
      assert.ok(sinceA < D.SURE_A && sinceSS < D.SURE_SS);
      if (q >= 3 && !g.fresh) assert.ok(D.MACHINES[m].slots.every((k) => D.SLOTS[k].names.every((_, n) => D.rankOf(n) !== q || before[k + n] !== undefined)), 'S/SS ห้ามซ้ำก่อนครบ');
      assert.ok(g.star <= D.maxStar(g.slot));
      assert.equal(g.paid, !g.fresh && before[g.slot + g.r] === D.maxStar(g.slot) ? D.REFUND[q] : 0);
    }
    const p = seen.map((n) => (n / N) * 100);
    // การันตีทำให้ A และ SS ออกมากกว่าที่เขียนไว้เล็กน้อย
    [48.2, 28.9, 16.1, 4.95, 1.8].forEach((want, i) => assert.ok(Math.abs(p[i] - want) < 1.2, m + ' rank ' + D.RANKS[i] + ' ' + p[i].toFixed(2)));
  }
});

test('สุ่มฟรีวันละครั้ง สุ่ม 10 ครั้งไม่กินสิทธิ์ฟรี', () => {
  const s = fresh();
  s.coins = 1800;
  assert.equal(E.drawCost(s, 1), 0);
  assert.ok(E.draw(s, 'box', 10, rng(4)).ok);
  assert.equal(E.drawCost(s, 1), 0);
  s.coins = 0;
  assert.ok(E.draw(s, 'egg', 1, rng(4)).ok);
  assert.equal(E.drawCost(s, 1), D.DRAW_ONE);
  assert.equal(E.draw(s, 'egg', 1).why, 'coins');
  E.advance(s, s.at + 86400000);
  assert.equal(E.drawCost(s, 1), 0);
});

test('ใส่และถอดของ ของที่ยังไม่มีใส่ไม่ได้', () => {
  const s = fresh();
  assert.equal(E.wear(s, 'hat', 4).why, 'locked');
  assert.equal(E.wear(s, 'hat', 0).off, false);
  assert.equal(s.on.hat, 1);
  assert.equal(E.wear(s, 'hat', 0).off, true);
  assert.equal(s.on.hat, 0);
});

test('เล่นจนหมดตัวก็ไม่ตัน', () => {
  const s = fresh();
  s.coins = 0; s.seeds = {}; s.basket = {};
  assert.equal(E.rescue(s).n, 3);
  assert.equal(E.rescue(s).ok, false);
});

test('เครื่องประดับอยู่บนตัวสัตว์เลี้ยง: ไม่มีสัตว์เลี้ยงใส่ไม่ได้ และถอดสัตว์เลี้ยงแล้วค่าพลังไม่ค้าง', () => {
  const s = fresh();
  Object.assign(s.own, { neck2: 0, pet3: 0 });
  assert.equal(E.wear(s, 'neck', 2).why, 'nopet');
  assert.ok(E.wear(s, 'pet', 3).ok && E.wear(s, 'neck', 2).ok);
  assert.equal(E.power(s).luck, 7);
  assert.equal(E.wear(s, 'pet', 3).neck, true);
  assert.deepEqual([s.on.pet, s.on.neck, E.power(s).luck], [0, 0, 0]);
});

test('ใส่ชุดที่ดีที่สุดเลือกค่าสูงสุดของทุกช่อง', () => {
  const s = fresh();
  Object.assign(s.own, { hat0: 3, hat1: 0, shirt2: 0, pet3: 0, pet4: 0, neck0: 1 });
  E.wearBest(s);
  assert.deepEqual(s.on, { hat: 1, shirt: 3, shoes: 0, pet: 5, neck: 1 });
});

test('เก็บผักชนิดเดิมครบจำนวนได้ดาวชำนาญครั้งเดียวต่อขั้น และขายผักนั้นได้แพงขึ้น', () => {
  const s = fresh();
  s.grown.kad = D.MASTER.kad[0] - 1;
  assert.equal(E.priceOf(s, 'kad', 100), D.CROPS.kad.sell * 100);
  s.level = 5; s.seeds.kad = 2;
  E.plant(s, 0, 'kad'); E.plant(s, 1, 'kad'); go(s, 9999);
  assert.equal(E.harvest(s, 0, () => 0.99).star, 1);
  assert.equal(E.harvest(s, 1, () => 0.99).star, 0);
  assert.equal(E.priceOf(s, 'kad', 100), Math.round(D.CROPS.kad.sell * 105));
  assert.equal(E.priceOf(s, 'bung', 100), D.CROPS.bung.sell * 100);
});

test('คนสวน: จ้างได้ตั้งแต่เลเวลที่กำหนด ไม่จ่ายล่วงหน้า และจ้างซ้อนไม่ได้', () => {
  const s = fresh();
  s.coins = 0;
  assert.equal(E.hire(s).why, 'level');
  s.level = D.HELPER.lv;
  assert.ok(E.hire(s).ok); assert.equal(s.coins, 0);
  assert.equal(s.helper.left, s.plots.length * D.HELPER.rounds);
  assert.equal(E.hire(s).why, 'hired');
});
test('คนสวน: ค่าแรงคิดตามผักที่เก็บจริง น้อยกว่ากำไรเสมอ ไม่ขึ้นกับเลเวล', () => {
  for (const k of D.CROP_KEYS) assert.ok(E.wageOf(k) >= 1 && E.wageOf(k) <= Math.ceil((D.CROPS[k].sell - D.CROPS[k].cost) / 3), k);
  for (const level of [3, 27]) {
    const s = fresh(); s.level = level; s.xp = 0; s.coins = 500; s.seeds = { kad: 6 };
    for (let i = 0; i < 6; i++) E.plant(s, i, 'kad');
    E.hire(s); const r = E.advance(s, T0 + 3600e3, () => 0.99), up = r.ups.reduce((a, u) => a + u.coins, 0);
    assert.equal(r.wage, 6 * E.wageOf('kad')); assert.equal(s.coins, 500 + up - r.wage); assert.deepEqual([s.helper.paid, s.helper.owe], [r.wage, 0]);
  }
});
test('คนสวน: เหรียญหมดก็ติดค่าแรงไว้ หักเมื่อมีรายได้ จ้างรอบใหม่หนี้ไม่หาย และคนที่จ่ายล่วงหน้าไว้ไม่โดนหักซ้ำ', () => {
  const s = fresh(); s.level = 27; s.coins = 0; s.seeds = { kad: 6 };
  for (let i = 0; i < 6; i++) E.plant(s, i, 'kad');
  E.hire(s); E.advance(s, T0 + 3600e3, () => 0.99);
  const owe = 6 * E.wageOf('kad'); assert.deepEqual([s.coins, s.helper.owe], [0, owe]);
  E.advance(s, T0 + 25 * 3600e3); E.hire(s); assert.equal(s.helper.owe, owe);
  s.coins = 1000; E.advance(s, s.at + 1000); assert.deepEqual([s.coins, s.helper.owe], [1000 - owe, 0]);
  const old = fresh(); old.level = 27; old.coins = 50; old.seeds = { kad: 6 }; for (let i = 0; i < 6; i++) E.plant(old, i, 'kad');
  E.hire(old); old.helper.paid = null; E.advance(old, T0 + 3600e3, () => 0.99); assert.equal(old.coins, 50); assert.equal(old.helper.owe, 0);
});

test('คนสวน: เก็บ รดน้ำ ปลูกซ้ำจากเมล็ดที่มีแม้ปิดเกม ไม่ซื้อเมล็ดเอง และผลเท่ากันไม่ว่าจะเปิดเกมค้างหรือปิดไว้', () => {
  const run = (steps) => {
    const s = fresh();
    s.level = 3; s.coins = 1e4; s.seeds = { kad: 8 };
    for (let i = 0; i < 6; i++) E.plant(s, i, 'kad');
    assert.equal(s.seeds.kad, 2);
    E.hire(s);
    const n = [];
    for (let i = 0; i < steps; i++) n.push(...E.advance(s, T0 + ((i + 1) * 3600e3) / steps, () => 0.99).picked);
    assert.equal(s.helper.paid, 8 * E.wageOf('kad'));
    return { s, n };
  };
  const a = run(1), b = run(720);
  for (const { s, n } of [a, b]) {
    assert.equal(n.length, 8, 'เก็บ 6 แปลงแรก กับอีก 2 แปลงที่มีเมล็ดเหลือ');
    assert.equal(s.basket.kad, 8);
    assert.equal(s.seeds.kad, 0);
    assert.equal(s.helper.got.kad, 8);
    assert.equal(s.helper.left, 6 * D.HELPER.rounds - 8);
    assert.equal(s.today.kad, 8);
    assert.ok(s.plots.every((p) => !p.k));
  }
});

test('คนสวน: หยุดเมื่อครบจำนวนหรือครบวัน และผักที่ค้างอยู่ยังโตต่อ', () => {
  const s = fresh();
  s.level = 3; s.coins = 1e4; s.seeds = { bung: 500 };
  for (let i = 0; i < 6; i++) E.plant(s, i, 'bung');
  E.hire(s);
  const r = E.advance(s, T0 + 3600e3, () => 0.99);
  assert.equal(r.picked.length, 6 * D.HELPER.rounds);
  assert.equal(s.helper.left, 0); assert.ok(s.at >= s.helper.until || E.helperOn(s), 'เวลายังเหลือ ต้องยังจ้างอยู่');
  assert.ok(s.plots.every(E.isRipe), 'รอบสุดท้ายปลูกไว้แล้วโตรอเจ้าของมาเก็บ');
  const t = fresh();
  t.level = 3; t.coins = 1e4; t.seeds = { chili: 6 };
  E.hire(t);
  E.advance(t, T0 + 25 * 3600e3);
  E.plant(t, 0, 'chili'); E.water(t, 0);
  assert.equal(E.advance(t, t.at + 3600e3).picked.length, 0, 'หมดวันแล้วไม่เก็บให้');
});

test('นับผักที่เก็บวันนี้แยกจากทั้งหมด และเริ่มใหม่ทุกวัน', () => {
  const s = fresh();
  E.plant(s, 0, 'bung'); E.water(s, 0); go(s, 30); E.harvest(s, 0, () => 0.99);
  assert.deepEqual([s.today.bung, s.grown.bung], [1, 1]);
  E.advance(s, s.at + 86400e3);
  assert.deepEqual([s.today.bung, s.grown.bung], [undefined, 1]);
});

test('แมลงทำให้โตช้า ต้องไล่ก่อนเก็บ ไล่แล้วได้ปุ๋ย', () => {
  const s = E.newState(T0, () => 0.3);
  s.tut = 99; s.items = {};
  E.prank(s, 'locust', 'สวน ก');
  assert.equal(s.bugs.length, 3, 'ยังไม่มีผัก แมลงรอไปก่อน');
  E.plant(s, 0, 'bung'); E.water(s, 0);
  const fast = E.speedOf(s, s.plots[0]);
  assert.equal(E.landBugs(s, () => 0), 1, 'แปลงละตัว');
  assert.equal(E.speedOf(s, s.plots[0]), fast * D.PRANK.slow);
  s.plots[0].done = D.CROPS.bung.time;
  assert.equal(E.harvest(s, 0).why, 'bug');
  assert.deepEqual(E.catchBug(s, 0), { ok: true, k: 'locust', from: 'สวน ก' });
  assert.equal(E.catchBug(s, 0).ok, false, 'ไล่ซ้ำไม่ได้ปุ๋ยเพิ่ม');
  assert.equal(s.items.fert, 1);
  assert.ok(E.harvest(s, 0).ok);
});
test('ภัยแล้งทำดินแห้ง ระบบน้ำหยดและสปริงเกลอร์กันได้ พายุดันผักถอย แต่ไม่แตะผักที่โตแล้ว', () => {
  const s = E.newState(T0, () => 0.3);
  s.tut = 99; s.seeds.bung = 6; s.plots[1].lv = 4;
  for (const i of [0, 1, 2]) { E.plant(s, i, 'bung'); E.water(s, i); }
  s.rainUntil = T0 + 1e6;
  assert.equal(E.prank(s, 'drought', 'ก').safe, true); assert.ok(s.plots[0].wet);
  s.rainUntil = 0;
  E.prank(s, 'drought', 'ก');
  assert.deepEqual([0, 1].map((i) => E.isWet(s, s.plots[i])), [false, true]);
  s.plots[0].done = 20; s.plots[2].done = 30;
  E.prank(s, 'storm', 'ก');
  assert.deepEqual([0, 2].map((i) => s.plots[i].done), [15, 30]);
  assert.ok(s.plots[0].wet, 'พายุมาพร้อมฝน');
  assert.equal(E.prank(s, 'constructor', 'ก').ok, false);
});
test('ของแกล้งแพงกว่าปุ๋ยที่คนโดนได้ ส่งให้กันเองไม่กำไร', () => {
  for (const q of Object.values(D.PRANKS)) assert.ok(q.cost > (q.bugs || 0) * D.ITEMS.fert.cost);
});
test('คนสวนไล่แมลงให้และเก็บผักต่อได้', () => {
  const s = E.newState(T0, () => 0.3);
  Object.assign(s, { tut: 99, level: 5, items: {} });
  E.plant(s, 0, 'bung'); E.prank(s, 'worm', 'สวน ก'); s.plots[0].done = D.CROPS.bung.time;
  const r = E.hire(s, () => 0.99);
  assert.equal(r.bugs, 1); assert.equal(r.picked.length, 1); assert.equal(s.items.fert, 1);
});

test('จ้างยามและตำรวจ เปลี่ยนเป็นคนเก่งกว่าได้ หมดเวลาแล้วเลิกเฝ้า', () => {
  const s = E.newState(T0, () => 0.3); s.coins = 10000;
  assert.ok(E.hireGuard(s, 1).ok); assert.equal(s.coins, 8500);
  assert.equal(E.hireGuard(s, 0).why, 'onduty'); assert.ok(E.hireGuard(s, 2).ok);
  assert.ok(E.hirePolice(s).ok); assert.equal(E.hirePolice(s).why, 'onduty');
  assert.equal(E.hireGuard(s, 9).ok, false);
  E.advance(s, T0 + D.DUTY * 1000 + 1);
  assert.deepEqual([E.guardOn(s), E.policeOn(s)], [false, false]);
});
test('ขโมยผักและค่าปรับ: ไม่ติดลบ ไม่นับคะแนน และผ่านการตรวจบัญชี', () => {
  const s = E.newState(T0, () => 0.3); s.basket.corn = 2; s.grown.corn = 2;
  assert.equal(E.stealPct(s), 0); s.on.pet = 5; s.own.pet4 = 10; assert.equal(E.stealPct(s), 80); s.on.pet = 10; s.own.pet9 = 10; s.on.hat = 8; s.on.shirt = 8; assert.equal(E.stealPct(s), 85); assert.equal(E.stealPct(s, 5), 40);
  assert.equal(E.happen(s, { kind: 'steal', state: 'hit', veg: 'corn', n: 5 }, 'ก').lost, 2);
  assert.equal(E.happen(s, { kind: 'steal', state: 'hit', veg: 'constructor', n: 5 }, 'ก').lost, 0);
  assert.equal(E.happen(s, { kind: 'storm', state: 'block' }, 'ก').ok, true);
  const was = s.coins, earned = s.total.earned;
  assert.equal(E.happen(s, { kind: 'steal', state: 'caught', fine: 1000 }, 'ก').got, 1000);
  assert.deepEqual([s.coins - was, s.total.earned - earned], [1000, 0]);
  assert.equal(E.payFine(s, 1e9), was + 1000); assert.equal(s.coins, 0);
});

test('สุ่มได้ครบทั้ง 40 ชิ้น S กับ SS ไม่ซ้ำก่อนครบ และแต่ละประเภทออกเท่ากัน', () => {
  const s = E.newState(T0, () => 0.3), seen = { hat: 0, shirt: 0, shoes: 0, neck: 0 }; s.coins = 1e9;
  for (let i = 0; i < 900; i++) for (const m of ['egg', 'box']) for (const g of E.draw(s, m, 10).got) {
    if (D.rankOf(g.r) >= 3 && !g.fresh) assert.ok(D.MACHINES[m].slots.every((k) => D.SLOTS[k].names.every((_, r) => D.rankOf(r) !== D.rankOf(g.r) || s.own[k + r] !== undefined)));
    if (m === 'box') seen[g.slot]++;
  }
  assert.equal(Object.keys(s.own).length, D.PIECES); assert.equal(D.PIECES, 40);
  for (const k in seen) assert.ok(Math.abs(seen[k] / 9000 - 0.25) < 0.03, k + seen[k]);
});
test('สัตว์สายแสบช่วยฟาร์มได้ครึ่งเดียว ใส่ชุดดีสุดเลือกสายฟาร์มก่อน', () => {
  assert.equal(E.powerOf('pet', 7, 0), 4); assert.equal(E.powerOf('hat', 7, 0), E.powerOf('hat', 2, 0));
  const s = E.newState(T0, () => 0.3); Object.assign(s.own, { pet2: 0, pet7: 0, hat5: 0, hat3: 0, hat8: 0 }); s.on.hat = 9;
  E.wearBest(s); assert.equal(s.on.pet, 3); assert.equal(s.on.hat, 9, 'ค่าเท่ากันไม่ถอดของเดิม');
});

test('ลูกค้า 10 คน: มาตามเลเวล ไม่ซ้ำกันบนจอ สั่งแต่ผักที่ปลดล็อก และไม่จ่ายเกินเพดาน', () => {
  assert.equal(Object.keys(D.PEOPLE).length, 10);
  for (const lv of [1, 4, 6, 9, 15, 40]) {
    const r = rng(lv), s = E.newState(T0, r); s.level = lv; const seen = new Set(); let boss = 0;
    for (let i = 0; i < 3000; i++) {
      const old = s.orders.splice(i % 3, 1)[0], o = E.makeOrder(s, r, old.who); s.orders.splice(i % 3, 0, o); seen.add(o.who);
      const p = D.PEOPLE[o.who], worth = o.need.reduce((a, q) => a + D.CROPS[q.k].sell * q.n, 0);
      assert.ok((p.lv || 1) <= lv); assert.equal(new Set(s.orders.map((q) => q.who)).size, 3);
      assert.ok(o.need.length >= 1 && o.need.length <= 3 && o.need.every((q) => q.n >= 1 && q.n <= 99 && D.CROPS[q.k].lv <= lv));
      assert.ok(o.pay <= worth * D.ORDER_BONUS + 8, 'ตัวตรวจบัญชีคิดจาก ORDER_BONUS'); if (p.daily) boss++;
      if (lv > 4) assert.notEqual(o.who, old.who);
    }
    assert.equal(seen.size, E.visitors(s).length); assert.ok(boss <= 1, 'มาวันละครั้ง');
  }
});
test('ของแถม หัวใจ และเปลี่ยนใบฟรีวันละครั้ง', () => {
  const s = E.newState(T0, () => 0.3); Object.assign(s, { level: 20, items: {}, seeds: {}, basket: { bung: 999 } });
  const give = (who) => { s.orders[0] = { id: 500 + s.total.orders, who, say: 0, need: [{ k: 'bung', n: 1 }], pay: 10, xp: 1 }; return E.send(s, 500 + s.total.orders, () => 0.3); };
  assert.deepEqual(give('e').thanks, { seed: 'bung', n: 2 }); assert.equal(s.seeds.bung, 2);
  assert.deepEqual(give('g').thanks, { item: 'fert', n: 1 }); assert.equal(s.items.fert, 1);
  let r; for (let i = 0; i < 5; i++) r = give('a');
  assert.deepEqual(r.heart, { who: 'a', n: 1, item: 'seed' }); assert.equal(give('a').heart, null); assert.equal(E.heartsOf(s, 'a'), 1);
  const was = s.orders[1]; assert.ok(E.swapFree(s, was.id, () => 0.3).ok); assert.notEqual(s.orders[1].who, was.who);
  assert.equal(E.swapFree(s, s.orders[1].id).ok, false); E.advance(s, T0 + 864e5); assert.equal(E.canSwap(s), true);
});

test('กันโกง: ย้อนเซฟแล้วได้ออเดอร์ใบเดิม และวันไม่ขึ้นกับเขตเวลาเครื่อง', () => {
  const s = E.newState(T0, rng(5)); s.level = 20; const copy = structuredClone(s), id = s.orders[0].id;
  E.swapFree(s, id); E.swapFree(copy, id); assert.deepEqual(copy.orders, s.orders);
  const seen = new Set(); for (let i = 0; i < 40; i++) { s.swapDay = ''; E.swapFree(s, s.orders[0].id); seen.add(JSON.stringify([s.orders[0].who, s.orders[0].need])); } assert.ok(seen.size > 20, 'แต่ละใบยังต่างกัน');
  assert.equal(E.dayKey(Date.UTC(2026, 11, 28, 16, 59)), '2026-12-28'); assert.equal(E.dayKey(Date.UTC(2026, 11, 28, 17)), '2026-12-29');
});

test('คอกสัตว์: ซื้อ ให้อาหาร รอ เก็บ ขาย', () => {
  const s = E.newState(T0, rng(9)); Object.assign(s, { level: 7, coins: 5000, basket: {}, feed: { mash: 3, gift: true }, orders: [] }); s.ranch.calm = 1e15;
  assert.equal(E.adopt(s, 'hen').why, 'level'); s.level = 8;
  assert.equal(E.adopt(s, 'cow').why, 'level'); assert.equal(E.adopt(s, 'constructor').why, 'level');
  for (let i = 0; i < 3; i++) assert.ok(E.adopt(s, 'hen').ok);
  assert.equal(E.adopt(s, 'hen').why, 'pen'); assert.equal(s.coins, 2000);
  assert.equal(E.take(s, 'hen', 0).ok, false); assert.equal(E.feedAll(s).n, 3); assert.equal(s.feed.mash, 0); assert.equal(E.feed(s, 'hen', 0).why, 'fedup');
  E.advance(s, T0 + 3.9 * 36e5); assert.equal(E.readyOf(s), 0);
  E.advance(s, T0 + 30 * 864e5); assert.equal(E.readyOf(s), 3, 'หายไป 30 วันก็ได้ตัวละชิ้นเดียว');
  assert.deepEqual(E.takeAll(s).got, { hen: 3 }); assert.equal(E.hungryOf(s), 3); assert.equal(s.made.hen, 3);
  const c = s.coins, e = s.total.earned; assert.equal(E.sellGood(s, 'hen', 3).got, 300); assert.equal(s.coins, c + 300); assert.equal(s.total.earned, e + 300); assert.equal(E.sellGood(s, 'hen', 1).ok, false);
  const f = E.feedAll(s); assert.deepEqual([f.why, f.more], ['food', { mash: 3 }]); assert.equal(E.feed(s, 'hen', 0).why, 'food');
  assert.equal(E.feed(s, 'hen', 9).ok, false); assert.equal(E.feed(s, 'x', 0).ok, false);
});

const H = 36e5, DAY = 24 * H;
const ranch = (more = {}, seed = 9) => { const s = E.newState(T0, rng(seed)); Object.assign(s, { level: 20, coins: 1e5, basket: { bung: 50, kad: 50 }, feed: { gift: true }, orders: [], ...more }); return s; };
const pellets = (s) => { s.ranch.bag.pellet = 1e5; return s; }; // กินอาหารเม็ด ไม่กินต่อเองตอนเก็บ
const never = (s) => { s.ranch.vita = 1e15; return s; }; // ไม่ป่วยเอง
test('สัตว์อดเกิน 1 วันจะป่วย เริ่มนับตายเมื่อเห็นแล้วเท่านั้น', () => {
  const s = never(ranch()); E.adopt(s, 'hen');
  E.advance(s, T0 + 23 * H); assert.equal(E.sickOf(s), 0);
  const r = E.advance(s, T0 + 25 * H); assert.deepEqual(r.pen.ill, ['hen']); assert.equal(E.mood(s, 'hen', 0), 'sick');
  assert.equal(E.feed(s, 'hen', 0).why, 'sick'); assert.equal(E.sellAnimal(s, 'hen', 0).why, 'sick');
  E.advance(s, T0 + 60 * DAY); assert.equal(E.sickOf(s), 1, 'ไม่ได้เปิดเกม 2 เดือนก็ยังไม่ตาย');
  assert.equal(E.seeSick(s), 1); assert.equal(E.seeSick(s), 0);
  E.advance(s, T0 + 60 * DAY + 23.9 * H); assert.equal(E.sickOf(s), 1);
  const d = E.advance(s, T0 + 60 * DAY + 24.1 * H); assert.deepEqual(d.pen.died, ['hen']); assert.deepEqual([s.barn, s.ranch.hen], [{}, undefined]);
});
test('ยา อาหารเม็ด วิตามิน ใช้ได้เฉพาะที่ควรใช้ ใช้ไม่ได้ของไม่หาย', () => {
  const s = never(ranch({ basket: {} })); E.adopt(s, 'hen'); assert.equal(E.buyCare(s, 'constructor').why, 'none');
  for (const k of D.CARE_KEYS) assert.ok(E.buyCare(s, k).ok); assert.equal(E.cure(s, 'hen', 0).why, 'well'); assert.equal(E.vitamin(s).why, 'vita');
  assert.ok(E.feedPellet(s, 'hen', 0).ok); assert.equal(E.feedPellet(s, 'hen', 0).why, 'fedup'); assert.equal(s.ranch.bag.pellet, 0);
  E.advance(s, T0 + 5 * H); E.take(s, 'hen', 0); E.advance(s, T0 + 30 * H); assert.equal(E.sickOf(s), 1); assert.ok(E.cure(s, 'hen', 0).ok); assert.equal(E.mood(s, 'hen', 0), 'hungry'); assert.equal(s.ranch.bag.med, 0); assert.equal(s.ranch.bag.vita, 1);
});
test('ขยายคอกและขายสัตว์ ซื้อแล้วขายไม่มีทางได้กำไร', () => {
  const s = never(ranch()); for (let i = 0; i < 3; i++) E.adopt(s, 'hen'); assert.equal(E.adopt(s, 'hen').why, 'pen');
  for (let i = 0; i < 3; i++) assert.ok(E.widen(s, 'hen').ok); assert.equal(E.widen(s, 'hen').why, 'widest'); assert.equal(E.widen(s, 'cow').why, 'level');
  while (E.adopt(s, 'hen').ok); assert.equal(s.barn.hen.length, 6); const c = s.coins, e = s.total.earned;
  assert.equal(E.sellAnimal(s, 'hen', 5).got, 500); s.ranch.hen[0].born = true; assert.equal(E.sellAnimal(s, 'hen', 0).got, 250); assert.equal(s.ranch.sold, 250); assert.equal(s.coins, c + 750); assert.equal(s.total.earned, e, 'ไม่นับเข้าอันดับ');
});
test('หมอสัตว์รักษาทันทีและกันตายตลอดวันที่จ้าง', () => {
  const s = never(ranch()); for (let i = 0; i < 2; i++) E.adopt(s, 'sheep'); E.advance(s, T0 + 25 * H); assert.equal(E.sickOf(s), 2); E.seeSick(s);
  const v = E.hireVet(s); assert.deepEqual([v.cost, v.n], [160, 2]); assert.equal(E.hireVet(s).why, 'onduty'); E.advance(s, T0 + 48 * H); assert.equal(E.sickOf(s), 0);
  const r = E.advance(s, T0 + 49.5 * H); assert.equal(E.sickOf(s) + r.pen.healed, 2);
});
test('คนเลี้ยงสัตว์ทำงานตอนปิดเกม ไม่แตะผักที่ลูกค้าสั่ง หักค่าแรงจากของที่เก็บ', () => {
  const s = never(ranch({ basket: { corn: 1 }, feed: { mash: 2, gift: true } })); s.orders = [{ id: 1, who: 'a', say: 0, need: [{ k: 'corn', n: 1 }], pay: 1, xp: 1 }]; E.adopt(s, 'hen'); E.buyCare(s, 'pellet'); const c = s.coins;
  assert.ok(E.hireKeeper(s).ok); assert.equal(E.hireKeeper(s).why, 'onduty');
  const r = E.advance(s, T0 + 23 * H); assert.deepEqual(r.pen.got, { hen: 3 }); assert.equal(s.basket.corn, 1, 'ผักที่ลูกค้าสั่งไม่ถูกใช้'); assert.equal(s.ranch.bag.pellet, 0); assert.equal(s.goods.hen, 3); assert.equal(s.coins, c - 45); assert.equal(s.made.hen, 3);
  const a = never(ranch({ basket: { corn: 9 } })), b = never(ranch({ basket: { corn: 9 } })); for (const q of [a, b]) { for (let i = 0; i < 3; i++) E.adopt(q, 'hen'); E.hireKeeper(q); }
  E.advance(a, T0 + 40 * H); for (let i = 1; i <= 400; i++) E.advance(b, T0 + i * 0.1 * H); assert.deepEqual([a.goods, a.basket, a.coins], [b.goods, b.basket, b.coins], 'เปิดทิ้งไว้กับปิดเกมได้เท่ากัน');
});
test('มีลูกเองวันละไม่เกินตัว ต้องอิ่ม มีที่ว่าง และย้อนเซฟได้ผลเดิม', () => {
  let births = 0, ill = 0, days = 0;
  for (let q = 1; q <= 60; q++) { const s = pellets(ranch({}, q)); E.widen(s, 'hen'); E.adopt(s, 'hen'); E.adopt(s, 'hen'); E.feedAll(s); const twin = structuredClone(s);
    for (let i = 1; i <= 20; i++) { for (const z of [s, twin]) { const r = E.advance(z, T0 + i * DAY); if (z === s) { births += r.pen.born.length; ill += r.pen.ill.length; days++; } assert.ok(r.pen.born.length <= 1); z.ranch.bag.med = 9; z.barn.hen.forEach((_, j) => E.cure(z, 'hen', j)); E.takeAll(z); E.feedAll(z); } if ((s.barn.hen || []).length > 3) { E.sellAnimal(s, 'hen', 0); E.sellAnimal(twin, 'hen', 0); } }
    assert.deepEqual(s, twin); }
  assert.ok(births / days > 0.08 && births / days < 0.21, String(births / days)); assert.ok(ill > 0);
  const lone = pellets(never(ranch())); E.adopt(lone, 'hen'); E.feedAll(lone); for (let i = 1; i <= 60; i++) { E.advance(lone, T0 + i * DAY); E.takeAll(lone); E.feedAll(lone); } assert.equal(lone.barn.hen.length, 1, 'ตัวเดียวไม่มีลูก');
});

test('หมอและวิตามินคุ้มครองคืนที่จ้างไว้ แม้เปิดเกมหลังหมดเวลา และดูฟาร์มคนอื่นไม่แต่งเรื่องเพิ่ม', () => {
  const night = D.SEASON.from + 9 * DAY; let a = 0, b = 0, c = 0;
  for (let q = 1; q <= 400; q++) for (const w of ['vet', 'vita', '']) { const s = ranch({}, q); s.at = night - 12 * H; s.day = E.dayKey(s.at); s.ranch.size.hen = 1; for (let i = 0; i < 4; i++) E.adopt(s, 'hen'); pellets(s); E.feedAll(s); if (w) s.ranch[w] = night + 36e5; const r = E.advance(s, night + 5 * 36e5); if (w === 'vet') a += E.sickOf(s); else if (w) b += E.sickOf(s); else c += E.sickOf(s); assert.ok(r); }
  assert.deepEqual([a, b], [0, 0]); assert.ok(c > 0);
  for (let q = 1; q <= 100; q++) { const s = ranch({}, q); s.still = true; pellets(s); s.ranch.size.hen = 3; E.adopt(s, 'hen'); E.adopt(s, 'hen'); E.feedAll(s); E.advance(s, T0 + 3 * DAY); assert.equal(s.barn.hen.length, 2); assert.equal(E.sickOf(s), 0); }
});

test('สุ่มทุกระดับได้ชิ้นที่ยังไม่มีก่อนชิ้นซ้ำ และใส่ทั้งชุดได้เมื่อครบคู่', () => {
  for (const m of ['egg', 'box']) for (let q = 1; q <= 60; q++) {
    const s = E.newState(T0, rng(q)); s.coins = 1e7;
    for (let i = 0; i < 60; i++) { const had = { ...s.own }, g = E.draw(s, m, 1).got[0], rank = D.rankOf(g.r), left = D.MACHINES[m].slots.some((k) => D.SLOTS[k].names.some((_, r) => D.rankOf(r) === rank && had[k + r] === undefined)); assert.equal(g.fresh, left); }
  }
  const s = E.newState(T0, rng(1)); assert.equal(E.setsDone(s), 1); assert.equal(E.wearSet(s, 7).ok, false); assert.equal(E.wearSet(s, 'x').ok, false); s.own.hat7 = 0; assert.equal(E.wearSet(s, 7).ok, false); s.own.shirt7 = 0; assert.ok(E.wearSet(s, 7).ok); assert.deepEqual([s.on.hat, s.on.shirt], [8, 8]); assert.ok(E.suited(s));
  assert.equal(D.SETS.length, D.countOf('hat')); assert.equal(D.SETS.length, D.countOf('shirt'));
});

test('ภารกิจ 7 วัน: วันละข้อ รับซ้ำไม่ได้ และคนที่เลเวลสูงอยู่แล้วไม่มี', () => {
  const s = E.newState(T0, rng(3)); const day = 864e5; let t = T0;
  for (let i = 0; i < 7; i++) {
    const q = E.questOf(s); assert.equal(q.day, i + 1); assert.equal(q.have, 0); assert.equal(E.questTake(s).ok, false);
    s.total[q.kind] += q.n; const coins = s.coins; assert.ok(E.questTake(s).ok); assert.equal(s.coins, coins, 'ไม่แจกเหรียญ'); assert.equal(E.questTake(s).ok, false); assert.equal(E.questOf(s), null);
    E.advance(s, t + 36e5); assert.equal(E.questOf(s), null, 'วันเดียวกันยังไม่มีข้อใหม่'); E.advance(s, t - day); assert.equal(E.questOf(s), null, 'ถอยนาฬิกาไม่ได้ข้อใหม่'); t += day; E.advance(s, t);
  }
  assert.equal(E.questOf(s), null); assert.equal(s.quest.n, 7);
});
test('ลูกค้าสั่งมากขึ้นตามเลเวล แต่ราคาไม่เกินเพดานของตัวตรวจบัญชี', () => {
  const avg = (lv) => { const s = E.newState(T0, rng(1)); s.level = lv; let sum = 0; for (let i = 0; i < 400; i++) { const o = E.makeOrder(s, rng(i + 1)); const v = o.need.reduce((a, q) => a + D.CROPS[q.k].sell * q.n, 0); assert.ok(o.pay <= v * D.ORDER_BONUS + 8); assert.ok(o.need.every((q) => q.n <= 60)); sum += o.pay; } return sum / 400; };
  assert.ok(avg(30) > avg(15) && avg(15) > avg(8)); assert.ok(Math.abs(avg(60) - avg(90)) < 1, 'มีเพดาน');
});

test('คฤหาสน์สุ่มฟรีวันละ 2 ครั้ง ครั้งที่ 3 เสียเงิน วันใหม่ได้ใหม่', () => {
  const s = fresh(); Object.assign(s, { house: 4, coins: 1000 }); s.home.up = 2;
  assert.equal(E.draw(s, 'box', 1).cost, 0); assert.equal(E.draw(s, 'egg', 1).cost, 0);
  assert.equal(E.draw(s, 'box', 1).cost, D.DRAW_ONE);
  E.advance(s, s.at + 86400000); assert.equal(E.freeLeft(s), 2);
});

test('ของแต่งบ้านและชุดแฟชั่น: ซื้อครั้งเดียว เปิดปิดได้ ไม่เปลี่ยนค่าพลัง', () => {
  const s = fresh(); s.coins = 10; const p = E.power(s);
  assert.equal(E.buyHome(s, 'fence').why, 'coins'); assert.equal(E.buyHome(s, 'constructor').why, 'none'); assert.equal(E.useHome(s, 'pond').why, 'none');
  s.coins = 1e6;
  for (const k of D.HOME_KEYS.filter((k) => !D.HOME[k].event && D.HOME[k].season === undefined)) { const was = s.coins; assert.ok(E.buyHome(s, k).ok, k); assert.equal(was - s.coins, D.HOME[k].cost); assert.equal(E.buyHome(s, k).why, 'max'); assert.equal(was - s.coins, D.HOME[k].cost); }
  assert.deepEqual(E.power(s), p); assert.equal(s.home.suit, 3); assert.equal(E.lookOf(s).suit, 3); assert.deepEqual(E.yardOf(s), D.YARD.filter((k) => D.HOME[k].cost));
  assert.equal(E.roofOf(s), 0, 'กระท่อมทาสีไม่ได้'); s.house = 2; assert.equal(E.roofOf(s), 3);
  assert.equal(E.useHome(s, 'pond').on, false); assert.ok(!E.yardOf(s).includes('pond')); assert.equal(E.useHome(s, 'roof1').on, true); assert.equal(s.home.roof, 1); assert.equal(E.useHome(s, 'roof1').on, false);
  E.wearBest(s); assert.equal(s.home.suit, 3, 'ใส่ชุดดีสุดไม่ถอดชุดแฟชั่น'); E.wear(s, 'hat', 0); assert.equal(s.home.suit, 0);
});

test('คนสวน: เล่นอยู่ทำงานจนครบ 1 วันจริง ไม่หยุดเพราะครบจำนวนแปลง ปิดเกมยังจำกัดเหมือนเดิม', () => {
  const s = fresh(); Object.assign(s, { level: 9, tut: 99, coins: 1e5 }); s.seeds.bung = 1e5; s.plots.forEach((_, i) => E.plant(s, i, 'bung')); assert.ok(E.hire(s).ok);
  const cap = E.helperCap(s), end = s.helper.until; let n = 0;
  assert.equal(E.advance(s, s.at + 3600e3).picked.length, cap, 'ไม่แตะเลย 1 ชั่วโมง ได้เท่าโควตา'); assert.equal(E.advance(s, s.at + 3600e3).picked.length, 0);
  while (s.at + 60e3 < end) { assert.ok(E.helperOn(s)); E.recall(s); n += E.advance(s, s.at + 60e3).picked.length; }
  assert.ok(n > cap * 100, String(n)); E.advance(s, end); assert.equal(E.helperOn(s), false); assert.equal(E.recall(s), false); assert.equal(E.hire(s).ok, true);
});

test('ชุดปีใหม่: รับได้เฉพาะช่วงแจก ฟรี ครั้งเดียว ได้แล้วอยู่ตลอด', () => {
  const s = fresh(), { from, to } = D.EVENTS.ny27, was = s.coins;
  assert.equal(new Date(from + 7 * 3600e3).toISOString().slice(0, 16), '2026-12-31T00:00'); assert.equal(new Date(to + 7 * 3600e3).toISOString().slice(0, 16), '2027-01-08T00:00');
  s.at = from - 1; assert.equal(E.buyHome(s, 'suit4').why, 'none');
  s.at = to; assert.equal(E.buyHome(s, 'suit4').why, 'none');
  s.at = from; assert.ok(E.giving(s, 'ny27')); assert.ok(E.buyHome(s, 'suit4').ok); assert.equal(s.coins, was); assert.equal(E.lookOf(s).suit, 4);
  assert.equal(E.buyHome(s, 'suit4').why, 'max'); assert.equal(E.giving(s, 'ny27'), false);
  s.at = to + 1e9; assert.equal(E.useHome(s, 'suit4').on, false); assert.equal(E.useHome(s, 'suit4').on, true);
});

// ---------- ฤดูกาล ----------
const WEEKS = (n) => D.SEASON.from + n * 7 * DAY;
test('ฤดูหมุนทุกวันจันทร์เวลาไทย ก่อนเริ่มนับเป็นฤดูหนาว ผักทุกชนิดอยู่ในฤดูเดียว', () => {
  assert.equal(new Date(D.SEASON.from + 7 * H).getUTCDay(), 1);
  assert.deepEqual([-3, 0, 1, 2, 3].map((n) => E.seasonAt(WEEKS(n)).k), ['cool', 'cool', 'hot', 'rain', 'cool']);
  assert.equal(E.seasonAt(WEEKS(1) - 1).k, 'cool');
  assert.deepEqual(D.SEASONS.flatMap((q) => q.crops).sort(), [...D.CROP_KEYS].sort());
  assert.deepEqual([4, 5, 8, 9, 16, 17, 18, 19, 23].map((h) => E.timeOf(Date.UTC(2027, 0, 5, h) - 7 * H)), ['night', 'morn', 'morn', 'day', 'day', 'dusk', 'dusk', 'night', 'night']);
});
test('ผักประจำฤดูโตไวขึ้น ปิดเกมข้ามฤดูได้เท่ากับเปิดค้างไว้', () => {
  const at = WEEKS(1) - H, mk = () => { const s = fresh(); s.at = at; s.day = E.dayKey(at); s.tut = 99; s.level = 20; s.seeds.pumpkin = s.seeds.melon = 9; return s; };
  const a = mk(), b = mk(); for (const s of [a, b]) { s.on = { hat: 0, shirt: 0, shoes: 0, pet: 0, neck: 0 }; E.plant(s, 0, 'pumpkin'); E.plant(s, 1, 'melon'); E.water(s, 0); E.water(s, 1); }
  assert.ok(Math.abs(E.speedOf(a, a.plots[0]) - 1.15) < 1e-9); assert.equal(E.speedOf(a, a.plots[1]), 1);
  E.advance(a, at + 3 * H); for (let i = 1; i <= 36; i++) E.advance(b, at + i * 5 * 6e4);
  a.plots.slice(0, 2).forEach((p, i) => assert.ok(Math.abs(p.done - b.plots[i].done) < 1e-3)); assert.ok(Math.abs(a.plots[1].done - (3600 + 7200 * 1.15)) < 1e-3);
});
test('ฤดูฝนไม่ต้องรดน้ำ กันภัยแล้ง พ้นฝนแล้วผักเดิมยังชุ่ม ช่วงสอนเล่นยังต้องรด', () => {
  const s = fresh(); s.at = WEEKS(2); s.day = E.dayKey(s.at); s.tut = 0; assert.equal(E.isWet(s, s.plots[0]), false);
  s.tut = 99; s.level = 20; s.seeds.melon = 2; assert.equal(E.isWet(s, s.plots[0]), true); assert.ok(E.prank(s, 'drought', 'ก').safe);
  s.at = WEEKS(3) - H; s.day = E.dayKey(s.at); E.plant(s, 0, 'melon'); s.plots[0].wet = false; E.advance(s, WEEKS(3) + H); assert.equal(s.plots[0].wet, true); assert.equal(E.isWet(s, s.plots[1]), false);
});
test('เป้าประจำฤดู: นับเฉพาะผักของฤดูในสัปดาห์นั้น รับได้ครั้งเดียว ซื้อไม่ได้', () => {
  const s = fresh(); s.at = WEEKS(0); s.day = E.dayKey(s.at); s.tut = 99; s.level = 20;
  const pick = (k) => { Object.assign(s.plots[0], { k, done: D.CROPS[k].time, x2: false }); return E.harvest(s, 0, () => 0.99).n; };
  pick('bung'); assert.equal(E.seasonOf(s).have, 0); pick('kad'); assert.equal(E.seasonOf(s).have, 1);
  assert.equal(E.seasonTake(s).why, 'quest'); assert.equal(E.buyHome(s, 'fire').why, 'none');
  for (let i = 1; i < D.SEASONS[0].goal; i++) pick('kad'); const p = E.power(s), c = s.coins;
  s.at = WEEKS(1); assert.equal(E.seasonDue(s), 'fire', 'ข้ามสัปดาห์แล้วยังรับได้'); assert.ok(E.seasonTake(s).ok); assert.equal(E.seasonTake(s).ok, false); assert.ok(E.yardOf(s).includes('fire')); assert.deepEqual(E.power(s), p); assert.equal(s.coins, c);
  s.at = WEEKS(1); assert.deepEqual([E.seasonOf(s).have, E.seasonOf(s).done], [0, false]); pick('chili'); assert.equal(E.seasonOf(s).have, 1);
});
test('ฤดูหนาวสัตว์ไม่ป่วยเอง ฤดูร้อนของขวัญส่งครบได้ 2 ชิ้น', () => {
  const ill = (w) => { let n = 0; for (let q = 1; q <= 60; q++) { const s = ranch({}, q); s.at = WEEKS(w) + H; s.day = E.dayKey(s.at); for (let i = 0; i < 3; i++) E.adopt(s, 'hen'); pellets(s); for (let d = 1; d <= 5; d++) { E.feedAll(s); const r = E.advance(s, WEEKS(w) + H + d * DAY); n += r.pen.ill.length; E.takeAll(s); } } return n; };
  assert.equal(ill(3), 0); assert.ok(ill(4) > 0);
  const s = fresh(); s.tut = 99; const sum = () => Object.values(s.items).reduce((a, b) => a + b, 0);
  for (const [w, n] of [[3, 1], [4, 2]]) { s.at = WEEKS(w); s.sent = 2; s.gift = false; s.orders[0] = { id: 900 + w, who: 'a', say: 0, need: [{ k: 'bung', n: 1 }], pay: 10, xp: 0 }; s.basket.bung = 1; const was = sum(); assert.ok(E.send(s, 900 + w).gift); assert.equal(sum() - was, n); }
});
test('กล่องยืนยันขายส่วนที่เหลือ ยอดตรงกับเงินที่ได้จริง', async () => {
  const V = await import('../dist/view.mjs'), s = fresh(); s.level = 20; s.on.neck = 5; s.own.neck5 = 2;
  D.CROP_KEYS.forEach((k, i) => { s.basket[k] = 7 + i * 3; }); for (const k of D.HERD) s.goods[k] = 2;
  const said = V.askSpare(s), r = E.sellSpare(s);
  assert.ok(said.includes(`<b>${r.got.toLocaleString('en-US')}</b>`), 'ยอดในกล่องต้องเท่ากับที่ขายได้');
});
test('โบนัสโตเร็วที่บอกคนเล่น ตรงกับความเร็วจริง', () => {
  const s = fresh(); s.at = WEEKS(0); s.tut = 99; s.own = { hat4: 0 }; s.on.hat = 5;
  for (const k of ['pumpkin', 'corn']) for (const lv of [1, 2, 4]) { const p = Object.assign(s.plots[0], { k, lv, wet: true, bug: false }), b = E.boostOf(s, p); assert.ok(Math.abs(1 + b.all / 100 - E.speedOf(s, p)) < 0.0051, `${k} ${lv}`); assert.equal(b.season, k === 'pumpkin' ? 15 : 0); }
});

// ---------- ทุ่งหญ้า 0.19 ----------
const field = (seed = 9) => pellets(never(ranch({ level: 30, coins: 1e7, basket: Object.fromEntries(D.CROP_KEYS.map((k) => [k, 9e5])) }, seed)));
test('ทุ่ง: ลูบหัวได้วันละครั้งต่อตัว ครบแต้มได้หัวใจ ป่วยแล้วแต้มลด ขายแล้วชื่อไม่เลื่อนไปติดตัวอื่น', () => {
  const s = field(); for (let i = 0; i < 3; i++) E.adopt(s, 'cow');
  assert.ok(E.petIt(s, 'cow', 1).ok); assert.equal(E.petIt(s, 'cow', 1).why, 'petted'); assert.ok(E.petIt(s, 'cow', 0).ok); assert.equal(E.petIt(s, 'cow', 9).why, 'none');
  E.nameIt(s, 'cow', 1, ' <i>ดำ"ขลับ  มาก '); assert.equal(E.callOf(s, 'cow', 1), 'iดำขลับ มาก'); assert.equal(E.nameIt(s, 'cow', 1, '🐔🐔').why, 'name'); assert.equal(E.nameIt(s, 'cow', 1, '่้').why, 'name'); assert.equal(E.callOf(s, 'cow', 1), 'iดำขลับ มาก'); const w = structuredClone(s); assert.equal(E.nameIt(w, 'cow', 1, ' ').n, ''); assert.equal(E.callOf(w, 'cow', 1), 'วัว');
  E.feedAll(s); for (let d = 1; d <= 60; d++) { E.advance(s, T0 + d * DAY); E.takeAll(s); E.feedAll(s); E.petIt(s, 'cow', 1); }
  assert.equal(E.loveOf(E.palOf(s, 'cow', 1)), 5); const name = E.callOf(s, 'cow', 1);
  E.advance(s, s.at + 9 * H); E.takeAll(s); assert.deepEqual(E.sellAnimal(s, 'cow', 0), { ok: true, got: 9000 }); assert.equal(E.callOf(s, 'cow', 0), name); assert.equal(s.meadow.pals.cow.length, s.barn.cow.length);
  const l = E.palOf(s, 'cow', 0).l; s.ranch.calm = 0; E.advance(s, s.at + 26 * H); assert.equal(E.mood(s, 'cow', 0), 'sick'); assert.equal(E.palOf(s, 'cow', 0).l, l - D.LOVE.ill);
});
test('ทุ่ง: ของทองออกตามหัวใจ ขายได้ 2 เท่า ย้อนเซฟได้ผลเดิม และตัวตรวจบัญชีไม่ดึงกลับ', async () => {
  const { audit } = await import('../dist/ledger.mjs');
  let gold = 0, all = 0, none = 0;
  for (let q = 1; q <= 30; q++) {
    const s = field(q); E.adopt(s, 'hen'); E.adopt(s, 'hen'); s.meadow.pals.hen[0].l = 90;
    for (let i = 1; i <= 40; i++) { E.feedAll(s); E.advance(s, s.at + 4 * H); const twin = structuredClone(s), a = E.take(s, 'hen', 0), b = E.take(twin, 'hen', 0); assert.equal(a.gold, b.gold); all++; if (a.gold) gold++; const o = s.meadow.pals.hen[1]; o.l = 0; if (E.take(s, 'hen', 1).gold) none++; }
  }
  assert.ok(gold / all > 0.11 && gold / all < 0.19, String(gold / all)); assert.equal(none, 0);
  const s = field(); s.meadow.gold.cow = s.meadow.shine.cow = s.made.cow = 2; const c = s.coins; assert.equal(E.sellGold(s, 'cow', 3).why, 'none'); assert.equal(E.sellGold(s, 'cow', 2).got, 2800); assert.equal(s.coins, c + 2800);
  const t = E.newState(T0, rng(3)); t.level = 1; t.made = { hen: 20 }; t.meadow.shine = { hen: 400 }; t.meadow.gold = { hen: 300 }; audit(t, T0 + 30 * DAY, true); assert.deepEqual([t.meadow.shine.hen, t.meadow.gold.hen], [13, 13]);
});
test('ทุ่ง: ลูกมีโอกาสเป็นสีหายาก พ่อแม่มีสีโอกาสเพิ่ม และจดลงสมุดสี', () => {
  const run = (c) => { let born = 0, tint = 0; for (let q = 1; q <= 500; q++) { const s = field(q); s.ranch.size.hen = 3; for (let i = 0; i < 2; i++) E.adopt(s, 'hen'); E.feedAll(s); s.meadow.pals.hen[0].c = c; const r = E.advance(s, T0 + DAY); born += r.pen.born.length; tint += r.pen.coats.length; for (const k of r.pen.coats) assert.ok(s.meadow.seen[k]); } return tint / born; };
  const a = run(0), b = run(1); assert.ok(a > 0.08 && a < 0.23, String(a)); assert.ok(b > 0.2 && b < 0.42, String(b));
});
test('ทุ่ง: ลูกค้าสั่งของจากคอกเฉพาะที่เลี้ยงอยู่ ทีละใบ มีผักนำหน้าเสมอ ส่งแล้วตัดจากของในคอก', () => {
  const none = field(); for (let i = 0; i < 200; i++) assert.ok(E.makeOrder(none, rng(i)).need.every((q) => D.CROPS[q.k]));
  const s = field(); E.adopt(s, 'cow'); E.adopt(s, 'cow'); let seen = 0;
  for (let i = 0; i < 300; i++) { const o = E.makeOrder(s, rng(i)), g = o.need.filter((q) => !D.CROPS[q.k]); assert.ok(D.CROPS[o.need[0].k]); if (g.length) { seen++; assert.deepEqual([g.length, g[0].k], [1, 'cow']); assert.ok(g[0].n <= 2); } }
  assert.ok(seen > 30 && seen < 95, String(seen));
  s.orders = [{ id: 5, who: 'a', say: 0, need: [{ k: 'bung', n: 1 }, { k: 'cow', n: 2 }], pay: 2000, xp: 40 }]; assert.equal(E.send(s, 5).why, 'short'); s.goods.cow = 3; assert.equal(E.spare(s, 'cow'), 1); assert.equal(E.sellSpare(structuredClone(s)).ok, true); assert.ok(E.send(s, 5, rng(1)).ok); assert.equal(s.goods.cow, 1);
  for (let i = 0; i < 100; i++) { s.orders = [{ id: 1, who: 'a', say: 0, need: [{ k: 'bung', n: 1 }, { k: 'cow', n: 1 }], pay: 1, xp: 1 }]; assert.ok(E.makeOrder(s, rng(i)).need.every((q) => D.CROPS[q.k])); }
});
test('ทุ่ง: ขายตัวสุดท้ายหรือตายหมด ใบที่รอของชนิดนั้นถูกเปลี่ยน แต่ใบที่ของครบแล้วยังอยู่', () => {
  const need = [{ k: 'bung', n: 1 }, { k: 'cow', n: 2 }], mk = () => { const s = field(); E.adopt(s, 'cow'); s.orders = [1, 2, 3].map((id) => ({ id, who: 'abc'[id - 1], say: 0, need: id === 2 ? need.map((q) => ({ ...q })) : [{ k: 'bung', n: 1 }], pay: 9, xp: 1 })); s.orderId = 3; return s; };
  const a = mk(); E.sellAnimal(a, 'cow', 0); assert.equal(a.orders.length, 3); assert.ok(a.orders.every((o) => o.need.every((q) => D.CROPS[q.k])));
  const b = mk(); b.goods.cow = 2; E.sellAnimal(b, 'cow', 0); assert.equal(b.orders[1].id, 2);
});
test('เวลานับถอยหลังตรงกับตอนเก็บได้จริง แม้โตข้ามวันเปลี่ยนฤดู', () => {
  for (let w = 0; w < 4; w++) for (const k of D.CROP_KEYS) for (const before of [60, 7200, 20000]) for (const wet of [true, false]) {
    const at = D.SEASON.from + w * 7 * 864e5 - before * 1000, s = E.newState(at, () => 0.5);
    s.tut = 99; Object.assign(s.plots[0], { k, wet });
    const left = E.leftOf(s, s.plots[0]);
    E.advance(s, at + (left - 0.5) * 1000, () => 0.5); assert.equal(E.isRipe(s.plots[0]), false, k + w);
    E.advance(s, at + (left + 0.5) * 1000, () => 0.5); assert.equal(E.isRipe(s.plots[0]), true, k + w);
  }
});

// ---------- ครัวอาหารสัตว์ 0.20 ----------
test('ครัว: ทำอาหารจากผักที่ลูกค้าไม่ได้สั่ง รางไม่ล้น ทำไม่ได้ผักไม่หาย', () => {
  const s = never(ranch({ basket: { corn: 30, pumpkin: 4 } })); s.orders = [{ id: 1, who: 'a', say: 0, need: [{ k: 'corn', n: 5 }], pay: 1, xp: 1 }];
  assert.equal(E.canCook(s, 'mash'), 25, 'รางเต็มที่ 300'); assert.equal(E.canCook(s, 'hay'), 4);
  assert.deepEqual(E.cook(s, 'hay', 4), { ok: true, f: 'hay', n: 24 }); assert.deepEqual([s.basket.corn, s.basket.pumpkin, s.feed.hay], [26, 0, 24]);
  const was = structuredClone(s); for (const bad of [['hay', 1], ['mash', 26], ['mash', 0], ['mash', -1], ['mash', 1.5], ['mash', NaN], ['constructor', 1], ['x', 1]]) assert.equal(E.cook(s, ...bad).ok, false, bad.join()); assert.deepEqual(s, was);
  s.feed = { gift: true }; s.basket.corn = 5; const r = E.cook(s, 'mash', 1); assert.deepEqual([r.why, r.held], ['greens', true]); assert.ok(E.cook(s, 'mash', 1, true).ok, 'เลือกใช้ผักที่ลูกค้าสั่งเองได้'); assert.equal(s.basket.corn, 4);
});
test('ราง: เก็บของแล้วกินต่อเอง ทำแล้วให้กินเลยใช้ผักเท่าที่ขาด', () => {
  const s = never(ranch({ level: 30, basket: { corn: 9, pumpkin: 9 }, feed: { mash: 1, gift: true } })); E.adopt(s, 'hen'); E.adopt(s, 'duck');
  assert.equal(E.feed(s, 'hen', 0).ok, true); assert.equal(E.feed(s, 'duck', 0).why, 'food'); assert.ok(E.cookFeed(s, 'duck', 0).ok); assert.deepEqual([s.basket.corn, s.feed.mash], [8, 0]);
  s.feed.mash = 5; E.advance(s, T0 + 7 * H); const a = E.takeAll(s); assert.deepEqual([a.got, a.ate], [{ hen: 1, duck: 1 }, 1]); assert.equal(E.mood(s, 'hen', 0), 'grow'); assert.equal(E.mood(s, 'duck', 0), 'hungry'); assert.equal(s.feed.mash, 4);
});
test('แจกอาหาร 3 มื้อครั้งเดียว ทั้งคอกเดิมและคนซื้อตัวแรก', () => {
  const s = never(ranch({ level: 30, feed: { gift: false } })); assert.equal(E.giveFeed(s), false); assert.equal(E.adopt(s, 'hen').gift, true); assert.equal(s.feed.mash, 3); assert.equal(E.adopt(s, 'cow').gift, false); assert.equal(s.feed.hay || 0, 0);
});
test('อาหารเม็ดต้องไม่ถูกกว่าทำเอง และทุกตัวทำอาหารได้ตั้งแต่ปลดล็อก', () => {
  for (const k of D.HERD) { const q = D.ANIMALS[k], f = D.FEEDS[q.food], each = Object.entries(f.need).reduce((a, [c, n]) => a + D.CROPS[c].sell * n, 0) / f.out; assert.ok(q.pellet * D.CARE.pellet.cost >= q.bags * each, k); assert.ok(q.bags * each < q.sell, k); for (const c in f.need) assert.ok(D.CROPS[c].lv <= q.lv, k); }
});

test('ให้อาหารทั้งหมดทำอาหารจากผักที่เหลือก่อนใช้อาหารเม็ด และไม่แตะผักที่ลูกค้าสั่ง', () => {
  const set = (order) => { const s = E.newState(T0); s.level = 10; s.feed = { mash: 0, hay: 0, gift: true }; s.barn.hen = [{ fed: false, done: 0 }, { fed: false, done: 0 }]; E.herdOf(s).forEach(([k, i]) => E.extra(s, k, i)); E.fitPals(s); s.basket.corn = 1; s.ranch.bag.pellet = 5; s.orders = order ? [{ ...E.makeOrder(s), need: [{ k: 'corn', n: 1 }] }] : []; return s; };
  const a = set(false); assert.ok(E.feedAll(a).ok); assert.deepEqual([a.ranch.bag.pellet, a.basket.corn, a.feed.mash], [5, 0, D.FEEDS.mash.out - 2]);
  const b = set(true); assert.ok(E.feedAll(b).ok); assert.deepEqual([b.ranch.bag.pellet, b.basket.corn, b.feed.mash], [3, 1, 0]);
});
