// เซฟในเครื่อง + รหัสสำรองเซฟ ชื่อคีย์ขึ้นต้นด้วยชื่อเกม เพราะเกมอื่นบนโดเมนเดียวกันใช้พื้นที่ร่วมกัน
import * as D from './data.mjs';
import { newState, makeOrder, newPal, fitPals, cleanName, giveFeed } from './engine.mjs';

export const KEY = 'veggie-farm:save';
const BAK = KEY + ':bak', BROKEN = KEY + ':broken', SIDE = KEY + ':side';
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k); // กันชื่ออย่าง constructor ที่มีอยู่ในทุก object
const int = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, Math.floor(+v))) : d);
const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);
const date = (t) => (typeof t === 'string' && /^\d{1,5}-\d{1,2}-\d{1,2}$/.test(t) ? t : '');
const counts = (o, keys, hi = 1e6) => Object.fromEntries(keys.map((k) => [k, int(o && o[k], 0, hi, 0)]).filter(([, n]) => n));

// แมลงจากฟาร์มอื่น ชื่อมาจากเครื่องคนอื่น รับเฉพาะตัวอักษรที่ตั้งชื่อฟาร์มได้
const bug = (q) => (q && has(D.PRANKS, q.k) && D.PRANKS[q.k].bugs ? { k: q.k, from: (typeof q.from === 'string' ? q.from : '').replace(/[^A-Za-z0-9\u0E00-\u0E7F ]/g, '').slice(0, 20) } : null);

// ควายเพิ่งมีใน 0.19 เกมรุ่นเก่ากว่านั้นตัดทิ้งจาก barn กับ made จึงจดสำเนาไว้ใน meadow.buf (ช่องที่รุ่นเก่าพกต่อให้) แล้วเติมคืนที่นี่
const BUF = ['barn', 'goods', 'made'], own = (o, k) => o && typeof o === 'object' && o[k] !== undefined;
function whole(raw) {
  const b = raw.meadow && typeof raw.meadow === 'object' ? raw.meadow.buf : null, w = raw.ranch && typeof raw.ranch === 'object' ? raw.ranch : {};
  if (!b || typeof b !== 'object' || BUF.some((q) => own(raw[q], 'buffalo')) || own(w, 'buffalo') || own(w.size, 'buffalo')) return raw;
  const put = (o, v) => (v === undefined ? o : { ...(o && typeof o === 'object' ? o : {}), buffalo: v });
  return { ...raw, barn: put(raw.barn, b.barn), goods: put(raw.goods, b.goods), made: put(raw.made, b.made), ranch: { ...put(w, b.ranch), size: put(w.size, b.size) } };
}
function pack(s) { // เรียกก่อนเขียนเซฟทุกครั้ง
  if (!s.meadow || !s.ranch) return s;
  const of = (o) => (o || {}).buffalo, b = { barn: of(s.barn), goods: of(s.goods), made: of(s.made), ranch: of(s.ranch), size: of(s.ranch.size) };
  s.meadow.buf = Object.values(b).some((v) => v !== undefined) ? JSON.parse(JSON.stringify(b)) : null;
  return s;
}

// อ่านเซฟแบบไม่ไว้ใจ: ค่าที่หายหรือเพี้ยนจะกลับเป็นค่าเริ่มต้น ไม่ทำให้เกมพัง
export function revive(raw, now, rnd) {
  const s = newState(now, rnd);
  if (!raw || typeof raw !== 'object' || raw.v !== 1) return null;
  raw = whole(raw);
  s.at = int(raw.at, 0, now, now);
  s.born = int(raw.born, Math.min(D.BIRTH, now), now, Math.min(D.BIRTH, now));
  s.run = num(raw.run, 0, 1e12, 0);
  s.coins = int(raw.coins, 0, 1e12, s.coins);
  s.level = int(raw.level, 1, 999, 1);
  s.xp = int(raw.xp, 0, D.xpNeed(s.level) - 1, 0);
  s.tut = int(raw.tut, 0, 99, 99);
  s.seed = Number.isInteger(raw.seed) && raw.seed >= 0 && raw.seed < 2 ** 32 ? raw.seed : parseInt(sum(JSON.stringify(raw)), 36); // เซฟก่อนมี seed: คิดจากเนื้อเซฟ กู้รหัสเดิมกี่ครั้งก็ได้ผลสุ่มเดิม
  for (const m in s.pulls) s.pulls[m] = int(raw.pulls && raw.pulls[m], 0, 1e9, 0);
  if (Array.isArray(raw.plots) && raw.plots.length) {
    s.plots = raw.plots.slice(0, D.HOUSES.at(-1).plots).map((p) => {
      const lv = int(p && p.lv, 1, 4, 1), k = p && has(D.CROPS, p.k) ? p.k : null;
      return { lv, k, done: k ? num(p.done, 0, D.CROPS[k].time, 0) : 0, wet: lv === 4 || !!(p && p.wet), fed: !!(k && p.fed), x2: !!(k && p.x2), bug: k ? bug(p.bug) : null };
    });
    while (s.plots.length < D.START.plots) s.plots.push({ lv: 1, k: null, done: 0, wet: false, fed: false, x2: false, bug: null });
  }
  s.house = Math.max(int(raw.house, 1, D.BASE_HOUSE, 1), D.HOUSES.findIndex((h) => h.plots >= s.plots.length) + 1); // แปลงที่มีอยู่แล้วต้องเข้าถึงได้ครบ
  const hm = raw.home && typeof raw.home === 'object' ? raw.home : {}, H = s.home, mine = (kind, v, hi) => { const i = int(v, 0, hi, 0); return i && H.own[kind + i] !== undefined ? i : 0; };
  H.up = s.house === D.BASE_HOUSE ? int(hm.up, 0, D.HOUSES.length - D.BASE_HOUSE, 0) : 0;
  for (const k of D.HOME_KEYS) if (hm.own && has(hm.own, k)) H.own[k] = D.HOME[k].kind === 'yard' && !hm.own[k] ? 0 : 1;
  for (const e in D.EVENTS) if (raw.event && typeof raw.event === 'object' && has(raw.event, e) || H.own[D.EVENTS[e].item]) { s.event[e] = 1; H.own[D.EVENTS[e].item] = 1; }
  const sn = raw.season && typeof raw.season === 'object' ? raw.season : {}, won = sn.got && typeof sn.got === 'object' ? sn.got : {};
  s.season = { w: int(sn.w, 0, 1e5, 0), n: int(sn.n, 0, 1e9, 0), got: {}, due: {} };
  for (const { item } of D.SEASONS) if (has(won, item) || H.own[item] !== undefined) { s.season.got[item] = 1; if (H.own[item] === undefined) H.own[item] = 1; } else if (sn.due && typeof sn.due === 'object' && has(sn.due, item)) s.season.due[item] = 1;
  H.roof = mine('roof', hm.roof, D.ROOFS); H.suit = mine('suit', hm.suit, D.SUITS); H.free = date(hm.free);
  s.seeds = counts(raw.seeds, D.CROP_KEYS);
  s.basket = counts(raw.basket, D.CROP_KEYS);
  s.grown = counts(raw.grown, D.CROP_KEYS, 1e9);
  s.today = counts(raw.today, D.CROP_KEYS, 1e9);
  if (raw.helper && typeof raw.helper === 'object') {
    const cap = int(raw.helper.cap, 0, D.HOUSES.at(-1).plots * D.HELPER.more, 0);
    s.helper = { until: int(raw.helper.until, 0, now + D.HELPER.hours * 3600000, 0), left: int(raw.helper.left, 0, cap, 0), cap, got: counts(raw.helper.got, D.CROP_KEYS, 1e9), paid: Number.isFinite(raw.helper.paid) ? int(raw.helper.paid, 0, 1e9, 0) : null, owe: int(raw.helper.owe, 0, 1e7, 0) }; // paid null = จ้างแบบจ่ายล่วงหน้าไว้ก่อน 0.7.1 ไม่หักซ้ำ
  }
  s.bugs = (Array.isArray(raw.bugs) ? raw.bugs : []).map(bug).filter(Boolean).slice(0, 18);
  const g = raw.guard, day = now + D.DUTY * 1000;
  s.guard = g && typeof g === 'object' ? { k: int(g.k, 0, D.GUARDS.length - 1, 0), until: int(g.until, 0, day, 0) } : null;
  s.police = int(raw.police, 0, day, 0);
  s.loot = int(raw.loot, 0, 1e9, 0);
  const w = raw.ranch && typeof raw.ranch === 'object' ? raw.ranch : null, until = (v, sec) => int(v, 0, now + sec * 1000, 0), R = s.ranch;
  if (w) {
    R.size = counts(w.size, D.ANIMAL_KEYS, D.PEN_MAX - D.PEN); R.bag = counts(w.bag, D.CARE_KEYS, 2000); R.sold = int(w.sold, 0, 1e9, 0);
    R.vita = until(w.vita, D.RANCH.vita); R.vet = until(w.vet, D.DUTY); R.calm = until(w.calm, D.RANCH.calm);
    if (w.keep && typeof w.keep === 'object') R.keep = { until: until(w.keep.until, D.DUTY), got: counts(w.keep.got, D.ANIMAL_KEYS), paid: int(w.keep.paid, 0, 1e9, 0), owe: int(w.keep.owe, 0, 1e7, 0) };
  } else if (raw.barn && Object.keys(raw.barn).length) R.calm = now + D.RANCH.calm * 1000; // คนที่เลี้ยงมาก่อน 0.15 เคยถูกบอกว่าลืมให้อาหารได้ ให้เวลาเตรียมตัว
  for (const k of D.ANIMAL_KEYS) {
    const list = (v) => (v && Array.isArray(v[k]) ? v[k] : []).slice(0, D.PEN + (R.size[k] || 0)), pen = list(raw.barn), more = list(w);
    if (pen.length >= D.PEN) while (pen.length < more.length) pen.push({}); // เกมรุ่นเก่าตัดตัวที่ 4 เป็นต้นไปทิ้ง คืนจากรายการใน ranch
    if (!pen.length) continue;
    s.barn[k] = pen.map((a) => { const fed = !!(a && a.fed); return { fed, done: fed ? num(a.done, 0, D.ANIMALS[k].time, 0) : 0 }; });
    R[k] = pen.map((_, i) => { const x = more[i] || {}; const sick = x.sick === true; return { hung: num(x.hung, 0, D.RANCH.starve, 0), sick, left: sick ? num(x.left, 0, D.RANCH.dying, 0) : 0, baby: num(x.baby, 0, D.RANCH.grown, 0), born: x.born === true }; });
  }
  s.goods = counts(raw.goods, D.ANIMAL_KEYS);
  s.made = counts(raw.made, D.ANIMAL_KEYS);
  const md = raw.meadow && typeof raw.meadow === 'object' ? raw.meadow : {}, M = s.meadow;
  M.gold = counts(md.gold, D.ANIMAL_KEYS); M.shine = counts(md.shine, D.ANIMAL_KEYS);
  M.seen = counts(md.seen, D.ANIMAL_KEYS.flatMap((k) => [k + 1, k + 2]), 1);
  for (const k of D.ANIMAL_KEYS) if (s.barn[k]) {
    const list = md.pals && Array.isArray(md.pals[k]) ? md.pals[k] : [];
    M.pals[k] = s.barn[k].map((_, i) => { const p = list[i] || {}; return newPal({ n: typeof p.n === 'string' ? cleanName(p.n) : '', l: int(p.l, 0, D.LOVE.steps.at(-1), 0), d: int(p.d, 0, 1e6, 0), c: int(p.c, 0, 2, 0) }); });
    for (const p of M.pals[k]) if (p.c) M.seen[k + p.c] = 1;
  }
  fitPals(s);
  const fd = raw.feed && typeof raw.feed === 'object' ? raw.feed : {};
  s.feed = { ...counts(fd, D.FEED_KEYS, D.FEED_MAX), gift: fd.gift === true }; giveFeed(s);
  pack(s);
  const qu = raw.quest && typeof raw.quest === 'object' ? raw.quest : null;
  s.quest = qu ? { n: int(qu.n, 0, D.QUESTS.length, 0), on: qu.on === true, from: int(qu.from, 0, 1e12, 0), took: date(qu.took) } : { n: s.level < D.QUEST_LV ? 0 : D.QUESTS.length, on: false, from: 0, took: '' };
  s.pals = counts(raw.pals, Object.keys(D.PEOPLE));
  s.boss = date(raw.boss);
  s.swapDay = date(raw.swapDay);
  s.met = raw.met === true; // เคยเปิดหน้าเพื่อนแล้ว
  s.items = counts(raw.items, D.ITEM_KEYS, 2000);
  s.bought = counts(raw.bought, D.ITEM_KEYS, 2000);
  if (Array.isArray(raw.orders)) {
    const list = raw.orders.filter((o) => o && has(D.PEOPLE, o.who) && Array.isArray(o.need) && o.need.length && o.need.every((q) => q && has(D.STUFF, q.k)) && has(D.CROPS, o.need[0].k));
    s.orders = list.slice(0, 3).map((o) => ({ id: int(o.id, 1, 1e9, 1), who: o.who, say: int(o.say, 0, D.PEOPLE[o.who].say.length - 1, 0), need: o.need.filter((q, i) => o.need.findIndex((z) => z.k === q.k) === i).slice(0, 3).map((q) => ({ k: q.k, n: int(q.n, 1, 99, 1) })), pay: int(o.pay, 0, 1e7, 0), xp: int(o.xp, 0, 1e5, 0) }));
    if (new Set(s.orders.map((o) => o.id)).size < s.orders.length) s.orders.forEach((o, i) => { o.id = i + 1; });
  }
  s.orderId = Math.max(int(raw.orderId, 0, 1e9, 3), ...s.orders.map((o) => o.id));
  while (s.orders.length < 3) s.orders.push(makeOrder(s, rnd)); // ใบที่เสียหายได้ใบใหม่แทน ใบที่ดียังอยู่
  s.day = date(raw.day);
  s.freeDay = date(raw.freeDay);
  s.sent = int(raw.sent, 0, 1e6, 0);
  s.gift = !!raw.gift;
  s.rainUntil = int(raw.rainUntil, 0, now + D.RAIN_SECONDS * 1000, 0);
  if (raw.own && typeof raw.own === 'object') s.own = {};
  for (const slot of D.SLOT_KEYS) for (let r = 0; r < D.countOf(slot); r++) if (raw.own && raw.own[slot + r] !== undefined) s.own[slot + r] = int(raw.own[slot + r], 0, D.maxStar(slot), 0);
  for (const slot of D.SLOT_KEYS) { const r = int(raw.on && raw.on[slot], 0, D.countOf(slot), 0); s.on[slot] = r && s.own[slot + (r - 1)] !== undefined ? r : 0; }
  if (!s.on.pet) s.on.neck = 0;
  for (const m of ['egg', 'box']) { const p = (raw.pity && raw.pity[m]) || {}; s.pity[m] = { a: int(p.a, 0, D.SURE_A - 1, 0), ss: int(p.ss, 0, D.SURE_SS - 1, 0) }; }
  for (const k in s.total) s.total[k] = int(raw.total && raw.total[k], 0, 1e12, 0);
  s.set = { sound: !(raw.set && raw.set.sound === false), buzz: !(raw.set && raw.set.buzz === false) };
  s.set.music = raw.set && typeof raw.set.music === 'boolean' ? raw.set.music : s.set.sound; // คนที่ปิดเสียงไว้ก่อนมีเพลง ไม่ให้เพลงดังขึ้นมาเอง
  // ช่องที่เกมรุ่นใหม่กว่าเพิ่มไว้และรุ่นนี้ไม่รู้จัก: พกต่อไปเฉย ๆ ไม่ทิ้ง ของของคนเล่นจะไม่หายเวลาเปิดสองรุ่นสลับกัน
  const more = Object.keys(raw).filter((k) => /^[a-z]{2,12}$/.test(k) && !(k in s)).slice(0, 12);
  if (more.length && JSON.stringify(more.map((k) => raw[k])).length <= 3000) for (const k of more) s[k] = raw[k];
  return s;
}

// ฟาร์มของคนอื่นจาก farm_visit ทำเป็นเซฟสำหรับดูอย่างเดียว ผ่าน revive เหมือนเซฟทั่วไปเพราะข้อมูลมาจากเครื่องคนอื่น
export function guest(q, now) {
  try {
    const on = q.on || {}, own = {};
    for (const k of D.SLOT_KEYS) if (on[k] >= 1 && on[k] <= D.countOf(k)) own[k + (Math.floor(on[k]) - 1)] = 0;
    const g = revive({ v: 1, at: now - num(q.age, 0, 1e9, 0) * 1000, tut: 99, seed: 0, barn: q.barn, ranch: q.ranch, meadow: { pals: q.pals }, level: q.level, house: q.house, home: q.home, plots: q.plots, on, own, total: { harvest: q.harvest, orders: q.orders } }, now);
    g.still = true; g.ranch.calm = Infinity;
    return g;
  } catch { return null; }
}

const sum = (t) => { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h.toString(36); };
// ลายเซ็นของเซฟ: กันคนแก้ตัวเลขในเซฟเล่น ๆ เท่านั้น คนที่อ่านโค้ดนี้ปลอมได้ ห้ามเปลี่ยน SALT หรือวิธีคิด ไม่งั้นเซฟของคนที่เล่นอยู่จะไม่ผ่าน
const SALT = 'veggie-farm/บ้านทุ่ง/8c1e5f07';
function sign(t) { // cyrb53
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (const x of [SALT, t, SALT]) for (let i = 0; i < x.length; i++) { const c = x.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
const tagged = (json, body) => 'VF2.' + sign(json) + '.' + body;
export const toCode = (s) => { const j = JSON.stringify(pack(s)); return tagged(j, btoa(unescape(encodeURIComponent(j)))); };
export function fromCode(code, now) { // ทิ้งช่องว่าง ขึ้นบรรทัด อักขระที่มองไม่เห็น และข้อความรอบรหัสที่ติดมาจากแอปแชต
  const [, tag, h, b] = /(VF[12])\.(\w+)\.([\w+/]+=*)/.exec(String(code).replace(/[^\w.+/=]/g, '')) || [];
  try {
    const j = decodeURIComponent(escape(atob(b))), raw = JSON.parse(j);
    if (tag === 'VF1' ? sum(b) !== h || raw.seed !== undefined : sign(j) !== h) return null; // VF1 = รหัสของรุ่น 0.1.0-0.1.1 ซึ่งยังไม่มี seed
    return revive(mend(raw, true), now);
  } catch { return null; }
}

const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };
const get = (k) => { try { return store().getItem(k); } catch { return null; } };
const put = (k, t) => { try { store().setItem(k, t); return true; } catch { return false; } };
function read(t) { // ok = ลายเซ็นถูก, raw = เนื้อเซฟ (อ่านไม่ออกเป็น null)
  if (!t) return null;
  const m = /^VF2\.(\w+)\.([^]*)$/.exec(t), j = m ? m[2] : t;
  try { return { ok: !!m && sign(j) === m[1], raw: JSON.parse(j) }; } catch { return { ok: false, raw: null }; }
}
// เกม 0.12.0 ลงไปทิ้งช่องที่ไม่รู้จัก แท็บหรือเครื่องที่ยังเป็นรุ่นเก่าจึงเคยลบหัวใจลูกค้า จดไว้อีกที่ แล้วเติมคืนเมื่อเซฟของฟาร์มเดียวกันกลับมาโดยไม่มีช่องนั้น
const EXTRA = ['pals', 'boss', 'swapDay', 'barn', 'goods', 'made', 'ranch', 'meadow', 'feed', 'home', 'event', 'season'], HERD = ['barn', 'goods', 'made', 'ranch', 'meadow', 'feed', 'home'];
function mend(raw, code) { // code = มาจากรหัสหรือเซฟออนไลน์ ไม่เติมสัตว์ให้ เพราะอาจเป็นเซฟของอีกเครื่องที่ยังไม่ได้จ่ายค่าสัตว์
  if (!raw || typeof raw !== 'object' || raw.made !== undefined) return raw;
  const c = read(get(SIDE)), q = c && c.ok && c.raw;
  // run = เวลาเล่นสะสม เซฟที่เก่ากว่าตอนจดคือการย้อนเซฟ ไม่เติมให้ ไม่งั้นย้อนไปก่อนซื้อแล้วได้สัตว์ฟรี
  return q && q.seed === raw.seed && raw.run >= q.run ? { ...raw, ...Object.fromEntries(EXTRA.filter((k) => q[k] !== undefined && raw[k] === undefined && !(code && HERD.includes(k))).map((k) => [k, q[k]])) } : raw;
}
const safely = (raw, now) => { try { return revive(mend(raw), now); } catch { return null; } };
const COUNTS = ['harvest', 'orders', 'draws', 'earned'];
// เซฟดิบของรุ่น 0.1.0-0.1.1 (ยังไม่มี seed) ที่เล่นมาไม่น้อยกว่าชุดสำรอง: แท็บรุ่นเก่ายังเปิดค้างและเล่นต่ออยู่
const older = (raw, bak) => !!raw && raw.seed === undefined && (!bak || (!!raw.total && COUNTS.every((k) => raw.total[k] >= bak.total[k])));

let known = null, sound = false; // ข้อความเซฟล่าสุดที่แท็บนี้อ่านหรือเขียน และลายเซ็นถูกไหม
export let trouble = ''; // หลัง load(): 'bak' = ตัวหลักเสีย ใช้ชุดสำรอง, 'lost' = อ่านไม่ออกทั้งคู่
export function save(s) {
  const j = JSON.stringify(pack(s)), t = tagged(j, j);
  if (!put(KEY, t)) return false;
  put(BAK, sound ? known : t); // ชุดสำรองคือเซฟที่ถูกต้องก่อนหน้านี้ 1 ครั้ง
  const x = JSON.stringify(Object.fromEntries(['seed', 'run', ...EXTRA].map((k) => [k, s[k]])));
  put(SIDE, tagged(x, x));
  known = t; sound = true;
  return true;
}
export function load(now) {
  const text = get(KEY), main = read(text), bak = read(get(BAK)), good = bak && bak.ok ? bak : null;
  if (main && !main.ok) { // เซฟรุ่นเก่า ถูกแก้ หรือเสีย: เก็บข้อความเดิมไว้ก่อนเสมอ ไม่ทิ้ง
    put(BROKEN, text);
    if (older(main.raw, good && good.raw)) { main.ok = true; if (good) Object.assign(main.raw, { seed: good.raw.seed, pulls: good.raw.pulls }); }
  }
  known = text; sound = !!main && main.ok && text.startsWith('VF2.'); trouble = '';
  for (const c of [main && main.ok ? main : null, good, main, bak]) {
    const s = c && c.raw && safely(c.raw, now);
    if (s) { if (main && c !== main) trouble = 'bak'; return s; }
  }
  if (main) trouble = 'lost';
  return null;
}
// เซฟที่แท็บอื่นเพิ่งเขียน (แท็บนี้ยังไม่รู้จัก) ไม่มีหรือลายเซ็นไม่ถูกคืน null
export function fresher(now) {
  const t = get(KEY), c = t && t !== known ? read(t) : null, s = c && c.ok ? safely(c.raw, now) : null;
  if (s) { known = t; sound = true; }
  return s;
}
export const stash = (s) => { if (!get(KEY + ':audit')) put(KEY + ':audit', JSON.stringify(s)); }; // เซฟก่อนถูกตัวตรวจบัญชีแก้ เก็บไว้เผื่อต้องกู้
export const lastAt = () => { const c = read(get(KEY)) || read(get(BAK)); return (c && c.raw && +c.raw.at) || 0; }; // เวลาในเซฟ ยังไม่ผ่านการตรวจ
export function wipe() { try { store().removeItem(KEY); store().removeItem(BAK); store().removeItem(SIDE); } catch { /* ไม่มีที่เก็บ ก็ไม่มีอะไรให้ลบ */ } known = null; sound = false; }

// ---------- เวลา ----------
// ถามเวลาจากหัว Date ของไฟล์ในเกมเอง คืนส่วนต่าง (ms) ถ้านาฬิกาเครื่องเพี้ยนเกิน 15 นาที ไม่เพี้ยนคืน 0 ออฟไลน์หรือช้าเกิน 1.2 วินาทีคืน null
export async function webSkew(ask = globalThis.fetch, wait = 1200) {
  let timer;
  try {
    const stop = new AbortController();
    const late = new Promise((_, no) => { timer = setTimeout(() => { no(new Error('ช้าเกิน')); stop.abort(); }, wait); });
    const res = await Promise.race([ask('manifest.webmanifest', { method: 'HEAD', cache: 'no-store', signal: stop.signal }), late]);
    const off = Date.parse(res.headers.get('Date')) - Date.now();
    return Number.isNaN(off) ? null : Math.abs(off) > 15 * 60000 ? off : 0;
  } catch { return null; } finally { clearTimeout(timer); }
}
