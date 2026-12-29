// ค่าที่ตัวตรวจในฐานข้อมูลใช้ต้องตรงกับเกม ไม่งั้นคนเล่นปกติอาจถูกตัดออกจากอันดับ
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as D from '../dist/data.mjs';
import { nameOf, rival, timeLeft, visit, rank, leagueNow } from '../dist/view.mjs';
import { guest } from '../dist/save.mjs';
const dir = new URL('../supabase/migrations/', import.meta.url);
const sql = readdirSync(dir).sort().map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n');

test('เวลา ราคา และ XP ของผักในฐานข้อมูลตรงกับในเกม', () => {
  const last = sql.slice(sql.lastIndexOf('function farm.crops()')), rows = [...last.slice(0, last.indexOf('$$;')).matchAll(/\('(\w+)', (\d+), (\d+), (\d+)\)/g)].map((m) => [m[1], +m[2], +m[3], +m[4]]);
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
test('เป้าถัดไปบอกถูกทุกตำแหน่ง ระดับไล่ตามเงินที่หาได้', () => {
  const r = (title, score, me) => ({ title, score, me }), q = (top, score) => ({ top, me: { score } });
  assert.equal(rival(q([r('ก', 900, true), r('ข', 400)], 900)), 'นำ ข อยู่ 500 เหรียญ');
  assert.equal(rival(q([r('ก', 900), r('ข', 400, true)], 400)), 'อีก 501 แซง ก');
  assert.equal(rival(q([r('ก', 900)], 0)), 'อีก 901 แซง ก');
  assert.match(rival(q([], 0)), /ที่ 1/); assert.match(rival(q([r('ก', 9, true)], 9)), /ชวนเพื่อน/);
  assert.deepEqual([0, 2999, 3000, 20000, 899999, 9e9].map(D.tierOf), [0, 0, 1, 2, 4, 5]);
  assert.equal(timeLeft(226800), 'เหลือ 2 วัน 15 ชม.'); assert.equal(timeLeft(3600), 'เหลือ 1 ชั่วโมง'.replace('ชั่วโมง', 'ชม.'));
});

test('กติกาของแกล้งในฐานข้อมูลตรงกับเกม', () => {
  const [, ...got] = [...sql.matchAll(/function farm\.prank_rule\(\)[^$]*\$\$ select (\d+), (\d+), (\d+), (\d+) \$\$/g)].at(-1);
  assert.deepEqual(got.map(Number), [D.PRANK.lv, D.PRANK.out, D.PRANK.in, D.PRANK.storms]);
  for (const k of Object.keys(D.PRANKS)) assert.ok(sql.includes(`'${k}'`), k);
});

test('ยาม ตำรวจ ขโมย และค่าปรับในฐานข้อมูลตรงกับเกม', () => {
  const [, g, police, pets, most, take] = [...sql.matchAll(/function farm\.duty\(\)[^$]*\$\$ select array\[([\d, ]+)\], (\d+), array\[([\d, ]+)\], (\d+), (\d+) \$\$/g)].at(-1), list = (t) => t.split(',').map(Number);
  assert.deepEqual([list(g), +police, list(pets), +most, +take], [D.GUARDS.map((q) => q.block), D.POLICE.catch, D.STEAL.pct, D.STEAL.most, D.STEAL.take]);
  const tr = [...sql.matchAll(/function farm\.tricks\(\)[^$]*\$\$ select array\[([\d, ]+)\], array\[([\d, ]+)\], array\[([\d, ]+)\], (\d+) \$\$/g)].at(-1);
  assert.deepEqual([list(tr[1]), list(tr[2]), list(tr[3]), +tr[4]], [D.STEAL.extra, D.STEAL.slip, D.STEAL.dodge, D.STEAL.suit]);
  for (const k of ['pct', 'extra', 'slip', 'dodge']) assert.equal(D.STEAL[k].length, D.countOf('pet'));
  const fines = Object.fromEntries([...sql.slice(sql.lastIndexOf('function farm.fines()')).split('$$')[1].matchAll(/\('(\w+)', (\d+)\)/g)].map((m) => [m[1], +m[2]]));
  assert.deepEqual(fines, { ...Object.fromEntries(Object.entries(D.PRANKS).map(([k, q]) => [k, q.cost * D.POLICE.fine])), steal: D.STEAL.fine });
  assert.ok(D.LOOT_DAY >= D.PRANK.out * (D.STEAL.take + Math.max(...D.STEAL.extra)) * Math.max(...Object.values(D.CROPS).map((c) => c.sell)) + D.PRANK.in * Math.max(...Object.values(fines)));
});

test('สัตว์ในฐานข้อมูลตรงกับในเกม', () => {
  const dir = new URL('../supabase/migrations/', import.meta.url), sql = readdirSync(dir).sort().map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n');
  const last = sql.slice(sql.lastIndexOf('function farm.herd()')), rows = [...last.slice(0, last.indexOf('$$;')).matchAll(/\('(\w+)', (\d+), (\d+), (\d+), (\d+)\)/g)].map((m) => [m[1], +m[2], +m[3], +m[4], +m[5]]);
  assert.deepEqual(rows, D.ANIMAL_KEYS.map((k) => [k, D.ANIMALS[k].time, D.ANIMALS[k].sell, D.ANIMALS[k].xp, D.ANIMALS[k].cost]));
  const rooms = [...sql.slice(sql.lastIndexOf('function farm.rooms()')).split('$$;')[0].matchAll(/\('(\w+)', array\[(\d+), (\d+), (\d+)\]\)/g)].map((m) => [m[1], [+m[2], +m[3], +m[4]]]);
  assert.deepEqual(rooms, D.ANIMAL_KEYS.map((k) => [k, D.ANIMALS[k].room]));
  const homes = [...sql.slice(sql.lastIndexOf('function farm.homes()')).split('$$;')[0].matchAll(/\('(\w+)', (\d+)\)/g)].map((m) => [m[1], +m[2]]);
  assert.deepEqual(homes, D.HOME_KEYS.map((k) => [k, D.HOME[k].cost]));
  const up = sql.slice(sql.lastIndexOf('function farm.home_cost')).match(/array\[0, (\d+), (\d+)\]/); assert.deepEqual([+up[1], +up[2]], [D.HOUSES[4].cost, D.HOUSES[4].cost + D.HOUSES[5].cost]);
  const lg = sql.slice(sql.lastIndexOf('function farm.league')).split('$$;')[0].match(/<= (\d+)/g).map((t) => +t.slice(3)); assert.deepEqual(lg, D.LEAGUES.slice(0, 2).map((q) => q.to));
  assert.ok(sql.includes(`d * ${D.HERD.reduce((a, k) => a + D.ANIMALS[k].cost * D.RANCH.saleBorn, 0)}`), 'เพดานเงินจากขายลูกสัตว์');
});

test('ลีก: เปิดลีกตัวเองเมื่อมีคู่แข่งพอ ฐานข้อมูลรุ่นเก่าที่ไม่มีลีกยังดูได้', () => {
  const r = (t, score, more) => ({ name: [0, 1, 22], title: t, pub: '', score, lv: 5, medals: [0, 0, 0], ...more });
  const top = [r('ก', 900), r('ข', 500, { me: true }), r('ค', 300), r('ง', 200)], me = { name: [0, 1, 22], title: 'ข', score: 500, rank: 2, medals: [0, 0, 0], lg: 0 };
  const q = { top, count: 4, me, lgs: [{ count: 3, rank: 1, top: top.slice(1) }, { count: 0, rank: 1, top: [] }, { count: 1, rank: 1, top: [top[0]] }] }, s = { level: 1 };
  assert.equal(leagueNow(q), 0); assert.equal(leagueNow(q, -1), -1); assert.equal(leagueNow({ top, me }), -1); assert.equal(leagueNow({ ...q, me: null }), -1);
  const own = rank(s, { board: q, naming: null }); assert.match(own, /อันดับ 1 จาก 3/);
  for (const lg of [-1, 0, 1, 2]) { const h = rank(s, { board: q, naming: null, lg }); assert.doesNotMatch(h, /undefined|NaN|null/); if (lg) assert.match(h, /อันดับ 2 จาก 4/); }
  assert.doesNotMatch(rank(s, { board: { top, count: 4, me }, naming: null }), /เลือกลีก/);
});
