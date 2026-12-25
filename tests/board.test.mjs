// ค่าที่ตัวตรวจในฐานข้อมูลใช้ต้องตรงกับเกม ไม่งั้นคนเล่นปกติอาจถูกตัดออกจากอันดับ
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as D from '../dist/data.mjs';
import { nameOf, visit } from '../dist/view.mjs';
import { guest } from '../dist/save.mjs';
const dir = new URL('../supabase/migrations/', import.meta.url);
const sql = readdirSync(dir).sort().map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n');

test('เวลา ราคา และ XP ของผักในฐานข้อมูลตรงกับในเกม', () => {
  const last = sql.slice(sql.lastIndexOf('function farm.crops()')), rows = [...last.matchAll(/\('(\w+)', (\d+), (\d+), (\d+)\)/g)].map((m) => [m[1], +m[2], +m[3], +m[4]]);
  assert.deepEqual(rows, D.CROP_KEYS.map((k) => [k, D.CROPS[k].time, D.CROPS[k].sell, D.CROPS[k].xp]));
});
test('ชื่อบนอันดับมี 20 x 20 คำ ไม่ซ้ำ และชื่อแปลก ๆ จากเซิร์ฟเวอร์ไม่ทำให้หน้าพัง', () => {
  for (const list of [D.NAME_A, D.NAME_B]) assert.equal(new Set(list).size, 20);
  assert.equal(nameOf({ name: [0, 1, 22] }), 'ผักบุ้งใจดี 22');
  for (const q of [null, [], [99, 0, 10], ['<b>', 1, 2]]) assert.equal(nameOf({ name: q, title: 5 }), 'ฟาร์มนิรนาม');
});
test('ฟาร์มที่เข้าชม: ผักโตต่อตามเวลา ชุดตรงกับเจ้าของ และข้อมูลเพี้ยนไม่ทำให้พังหรือฝังโค้ดได้', () => {
  const now = Date.UTC(2026, 11, 25), s = guest({ age: 60, level: 9, house: 2, harvest: 5, orders: 2, on: { hat: 3, shirt: 1, shoes: 0, pet: 2, neck: 0 }, plots: [{ lv: 2, k: 'kad', done: 10, wet: true }] }, now);
  assert.equal(s.on.hat, 3); assert.equal(s.on.pet, 2); assert.equal(s.plots[0].k, 'kad'); assert.equal(s.at, now - 60000);
  const X = '<img src=x>';
  for (const q of [null, {}, { on: X, plots: X, level: X }, { title: X, house: 99, level: 1e99, age: -5, plots: [null, { lv: X, k: X, done: X }, { k: 'constructor' }], on: { hat: X, pet: 99 } }]) { const g = guest(q, now); if (g) assert.ok(!visit({ title: X, s: g }).includes('<img src=x>')); }
});
