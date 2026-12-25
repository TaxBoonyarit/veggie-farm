import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import * as D from '../dist/data.mjs';
import * as E from '../dist/engine.mjs';
import * as V from '../dist/view.mjs';

const T0 = Date.UTC(2026, 11, 24, 5, 0, 0);
const rng = (seed = 1) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const ui = (more) => ({ seed: 'bung', page: 0, msg: 'ทดสอบ', screen: '', tab: '', qty: 1, machine: 'egg', phase: 'idle', got: [], aim: '', swap: false, tip: '', note: '', sure: false, plot: 0, news: new Set(['hat1']), canBuzz: true, ...more });
const dist = new URL('../dist/', import.meta.url);

function states() {
  const list = [E.newState(T0, rng(3))];
  for (const [lv, house, plots] of [[2, 1, 7], [7, 2, 13], [40, 4, 24]]) {
    const s = E.newState(T0, rng(lv)), r = rng(lv + 1);
    Object.assign(s, { tut: 99, level: lv, house, coins: 123456, rainUntil: T0 + 1e6 });
    s.plots = Array.from({ length: plots }, (_, i) => { const k = E.unlocked(s)[i % E.unlocked(s).length]; return { lv: 1 + (i % 4), k: i % 5 === 4 ? null : k, done: i % 5 === 4 ? 0 : D.CROPS[k].time * [0, 0.5, 1][i % 3], wet: i % 2 === 0 || i % 4 === 3, fed: i % 3 === 0, x2: i % 4 === 0 }; });
    for (const k of D.CROP_KEYS) { s.seeds[k] = lv; s.basket[k] = lv; s.grown[k] = lv * 40; }
    for (const k of D.ITEM_KEYS) s.items[k] = lv % 3;
    s.orders = [1, 2, 3].map((id) => ({ ...E.makeOrder(s, r), id }));
    for (const slot of D.SLOT_KEYS) for (let q = 0; q < 5; q++) if (lv === 40 || r() < 0.5) s.own[slot + q] = Math.floor(r() * 4);
    list.push(s);
  }
  return list;
}
function pages(s) {
  const got = D.SLOT_KEYS.flatMap((slot) => [0, 1, 2, 3, 4].map((r) => ({ slot, r, fresh: r % 2 === 0, paid: r === 1 ? 50 : 0, star: r })));
  const out = [V.strip(s), V.tickets(s), V.field(s, 0, ui()), V.field(s, 1, ui()), V.dock(s, ui()), V.dock(s, ui({ aim: 'fert' })), V.shop(s, ui()), V.shop(s, ui({ tab: 'sell' })), V.shop(s, ui({ tab: 'item' })), V.orders(s, ui()), V.orders(s, ui({ swap: true })), V.bag(s), V.upgrade(s), V.dress(s, ui()), V.settings(s, ui()), V.settings(s, ui({ cloud: { code: 'FARM-AAAAA-BBBBB-CCCCC-DDDDD-EEEEE' }, cloudState: 'off' })), V.versus(s, s, T0), V.rank(s, ui()), V.rank(s, ui({ board: 'off' })), V.rank(s, ui({ cloud: {}, board: { count: 1, top: [{ name: [0, 1, 22], score: 900, lv: 5, me: true }], me: { name: [0, 1, 22], score: 900, rank: 1, flag: false } } })), V.rank(s, ui({ cloud: {}, board: { count: 0, top: [], me: { name: [19, 19, 99], score: 0, rank: 1, flag: true } } })), V.rank(s, ui({ naming: '"x', cloud: {}, board: { count: 1, top: [{ title: 'สวนป้า', name: [0, 1, 22], pub: '00000000-0000-4000-8000-000000000000', score: 9, lv: 5 }], me: { name: [1, 1, 11], title: 'บ้านฉัน', score: 0, rank: 1 } } })), V.visit(null), V.visit('off'), V.visit({ title: 'สวนป้า', s }), V.fixed({ ...s, coins: 2e5, level: 99 }, s), V.welcome({ ripe: 3 }), V.askPlot(s), V.book(s), V.helper(s), V.helper({ ...s, helper: null }), V.helper({ ...s, helper: { until: s.at + 9e6, left: 5, cap: 21, got: { bung: 9, kad: 7 } } }), V.strip({ ...s, helper: { until: s.at + 9e6, left: 5, cap: 21, got: {} } }), V.helped(s, { bung: 3 })];
  for (const m of Object.keys(D.MACHINES)) out.push(V.gacha(s, ui({ machine: m })), V.gacha(s, ui({ machine: m, phase: 'shake', got })), V.gacha(s, ui({ machine: m, phase: 'show', got: got.slice(0, 10) })), V.gacha(s, ui({ machine: m, phase: 'show', got: got.slice(10, 20) })), ...got.map((g) => V.gacha(s, ui({ machine: m, phase: 'show', got: [g] }))));
  for (const slot of ['hat', 'shirt', 'shoes', 'pet', 'neck']) for (let r = 0; r <= 5; r++) { const on = { hat: 0, shirt: 0, shoes: 0, pet: 1, neck: 0, [slot]: r }; out.push(V.farmer(on), V.pet(on.pet, on.neck), V.strip({ ...s, on })); }
  s.plots.forEach((_, i) => out.push(V.plotSheet(s, i)));
  for (const k of D.CROP_KEYS) out.push(V.levelUp({ level: 3, coins: 50, item: 'can', crop: k }), V.mastered(k, 2));
  for (const k of D.ITEM_KEYS) out.push(V.giftBox(k));
  out.push(V.levelUp({ level: 30, coins: 50, item: 'fert', crop: null }));
  return out;
}

test('ทุกหน้าวาดได้ทุกช่วงเกม ไม่มีค่าว่างหลุดออกมา และภาพที่เรียกใช้มีไฟล์จริง', () => {
  const used = new Set();
  for (const s of states()) for (const html of pages(s)) {
    assert.doesNotMatch(html, /undefined|NaN|\[object|null/);
    for (const m of html.matchAll(/src="(art\/[^"]+)"/g)) used.add(m[1]);
  }
  for (const k of D.CROP_KEYS) used.add(`art/veg-${k}-2.svg`).add(`art/veg-${k}-3.svg`);
  for (let i = 1; i <= 4; i++) { used.add(`art/house-${i}.svg`).add(`art/plot-${i}-wet.svg`); if (i < 4) used.add(`art/plot-${i}-dry.svg`); }
  for (const f of used) assert.ok(existsSync(new URL(f, dist)), 'ไม่มีไฟล์ ' + f);
  const spare = readdirSync(new URL('art/', dist)).filter((f) => !used.has('art/' + f));
  const known = ['scene-field.svg', 'ui-star.svg', 'item-twater.svg', 'item-lock.svg'];
  assert.deepEqual(spare.filter((f) => !known.includes(f)), [], 'ภาพที่ไม่มีหน้าไหนใช้');
});

test('หน้าแรกไม่วาดซ้ำเมื่อ state เท่าเดิม และไม่แก้ state', () => {
  for (const s of states()) { const was = JSON.stringify(s); const a = pages(s).join(''); assert.equal(pages(s).join(''), a); assert.equal(JSON.stringify(s), was); }
});

test('ไฟล์สำหรับเล่นออฟไลน์ครบ และทุกไฟล์ในรายการมีจริง', () => {
  const list = JSON.parse(readFileSync(new URL('files.json', dist), 'utf8'));
  for (const f of ['index.html', 'style.css', 'game.mjs', 'engine.mjs', 'view.mjs', 'data.mjs', 'save.mjs', 'cloud.mjs', 'audio.mjs', 'manifest.webmanifest', 'icon/icon-192.png']) assert.ok(list.includes(f), f);
  for (const f of list) assert.ok(existsSync(new URL(f, dist)), f);
  const m = JSON.parse(readFileSync(new URL('manifest.webmanifest', dist), 'utf8'));
  for (const i of m.icons) assert.ok(list.includes(i.src), i.src);
});

test('ไม่เรียกไฟล์จากเว็บอื่น', () => {
  for (const f of ['index.html', 'style.css', 'game.mjs', 'view.mjs', 'audio.mjs', 'sw.js']) {
    const text = readFileSync(new URL(f, dist), 'utf8').replaceAll('https://taxboonyarit.github.io/veggie-farm/', '');
    assert.doesNotMatch(text, /(?:src|href|fetch|import|url)\s*[=(]\s*["']?https?:/);
  }
});

test('หน้าเว็บจำกัดปลายทาง และไม่มีคีย์ลับหลุดในไฟล์ที่ขึ้นเว็บ', () => {
  const html = readFileSync(new URL('index.html', dist), 'utf8'), csp = /Content-Security-Policy" content="([^"]+)"/.exec(html)[1];
  assert.match(csp, /default-src 'none'; script-src 'self';/);
  const api = /https:\/\/\w+\.supabase\.co/.exec(readFileSync(new URL('cloud.mjs', dist), 'utf8'))[0];
  assert.ok(csp.includes(api), 'connect-src ต้องตรงกับที่อยู่ใน cloud.mjs');
  for (const f of readdirSync(dist).filter((x) => /\.(mjs|js|html|json)$/.test(x))) assert.doesNotMatch(readFileSync(new URL(f, dist), 'utf8'), /sb_secret_|service_role|eyJhbGci/, f);
});
