// เสียงประกอบสังเคราะห์สด ส่วนเพลงโหลดจากไฟล์ เริ่มทำงานหลังแตะครั้งแรกตามกติกาของเบราว์เซอร์มือถือ
// เพลงเล่นผ่าน Web Audio ไม่ใช้แท็ก audio: บน iPhone จะเงียบตามสวิตช์ปิดเสียงของเครื่อง และปรับความดังได้
let ctx = null, on = true, mus = true, away = false, held = false;
let song = null, band = null, loading = false; // song = เพลงที่ถอดรหัสแล้ว, band = ตัวที่กำลังเล่น { ctx, src, vol }
const LOUD = 0.18;
const ask = (p) => { if (p && p.catch) p.catch(() => {}); }; // เบราว์เซอร์ปฏิเสธได้ ไม่ต้องโวย
const rest = () => { if (ctx && ctx.state === 'running' && (away || !(on || mus))) ask(ctx.suspend()); };
export function setSound(sound, music) { on = sound; mus = music; if (!mus) hush(); rest(); }
export function setAway(v) { away = v; if (v) rest(); else if (ctx) wake(); } // พับจอหรือสลับแอป เพลงหยุด กลับมาเล่นต่อจากเดิม
export function wake() {
  if (away || !(on || mus)) return; // ปิดเสียงอยู่ ไม่ต้องเปิดระบบเสียงของเครื่อง
  try {
    if (!ctx || ctx.state === 'closed') ctx = new (globalThis.AudioContext || globalThis.webkitAudioContext)();
    if (ctx.state !== 'running') ask(ctx.resume()); // iOS เป็น interrupted หลังมีสายเข้าหรือสลับแอป
    if (mus) music();
  } catch { ctx = null; }
}
async function music() {
  if (band && band.ctx === ctx) return;
  if (!song) {
    if (loading || (navigator.connection && navigator.connection.saveData)) return; // เปิดโหมดประหยัดเน็ตไว้ ไม่โหลดเพลง
    loading = true;
    try { const res = await fetch('music/farm.mp3'); if (!res.ok) throw new Error('HTTP ' + res.status); const raw = await res.arrayBuffer(); song = await new Promise((ok, no) => ask(ctx.decodeAudioData(raw, ok, no))); }
    catch { setTimeout(() => { loading = false; }, 30000); return; } // เน็ตหลุด ลองใหม่ตอนแตะครั้งต่อ ๆ ไป
    loading = false;
    if (!mus || !ctx || (band && band.ctx === ctx)) return;
  }
  const src = ctx.createBufferSource(), vol = ctx.createGain(), t = ctx.currentTime;
  src.buffer = song; src.loop = true;
  vol.gain.setValueAtTime(0.0001, t); vol.gain.linearRampToValueAtTime(LOUD, t + 1.5);
  src.connect(vol).connect(ctx.destination); src.start();
  band = { ctx, src, vol };
}
function hush() { if (band) try { band.src.stop(); } catch { /* หยุดไปแล้ว */ } band = null; }
function tone(f, at, len, { type = 'triangle', vol = 0.16, to = 0 } = {}) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + len + 0.02);
}
function noise(at, len, f, vol = 0.12) {
  const t = ctx.currentTime + at, size = Math.floor(ctx.sampleRate * len), b = ctx.createBuffer(1, size, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < size; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / size);
  const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = 0.8; g.gain.value = vol;
  s.connect(q).connect(g).connect(ctx.destination);
  s.start(t);
}
const run = (list, step, len, o) => list.forEach((f, i) => tone(f, i * step, len, o));
const SOUNDS = {
  tap: () => tone(520, 0, 0.06, { vol: 0.07 }),
  plant: () => { tone(190, 0, 0.12, { type: 'sine', vol: 0.22, to: 90 }); noise(0, 0.06, 900, 0.07); },
  water: () => { noise(0, 0.22, 2600, 0.1); tone(900, 0.02, 0.12, { type: 'sine', vol: 0.05, to: 1500 }); },
  pick: (i = 0) => { const k = 1.0595 ** Math.min(12, i * 2); tone(523 * k, 0, 0.09, { vol: 0.14 }); tone(784 * k, 0.05, 0.13, { vol: 0.12 }); },
  ripe: () => tone(880, 0, 0.16, { type: 'sine', vol: 0.06, to: 1174 }),
  coin: () => { tone(988, 0, 0.07, { type: 'square', vol: 0.045 }); tone(1319, 0.07, 0.2, { type: 'square', vol: 0.045 }); },
  send: () => run([523, 659, 784, 1047], 0.07, 0.2, { vol: 0.13 }),
  level: () => run([523, 659, 784, 1047, 1319], 0.1, 0.34, { vol: 0.15 }),
  up: () => run([392, 523, 659], 0.08, 0.22, { vol: 0.14 }),
  wear: () => { noise(0, 0.08, 1800, 0.07); tone(660, 0.03, 0.1, { vol: 0.09 }); },
  shake: () => { for (let i = 0; i < 6; i++) tone(260 + i * 34, i * 0.1, 0.07, { vol: 0.09 }); },
  win0: () => run([523, 659], 0.09, 0.2, { vol: 0.12 }),
  win1: () => run([523, 659, 784], 0.09, 0.24, { vol: 0.13 }),
  win2: () => run([523, 659, 784, 1047], 0.09, 0.3, { vol: 0.14 }),
  win3: () => run([523, 659, 784, 1047, 1319, 1568], 0.09, 0.4, { vol: 0.15 }),
  win4: () => { run([392, 523, 659, 784, 1047, 1319, 1568, 2093], 0.09, 0.55, { vol: 0.15 }); run([196, 262, 330], 0.24, 0.8, { type: 'sine', vol: 0.12 }); },
  no: () => tone(220, 0, 0.14, { type: 'sine', vol: 0.12, to: 150 })
};
export function play(name, arg) {
  if (!on || !ctx || !SOUNDS[name] || ctx.state === 'closed') return;
  if (ctx.state === 'running') held = false; else if (held) return; else held = true; // ระบบเสียงยังไม่เปิด ค้างไว้ได้เสียงเดียว ไม่งั้นดังพร้อมกันทีเดียว
  try { SOUNDS[name](arg); } catch { /* เสียงเล่นไม่ได้ เกมต้องเล่นต่อได้ */ }
}
