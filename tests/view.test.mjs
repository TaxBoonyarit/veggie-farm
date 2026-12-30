import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import * as D from '../dist/data.mjs';
import * as E from '../dist/engine.mjs';
import * as V from '../dist/view.mjs';
import { SKIES, showPlots } from '../dist/card.mjs';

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
    for (const slot of D.SLOT_KEYS) for (let q = 0; q < D.countOf(slot); q++) if (lv === 40 || r() < 0.5) s.own[slot + q] = Math.floor(r() * 4);
    if (lv > 7) Object.assign(s, { barn: { hen: [{ fed: true, done: 14400 }, { fed: true, done: 60 }, { fed: false, done: 0 }], sheep: [{ fed: true, done: 28800 }, { fed: false, done: 0 }] }, goods: { hen: 3, sheep: 1 }, meadow: { pals: { hen: [{ n: 'ทอง', l: 30, d: 0, c: 1 }], sheep: [{ n: '', l: 99, d: 0, c: 2 }] }, gold: { hen: 2 }, shine: { hen: 2 }, seen: { hen1: 1 }, buf: null }, made: { hen: 9, sheep: 2 }, ranch: { ...s.ranch, size: { hen: 2 }, bag: { pellet: 2 }, vet: T0 + 5e6, keep: { until: T0 + 4e6, got: { hen: 2 }, paid: 3, owe: 1 }, hen: [{}, {}, {}, { sick: true, left: 900 }, { baby: 9000, born: true }].map(E.freshExtra), sheep: [{}, {}, { sick: true }].map(E.freshExtra) } }), s.barn.hen.push({ fed: false, done: 0 }, { fed: false, done: 0 }), s.barn.sheep.push({ fed: true, done: 100 });
    list.push(s);
  }
  return list;
}
function pages(s) {
  const got = D.SLOT_KEYS.flatMap((slot) => D.SLOTS[slot].names.map((_, r) => ({ slot, r, fresh: r % 2 === 0, paid: r === 1 ? 50 : 0, star: r % 4 })));
  const out = [V.strip(s), V.tickets(s), V.field(s, 0, ui()), V.field(s, 1, ui()), V.dock(s, ui()), V.dock(s, ui({ aim: 'fert' })), V.shop(s, ui()), V.shop(s, ui({ tab: 'sell' })), V.shop(s, ui({ tab: 'item' })), V.orders(s, ui()), V.people(s), V.barn(s), V.barn(s, 'night', 1e9), V.market(s), V.coats(s), V.cares(s), V.askAnimal(s, 'hen'), V.patch(), V.enlisted(), V.newYear(s), V.sets(s), V.ranchIntro(), V.questBar(s), V.season(s), V.season({ ...s, season: { w: E.seasonWeek(s.at), n: 999, got: {}, due: { fire: 1 } } }), V.seasonLater('frog'), ...['fire', 'kite', 'frog'].map((k) => V.seasonWon(s, k)), ...['morn', 'day', 'dusk', 'night'].map((t) => V.strip(s, t)), ...[0, 1, 2].map((w) => { const at = D.SEASON.from + w * 7 * 864e5; return V.strip({ ...s, at }) + V.questBar({ ...s, at, quest: { n: 9, on: false, from: 0, took: '' } }) + V.season({ ...s, at }) + V.dock({ ...s, at }, ui()); }), V.questBar({ ...s, quest: { n: 1, on: true, from: 0, took: '' }, total: { ...s.total, orders: 9 } }), V.quests(s), V.questWon(s, { day: 7, item: 'rain', q: 2, crop: 'bung', seeds: 3 }), V.questWon(s, { day: 1, crop: 'bung', seeds: 3 }), ...D.SLOT_KEYS.flatMap((k) => D.SLOTS[k].names.map((_, r) => V.askPiece(s, k, r))), V.dock(s, ui({ fresh: true })), V.welcome({ ripe: 2, eggs: 1 }), V.welcome({ ripe: 0, eggs: 3 }), V.me(s), V.pal({ who: 'a', n: 2, item: 'rain' }), V.orders(s, ui({ swap: true })), V.bag(s), V.upgrade(s), V.dress(s, ui()), V.settings(s, ui()), V.settings(s, ui({ cloud: { code: 'FARM-AAAAA-BBBBB-CCCCC-DDDDD-EEEEE' }, cloudState: 'off' })), V.versus(s, s, T0), V.rank(s, ui()), V.rank(s, ui({ board: 'off' })), V.rank(s, ui({ cloud: {}, board: { count: 1, top: [{ name: [0, 1, 22], score: 900, lv: 5, me: true }], me: { name: [0, 1, 22], score: 900, rank: 1, flag: false } } })), V.rank(s, ui({ cloud: {}, board: { count: 0, top: [], me: { name: [19, 19, 99], score: 0, rank: 1, flag: true } } })), V.rank(s, ui({ naming: '"x', cloud: {}, board: { count: 1, top: [{ title: 'สวนป้า', name: [0, 1, 22], pub: '00000000-0000-4000-8000-000000000000', score: 9, lv: 5 }], me: { name: [1, 1, 11], title: 'บ้านฉัน', score: 0, rank: 1 } } })), V.visit(null), V.visit('off'), V.visit({ title: 'สวนป้า', s }), V.rank(s, ui({ cloud: {}, board: { left: 200000, count: 5, past: { count: 4, mine: 2, champ: { title: 'สวนป้า', score: 900 } }, top: [1, 2, 3, 4, 5].map((i) => ({ title: 'สวน' + i, name: [0, 1, 22], pub: '00000000-0000-4000-8000-000000000000', score: 60000 / i, lv: i, medals: [i, 0, 1], on: i < 4 ? { hat: i, shirt: 5, shoes: 9, pet: i, neck: 1 } : null, me: i === 4 })), me: { name: [1, 1, 11], title: 'สวน4', score: 15000, rank: 4, medals: [4, 0, 1] } } })), V.share({ shot: null, sky: 'day' }, SKIES), V.share({ shot: 'off', sky: 'dusk', note: 'x' }, SKIES), V.share({ shot: { url: 'blob:x' }, sky: 'night', canShare: true }, SKIES), V.fixed({ ...s, coins: 2e5, level: 99 }, s), V.welcome({ ripe: 3 }), V.askPlot(s), V.book(s), V.helper(s) + V.helper(s, { tab: 'guard', cloud: {} }), V.helper({ ...s, helper: null }), V.helper({ ...s, helper: { until: s.at + 9e6, left: 5, cap: 21, got: { bung: 9, kad: 7 } } }), V.strip({ ...s, helper: { until: s.at + 9e6, left: 5, cap: 21, got: {} } }), V.helped(s, { bung: 3 })];
  for (const m of Object.keys(D.MACHINES)) out.push(V.gacha(s, ui({ machine: m })), V.gacha(s, ui({ machine: m, phase: 'shake', got })), V.gacha(s, ui({ machine: m, phase: 'show', got: got.slice(0, 10) })), V.gacha(s, ui({ machine: m, phase: 'show', got: got.slice(10, 20) })), ...got.map((g) => V.gacha(s, ui({ machine: m, phase: 'show', got: [g] }))));
  for (const slot of ['hat', 'shirt', 'shoes', 'pet', 'neck']) for (let r = 0; r <= D.countOf(slot); r++) { const on = { hat: 0, shirt: 0, shoes: 0, pet: 1, neck: 0, [slot]: r }; out.push(V.farmer(on), V.pet(on.pet, on.neck), V.strip({ ...s, on })); }
  s.plots.forEach((_, i) => out.push(V.plotSheet(s, i)));
  out.push(V.visit({ title: 'ทดสอบ', s, pub: 'x', pick: 'steal' }, s), V.visit({ title: 'ทดสอบ', s, pub: 'x', pick: 'storm' }, s));
  for (const k of D.CROP_KEYS) out.push(V.levelUp({ level: 3, coins: 50, item: 'can', crop: k }), V.mastered(k, 2));
  for (const k of D.ITEM_KEYS) out.push(V.giftBox(k));
  for (const level of [8, 13]) out.push(V.levelUp({ level, coins: 50, item: 'can', crop: null }));
  out.push(V.askSpare(s));
  for (const k of D.HERD) { out.push(V.askRoom(s, k)); (s.barn[k] || []).forEach((_, i) => out.push(V.animalBox(s, k, i), V.sureSell(s, k, i), V.nameBox(s, k, i))); }
  for (const k of D.CARE_KEYS) out.push(V.askCare(s, k));
  for (const w of ['vet', 'keep']) out.push(V.askStaff(s, w), V.askStaff({ ...s, ranch: D.emptyRanch() }, w));
  out.push(V.penNews({ got: { hen: 3, sheep: 1 }, died: ['hen', 'sheep'], ill: ['hen', 'sheep'], born: ['hen', 'sheep'], coats: ['hen1', 'buffalo2'], healed: 2 }));
  out.push(V.levelUp({ level: 30, coins: 50, item: 'fert', crop: null }));
  const all = Object.fromEntries(D.HOME_KEYS.map((k) => [k, 1]));
  for (const own of [{}, all]) for (let up = 0; up <= 2; up++) { const q = { ...s, house: 4, home: { ...D.emptyHome(), up, own } }; out.push(V.deco(q), V.suits(q), V.upgrade(q)); }
  for (const house of [1, 2, 3, 4]) for (let i = 0; i <= 3; i++) { const q = { ...s, house, home: { ...D.emptyHome(), own: all, roof: i, suit: i } }; out.push(V.strip(q), V.upgrade(q), V.deco(q)); }
  for (const k of D.HOME_KEYS) out.push(V.askHome(s, k));
  return out;
}

test('ทุกหน้าวาดได้ทุกช่วงเกม ไม่มีค่าว่างหลุดออกมา และภาพที่เรียกใช้มีไฟล์จริง', () => {
  const used = new Set();
  for (const s of states()) for (const html of pages(s)) {
    assert.doesNotMatch(html, /undefined|NaN|\[object|null/);
    for (const m of html.matchAll(/src="(art\/[^"]+)"/g)) used.add(m[1]);
  }
  for (const k of D.HERD) for (const c of [0, 1, 2]) for (const t of ['day', 'night']) { // ทุกชนิด ทุกสี ทุกอาการ กลางวันและกลางคืน
    const s = E.newState(T0, rng(4)), T = D.ANIMALS[k].time; s.level = 40; s.ranch.size[k] = 3;
    s.barn[k] = [[true, 0], [true, T - 1], [true, T], [false, 0], [false, 0], [false, 0]].map(([fed, done]) => ({ fed, done }));
    s.ranch[k] = [{}, {}, {}, {}, { sick: true, left: 9 }, { baby: 9, born: true }].map(E.freshExtra); s.meadow.pals[k] = s.barn[k].map(() => E.newPal({ c }));
    s.meadow.gold[k] = 1; s.goods[k] = 2;
    for (const html of [V.barn(s, t, 1e9), V.shop(s, ui({ tab: 'sell' })), V.askSpare(s), ...s.barn[k].map((_, i) => V.animalBox(s, k, i)), V.penNews({ got: { [k]: 1 }, died: [k], ill: [k], born: [k], coats: c ? [k + c] : [], healed: 0 })]) { assert.doesNotMatch(html, /undefined|NaN|\[object|null/); for (const m of html.matchAll(/src="(art\/[^"]+)"/g)) used.add(m[1]); }
  }
  for (const k of D.CROP_KEYS) used.add(`art/veg-${k}-2.svg`).add(`art/veg-${k}-3.svg`);
  for (let i = 1; i <= 4; i++) { used.add(`art/house-${i}.svg`).add(`art/house-${Math.max(2, i)}-r1.svg`).add(`art/plot-${i}-wet.svg`); if (i < 4) used.add(`art/plot-${i}-dry.svg`); }
  for (const f of used) assert.ok(existsSync(new URL(f, dist)), 'ไม่มีไฟล์ ' + f);
  const spare = readdirSync(new URL('art/', dist)).filter((f) => !used.has('art/' + f));
  const known = ['field-cool.svg', 'field-hot.svg', 'field-rain.svg', 'ui-star.svg', 'item-twater.svg', 'item-lock.svg', 'm-hill.svg', 'm-fence.svg'];
  assert.deepEqual(spare.filter((f) => !known.includes(f)), [], 'ภาพที่ไม่มีหน้าไหนใช้');
});

test('หน้าแรกไม่วาดซ้ำเมื่อ state เท่าเดิม และไม่แก้ state', () => {
  for (const s of states()) { const was = JSON.stringify(s); const a = pages(s).join(''); assert.equal(pages(s).join(''), a); assert.equal(JSON.stringify(s), was); }
});

test('ไฟล์สำหรับเล่นออฟไลน์ครบ และทุกไฟล์ในรายการมีจริง', () => {
  const list = Object.keys(JSON.parse(readFileSync(new URL('files.json', dist), 'utf8')));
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
test('ภาพแชร์: เลือกแปลงที่โตก่อน ไม่เกิน 12 แปลง และภาพทุกชั้นมีไฟล์จริง', () => {
  const s = E.newState(0); s.plots[4].k = 'bung'; s.plots[4].done = 99;
  assert.equal(showPlots(s).length, 6);
  while (s.plots.length < 24) s.plots.push({ ...s.plots[0] });
  s.plots[20].k = 'melon'; s.plots[20].done = 1e6;
  const show = showPlots(s); assert.equal(show.length, 12); assert.ok(show.includes(s.plots[4]) && show.includes(s.plots[20]));
  for (let i = 0; i < 6; i++) for (const k of [...V.manLayers({ hat: i, shirt: i, shoes: i }), ...V.petLayers(i, i)]) assert.ok(existsSync(new URL(`../dist/art/${k}.svg`, import.meta.url)), k);
});
test('คำสั่งของปุ่มไม่มีชื่อซ้ำ ไม่งั้นปุ่มหลังจะทับปุ่มเดิมเงียบ ๆ', () => {
  const src = readFileSync(new URL('game.mjs', dist), 'utf8'), body = src.slice(src.indexOf('const ACTS = {')), names = [...body.slice(0, body.indexOf('\n};')).matchAll(/^  (?:async )?(\w+)\(/gm)].map((m) => m[1]);
  assert.ok(names.length > 30); assert.deepEqual(names.filter((k, i) => names.indexOf(k) !== i), []);
});
