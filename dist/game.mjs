// ตัวควบคุม: รับการแตะ เรียกกติกาใน engine แล้ววาดหน้าจอใหม่
import * as M from './meadow.mjs';
import * as D from './data.mjs';
import * as E from './engine.mjs';
import * as V from './view.mjs';
import * as S from './save.mjs';
import * as A from './audio.mjs';
import * as C from './cloud.mjs';
import { audit } from './ledger.mjs';
import * as P from './card.mjs';

const $ = (q, el = document) => el.querySelector(q);
const farm = $('#farm'), over = $('#over'), fx = $('#fx');
const media = matchMedia('(prefers-reduced-motion: reduce)'), calm = { get matches() { return media.matches || !ui.motion; } }; // เครื่องตั้งลดการเคลื่อนไหว หรือปิดเองในหน้าตั้งค่า

// ---------- เวลา ----------
// ผักโตตามเวลาจริง: หายไปเกิน 5 นาทีหรือนาฬิกาเครื่องกระโดด ให้ถามเวลาเว็บก่อนค่อยเดินเวลา (รอไม่เกิน 1.2 วินาที) ออฟไลน์ใช้นาฬิกาเครื่อง
const FAR = 5 * 60000;
let skew = 0, seen = Date.now(), asking = false, sure = false; // sure = เทียบเวลากับเว็บได้แล้ว
const time = () => Date.now() + skew;
const long = S.lastAt() > 0 && Math.abs(seen - S.lastAt()) > FAR;
if (long) { const k = await S.webSkew(); sure = k !== null; skew = k || 0; seen = Date.now(); }
function pass() { // เดินเวลา คืน null ระหว่างรอคำตอบเวลาเว็บ
  const t = Date.now(), jump = Math.abs(t - seen) > FAR;
  seen = t;
  if (jump && !asking) { asking = true; S.webSkew().then((k) => { if (k !== null) { skew = k; sure = true; vet(); } seen = Date.now(); asking = false; wake(); redo(); }); }
  return asking ? null : E.advance(s, time());
}
// แตะตอนเพิ่งกลับมาและเวลาที่หายไปยังไม่ได้เดิน: เก็บคำสั่งไว้ทำหลังเดินเวลาเสร็จ ไม่งั้นผักที่เพิ่งปลูกจะได้เวลาย้อนหลังไปด้วย
let waiting = null;
const FREE = ['close', 'open', 'seed', 'page']; // ปุ่มที่ไม่แตะผักหรือสัตว์ ไม่ต้องรอ
function late(k, i) { // คืน true ถ้าต้องรอ
  if (FREE.includes(String(k).split(':')[0])) return false;
  if (!asking && Date.now() - seen > 2500) wake();
  if (!asking) return false;
  if (k) waiting = { act: k }; else if (waiting && waiting.plots) waiting.plots.add(i); else waiting = { plots: new Set([i]) };
  return true;
}
function redo() {
  const w = waiting; waiting = null;
  if (!w) return;
  if (w.plots) { if (!ui.screen) for (const i of w.plots) { const kind = intent(i); if (LIVE.includes(kind)) onPlot(kind, i, w.plots.size === 1); } return; }
  if (modal) return; // ปุ่มอยู่ใต้กล่องที่ขึ้นมาบอกเรื่องระหว่างไม่อยู่ ให้อ่านก่อน
  const b = [...document.querySelectorAll('[data-act]')].find((q) => q.dataset.act === w.act && !q.disabled); if (b) b.click();
}
function penTalk(r) { // เรื่องในคอก: ป่วย ตาย มีลูก บอกทุกครั้ง ของที่คนเลี้ยงเก็บให้บอกเฉพาะตอนไม่อยู่
  const p = r.pen; if (!p) return;
  const got = Object.keys(p.got).length;
  if (p.died.length || p.ill.length || p.born.length || ((got || p.healed) && r.away > 90)) queue.push({ html: V.penNews(p), sound: p.died.length || p.ill.length ? 'no' : 'win1' });
  else if (!got) return;
  if (!r.picked || !r.picked.length) levels(r.ups || []);
  keep(1);
  if (!g) news();
}
function greet(r) { // เล่าสิ่งที่เกิดระหว่างที่ไม่อยู่
  penTalk(r);
  if (r.away <= 90) return chores(r);
  if (r.picked.length) {
    const got = {};
    for (const p of r.picked) got[p.k] = (got[p.k] || 0) + p.n;
    queue.push({ html: V.helped(s, got, r.wage), sound: 'win1' });
    chores(r, true);
  } else if (s.tut >= 5 && (r.ripe > 0 || r.eggs > 0) && !ui.screen) queue.push({ html: V.welcome(r) });
  if (!g) news();
}
function chores(r, quietly) { // งานที่คนสวนเพิ่งทำ
  if (r.bugs) { keep(1); if (!quietly) say(`${D.HELPER.name}ไล่แมลงให้ ${r.bugs} ตัว ได้ปุ๋ย ${r.bugs} ถุง`); }
  if (!r.picked.length) return;
  if (!quietly) {
    A.play('pick');
    for (const { i, k, n } of r.picked.slice(0, 8)) { const el = plotEl(i); if (el && !ui.screen && !modal) { fly('icon-' + k, el, $('#basket')); floatText(el, '+' + n); } }
  }
  for (const p of r.picked) if (p.star) queue.push({ html: V.mastered(p.k, p.star), sound: 'win3' });
  levels(r.ups); keep(1);
  if (!g && !quietly) news();
}
function vet() { // ทุกครั้งที่ได้เซฟมาจากที่เก็บหรือรหัส: เหรียญ เลเวล หรือของที่เกินกว่าประวัติในเซฟ ดึงกลับ คืน true ถ้าต้องแก้
  const was = structuredClone(s);
  if (!audit(s, time(), sure)) return false;
  S.stash(was); dirty = 2; queue.push({ html: V.fixed(was, s) });
  if (!g) news();
  return true;
}
function wake() { // กลับมาที่เกม
  const r = pass();
  if (r) greet(r);
  render();
}

let s = S.load(time());
const firstRun = !s;
if (!s) s = E.newState(time());

const ui = { motion: moving(), seed: '', page: 0, msg: '', screen: '', tab: '', qty: 1, machine: lastBox(), phase: 'idle', got: [], hold: 0, aim: '', swap: false, tip: '', note: '', sure: false, plot: -1, news: new Set(), canBuzz: 'vibrate' in navigator, cloud: C.info(), cloudState: '', board: null, naming: null, visit: null, today: null, shot: null, sky: 'day', always: allDay(), canShare: false };
function moving() { let on = true; try { on = localStorage.getItem('veggie-farm:motion') !== '0'; } catch { /* จำไม่ได้ เปิดไว้ */ } document.documentElement.classList.toggle('still-all', !on); return on; }
function allDay() { try { return localStorage.getItem('veggie-farm:day') === '1'; } catch { return false; } } // ปิดเช้า-กลางคืน สว่างตลอด
const clockSky = () => (ui.always ? 'day' : E.timeOf(time()));
function lastBox() { try { const m = localStorage.getItem('veggie-farm:box'); return D.MACHINES[m] ? m : ''; } catch { return ''; } } // ตู้ที่สุ่มล่าสุด
const queue = [];
let modal = null, quiet = 0, deaf = 0, g = null, tapped = null, combo = 0, comboAt = 0, saveT = 0, sayT = 0;

// ---------- วาดหน้าจอแบบแก้เฉพาะจุดที่เปลี่ยน ----------
function sync(a, b) {
  const list = [...b.childNodes];
  const ids = new Set(list.map((n) => n.dataset && n.dataset.uid).filter(Boolean)); // สัตว์ในทุ่ง: ปุ่มเดิมต้องเป็นตัวเดิม ไม่งั้นตัวอื่นพุ่งข้ามทุ่งตอนมีตัวหายไป
  list.forEach((n, i) => {
    let o = a.childNodes[i];
    if (ids.size) while (o && o.dataset && o.dataset.uid && !ids.has(o.dataset.uid)) { o.remove(); o = a.childNodes[i]; }
    if (o && n.dataset && n.dataset.uid && (!o.dataset || o.dataset.uid !== n.dataset.uid)) { const same = [...a.children].find((q) => q.dataset.uid === n.dataset.uid); if (!same) return a.insertBefore(n, o); a.insertBefore(same, o); o = same; }
    match(a, o, n);
  });
  while (a.childNodes.length > list.length) a.lastChild.remove();
}
function match(a, o, n) { // แก้ชิ้นเดิม o ในกล่อง a ให้เหมือน n
  if (!o) return a.append(n);
  if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || (n.nodeName === 'SECTION' && o.className !== n.className)) return o.replaceWith(n);
  if (n.nodeType === 3) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
  if (n.nodeType !== 1 || o.isEqualNode(n)) return; // เหมือนเดิมทั้งก้อน ไม่ต้องไล่ข้างใน
  for (const { name, value } of [...n.attributes]) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
  for (const { name } of [...o.attributes]) if (!n.hasAttribute(name) && name !== 'data-live') o.removeAttribute(name);
  if (n.nodeName !== 'TEXTAREA') sync(o, n);
}
const parse = (html) => { const t = document.createElement('template'); t.innerHTML = html; return t.content; };
// HTML เหมือนที่วาดล่าสุดไม่ต้องแปลงเป็น DOM ซ้ำ โค้ดที่อื่นจึงห้ามแก้ DOM ในหน้าฟาร์มหรือหน้าต่างเอง ยกเว้นค่าที่ตั้งใหม่ทุกครั้งหลังวาด (placeTutor)
let overWas = '', farmWas = [];
function paintOver(html) { if (html !== overWas) { overWas = html; sync(over, parse(html)); } }
function paintFarm(...list) { // list = ส่วนละ 1 กล่องเรียงกัน ยกเว้นส่วนสุดท้าย (ป้ายสอน) ที่มีบ้างไม่มีบ้าง
  if (list.at(-1) !== farmWas.at(-1)) sync(farm, parse(list.join('')));
  else list.forEach((html, i) => { if (html !== farmWas[i]) match(farm, farm.childNodes[i], parse(html).firstChild); });
  farmWas = list;
}

const VEIL = '<button type="button" class="veil" data-act="close" aria-label="ปิด" tabindex="-1"></button>';
function overHtml() {
  if (modal && ui.screen !== 'barn') return '<div class="veil"></div>' + modal;
  const x = ui.screen, page = (html) => (ui.fit === 'phone' ? '' : VEIL) + html; // จอกว้าง หน้าเต็มจอกลายเป็นหน้าต่างกลางจอ แตะข้างนอกเพื่อปิด
  if (x === 'shop') return page(V.shop(s, ui));
  if (x === 'order') return page(V.orders(s, ui));
  if (x === 'dress') return page(V.dress(s, ui));
  if (x === 'draw') return page(V.gacha(ui.hold ? { ...s, coins: s.coins - ui.hold } : s, ui));
  if (x === 'deco') return page(V.deco(s));
  if (x === 'suits') return page(V.suits(s));
  if (x === 'up') return page(V.upgrade(s));
  if (x === 'barn') return page(V.barn(s, clockSky(), performance.now()).replace('<section', modal ? '<section inert' : '<section')) + (modal ? '<div class="veil"></div>' + modal : ''); // ทุ่งยังอยู่ข้างหลังกล่อง
  if (x === 'visit') { if (ui.visit && ui.visit.s) E.advance(ui.visit.s, time()); return page(V.visit(ui.visit, s, clockSky())); } // ผักของเขาโตต่อให้เห็นด้วย
  const sheet = x === 'bag' ? V.bag(s) : x === 'book' ? V.book(s) : x === 'helper' ? V.helper(s, ui) : x === 'me' ? V.me(s) : x === 'people' ? V.people(s) : x === 'sets' ? V.sets(s) : x === 'rank' ? V.rank(s, ui) : x === 'share' ? V.share(ui, P.SKIES) : x === 'set' ? V.settings(s, ui) : x === 'plot' && s.plots[ui.plot] ? V.plotSheet(s, ui.plot) : '';
  return sheet && VEIL + sheet;
}
// เลือกจำนวนคอลัมน์ที่ทำให้แปลงใหญ่ที่สุดในที่ว่างของจอนี้
let fitted = '', spare = 0; // spare = ที่ว่างเหลือใต้แปลงที่ยกไปให้ท้องฟ้ากับการ์ดลูกค้าแล้ว
function fit() {
  const grid = $('#grid'), w = grid.clientWidth, h = grid.clientHeight + spare, n = grid.childElementCount, key = [w, h, n, ui.most, ui.fit, ui.page].join();
  if (key === fitted || !w || h <= spare) return;
  fitted = key;
  const gap = parseFloat(getComputedStyle(grid).rowGap), u = gap / 8, most = ui.fit === 'phone' ? 126 * u : n > 12 ? ui.most : ui.few;
  const pick = (n, h) => {
    let best = { pw: 0, sc: 0 };
    for (const cols of n > 4 ? (ui.fit === 'phone' ? [3, 4] : ui.fit === 'wide' ? [4, 6, 5, 3, 7, 8] : [3, 4, 5, 6, 7, 8]) : [2, 3, 1]) {
      const rows = Math.ceil(n / cols), pw = Math.min((w - 16 * u - gap * (cols - 1)) / cols, (h - gap * (rows - 1)) / rows / 0.875, most);
      const sc = ui.fit === 'wide' && n % cols ? pw * 0.88 : pw; // จอกว้าง ชอบแบบที่ทุกแถวเต็ม
      if (sc > best.sc + 2) best = { pw, cols, sc, used: rows * Math.floor(pw) * 0.875 + gap * (rows - 1) };
    }
    return best;
  };
  spare = ui.fit === 'phone' ? Math.round(Math.max(0, Math.min(52 * u, h - pick(ui.page ? 12 : n, h).used - 14 * u))) : 0; // มือถือจอสูง: ด้านบนโปร่งขึ้น แปลงเท่าเดิม ทุกหน้าสวนใช้ค่าของหน้าแรก แถบบนจะได้ไม่ขยับตอนเปลี่ยนหน้า
  const best = pick(n, h - spare), card = Math.min(8, Math.floor(spare / 6));
  farm.style.setProperty('--card', card + 'px'); farm.style.setProperty('--air2', spare - card + 'px');
  farm.style.setProperty('--cols', Math.min(best.cols, Math.max(n, 1)));
  farm.style.setProperty('--pw', Math.floor(best.pw) + 'px');
  farm.classList.toggle('airy', spare > 38 * u);
  farm.classList.toggle('tiny', best.pw < 76); // แปลงเล็ก ป้ายเวลาเหลือแค่ชั่วโมง
}
// รูปร่างจอ: phone = แนวตั้ง, tab = แท็บเล็ตแนวตั้ง, wide = แนวนอนและคอม, low = มือถือแนวนอน (จอเตี้ย)
const hover = matchMedia('(hover:hover) and (pointer:fine)');
let shaped = '', measure = true, wasFit = ''; // measure = ต้องวัดจอใหม่ ตั้งทุกวินาทีและตอนจอเปลี่ยนขนาด การแตะระหว่างนั้นไม่ต้องวัดซ้ำ เพราะการอ่านขนาดบังคับให้จัดหน้าใหม่ทันที
function shape() {
  const w = innerWidth, h = innerHeight, now = [w, h, hover.matches].join();
  if (now === shaped) return;
  shaped = now;
  const side = w >= 560 && w > h * 1.12, fit = side ? (h < 500 ? 'low' : 'wide') : w >= 600 && h >= 700 ? 'tab' : 'phone';
  const pc = fit === 'wide' && hover.matches, root = document.documentElement; // คอมใช้เมาส์และนั่งห่างจอ ไม่ต้องขยายเต็มจอแบบแท็บเล็ต
  const cut = (all, want) => (all - want < 150 ? all : Math.round(want)), W = pc ? cut(w, Math.max(1200, w * 0.76)) : w, H = pc ? cut(h, Math.max(740, h * 0.84)) : h;
  const u = pc ? Math.min(1.45, Math.max(1, Math.min(H / 700, W / 1100))) : Math.min(2.8, Math.max(1, Math.min(h / 560, w / 860)));
  ui.most = pc ? 122 * u : 420; ui.few = pc ? 156 * u : 420; // แปลงน้อย ให้ใหญ่ขึ้นหน่อยจะได้ไม่โล่ง
  const z = pc ? Math.max(0.76, u * 0.74) : fit === 'phone' || fit === 'low' ? 1 : Math.min(2.2, Math.max(1, h / 780, fit === 'tab' ? w / 700 : 1)); // หน้าต่างโตตามจอ ปุ่มกับตัวหนังสือโตเท่ากัน
  for (const [k, v] of [['--W', W + 'px'], ['--H', H + 'px'], ['--wu', u.toFixed(3) + 'px'], ['--z', z.toFixed(3)], ['--fr', H < h ? '22px' : '0px']]) root.style.setProperty(k, v);
  root.classList.toggle('framed', W < w || H < h); root.classList.toggle('mouse', pc);
  if (ui.fit === fit) return;
  ui.fit = document.documentElement.dataset.fit = fit; ui.all = fit === 'tab' || fit === 'wide'; fitted = '';
}
function render() {
  const look = measure;
  if (look) { shape(); measure = false; }
  const full = !modal && ['shop', 'order', 'dress', 'draw', 'up', 'visit', 'barn'].includes(ui.screen);
  const t = clockSky(), root = document.documentElement.dataset;
  if (root.time !== t) root.time = t;
  if (root.season !== E.seasonAt(s.at).k) root.season = E.seasonAt(s.at).k;
  if (!full) {
    const quest = V.questBar(s), now = [shaped, ui.page, ui.aim, ui.fresh, s.plots.length, s.house, s.level, s.tut, quest.replace(/\d+/g, '')].join(); // ทุกอย่างที่เปลี่ยนความสูงของแต่ละส่วนหรือจำนวนแปลง
    paintFarm(V.strip(s, t), V.tickets(s), quest, V.field(s, ui.page, ui), V.dock(s, ui), tutorHtml());
    if (look || now !== wasFit) { wasFit = now; fit(); }
  }
  farm.inert = !!(modal || ui.screen);
  farm.classList.toggle('hush', !!(modal || ui.screen)); // มีหน้าต่างทับอยู่ พักภาพเคลื่อนไหวข้างหลัง ประหยัดแบต
  if (!full) sprout();
  farm.classList.toggle('aiming', !!ui.aim);
  paintOver(overHtml());
  over.classList.toggle('on', !!(modal || ui.screen));
  if (ui.screen === 'barn') { const l = $('.lawn'), u = ui.fit === 'low' ? 0.9 : $('.hills').clientHeight / 84; if (l && u && M.fit(l.clientWidth / u, l.clientHeight / u)) { M.arrange(s); return render(); } }
  if (!step && (modal || ui.screen)) { step = true; try { history.pushState({ farm: 1 }, ''); } catch { /* เบราว์เซอร์ไม่ให้เพิ่มประวัติ */ } }
  placeTutor();
  if (!modal && !ui.screen) showSeed();
}

// ผักที่เพิ่งปลูกหรือเพิ่งโตขึ้นอีกขั้นเด้งขึ้นมา
let looks = { page: -1 };
function sprout() {
  const now = { page: ui.page };
  for (const el of farm.querySelectorAll('.plot[data-plot]')) {
    const v = $('.veg', el), i = el.dataset.plot; now[i] = v ? v.getAttribute('src') : '';
    if (v && looks.page === ui.page && looks[i] !== undefined && looks[i] !== now[i] && !calm.matches) {
      const a = v.animate([{ transform: 'scale(.35,.2)' }, { transform: 'scale(.9,1.16)', offset: 0.5 }, { transform: 'scale(1.07,.93)', offset: 0.75 }, { transform: 'scale(1)' }], { duration: 460, easing: 'ease-out' });
      // ผักสุกมีท่าไหวอยู่แล้ว พอเด้งซ้อน Chrome ย้ายท่าไหวมาให้ซีพียูทำ 60 ครั้งต่อวินาทีและไม่ย้ายกลับเอง เด้งจบแล้วพักหนึ่งเฟรมให้กลับไปที่การ์ดจอ
      a.onfinish = () => { a.cancel(); v.style.animationPlayState = 'paused'; requestAnimationFrame(() => requestAnimationFrame(() => { v.style.animationPlayState = ''; })); };
    }
  }
  looks = now;
}
// กระดาษสีตอนฉลอง
const PAPER = ['#ffcf3f', '#ff6fa8', '#5cc3f0', '#7cc94f', '#b58cf0', '#ff8a3c'];
function party() {
  if (calm.matches || $('.paper', fx)) return;
  const w = fx.clientWidth, h = fx.clientHeight;
  for (let i = 0; i < 22; i++) {
    const el = document.createElement('i'), side = i % 2 ? 1 : -1, x = w / 2 + side * w * 0.46, r = Math.random;
    el.className = 'paper'; el.style.cssText = `left:${x}px;top:${h * 0.62}px;background:${PAPER[i % PAPER.length]}`; fx.append(el);
    const dx = -side * (0.1 + r() * 0.85) * w, up = -(0.25 + r() * 0.4) * h, spin = (r() - 0.5) * 1400;
    el.animate([{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${dx * 0.7}px,${up}px) rotate(${spin * 0.5}deg)`, offset: 0.38, easing: 'cubic-bezier(.4,0,.9,.6)' }, { transform: `translate(${dx}px,${h * 0.42}px) rotate(${spin}deg)`, opacity: 0.9 }], { duration: 900 + r() * 400, easing: 'cubic-bezier(.1,.7,.4,1)' }).onfinish = () => el.remove();
  }
}

// ปุ่มย้อนกลับของมือถือปิดหน้าต่างที่เปิดอยู่ก่อน ไม่พาออกจากเกมทันที
let step = !!(history.state && history.state.farm);
addEventListener('popstate', () => { step = false; if (!modal && !ui.screen) return; if (!modal && ui.screen === 'draw') ACTS.open('dress'); else if (!modal && ui.screen === 'visit') ACTS.open('rank'); else if (!modal && ui.screen === 'share') ACTS.open('me'); else ACTS.close(); render(); });

// ---------- สอนเล่น ----------
function tutorStep() {
  if (s.tut === 0 && s.plots.filter((p) => p.k).length >= 3) s.tut = 1;
  if (s.tut === 1 && s.plots.every((p) => !p.k || E.isWet(s, p) || E.isRipe(p))) s.tut = 2;
  if (s.tut === 2 && (s.basket.bung || 0) >= 3) { // จบช่วงโตเร็วพิเศษ ผักที่ปลูกค้างไว้ต้องเหลือเวลาเท่าเดิม เลขจะได้ไม่เด้งขึ้น
    const left = s.plots.map((p) => E.leftOf(s, p));
    s.tut = 3;
    s.plots.forEach((p, i) => { if (p.k && !E.isRipe(p)) p.done = Math.max(p.done, D.CROPS[p.k].time - left[i] * E.speedOf(s, p)); });
  }
  if (s.tut === 3 && s.total.orders) s.tut = 4;
  if (s.tut === 4 && s.total.draws) s.tut = 99;
}
const tutorHtml = () => (s.tut < V.TUTOR.length && !modal && !ui.screen ? `<div class="tutor" id="tutor"><p>${V.TUTOR[s.tut].text}</p><button type="button" data-act="skip">ข้าม</button></div><div class="ring" id="ring"></div>` : '');
function placeTutor() {
  const t = $('#tutor'), r = $('#ring');
  if (!t || !V.TUTOR[s.tut]) return;
  const at = $(V.TUTOR[s.tut].at, farm) || (s.tut === 2 && $('.plot.grow', farm));
  const f = farm.getBoundingClientRect();
  t.style.bottom = f.bottom - $('.dock', farm).getBoundingClientRect().top + 10 + 'px'; // เหนือแถบเมล็ดเสมอ ไม่บังแปลงที่ต้องแตะ
  r.hidden = !at;
  if (!at) return;
  const b = at.getBoundingClientRect();
  Object.assign(r.style, { left: b.left - f.left + 'px', top: b.top - f.top + 'px', width: b.width + 'px', height: b.height + 'px' });
}

// ---------- ข้อความและเอฟเฟกต์ ----------
// ข้อความลอยเหนือสวน โชว์แล้วจางหาย ไม่กินที่แปลง
let lastHint = '';
const told = {}; // คำแนะนำเดิมโชว์ไม่เกิน 2 ครั้งต่อการเปิดเกม
function say(text, ms = 3200) { ui.msg = text; ui.sayOn = true; clearTimeout(sayT); sayT = setTimeout(() => { ui.sayOn = false; render(); }, ms); }
function nudge() { const h = hint(); if (h === lastHint || ui.sayOn) return; lastHint = h; if (h && (told[h] = (told[h] || 0) + 1) <= 2) say(h, 4000); }
function hint() {
  if (s.tut < V.TUTOR.length && !ui.aim) return '';
  if (ui.aim) return D.ITEMS[ui.aim].does;
  if (s.plots.some((p) => p.bug)) return 'มีแมลงกินผัก แตะที่แปลงเพื่อไล่';
  if (s.orders.some((o) => E.canSend(s, o))) return 'ผักครบแล้ว แตะลูกค้าเพื่อส่ง';
  if (s.plots.some(E.isRipe)) return 'มีผักพร้อมเก็บ แตะหรือลากนิ้วผ่านได้เลย';
  if (s.plots.some((p) => p.k && !E.isWet(s, p))) return 'ดินแห้งโตช้าครึ่งหนึ่ง แตะเพื่อรดน้ำ';
  if (s.plots.some((p) => !p.k)) return `แตะแปลงว่างเพื่อปลูก${D.CROPS[ui.seed].name}`;
  if (s.level >= D.PEN_LV && !E.herdOf(s).length && s.coins >= D.ANIMALS.hen.cost) return 'แตะรูปไก่ที่แถบล่าง เพื่อเริ่มเลี้ยงสัตว์';
  return 'แตะแปลงที่กำลังโตเพื่อดูรายละเอียดหรือใส่ปุ๋ย';
}
const lacks = (r) => `ขาด${Object.entries(r.more).map(([f, q]) => `${D.FEEDS[f].name} ${q}`).join(' ')}`; // ตัวที่ยังหิวเพราะอะไร
const WHY = {
  coins: (r) => `เหรียญไม่พอ ขาดอีก ${Math.ceil(r.need - s.coins).toLocaleString('en-US')}`, level: () => 'ยังไม่ปลดล็อก เก็บเลเวลเพิ่มก่อน', house: () => 'แปลงเต็มแล้ว อัปบ้านเพื่อเปิดเพิ่ม', full: () => 'เปิดครบทุกแปลงแล้ว', max: () => 'ดีที่สุดแล้ว',
  none: () => 'ไม่มีของชิ้นนี้', name: () => 'ใช้ตัวอักษรไทย อังกฤษ หรือตัวเลข', plenty: () => 'มีเยอะแล้ว ใช้ก่อนค่อยซื้อเพิ่ม', petted: () => 'วันนี้ลูบไปแล้ว พรุ่งนี้มาใหม่', grow: () => 'ใช้ได้กับแปลงที่กำลังโตเท่านั้น', fed: () => 'รอบนี้ใส่ปุ๋ยไปแล้ว', veg: () => 'แปลงนี้ยังไม่มีผัก', x2: () => 'แปลงนี้ใช้ยาไปแล้ว', wet: () => 'ทุกแปลงชุ่มน้ำอยู่แล้ว',
  food: (r) => (r.more ? lacks(r) : `${D.FEEDS[r.f].name}ไม่พอ ขาดอีก ${r.need}`), greens: (r) => (r.held ? 'ผักที่มีลูกค้าสั่งไว้' : 'ผักไม่พอทำอาหาร'), trough: () => 'รางเต็มแล้ว', pen: () => 'คอกเต็มแล้ว', widest: () => 'คอกใหญ่สุดแล้ว', sick: () => 'ป่วยอยู่ ให้ยาก่อน', well: () => 'ตัวนี้ไม่ได้ป่วย', baby: () => 'ยังเป็นลูกอยู่ รอโตก่อน', first: () => 'เก็บของก่อนแล้วค่อยขาย', quest: () => 'ภารกิจยังไม่ครบ', gone: () => 'ตัวนี้ไม่อยู่ในคอกแล้ว', noherd: () => 'ยังไม่มีสัตว์ในคอก', vita: () => 'วิตามินยังออกฤทธิ์อยู่', med: () => 'ไม่มียา', pellet: () => 'ไม่มีอาหารเม็ด', fedup: () => 'อิ่มแล้ว', unripe: () => 'ยังไม่มีของให้เก็บ',
  hired: () => 'จ้างคนสวนไว้แล้ว รอครบวันก่อน', onduty: () => 'จ้างไว้แล้ว รอครบวันก่อน', nopet: () => 'ต้องใส่สัตว์เลี้ยงก่อน ถึงจะใส่เครื่องประดับได้', raining: () => 'สปริงเกลอร์ยังทำงานอยู่', daily: () => 'วันนี้ซื้อครบแล้ว พรุ่งนี้ซื้อได้ใหม่', short: () => 'ของยังไม่ครบ', locked: () => 'ยังไม่มีชิ้นนี้'
};
function fail(r) { A.play('no'); const t = (WHY[r.why] || (() => 'ทำไม่ได้ตอนนี้'))(r); say(t); if (ui.screen) toast(t); render(); }
function toast(t) { const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = t; fx.replaceChildren(...[...fx.children].filter((c) => !c.classList.contains('toast')), el); setTimeout(() => el.remove(), 1900); }
const mid = (el) => { const b = el.getBoundingClientRect(), f = fx.getBoundingClientRect(); return { x: b.left + b.width / 2 - f.left, y: b.top + b.height / 2 - f.top }; };
function floatText(el, html, cls = '') {
  if (!el) return;
  const p = mid(el), d = document.createElement('div');
  d.className = 'float ' + cls; d.innerHTML = html; d.style.left = p.x + 'px'; d.style.top = p.y + 'px';
  fx.append(d);
  const a = d.animate(calm.matches ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-110%) scale(1.08)', opacity: 1, offset: 0.25 }, { transform: 'translate(-50%,-210%) scale(1)', opacity: 0 }], { duration: 1000, easing: 'ease-out' });
  a.onfinish = () => d.remove();
}
function fly(name, from, to) {
  if (calm.matches || !from || !to || fx.querySelectorAll('.fly').length > 26) return;
  const a = mid(from), b = mid(to), el = document.createElement('img');
  el.src = `art/${name}.svg`; el.alt = ''; el.className = 'fly'; el.style.left = a.x + 'px'; el.style.top = a.y + 'px';
  fx.append(el);
  const dx = b.x - a.x, dy = b.y - a.y;
  el.animate([{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: `translate(calc(-50% + ${dx * 0.35}px), calc(-50% + ${dy * 0.35 - 70}px)) scale(1.15)`, offset: 0.4 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.35)`, opacity: 0.6 }], { duration: 560, easing: 'cubic-bezier(.4,0,.7,1)' }).onfinish = () => { el.remove(); bump(to); };
}
// ส่งออเดอร์จากหน้าฟาร์ม: เหรียญบินเข้ากระเป๋า แล้วลูกค้าคนใหม่เลื่อนเข้ามา
function paid(from, r) {
  const at = from && [...from.parentNode.children].indexOf(from);
  if (!from) return;
  for (let i = 0; i < 6; i++) setTimeout(() => fly('item-coin', $('#tickets').children[at], $('#money')), i * 60);
  floatText(from, `+${r.got.toLocaleString('en-US')}`, 'gold');
  say(`ได้ ${r.got.toLocaleString('en-US')} เหรียญ และ ${r.xp} XP`);
  render();
  const el = $('#tickets').children[at];
  if (el && !calm.matches) el.animate([{ transform: 'translateY(-14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,1.4,.4,1)' });
}
function bump(el) { if (el && el.animate && !calm.matches) el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 220 }); }
const buzz = (n) => { if (s.set.buzz && navigator.vibrate) try { navigator.vibrate(n); } catch { /* เครื่องไม่รองรับ */ } };

// ---------- บันทึก ----------
// เขียนเฉพาะตอนมีอะไรเปลี่ยนจริง: 2 = คนเล่นทำ, 1 = เกมทำเอง (เช่นงานคนสวน) ซึ่งต้องไม่ทับแท็บที่คนกำลังเล่นอยู่
let canSave = true, dirty = 0;
function keep(by = 2) { if (by === 2) C.touch(); dirty = Math.max(dirty, by); if (!saveT) saveT = setTimeout(flush, 250); } // แตะรัวก็ยังบันทึกทุก 250 มิลลิวินาที
function flush() {
  clearTimeout(saveT); saveT = 0;
  if (dirty === 1) adopt();
  if (!dirty) return;
  if (S.save(s)) { dirty = 0; canSave = true; }
  else if (canSave) { canSave = false; toast('เครื่องนี้บันทึกเกมไม่ได้ เปิดในโหมดปกติแล้วลองใหม่'); }
}
function adopt() { const k = S.fresher(time()); if (k) { s = k; dirty = 0; if (vet()) keep(); settle(); } } // แท็บอื่นเล่นไปไกลกว่า ใช้เซฟนั้นต่อ
function settle() { // เซฟเปลี่ยนทั้งก้อน (แท็บอื่น กู้รหัส เริ่มใหม่) จัดหน้าจอให้เข้ากับเซฟนั้น
  if (!E.unlocked(s).includes(ui.seed)) ui.seed = E.unlocked(s).at(-1);
  if (D.HOUSES[s.house - 1].plots <= 12) ui.page = 0;
  if (ui.screen === 'plot' && !s.plots[ui.plot]) ui.screen = '';
  if (!s.items[ui.aim]) ui.aim = '';
  for (const k of ui.news) if (s.own[k] === undefined) ui.news.delete(k);
  A.setSound(s.set.sound, s.set.music);
}
addEventListener('storage', (e) => { if (e.key !== S.KEY) return; if (dirty === 2) flush(); else { adopt(); render(); } });

// ---------- เซฟออนไลน์ ----------
let rival = null, met = 0, later = false; // rival = เซฟออนไลน์ที่รอให้เลือก, later = กดไว้ก่อน ถามใหม่ตอนกลับเข้าเกม
// ทุกคนที่เล่นขึ้นอันดับเอง: พ้นช่วงสอนเล่นแล้วเปิดเซฟออนไลน์ให้ ฐานข้อมูลตั้งชื่อสุ่ม (ยังไม่เปิดให้ใครเข้าชมจนกว่าจะตั้งชื่อเอง) คนที่กดเลิกใช้ไว้ไม่ถูกเปิดซ้ำ
const SOLO = 'veggie-farm:solo';
const solo = (v) => { try { if (v === undefined) return !!localStorage.getItem(SOLO); if (v) localStorage.setItem(SOLO, '1'); else localStorage.removeItem(SOLO); } catch { /* ไม่มีที่เก็บ */ } return false; };
function enlist() {
  if (C.info() || s.tut < V.TUTOR.length || s.level < 2 || solo() || rival || (ui.screen && ui.screen !== 'rank') || ui.phase === 'shake' || !C.link(C.newCode(), 0, true)) return;
  ui.cloud = C.info(); ui.cloudState = 'wait'; queue.push({ html: V.enlisted(), sound: 'win1' });
  if (!g) { news(); render(); } // วาดทันที ไม่รอเน็ตตอบ
}
// ของขวัญเทศกาล: ถามครั้งเดียวต่อเครื่อง ปิดไปก่อนก็ยังกดรับได้ที่ชุดแฟชั่น
function present() {
  const k = 'veggie-farm:event', e = 'ny27';
  if (s.tut < V.TUTOR.length || rival || ui.screen || ui.phase === 'shake' || !E.giving(s, e)) return;
  try { if (localStorage.getItem(k) === e) return; localStorage.setItem(k, e); } catch { return; }
  queue.push({ html: V.newYear(s), sound: 'win2' });
  if (!g) { news(); render(); }
}
// เปลี่ยนฤดู: บอกครั้งเดียวต่อฤดู
const heard = (w) => { try { if (localStorage.getItem('veggie-farm:season') === String(w)) return true; localStorage.setItem('veggie-farm:season', w); return false; } catch { return true; } };
function tellSeason() {
  if (s.tut < V.TUTOR.length || s.level < D.SEASON.lv || rival || modal || ui.screen || g || queue.length || ui.phase === 'shake' || heard(E.seasonWeek(s.at))) return;
  queue.push({ html: V.season(s), sound: 'win2' }); news(); render();
}
async function cloud(hello) {
  enlist(); present(); tellSeason();
  if (hello) { met = Date.now(); later = false; }
  if (!C.info() || rival || later || ui.phase === 'shake') return;
  const r = await C.sync(() => { adopt(); return S.toCode(s); }, hello);
  if (!r) return;
  ui.cloudState = r.state;
  if (r.save && !rival && ui.phase !== 'shake') {
    const k = S.fromCode(r.save, time());
    if (!k) ui.cloudState = 'off'; // เซฟออนไลน์มาจากเกมรุ่นใหม่กว่าหรือเสีย ไม่แตะเซฟในเครื่อง
    else if (r.state === 'take' && C.info() && !C.info().dirty) { C.took(r.ver); become(k); say('เล่นต่อจากเซฟออนไลน์แล้ว'); ui.cloudState = 'ok'; }
    else choose(r, k);
  }
  ui.cloud = C.info(); render();
  if (r.state === 'ok' && !rival && C.info() && s.tut >= 5 && Date.now() - inboxAt > 300000) inbox();
}
let inboxAt = 0;
async function inbox() { // ของแกล้งที่คนอื่นส่งมา ถามตอนเข้าเกมและทุก 5 นาที
  inboxAt = Date.now();
  const code = C.info().code, got = await C.pranks().catch(() => null), list = (Array.isArray(got) ? got : []).filter((w) => w && (w.kind === 'steal' || Object.hasOwn(D.PRANKS, w.kind)));
  if (!list.length || !C.info() || C.info().code !== code) return;
  adopt();
  for (const w of list) Object.assign(w, E.happen(s, w, V.nameOf(w)));
  queue.push({ html: V.pranked(list), sound: list.some((w) => w.state === 'hit') ? 'no' : 'win2' }); keep();
  if (!g && ui.phase !== 'shake') news();
  render();
}
// ภาพอวดฟาร์ม: วาดเสร็จก่อนค่อยให้กดแชร์ เพราะ Safari ยอมเปิดหน้าต่างแชร์เฉพาะทันทีที่แตะ
let shots = 0;
const shotFile = () => new File([ui.shot.blob], 'veggie-farm.png', { type: 'image/png' });
const home = () => location.origin + location.pathname.replace(/index\.html$/, '');
async function shoot() {
  const id = ++shots, old = ui.shot;
  ui.shot = null;
  if (C.info() && !ui.board) { ui.board = await Promise.race([C.board().catch(() => null), new Promise((ok) => setTimeout(ok, 3000, null))]); if (id !== shots) { if (old && old.url) URL.revokeObjectURL(old.url); return; } } // ชื่อกับอันดับบนภาพ
  const me = ui.board && ui.board.me, on = me && me.name;
  let shot = 'off';
  try {
    const canvas = document.createElement('canvas');
    await P.draw(canvas, structuredClone(s), { name: on ? V.nameOf(me) : 'ฟาร์มของฉัน', place: on && !me.flag && me.score > 0 && me.rank <= 100 ? me.rank : 0, tier: on && !me.flag && me.score > 0 ? D.TIERS[D.tierOf(me.score)].name : '', sky: ui.sky, link: home().replace(/^https?:\/\//, '').replace(/\/$/, '') });
    const blob = await P.toBlob(canvas);
    shot = { blob, url: URL.createObjectURL(blob) };
  } catch { /* ภาพโหลดไม่ครบหรือหน่วยความจำไม่พอ */ }
  if (old && old.url) URL.revokeObjectURL(old.url);
  if (id !== shots) { if (shot.url) URL.revokeObjectURL(shot.url); return; }
  ui.shot = shot;
  try { ui.canShare = shot !== 'off' && !!navigator.canShare && navigator.canShare({ files: [shotFile()] }); } catch { ui.canShare = false; }
  if (ui.screen === 'share') render();
}
let asked = 0, joining = false;
async function board() { // อันดับ: ส่งเซฟล่าสุดขึ้นไปก่อน คะแนนจะได้ตรงกับที่เล่น
  const id = ++asked;
  await cloud();
  const [q, d] = await Promise.all([C.board().catch(() => 'off'), C.today().catch(() => null)]);
  if (id === asked) { ui.board = q || 'off'; ui.today = d; render(); }
}
function choose(r, k) { rival = { ...r, k }; if (!r.code) ui.cloudState = 'ask'; queue.push({ html: V.versus(s, k, r.at) }); if (!g) news(); }
function become(k) { // เปลี่ยนไปใช้เซฟอื่นทั้งก้อน
  s = k; vet();
  const r = E.advance(s, time());
  Object.assign(ui, { seed: E.unlocked(s).at(-1), page: 0, aim: '', got: [] }); settle(); greet(r); dirty = 2; flush();
}
async function join(code) { // วางรหัสฟาร์มจากเครื่องอื่น
  ui.note = 'กำลังเปิดฟาร์ม…'; render();
  try {
    const r = await C.look(code), k = r && S.fromCode(r.save, time());
    ui.note = !r ? 'ไม่พบฟาร์มนี้ ตรวจรหัสอีกครั้ง' : k ? '' : 'เปิดเซฟนี้ไม่ได้ ลองโหลดหน้าเว็บใหม่';
    if (!k) A.play('no');
    else if (s.level === 1 && !s.total.draws) { C.link(code, r.ver, false); become(k); ui.note = 'เปิดฟาร์มเรียบร้อย'; ui.cloudState = 'ok'; }
    else choose({ ...r, at: Date.parse(r.at), code }, k);
  } catch { ui.note = 'ต่อเน็ตไม่ได้ ลองใหม่อีกครั้ง'; A.play('no'); }
  ui.cloud = C.info(); render();
}

function tellRanch() { // บอกครั้งเดียวต่อเครื่องว่าเลี้ยงสัตว์ได้แล้ว คนที่มีสัตว์อยู่แล้วไม่ต้อง
  if (s.level < D.PEN_LV || E.herdOf(s).length) return;
  try { if (localStorage.getItem('veggie-farm:pen')) return; localStorage.setItem('veggie-farm:pen', '1'); } catch { return; }
  queue.push({ html: V.ranchIntro(), sound: 'win1' });
}
// เกมที่เปิดค้างไว้ถามว่ามีรุ่นใหม่ไหม มีก็ขึ้นแถบให้กดเอง ไม่รีเฟรชกลางเกม
const newer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
let looked = Date.now();
async function lookNew(gap) {
  if (ui.fresh || Date.now() - looked < gap) return;
  looked = Date.now();
  try { const m = /VERSION = '([\d.]+)'/.exec(await (await fetch('sw.js', { cache: 'no-store' })).text()); if (m && newer(m[1], D.VERSION)) { ui.fresh = true; render(); } } catch { /* ออฟไลน์ เล่นต่อไป */ }
}
function levels(ups) { for (const u of ups || []) { queue.push({ html: V.levelUp(u), sound: 'level' }); if (u.crop && s.orders.some((o) => o.need.some((q) => q.k === u.crop))) { ui.seed = u.crop; seedAt = ''; } } if (ups && ups.length) tellRanch(); }
let seedAt = '';
function showSeed() { // เลื่อนแถบเมล็ดให้เห็นชนิดที่เลือกอยู่
  const row = $('#seeds'), el = row && $('.on', row);
  if (!row) seedAt = ''; // แถบเมล็ดถูกแทนด้วยแถบไอเทม กลับมาแล้วเลื่อนใหม่
  if (!el || seedAt === ui.seed) return;
  seedAt = ui.seed;
  row.scrollTo({ left: el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2, behavior: calm.matches ? 'auto' : 'smooth' });
}
function next() { const q = queue.shift(); modal = q ? q.html : null; if (q && q.sound) A.play(q.sound); if (q && (q.sound === 'level' || q.party)) party(); }
function done() { tutorStep(); if (!g) news(); keep(); render(); }
// กล่องข้อความรอจนยกนิ้วก่อน จะได้ลากเก็บผักต่อได้ไม่สะดุด และไม่โดนแตะปิดทันที
function news() { if (modal || !queue.length) return; deaf = performance.now() + 450; next(); }

// ---------- แปลง ----------
const plotEl = (i) => $(`[data-plot="${i}"]`, farm);
function intent(i) {
  const p = s.plots[i];
  if (!p) return 'open';
  if (p.bug) return 'bug';
  if (ui.aim && p.k && (ui.aim === 'giant' || !E.isRipe(p))) return 'aim'; // แปลงที่ใช้ไอเทมไม่ได้ยังปลูกและเก็บได้ตามปกติ
  if (E.isRipe(p)) return 'pick';
  if (!p.k) return 'plant';
  return E.isWet(s, p) ? 'info' : 'water';
}
function onPlot(kind, i, first) {
  const p = s.plots[i], el = plotEl(i);
  if (kind === 'pick') {
    if (!p || !E.isRipe(p) || p.bug) return;
    const r = E.harvest(s, i), wanted = s.orders.find((o) => o.need.some((q) => q.k === r.k && (s.basket[r.k] || 0) <= q.n));
    const now = performance.now();
    combo = now - comboAt < 900 ? combo + 1 : 0; comboAt = now;
    A.play('pick', combo); buzz(8);
    for (let j = 0; j < Math.min(3, r.n); j++) setTimeout(() => fly('icon-' + r.k, plotEl(i), $(wanted ? `[data-order="${wanted.id}"]` : '#basket')), j * 70);
    floatText(el, `+${r.n}${r.lucky ? ' โชคดี!' : ''}`, r.lucky ? 'luck' : '');
    if (r.extra) floatText($('#money'), '+' + r.extra, 'gold');
    if (r.lucky || r.back) say(`${r.lucky ? `โชคดี ได้${D.CROPS[r.k].name} ${r.n} ${D.CROPS[r.k].unit}` : `ได้เมล็ด${D.CROPS[r.k].name}คืน 1 เมล็ด`}`, 1800);
    if (r.star) queue.push({ html: V.mastered(r.k, r.star), sound: 'win3' });
    levels(r.ups);
    return done();
  }
  if (kind === 'bug') {
    const r = E.catchBug(s, i);
    if (!r.ok) return;
    A.play('up'); buzz(12);
    floatText(el, '<img src="art/item-fert.svg" alt="">', 'wet');
    say(`จัดการ${D.PRANKS[r.k].name}จาก ${r.from} ได้ปุ๋ย 1 ถุง`, 2200);
    return done();
  }
  if (kind === 'plant') {
    if (!p || p.k) return;
    const r = E.plant(s, i, ui.seed);
    if (!r.ok) return first ? fail(r) : undefined;
    A.play('plant');
    if (r.paid) floatText($('#money'), '-' + r.paid, 'minus');
    return done();
  }
  if (kind === 'water') {
    if (!p || !p.k || E.isRipe(p) || !E.water(s, i).ok) return;
    A.play('water');
    floatText(el, '<img src="art/ui-drop.svg" alt="">', 'wet');
    return done();
  }
  if (!first) return;
  if (kind === 'aim') return useOn(ui.aim, i);
  if (kind === 'open') {
    if (i >= D.HOUSES[s.house - 1].plots) return fail({ why: 'house' });
    modal = V.askPlot(s); A.play('tap'); // ถามก่อนเสมอ แตะพลาดแล้วเหรียญไม่หาย
    return render();
  }
  ui.plot = i; ui.screen = 'plot'; A.play('tap'); render();
}
function useOn(k, i) {
  const r = E.useItem(s, k, i);
  if (!r.ok) return fail(r);
  if (!s.items[k]) ui.aim = '';
  A.play('up'); floatText(plotEl(i), `<img src="art/item-${k}.svg" alt="">`, 'wet');
  say(k === 'fert' ? 'ใส่ปุ๋ยแล้ว เวลาที่เหลือลดครึ่งหนึ่ง' : 'แปลงนี้จะได้ผัก 2 เท่า');
  done();
}

// แตะรัวจุดเดิมแล้วของใต้นิ้วเปลี่ยนไป (หน้าต่างเพิ่งเด้ง แถวเพิ่งเลื่อน) ไม่นับ ส่วนการอัปเกรดนับทีละครั้ง กันเสียเหรียญโดยไม่ตั้งใจ
let hit = { t: -1e4, x: 0, y: 0, what: '' };
function slip(e, act) {
  const t = performance.now(), kind = act.split(':')[0], big = ['soil', 'house', 'plot', 'buyhome'].includes(kind), what = big ? kind : act;
  if (t - hit.t < 350 && Math.hypot(e.clientX - hit.x, e.clientY - hit.y) < 24) {
    if (what !== hit.what) { hit.t = t; return true; }
    if (big) return true;
  }
  hit = { t, x: e.clientX, y: e.clientY, what };
  return false;
}
const LIVE = ['bug', 'pick', 'plant', 'water']; // ทำทันทีที่นิ้วแตะและลากต่อได้ ที่เหลือรอยกนิ้ว
farm.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-plot]');
  if (!b || (e.button && e.pointerType === 'mouse')) return;
  A.wake();
  if (slip(e, '#' + b.dataset.plot)) return;
  adopt();
  if (!asking && Date.now() - seen > 2500) wake(); // เดินเวลาก่อนดูว่าแปลงนี้ต้องทำอะไร
  const i = +b.dataset.plot, kind = intent(i);
  g = { id: e.pointerId, kind, last: i, x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, far: false };
  if (b.hasPointerCapture && b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId);
  if (LIVE.includes(kind) && !late('', i)) onPlot(kind, i, true);
});
addEventListener('pointermove', (e) => {
  if (!g || g.id !== e.pointerId) return;
  if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 12) g.far = true;
  const x = g.px, y = g.py, dx = e.clientX - x, dy = e.clientY - y, n = Math.ceil(Math.hypot(dx, dy) / 30) || 1; // ลากเร็วหรือเครื่องช้า จุดที่ได้ห่างกัน ไล่ตามเส้นจะได้ไม่ข้ามแปลง
  g.px = e.clientX; g.py = e.clientY;
  for (let j = 1; j <= n; j++) {
    const el = document.elementFromPoint(x + (dx * j) / n, y + (dy * j) / n), b = el && el.closest && el.closest('[data-plot]');
    if (!b || +b.dataset.plot === g.last) continue;
    g.last = +b.dataset.plot;
    if (LIVE.includes(g.kind) && !late('', g.last)) onPlot(g.kind, g.last, false);
  }
});
addEventListener('pointerup', (e) => {
  if (!g || g.id !== e.pointerId) return;
  tapped = g.far || LIVE.includes(g.kind) ? null : { kind: g.kind, i: g.last };
  lift();
});
addEventListener('pointercancel', () => { tapped = null; if (g) lift(); });
function lift() { g = null; if (queue.length) { news(); render(); } }

// ---------- ปุ่มทั้งหมด ----------
function pickBox(m) { ui.machine = m; try { localStorage.setItem('veggie-farm:box', m); } catch { /* จำไม่ได้ก็ไม่เป็นไร */ } }
function popup(html) { modal = html; A.play('tap'); }
const beastEl = (k, i) => $(`[data-beast="${k}:${i}"]`);
const act = (r, sound, text) => { modal = null; if (!r.ok) { fail(r); if (!g) news(); return; } A.play(sound); buzz(12); toast(text()); done(); };
let held = null, mark = {}; // สัตว์ตัวที่เปิดกล่องไว้ ระหว่างนั้นตัวอื่นอาจตายหรือถูกขายจากอีกแท็บ ลำดับจึงเชื่อไม่ได้
const face = (k, i) => { const p = E.palOf(s, k, i); return [s.barn[k].length, p.n, p.c, E.peek(s, k, i).born, E.peek(s, k, i).baby > 0].join('|'); };
const still = (k) => { // แท็บอื่นเพิ่งเขียนเซฟ ทั้งก้อนเป็นชิ้นใหม่: ตำแหน่งเดิมที่หน้าตาเหมือนเดิมและจำนวนเท่าเดิมถือเป็นตัวเดิม
  const i = (s.barn[k] || []).indexOf(held);
  if (i < 0 && mark.s !== s && mark.k === k && s.barn[k] && s.barn[k][mark.i] && face(k, mark.i) === mark.face) { held = s.barn[k][mark.i]; mark.s = s; return mark.i; }
  return i;
};
const grab = (k, i) => { held = s.barn[k][i]; mark = { s, k, i, face: face(k, i) }; };
const gone = { ok: false, why: 'gone' };
function stocked(k, go, need = 1) { // ของในมือไม่พอ ซื้อส่วนที่ขาดให้ก่อน ใช้ไม่ได้ก็ไม่เสียเงินเปล่า ของยังอยู่
  const lack = need - (s.ranch.bag[k] || 0);
  if (lack > 0 && s.coins < lack * D.CARE[k].cost) return { ok: false, why: 'coins', need: lack * D.CARE[k].cost };
  for (let i = 0; i < lack; i++) { const r = E.buyCare(s, k); if (!r.ok) return r; }
  return go();
}
const ACTS = {
  open(x, tab) {
    if (ui.phase === 'shake') return; // รอดูผลสุ่มก่อน
    ui.back = x === 'shop' && ui.screen === 'barn';
    if (x === 'people') ui.from = ui.screen === 'me' ? 'me' : 'order';
    if (x === 'sets') ui.from = ui.screen === 'draw' ? 'draw' : 'dress';
    if (x === 'draw') { ui.machine = V.boxFor(s, ui.machine); ui.phase = 'idle'; ui.got = []; ui.hold = 0; }
    ui.screen = x; ui.tab = tab || ''; ui.swap = false; ui.tip = ''; ui.note = ''; ui.sure = false; ui.aim = ''; ui.naming = null;
    A.play('tap');
    ui.peek = false; ui.rules = false;
    if (x === 'rank') { ACTS.board(); if (!s.met && s.level >= D.PRANK.lv) { s.met = true; keep(); } }
    if (x === 'share') shoot();
  },
  close() {
    A.play('tap');
    if (modal) { if (rival && modal.includes('data-act="theirs"')) { later = !rival.code; rival = null; } next(); if (modal) deaf = performance.now() + 450; return; }
    if (ui.phase === 'shake') return;
    if (ui.screen === 'people' || ui.screen === 'sets') return ACTS.open(ui.from);
    if (ui.screen === 'suits') return ACTS.open('dress');
    if (ui.screen === 'deco') return ACTS.open('up');
    if (ui.screen === 'shop' && ui.back) return ACTS.open('barn');
    ui.screen = ''; ui.swap = false; ui.note = ''; ui.sure = false;
  },
  go(x) { next(); ACTS.open(x); }, // จากปุ่มในกล่องเลเวลอัป
  peek() { ui.peek = !ui.peek; A.play('tap'); },
  hire() { const r = E.hire(s); if (!r.ok) return fail(r); A.play('level'); ui.screen = ''; say(`${D.HELPER.name}เริ่มงานแล้ว`); chores(r); done(); },
  guard(k) { const r = E.hireGuard(s, k); if (!r.ok) return fail(r); A.play('level'); toast(`${r.name}เริ่มเฝ้าสวนแล้ว`); done(); flush(); cloud(); }, // เซิร์ฟเวอร์ดูจากเซฟออนไลน์ ต้องส่งขึ้นไปทันที
  police() { const r = E.hirePolice(s); if (!r.ok) return fail(r); A.play('level'); toast('ตำรวจเริ่มลาดตระเวนแล้ว'); done(); flush(); cloud(); },
  board() { ui.board = null; board(); },
  dice() { const any = (list) => list[Math.floor(Math.random() * list.length)]; const t = any(D.NAME_A) + any(D.NAME_B); ui.naming = t; const el = $('#fname'); if (el) el.value = t; ui.note = ''; A.play('tap'); },
  sky(k) { if (!P.SKIES[k] || k === ui.sky) return; ui.sky = k; ui.note = ''; A.play('tap'); shoot(); },
  async sendshot() {
    if (!ui.shot || !ui.shot.blob) return;
    try { await navigator.share({ files: [shotFile()], text: 'มาดูฟาร์มของฉันในไร่ผักบ้านทุ่ง ' + home() }); } // ปิดหน้าต่างแชร์เองไม่ถือว่าผิดพลาด
    catch (e) { if (e.name !== 'AbortError') { ui.note = 'แชร์ไม่ได้ ลองบันทึกรูปแทน'; render(); } }
  },
  saveshot() {
    if (!ui.shot || !ui.shot.url) return;
    const a = document.createElement('a');
    a.href = ui.shot.url; a.download = 'veggie-farm.png';
    document.body.append(a); a.click(); a.remove();
    A.play('tap');
  },
  quests() { modal = V.quests(s); A.play('tap'); },
  quest() { const r = E.questTake(s); if (!r.ok) return fail(r); queue.push({ html: V.questWon(s, r), sound: 'win3', party: true }); buzz(20); done(); },
  season() { modal = V.season(s); A.play('tap'); },
  seasontake() { modal = null; const r = E.seasonTake(s); if (!r.ok) return fail(r); queue.push({ html: V.seasonWon(s, r.item), sound: 'win3', party: true }); buzz(20); done(); },
  rules() { ui.rules = !ui.rules; A.play('tap'); },
  rename() { const me = ui.board && ui.board.me; ui.naming = me ? V.nameOf(me) : ''; ui.note = ''; A.play('tap'); },
  unname() { ui.naming = null; ui.note = ''; A.play('tap'); },
  async join() { // เข้าร่วมอันดับหรือเปลี่ยนชื่อ ยังไม่มีเซฟออนไลน์ก็เปิดให้
    if (joining) return;
    const t = ($('#fname') ? $('#fname').value : '').normalize('NFC').trim().replace(/\s+/g, ' ');
    ui.naming = t;
    if (!t) { ui.note = 'ตั้งชื่อฟาร์มก่อน หรือกด “สุ่ม”'; A.play('no'); return; }
    if (!ui.cloud) { ACTS.online(); if (!ui.cloud) return; }
    joining = true; ui.note = 'กำลังบันทึก…'; A.play('tap'); render();
    try {
      let r = 'none';
      for (let i = 0; i < 5 && r === 'none'; i++) { if (i) await new Promise((ok) => setTimeout(ok, 600)); await cloud(); r = await C.setName(t); } // เซฟแรกต้องขึ้นไปถึงก่อน
      if (r === 'ok') { ui.naming = null; ui.note = ''; A.play('up'); await board(); }
      else { ui.note = { taken: 'มีคนใช้ชื่อนี้แล้ว ลองชื่ออื่น', bad: 'ชื่อนี้ใช้ไม่ได้ ใช้ตัวอักษรไทย อังกฤษ หรือตัวเลข 2-20 ตัว และไม่มีคำหยาบ' }[r] || 'เข้าร่วมไม่ได้ ลองใหม่อีกครั้ง'; A.play('no'); }
    } catch { ui.note = 'ต่อเน็ตไม่ได้ ลองใหม่อีกครั้ง'; A.play('no'); }
    joining = false; render();
  },
  async leave() {
    const was = ui.board; ui.note = ''; ui.board = null; A.play('tap'); render();
    try { await C.setName(null); await board(); } catch { ui.board = was; ui.note = 'ต่อเน็ตไม่ได้ ลองใหม่อีกครั้ง'; render(); }
  },
  async visit(pub) {
    if (modal) next(); // มาจากกล่องโดนแกล้ง
    ACTS.open('visit'); ui.visit = null; const id = ++asked; render();
    const [q, d] = await Promise.all([C.visit(pub).catch(() => null), C.today().catch(() => null)]), k = q && S.guest(q, time());
    if (id !== asked) return;
    ui.visit = k ? { title: V.nameOf(q), s: k, pub } : 'off';
    if (d) ui.today = d;
    if (k && d && ((d.done || []).includes(pub) || d.left === 0)) Object.assign(ui.visit, { sent: true, left: +d.left || 0, note: (d.done || []).includes(pub) ? 'วันนี้มาฟาร์มนี้ไปแล้ว พรุ่งนี้มาใหม่' : `วันนี้ไปครบ ${D.PRANK.out} ฟาร์มแล้ว` }); // จดไว้ที่เซิร์ฟเวอร์ เปลี่ยนเครื่องก็จำได้
    render();
  },
  bring(r) { if (s.own['pet' + r] === undefined || (ui.visit && (ui.visit.busy || ui.visit.sent))) return; s.on.pet = +r + 1; A.play('wear'); keep(); },
  toy(k) { const v = ui.visit; if (!v || v.busy || v.sent) return; v.pick = k; v.note = ''; A.play('tap'); },
  async prank() { // จ่ายเมื่อเซิร์ฟเวอร์รับแล้ว ส่งไม่ถึงไม่เสียเหรียญ แต่โดนยามหรือตำรวจกันไว้ของที่ใช้ไปแล้วไม่ได้คืน
    const v = ui.visit, k = v && v.pick, steal = k === 'steal', q = steal ? { name: D.STEAL.name, cost: 0 } : D.PRANKS[k];
    if (!q || !v.pub || v.busy || v.sent) return;
    if (steal && !s.on.pet) return fail({ why: 'nopet' });
    if (s.coins < q.cost) return fail({ why: 'coins', need: q.cost });
    v.busy = true; v.note = steal ? 'กำลังย่องเข้าไป…' : 'กำลังส่ง…'; A.play('tap'); render();
    if (steal) { flush(); await cloud(); } // เซิร์ฟเวอร์ดูสัตว์เลี้ยงจากเซฟออนไลน์
    const a = await C.sendPrank(v.pub, k).catch(() => null), r = a && a.r, c = a && D.CROPS[a.veg], went = ['ok', 'block', 'caught', 'miss'].includes(r);
    v.busy = false; v.sent = !!r && !['name', 'storm', 'nopet', 'empty', 'poor'].includes(r);
    let paid = 0, got = 0;
    if (went) { adopt(); s.coins = Math.max(0, s.coins - q.cost); if (r === 'caught') paid = E.payFine(s, a.fine); if (r === 'ok' && steal) got = E.loot(s, a.gain); keep(); }
    v.note = !r ? `ต่อเน็ตไม่ได้ ${steal ? '' : 'ไม่เสียเหรียญ '}ลองใหม่อีกครั้ง` : { ok: steal && c ? `ขโมย${c.name}ได้ ${+a.n} ${c.unit} ขายได้ ${got.toLocaleString('en-US')} เหรียญ` : `ส่ง${q.name}แล้ว`, block: steal ? 'ยามไล่ออกมา ไม่ได้อะไรเลย' : `ยามไล่ออกมา ${q.name}ไม่ได้ผล`, caught: `ตำรวจจับได้ เสียค่าปรับ ${paid.toLocaleString('en-US')} เหรียญ`, miss: 'คว้าพลาด กลับมามือเปล่า', nopet: 'ต้องใส่สัตว์เลี้ยงก่อน ถึงจะขโมยผักได้', poor: `ต้องมีอย่างน้อย ${(+a.need || 0).toLocaleString('en-US')} เหรียญ เผื่อโดนปรับ`, baby: 'ฟาร์มนี้เพิ่งเปิด รอครบ 1 วันก่อน', new: 'ฟาร์มคุณเพิ่งเปิดออนไลน์ รอครบ 1 วันก่อน', flag: 'ฟาร์มนี้ถูกพักไว้ เพราะตัวเลขในเซฟไม่ตรงกับที่เล่นมา', empty: 'ตะกร้าเขาว่าง ไม่มีผักให้ขโมย', name: 'ตั้งชื่อฟาร์มในหน้าเพื่อนก่อน ถึงจะแกล้งได้', low: `ต้องเลเวล ${D.PRANK.lv} ขึ้นไป ถึงจะแกล้งได้`, young: `ฟาร์มนี้ยังไม่ถึงเลเวล ${D.PRANK.lv} แกล้งไม่ได้`, same: 'วันนี้มาฟาร์มนี้ไปแล้ว พรุ่งนี้มาใหม่', spent: `วันนี้ไปครบ ${D.PRANK.out} ฟาร์มแล้ว`, full: 'วันนี้ฟาร์มนี้โดนแกล้งครบแล้ว', storm: 'วันนี้ฟาร์มนี้โดนพายุไปแล้ว เลือกอย่างอื่น', self: 'นี่ฟาร์มของคุณเอง' }[r] || 'แกล้งฟาร์มนี้ไม่ได้แล้ว';
    if (went) v.left = Math.max(0, Math.floor(+a.left) || 0);
    if (r === 'ok') { if (!steal) E.prank(v.s, k, 'คุณ'); A.play('win1'); buzz(20); } else A.play('no');
    render();
  },
  skip() { s.tut = 99; keep(); },
  patch() { queue.push({ html: V.patch() }); news(); },
  page() { ui.page = 1 - ui.page; A.play('tap'); },
  seed(k) { ui.seed = k; ui.aim = ''; A.play('tap'); say(`เลือก${D.CROPS[k].name}แล้ว แตะแปลงว่างเพื่อปลูก`); },
  tab(t) { if (ui.screen === 'draw') { if (ui.phase === 'shake') return; pickBox(t); ui.phase = 'idle'; ui.got = []; } else ui.tab = t; A.play('tap'); },
  qty(q) { ui.qty = +q; A.play('tap'); },
  buy(k) { const r = E.buySeed(s, k, ui.qty); if (!r.ok) return fail(r); A.play('coin'); toast(`ได้เมล็ด${D.CROPS[k].name} ${ui.qty} เมล็ด`); ui.seed = k; done(); },
  sell(k, q) { const r = E.sellVeg(s, k, +q); if (!r.ok) return fail(r); A.play('coin'); toast(`ขายได้ ${r.got.toLocaleString('en-US')} เหรียญ`); done(); },
  sellgood(k, q) { const r = E.sellGood(s, k, +q); if (!r.ok) return fail(r); A.play('coin'); toast(`ขายได้ ${r.got.toLocaleString('en-US')} เหรียญ`); done(); },
  animal(k, i) {
    const m = E.mood(s, k, +i), q = D.ANIMALS[k];
    if (m === 'none') return;
    grab(k, +i);
    if ((m === 'grow' || m === 'baby') && !E.petted(s, k, +i)) return ACTS.petit(k);
    const lack = m === 'hungry' && E.troughOf(s, q.food) < q.bags;
    if (m === 'grow' || m === 'sick' || m === 'baby' || lack) { return popup(V.animalBox(s, k, +i)); }
    const r = m === 'ready' ? E.take(s, k, +i) : E.feed(s, k, +i);
    if (!r.ok) return fail(r);
    A.play(r.gold ? 'win1' : m === 'ready' ? 'pick' : 'plant'); buzz(12);
    if (m === 'ready') floatText(beastEl(k, i), V.img((r.gold ? 'gold-' : 'good-') + k), 'got');
    toast(m === 'ready' ? (r.gold ? `ได้${q.good}ทอง ขายได้ 2 เท่า` : `ได้${q.good} 1 ${q.unit}`) + (r.ate ? ' กินต่อแล้ว' : '') : `${q.name}กิน${D.FEEDS[r.f].name} ${r.n} ถุง`);
    levels(r.ups); done();
  },
  adopt(k) { const r = E.adopt(s, k); if (!r.ok) { modal = null; return fail(r); } modal = null; A.play('up'); toast(`ได้${D.ANIMALS[k].name}แล้ว ${r.gift ? 'แถมอาหารให้ด้วย' : 'ให้อาหารเลย'}`); done(); },
  seek() { const el = $('.beast.sick') || $('.beast.ready') || $('.beast.hungry'); if (el) el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); A.play('tap'); }, // พาไปหาตัวที่รออยู่นอกจอ
  market() { popup(V.market(s)); },
  coats() { popup(V.coats(s)); },
  cares() { popup(V.cares(s)); },
  kitchen() { popup(V.kitchen(s)); },
  cook(f, c, all) { const r = E.cook(s, f, +c, !!all); if (!r.ok) return fail(r); A.play('up'); buzz(12); toast(`ได้${D.FEEDS[f].name} ${r.n} ถุง`); modal = V.kitchen(s); done(); }, // อยู่ในครัวต่อ เผื่อทำอีก
  cookfeed(k, _, all) { const i = still(k); act(i < 0 ? gone : E.cookFeed(s, k, i, !!all), 'plant', () => `${D.ANIMALS[k].name}กิน${D.FEEDS[D.ANIMALS[k].food].name}แล้ว`); },
  askbeast(k) { popup(V.askAnimal(s, k)); },
  petit(k) { // ลูบจากในทุ่งหรือจากกล่อง
    const i = still(k), r = i < 0 ? gone : E.petIt(s, k, i);
    modal = null;
    if (!r.ok) return fail(r);
    A.play(r.up ? 'win1' : 'tap'); buzz(12); floatText(beastEl(k, i), V.HEART, 'love');
    toast(r.up ? `${E.callOf(s, k, i)}รักคุณเพิ่มเป็น ${r.hearts} หัวใจ` : `${E.callOf(s, k, i)}ชอบมาก`); done();
  },
  nameask(k) { const i = still(k); if (i < 0) return act(gone); popup(V.nameBox(s, k, i)); },
  namesave(k) { const i = still(k), el = $('#pname'), r = i < 0 ? gone : E.nameIt(s, k, i, el ? el.value.normalize('NFC') : ''); act(r, 'up', () => (r.n ? `ชื่อ${r.n}แล้ว` : 'ลบชื่อแล้ว')); },
  sellgold(k, q) { const r = E.sellGold(s, k, +q); if (!r.ok) return fail(r); A.play('coin'); toast(`ขายได้ ${r.got.toLocaleString('en-US')} เหรียญ`); done(); },
  room(k) { popup(V.askRoom(s, k)); },
  care(k) { popup(V.askCare(s, k)); },
  staff(w) { popup(V.askStaff(s, w)); },
  widen(k) { act(E.widen(s, k), 'up', () => `คอก${D.ANIMALS[k].name}เลี้ยงได้ ${E.penOf(s, k)} ตัวแล้ว`); },
  buycare(k, c) { // กดซื้อหลายชิ้นต้องมีเงินพอทั้งหมด
    if (s.coins < D.CARE[k].cost * c) return act({ ok: false, why: 'coins', need: D.CARE[k].cost * c });
    let r; for (let i = 0; i < +c; i++) r = E.buyCare(s, k);
    act(r, 'coin', () => `ได้${D.CARE[k].name} ${c} ชิ้น`);
  },
  vita() { act(stocked('vita', () => E.vitamin(s)), 'up', () => 'ให้วิตามินแล้ว ทั้งคอกแข็งแรงขึ้น 3 วัน'); },
  cure(k) { const i = still(k); act(i < 0 ? gone : stocked('med', () => E.cure(s, k, i)), 'up', () => `${D.ANIMALS[k].name}หายแล้ว${i >= 0 && E.mood(s, k, i) === 'ready' ? ' มีของให้เก็บด้วย' : E.mood(s, k, i) === 'hungry' ? ' ให้อาหารต่อได้เลย' : ''}`); },
  pellet(k) { const i = still(k); act(i < 0 ? gone : stocked('pellet', () => E.feedPellet(s, k, i), D.ANIMALS[k].pellet), 'plant', () => `${D.ANIMALS[k].name}กินอาหารเม็ดแล้ว`); },
  sellbeast(k) { const i = still(k); if (i < 0) return act(gone); modal = V.sureSell(s, k, i); A.play('tap'); },
  sold(k) { const i = still(k), r = i < 0 ? gone : E.sellAnimal(s, k, i); act(r, 'coin', () => `ขาย${D.ANIMALS[k].name}ได้ ${r.got.toLocaleString('en-US')} เหรียญ`); },
  hirevet() { const r = E.hireVet(s); act(r, 'level', () => (r.n ? `รักษาให้แล้ว ${r.n} ตัว` : `${D.VET.name}เริ่มเฝ้าคอกแล้ว`)); },
  hirekeep() { const r = E.hireKeeper(s); if (r.ok) levels(r.ups); act(r, 'level', () => `${D.KEEPER.name}เริ่มงานแล้ว`); },
  feedall() {
    const r = E.feedAll(s); if (!r.ok) return r.why === 'food' ? popup(V.kitchen(s)) : fail(r); // ในรางไม่มีเลย พาไปทำ
    A.play('plant'); buzz(12); toast(`ให้อาหาร ${r.n} ตัวแล้ว${r.more ? ' ' + lacks(r) : ''}`); done();
  },
  takeall() { const r = E.takeAll(s); if (!r.ok) return fail(r); A.play(r.gold ? 'win1' : 'pick'); buzz(16); toast('ได้' + Object.entries(r.got).map(([k, q]) => `${D.ANIMALS[k].good} ${q}`).join(' ') + (r.gold ? ` เป็นของทอง ${r.gold}` : '') + (r.ate ? ` กินต่อแล้ว ${r.ate} ตัว` : '')); levels(r.ups); done(); },
  sellall() { modal = V.askSpare(s); A.play('tap'); },
  soldall() { modal = null; const r = E.sellSpare(s); if (!r.ok) return fail(r); A.play('coin'); toast(`ขาย ${r.n} ชิ้น ได้ ${r.got.toLocaleString('en-US')} เหรียญ`); done(); },
  item(k) { const r = E.buyItem(s, k); if (!r.ok) return fail(r); A.play('coin'); toast(`ได้${D.ITEMS[k].name} 1 ชิ้น`); done(); },
  send(id) {
    const from = $(`[data-order="${id}"]`, farm), r = E.send(s, +id);
    if (!r.ok) return fail(r);
    A.play('send'); buzz(18);
    const plus = r.thanks ? `${r.thanks.item ? D.ITEMS[r.thanks.item].name : 'เมล็ด' + D.CROPS[r.thanks.seed].name} +${r.thanks.n}` : '';
    if (ui.screen) toast(`ได้ ${r.got.toLocaleString('en-US')} เหรียญ${plus ? ` แถม${plus}` : ` และ ${r.xp} XP`}`);
    else { paid(from, r); if (plus) setTimeout(() => toast(`ลูกค้าแถม${plus}`), 700); }
    if (r.gift) queue.push({ html: V.giftBox(r.gift, E.giftOf(s)), sound: 'win' + D.RANKS.indexOf(D.ITEMS[r.gift].rank) });
    if (r.heart) queue.push({ html: V.pal(r.heart), sound: 'win2' });
    levels(r.ups); done();
  },
  freeswap() { if (!E.canSwap(s) || s.tut < V.TUTOR.length) return; ui.swap = 'free'; A.play('tap'); },
  swap(id) { const r = ui.swap === 'free' ? E.swapFree(s, +id) : E.useItem(s, 'bell', +id); if (!r.ok) return fail(r); ui.swap = false; A.play('up'); toast('ลูกค้าคนใหม่มาแล้ว'); done(); },
  use(k) {
    if (D.ITEMS[k].aim) { ui.aim = k; ui.screen = ''; A.play('tap'); return; }
    if (k === 'bell') { ui.screen = 'order'; ui.swap = true; A.play('tap'); return; }
    const r = E.useItem(s, k);
    if (!r.ok) return fail(r);
    A.play(k === 'seed' ? 'win1' : 'water'); ui.screen = '';
    say(k === 'can' ? `รดน้ำให้ ${r.n} แปลงแล้ว` : k === 'rain' ? 'เปิดสปริงเกลอร์แล้ว ดินชุ่มทุกแปลง 8 ชั่วโมง' : `ได้เมล็ด${D.CROPS[r.k].name} ${r.n} เมล็ด`);
    if (k === 'seed') ui.seed = r.k;
    done();
  },
  aim(k) { useOn(k, ui.plot); },
  unaim() { ui.aim = ''; },
  stat(k) { const v = E.power(s)[k]; ui.tip = `${D.STATS[k].name} +${v}% คือ${D.STATS[k].does}`; A.play('tap'); },
  godraw(m) { if (modal) next(); ACTS.open('draw'); pickBox(m); },
  async update() { say('กำลังอัปเดต…'); flush(); await Promise.race([cloud(), new Promise((ok) => setTimeout(ok, 2500))]).catch(() => {}); flush(); location.reload(); },
  wearset(q) { const k = E.wearSet(s, +q); if (!k.ok) return fail(k); for (const slot of ['hat', 'shirt']) ui.news.delete(slot + q); A.play('wear'); toast(`ใส่ชุด${D.SETS[q]}แล้ว`); keep(); },
  best() { E.wearBest(s); ui.tip = 'ใส่ชิ้นที่ค่าสูงสุดให้แล้ว'; A.play('wear'); keep(); },
  soil(i) { const r = E.upgradePlot(s, +i); if (!r.ok) return fail(r); A.play('up'); toast(`แปลงที่ ${+i + 1} เป็น${D.SOILS[r.lv - 1].name}แล้ว`); done(); },
  plot() { const r = E.openPlot(s); if (!r.ok) { modal = null; toast(WHY[r.why](r)); return fail(r); } modal = null; ui.page = Math.floor((s.plots.length - 1) / 12); A.play('up'); toast(`เปิดแปลงที่ ${s.plots.length} แล้ว`); done(); },
  house() { const r = E.upgradeHouse(s); if (!r.ok) return fail(r); A.play('level'); toast(`ได้${D.HOUSES[E.houseLv(s) - 1].name}แล้ว`); done(); bump($('.view .hs')); party(); },
  home(k) {
    if (D.HOME[k] && D.HOME[k].event && !E.hasHome(s, k)) return ACTS.buyhome(k); // ของแจก รับได้เลยไม่ต้องถาม
    if (D.HOME[k] && D.HOME[k].season !== undefined && !E.hasHome(s, k)) { if (s.season.due[k]) return ACTS.seasontake(); modal = E.seasonOf(s).item === k ? V.season(s) : V.seasonLater(k); A.play('tap'); return; }
    // ยังไม่มีถามก่อนซื้อ มีแล้วแตะเพื่อใช้หรือเก็บ
    if (!E.hasHome(s, k)) { modal = V.askHome(s, k); A.play('tap'); return; }
    const r = E.useHome(s, k); if (!r.ok) return fail(r);
    A.play('wear'); toast(D.HOME[k].kind === 'suit' ? `${r.on ? 'ใส่' : 'ถอด'}ชุด${D.HOME[k].name} แล้ว` : `${r.on ? 'ใช้' : 'เก็บ'}${D.HOME[k].name}แล้ว`); keep();
  },
  buyhome(k) { const r = E.buyHome(s, k); if (r.ok) { act(r, 'level', () => (D.HOME[k].kind === 'suit' ? `ได้ชุด${D.HOME[k].name} แล้ว` : `ได้${D.HOME[k].name}แล้ว`)); bump($('.view .hs')); party(); } else act(r); },
  wear(slot, r) {
    const k = E.wear(s, slot, +r), nm = D.SLOTS[slot].names[r];
    if (!k.ok && k.why === 'locked' && D.SLOTS[slot] && D.SLOTS[slot].names[r]) { modal = V.askPiece(s, slot, +r); A.play('tap'); return; }
    if (!k.ok) { ui.tip = k.why === 'nopet' ? WHY.nopet() : `ยังไม่มี${nm} สุ่มได้จาก${slot === 'pet' ? 'ไข่สัตว์เลี้ยง' : 'กล่องแต่งตัว'}`; A.play('no'); return; }
    ui.news.delete(slot + r);
    const st = E.statOf(slot, +r);
    ui.tip = k.off ? `ถอด${nm}แล้ว${k.neck ? ' เครื่องประดับถอดตามด้วย' : ''}` : `${nm} ${D.STATS[st].name} +${E.powerOf(slot, +r, s.own[slot + r])}% ${D.STATS[st].does}${slot === 'pet' ? ` · ขโมยผัก ${E.stealPct(s)}%` : slot !== 'shoes' && slot !== 'neck' && E.suited(s) ? ` · ชุดเข้าคู่ ขโมยผัก +${D.STEAL.suit}%` : ''}`;
    A.play('wear'); keep();
  },
  wearnow() {
    const w = ui.got[0], nm = D.SLOTS[w.slot].names[w.r], k = s.on[w.slot] === w.r + 1 ? { ok: true } : E.wear(s, w.slot, w.r);
    ACTS.open('dress'); if (k.ok) ui.news.delete(w.slot + w.r);
    ui.tip = k.ok ? (w.slot === 'pet' ? `${nm}มาอยู่ด้วยแล้ว` : `ใส่${nm}แล้ว`) : WHY.nopet(); A.play(k.ok ? 'wear' : 'no'); keep();
  },
  draw(q) {
    if (ui.phase === 'shake' || performance.now() < quiet) return;
    const r = E.draw(s, ui.machine, +q);
    if (!r.ok) return fail(r);
    keep(); flush(); // ผลออกแล้วบันทึกทันที ปิดเกมกลางคันก็ไม่หาย
    Object.assign(ui, { got: r.got, hold: r.back, phase: 'shake' });
    A.play('shake');
    const show = () => {
      ui.phase = 'show'; ui.hold = 0;
      quiet = performance.now() + 700; // กันแตะรัวจนข้ามผลที่เพิ่งได้
      for (const x of r.got) if (x.fresh) ui.news.add(x.slot + x.r);
      A.play('win' + Math.max(...r.got.map((x) => D.rankOf(x.r)))); buzz(20);
      done();
      const pop = $('#pop');
      if (pop && !calm.matches) pop.animate([{ transform: 'scale(.7)', opacity: 0 }, { transform: 'scale(1.05)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)', opacity: 1 }], { duration: 340, easing: 'ease-out' });
    };
    render();
    if (calm.matches) return show();
    const p = $('#prize');
    if (p) p.animate([0, -9, 9, -11, 11, -7, 7, 0].map((d) => ({ transform: `rotate(${d}deg)` })), { duration: 640, easing: 'ease-in-out' });
    setTimeout(show, 660);
  },
  always() { ui.always = !ui.always; try { localStorage.setItem('veggie-farm:day', ui.always ? '1' : '0'); } catch { /* จำไม่ได้ก็ไม่เป็นไร */ } A.play('tap'); },
  motion() { try { localStorage.setItem('veggie-farm:motion', ui.motion ? '0' : '1'); } catch { /* จำไม่ได้ก็ไม่เป็นไร */ } ui.motion = !ui.motion; document.documentElement.classList.toggle('still-all', !ui.motion); A.play('tap'); },
  flip(k) { s.set[k] = !s.set[k]; A.setSound(s.set.sound, s.set.music); A.wake(); A.play('tap'); keep(); },
  async copy() {
    const c = S.toCode(s), box = $('#code');
    try { await navigator.clipboard.writeText(c); ui.note = 'คัดลอกแล้ว เก็บไว้ในโน้ตหรือส่งให้ตัวเองได้เลย'; } catch { box.value = c; box.select(); ui.note = 'คัดลอกอัตโนมัติไม่ได้ รหัสอยู่ในช่องด้านล่าง กดค้างเพื่อคัดลอก'; }
    render();
  },
  restore() {
    const v = $('#code').value.trim();
    if (!v) { ui.note = 'วางรหัสเซฟในช่องก่อน'; return; }
    const farm = C.parse(v);
    if (farm) { $('#code').value = ''; join(farm); return; }
    const k = S.fromCode(v, time());
    if (!k) { ui.note = 'รหัสไม่ถูกต้องหรือไม่ครบ เซฟเดิมยังอยู่'; A.play('no'); return; }
    s = k; vet(); const r = E.advance(s, time()); $('#code').value = ''; Object.assign(ui, { seed: E.unlocked(s).at(-1), page: 0, note: 'กู้เซฟเรียบร้อย', aim: '', got: [] }); settle(); greet(r); keep(); flush();
  },
  online() {
    solo(false);
    if (!C.link(C.newCode(), 0, true)) { ui.note = 'เครื่องนี้บันทึกข้อมูลไม่ได้'; return; }
    ui.cloud = C.info(); ui.cloudState = 'wait'; ui.note = ''; A.play('up'); cloud();
  },
  offline() { solo(true); C.unlink(); ui.cloud = null; toast('เลิกใช้แล้ว เซฟทั้งสองที่ยังอยู่'); A.play('tap'); },
  async farmcode() {
    try { await navigator.clipboard.writeText(ui.cloud.code); toast('คัดลอกแล้ว ไปวางในหน้าตั้งค่าของอีกเครื่อง'); } catch { ui.peek = true; toast('คัดลอกไม่ได้ กดค้างที่รหัสแทน'); }
    render();
  },
  mine() {
    const r = rival; rival = null; next(); A.play('tap');
    if (!r) return;
    if (r.code) C.link(r.code, r.ver, true); else C.keepMine(r.ver);
    ui.cloud = C.info(); ui.cloudState = 'wait'; cloud();
  },
  theirs() {
    const r = rival; rival = null; next();
    if (!r) return;
    if (r.code) C.link(r.code, r.ver, false); else C.took(r.ver);
    become(r.k); ui.cloud = C.info(); ui.cloudState = 'ok'; A.play('up'); say('ใช้เซฟออนไลน์แล้ว');
  },
  reset() {
    const t = performance.now();
    if (!ui.sure || t - ui.sure < 900) { ui.sure = t; ui.note = ui.cloud ? 'ฟาร์มใหม่จะไม่ต่อกับเซฟออนไลน์เดิม คัดลอกรหัสฟาร์มไว้ก่อน ถ้าอยากกลับมาเล่นต่อ' : 'ลบแล้วกู้คืนไม่ได้ ถ้ายังไม่ได้คัดลอกรหัสเซฟ'; return; } // แตะรัวต้องไม่ลบเซฟ ต้องหยุดก่อนแล้วแตะอีกครั้ง
    const set = s.set;
    C.unlink(); ui.cloud = null; // เซฟออนไลน์เดิมต้องไม่ถูกฟาร์มใหม่ทับ
    S.wipe(); s = Object.assign(E.newState(time()), { set });
    Object.assign(ui, { seed: 'bung', page: 0, screen: '', sure: false, note: '', aim: '', got: [], qty: 1, sayOn: false }); settle(); keep(); flush();
  }
};
document.addEventListener('click', (e) => {
  A.wake();
  const b = e.target.closest('[data-act]'), p = e.target.closest('[data-plot]');
  if (performance.now() < deaf || (e.detail && slip(e, b ? (b.closest('.top') ? 'top' : b.dataset.act) : p ? '#' + p.dataset.plot : ''))) return;
  adopt();
  if ((b ? !b.disabled : p) && late(b && b.dataset.act, p && +p.dataset.plot)) { tapped = null; return; }
  if (b && !b.disabled) {
    const [k, ...a] = b.dataset.act.split(':');
    if (k !== 'reset') ui.sure = false;
    ACTS[k](...a);
    render();
    return;
  }
  if (!p) return;
  const i = +p.dataset.plot, t = tapped;
  tapped = null;
  if (t && t.i === i) onPlot(t.kind, i, true);
  else if (e.detail === 0) onPlot(intent(i), i, true); // กดจากแป้นพิมพ์หรือโปรแกรมอ่านจอ
});
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'pname' && !e.isComposing) { e.preventDefault(); const b = $('[data-act^="namesave"]'); if (b) b.click(); return; } if (e.key === 'Enter' && e.target.id === 'fname' && !e.isComposing) { e.target.blur(); ACTS.join(); render(); return; } if (e.key === 'Escape' && (modal || ui.screen || ui.aim)) { if (!modal && !ui.screen) ACTS.unaim(); else ACTS.close(); render(); } });
addEventListener('pointerdown', () => { if (!asking && time() - s.at < 90000 && E.recall(s)) keep(1); }); // เครื่องเพิ่งตื่น เวลาที่หายไปยังไม่ได้เดิน ต้องรอเดินก่อน ไม่งั้นลุงได้โควตาเกิน 1 รอบ
document.addEventListener('contextmenu', (e) => { if (e.target.closest('#app') && e.target.nodeName !== 'TEXTAREA') e.preventDefault(); });

// ---------- เริ่มเกม ----------
// บางแอปที่เปิดเว็บในตัว (เช่น LINE บน Android) ขยายตัวอักษรตามค่าของเครื่อง ปุ่มจะล้น: ยอมให้ใหญ่ขึ้นได้ไม่เกิน 10%
{
  const probe = document.createElement('i');
  probe.style.cssText = 'position:absolute;visibility:hidden;font:100px/1 Mali;';
  probe.textContent = 'ก';
  document.body.append(probe);
  const zoom = probe.offsetHeight / 100;
  probe.remove();
  if (zoom > 1.1) document.documentElement.style.setProperty('--k', (1.1 / zoom).toFixed(3));
}
A.setSound(s.set.sound, s.set.music);
if (!firstRun) vet();
const back = firstRun ? { ripe: 0, away: 0, picked: [], ups: [] } : E.advance(s, time());
ui.seed = E.unlocked(s).filter((k) => s.seeds[k]).at(-1) || E.unlocked(s).at(-1);
greet(back);
try { // ประกาศแพตช์: คนที่เพิ่งเล่นครั้งแรกไม่ต้องเห็น
  const k = 'veggie-farm:news';
  if (!firstRun && s.tut >= 5 && localStorage.getItem(k) !== D.NEWS.v) { queue.unshift({ html: V.patch(), sound: 'win2' }); heard(E.seasonWeek(s.at)); // ประกาศแพตช์เล่าเรื่องฤดูแล้ว ไม่ต้องขึ้นซ้อนกัน
    if (!modal) news(); }
  localStorage.setItem(k, D.NEWS.v);
} catch { /* ไม่มีที่เก็บ ไม่ต้องประกาศ */ }
tellRanch(); if (!modal) news();
if (S.trouble) say(S.trouble === 'bak' ? 'เซฟล่าสุดเสียหาย ใช้ชุดสำรองแทนแล้ว' : 'เซฟเดิมเปิดไม่ได้ เริ่มเกมใหม่ให้ก่อน', 9000);
else if (skew) say('นาฬิกาเครื่องไม่ตรง ใช้เวลาจากเว็บแทน', 6000);
nudge();
tutorStep();
render();
keep(1); flush(); // แปลงเซฟรุ่นเก่าเป็นแบบใหม่ และรู้ตั้งแต่แรกว่าเครื่องนี้บันทึกได้ไหม
document.documentElement.classList.add('ready');
// เพิ่งปิดไปไม่นานหรือเล่นครั้งแรก: เข้าเกมได้เลย ถามเวลาเว็บทีหลัง ถ้านาฬิกาเพี้ยนให้เลื่อนเวลาในเซฟตาม ผักจะได้ไม่โตพรวด
if (!long) S.webSkew().then((k) => { if (k === null) return; sure = true; if (!k || asking) { if (vet()) { settle(); keep(1); render(); } return; } skew = k; s.at += k; if (s.rainUntil) s.rainUntil += k; if (s.helper) s.helper.until += k; if (s.guard) s.guard.until += k; if (s.police) s.police += k; for (const q of ['vet', 'vita', 'calm']) if (s.ranch[q]) s.ranch[q] += k; if (s.ranch.keep) s.ranch.keep.until += k; keep(1); });

setInterval(() => {
  if (document.hidden) return;
  const r = pass();
  if (!r) return;
  chores(r); penTalk(r);
  if (E.seeSick(s)) keep(1);
  if (r.ripe > 0) A.play('ripe');
  if (s.bugs.length && E.landBugs(s)) keep(1);
  const help = E.rescue(s);
  if (help.ok) { say('ป้าแดงแบ่งเมล็ดผักบุ้งให้ 3 เมล็ด ลองใหม่อีกครั้งนะ'); keep(1); }
  tutorStep();
  if (!modal && !ui.screen) nudge();
  measure = true;
  if (modal && modal.startsWith('<section class="modal kitchen"')) modal = V.kitchen(s); // คนเลี้ยงสัตว์ทำอาหารหรือให้กินระหว่างเปิดครัวอยู่ ตัวเลขต้องตรง
  if (ui.phase !== 'shake' && (modal || ui.screen !== 'set')) render();
}, 1000);
setInterval(flush, 15000);
over.addEventListener('wheel', (e) => { const r = e.target.closest('.range'); if (r && Math.abs(e.deltaY) > Math.abs(e.deltaX)) r.scrollLeft += e.deltaY; }, { passive: true }); // เมาส์เลื่อนทุ่งด้วยล้อ
setInterval(() => { if (ui.screen !== 'barn' || modal || document.hidden || calm.matches) return; if (clockSky() === 'night' && Math.random() < 0.7) return; M.stroll(s, performance.now()); render(); }, 2800); // สัตว์เดินเล่น กลางคืนเดินน้อย
setInterval(() => { if (!document.hidden) lookNew(600000); }, 60000);
setInterval(() => { if (!document.hidden && !asking) cloud(); }, 60000);
cloud(true);
addEventListener('online', () => cloud(true));
document.addEventListener('visibilitychange', () => {
  A.setAway(document.hidden);
  if (document.hidden) { flush(); cloud(); return; }
  adopt();
  wake();
  lookNew(60000);
  if (Date.now() - met > 30000) cloud(true);
});
addEventListener('pagehide', flush);
addEventListener('resize', () => { measure = true; render(); });
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
// เปิดหน้าแต่งตัวกับคอกครั้งแรกไม่กระตุก: ตอนว่างมือเปิดไฟล์ภาพของสองหน้านี้ทีละภาพแล้วถือไว้ ไม่ถอดภาพล่วงหน้า แตะจออยู่หรือมีหน้าอื่นเปิดอยู่ก็รอก่อน
const kept = []; let felt = 0;
for (const k of ['pointerdown', 'pointerup']) addEventListener(k, () => { felt = performance.now(); }, { passive: true, capture: true });
function warm(list) {
  const next = () => setTimeout(go, 160);
  const go = () => {
    if (!list.length) return;
    if (document.hidden || modal || ui.screen || performance.now() - felt < 1500) return setTimeout(go, 1000);
    const i = new Image(); kept.push(i); i.onload = i.onerror = next; i.src = list.shift();
  };
  go();
}
setTimeout(() => {
  const html = V.dress(s, ui) + (s.level >= D.PEN_LV ? V.barn(s, clockSky(), performance.now()) : '');
  warm([...new Set(html.match(/art\/[\w-]+\.svg/g))]);
}, 4000);
// ภาพทั้งหมดถูกเก็บไว้ในเครื่องโดย sw.js อยู่แล้ว ที่นี่แค่ดาวน์โหลดเผื่อเครื่องที่ใช้ sw ไม่ได้ ไม่ถอดภาพล่วงหน้า เพราะทำให้เกมกระตุกช่วงแรก
if (!('serviceWorker' in navigator)) setTimeout(async () => {
  try { for (const f of Object.keys(await (await fetch('files.json')).json())) if (f.startsWith('art/')) await fetch(f, { priority: 'low' }).then((r) => r.blob()); } catch { /* ออฟไลน์ ไม่ต้องโหลดล่วงหน้า */ }
}, 4000);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
