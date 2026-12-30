// ตรวจบัญชีฟาร์ม: คิดจากประวัติในเซฟ (ผักที่เก็บ ออเดอร์ ของที่ซื้อ เวลา) ว่าเหรียญ เลเวล และของที่มีเป็นไปได้ไหม ส่วนที่เกินดึงกลับ
// กันคนแก้ตัวเลขในเครื่องเอง ใครอ่านโค้ดแล้วปลอมประวัติให้ตรงกันทั้งหมดยังทำได้ แต่ได้ไม่เกินที่เวลาจริงจะปลูกทัน
// เกณฑ์ต้องไม่ต่ำกว่าที่กติกาให้ได้ เปลี่ยนที่มาของเหรียญหรือ XP ใน engine ต้องแก้ที่นี่ด้วย (tests/ledger.test.mjs เล่นจริงเทียบให้)
import * as D from './data.mjs';
import { powerOf, statOf, peek, penOf, houseLv, fitPals } from './engine.mjs';

const bornDay = (lv) => D.HERD.reduce((a, k) => a + (D.ANIMALS[k].lv <= lv ? D.ANIMALS[k].cost * D.RANCH.saleBorn : 0), 0); // ชนิดละไม่เกินวันละตัว ต้องตรงกับ farm.bred ระยะยาวเกิดจริงไม่เกิน 40% ของวัน จึงให้ 6 ตัวแรกบวกครึ่งหนึ่งของจำนวนวัน
const shineMax = (made) => Math.min(made, Math.ceil(made * 0.15 + 4 * Math.sqrt(made * 0.13) + 3)); // หัวใจเต็มได้ของทอง 15% เผื่อโชคดีมาก ต้องตรงกับ farm.lucky
const RUSH = 5.75; // ชุดและดิน 1.6 x ฤดู 1.15 x ปุ๋ย 2 x โชคดีเฉลี่ย 1.4 รวมไม่เกิน 5.75 เท่าของเวลาจริง ต้องตรงกับ farm.suspect และ farm.sane
const sum = (list, f) => list.reduce((a, k) => a + f(k), 0);
const gear = (s) => D.SLOT_KEYS.flatMap((slot) => D.SLOTS[slot].names.map((_, r) => ({ slot, r, id: slot + r }))).filter((g) => s.own[g.id] !== undefined);
const pulls = (s) => gear(s).reduce((a, g) => a + s.own[g.id] + (g.id === 'hat0' || g.id === 'shirt0' ? 0 : 1), 0); // จำนวนครั้งที่ต้องสุ่มถึงจะมีของเท่านี้ หมวกฟางกับเสื้อม่อฮ่อมได้มาฟรี

export function maxEarned(s) {
  const best = (slot) => Math.max(0, ...gear(s).filter((g) => g.slot === slot && ['sell', 'all'].includes(statOf(slot, g.r))).map((g) => powerOf(slot, g.r, s.own[g.id])));
  const plus = 1 + (best('shirt') + best('pet')) / 100, each = Math.max(D.ORDER_BONUS * plus, plus + (3 * D.MASTER_PLUS) / 100);
  return Math.ceil(sum(D.CROP_KEYS, (k) => { const got = s.grown[k] || 0, sold = got - Math.min(got, s.basket[k] || 0); return sold * D.CROPS[k].sell * each + got * D.CROPS[k].sell * 0.2 + got; }) + sum(D.ANIMAL_KEYS, (k) => ((s.made[k] || 0) - Math.min(s.made[k] || 0, s.goods[k] || 0)) * D.ANIMALS[k].sell * D.ORDER_BONUS * plus + (s.meadow.shine[k] || 0) * D.ANIMALS[k].sell * D.LOVE.worth * plus) + Math.min(s.total.orders, s.total.harvest) * 8 * plus);
}
const xpOf = (lv, xp) => { let a = xp; for (let l = 1; l < lv; l++) a += D.xpNeed(l); return a; };
const maxXp = (s) => sum(D.CROP_KEYS, (k) => (s.grown[k] || 0) * D.CROPS[k].xp) * 1.5 + sum(D.ANIMAL_KEYS, (k) => (s.made[k] || 0) * D.ANIMALS[k].xp) * 1.5 + Math.min(s.total.orders, s.total.harvest) * 3 + 10;

// เหรียญมากที่สุดที่เป็นไปได้ตอนนี้ ติดลบแปลว่ามีของเกินกว่าเงินที่เคยหาได้
export function maxCoins(s, now) {
  const days = Math.ceil(Math.max(0, now - s.born) / 864e5) + 2;
  let gain = D.START.coins + 100 + s.total.earned + Math.min(s.loot, days * D.LOOT_DAY) + Math.min(s.ranch.sold, Math.min(days, 6 + days / 2) * bornDay(s.level)), spent = 0;
  for (let l = 2; l <= s.level; l++) gain += 20 + l * 15;
  const drawn = Math.max(s.total.draws, pulls(s)), free = days * (houseLv(s) >= 6 ? 2 : 1);
  const back = Math.max(0, ...gear(s).filter((g) => s.own[g.id] >= D.maxStar(g.slot)).map((g) => D.REFUND[D.rankOf(g.r)]));
  gain += (drawn - pulls(s)) * back;
  for (let i = 7; i <= s.plots.length; i++) spent += D.plotCost(i);
  for (let h = 1; h < houseLv(s); h++) spent += D.HOUSES[h].cost;
  for (const k in s.home.own) spent += D.HOME[k].cost;
  for (const k in s.barn) spent += s.barn[k].filter((_, i) => !peek(s, k, i).born).length * D.ANIMALS[k].cost;
  for (const k of D.ANIMAL_KEYS) for (let i = 0; i < (s.ranch.size[k] || 0); i++) spent += D.ANIMALS[k].room[i];
  for (const p of s.plots) for (let l = 1; l < p.lv; l++) spent += D.SOILS[l].cost;
  return Math.floor(gain - spent - Math.max(0, drawn - free) * (D.DRAW_TEN / 10));
}

// แก้ s ให้อยู่ในเกณฑ์ คืน true ถ้าต้องแก้ sure = เวลาตรงกับเว็บแล้ว (นาฬิกาเครื่องที่ช้าไปจะทำให้คนเล่นปกติดูเหมือนปลูกเร็วเกิน)
export function audit(s, now, sure) {
  const before = JSON.stringify(s), keys = D.CROP_KEYS;
  if (sure) {
    const work = sum(keys, (k) => (s.grown[k] || 0) * D.CROPS[k].time), room = s.plots.length * RUSH * (Math.max(0, now - s.born) / 1000 + 43200);
    if (work > room) for (const k of keys) if (s.grown[k]) s.grown[k] = Math.floor((s.grown[k] * room) / work);
  }
  for (const k of D.ANIMAL_KEYS) { // สัตว์ให้ของตามเวลาจริงเท่านั้น ไม่มีอะไรเร่งได้
    if (sure && s.made[k]) s.made[k] = Math.min(s.made[k], Math.floor((penOf(s, k) * (Math.max(0, now - s.born) / 1000 + 43200)) / D.ANIMALS[k].time));
    const M = s.meadow, most = s.made[k] || 0; // ของทองนับรวมใน made ด้วย
    const lucky = shineMax(most); if ((M.shine[k] || 0) > lucky) M.shine[k] = lucky;
    if ((M.gold[k] || 0) > (M.shine[k] || 0)) M.gold[k] = M.shine[k] || 0;
    if ((s.goods[k] || 0) > most) s.goods[k] = most;
  }
  for (const k of keys) if ((s.basket[k] || 0) > (s.grown[k] || 0)) s.basket[k] = s.grown[k] || 0;
  s.total.harvest = Math.min(s.total.harvest, sum(keys, (k) => s.grown[k] || 0));
  s.total.earned = Math.min(s.total.earned, maxEarned(s));
  if (xpOf(s.level, s.xp) > maxXp(s)) { let left = Math.floor(maxXp(s)); s.level = 1; while (left >= D.xpNeed(s.level)) left -= D.xpNeed(s.level++); s.xp = left; }
  if (maxCoins(s, now) < 0) repossess(s, now);
  s.coins = Math.min(s.coins, Math.max(0, maxCoins(s, now)));
  return JSON.stringify(s) !== before;
}
function repossess(s, now) { // คืนของที่ซื้อด้วยเงินที่ไม่มีอยู่จริง ของสวยงามก่อน แล้วชิ้นแพงก่อน หยุดทันทีที่บัญชีลงตัว
  for (const k of Object.keys(s.home.own).filter((k) => D.HOME[k].cost).sort((a, b) => D.HOME[b].cost - D.HOME[a].cost)) if (maxCoins(s, now) < 0) { delete s.home.own[k]; const { kind } = D.HOME[k]; if (kind !== 'yard' && s.home[kind] === +k.slice(-1)) s.home[kind] = 0; }
  while (maxCoins(s, now) < 0 && s.home.up) s.home.up--;
  for (const g of gear(s).filter((q) => q.id !== 'hat0' && q.id !== 'shirt0').sort((a, b) => D.rankOf(b.r) - D.rankOf(a.r))) {
    if (maxCoins(s, now) >= 0) return;
    s.total.draws = Math.max(0, s.total.draws - s.own[g.id] - 1);
    delete s.own[g.id];
    if (s.on[g.slot] === g.r + 1) s.on[g.slot] = 0;
    if (!s.on.pet) s.on.neck = 0;
    s.total.earned = Math.min(s.total.earned, maxEarned(s));
  }
  for (const k of [...D.ANIMAL_KEYS].reverse()) while (maxCoins(s, now) < 0 && s.barn[k] && s.barn[k].length) { s.barn[k].pop(); (s.ranch[k] || []).splice(s.barn[k].length); if (!s.barn[k].length) { delete s.barn[k]; delete s.ranch[k]; } }
  for (const k of [...D.ANIMAL_KEYS].reverse()) while (maxCoins(s, now) < 0 && s.ranch.size[k]) { s.ranch.size[k]--; for (const b of [s.barn, s.ranch]) if (b[k]) b[k].splice(penOf(s, k)); }
  fitPals(s);
  if (maxCoins(s, now) < 0) s.total.draws = Math.min(s.total.draws, pulls(s));
  for (let lv = 4; lv > 1; lv--) for (const p of s.plots) if (p.lv === lv && maxCoins(s, now) < 0) p.lv--;
  while (maxCoins(s, now) < 0 && (s.plots.length > D.START.plots || s.house > 1)) {
    if (s.house > 1 && s.plots.length <= D.HOUSES[s.house - 2].plots) s.house--; else s.plots.pop();
  }
}
