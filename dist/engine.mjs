// กติกาเกมล้วน ๆ ไม่แตะหน้าจอ: ทุกฟังก์ชันรับ state (s) เวลา (now เป็น ms) และตัวสุ่ม (rnd) แล้วคืนผลลัพธ์ { ok, ... }
import * as D from './data.mjs';

const no = (why, more) => ({ ok: false, why, ...more });
const yes = (more) => ({ ok: true, ...more });
const pick = (list, rnd) => list[Math.floor(rnd() * list.length)];
export const dayKey = (now) => { const d = new Date(now + 7 * 36e5); return d.getUTCFullYear() + '-' + (d.getUTCMonth() + 1) + '-' + d.getUTCDate(); }; // วันตามเวลาไทยเสมอ เปลี่ยนเขตเวลาในเครื่องแล้วไม่ได้ของรายวันซ้ำ
// ---------- ฤดูกาลและช่วงเวลาของวัน ----------
const WEEK = 7 * 864e5;
export const seasonWeek = (at) => Math.max(0, Math.floor((at - D.SEASON.from) / WEEK));
export const seasonEnd = (at) => D.SEASON.from + (seasonWeek(at) + 1) * WEEK;
export const seasonAt = (at) => D.SEASONS[seasonWeek(at) % D.SEASONS.length];
export const inSeason = (at, k) => seasonAt(at).crops.includes(k);
export const timeOf = (at) => { const h = new Date(at + 7 * 36e5).getUTCHours(); return (D.TIMES.findLast(([from]) => h >= from) || D.TIMES.at(-1))[1]; };
const rainy = (s) => s.tut >= 5 && seasonAt(s.at).k === 'rain'; // ช่วงสอนเล่นยังต้องสอนรดน้ำ
export function seasonOf(s) { // เป้าประจำฤดู have = เก็บไปแล้วในสัปดาห์นี้, done = มีของชิ้นนี้แล้ว
  const q = seasonAt(s.at), w = seasonWeek(s.at);
  return { ...q, week: w, n: q.goal, have: s.season.w === w ? Math.min(q.goal, s.season.n) : 0, left: (seasonEnd(s.at) - s.at) / 1000, done: hasHome(s, q.item) };
}
export const seasonDue = (s) => D.SEASONS.map((q) => q.item).find((k) => s.season.due[k]) || ''; // ครบเป้าแล้วยังไม่ได้กดรับ เก็บไว้ให้ ข้ามสัปดาห์แล้วยังรับได้
export function seasonTake(s) {
  const k = seasonDue(s);
  if (!k) return no('quest');
  delete s.season.due[k];
  s.season.got[k] = 1; s.home.own[k] = 1;
  return yes({ item: k });
}

const emptyPlot = (lv = 1) => ({ lv, k: null, done: 0, wet: lv === 4, fed: false, x2: false, bug: null }); // bug = { k, from } แมลงที่เพื่อนปล่อยมา

export function newState(now, rnd = Math.random) {
  const s = {
    v: 1, at: now, born: now, run: 0, coins: D.START.coins, level: 1, xp: 0, tut: 0,
    plots: Array.from({ length: D.START.plots }, () => emptyPlot()),
    seeds: { ...D.START.seeds }, basket: {}, grown: {}, today: {}, helper: null, items: { can: 1, fert: 1 }, bought: {}, house: 1,
    bugs: [], met: false, pals: {}, boss: '', swapDay: '', guard: null, police: 0, loot: 0, barn: {}, goods: {}, made: {}, ranch: D.emptyRanch(), meadow: D.emptyMeadow(), feed: { gift: false }, home: D.emptyHome(), event: {}, season: { w: 0, n: 0, got: {}, due: {} }, quest: { n: 0, on: true, from: 0, took: '' }, orders: [], orderId: 0, day: '', sent: 0, gift: false, rainUntil: 0,
    own: { hat0: 0, shirt0: 0 }, on: { hat: 0, shirt: 0, shoes: 0, pet: 0, neck: 0 },
    pity: { egg: { a: 0, ss: 0 }, box: { a: 0, ss: 0 } }, freeDay: '', seed: 0, pulls: { egg: 0, box: 0 },
    total: { harvest: 0, orders: 0, draws: 0, earned: 0 }, set: { sound: true, buzz: true, music: true }
  };
  newDay(s, now);
  s.orders = [{ id: ++s.orderId, who: 'a', say: 0, need: [{ k: 'bung', n: 3 }], pay: 40, xp: 10 }];
  while (s.orders.length < 3) s.orders.push(makeOrder(s, rnd));
  s.seed = Math.floor(rnd() * 2 ** 32); // ตัวตั้งต้นของผลสุ่มทั้งหมดในเซฟนี้
  return s;
}

// ---------- ค่าพลังจากชุดและสัตว์เลี้ยง ----------
export const statOf = (slot, r) => D.SLOTS[slot].stat || D.SLOTS[slot].stats[r];
export const powerOf = (slot, r, star) => { const v = statOf(slot, r) === 'all' ? D.ALL_PLUS : D.PLUS[D.rankOf(r)]; return (slot === 'pet' && r >= D.SLY ? Math.ceil(v / 2) : v) + (star || 0); }; // สัตว์สายแสบช่วยงานฟาร์มได้ครึ่งเดียว
export function power(s) {
  const sum = { grow: 0, sell: 0, luck: 0, seed: 0 };
  for (const slot of D.SLOT_KEYS) {
    const r = s.on[slot] - 1;
    if (r < 0 || (slot === 'neck' && !s.on.pet)) continue; // เครื่องประดับอยู่บนตัวสัตว์เลี้ยง
    const st = statOf(slot, r);
    const v = powerOf(slot, r, s.own[slot + r]);
    if (st === 'all') for (const q in sum) sum[q] += v;
    else sum[st] += v;
  }
  return sum;
}

// ---------- เวลาและการเติบโต ----------
export const isWet = (s, p) => p.wet || p.lv === 4 || rainy(s);
export function speedOf(s, p) {
  const learn = s.tut < 3 && isWet(s, p) ? 4 : 1; // รอบสอนเล่นโตเร็วเป็นพิเศษ แต่ต้องรดน้ำก่อน จะได้เห็นว่ารดแล้วต่างกัน
  return (isWet(s, p) ? 1 : 0.5) * (1 + power(s).grow / 100) * (p.lv >= 2 ? 1.15 : 1) * (p.bug ? D.PRANK.slow : 1) * (p.k && inSeason(s.at, p.k) ? 1 + D.SEASON.grow / 100 : 1) * learn;
}
// โตเร็วขึ้นจากอะไรบ้าง (%) ใช้บอกคนเล่น all = รวมทุกอย่างคูณกัน ไม่นับดินแห้งกับแมลง
export function boostOf(s, p) {
  const soil = p.lv >= 2 ? 15 : 0, gear = power(s).grow, season = p.k && inSeason(s.at, p.k) ? D.SEASON.grow : 0;
  return { soil, gear, season, all: Math.round(((1 + soil / 100) * (1 + gear / 100) * (1 + season / 100) - 1) * 100) };
}
export const isRipe = (p) => !!p.k && p.done >= D.CROPS[p.k].time;
export function leftOf(s, p) { // วินาทีที่เหลือ ถ้าโตข้ามวันเปลี่ยนฤดูให้คิดทีละฤดู เหมือนที่ advance เดินจริง
  if (!p.k) return 0;
  let need = D.CROPS[p.k].time - p.done, sum = 0, at = s.at, q = p, v = speedOf(s, p);
  while (need > 0) {
    const end = seasonEnd(at), room = (end - at) / 1000;
    if (need / v <= room) return sum + need / v;
    need -= room * v; sum += room;
    if (seasonAt(at).k === 'rain') q = { ...q, wet: true };
    at = end; v = speedOf({ ...s, at }, q);
  }
  return sum;
}
export const stageOf = (p) => { const t = p.done / D.CROPS[p.k].time; return t >= 1 ? 3 : t >= 0.4 ? 2 : 1; };

function grow(s, dt, job) {
  herd(s, dt, job);
  for (const p of s.plots) if (p.k && !isRipe(p)) { const t = D.CROPS[p.k].time; p.done += dt * speedOf(s, p); if (p.done > t - 1e-6) p.done = t; }
}
// คืน ripe = แปลงที่เพิ่งโต, away = วินาทีที่ผ่านไป, picked = สิ่งที่คนสวนเก็บให้, ups = เลเวลที่ขึ้นจากงานคนสวน
export function advance(s, now, rnd = Math.random) {
  const away = Math.max(0, now - s.at) / 1000, before = s.plots.filter(isRipe).length, had = readyOf(s), job = { picked: [], ups: [], wage: 0, bugs: 0, pen: penJob() };
  s.run += away; // เวลาในเกมสะสม ใช้เทียบกับเวลาเซิร์ฟเวอร์ตอนจัดอันดับ
  while (s.at < now) { // ข้ามฤดูระหว่างปิดเกม: เดินทีละฤดู ผักโตตามฤดูที่เป็นอยู่จริง
    const end = seasonEnd(s.at), wetSeason = seasonAt(s.at).k === 'rain', to = Math.min(now, end);
    if (helperBusy(s)) work(s, to, job, rnd);
    grow(s, Math.max(0, to - s.at) / 1000, job);
    if (to === end && wetSeason) s.plots.forEach((p) => { if (p.k) p.wet = true; }); // หมดฝนแล้ว ผักที่ปลูกไว้ยังชุ่มจนกว่าจะเก็บ
    s.at = to;
  }
  s.at = now; // นาฬิกาถูกปรับถอยหลังก็แค่ไม่โตเพิ่ม
  settle(s);
  newDay(s, now, job);
  questDay(s);
  return { ripe: Math.max(0, s.plots.filter(isRipe).length - before), eggs: Math.max(0, readyOf(s) - had), away, ...job };
}
const dayNo = (key) => { const [y, m, d] = String(key).split('-'); return Date.UTC(y, m - 1, d) / 86400000 || 0; };
function newDay(s, now, job) {
  const d = dayKey(now);
  if (s.day === d) return;
  const back = dayNo(s.day) - dayNo(d); // วันที่ถอยหลังไม่ได้ของรายวันเพิ่ม
  if (back === 1) return; // ถอยวันเดียว (ข้ามเขตเวลาหรือเลื่อนนาฬิกา) ของวันนั้นให้ไปแล้ว ได้ใหม่เมื่อเลยวันนั้น
  if (back > 1) { for (const k of ['freeDay', 'swapDay', 'boss']) if (s[k] === s.day) s[k] = d; if (s.home.free === s.day) s.home.free = d; s.day = d; return; } // นาฬิกาเคยล้ำไปไกลแล้วถูกแก้กลับ พรุ่งนี้ได้ตามปกติ ไม่ถูกล็อกยาว
  s.day = d; s.sent = 0; s.today = {}; s.gift = false; s.bought = {};
  if (s.ranch) overnight(s, job);
}

// ---------- เลเวล ----------
export function gainXp(s, n) {
  const ups = [];
  s.xp += n;
  while (s.xp >= D.xpNeed(s.level)) {
    s.xp -= D.xpNeed(s.level);
    s.level++;
    const coins = 20 + s.level * 15;
    s.coins += coins;
    const item = s.level % 2 ? 'fert' : 'can';
    s.items[item] = (s.items[item] || 0) + 1;
    ups.push({ level: s.level, coins, item, crop: D.CROP_KEYS.find((k) => D.CROPS[k].lv === s.level) || null });
  }
  return ups;
}
export const unlocked = (s) => D.CROP_KEYS.filter((k) => D.CROPS[k].lv <= s.level);

// ---------- แปลง ----------
export function plant(s, i, k) {
  const p = s.plots[i];
  if (!p) return no('locked');
  if (p.k) return no('busy');
  if (!D.CROPS[k] || D.CROPS[k].lv > s.level) return no('level');
  let paid = 0;
  if (!s.seeds[k]) { // เมล็ดหมด ซื้อให้ทันทีถ้าเหรียญพอ
    if (s.coins < D.CROPS[k].cost) return no('coins', { need: D.CROPS[k].cost });
    paid = D.CROPS[k].cost;
    s.coins -= paid;
  } else s.seeds[k]--;
  const wet = isWet(s, p) || s.at < s.rainUntil;
  Object.assign(p, { k, done: 0, wet, fed: false, x2: false });
  return yes({ paid, wet });
}
export function water(s, i) {
  const p = s.plots[i];
  if (!p) return no('locked');
  if (isWet(s, p)) return no('wet');
  p.wet = true;
  return yes();
}
export function harvest(s, i, rnd = Math.random) {
  const p = s.plots[i];
  if (!p || !isRipe(p)) return no('raw');
  if (p.bug) return no('bug');
  const c = D.CROPS[p.k], k = p.k, pw = power(s);
  const lucky = rnd() * 100 < pw.luck;
  const back = rnd() * 100 < pw.seed;
  const n = (p.x2 ? 2 : 1) * (lucky ? 2 : 1);
  s.basket[k] = (s.basket[k] || 0) + n;
  const was = masterOf(s, k);
  s.grown[k] = (s.grown[k] || 0) + n;
  s.today[k] = (s.today[k] || 0) + n;
  const star = masterOf(s, k) > was ? masterOf(s, k) : 0;
  if (back) s.seeds[k] = (s.seeds[k] || 0) + 1;
  s.total.harvest += n;
  if (inSeason(s.at, k)) { const w = seasonWeek(s.at); if (s.season.w !== w) { s.season.w = w; s.season.n = 0; } s.season.n += n; const q = seasonAt(s.at); if (s.season.n >= q.goal && !hasHome(s, q.item)) s.season.due[q.item] = 1; }
  // แปลงยกขอบขายได้เพิ่ม: เก็บเป็นเหรียญโบนัสทันที
  const extra = p.lv >= 3 ? Math.round(c.sell * n * 0.2) : 0;
  s.coins += extra; s.total.earned += extra;
  Object.assign(p, emptyPlot(p.lv), { wet: p.lv === 4 || s.at < s.rainUntil });
  return yes({ k, n, lucky, back, extra, star, ups: gainXp(s, c.xp * (n > 1 ? n : 1)) });
}
// ---------- โดนเพื่อนแกล้ง ----------
// แมลงรออยู่ใน s.bugs แล้วลงแปลงที่มีผักทีละแปลง ไม่มีผักก็รอไปก่อน คืนจำนวนที่ลงได้
export function landBugs(s, rnd = Math.random) {
  let n = 0;
  while (s.bugs.length) {
    const free = s.plots.filter((p) => p.k && !p.bug), young = free.filter((p) => !isRipe(p));
    if (!free.length) break;
    pick(young.length ? young : free, rnd).bug = s.bugs.shift();
    n++;
  }
  return n;
}
export function prank(s, k, from, rnd = Math.random) {
  const q = Object.hasOwn(D.PRANKS, k) && D.PRANKS[k];
  if (!q) return no('none');
  if (q.bugs) { for (let i = 0; i < q.bugs && s.bugs.length < 18; i++) s.bugs.push({ k, from }); landBugs(s, rnd); return yes(); }
  if (k === 'drought') {
    if (s.at < s.rainUntil || rainy(s)) return yes({ safe: true }); // สปริงเกลอร์ที่เปิดอยู่และฤดูฝนกันภัยแล้งได้
    s.plots.forEach((p) => { p.wet = p.lv === 4; });
    return yes();
  }
  s.plots.forEach((p) => { if (p.k && !isRipe(p)) p.done *= 1 - q.back; p.wet = true; });
  return yes();
}
// ---------- ยาม ตำรวจ และขโมย ----------
export const guardOn = (s) => !!s.guard && s.at < s.guard.until;
export const policeOn = (s) => s.at < s.police;
export function hireGuard(s, k) {
  const q = D.GUARDS[k];
  if (!q) return no('none');
  if (guardOn(s) && s.guard.k >= k) return no('onduty'); // เปลี่ยนเป็นคนที่เก่งกว่าได้
  if (s.coins < q.cost) return no('coins', { need: q.cost });
  s.coins -= q.cost;
  s.guard = { k: +k, until: s.at + D.DUTY * 1000 };
  return yes({ name: q.name });
}
export function hirePolice(s) {
  if (policeOn(s)) return no('onduty');
  if (s.coins < D.POLICE.cost) return no('coins', { need: D.POLICE.cost });
  s.coins -= D.POLICE.cost;
  s.police = s.at + D.DUTY * 1000;
  return yes();
}
export const suited = (s) => s.on.hat > D.SLY && s.on.hat === s.on.shirt; // หมวกกับชุดสายแสบเข้าคู่
export const stealPct = (s, r = s.on.pet - 1) => (r < 0 ? 0 : Math.min(D.STEAL.most, D.STEAL.pct[r] + (s.own['pet' + r] || 0) + (suited(s) ? D.STEAL.suit : 0)));
// เหรียญจากขโมยหรือค่าปรับ ไม่นับเป็นเงินที่หาได้ อันดับจึงไม่ขยับ
export function loot(s, n) { const q = Math.max(0, Math.floor(+n) || 0); s.coins += q; s.loot += q; return q; }
export function payFine(s, n) { const q = Math.min(s.coins, Math.max(0, Math.floor(+n) || 0)); s.coins -= q; return q; }
// เรื่องที่เกิดในสวนจาก farm_news: w = { kind, state: hit | block | caught | miss, fine, veg, n }
export function happen(s, w, from, rnd = Math.random) {
  if (w.state === 'caught') return yes({ got: loot(s, w.fine) });
  if (w.state !== 'hit') return yes();
  if (w.kind !== 'steal') return prank(s, w.kind, from, rnd);
  const lost = Object.hasOwn(D.CROPS, w.veg) ? Math.min(s.basket[w.veg] || 0, D.STEAL.take + Math.max(...D.STEAL.extra), Math.max(0, Math.floor(+w.n) || 0)) : 0; // ขายไปก่อนรู้ตัวก็ไม่เสียเพิ่ม
  if (lost) s.basket[w.veg] -= lost;
  return yes({ lost });
}
export function catchBug(s, i) {
  const p = s.plots[i];
  if (!p || !p.bug) return no('none');
  const bug = p.bug;
  p.bug = null;
  s.items.fert = (s.items.fert || 0) + 1;
  return yes(bug);
}
export function openPlot(s) {
  const n = s.plots.length + 1;
  if (n > D.HOUSES[s.house - 1].plots) return no(s.house < 4 ? 'house' : 'full');
  const cost = D.plotCost(n);
  if (s.coins < cost) return no('coins', { need: cost });
  s.coins -= cost;
  s.plots.push({ ...emptyPlot(), wet: s.at < s.rainUntil });
  return yes({ cost });
}
export function upgradePlot(s, i) {
  const p = s.plots[i];
  if (!p) return no('locked');
  if (p.lv >= 4) return no('max');
  const cost = D.SOILS[p.lv].cost;
  if (s.coins < cost) return no('coins', { need: cost });
  s.coins -= cost;
  p.lv++;
  if (p.lv === 4) p.wet = true;
  return yes({ cost, lv: p.lv });
}
export function upgradeHouse(s) {
  const next = D.HOUSES[houseLv(s)];
  if (!next) return no('max');
  if (s.coins < next.cost) return no('coins', { need: next.cost });
  s.coins -= next.cost;
  if (s.house < D.BASE_HOUSE) s.house++; else s.home.up++;
  return yes({ cost: next.cost });
}
export const houseLv = (s) => s.house + s.home.up; // ขั้นบ้านจริง 1-6
export const hasHome = (s, k) => s.home.own[k] !== undefined;
export const giving = (s, e) => s.at >= D.EVENTS[e].from && s.at < D.EVENTS[e].to && !hasHome(s, D.EVENTS[e].item); // อยู่ในช่วงแจกและยังไม่ได้รับ
export const roofOf = (s) => (houseLv(s) > 1 ? s.home.roof : 0); // กระท่อมมุงจาก ทาสีไม่ได้
export const yardOf = (s) => D.YARD.filter((k) => s.home.own[k]);
export const lookOf = (s) => ({ ...s.on, suit: s.home.suit }); // ชุดที่คนอื่นเห็น: ชุดแฟชั่นสวมทับหมวกกับเสื้อ ค่าพลังยังมาจากชุดข้างใน
// ซื้อของแต่งบ้าน สีหลังคา หรือชุดแฟชั่น ซื้อแล้วใช้ทันที
export function buyHome(s, k) {
  const q = D.HOME_KEYS.includes(k) && D.HOME[k];
  if (!q) return no('none');
  if (hasHome(s, k)) return no('max');
  if (q.season !== undefined || (q.event && !giving(s, q.event))) return no('none');
  if (s.coins < q.cost) return no('coins', { need: q.cost });
  s.coins -= q.cost;
  s.home.own[k] = 1;
  if (q.event) s.event[q.event] = 1;
  if (q.kind !== 'yard') s.home[q.kind] = +k.slice(-1);
  return yes({ cost: q.cost });
}
// แตะของที่มีแล้ว: ใช้หรือเก็บ คืน on = ตอนนี้ใช้อยู่ไหม
export function useHome(s, k) {
  if (!D.HOME_KEYS.includes(k) || !hasHome(s, k)) return no('none');
  const { kind } = D.HOME[k], i = +k.slice(-1);
  if (kind === 'yard') s.home.own[k] = s.home.own[k] ? 0 : 1; else s.home[kind] = s.home[kind] === i ? 0 : i;
  return yes({ on: kind === 'yard' ? !!s.home.own[k] : s.home[kind] === i });
}

// ---------- ร้านค้า ----------
export const masterOf = (s, k) => D.MASTER[k].filter((q) => (s.grown[k] || 0) >= q).length;
export const priceOf = (s, k, n = 1) => Math.round(D.CROPS[k].sell * n * (1 + (power(s).sell + masterOf(s, k) * D.MASTER_PLUS) / 100));
export function buySeed(s, k, n = 1) {
  const c = D.CROPS[k];
  if (!c || c.lv > s.level) return no('level');
  if (s.coins < c.cost * n) return no('coins', { need: c.cost * n });
  s.coins -= c.cost * n;
  s.seeds[k] = (s.seeds[k] || 0) + n;
  return yes({ cost: c.cost * n });
}
export function sellVeg(s, k, n = 1) {
  const have = s.basket[k] || 0;
  if (have < n || n < 1) return no('none');
  const got = priceOf(s, k, n);
  s.basket[k] = have - n;
  s.coins += got; s.total.earned += got;
  return yes({ got });
}
const boxOf = (s, k) => (D.STUFF[k].beast ? s.goods : s.basket);
export const haveOf = (s, k) => boxOf(s, k)[k] || 0; // ผักในตะกร้า หรือของจากคอก
// ขายทั้งหมด โดยเก็บผักที่ออเดอร์ปัจจุบันต้องใช้ไว้
export function spare(s, k) {
  const need = s.orders.reduce((a, o) => a + (o.need.find((q) => q.k === k) || { n: 0 }).n, 0);
  return Math.max(0, haveOf(s, k) - need);
}
export function sellSpare(s) {
  let got = 0, n = 0;
  for (const k of D.CROP_KEYS) { const q = spare(s, k); if (q) { got += sellVeg(s, k, q).got; n += q; } }
  for (const k of D.HERD) { const q = spare(s, k), z = s.meadow.gold[k] || 0; if (q) { got += sellGood(s, k, q).got; n += q; } if (z) { got += sellGold(s, k, z).got; n += z; } }
  return n ? yes({ got, n }) : no('none');
}

// ---------- คอกสัตว์ ----------
// s.barn[k][i] = { fed, done } ส่วนที่เพิ่มใน 0.15 อยู่ที่ s.ranch[k][i] ตำแหน่งเดียวกัน เพราะเกมรุ่นเก่าพกช่องที่ไม่รู้จักต่อไปทั้งก้อน แต่ตัดของในคอกที่เกิน 3 ตัว
// hung = วินาทีที่หิว, sick, left = วินาทีที่เหลือก่อนตาย (0 = ยังไม่มีใครเห็น ยังไม่นับ), baby = วินาทีก่อนโต, born = เกิดในคอก
export const freshExtra = (more) => ({ hung: 0, sick: false, left: 0, baby: 0, born: false, ...more });
export const extra = (s, k, i) => { const list = s.ranch[k] || (s.ranch[k] = []); while (list.length <= i) list.push(freshExtra()); return list[i]; };
const BLANK = Object.freeze(freshExtra());
export const peek = (s, k, i) => (s.ranch[k] && s.ranch[k][i]) || BLANK; // อ่านอย่างเดียว
export const penOf = (s, k) => D.PEN + (s.ranch.size[k] || 0);
export const mood = (s, k, i) => { const a = s.barn[k] && s.barn[k][i]; return !a ? 'none' : peek(s, k, i).baby > 0 ? 'baby' : peek(s, k, i).sick ? 'sick' : !a.fed ? 'hungry' : a.done >= D.ANIMALS[k].time ? 'ready' : 'grow'; };
const each = (s, m) => D.HERD.flatMap((k) => (s.barn[k] || []).map((_, i) => [k, i]).filter(([, i]) => mood(s, k, i) === m));
export const readyOf = (s) => each(s, 'ready').length;
export const hungryOf = (s) => each(s, 'hungry').length;
export const penLeft = (s, k, i) => Math.max(0, D.ANIMALS[k].time - s.barn[k][i].done);
export function adopt(s, k) {
  const q = D.HERD.includes(k) && D.ANIMALS[k], pen = s.barn[k] || [];
  if (!q || q.lv > s.level) return no('level');
  if (pen.length >= penOf(s, k)) return no('pen');
  if (s.coins < q.cost) return no('coins', { need: q.cost });
  s.coins -= q.cost;
  join(s, k);
  return yes({ cost: q.cost, gift: giveFeed(s) });
}
// ---------- อาหารสัตว์ ----------
// s.feed = { mash, hay, gift } ถุงที่อยู่ในราง เกมรุ่นเก่าพกช่องนี้ต่อไปเฉย ๆ
export const troughOf = (s, f) => s.feed[f] || 0;
export const canCook = (s, f, all = false) => Math.max(0, Math.min(Math.floor((D.FEED_MAX - troughOf(s, f)) / D.FEEDS[f].out), ...Object.entries(D.FEEDS[f].need).map(([k, n]) => Math.floor((all ? s.basket[k] || 0 : spare(s, k)) / n)))); // ทำได้อีกกี่ชุด ไม่แตะผักที่ลูกค้าสั่ง ยกเว้นคนเล่นเลือกเอง (all)
export function cook(s, f, c = 1, all = false) {
  const q = Object.hasOwn(D.FEEDS, f) && D.FEEDS[f];
  if (!q || !(c >= 1) || c % 1) return no('none');
  if (troughOf(s, f) + q.out * c > D.FEED_MAX) return no('trough');
  if (canCook(s, f, all) < c) return no('greens', { f, held: canCook(s, f, true) >= c });
  for (const [k, n] of Object.entries(q.need)) s.basket[k] -= n * c;
  s.feed[f] = troughOf(s, f) + q.out * c;
  return yes({ f, n: q.out * c });
}
// ชุดที่ต้องทำเพิ่มให้ตัวนี้อิ่ม 0 = ในรางพอแล้ว
export const shortOf = (s, k) => Math.max(0, Math.ceil((D.ANIMALS[k].bags - troughOf(s, D.ANIMALS[k].food)) / D.FEEDS[D.ANIMALS[k].food].out));
export const canFeed = (s, k, all) => shortOf(s, k) <= canCook(s, D.ANIMALS[k].food, all);
// หนึ่งรอบของทั้งคอกใช้กี่ถุง
export const mealOf = (s, f) => D.HERD.reduce((a, k) => a + (D.ANIMALS[k].food === f ? (s.barn[k] || []).length * D.ANIMALS[k].bags : 0), 0);
export function giveFeed(s) { // แจกครั้งเดียวต่อฟาร์ม
  if (s.feed.gift || !herdOf(s).length) return false;
  s.feed.gift = true;
  for (const f of D.FEED_KEYS) s.feed[f] = Math.min(D.FEED_MAX, troughOf(s, f) + mealOf(s, f) * D.FEED_GIFT);
  return true;
}
export function feed(s, k, i) {
  const q = D.ANIMALS[k], m = mood(s, k, i);
  if (m === 'none') return no('none');
  if (m === 'sick') return no('sick');
  if (m !== 'hungry') return no('fedup');
  if (troughOf(s, q.food) < q.bags) return no('food', { f: q.food, need: q.bags - troughOf(s, q.food) });
  s.feed[q.food] -= q.bags;
  eaten(s, k, i);
  return yes({ f: q.food, n: q.bags });
}
export function cookFeed(s, k, i, all = false) { // ทำเท่าที่ขาดแล้วให้กินเลย
  if (mood(s, k, i) !== 'hungry') return feed(s, k, i);
  const c = shortOf(s, k), r = c ? cook(s, D.ANIMALS[k].food, c, all) : yes();
  return r.ok ? feed(s, k, i) : r;
}
export function take(s, k, i) {
  if (mood(s, k, i) !== 'ready') return no('none');
  Object.assign(s.barn[k][i], { fed: false, done: 0 });
  s.made[k] = (s.made[k] || 0) + 1;
  const p = pal(s, k, i), M = s.meadow, gold = pullRnd(s.seed, 'gold' + k, s.made[k])() * 100 < loveOf(p) * D.LOVE.gold;
  p.l = Math.min(LOVE_MOST, p.l + D.LOVE.take);
  if (gold) { M.gold[k] = (M.gold[k] || 0) + 1; M.shine[k] = (M.shine[k] || 0) + 1; } else s.goods[k] = (s.goods[k] || 0) + 1;
  return yes({ gold, ate: feed(s, k, i).ok, xp: D.ANIMALS[k].xp, ups: gainXp(s, D.ANIMALS[k].xp) }); // มีอาหารในรางก็กินมื้อต่อไปเลย
}
// ให้อาหารทั้งคอก รางก่อน หมดแล้วทำเพิ่มจากผักที่ลูกค้าไม่ได้สั่ง แล้วค่อยใช้อาหารเม็ด more = ถุงที่ยังขาดของตัวที่ยังหิว
export function feedAll(s) {
  let n = 0; const more = {};
  for (const [k, i] of each(s, 'hungry')) { const q = D.ANIMALS[k]; if (cookFeed(s, k, i).ok || feedPellet(s, k, i).ok) n++; else more[q.food] = (more[q.food] || 0) + q.bags; }
  for (const f in more) more[f] = Math.max(1, more[f] - troughOf(s, f));
  const left = Object.keys(more).length ? { more } : {};
  return n ? yes({ n, ...left }) : no(left.more ? 'food' : 'fedup', left);
}
export function takeAll(s) {
  const got = {}, ups = []; let gold = 0, ate = 0;
  for (const [k, i] of each(s, 'ready')) { const r = take(s, k, i); ups.push(...r.ups); if (r.gold) gold++; if (r.ate) ate++; got[k] = (got[k] || 0) + 1; }
  return Object.keys(got).length ? yes({ got, ups, gold, ate }) : no('unripe');
}
export const goodPrice = (s, k, n = 1, gold = false) => Math.round(D.ANIMALS[k].sell * (gold ? D.LOVE.worth : 1) * n * (1 + power(s).sell / 100)); // ชุดขายดีมีผลเหมือนผัก
export function sellGood(s, k, n = 1) {
  const have = s.goods[k] || 0;
  if (!D.HERD.includes(k) || n < 1 || have < n) return no('none');
  const got = goodPrice(s, k, n);
  s.goods[k] = have - n;
  s.coins += got; s.total.earned += got;
  return yes({ got });
}

export function sellGold(s, k, n = 1) {
  const have = s.meadow.gold[k] || 0;
  if (!D.HERD.includes(k) || n < 1 || have < n) return no('none');
  const got = goodPrice(s, k, n, true);
  s.meadow.gold[k] = have - n;
  s.coins += got; s.total.earned += got;
  return yes({ got });
}
// ---------- ชื่อ หัวใจ และสี ----------
// s.meadow.pals[k][i] = { n: ชื่อ, l: แต้มผูกพัน, d: วันที่ลูบล่าสุด, c: สี } ตำแหน่งเดียวกับ barn แยกก้อนไว้เพราะเกมรุ่นเก่าพกช่องที่ไม่รู้จักต่อไปเฉพาะชั้นนอกสุด
const LOVE_MOST = D.LOVE.steps.at(-1);
export const newPal = (more) => ({ n: '', l: 0, d: 0, c: 0, ...more });
const pal = (s, k, i) => { const list = s.meadow.pals[k] || (s.meadow.pals[k] = []); while (list.length <= i) list.push(newPal()); return list[i]; };
const PLAIN = Object.freeze(newPal());
export const palOf = (s, k, i) => (s.meadow.pals[k] && s.meadow.pals[k][i]) || PLAIN; // อ่านอย่างเดียว
export const loveOf = (p) => D.LOVE.steps.filter((q) => p.l >= q).length;
export const petted = (s, k, i) => palOf(s, k, i).d === dayNo(s.day);
export const callOf = (s, k, i) => palOf(s, k, i).n || (peek(s, k, i).baby > 0 ? D.ANIMALS[k].baby : D.ANIMALS[k].name);
export function petIt(s, k, i) { // ลูบหัว วันละครั้งต่อตัว
  if (mood(s, k, i) === 'none') return no('none');
  if (petted(s, k, i)) return no('petted');
  const p = pal(s, k, i), was = loveOf(p);
  p.d = dayNo(s.day); p.l = Math.min(LOVE_MOST, p.l + D.LOVE.pet);
  return yes({ hearts: loveOf(p), up: loveOf(p) > was });
}
export const cleanName = (t) => String(t || '').replace(/[^A-Za-z0-9\u0E00-\u0E7F ]/g, '').replace(/\s+/g, ' ').trim().slice(0, D.LOVE.name);
export function nameIt(s, k, i, t) {
  if (mood(s, k, i) === 'none') return no('none');
  const name = cleanName(t);
  if (!/[A-Za-z0-9\u0E01-\u0E2E]/.test(name) && String(t || '').trim()) return no('name'); // มีแต่อีโมจิหรือวรรณยุกต์ ชื่อเดิมยังอยู่
  pal(s, k, i).n = name;
  return yes({ n: name });
}
export function fitPals(s) { // ให้จำนวนตรงกับ barn เสมอ
  const P = s.meadow.pals;
  for (const k of D.HERD) { const n = (s.barn[k] || []).length; if (!n) delete P[k]; else { pal(s, k, n - 1); P[k].length = n; } }
}
export const coatsSeen = (s) => D.HERD.flatMap((k) => [1, 2].map((c) => k + c)).filter((q) => s.meadow.seen[q]).length;

export const herdOf = (s) => D.HERD.flatMap((k) => (s.barn[k] || []).map((_, i) => [k, i]));
const has = (s, m) => herdOf(s).filter(([k, i]) => mood(s, k, i) === m).length;
export const sickOf = (s) => has(s, 'sick');
export const babyOf = (s) => has(s, 'baby');
function join(s, k, more, c = 0) { const i = (s.barn[k] = s.barn[k] || []).push({ fed: false, done: 0 }) - 1; extra(s, k, i); s.ranch[k][i] = freshExtra(more); pal(s, k, i); s.meadow.pals[k][i] = newPal({ c }); if (c) s.meadow.seen[k + c] = 1; }
function leave(s, k, i) { extra(s, k, i); pal(s, k, i); s.barn[k].splice(i, 1); s.ranch[k].splice(i, 1); s.meadow.pals[k].splice(i, 1); if (!s.barn[k].length) { delete s.barn[k]; delete s.ranch[k]; delete s.meadow.pals[k]; s.orders.forEach((o, j) => { if (o.need.some((q) => q.k === k) && !canSend(s, o)) swapOrder(s, j); }); } } // ตัวสุดท้ายไปแล้ว ใบที่รอของชนิดนั้นไม่มีทางครบ เปลี่ยนใบให้
function eaten(s, k, i) { Object.assign(s.barn[k][i], { fed: true, done: 0 }); extra(s, k, i).hung = 0; }
const heal = (e) => Object.assign(e, { sick: false, left: 0, hung: 0 });
export const roomCost = (s, k) => D.ANIMALS[k].room[s.ranch.size[k] || 0];
export function widen(s, k) { // ขยายคอกทีละ 1 ตัว
  const q = D.HERD.includes(k) && D.ANIMALS[k];
  if (!q || q.lv > s.level) return no('level');
  if (penOf(s, k) >= D.PEN_MAX) return no('widest');
  const cost = roomCost(s, k);
  if (s.coins < cost) return no('coins', { need: cost });
  s.coins -= cost;
  s.ranch.size[k] = (s.ranch.size[k] || 0) + 1;
  return yes({ cost });
}
export function buyCare(s, k) {
  const q = Object.hasOwn(D.CARE, k) && D.CARE[k];
  if (!q) return no('none');
  if (s.level < D.PEN_LV) return no('level');
  if ((s.ranch.bag[k] || 0) >= 2000) return no('plenty');
  if (s.coins < q.cost) return no('coins', { need: q.cost });
  s.coins -= q.cost;
  s.ranch.bag[k] = (s.ranch.bag[k] || 0) + 1;
  return yes({ cost: q.cost });
}
export function feedPellet(s, k, i) {
  const m = mood(s, k, i);
  if (m !== 'hungry') return no(m === 'none' ? 'none' : m === 'sick' ? 'sick' : 'fedup');
  const need = D.ANIMALS[k].pellet;
  if ((s.ranch.bag.pellet || 0) < need) return no('pellet');
  s.ranch.bag.pellet -= need;
  eaten(s, k, i);
  return yes();
}
export function cure(s, k, i) {
  if (mood(s, k, i) !== 'sick') return no('well');
  if (!s.ranch.bag.med) return no('med');
  s.ranch.bag.med--;
  heal(extra(s, k, i));
  return yes();
}
export const vitaOn = (s) => s.at < s.ranch.vita;
export function vitamin(s) {
  if (!herdOf(s).length) return no('noherd');
  if (vitaOn(s)) return no('vita');
  if (!s.ranch.bag.vita) return no('none');
  s.ranch.bag.vita--;
  s.ranch.vita = s.at + D.RANCH.vita * 1000;
  return yes();
}
export const worth = (s, k, i) => Math.round(D.ANIMALS[k].cost * (peek(s, k, i).born ? D.RANCH.saleBorn : D.RANCH.sale));
export function sellAnimal(s, k, i) { // ไม่นับเป็นเงินที่หาได้ อันดับจึงไม่ขยับ
  const m = mood(s, k, i);
  if (m === 'none') return no('none');
  if (m === 'sick' || m === 'baby' || m === 'ready') return no(m === 'ready' ? 'first' : m);
  const got = worth(s, k, i), born = extra(s, k, i).born;
  leave(s, k, i);
  s.coins += got;
  if (born) s.ranch.sold += got;
  return yes({ got });
}
// ---------- หมอสัตว์และคนเลี้ยงสัตว์ ----------
export const vetOn = (s) => s.at < s.ranch.vet;
export const vetCost = (s) => Math.max(D.VET.least, herdOf(s).reduce((a, [k]) => a + D.ANIMALS[k].vet, 0));
export function hireVet(s) {
  if (!herdOf(s).length) return no('noherd');
  if (vetOn(s)) return no('onduty');
  const cost = vetCost(s);
  if (s.coins < cost) return no('coins', { need: cost });
  s.coins -= cost;
  s.ranch.vet = s.at + D.DUTY * 1000;
  let n = 0;
  for (const [k, i] of herdOf(s)) if (extra(s, k, i).sick) { heal(extra(s, k, i)); n++; }
  return yes({ cost, n });
}
export const keeperOn = (s) => !!s.ranch.keep && s.at < s.ranch.keep.until;
export const feeOf = (k) => Math.round(D.ANIMALS[k].sell * D.KEEPER.share);
export function hireKeeper(s) {
  if (!herdOf(s).length) return no('noherd');
  if (keeperOn(s)) return no('onduty');
  s.ranch.keep = { until: s.at + D.DUTY * 1000, got: {}, paid: 0, owe: (s.ranch.keep && s.ranch.keep.owe) || 0 };
  const job = { ups: [], pen: penJob() };
  tendHerd(s, job);
  settle(s);
  return yes(job);
}
const penJob = () => ({ gold: 0, coats: [], got: {}, fed: 0, ill: [], lost: [], died: [], born: [], healed: 0 });
function tendHerd(s, job) { // เก็บของก่อนแล้วให้อาหารจากราง รางหมดทำเพิ่มจากผักที่ลูกค้าไม่ได้สั่ง ผักหมดค่อยใช้อาหารเม็ด
  const h = s.ranch.keep;
  for (const [k, i] of herdOf(s)) {
    if (mood(s, k, i) === 'ready') { const r = take(s, k, i); if (r.gold) job.pen.gold++; if (r.ate) job.pen.fed++; h.got[k] = (h.got[k] || 0) + 1; h.owe += feeOf(k); job.pen.got[k] = (job.pen.got[k] || 0) + 1; job.ups.push(...r.ups); }
    if (mood(s, k, i) === 'hungry' && (cookFeed(s, k, i).ok || feedPellet(s, k, i).ok)) job.pen.fed++;
  }
}
// เดินเวลาคอกทีละเหตุการณ์ (s.at คือต้นช่วง ยังไม่ขยับ)
function herd(s, dt, job = { ups: [], pen: penJob() }) {
  if (!Object.keys(s.barn).length) return;
  const R = D.RANCH, from = s.at, calm = (s.ranch.calm - from) / 1000, vet = (s.ranch.vet - from) / 1000, keep = s.ranch.keep ? (s.ranch.keep.until - from) / 1000 : 0;
  for (let t = 0, guard = 0; guard < 4000; guard++) {
    if (t < keep) tendHerd(s, job);
    const list = herdOf(s);
    if (t >= dt || !list.length) return;
    let step = dt - t;
    for (const e of [calm, vet, keep]) if (e > t) step = Math.min(step, e - t);
    for (const [k, i] of list) {
      const a = s.barn[k][i], x = extra(s, k, i), m = mood(s, k, i);
      if (m === 'baby') step = Math.min(step, x.baby);
      else if (m === 'grow') step = Math.min(step, D.ANIMALS[k].time - a.done);
      else if (m === 'sick' && x.left > 0) step = Math.min(step, x.left);
      else if (m === 'hungry' && x.hung < R.starve) step = Math.min(step, R.starve - x.hung);
    }
    t += step;
    for (const [k, i] of list.reverse()) { // จากท้าย ตัวที่ตายถูกเอาออกแล้วลำดับที่เหลือไม่เลื่อน
      const a = s.barn[k][i], x = extra(s, k, i), m = mood(s, k, i);
      if (m === 'baby') x.baby = Math.max(0, x.baby - step);
      else if (m === 'grow') a.done = Math.min(D.ANIMALS[k].time, a.done + step);
      else if (m === 'sick') { if (x.left > 0 && (x.left -= step) <= 1e-6) { const t = palOf(s, k, i).n; if (t) job.pen.lost.push(t); leave(s, k, i); job.pen.died.push(k); } }
      else if (m === 'hungry') { x.hung = Math.min(R.starve, x.hung + step); if (x.hung >= R.starve && t >= calm) fallIll(s, k, i, t < vet, job); }
    }
  }
}
function fallIll(s, k, i, vet, job) { const x = extra(s, k, i), p = pal(s, k, i); if (vet) { heal(x); job.pen.healed++; return; } x.sick = true; x.left = 0; p.l = Math.max(0, p.l - D.LOVE.ill); job.pen.ill.push(k); }
// เริ่มนับถอยหลังเมื่อคนเล่นเปิดเกมมาเห็นว่าป่วยแล้ว คืนจำนวนที่เพิ่งเห็น
export function seeSick(s) { let n = 0; for (const [k, i] of herdOf(s)) { const x = extra(s, k, i); if (x.sick && !x.left) { x.left = D.RANCH.dying; n++; } } return n; }
// วันละครั้งตอนขึ้นวันใหม่: ป่วยเอง และมีลูก ผลผูกกับเซฟและวัน ย้อนเซฟก็ได้ผลเดิม
function overnight(s, job = { pen: penJob() }) {
  const R = D.RANCH, d = dayNo(s.day), night = d * 864e5 - 7 * 36e5, since = Math.max(0, s.at - night) / 1000; // ตัดสินตามสภาพตอนเที่ยงคืน เปิดเกมสายก็ได้ผลเหมือนเปิดค้างไว้
  if (s.still) return; // ฟาร์มคนอื่นที่เปิดดู ไม่แต่งเรื่องให้เขา
  for (const k of D.HERD) {
    const n = (s.barn[k] || []).length, roll = pullRnd(s.seed, 'pen' + k, d), two = [];
    if (!n) continue;
    const birth = roll() * 100, mild = seasonAt(night).k === 'cool'; // ฤดูหนาวสัตว์ไม่ป่วยเอง (อดอาหารยังป่วย)
    for (let i = 0; i < n; i++) {
      const x = extra(s, k, i), ill = roll() * 100 < R.ill && !mild, m = mood(s, k, i);
      if (m === 'baby' || m === 'sick') continue;
      if (ill && night >= s.ranch.calm && night >= s.ranch.vita) { fallIll(s, k, i, night < s.ranch.vet || vetOn(s), job); if (x.sick) continue; }
      if (s.barn[k][i].fed || x.hung - since < R.full) two.push(i);
    }
    if (two.length >= 2 && n < penOf(s, k) && birth < (night < s.ranch.vita ? R.breedVita : R.breed)) {
      const q = roll() * 100, x = s.meadow.pals[k] && s.meadow.pals[k].some((p) => p.c) ? 2 : 1, c = q < D.COAT_ODDS[1] * x ? 2 : q < (D.COAT_ODDS[0] + D.COAT_ODDS[1]) * x ? 1 : 0;
      join(s, k, { baby: R.grown, born: true }, c); job.pen.born.push(k); if (c) job.pen.coats.push(k + c);
    }
  }
}

// ---------- ออเดอร์ ----------
export const visitors = (s) => Object.keys(D.PEOPLE).filter((w) => (D.PEOPLE[w].lv || 1) <= s.level);
export const heartsOf = (s, w) => D.HEARTS.filter((q) => (s.pals[w] || 0) >= q.n).length;
const growOf = (s) => Math.min(D.ORDER_GROW.most, 1 + Math.max(0, s.level - D.ORDER_GROW.from) * D.ORDER_GROW.step);
export function makeOrder(s, rnd = pullRnd(s.seed, 'order', s.orderId), not = '') { // ผลสุ่มผูกกับเซฟเหมือนตู้สุ่ม ย้อนเซฟแล้วได้ใบเดิม; not = คนที่เพิ่งถูกเปลี่ยนออก ไม่ให้กลับมาทันที
  const used = s.orders.map((o) => o.who), come = visitors(s).filter((w) => !(D.PEOPLE[w].daily && s.boss === s.day));
  const free = come.filter((w) => !used.includes(w)), fresh = free.filter((w) => w !== not);
  const who = pick(fresh.length ? fresh : free.length ? free : come, rnd), p = D.PEOPLE[who];
  if (p.daily) s.boss = s.day;
  const G = D.ORDER_GROW, big = growOf(s), slow = s.orders.filter((o) => o.need.some((q) => !D.STUFF[q.k].beast && D.STUFF[q.k].time >= 3600)).length, busyLong = slow >= (big > G.two ? 2 : 1);
  let list = unlocked(s).filter((k) => !(busyLong && D.CROPS[k].time >= 3600));
  const weight = (k) => { const t = D.CROPS[k].time; return t <= 600 ? 4 : t <= 1800 ? 3 : (t <= 3600 ? 2 : 1) * (1 + (big - 1) * G.dear); }; // เลเวลสูงขึ้น ลูกค้าหันมาสั่งผักแพง
  const bag = (ks) => ks.flatMap((k) => Array(Math.max(1, Math.round(weight(k) * bagOf(k)))).fill(k));
  const inn = seasonAt(s.at).crops, bagOf = (k) => (inn.includes(k) ? D.SEASON.want : 1);
  const need = [];
  const add = () => {
    const ks = list.filter((k) => !need.some((q) => q.k === k)), fond = p.likes ? ks.filter((k) => p.likes.includes(k)) : ks;
    if (!ks.length) return;
    const k = pick(bag(fond.length ? fond : ks), rnd), t = D.CROPS[k].time;
    const [lo, hi] = t <= 120 ? [4, 8] : t <= 600 ? [3, 6] : t <= 3600 ? [2, 4] : [1, 2];
    need.push({ k, n: Math.max(1, Math.round((lo + Math.floor(rnd() * (hi - lo + 1))) * (p.size || 1) * (t >= 1800 ? big : 1))) });
    if (t >= 3600) list = list.filter((q) => D.CROPS[q].time < 3600);
  };
  add();
  if (p.kinds) for (let i = 1; i < p.kinds; i++) add();
  else if (s.level >= 3 && rnd() < 0.4) add();
  const farmed = p.daily || need.length > 2 || s.orders.some((o) => o.need.some((q) => D.STUFF[q.k].beast)) ? [] : D.HERD.filter((k) => (s.barn[k] || []).some((_, i) => !(peek(s, k, i).baby > 0))); // ของจากคอก ขอเฉพาะที่เลี้ยงอยู่ ทีละใบ ต่อท้ายผักเสมอ
  if (farmed.length && rnd() * 100 < D.GOOD_ORDER.pct) { const k = pick(farmed, rnd); need.push({ k, n: Math.min(s.barn[k].length, 1 + Math.floor(rnd() * D.GOOD_ORDER[k])) }); }
  const pay = Math.round((need.reduce((a, q) => a + D.STUFF[q.k].sell * q.n, 0) * (p.bonus || D.ORDER_BONUS) + 5) / 5) * 5;
  const xp = 2 + Math.round(need.reduce((a, q) => a + D.STUFF[q.k].xp * q.n, 0) * 0.5);
  return { id: ++s.orderId, who, say: Math.floor(rnd() * p.say.length), need, pay, xp };
}
function swapOrder(s, i, rnd) {
  const [old] = s.orders.splice(i, 1);
  s.orders.splice(i, 0, makeOrder(s, rnd, old.who));
  return s.orders[i].id;
}
export const canSwap = (s) => s.swapDay !== s.day; // เปลี่ยนใบฟรีวันละครั้ง
export function swapFree(s, id, rnd) {
  const i = s.orders.findIndex((o) => o.id === id);
  if (i < 0 || !canSwap(s)) return no('order');
  s.swapDay = s.day;
  return yes({ id: swapOrder(s, i, rnd) });
}
export const canSend = (s, o) => o.need.every((q) => haveOf(s, q.k) >= q.n);
export const payOf = (s, o) => Math.round(o.pay * (1 + power(s).sell / 100));
export const giftOf = (s) => (seasonAt(s.at).k === 'hot' ? 2 : 1); // ของขวัญส่งครบ 3 ใบ ฤดูร้อนได้ 2 ชิ้น
export function send(s, id, rnd) {
  const i = s.orders.findIndex((o) => o.id === id);
  if (i < 0) return no('none');
  const o = s.orders[i];
  if (!canSend(s, o)) return no('short');
  for (const q of o.need) boxOf(s, q.k)[q.k] -= q.n;
  const got = payOf(s, o);
  s.coins += got; s.total.earned += got; s.total.orders++; s.sent++;
  const ups = gainXp(s, o.xp);
  s.orders.splice(i, 1);
  s.orders.splice(i, 0, makeOrder(s, rnd));
  let gift = null;
  if (s.sent >= D.DAILY_ORDERS && !s.gift) { s.gift = true; gift = randomItem(rnd); s.items[gift] = (s.items[gift] || 0) + giftOf(s); }
  // ของแถมประจำตัวลูกค้า และหัวใจเมื่อส่งให้คนเดิมครบ
  const extra = D.PEOPLE[o.who].gift, thanks = !extra ? null : extra.item ? { item: extra.item, n: 1 } : { seed: o.need[0].k, n: extra.seed };
  if (thanks) { const box = thanks.item ? s.items : s.seeds, k = thanks.item || thanks.seed; box[k] = (box[k] || 0) + thanks.n; }
  s.pals[o.who] = (s.pals[o.who] || 0) + 1;
  const h = D.HEARTS.findIndex((q) => q.n === s.pals[o.who]), heart = h < 0 ? null : { who: o.who, n: h + 1, item: D.HEARTS[h].item };
  if (heart) s.items[heart.item] = (s.items[heart.item] || 0) + 1;
  return yes({ got, xp: o.xp, ups, gift, thanks, heart });
}

// ---------- ไอเทม ----------
export function randomItem(rnd = Math.random) {
  const w = { C: 50, B: 30, A: 14, S: 6 };
  const bag = D.ITEM_KEYS.map((k) => [k, w[D.ITEMS[k].rank]]);
  let x = rnd() * bag.reduce((a, b) => a + b[1], 0);
  for (const [k, v] of bag) if ((x -= v) < 0) return k;
  return bag[0][0];
}
export function buyItem(s, k) {
  const it = D.ITEMS[k];
  if (!it) return no('none');
  if (it.daily && (s.bought[k] || 0) >= it.daily) return no('daily');
  if (s.coins < it.cost) return no('coins', { need: it.cost });
  s.coins -= it.cost;
  s.items[k] = (s.items[k] || 0) + 1;
  if (it.daily) s.bought[k] = (s.bought[k] || 0) + 1;
  return yes({ cost: it.cost });
}
// target = เลขแปลง (ปุ๋ย ยาผักยักษ์) หรือ id ออเดอร์ (กระดิ่ง)
export function useItem(s, k, target, rnd) {
  if (!s.items[k]) return no('none');
  const spend = (more) => { s.items[k]--; return yes(more); };
  if (k === 'fert') {
    const p = s.plots[target];
    if (!p || !p.k || isRipe(p)) return no('grow');
    if (p.fed) return no('fed');
    p.done += (D.CROPS[p.k].time - p.done) / 2;
    p.fed = true;
    return spend();
  }
  if (k === 'giant') {
    const p = s.plots[target];
    if (!p || !p.k) return no('veg');
    if (p.x2) return no('x2');
    p.x2 = true;
    return spend();
  }
  if (k === 'can') {
    const dry = s.plots.filter((p) => !isWet(s, p));
    if (!dry.length) return no('wet');
    dry.forEach((p) => { p.wet = true; });
    return spend({ n: dry.length });
  }
  if (k === 'rain') {
    if (s.at < s.rainUntil) return no('raining');
    s.rainUntil = s.at + D.RAIN_SECONDS * 1000;
    s.plots.forEach((p) => { p.wet = true; });
    return spend();
  }
  if (k === 'bell') {
    const i = s.orders.findIndex((o) => o.id === target);
    if (i < 0) return no('order');
    return spend({ id: swapOrder(s, i, rnd) });
  }
  const c = pick(unlocked(s), rnd || Math.random);
  s.seeds[c] = (s.seeds[c] || 0) + 3;
  return spend({ k: c, n: 3 });
}

// ---------- แต่งตัว ----------
export function wear(s, slot, r) {
  if (s.own[slot + r] === undefined) return no('locked');
  if (slot === 'neck' && !s.on.pet) return no('nopet');
  const off = s.on[slot] === r + 1;
  s.on[slot] = off ? 0 : r + 1;
  if (slot === 'hat' || slot === 'shirt') s.home.suit = 0; // เปลี่ยนชุดข้างในแล้วต้องเห็นผล
  const neck = off && slot === 'pet' && s.on.neck > 0;
  if (neck) s.on.neck = 0; // ถอดสัตว์เลี้ยง เครื่องประดับหลุดด้วย ไม่ให้ค่าพลังค้าง
  return yes({ off, neck });
}
// ใส่ชิ้นที่ค่าสูงสุดของทุกช่อง
export function wearBest(s) {
  for (const slot of D.SLOT_KEYS) {
    const have = D.SLOTS[slot].names.map((_, r) => r).filter((r) => s.own[slot + r] !== undefined).sort((a, b) => (b === s.on[slot] - 1) - (a === s.on[slot] - 1)); // ค่าเท่ากันใส่ชิ้นเดิมไว้
    if (!have.length || (slot === 'neck' && !s.on.pet)) continue;
    const worth = (r) => powerOf(slot, r, s.own[slot + r]) * (statOf(slot, r) === 'all' ? 4 : 1);
    s.on[slot] = have.reduce((a, b) => (worth(b) > worth(a) ? b : a)) + 1;
  }
  return yes();
}

// ชุด = หมวกกับเสื้อลำดับเดียวกัน
export const setHas = (s, r) => ({ hat: s.own['hat' + r] !== undefined, shirt: s.own['shirt' + r] !== undefined });
export const setsDone = (s) => D.SETS.filter((_, r) => { const h = setHas(s, r); return h.hat && h.shirt; }).length;
export function wearSet(s, r) {
  const h = D.SETS[r] ? setHas(s, r) : {};
  if (!h.hat || !h.shirt) return no('locked');
  s.on.hat = s.on.shirt = +r + 1;
  s.home.suit = 0;
  return yes();
}
export const lacksOf = (s, m) => D.MACHINES[m].slots.reduce((a, k) => a + D.SLOTS[k].names.filter((_, r) => s.own[k + r] === undefined).length, 0);

// ---------- สุ่ม ----------
export const freeLeft = (s) => (s.freeDay !== s.day) + (houseLv(s) >= 6 && s.home.free !== s.day); // สุ่มฟรีที่เหลือวันนี้
export const freeDraw = (s) => freeLeft(s) > 0;
export const drawCost = (s, n) => (n === 10 ? D.DRAW_TEN : freeDraw(s) ? 0 : D.DRAW_ONE);
export function rollRank(pity, rnd = Math.random) {
  pity.a++; pity.ss++;
  let r = 0, x = rnd() * 100;
  while (r < 4 && x >= D.RATE[r]) { x -= D.RATE[r]; r++; }
  if (pity.a >= D.SURE_A && r < 2) r = 2;
  if (pity.ss >= D.SURE_SS) r = 4;
  if (r >= 2) pity.a = 0;
  if (r === 4) pity.ss = 0;
  return r;
}
// ผลสุ่มล็อกไว้กับเซฟ: ใบที่ n ของตู้นี้ออกเหมือนเดิมเสมอ คัดลอกเซฟกลับมาสุ่มใหม่ก็ได้ของเดิม
const stir = (h) => { h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 0; }; // fmix32
export function pullRnd(seed, machine, n) { // mulberry32
  let a = stir(seed);
  for (const q of [...Array.from(machine, (c) => c.charCodeAt(0)), n]) a = stir(a ^ Math.imul(q + 1, 0x9e3779b1));
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function draw(s, machine, n, fixed) { // fixed = ตัวสุ่มที่เทสต์ส่งมาเอง
  const m = D.MACHINES[machine];
  if (!m || (n !== 1 && n !== 10)) return no('none');
  const cost = drawCost(s, n);
  if (s.coins < cost) return no('coins', { need: cost });
  s.coins -= cost;
  if (n === 1 && freeDraw(s)) { if (s.freeDay !== s.day) s.freeDay = s.day; else s.home.free = s.day; }
  const got = [];
  let back = 0;
  for (let i = 0; i < n; i++) {
    const rnd = fixed || pullRnd(s.seed, machine, s.pulls[machine]);
    s.pulls[machine]++;
    const q = rollRank(s.pity[machine], rnd);
    let pool = m.slots.flatMap((k) => D.SLOTS[k].names.map((_, n) => n).filter((n) => D.rankOf(n) === q).map((n) => [k, n]));
    const miss = pool.filter(([k, n]) => s.own[k + n] === undefined); // ทุกระดับ: ชิ้นที่ยังไม่มีออกก่อน ครบแล้วค่อยซ้ำ
    if (miss.length) pool = miss;
    const kind = pick([...new Set(pool.map(([k]) => k))], rnd), [slot, r] = pick(pool.filter(([k]) => k === kind), rnd), id = slot + r, fresh = s.own[id] === undefined; // เลือกประเภทก่อน รองเท้ากับเครื่องประดับจะได้ออกบ่อยเท่าเดิม
    let paid = 0;
    if (fresh) s.own[id] = 0;
    else if (s.own[id] < D.maxStar(slot)) s.own[id]++;
    else { paid = D.REFUND[D.rankOf(r)]; back += paid; }
    got.push({ slot, r, fresh, paid, star: s.own[id] });
  }
  s.coins += back;
  s.total.draws += n;
  return yes({ got, cost, back });
}

// ---------- คนสวนรับจ้างรายวัน ----------
// เก็บผักที่โตแล้ว รดน้ำ และปลูกผักเดิมซ้ำจากเมล็ดที่มีในคลัง (ไม่ซื้อเมล็ดเอง) ทำงานต่อแม้ปิดเกม
export const helperOn = (s) => !!s.helper && s.at < s.helper.until; // จ้างอยู่ ครบเวลาจริงเสมอ
const helperBusy = (s) => helperOn(s) && s.helper.left > 0; // left = เก็บได้อีกกี่แปลงถ้าคนเล่นไม่อยู่
export function recall(s) { // คนเล่นแตะเกมเมื่อไร โควตาเต็มใหม่ โควตาจึงจำกัดเฉพาะตอนไม่อยู่ ไม่งั้นลุงหยุดทั้งที่เวลายังเหลือ
  const cap = helperCap(s);
  if (!helperOn(s) || (s.helper.left === cap && s.helper.cap === cap)) return false;
  s.helper.left = s.helper.cap = cap;
  return true;
}
export const helperCap = (s) => s.plots.length * (houseLv(s) >= 5 ? D.HELPER.more : D.HELPER.rounds);
export const wageOf = (k) => Math.max(1, Math.round((D.CROPS[k].sell - D.CROPS[k].cost) * D.HELPER.share)); // ต่อแปลงที่เก็บ โชคดีได้สองเท่าก็ไม่คิดเพิ่ม
export function hire(s, rnd = Math.random) {
  if (s.level < D.HELPER.lv) return no('level');
  if (helperOn(s)) return no('hired');
  const cap = helperCap(s), job = { picked: [], ups: [], wage: 0, bugs: 0 };
  s.helper = { until: s.at + D.HELPER.hours * 3600000, left: cap, cap, got: {}, paid: 0, owe: (s.helper && s.helper.owe) || 0 };
  tend(s, job, rnd);
  return yes(job);
}
// เหรียญไม่พอก็ติดไว้ก่อน แล้วหักเมื่อมีรายได้ ใช้เงินหมดก่อนปิดเกมจึงไม่ได้แรงงานฟรี
function settle(s) {
  for (const h of [s.helper, s.ranch.keep]) {
    const pay = h && h.owe ? Math.min(h.owe, Math.max(0, s.coins)) : 0;
    if (pay) { s.coins -= pay; h.owe -= pay; h.paid += pay; }
  }
}
function tend(s, job, rnd) {
  const h = s.helper;
  s.plots.forEach((p, i) => {
    if (catchBug(s, i).ok) job.bugs++;
    if (h.left > 0 && isRipe(p)) {
      const k = p.k, r = harvest(s, i, rnd);
      h.left--;
      h.got[k] = (h.got[k] || 0) + r.n;
      if (h.paid !== null) { h.owe += wageOf(k); job.wage += wageOf(k); }
      job.picked.push({ i, k, n: r.n, star: r.star });
      job.ups.push(...r.ups);
      if (s.seeds[k] > 0) plant(s, i, k);
    }
    if (p.k) p.wet = true;
  });
  settle(s);
}
function work(s, now, job, rnd) { // เดินทีละเหตุการณ์: แปลงไหนโตก่อนเก็บก่อน
  const end = Math.min(now, s.helper.until);
  tend(s, job, rnd);
  while (s.helper.left > 0 && s.at < end) {
    const next = Math.min(...s.plots.map((p) => (p.k && !isRipe(p) ? leftOf(s, p) * 1000 : Infinity)));
    const step = Math.min(next, end - s.at);
    grow(s, step / 1000, job);
    s.at += step;
    newDay(s, s.at, job);
    tend(s, job, rnd);
    if (next === Infinity) return;
  }
}

// ---------- ภารกิจ 7 วันแรก ----------
// quest = { n: ทำไปแล้วกี่ข้อ, on: เริ่มข้อนี้แล้ว (ไม่ = รอวันใหม่), from: ยอดสะสมตอนเริ่ม, took: วันที่รับรางวัลล่าสุด }
export function questOf(s) {
  const q = D.QUESTS[s.quest.n];
  return !q || !s.quest.on ? null : { ...q, day: s.quest.n + 1, have: Math.min(q.n, Math.max(0, s.total[q.kind] - s.quest.from)) };
}
function questDay(s) { const q = D.QUESTS[s.quest.n]; if (q && !s.quest.on && s.quest.took !== s.day) Object.assign(s.quest, { on: true, from: s.total[q.kind] }); }
export function questTake(s) {
  const q = questOf(s);
  if (!q || q.have < q.n) return no('quest');
  const got = {};
  if (q.item) { s.items[q.item] = (s.items[q.item] || 0) + q.q; got.item = q.item; got.q = q.q; }
  if (q.seeds) { got.crop = unlocked(s).at(-1); got.seeds = q.seeds; s.seeds[got.crop] = (s.seeds[got.crop] || 0) + q.seeds; }
  s.quest = { n: s.quest.n + 1, on: false, from: 0, took: s.day };
  return yes({ ...got, day: q.day });
}

// ---------- กันเกมตัน ----------
// ไม่มีเหรียญ ไม่มีเมล็ด ไม่มีผัก: ป้าแดงแบ่งเมล็ดผักบุ้งให้
export function rescue(s) {
  const stuck = s.coins < D.CROPS.bung.cost && !s.plots.some((p) => p.k) && !D.CROP_KEYS.some((k) => s.seeds[k] || s.basket[k]);
  if (!stuck) return no('fine');
  s.seeds.bung = 3;
  return yes({ n: 3 });
}
