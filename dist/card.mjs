// วาดภาพอวดฟาร์ม 1080 x 1350 จาก state จริงลง canvas ในเครื่องผู้เล่น ไม่ส่งอะไรออกไปไหน
import * as D from './data.mjs';
import * as E from './engine.mjs';
import * as V from './view.mjs';

export const W = 1080, H = 1350;
export const SKIES = { day: 'กลางวัน', dusk: 'ตอนเย็น', night: 'กลางคืน' };
const TONE = {
  day: { sky: ['#a9def3', '#d8f3fb'], far: '#8ccfa9', hill: '#a5d964', row: '#86c04b', text: '#17402b' },
  dusk: { sky: ['#ff9f7a', '#ffe3a6'], far: '#c79a86', hill: '#b9c95c', row: '#99ac43', text: '#4a1f1a' },
  night: { sky: ['#152a55', '#4a68a3'], far: '#2f5a72', hill: '#4f8a55', row: '#3f7547', text: '#ffffff' }
};
const LINE = '#17452b', GOLD = '#ffcf3f';
const cache = new Map();
const art = (name) => { // เก็บไว้ใช้ซ้ำตอนเปลี่ยนฉาก
  if (!cache.has(name)) cache.set(name, (async () => { const im = new Image(); im.src = `art/${name}.svg`; await im.decode(); return im; })().catch((e) => { cache.delete(name); throw e; }));
  return cache.get(name);
};
// แปลงที่จะโชว์: ไม่เกิน 12 แปลง เอาแปลงที่มีผักโตที่สุดก่อน แล้วเรียงตามเดิม
export function showPlots(s) {
  const score = (p) => (p.k ? E.stageOf(p) * 10 + D.CROP_KEYS.indexOf(p.k) : -1) + p.lv / 10;
  return s.plots.map((p, i) => ({ p, i })).sort((a, b) => score(b.p) - score(a.p) || a.i - b.i).slice(0, s.plots.length >= 12 ? 12 : 6).sort((a, b) => a.i - b.i).map(({ p }) => p);
}

export async function draw(canvas, s, { name, place, tier, sky = 'day', link }) {
  const t = TONE[sky] || TONE.day, plots = showPlots(s), man = V.manLayers(E.lookOf(s)), house = V.houseArt(s), yard = E.yardOf(s).map((k) => 'yard-' + k), animal = V.petLayers(s.on.pet, s.on.neck), a1 = V.heroAura(s), a2 = V.petAura(s);
  const auraOf = (r) => (r ? [1, 2, 3].map((i) => `aura-${r}-${i}`) : []);
  const plotArt = plots.map((p) => [`plot-${p.lv}-${E.isWet(s, p) ? 'wet' : 'dry'}`, p.k && (E.stageOf(p) === 1 ? 'veg-sprout' : `veg-${p.k}-${E.stageOf(p)}`)]);
  const need = [...new Set([...man, ...animal, ...auraOf(a1), ...auraOf(a2), house, ...yard, ...plotArt.flat().filter(Boolean)])];
  const [pics] = await Promise.all([Promise.all(need.map(art)), document.fonts.load('700 40px Mali', 'กA')]);
  const pic = Object.fromEntries(need.map((k, i) => [k, pics[i]]));
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d');
  c.lineJoin = c.lineCap = 'round';
  const shape = (d, fill, line, w = 5) => { const p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (line) { c.strokeStyle = line; c.lineWidth = w; c.stroke(p); } };
  const put = (k, x, y, w, h) => { const im = pic[k], r = Math.min(w / im.naturalWidth, h / im.naturalHeight), iw = im.naturalWidth * r, ih = im.naturalHeight * r; c.drawImage(im, x + (w - iw) / 2, y + h - ih, iw, ih); }; // วางให้ก้นภาพติดพื้น
  const font = (size) => { c.font = `700 ${size}px Mali, sans-serif`; };
  const fit = (text, size, max, min) => { font(size); while (size > min && c.measureText(text).width > max) font(--size); return size; };
  const say = (text, x, y, size, fill, align = 'center', max = W - 100) => { fit(text, size, max, 20); c.textAlign = align; c.fillStyle = fill; c.fillText(text, x, y); };

  // ฉาก
  const g = c.createLinearGradient(0, 0, 0, 760); g.addColorStop(0, t.sky[0]); g.addColorStop(1, t.sky[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (sky === 'night') {
    c.fillStyle = '#fff8d8';
    for (let i = 0; i < 46; i++) { const x = (i * 397 + 53) % W, y = (i * 211 + 31) % 520, r = 1.6 + (i % 4); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    shape('M1000 462a62 62 0 1 1-70-92a50 50 0 0 0 70 92Z', '#ffe9a0', '#b98a2c', 4);
  } else {
    c.beginPath(); c.arc(sky === 'dusk' ? 930 : 985, sky === 'dusk' ? 530 : 452, sky === 'dusk' ? 92 : 58, 0, 7); c.fillStyle = sky === 'dusk' ? '#ffd257' : '#ffd84d'; c.fill(); c.strokeStyle = '#c67f12'; c.lineWidth = 5; c.stroke();
    for (const d of ['M70 440q-34 0-34-27t34-27q8-35 46-35t48 31q38-6 40 27t-34 31Z', 'M690 436q-24 0-24-20t25-20q6-26 35-26t36 23q28-4 29 20t-25 23Z']) shape(d, sky === 'dusk' ? '#fff1dc' : '#fff', sky === 'dusk' ? '#d98d63' : '#4aa3c4', 4);
  }
  shape('M-10 640Q160 520 340 595T700 560 1090 620V950H-10Z', t.far, LINE, 4);
  shape('M-10 730Q260 670 540 712T1090 704V1360H-10Z', t.hill, LINE);
  for (const d of ['M40 800Q300 772 560 802T1050 794', 'M0 868Q260 842 540 870T1080 862', 'M20 1010Q300 988 560 1014T1060 1006', 'M0 1150Q280 1128 560 1152T1080 1146']) shape(d, '', t.row, 7);

  // หัวเรื่อง
  say('ไร่ผักบ้านทุ่ง', W / 2, 84, 36, t.text);
  const size = fit(name, 112, W - 130, 48), base = 128 + size * 0.98;
  c.textAlign = 'center'; c.strokeStyle = LINE; c.fillStyle = '#fff';
  for (const w of [size * 0.18, size * 0.1, size * 0.05]) { c.lineWidth = w; c.strokeText(name, W / 2, base); }
  c.fillText(name, W / 2, base);
  const sub = `เลเวล ${s.level} · ${D.HOUSES[E.houseLv(s) - 1].name}`, y2 = base + size * 0.36 + 58; // เว้นที่ให้สระล่าง
  font(38);
  if (place || tier) {
    const wa = c.measureText(sub).width, tag = [place && `อันดับ ${place}`, tier].filter(Boolean).join(' · '), wb = c.measureText(tag).width + 44, x = (W - wa - wb - 24) / 2;
    say(sub, x, y2, 38, t.text, 'left');
    c.beginPath(); c.roundRect(x + wa + 24, y2 - 44, wb, 62, 31); c.fillStyle = GOLD; c.fill(); c.strokeStyle = LINE; c.lineWidth = 4; c.stroke();
    say(tag, x + wa + 24 + wb / 2, y2, 38, LINE);
  } else say(sub, W / 2, y2, 38, t.text);

  // บ้าน คน สัตว์เลี้ยง
  if (!yard.length) put(house, 560, 440, 500, 400);
  const GLOW = { A: ['rgba(190,140,255,.95)', 'rgba(176,122,240,.5)', 'rgba(176,122,240,0)', 0.88], S: ['#ffe08a', 'rgba(246,160,22,.85)', 'rgba(236,126,8,0)', 0.97], SS: ['#fff', 'rgba(255,190,190,.85)', 'rgba(255,80,140,0)', 1.08] };
  const glow = (r, x, y, d) => {
    if (!r) return;
    const [a, b, z, k] = GLOW[r]; d *= k;
    const q = c.createRadialGradient(x, y, 0, x, y, d / 2); q.addColorStop(0, a); q.addColorStop(0.6, b); q.addColorStop(1, z);
    c.fillStyle = q; c.beginPath(); c.arc(x, y, d / 2, 0, 7); c.fill();
    for (const k2 of auraOf(r)) c.drawImage(pic[k2], x - d / 2, y - d / 2, d, d);
  };
  const alone = !animal.length, mx = alone ? 330 : 270;
  glow(a1, mx, 690, 540);
  glow(a2, mx + 250, 810, 280);
  for (const k of man) c.drawImage(pic[k], mx - 150, 462, 300, 439);
  for (const k of animal) c.drawImage(pic[k], mx + 150, 700, 200, 203);
  if (yard.length) { // ลานบ้านกรอบ 288 x 160 บ้านอยู่ในกรอบนั้นที่ (44, 4) ขนาด 200 x 144 วาดทับออร่า ของชิ้นซ้ายจะได้ไม่โดนบัง
    const w0 = 490, k = w0 / 288, x0 = 596, y0 = 840 - 160 * k, lay = (q) => c.drawImage(pic[q], x0, y0, w0, 160 * k);
    if (yard.includes('yard-fence')) lay('yard-fence');
    c.drawImage(pic[house], x0 + 44 * k, y0 + 4 * k, 200 * k, 144 * k);
    for (const q of yard) if (q !== 'yard-fence') lay(q);
  }

  // แปลงผักจริง
  const cols = 6, w = 160, h = 140, rows = Math.ceil(plots.length / cols), top = rows > 1 ? 926 : 990;
  plotArt.forEach(([soil, veg], i) => {
    const x = 40 + (i % cols) * 168, y = top + Math.floor(i / cols) * 146;
    c.drawImage(pic[soil], x, y, w, h);
    if (veg) put(veg, x + w * 0.04, y + h * -0.19, w * 0.92, h * 1.04);
  });

  // ท้ายภาพ
  c.fillStyle = LINE; c.fillRect(0, 1224, W, 126);
  const n = (v) => Math.floor(v).toLocaleString('en-US');
  say(`เก็บผัก ${n(s.total.harvest)}   ส่งออเดอร์ ${n(s.total.orders)}   ของสะสม ${Object.keys(s.own).length}/${D.PIECES}`, W / 2, 1278, 36, GOLD);
  say(`มาปลูกผักด้วยกัน ${link}`, W / 2, 1327, 29, '#fff');
}
export const toBlob = (canvas) => new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(Error('blob'))), 'image/png'));
