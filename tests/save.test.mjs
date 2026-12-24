import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../dist/data.mjs';
import * as E from '../dist/engine.mjs';
import { revive, toCode, fromCode, KEY } from '../dist/save.mjs';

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
