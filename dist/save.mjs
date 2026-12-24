// เซฟในเครื่อง + รหัสสำรองเซฟ ชื่อคีย์ขึ้นต้นด้วยชื่อเกม เพราะเกมอื่นบนโดเมนเดียวกันใช้พื้นที่ร่วมกัน
import * as D from './data.mjs';
import { newState } from './engine.mjs';

export const KEY = 'veggie-farm:save';
const int = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, Math.floor(+v))) : d);
const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);
const counts = (o, keys, hi = 1e6) => Object.fromEntries(keys.map((k) => [k, int(o && o[k], 0, hi, 0)]).filter(([, n]) => n));

// อ่านเซฟแบบไม่ไว้ใจ: ค่าที่หายหรือเพี้ยนจะกลับเป็นค่าเริ่มต้น ไม่ทำให้เกมพัง
export function revive(raw, now, rnd) {
  const s = newState(now, rnd);
  if (!raw || typeof raw !== 'object' || raw.v !== 1) return null;
  s.at = int(raw.at, 0, now, now);
  s.coins = int(raw.coins, 0, 1e12, s.coins);
  s.level = int(raw.level, 1, 999, 1);
  s.xp = int(raw.xp, 0, D.xpNeed(s.level) - 1, 0);
  s.tut = int(raw.tut, 0, 99, 99);
  s.house = int(raw.house, 1, 4, 1);
  if (Array.isArray(raw.plots) && raw.plots.length) {
    s.plots = raw.plots.slice(0, 24).map((p) => {
      const lv = int(p && p.lv, 1, 4, 1), k = p && D.CROPS[p.k] ? p.k : null;
      return { lv, k, done: k ? num(p.done, 0, D.CROPS[k].time, 0) : 0, wet: lv === 4 || !!(p && p.wet), fed: !!(k && p.fed), x2: !!(k && p.x2) };
    });
    while (s.plots.length < D.START.plots) s.plots.push({ lv: 1, k: null, done: 0, wet: false, fed: false, x2: false });
  }
  s.seeds = counts(raw.seeds, D.CROP_KEYS);
  s.basket = counts(raw.basket, D.CROP_KEYS);
  s.grown = counts(raw.grown, D.CROP_KEYS, 1e9);
  s.items = counts(raw.items, D.ITEM_KEYS);
  s.bought = counts(raw.bought, D.ITEM_KEYS);
  if (Array.isArray(raw.orders)) {
    const list = raw.orders.filter((o) => o && D.PEOPLE[o.who] && Array.isArray(o.need) && o.need.length && o.need.every((q) => q && D.CROPS[q.k]));
    if (list.length === 3) s.orders = list.map((o) => ({ id: int(o.id, 1, 1e9, 1), who: o.who, say: int(o.say, 0, D.PEOPLE[o.who].say.length - 1, 0), need: o.need.slice(0, 3).map((q) => ({ k: q.k, n: int(q.n, 1, 99, 1) })), pay: int(o.pay, 0, 1e7, 0), xp: int(o.xp, 0, 1e5, 0) }));
  }
  s.orderId = Math.max(int(raw.orderId, 0, 1e9, 3), ...s.orders.map((o) => o.id));
  s.day = typeof raw.day === 'string' ? raw.day.slice(0, 12) : '';
  s.freeDay = typeof raw.freeDay === 'string' ? raw.freeDay.slice(0, 12) : '';
  s.sent = int(raw.sent, 0, 1e6, 0);
  s.gift = !!raw.gift;
  s.rainUntil = int(raw.rainUntil, 0, now + D.RAIN_SECONDS * 1000, 0);
  s.own = {};
  for (const slot of D.SLOT_KEYS) for (let r = 0; r < 5; r++) if (raw.own && raw.own[slot + r] !== undefined) s.own[slot + r] = int(raw.own[slot + r], 0, D.maxStar(slot), 0);
  for (const slot of D.SLOT_KEYS) { const r = int(raw.on && raw.on[slot], 0, 5, 0); s.on[slot] = r && s.own[slot + (r - 1)] !== undefined ? r : 0; }
  if (!s.on.pet) s.on.neck = 0;
  for (const m of ['egg', 'box']) { const p = (raw.pity && raw.pity[m]) || {}; s.pity[m] = { a: int(p.a, 0, D.SURE_A - 1, 0), ss: int(p.ss, 0, D.SURE_SS - 1, 0) }; }
  for (const k in s.total) s.total[k] = int(raw.total && raw.total[k], 0, 1e12, 0);
  s.set = { sound: !(raw.set && raw.set.sound === false), buzz: !(raw.set && raw.set.buzz === false) };
  return s;
}

const sum = (t) => { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h.toString(36); };
export const toCode = (s) => { const b = btoa(unescape(encodeURIComponent(JSON.stringify(s)))); return 'VF1.' + sum(b) + '.' + b; };
export function fromCode(code, now) {
  const [tag, h, b] = String(code).replace(/\s+/g, '').split('.');
  if (tag !== 'VF1' || !b || sum(b) !== h) return null;
  try { return revive(JSON.parse(decodeURIComponent(escape(atob(b)))), now); } catch { return null; }
}

const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };
export function save(s) { try { store().setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
export function load(now) {
  let t = null;
  try { t = store().getItem(KEY); const s = t ? revive(JSON.parse(t), now) : null; if (s || !t) return s; } catch { /* อ่านไม่ออก ไปเก็บของเดิมไว้ก่อน */ }
  try { if (t) store().setItem(KEY + ':broken', t); } catch { /* เก็บไม่ได้ก็ข้าม */ }
  return null;
}
export function wipe() { try { store().removeItem(KEY); } catch { /* ไม่มีที่เก็บ ก็ไม่มีอะไรให้ลบ */ } }
