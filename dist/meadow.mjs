// สัตว์เดินเล่นในทุ่ง: จำว่าแต่ละตัวยืนตรงไหน (ไม่อยู่ในเซฟ) x y เป็น 0-1 ของทุ่ง y = 0 คือใกล้คนดู
import * as D from './data.mjs';
import { mood, herdOf } from './engine.mjs';

export const SIZE = { hen: 60, duck: 60, sheep: 84, cow: 104, buffalo: 110 }; // กว้างกี่ u
export const YOUNG = 0.86; // ภาพลูกตัวเล็กอยู่แล้ว ย่ออีกนิดเดียว
export const wide = (s) => Math.round(120 + herdOf(s).reduce((a, [k]) => a + SIZE[k] * 0.52, 0)); // ทุ่งกว้างขึ้นตามจำนวนสัตว์
export const grand = (s) => { const n = herdOf(s).length; return n <= 6 ? 1.22 : n > 18 ? 0.86 : 1; }; // สัตว์น้อย ตัวใหญ่ขึ้น แน่นมากตัวเล็กลง
let room = { w: 390, h: 250 }, ids = 0; // ขนาดทุ่งจริงบนจอ หน่วย u
let spots = new WeakMap();
const FULL = 1.24; // ภาพกว้างกว่าตัวสัตว์เท่านี้ ตรงกับ .beast ใน style.css
const span = (s, k) => SIZE[k] * grand(s) * FULL;
export function fit(w, h) { // จอเปลี่ยนขนาด จัดที่ยืนใหม่ คืน true ถ้าต้องวาดใหม่
  if (!w || !h || (Math.abs(w - room.w) < room.w * 0.12 && Math.abs(h - room.h) < room.h * 0.2)) return false;
  room = { w, h }; spots = new WeakMap();
  return true;
}
const far = (a, b) => Math.hypot((a.x - b.x) * room.w, (a.y - b.y) * room.h * 1.5);

function place(s, k, i, near, reach) { // ลองหลายจุด เอาจุดที่ห่างตัวอื่นที่สุดเมื่อเทียบกับขนาดตัว
  const rest = herdOf(s).filter(([q, j]) => q !== k || j !== i).map(([q, j]) => [spots.get(s.barn[q][j]), q]).filter(([p]) => p), pad = Math.min(0.45, (span(s, k) / 2 + 3) / room.w);
  let best = null;
  for (let t = 0; t < 36; t++) {
    const x = near ? near.x + (Math.random() - 0.5) * 2 * (reach / room.w) : Math.random(), y = near ? near.y + (Math.random() - 0.5) * 0.5 : Math.random();
    const p = { x: Math.min(1 - pad, Math.max(pad, x)), y: Math.min(1, Math.max(0, y)) }, gap = Math.min(1.4, ...rest.map(([q, z]) => far(p, q) / ((SIZE[k] + SIZE[z]) / 2)));
    if (!best || gap > best.gap) best = { ...p, gap };
  }
  return best;
}
const gapOf = (s, k, i) => { const p = spotOf(s, k, i); return Math.min(9, ...herdOf(s).filter(([q, j]) => q !== k || j !== i).map(([q, j]) => far(p, spotOf(s, q, j)) / ((SIZE[k] + SIZE[q]) / 2))); };
export function arrange(s) { // คลายจุดที่แน่นที่สุดทีละตัว ก่อนวาดครั้งแรก
  const all = herdOf(s); all.forEach(([k, i]) => spotOf(s, k, i));
  for (let t = 0; t < 45 && all.length > 6; t++) {
    const [k, i, g] = all.map(([q, j]) => [q, j, gapOf(s, q, j)]).reduce((a, b) => (b[2] < a[2] ? b : a));
    if (g > 0.85) return;
    let best = g; const a = spotOf(s, k, i), was = { x: a.x, y: a.y }; let to = was;
    for (let n = 0; n < 3; n++) { const p = place(s, k, i); Object.assign(a, { x: p.x, y: p.y }); const v = gapOf(s, k, i); if (v > best) { best = v; to = { x: p.x, y: p.y }; } }
    Object.assign(a, to);
    if (to === was) { const j = Math.floor(Math.random() * all.length), [q, m] = all[j], z = spotOf(s, q, m), p = place(s, q, m); if (p.gap > gapOf(s, q, m)) Object.assign(z, { x: p.x, y: p.y }); }
  }
}
export function spotOf(s, k, i) {
  const a = s.barn[k][i];
  if (!spots.has(a)) { const p = place(s, k, i); spots.set(a, { id: ++ids, x: p.x, y: p.y, right: Math.random() < 0.5, sec: 0, till: 0 }); }
  return spots.get(a);
}
// ให้ 1-2 ตัวเดินไปจุดใหม่ ตัวที่มีของให้เก็บ หิว หรือป่วยยืนรอ จะได้แตะง่าย ลูกเดินตามตัวโต
export function stroll(s, now) {
  const idle = herdOf(s).filter(([k, i]) => ['grow', 'baby'].includes(mood(s, k, i)) && spotOf(s, k, i).till < now);
  for (let n = Math.min(idle.length, idle.length > 8 ? 2 : 1); n > 0; n--) {
    const [k, i] = idle.splice(Math.floor(Math.random() * idle.length), 1)[0], a = spotOf(s, k, i);
    const mum = mood(s, k, i) === 'baby' ? s.barn[k].findIndex((_, j) => mood(s, k, j) !== 'baby') : -1, p = place(s, k, i, mum < 0 ? a : spotOf(s, k, mum), mum < 0 ? 110 : 60);
    const go = far(a, p);
    if (go < 14) continue;
    const sec = Math.round((go / 30) * 10) / 10;
    Object.assign(a, { right: p.x > a.x, x: p.x, y: p.y, sec, till: now + sec * 1000 + 250 });
  }
}
