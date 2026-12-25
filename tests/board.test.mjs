// ค่าที่ตัวตรวจในฐานข้อมูลใช้ต้องตรงกับเกม ไม่งั้นคนเล่นปกติอาจถูกตัดออกจากอันดับ
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as D from '../dist/data.mjs';
import { nameOf } from '../dist/view.mjs';
const dir = new URL('../supabase/migrations/', import.meta.url);
const sql = readdirSync(dir).sort().map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n');

test('เวลา ราคา และ XP ของผักในฐานข้อมูลตรงกับในเกม', () => {
  const last = sql.slice(sql.lastIndexOf('function farm.crops()')), rows = [...last.matchAll(/\('(\w+)', (\d+), (\d+), (\d+)\)/g)].map((m) => [m[1], +m[2], +m[3], +m[4]]);
  assert.deepEqual(rows, D.CROP_KEYS.map((k) => [k, D.CROPS[k].time, D.CROPS[k].sell, D.CROPS[k].xp]));
});
test('ชื่อบนอันดับมี 20 x 20 คำ ไม่ซ้ำ และชื่อแปลก ๆ จากเซิร์ฟเวอร์ไม่ทำให้หน้าพัง', () => {
  for (const list of [D.NAME_A, D.NAME_B]) assert.equal(new Set(list).size, 20);
  assert.equal(nameOf([0, 1, 22]), 'ผักบุ้งใจดี 22');
  for (const q of [null, [], [99, 0, 10], ['<b>', 1, 2]]) assert.equal(nameOf(q), 'ฟาร์มนิรนาม');
});
