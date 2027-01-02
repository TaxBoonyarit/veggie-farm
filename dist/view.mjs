// สร้าง HTML ของแต่ละหน้าจาก state อย่างเดียว ไม่เก็บสถานะและไม่แตะ DOM
import * as M from './meadow.mjs';
import * as D from './data.mjs';
import * as E from './engine.mjs';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const n = (v) => Math.floor(v).toLocaleString('en-US');
export const img = (name, cls = '', alt = '') => `<img class="${cls}" src="art/${name}.svg" alt="${esc(alt)}" draggable="false">`;
export function clock(sec, spoken) { // spoken = ข้อความสำหรับโปรแกรมอ่านจอ
  const t = sec > 0 ? Math.max(1, Math.ceil(sec - 0.3)) : 0; // เกมเดินทุก 1 วินาทีพอดี เผื่อเศษไว้ เลขจะได้ไม่ค้างแล้วข้ามทีละ 2
  if (t < 60) return t + ' วิ';
  if (t < 600 && !spoken) return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); // ต่ำกว่า 10 นาทีนับเป็นวินาที จะได้เห็นว่าเวลาเดิน
  if (t <= 3540) return Math.ceil(t / 60) + ' นาที';
  if (t < 3600) return '1 ชม.';
  const h = Math.floor(t / 3600), m = Math.ceil((t % 3600) / 60);
  return m === 60 ? h + 1 + ' ชม.' : h + ' ชม.' + (m ? ' ' + m + ' น.' : '');
}
export const longClock = (sec) => (sec < 60 ? sec + ' วินาที' : sec < 3600 ? sec / 60 + ' นาที' : sec / 3600 + ' ชั่วโมง');
const coin = (v, cls = '') => `<span class="coin ${cls}">${img('item-coin')}<b>${typeof v === 'number' ? n(v) : v}</b></span>`;
const btn = (act, label, cls = '', more = '') => `<button type="button" class="btn ${cls}" data-act="${act}" ${more}>${label}</button>`;
const X = '<button type="button" class="round" data-act="close" aria-label="ปิด"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4L16 16M16 4L4 16"/></svg></button>';
const CUP = '<svg class="cup" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 6H3.500C3.500 10 5 12 8 12.300M17 6H20.500C20.500 10 19 12 16 12.300" fill="none"/><path d="M6.500 3H17.500V9.500C17.500 13 15 15.500 12 15.500S6.500 13 6.500 9.500Z"/><path d="M12 15.500V18.500M8 21H16V18.500H8Z"/></svg>';
const badge = (v, cls = '') => (v ? `<i class="dot ${cls}">${v > 99 ? '99+' : v}</i>` : '');

// ---------- ตัวละครและสัตว์เลี้ยง ----------
const fill = (p) => `transform:translateX(${Math.min(1, Math.max(0, p)) * 100 - 100}%)`; // แถบความคืบหน้า: เลื่อนแทนการเปลี่ยน width จะได้ไม่ต้องจัดหน้าใหม่ทุกเฟรม
export const aura = (rank, cls = '', still = false) => (rank ? `<span class="aura ${rank} ${cls} ${still ? 'still' : ''}" aria-hidden="true">${still ? '' : ''}${img('aura-' + rank + '-1')}${img('aura-' + rank + '-2')}${img('aura-' + rank + '-3')}</span>` : '');
export function manLayers({ hat, shirt, shoes, suit }) { // ชื่อภาพจากหลังไปหน้า suit = ชุดแฟชั่นสวมทับหมวกกับเสื้อ
  if (suit) return ['f-shade', 'f-hairback', (shoes === 0 || shoes === 1 || shoes === 3) && 'f-legs', shoes === 0 && 'f-feet', 'f-arms', 'f-suit' + suit, shoes && 'f-shoes' + shoes, 'f-head', 'f-suithat' + suit].filter(Boolean);
  return ['f-shade', shirt === 5 && 'f-cape', 'f-hairback', (shoes === 0 || shoes === 1 || shoes === 3) && 'f-legs', shoes === 0 && 'f-feet', 'f-arms', 'f-shirt' + shirt, shoes && 'f-shoes' + shoes, 'f-head', (hat === 0 || hat === 3) && 'f-ahoge', hat === 2 && 'f-cord', hat && 'f-hat' + hat].filter(Boolean);
}
export const petLayers = (p, neck) => (p ? ['p-shade', neck === 5 && 'p-neck5b', 'p-body' + p, neck && 'p-neck' + neck, 'p-head' + p].filter(Boolean) : []);
export const farmer = (on, cls = '') => `<span class="stack man ${cls}" aria-hidden="true">${manLayers(on).map((k) => (/^f-(head|hat|hair|ahoge|cord|suithat)/.test(k) ? img(k, 'hd') + (k === 'f-head' ? img('f-blink', 'hd lid') : '') : img(k, /^f-(shirt|suit\d|arms|cape)/.test(k) ? 'bd' : ''))).join('')}</span>`; // hd ผงกหัว bd หายใจ lid กะพริบตา
export const pet = (p, neck, cls = '') => (p ? `<span class="stack pet ${cls}" aria-hidden="true">${petLayers(p, neck).map((k) => img(k, k.startsWith('p-head') ? 'hd' : k === 'p-shade' ? '' : 'bd')).join('')}</span>` : '');
const topRank = (s, slots) => { const m = Math.max(...slots.map((k) => (s.on[k] ? D.rankOf(s.on[k] - 1) + 1 : 0))); return m >= 3 ? D.RANKS[m - 1] : ''; };
export const heroAura = (s) => topRank(s, ['hat', 'shirt', 'shoes']);
export const petAura = (s) => (s.on.pet ? topRank(s, ['pet', 'neck']) : '');
// บ้านกับลานบ้าน: ทุกชิ้นใช้กรอบเดียวกัน ซ้อนกันพอดี ยังไม่แต่งลานก็เป็นรูปบ้านรูปเดียว
export const houseArt = (s) => `house-${E.houseLv(s)}${E.roofOf(s) ? '-r' + E.roofOf(s) : ''}`;
export function homeView(s, cls = '', alt = '') {
  const yard = E.yardOf(s);
  return yard.length ? `<span class="lot ${cls}">${yard.includes('fence') ? img('yard-fence') : ''}${img(houseArt(s), 'h', alt)}${yard.filter((k) => k !== 'fence').map((k) => img('yard-' + k)).join('')}</span>` : img(houseArt(s), cls, alt);
}

// ---------- หน้าฟาร์ม ----------
export function hud(s) {
  const need = D.xpNeed(s.level);
  return `<div class="hud"><button type="button" class="pill lv" data-act="open:me" aria-label="ฟาร์มของฉัน เลเวล ${s.level} อีก ${need - s.xp} แต้มถึงเลเวลถัดไป"><span class="lvnum">${s.level}</span><span class="xp"><span style="${fill(s.xp / need)}"></span></span></button>
<button type="button" class="round" data-act="open:set" aria-label="ตั้งค่า">${img('item-tset')}</button>
<div class="pill money" id="money" aria-label="${n(s.coins)} เหรียญ">${img('item-coin')}<b>${n(s.coins)}</b></div></div>`;
}
const hours = (sec) => (sec < 3600 ? Math.ceil(sec / 60) + ' น.' : Math.round(sec / 3600) + ' ชม.');
const basketOf = (s) => D.CROP_KEYS.reduce((a, k) => a + (s.basket[k] || 0), 0);
// ปุ่มเล็กมุมซ้าย: ตะกร้า คนสวน และสปริงเกลอร์ที่กำลังทำงาน
function chips(s) {
  const have = basketOf(s), on = E.helperOn(s), job = on && (s.helper.until - s.at) / 1000, wet = (s.rainUntil - s.at) / 1000;
  return `<div class="chips"><button type="button" class="chip" id="basket" data-act="open:book" aria-label="สมุดเก็บเกี่ยว ในตะกร้ามีผัก ${n(have)}">${img('item-tbasket')}<b>${have > 999 ? '999+' : have}</b></button>${s.level >= D.HELPER.lv ? `<button type="button" class="chip ${on ? 'busy' : ''}" data-act="open:helper" aria-label="${on ? `คนสวนทำงานอยู่ เหลืออีก ${clock(job, true)}` : 'จ้างคนสวน'}${safe(s) ? ' มีคนเฝ้าสวน' : ''}">${img('item-helper')}<b>${on ? hours(job) : 'จ้าง'}</b>${safe(s) ? SHIELD : ''}</button>` : ''}${wet > 0 ? `<div class="chip wet" role="img" aria-label="สปริงเกลอร์ทำงานอีก ${clock(wet, true)}">${img('item-rain')}<b>${hours(wet)}</b></div>` : ''}</div>`;
}
// ป้ายบนปุ่มคอกในแถบล่าง: ยังไม่มีสัตว์ > ป่วย > เก็บได้ > หิว
function penDot(s) {
  const eggs = E.readyOf(s);
  return !E.herdOf(s).length ? '<i class="dot">ใหม่</i>' : E.sickOf(s) ? '<i class="dot">ป่วย</i>' : eggs ? badge(eggs, 'soft') : E.hungryOf(s) ? '<i class="dot">หิว</i>' : '';
}
// ฟ้าตามเวลา ทุ่งตามฤดู t = morn day dusk night
const sky = (s, t) => `<div class="sky">${img('sky-' + t, 'bg')}${img('land-' + E.seasonAt(s.at).k, 'bg land')}</div>`;
export function strip(s, t = 'day') {
  return `<div class="strip">${sky(s, t)}${hud(s)}
<button type="button" class="hero" data-act="open:dress" aria-label="แต่งตัวและสัตว์เลี้ยง"><span class="one">${aura(heroAura(s))}${farmer(E.lookOf(s))}</span>${s.on.pet ? `<span class="one">${aura(petAura(s))}${pet(s.on.pet, s.on.neck)}</span>` : ''}</button>
<button type="button" class="home" data-act="open:up" aria-label="อัปเกรดบ้านและแปลง">${homeView(s)}</button>
${E.helperOn(s) ? img('helper', 'hand') : ''}${chips(s)}</div>`;
}
export function tickets(s) {
  return `<div class="tickets" id="tickets">${s.orders.map((o) => {
    const ok = E.canSend(s, o), who = D.PEOPLE[o.who];
    const list = o.need.map((q) => `${D.STUFF[q.k].name} ${Math.min(E.haveOf(s, q.k), q.n)} จาก ${q.n}`).join(' ');
    return `<button type="button" class="ticket ${ok ? 'ready' : ''}" data-order="${o.id}" data-act="${ok ? 'send:' + o.id : 'open:order'}" aria-label="${ok ? `ส่งผักให้${who.short} ได้ ${E.payOf(s, o)} เหรียญ` : `${who.short}อยากได้ ${list}`}"><span class="who">${img('face-' + o.who)}</span><em>${who.short}</em>${ok ? `<span class="go"><b>ส่งเลย</b>${coin(E.payOf(s, o))}</span>` : `<span class="needs n${o.need.length}">${o.need.map((q) => `<span class="${E.haveOf(s, q.k) >= q.n ? 'full' : ''}">${img(D.STUFF[q.k].pic)}<b>${Math.min(E.haveOf(s, q.k), q.n)}/${q.n}</b></span>`).join('')}</span>`}</button>`;
  }).join('')}</div>`;
}
// ภารกิจ 7 วันแรก: แถบบาง ๆ ใต้ลูกค้า ครบแล้วแตะรับ (div อยู่ตลอด ว่างแล้วซ่อนเอง การวาดซ้ำจะได้ไม่สลับช่อง)
const QUEST = { harvest: ['item-tbasket', 'เก็บผัก'], orders: ['face-a', 'ส่งออเดอร์'], draws: ['item-box', 'สุ่มของ'] };
const prizes = (s, q) => `${q.item ? `<span>${img('item-' + q.item)}<b>${q.q}</b></span>` : ''}${q.seeds ? `<span>${img('icon-' + (q.crop || E.unlocked(s).at(-1)))}<b>${q.seeds}</b></span>` : ''}`;
export function questBar(s) {
  const q = s.tut >= TUTOR.length && !E.seasonDue(s) ? E.questOf(s) : null;
  if (!q) return seasonBar(s);
  const ok = q.have >= q.n;
  return `<div class="quest"><button type="button" class="${ok ? 'ok' : ''}" data-act="${ok ? 'quest' : 'quests'}" aria-label="ภารกิจวันที่ ${q.day} ${QUEST[q.kind][1]} ${q.have} จาก ${q.n}${ok ? ' รับรางวัลได้' : ''}"><i>วัน ${q.day}</i><b>${QUEST[q.kind][1]} ${q.have}/${q.n}</b>${ok ? '<em>รับรางวัล</em>' : `<span class="prize2">${prizes(s, q)}</span>`}</button></div>`;
}
// เป้าประจำฤดู ใช้แถบเดียวกับภารกิจ 7 วัน ขึ้นเมื่อไม่มีภารกิจ
function seasonBar(s) {
  const due = E.seasonDue(s), was = D.SEASONS.find((x) => x.item === due), q = was ? { ...was, have: was.goal, n: was.goal } : E.seasonOf(s), ok = !!due;
  if (s.tut < TUTOR.length || s.level < D.SEASON.lv || q.done) return '<div class="quest"></div>';
  return `<div class="quest"><button type="button" class="${ok ? 'ok' : ''}" data-act="${ok ? 'seasontake' : 'season'}" aria-label="${q.name} เก็บผักประจำฤดู ${q.have} จาก ${q.n}${ok ? ' รับรางวัลได้' : ''}"><i class="${q.k}">${q.name.slice(3)}</i><b>เก็บผัก ${q.have}/${q.n}</b><span class="prize2">${ok ? '' : q.crops.map((k) => `<span>${img('icon-' + k)}</span>`).join('')}</span>${ok ? '<em>รับรางวัล</em>' : ''}</button></div>`;
}
export function season(s) {
  const q = E.seasonOf(s), low = q.crops.filter((k) => D.CROPS[k].lv > s.level);
  return `<section class="modal season" role="dialog" aria-label="${q.name}"><h1>${q.name}</h1><p>เหลืออีก ${q.left > 86400 ? Math.ceil(q.left / 86400) + ' วัน' : clock(q.left, true)}</p><div class="veggies">${q.crops.map((k) => `<span class="${low.includes(k) ? 'shut' : ''}">${img('icon-' + k)}<b>${D.CROPS[k].name}</b></span>`).join('')}</div><p>ผักประจำฤดูโตไวขึ้น ${D.SEASON.grow}%<br>${q.does}</p><div class="aim2">${img('deco-' + q.item)}<div><b>${D.HOME[q.item].name}</b><small>${q.done ? 'ได้แล้ว' : `เก็บผักประจำฤดู ${q.have}/${q.n}`}</small><span class="bar"><span style="${fill(q.done ? 1 : q.have / q.n)}"></span></span></div></div>${E.seasonDue(s) ? btn('seasontake', 'รับรางวัล', 'gold wide') : btn('close', 'ลุยเลย', 'gold wide')}</section>`;
}
export const seasonWon = (s, k) => `<section class="modal" role="dialog" aria-label="เป้าประจำฤดูสำเร็จ"><h1>ได้${D.HOME[k].name}แล้ว</h1><span class="gift wide pc yard">${img('deco-' + k)}</span><p>ตั้งไว้ที่ลานบ้านแล้ว<br>เก็บหรือตั้งใหม่ได้ที่แต่งบ้าน</p>${btn('close', 'เย้', 'gold wide')}</section>`;
export const seasonLater = (k) => `<section class="modal" role="dialog" aria-label="${D.HOME[k].name}"><h1>${D.HOME[k].name}</h1><span class="gift wide pc yard">${img('deco-' + k)}</span><p>เก็บผักประจำฤดูครบ ${D.SEASONS[D.HOME[k].season].goal}<br>ใน${D.SEASONS[D.HOME[k].season].name} ได้ฟรี</p>${btn('close', 'ปิด', 'gold wide')}</section>`;
export function quests(s) {
  const q = E.questOf(s);
  return `<section class="modal quests" role="dialog" aria-label="ภารกิจ 7 วัน"><h1>ภารกิจ 7 วัน</h1><ol>${D.QUESTS.map((k, i) => `<li class="${i < s.quest.n ? 'did' : i === s.quest.n ? 'now' : ''}"><i>${i < s.quest.n ? '✓' : i + 1}</i><b>${QUEST[k.kind][1]} ${i === s.quest.n && q ? q.have + '/' : ''}${k.n}</b><span class="prize2">${prizes(s, k)}</span></li>`).join('')}</ol>${btn('close', 'ลุยเลย', 'gold wide')}</section>`;
}
export const questWon = (s, r) => `<section class="modal" role="dialog" aria-label="ภารกิจสำเร็จ"><h1>ภารกิจวันที่ ${r.day} สำเร็จ</h1><div class="loot col">${r.item ? `<span>${img('item-' + r.item)}<b>${D.ITEMS[r.item].name} +${r.q}</b></span>` : ''}${r.seeds ? `<span>${img('icon-' + r.crop)}<b>เมล็ด${D.CROPS[r.crop].name} +${r.seeds}</b></span>` : ''}</div>${r.day < D.QUESTS.length ? '<p class="note">พรุ่งนี้มีภารกิจใหม่</p>' : '<p class="note">ครบ 7 วันแล้ว เก่งมาก</p>'}${btn('close', 'เย้', 'gold wide')}</section>`;
export function plotView(s, i) {
  const p = s.plots[i];
  const max = D.HOUSES[s.house - 1].plots;
  if (!p) {
    if (i >= max) return { cls: 'shut', html: `${img('item-lock', 'lock')}<span class="price">อัปบ้าน</span>`, label: `แปลง ${i + 1} ต้องอัปบ้านก่อน` };
    return { cls: 'shut next', html: `<span class="plus">+</span>${coin(D.plotCost(i + 1), 'price')}`, label: `เปิดแปลงที่ ${i + 1} ราคา ${D.plotCost(i + 1)} เหรียญ` };
  }
  const wet = E.isWet(s, p), soil = img(`plot-${p.lv}-${wet ? 'wet' : 'dry'}`, 'soil');
  if (!p.k) return { cls: 'empty', html: soil + (wet ? '' : '') + '<span class="tag idle">ว่าง</span>', label: `แปลง ${i + 1} ว่าง` };
  const c = D.CROPS[p.k], st = E.stageOf(p), ripe = st === 3;
  const tag = ripe ? '<span class="tag ripe">เก็บได้</span>' : `<span class="tag">${clock(E.leftOf(s, p)).replace(/(?<=ชม\.)( .+)$/, '<i>$1</i>')}</span>`;
  return {
    cls: (p.bug ? 'buggy ' : '') + (ripe ? 'ripe' : wet ? 'grow' : 'grow thirsty'),
    html: `${soil}${img(st === 1 ? 'veg-sprout' : `veg-${p.k}-${st}`, 'veg')}${!ripe && !wet ? img('ui-drop', 'drop') : ''}${p.x2 ? '<span class="x2">x2</span>' : ''}${p.fed && !ripe ? img('item-fert', 'fed') : ''}${p.bug ? img('prank-' + p.bug.k, 'bug') : ''}${tag}`,
    label: `แปลง ${i + 1} ${c.name} ${ripe ? 'เก็บได้' : 'อีก ' + clock(E.leftOf(s, p), true) + (wet ? '' : ' ดินแห้ง')}${p.bug ? ' มี' + D.PRANKS[p.bug.k].name : ''}`
  };
}
// โชว์เฉพาะแปลงที่มีกับช่องเปิดแปลงถัดไป 1 ช่อง แปลงจะได้ใหญ่เต็มจอ
export function field(s, page, ui) {
  if (ui.all) page = 0; // จอใหญ่เห็นครบทุกแปลง ไม่ต้องสลับสวน
  const to = Math.min(ui.all ? 24 : page * 12 + 12, s.plots.length + (s.plots.length < 24 ? 1 : 0));
  let h = '';
  for (let i = page * 12; i < to; i++) { const v = plotView(s, i); h += `<button type="button" class="plot ${v.cls}" data-plot="${i}" aria-label="${v.label}"${!s.plots[i] && s.tut < TUTOR.length ? ' style="visibility:hidden"' : ''}>${v.html}</button>`; } // ระหว่างสอนเล่นซ่อนช่องเปิดแปลงไว้ก่อน ป้ายสอนทับอยู่
  return `<div class="field"><div class="ground"></div><div class="grid" id="grid">${h}</div><div class="say ${ui.sayOn ? '' : 'off'} ${s.tut < TUTOR.length ? 'high' : ''}" id="say" role="status" aria-live="polite">${esc(ui.msg)}</div></div>`;
}
const seedTime = (t) => (t < 60 ? t + ' วิ' : t < 3600 ? t / 60 + ' นาที' : t / 3600 + ' ชม.');
export function canUp(s) { // มีเงินพอขยายแปลงหรือบ้านหรือยัง
  const h = D.HOUSES[E.houseLv(s) - 1], next = D.HOUSES[E.houseLv(s)];
  return s.plots.length < h.plots ? s.coins >= D.plotCost(s.plots.length + 1) : !!next && s.coins >= next.cost;
}
// ---------- คอกสัตว์ ----------
const coatOf = (c) => (c ? '-c' + c : '');
const beast = (s, k, i, nap) => { // แกะเพิ่งตัดขนตัวจะเกลี้ยง
  const m = E.mood(s, k, i), c = coatOf(E.palOf(s, k, i).c);
  return m === 'sick' && !c ? img('sick-' + k) : img((m === 'baby' ? 'baby-' + k : k === 'sheep' && (m === 'hungry' || s.barn[k][i].done < D.ANIMALS[k].time * 0.6) ? 'pet-sheep-0' : 'pet-' + k) + c + (nap ? '-z' : ''), m === 'sick' ? 'pale' : '');
};
const goodsOf = (s) => D.HERD.reduce((a, k) => a + E.spare(s, k) + (s.meadow.gold[k] || 0), 0);
const TAG = { ready: 'เก็บได้', hungry: 'หิว', sick: 'ป่วย' };
const lifeOf = (s, k, i, m) => (m === 'grow' ? E.penLeft(s, k, i) : m === 'baby' ? E.peek(s, k, i).baby : 0);
const bagOf = (s, k) => s.ranch.bag[k] || 0;
export const HEART = '<svg class="hrt" viewBox="0 0 20 18" aria-hidden="true"><path d="M10 17C3 12 1 8.500 1 5.500C1 2.500 3.200 1 5.500 1C7.500 1 9 2 10 4C11 2 12.500 1 14.500 1C16.800 1 19 2.500 19 5.500C19 8.500 17 12 10 17Z"/></svg>';
const loves = (s, k, i) => { const h = E.loveOf(E.palOf(s, k, i)); return `<span class="hearts" role="img" aria-label="ผูกพัน ${h} จาก ${D.LOVE.steps.length} หัวใจ">${D.LOVE.steps.map((_, j) => `<i class="${j < h ? 'got' : ''}">${HEART}</i>`).join('')}</span>`; };
const DECOR = [['m-tree', 4, 60, 92], ['m-pond', 62, 96, 128], ['m-hay', 88, 58, 66], ['m-trough', 40, 82, 84], ['m-tree', 96, 78, 86]]; // ภาพ, ซ้าย %, ล่าง %, กว้าง u
export function barn(s, t = 'day', now = 0) {
  const herd = E.herdOf(s), ready = E.readyOf(s), hungry = E.hungryOf(s), any = herd.length, w = M.wide(s), big = M.grand(s);
  const soon = Math.min(...herd.map(([k, i]) => (E.mood(s, k, i) === 'grow' ? E.penLeft(s, k, i) : Infinity)));
  const one = ([k, i]) => {
    const q = D.ANIMALS[k], m = E.mood(s, k, i), a = M.spotOf(s, k, i), p = E.palOf(s, k, i), calm = m === 'grow' || m === 'baby', love = calm && !E.petted(s, k, i), nap = t === 'night' && calm && a.till <= now;
    const say = m === 'ready' ? img('good-' + k) : m === 'hungry' ? img('feed-' + q.food) : love ? HEART : '';
    const what = `${E.callOf(s, k, i)} ${m === 'ready' ? `เก็บ${q.good}ได้` : TAG[m] || (love ? 'ลูบหัวได้' : (m === 'baby' ? 'โตในอีก ' : 'อีก ') + clock(lifeOf(s, k, i, m), true))}`;
    const size = big * M.SIZE[k] * (m === 'baby' ? M.YOUNG : 1) * (1 - a.y * 0.16);
    return `<button type="button" class="beast ${m} ${a.till > now ? 'go' : ''} ${a.right ? 'right' : ''} ${nap ? 'nap' : ''}" data-act="animal:${k}:${i}" data-beast="${k}:${i}" data-uid="${a.id}" aria-label="${esc(what)}" style="--x:${(a.x * 100).toFixed(1)};--y:${(3 + a.y * 80).toFixed(1)};z-index:${100 - Math.round(a.y * 90) + (calm ? 0 : 100) + (M.SIZE[k] < 70 || m === 'baby' ? 30 : 0)};--s:${size.toFixed(0)};transition-duration:${a.till > now ? a.sec : 0}s">${beast(s, k, i, nap)}${say ? `<i class="ask ${love ? 'love' : ''}">${say}</i>` : ''}${m === 'sick' ? '<span class="tag">ป่วย</span>' : p.n ? `<span class="tag name">${esc(p.n)}</span>` : ''}${nap ? '<em aria-hidden="true">z</em>' : ''}</button>`;
  };
  const full = D.HERD.some((k) => D.ANIMALS[k].lv <= s.level && (s.barn[k] || []).length < E.penOf(s, k) && s.coins >= D.ANIMALS[k].cost);
  const eat = D.FEED_KEYS.filter((f) => E.mealOf(s, f)), sell = goodsOf(s);
  const tool = (act, pic, name, small, cls = '') => `<button type="button" class="${cls}" data-act="${act}">${img(pic)}<b>${name}</b>${small ? `<small>${small}</small>` : ''}</button>`;
  const until = (v) => hours((v - s.at) / 1000);
  return `<section class="screen barn" aria-label="คอกสัตว์">${head(s, 'คอกสัตว์', 'light')}
<div class="yonder"><button type="button" class="lull" data-act="seek">${!any ? HOWTO : ready ? `มีของให้เก็บ ${ready} ตัว` : hungry ? `หิวอยู่ ${hungry} ตัว` : soon < Infinity ? `อีก ${clock(soon, true)} มีของให้เก็บ` : ''}</button><div class="range" id="range"><div class="leas" style="--n:${w}"><div class="hills"></div><div class="turf"></div><div class="rail"></div>${img('m-shed', 'shed2')}
<div class="lawn">${DECOR.map(([k, x, y, z]) => `<img class="prop" src="art/${k}.svg" alt="" style="left:${x}%;bottom:${y}%;--s:${z}">`).join('')}${herd.map(one).join('')}</div></div></div></div>
<div class="feeder"><div class="tools">${tool('market', 'item-tpen', 'ซื้อสัตว์', '', full || !any ? 'hot' : '')}${tool('staff:vet', 'face-vet', 'หมอสัตว์', E.vetOn(s) ? until(s.ranch.vet) : '', E.vetOn(s) ? 'on' : '')}${tool('staff:keep', 'face-keeper', 'คนเลี้ยง', E.keeperOn(s) ? until(s.ranch.keep.until) : '', E.keeperOn(s) ? 'on' : '')}${tool('cares', 'care-med', 'ของดูแล', '')}</div>
${eat.length || sell ? `<div class="stock">${eat.length ? `<button type="button" class="trough" data-act="kitchen" aria-label="ครัวอาหารสัตว์ ในรางมี ${eat.map((f) => `${D.FEEDS[f].name} ${E.troughOf(s, f)}`).join(' ')}">${eat.map((f) => `<span class="${E.troughOf(s, f) < E.mealOf(s, f) ? 'low' : ''}">${img('feed-' + f)}<b>${n(E.troughOf(s, f))}</b></span>`).join('')}<u>ทำอาหาร</u></button>` : ''}${sell ? `<button type="button" data-act="open:shop:sell" aria-label="ขายของจากคอก ${sell} ชิ้น">${D.HERD.filter((k) => E.spare(s, k) || s.meadow.gold[k]).slice(0, 1).map((k) => img(s.meadow.gold[k] ? 'gold-' + k : 'good-' + k)).join('')}<b>${n(sell)}</b><u>ขาย</u></button>` : ''}</div>` : ''}<div class="pair">${btn('feedall', 'ให้อาหารทั้งหมด', 'white', hungry ? '' : 'disabled')}${btn('takeall', 'เก็บทั้งหมด', 'gold', ready ? '' : 'disabled')}</div></div></section>`;
}
// ซื้อสัตว์และขยายคอก ชนิดละแถว
export function market(s) {
  return `<section class="modal market" role="dialog" aria-label="ซื้อสัตว์"><h1>ซื้อสัตว์</h1><ul class="hits">${D.HERD.map((k) => {
    const q = D.ANIMALS[k], have = (s.barn[k] || []).length, pen = E.penOf(s, k);
    if (q.lv > s.level) return `<li class="shut">${img('pet-' + k)}<span><b>${q.name}</b><small>เลี้ยงได้ตอนเลเวล ${q.lv}</small></span></li>`;
    const more = have < pen ? btn('askbeast:' + k, `<span>ซื้อ</span>${coin(q.cost)}`, 'gold', poor(s, q.cost)) : pen < D.PEN_MAX ? btn('room:' + k, `<span>ขยายคอก</span>${coin(E.roomCost(s, k))}`, 'white', poor(s, E.roomCost(s, k))) : '<b class="max">เต็มแล้ว</b>';
    return `<li>${img('pet-' + k)}<span><b>${q.name} ${have}/${pen}</b><small class="eats">${img('feed-' + q.food, '', D.FEEDS[q.food].name)}${q.bags} → ${img('good-' + k, '', q.good)}</small><small>${n(q.sell)} ทุก ${q.time / 3600} ชม.</small></span>${more}</li>`;
  }).join('')}</ul>${btn('coats', `สมุดสี ${E.coatsSeen(s)}/${D.HERD.length * 2}`, 'white wide')}${btn('close', 'ปิด', 'plain wide')}</section>`;
}
export const coats = (s) => `<section class="modal" role="dialog" aria-label="สมุดสี"><h1>สมุดสี ${E.coatsSeen(s)}/${D.HERD.length * 2}</h1><div class="dyes">${D.HERD.flatMap((k) => [1, 2].map((c) => { const got = s.meadow.seen[k + c], name = D.ANIMALS[k].name + D.COATS[k][c - 1]; return `<span class="${got ? 'got' : ''}" role="img" aria-label="${name} ${got ? 'เคยได้แล้ว' : 'ยังไม่เคยได้'}">${img(`pet-${k}-c${c}`)}<b>${got ? name : '?'}</b></span>`; })).join('')}</div><p>ลูกที่เกิดในคอกอาจเป็นสีหายาก<br>ในคอกมีตัวสีอยู่ โอกาสเพิ่ม 2 เท่า</p>${btn('market', 'กลับ', 'white wide')}</section>`;
const recipe = (f, c = 1) => Object.entries(D.FEEDS[f].need).map(([k, q]) => `<span class="nb">${D.CROPS[k].name} ${q * c}</span>`).join(' ');
// ครัวอาหารสัตว์ แบบละใบ เห็นเฉพาะแบบที่มีสัตว์กินได้ในเลเวลนี้
export function kitchen(s) {
  return `<section class="modal kitchen" role="dialog" aria-label="ครัวอาหารสัตว์"><h1>ครัวอาหารสัตว์</h1>${D.FEED_KEYS.filter((f) => D.HERD.some((k) => D.ANIMALS[k].food === f && D.ANIMALS[k].lv <= s.level)).map((f) => {
    const q = D.FEEDS[f], have = E.troughOf(s, f), most = E.canCook(s, f), full = have + q.out > D.FEED_MAX, meal = E.mealOf(s, f);
    const held = !most && !full && E.canCook(s, f, true) > 0, many = Math.min(most, Math.ceil((meal * 3 - have) / q.out)); // many = พอกิน 3 มื้อ ไม่กวาดข้าวโพดไปหมดจนทำอีกแบบไม่ได้
    const lack = Object.entries(q.need).filter(([k, c]) => (s.basket[k] || 0) < c).map(([k]) => D.CROPS[k].name);
    return `<article class="dish">${img('feed-' + f)}<div><b>${q.name}</b><small>${D.HERD.filter((k) => D.ANIMALS[k].food === f && D.ANIMALS[k].lv <= s.level).map((k) => `<span class="nb">${D.ANIMALS[k].name} ${D.ANIMALS[k].bags}</span>`).join(' ')}</small></div><em class="${have < meal ? 'low' : ''}"><small>ในราง</small>${n(have)}</em>
<p>${Object.entries(q.need).map(([k, c]) => `<span class="${E.spare(s, k) < c ? 'low' : ''}">${img('icon-' + k, '', D.CROPS[k].name)}${c}<small>มี ${n(E.spare(s, k))}</small></span>`).join('<i>+</i>')}<i>→</i><span>${img('feed-' + f, '', q.name)}${q.out}</span></p>
${most ? `<div class="pair">${btn(`cook:${f}:1`, 'ทำ 1 ชุด', many > 1 ? 'white' : 'gold')}${many > 1 ? btn(`cook:${f}:${many}`, `ทำ ${many} ชุด`, 'gold') : ''}</div>` : `<p class="why">${full ? 'รางเต็มแล้ว' : held ? 'ผักที่มีลูกค้าสั่งไว้' : `${lack.join('กับ')}ไม่พอ ปลูกเพิ่มก่อน`}</p>${held ? `<div class="pair">${btn(`cook:${f}:1:1`, 'ใช้ทำอาหาร 1 ชุด', 'white')}</div>` : ''}`}</article>`;
  }).join('')}<button type="button" class="link" data-act="care:pellet">อาหารเม็ดสำรอง มี ${n(bagOf(s, 'pellet'))}</button>${btn('close', 'ปิด', 'plain wide')}</section>`;
}
export const cares = (s) => `<section class="modal" role="dialog" aria-label="ของดูแล"><h1>ของดูแล</h1><ul class="hits">${D.CARE_KEYS.map((k) => `<li>${img('care-' + k)}<span><b>${D.CARE[k].name}</b><small>${k === 'vita' && E.vitaOn(s) ? `ใช้อยู่ อีก ${hours((s.ranch.vita - s.at) / 1000)}` : D.CARE[k].does}</small></span>${btn('care:' + k, `มี ${n(bagOf(s, k))}`, 'white')}</li>`).join('')}</ul>${btn('close', 'ปิด', 'plain wide')}</section>`;
const box = (title, pic, text, more) => `<section class="modal" role="dialog" aria-label="${title}"><h1>${title}</h1><span class="gift wide">${pic}</span><p>${text}</p>${more}${btn('close', 'ปิด', 'plain wide')}</section>`;
const poor = (s, cost) => (s.coins < cost ? 'data-poor' : '');
const useCare = (s, act, k, label, need = 1) => { const lack = Math.max(0, need - bagOf(s, k)) * D.CARE[k].cost; return btn(act, lack ? `<span>ซื้อแล้ว${label}</span>${coin(lack)}` : `<span>${label} (มี ${n(bagOf(s, k))})</span>`, 'gold wide', poor(s, lack)); };
export function animalBox(s, k, i) { // แตะตัวที่ป่วย หิวแต่ผักไม่พอ หรือลูบไปแล้ววันนี้
  const q = D.ANIMALS[k], m = E.mood(s, k, i), x = E.peek(s, k, i), p = E.palOf(s, k, i), f = D.FEEDS[q.food], id = `${k}:${i}`, name = esc(E.callOf(s, k, i));
  const tint = p.c ? `<br>${q.name}${D.COATS[k][p.c - 1]} สีหายาก` : '', h = E.loveOf(p), sell = btn('sellbeast:' + id, `<span>ขาย</span>${coin(E.worth(s, k, i))}`, 'white'), call = btn('nameask:' + id, 'ตั้งชื่อ', 'white');
  const pet = E.petted(s, k, i) ? '' : btn('petit:' + id, 'ลูบหัว', 'gold wide'), pic = beast(s, k, i) + loves(s, k, i);
  if (m === 'sick') return box(`${name}ป่วย`, pic, `ยังไม่ให้${q.good}จนกว่าจะหาย<br>${x.left ? `ไม่รักษาจะตายในอีก <span class="nb">${clock(x.left, true)}</span>` : 'ไม่รักษาภายใน 1 วันจะตาย'}`, useCare(s, 'cure:' + id, 'med', 'ใช้ยา'));
  if (m === 'baby') return box(name, pic, `โตเต็มวัยในอีก ${clock(x.baby, true)}${tint}`, pet + call.replace('white', 'white wide'));
  if (m === 'hungry') { // มาถึงนี่เมื่อในรางไม่พอ มีผักก็ทำแล้วให้กินได้ในปุ่มเดียว
    const ok = E.canFeed(s, k), held = !ok && E.canFeed(s, k, true), c = E.shortOf(s, k);
    return box(`${name}หิว`, pic, `${f.name}ในรางไม่พอ<br>มี ${n(E.troughOf(s, q.food))} ต้องใช้ ${q.bags}<br>${ok || held ? `ทำเพิ่มใช้ ${recipe(q.food, c)}${held ? '<br>ผักนี้ลูกค้าสั่งไว้' : ''}` : 'อดเกิน 1 วันจะป่วย'}`, (ok ? btn('cookfeed:' + id, 'ทำแล้วให้กินเลย', 'gold wide') : useCare(s, 'pellet:' + id, 'pellet', q.pellet > 1 ? `ให้อาหารเม็ด ${q.pellet}` : 'ให้อาหารเม็ด', q.pellet) + (held ? btn(`cookfeed:${id}:1`, 'ใช้ผักนี้ทำให้กิน', 'white wide') : btn('kitchen', 'ไปที่ครัว', 'white wide'))) + `<div class="pair">${call}${sell}</div>`);
  }
  return box(name, pic, `อีก ${clock(E.penLeft(s, k, i), true)} ได้${q.good}<br>${h ? `โอกาสได้ของทอง ${h * D.LOVE.gold}%` : 'ลูบหัวทุกวัน หัวใจจะเพิ่ม'}${tint}`, pet + `<div class="pair">${call}${sell}</div>`);
}
export const nameBox = (s, k, i) => box('ตั้งชื่อ', beast(s, k, i), `ชื่อไม่เกิน ${D.LOVE.name} ตัว คนอื่นไม่เห็น`, `<div class="namer"><div><input id="pname" aria-label="ชื่อสัตว์" maxlength="${D.LOVE.name}" autocomplete="off" spellcheck="false" enterkeyhint="done" value="${esc(E.palOf(s, k, i).n)}"></div></div>${btn(`namesave:${k}:${i}`, 'ตกลง', 'gold wide')}`);
export const sureSell = (s, k, i) => box(`ขาย${E.palOf(s, k, i).n ? esc(E.palOf(s, k, i).n) : D.ANIMALS[k].name + 'ตัวนี้'}ไหม`, beast(s, k, i), `${E.palOf(s, k, i).c ? 'ตัวนี้สีหายาก<br>' : ''}ขายแล้วเอาคืนไม่ได้`, btn(`sold:${k}:${i}`, `<span>ขายเลย</span>${coin(E.worth(s, k, i))}`, 'gold wide'));
export const askRoom = (s, k) => box(`ขยายคอก${D.ANIMALS[k].name}`, img('item-tpen'), `เลี้ยงได้เป็น ${E.penOf(s, k) + 1} ตัว<br>มีที่ว่าง สัตว์ถึงจะมีลูก`, btn('widen:' + k, `<span>ขยายเลย</span>${coin(E.roomCost(s, k))}`, 'gold wide', poor(s, E.roomCost(s, k))));
export function askCare(s, k) {
  const q = D.CARE[k], v = k === 'vita', on = v && E.vitaOn(s);
  return box(q.name, img('care-' + k), `${v ? `ทั้งคอกไม่ป่วยเอง 3 วัน<br>โอกาสมีลูกเพิ่มเป็นวันละ ${D.RANCH.breedVita}%${on ? `<br>ใช้อยู่ อีก ${clock((s.ranch.vita - s.at) / 1000, true)}` : ''}` : k === 'med' ? 'รักษาสัตว์ป่วย 1 ตัว<br>แตะตัวที่ป่วยเพื่อใช้' : 'ใช้ให้เองเมื่ออาหารในรางหมด<br>' + D.HERD.filter((q) => D.ANIMALS[q].lv <= s.level).map((q) => `<span class="nb">${D.ANIMALS[q].name} ${D.ANIMALS[q].pellet}</span>`).join(' · ')}<br>มีอยู่ ${n(bagOf(s, k))}`,
    v ? (on ? '' : useCare(s, 'vita', 'vita', 'ใช้วิตามิน')) : `<div class="pair">${(k === 'pellet' ? [5, 50] : [1, 5]).map((c, i) => btn(`buycare:${k}:${c}`, `<span>ซื้อ ${c}</span>${coin(q.cost * c)}`, i ? 'gold' : 'white', poor(s, q.cost * c))).join('')}</div>`);
}
export function askStaff(s, w) {
  if (w === 'vet') return box(D.VET.name, img('face-vet'), E.vetOn(s) ? `เฝ้าคอกอยู่ อีก ${clock((s.ranch.vet - s.at) / 1000, true)}<br>ป่วยตัวไหนรักษาให้ทันที` : 'รักษาทุกตัวที่ป่วยให้ทันที<br>ช่วงที่จ้าง 1 วัน ไม่มีตัวไหนตาย', E.vetOn(s) ? '' : btn('hirevet', `<span>จ้าง 1 วัน</span>${coin(E.vetCost(s))}`, 'gold wide', poor(s, E.vetCost(s))));
  const h = s.ranch.keep, on = E.keeperOn(s), got = h ? D.HERD.filter((k) => h.got[k]) : [], pct = D.KEEPER.share * 100;
  return box(D.KEEPER.name, img('face-keeper'), on ? `ทำงานอยู่ อีก ${clock((h.until - s.at) / 1000, true)}<br>${got.length ? 'เก็บให้แล้ว ' + got.map((k) => `${D.ANIMALS[k].good} ${n(h.got[k])}`).join(' ') : 'ยังไม่มีของให้เก็บ'}<br>ค่าแรงหักแล้ว <span class="nb">${n(h.paid)}</span>${h.owe ? `<br>ค้างอยู่ <span class="nb">${n(h.owe)}</span>` : ''}` : `ให้อาหารและเก็บของให้ 1 วัน<br>ปิดเกมไว้ก็ทำให้<br>หัก ${pct}% ของราคาของ<br>ไม่ต้องจ่ายก่อน${h && h.owe ? `<br>ค้างอยู่ ${n(h.owe)} จะหักเมื่อมีเหรียญ` : ''}`, `<p class="note">ใช้อาหารในราง หมดแล้วทำเพิ่มให้<br>ผักหมดใช้อาหารเม็ด (มี ${n(bagOf(s, 'pellet'))})</p>${on ? '' : btn('hirekeep', 'จ้างเลย', 'gold wide')}`);
}
// เรื่องที่เกิดในคอกระหว่างที่ไม่ได้ดู p = งานจาก E.advance
export function penNews(p) {
  const tally = (list) => D.HERD.map((k) => [k, list.filter((q) => q === k).length]).filter(([, c]) => c), row = (pic, a, b) => `<li>${img(pic)}<span><b>${a}</b><small>${b}</small></span></li>`;
  return `<section class="modal" role="dialog" aria-label="ข่าวจากคอก"><h1>ข่าวจากคอก</h1><ul class="hits">${tally(p.died).map(([k, c]) => row('pen-grave', `${D.ANIMALS[k].name}ตาย ${c} ตัว`, p.lost && p.lost.length ? esc(p.lost.join(' ')) : 'ป่วยแล้วไม่ได้รักษา')).join('')}${tally(p.ill).map(([k, c]) => row('sick-' + k, `${D.ANIMALS[k].name}ป่วย ${c} ตัว`, 'รีบรักษาภายใน 1 วัน')).join('')}${tally(p.born).map(([k, c]) => row('baby-' + k, `ได้${D.ANIMALS[k].baby} ${c} ตัว`, 'โตใน 2 วัน')).join('')}${p.coats.map((q) => row(`baby-${q.slice(0, -1)}-c${q.slice(-1)}`, `ได้สีหายาก ${D.ANIMALS[q.slice(0, -1)].name}${D.COATS[q.slice(0, -1)][q.slice(-1) - 1]}`, 'ดูได้ในสมุดสี')).join('')}${p.healed ? row('face-vet', `${D.VET.name}รักษาให้ ${p.healed} ครั้ง`, 'หายดีแล้ว') : ''}${D.HERD.filter((k) => p.got[k]).map((k) => row('good-' + k, `เก็บ${D.ANIMALS[k].good}ให้ ${n(p.got[k])} ${D.ANIMALS[k].unit}`, p.gold ? `เป็นของทองรวม ${p.gold}` : `โดย${D.KEEPER.name}`)).join('')}</ul>${btn('go:barn', 'ไปที่คอก', 'gold wide')}${btn('close', 'ปิด', 'plain wide')}</section>`;
}
const HOWTO = `ซื้อไก่ ให้กิน${D.FEEDS[D.ANIMALS.hen.food].name} <span class="nb">รอ ${D.ANIMALS.hen.time / 3600} ชม.</span> <span class="nb">เก็บไข่ไปขาย</span>`;
export const ranchIntro = () => `<section class="modal intro" role="dialog" aria-label="เลี้ยงสัตว์ได้แล้ว"><h1>เลี้ยงสัตว์ได้แล้ว</h1><ul class="hits">${[['pet-hen', 'ซื้อไก่', `ตัวละ ${n(D.ANIMALS.hen.cost)} เหรียญ`], ['feed-' + D.ANIMALS.hen.food, `ให้กิน${D.FEEDS[D.ANIMALS.hen.food].name}`, 'ทำจากข้าวโพดในครัว'], ['good-hen', 'เก็บไข่ไปขาย', `ทุก ${D.ANIMALS.hen.time / 3600} ชม. ฟองละ ${D.ANIMALS.hen.sell}`]].map(([p, a, b]) => `<li>${img(p)}<span><b>${a}</b><small>${b}</small></span></li>`).join('')}</ul>${btn('go:barn', 'ไปที่คอก', 'gold wide')}${btn('close', 'ไว้ก่อน', 'plain wide')}</section>`;
export const askAnimal = (s, k) => { const q = D.ANIMALS[k]; return `<section class="modal" role="dialog" aria-label="ซื้อ${q.name}"><h1>ซื้อ${q.name}</h1><span class="gift wide">${img('pet-' + k)}</span><p>กิน${D.FEEDS[q.food].name} ${q.bags} ถุง<br>ได้${q.good}ใน ${longClock(q.time)} ขาย ${n(q.sell)}<br>${s.coins < q.cost ? `เหรียญยังขาดอีก ${n(q.cost - s.coins)}` : `จ่ายแล้วเหลือ ${n(s.coins - q.cost)} เหรียญ`}</p>${btn('adopt:' + k, `<span>ซื้อเลย</span>${coin(q.cost)}`, 'gold wide', s.coins < q.cost ? 'data-poor' : '')}${btn('close', 'ไว้ก่อน', 'plain wide')}</section>`; };
const UP = '<svg class="up1" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1.500L12.500 7.500H9.300V12.500H4.700V7.500H1.500Z"/></svg>'; // ผักประจำฤดู โตไวขึ้น
export function dock(s, ui) {
  const open = E.unlocked(s), nextCrop = D.CROP_KEYS.find((k) => D.CROPS[k].lv > s.level);
  const sellable = D.CROP_KEYS.reduce((a, k) => a + E.spare(s, k), 0) + goodsOf(s);
  const free = E.freeDraw(s) && s.tut >= 5;
  // ลูกค้าที่รอผักนี้อยู่และยังปลูกไม่พอ โชว์หน้าเล็ก ๆ บนเมล็ด จะได้รู้ว่าควรปลูกอะไร
  const waiting = (k) => {
    const list = s.orders.filter((o) => o.need.some((q) => q.k === k));
    const lack = list.reduce((a, o) => a + o.need.find((q) => q.k === k).n, 0) - (s.basket[k] || 0) - s.plots.reduce((a, p) => a + (p.k !== k ? 0 : p.x2 ? 2 : 1), 0);
    return lack > 0 ? list[0].who : '';
  };
  const inn = s.level >= D.SEASON.lv && s.tut >= TUTOR.length ? E.seasonAt(s.at).crops : [];
  const nav = [['shop', 'item-tshop', 'ร้านค้า', badge(sellable, 'soft')], ['bag', 'item-tbag', 'ไอเทม', ''], ...(s.level >= D.PEN_LV ? [['barn', 'pet-hen', 'คอกสัตว์', penDot(s)]] : []), ['rank', 'item-tfriend', 'เพื่อน', s.level >= D.PRANK.lv && !s.met ? '<i class="dot">!</i>' : ''], ['dress', 'item-tdress', 'แต่งตัว', free ? '<i class="dot">ฟรี</i>' : ''], ['up', 'item-tup', 'อัปเกรด', s.tut >= 5 && canUp(s) ? '<i class="dot soft">!</i>' : '']];
  const row = ui.aim
    ? `<div class="aimbar">${img('item-' + ui.aim)}<span><b>${D.ITEMS[ui.aim].name} เหลือ ${s.items[ui.aim] || 0}</b><small>${ui.aim === 'fert' ? 'แตะแปลงที่กำลังโต' : 'แตะแปลงที่มีผัก'}</small></span>${btn('unaim', 'เลิกใช้', 'white')}</div>`
    : `<div class="seeds" id="seeds" role="group" aria-label="เลือกเมล็ดที่จะปลูก">${open.map((k) => `<button type="button" class="seed ${ui.seed === k ? 'on' : ''}" data-act="seed:${k}" aria-pressed="${ui.seed === k}" style="position:relative" aria-label="ปลูก${D.CROPS[k].name} โตใน ${longClock(D.CROPS[k].time)} ${s.seeds[k] ? `มีเมล็ด ${s.seeds[k]}` : `เมล็ดละ ${D.CROPS[k].cost} เหรียญ`}${waiting(k) ? ` ${D.PEOPLE[waiting(k)].short}รออยู่` : ''}${inn.includes(k) ? ' ผักประจำฤดู' : ''}">${img('icon-' + k)}${inn.includes(k) ? UP : ''}${waiting(k) ? `<img src="art/face-${waiting(k)}.svg" alt="" draggable="false" style="position:absolute;left:3px;top:3px;width:calc(var(--u)*20);border:1.5px solid var(--line);border-radius:7px">` : ''}<span>${s.seeds[k] ? `<span class="have">${img('item-tseed')}<b>${s.seeds[k]}</b></span>` : coin(D.CROPS[k].cost, 'cs')}<small>${seedTime(D.CROPS[k].time)}</small></span></button>`).join('')}${nextCrop ? `<div class="seed off" aria-label="ปลดล็อก${D.CROPS[nextCrop].name}ที่เลเวล ${D.CROPS[nextCrop].lv}">${img('icon-' + nextCrop)}<span><small>เลเวล</small><b>${D.CROPS[nextCrop].lv}</b></span></div>` : ''}</div>`;
  const two = !ui.all && D.HOUSES[s.house - 1].plots > 12, other = s.plots.some((p, i) => Math.floor(i / 12) !== ui.page && E.isRipe(p));
  return `<div class="dock">${ui.fresh ? '<button type="button" class="newver" data-act="update">มีรุ่นใหม่ แตะเพื่ออัปเดต</button>' : ''}
${ui.aim || !two ? row : `<div class="row">${row}<button type="button" class="flip" data-act="page" aria-label="ไปสวน ${2 - ui.page}${other ? ' มีผักพร้อมเก็บ' : ''}">สวน<b>${ui.page + 1}/2</b>${other ? '<i class="dot soft">!</i>' : ''}</button></div>`}
<nav class="nav ${nav.length > 5 ? 'six' : ''}">${nav.map(([k, ic, t, b]) => `<button type="button" data-act="open:${k}${k === 'shop' && sellable ? ':sell' : ''}" id="nav-${k}">${img(ic)}<span>${t}</span>${b}</button>`).join('')}</nav></div>`;
}

// ---------- หน้าต่างเต็มจอ ----------
const head = (s, title, cls = '') => `<header class="top ${cls}"><button type="button" class="round" data-act="close" aria-label="กลับฟาร์ม"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M13 3L6 10L13 17"/></svg></button><h1>${title}</h1><div class="pill money">${img('item-coin')}<b>${n(s.coins)}</b></div></header>`;
const tabs = (list, on) => `<div class="tabs" role="group">${list.map(([k, t, ic, b]) => `<button type="button" data-act="tab:${k}" class="${k === on ? 'on' : ''}" aria-pressed="${k === on}">${ic ? img(ic) : ''}${t}${badge(b, 'soft')}</button>`).join('')}</div>`;

const STAR = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.800L12.500 7L18.200 7.800L14.100 11.800L15.100 17.500L10 14.800L4.900 17.500L5.900 11.800L1.800 7.800L7.500 7Z"/></svg>';
export function shop(s, ui) {
  const tab = ui.tab || 'seed';
  const have = D.CROP_KEYS.filter((k) => s.basket[k]);
  let body = '';
  if (tab === 'seed') {
    body = D.CROP_KEYS.map((k) => {
      const c = D.CROPS[k];
      if (c.lv > s.level) return `<div class="card row shut"><span class="pic">${img('icon-' + k)}</span><div class="info"><h2>${c.name}</h2><p>ปลดล็อกที่เลเวล ${c.lv}</p></div></div>`;
      const q = ui.qty;
      return `<div class="card row"><span class="pic">${img('icon-' + k)}</span><div class="info"><h2>${c.name}</h2><p>โตใน ${seedTime(c.time)} · มี ${s.seeds[k] || 0}</p><p>ขายได้ ${n(E.priceOf(s, k))} กำไร ${n(E.priceOf(s, k) - c.cost)}</p></div>${btn('buy:' + k, `<span>ซื้อ ${q}</span>${coin(c.cost * q)}`, 'gold tall', s.coins < c.cost * q ? 'data-poor' : '')}</div>`;
    }).join('');
    body = `<div class="qty" role="group" aria-label="จำนวนที่ซื้อ">${[1, 5, 10].map((q) => `<button type="button" data-act="qty:${q}" class="${ui.qty === q ? 'on' : ''}" aria-pressed="${ui.qty === q}">ทีละ ${q}</button>`).join('')}</div><p class="wetnote">เวลาโตนับตอนรดน้ำแล้ว</p>` + body;
  } else if (tab === 'sell') {
    const all = have.reduce((a, k) => a + (E.spare(s, k) ? E.priceOf(s, k, E.spare(s, k)) : 0), 0) + D.HERD.reduce((a, k) => a + E.goodPrice(s, k, E.spare(s, k)) + E.goodPrice(s, k, s.meadow.gold[k] || 0, true), 0);
    body = have.length ? have.map((k) => {
      const free = E.spare(s, k), held = s.basket[k] - free;
      return `<div class="card row"><span class="pic">${img('icon-' + k)}</span><div class="info"><h2>${D.CROPS[k].name}</h2><p>มี ${s.basket[k]} ${D.CROPS[k].unit}</p><p>${held ? `ลูกค้ารออยู่ ${held}` : 'ไม่มีใครสั่ง'}</p></div><div class="two">${btn('sell:' + k + ':1', `<span>ขาย 1</span>${coin(E.priceOf(s, k))}`, free ? 'gold' : 'white')}${free > 1 ? btn('sell:' + k + ':' + free, `<span>ขาย ${free}</span>${coin(E.priceOf(s, k, free))}`, 'white') : ''}</div></div>`;
    }).join('') + `<p class="note">ส่งออเดอร์ได้เงินมากกว่าขายที่นี่</p>` : D.HERD.some((k) => s.goods[k] || s.meadow.gold[k]) ? '' : `<div class="blank">${img('item-tbasket')}<p>ตะกร้าว่าง<br>เก็บผักจากแปลงแล้วมาขายที่นี่</p></div>`;
    const veg = body;
    body = '';
    body = D.HERD.filter((k) => s.goods[k]).map((k) => { const q = D.ANIMALS[k], have = s.goods[k], free = E.spare(s, k); return `<div class="card row"><span class="pic">${img('good-' + k)}</span><div class="info"><h2>${q.good}</h2><p>มี ${n(have)} ${q.unit}</p><p>${have > free ? `ลูกค้ารออยู่ ${have - free}` : 'ไม่มีใครสั่ง'}</p></div><div class="two">${btn('sellgood:' + k + ':1', `<span>ขาย 1</span>${coin(E.goodPrice(s, k))}`, free ? 'gold' : 'white')}${free > 1 ? btn('sellgood:' + k + ':' + free, `<span>ขาย ${n(free)}</span>${coin(E.goodPrice(s, k, free))}`, 'white') : ''}</div></div>`; }).join('') + body;
    body = D.HERD.filter((k) => s.meadow.gold[k]).map((k) => { const have = s.meadow.gold[k]; return `<div class="card row"><span class="pic">${img('gold-' + k)}</span><div class="info"><h2>${D.ANIMALS[k].good}ทอง</h2><p>มี ${n(have)} ${D.ANIMALS[k].unit}</p><p>ราคา 2 เท่า</p></div><div class="two">${btn('sellgold:' + k + ':1', `<span>ขาย 1</span>${coin(E.goodPrice(s, k, 1, true))}`, 'gold')}${have > 1 ? btn('sellgold:' + k + ':' + have, `<span>ขาย ${n(have)}</span>${coin(E.goodPrice(s, k, have, true))}`, 'white') : ''}</div></div>`; }).join('') + body;
    body = (body ? '<h2 class="sec">จากคอกสัตว์</h2>' + body + (have.length ? '<h2 class="sec">จากแปลงผัก</h2>' : '') : '') + veg;
    body += all ? `<div class="foot">${btn('sellall', `<span>ขายส่วนที่เหลือจากออเดอร์</span>${coin(all)}`, 'gold wide')}</div>` : '';
  } else {
    body = D.ITEM_KEYS.map((k) => {
      const it = D.ITEMS[k], left = it.daily ? it.daily - (s.bought[k] || 0) : 1;
      return `<div class="card row r-${it.rank}"><span class="pic">${it.rank === 'A' || it.rank === 'S' ? aura(it.rank, '', true) : ''}${img('item-' + k)}${img('rank-' + it.rank, 'rk')}</span><div class="info"><h2>${it.name}</h2><p>${it.does}</p><p>มี ${s.items[k] || 0}${it.daily ? ` · วันนี้ซื้อได้อีก ${left}` : ''}</p></div>${btn('item:' + k, `<span>ซื้อ</span>${coin(it.cost)}`, 'gold tall', left < 1 ? 'disabled' : s.coins < it.cost ? 'data-poor' : '')}</div>`;
    }).join('') + (s.level >= D.PEN_LV ? `<h2 class="sec">ของสัตว์ในคอก</h2>${D.CARE_KEYS.map((k) => { const q = D.CARE[k]; return `<div class="card row"><span class="pic">${img('care-' + k)}</span><div class="info"><h2>${q.name}</h2><p>${q.does}</p><p>มี ${n(bagOf(s, k))}</p></div>${btn('buycare:' + k + ':1', `<span>ซื้อ</span>${coin(q.cost)}`, 'gold tall', poor(s, q.cost))}</div>`; }).join('')}` : '') + (s.level >= D.PRANK.lv ? `<h2 class="sec">ของแกล้งเพื่อน</h2><p class="note">ซื้อตอนเข้าไปแกล้งฟาร์มเขา</p>${btn('open:rank', `<span class="toyrow">${Object.keys(D.PRANKS).map((k) => img('prank-' + k)).join('')}</span><span>เลือกเพื่อน</span>`, 'white wide')}` : '');
  }
  return `<section class="screen shop" aria-label="ร้านค้า">${head(s, 'ร้านค้า')}<div class="awn">${img('scene-awning')}</div>${tabs([['seed', 'เมล็ด'], ['sell', 'ขายของ', '', D.CROP_KEYS.reduce((a, k) => a + E.spare(s, k), 0) + goodsOf(s)], ['item', 'ไอเทม']], tab)}<div class="scroll">${body}</div></section>`;
}

const hearts = (s, w) => { const h = E.heartsOf(s, w); return `<span class="hearts" role="img" aria-label="สนิท ${h} จาก ${D.HEARTS.length} หัวใจ">${D.HEARTS.map((_, i) => `<i class="${i < h ? 'got' : ''}">${HEART}</i>`).join('')}</span>`; };
export function people(s) { // ใครชอบอะไร สนิทแค่ไหน และใครยังไม่มา
  return `<section class="sheet people" aria-label="สมุดลูกค้า"><header><h1>สมุดลูกค้า <small>${E.visitors(s).length}/${Object.keys(D.PEOPLE).length} คน</small></h1>${X}</header>
<ul>${Object.entries(D.PEOPLE).map(([w, p]) => {
    if ((p.lv || 1) > s.level) return `<li class="shut"><span class="face">${img('face-' + w)}</span><div><h2>ยังไม่รู้จัก</h2><p>จะมาตอนเลเวล ${p.lv}</p></div></li>`;
    const done = s.pals[w] || 0, next = D.HEARTS.find((q) => q.n > done);
    return `<li><span class="face">${img('face-' + w)}</span><div><h2>${p.name}</h2><p>${p.likes ? 'ชอบ ' : 'สั่งทุกอย่าง'}${(p.likes || []).map((k) => (D.CROPS[k].lv <= s.level ? img('icon-' + k, '', D.CROPS[k].name) : '')).join('')}${p.daily ? ' มาวันละครั้ง' : ''}</p><p>${hearts(s, w)}${next ? `ส่งแล้ว ${n(done)}/${next.n} ใบ` : `สนิทที่สุด ${n(done)} ใบ`}</p></div></li>`;
  }).join('')}</ul><p class="note">ส่งให้คนเดิมครบ ได้หัวใจและของขวัญ</p></section>`;
}
export const pal = (h) => `<section class="modal" role="dialog" aria-label="สนิทกันมากขึ้น"><span class="gift face">${img('face-' + h.who)}</span><h1>สนิทกับ${D.PEOPLE[h.who].short}ขึ้น</h1><span class="hearts lg">${D.HEARTS.map((_, i) => `<i class="${i < h.n ? 'got' : ''}">${HEART}</i>`).join('')}</span><div class="loot"><span>${img('item-' + h.item)}<b>${D.ITEMS[h.item].name} +1</b></span></div>${btn('close', 'ขอบคุณนะ', 'gold wide')}</section>`;
export function orders(s, ui) {
  const left = Math.max(0, D.DAILY_ORDERS - s.sent);
  return `<section class="screen orders" aria-label="ออเดอร์">${head(s, ui.swap ? 'เปลี่ยนใบไหน' : 'ออเดอร์', 'light')}<div class="scroll">
<div class="daily">${img('item-box')}<div><b>${s.gift ? 'รับของขวัญแล้ว พรุ่งนี้มีใหม่' : `วันนี้ส่งอีก ${left} ใบ รับไอเทมฟรี`}</b><span class="bar"><span style="${fill(s.sent / D.DAILY_ORDERS)}"></span></span></div></div>
${ui.swap ? '' : `<div class="pair">${btn('open:people', 'สมุดลูกค้า', 'white')}${btn('freeswap', E.canSwap(s) ? 'เปลี่ยนใบฟรี' : 'เปลี่ยนฟรีแล้ว', 'white', E.canSwap(s) && s.tut >= TUTOR.length ? '' : 'disabled')}</div>`}
${s.orders.map((o) => {
    const ok = E.canSend(s, o), who = D.PEOPLE[o.who];
    return `<div class="card order"><div class="cust"><span class="face">${img('face-' + o.who)}</span><div><h2>${who.name}</h2><p>${who.say[o.say]}</p>${hearts(s, o.who)}</div>${who.gift ? `<span class="tip-in" role="img" aria-label="แถม${who.gift.item ? D.ITEMS[who.gift.item].name : 'เมล็ด ' + who.gift.seed}"><small>แถม</small>${img(who.gift.item ? 'item-' + who.gift.item : 'item-tseed')}</span>` : ''}</div>
<div class="needs n${o.need.length}">${o.need.map((q) => { const h = E.haveOf(s, q.k); return `<span class="${h >= q.n ? 'full' : ''}" aria-label="${D.STUFF[q.k].name} มี ${h} จาก ${q.n}">${img(D.STUFF[q.k].pic)}<b>${Math.min(h, q.n)}/${q.n}</b></span>`; }).join('')}</div>
${ui.swap ? btn('swap:' + o.id, `${ui.swap === 'free' ? '' : img('item-bell')}<span>เปลี่ยนใบนี้</span>`, 'gold wide') : btn('send:' + o.id, ok ? `<span>ส่งเลย</span>${coin(E.payOf(s, o))}<em>+${o.xp} XP</em>` : `<span>ของยังไม่ครบ</span>${coin(E.payOf(s, o))}`, ok ? 'gold wide' : 'wide', ok ? '' : 'disabled')}</div>`;
  }).join('')}</div></section>`;
}

export function bag(s) {
  const any = D.ITEM_KEYS.some((k) => s.items[k]);
  return `<section class="sheet" aria-label="กระเป๋าไอเทม"><header><h1>กระเป๋าไอเทม <small>แตะเพื่อใช้</small></h1>${X}</header>
<div class="items">${D.ITEM_KEYS.map((k) => {
    const it = D.ITEMS[k], c = s.items[k] || 0;
    return `<button type="button" class="it r-${it.rank}" data-act="use:${k}" ${c ? '' : 'disabled'} aria-label="${it.name} ระดับ ${it.rank} ${it.does} มี ${c}">${it.rank === 'A' || it.rank === 'S' ? aura(it.rank, '', !c) : ''}${img('item-' + k, 'ic')}${img('rank-' + it.rank, 'rk')}<i class="cnt">${c}</i><b>${it.name}</b><small>${it.does}</small></button>`;
  }).join('')}</div>${btn('open:shop:item', any ? 'ซื้อไอเทมเพิ่ม' : 'ไปซื้อไอเทม', 'gold wide')}</section>`;
}

const pile = (got) => `<div class="pile">${D.CROP_KEYS.filter((k) => got[k]).map((k) => `<span aria-label="${D.CROPS[k].name} ${n(got[k])}">${img('icon-' + k)}<b>${n(got[k])}</b></span>`).join('')}</div>`;
export function book(s) {
  const today = D.CROP_KEYS.reduce((a, k) => a + (s.today[k] || 0), 0);
  return `<section class="sheet book" aria-label="สมุดเก็บเกี่ยว"><header><h1 class="ic">${img('item-book')}สมุดเก็บเกี่ยว</h1>${X}</header>
<div class="sum">${[[today, 'วันนี้เก็บได้'], [s.total.harvest, 'เก็บไปทั้งหมด'], [basketOf(s), 'อยู่ในตะกร้า']].map(([v, t]) => `<div><b>${n(v)}</b><small>${t}</small></div>`).join('')}</div>
<div class="crops">${D.CROP_KEYS.map((k) => {
    const c = D.CROPS[k], star = E.masterOf(s, k);
    if (c.lv > s.level) return `<div class="crop shut">${img('icon-' + k)}<div><h2>${c.name}</h2><p>ปลดล็อกเลเวล ${c.lv}</p></div></div>`;
    return `<div class="crop">${img('icon-' + k)}<div><h2>${c.name}</h2><p>รวม <b>${n(s.grown[k] || 0)}</b>${star < 3 ? `/${n(D.MASTER[k][star])}` : ''}</p><p>วันนี้ ${n(s.today[k] || 0)}</p><span class="stars" role="img" aria-label="ชำนาญ ${star} จาก 3 ดาว">${[0, 1, 2].map((i) => `<i class="${i < star ? 'got' : ''}">${STAR}</i>`).join('')}</span></div></div>`;
  }).join('')}</div><p class="note gap">เก็บครบได้ดาว ดาวละ +${D.MASTER_PLUS}% ราคาขาย</p>${basketOf(s) ? btn('open:shop:sell', 'ไปขายผักในตะกร้า', 'gold wide') : ''}</section>`;
}
const SHIELD = '<svg class="shield" viewBox="0 0 20 22" aria-hidden="true"><path d="M10 1L18 4V11Q17 18 10 21Q3 18 2 11V4Z"/></svg>';
const safe = (s) => E.guardOn(s) || E.policeOn(s);
export function helper(s, ui = {}) {
  const tab = ui.tab === 'guard' ? 'guard' : 'pick', bar = `${tabs([['pick', 'คนสวน', 'item-helper'], ['guard', 'ยามและตำรวจ', 'item-guard']], tab)}`;
  if (tab === 'guard') return guards(s, ui, bar);
  const on = E.helperOn(s), h = s.helper, cap = E.helperCap(s), seeds = D.CROP_KEYS.some((k) => s.seeds[k]);
  return `<section class="sheet hire" aria-label="จ้างคนสวน"><header><h1>จ้างคน</h1>${X}</header>${bar}
<div class="look"><span class="pose">${img('helper')}</span><div>${on
    ? `<p class="left">${D.HELPER.name}ทำงานอยู่</p><p>เหลืออีก ${clock((h.until - s.at) / 1000, true)}</p><span class="bar"><span style="${fill(1 - (h.until - s.at) / (D.HELPER.hours * 36e5))}"></span></span><p>ปิดเกมไว้เก็บได้อีก ${cap} แปลง</p>`
    : `<p class="left">จ้าง${D.HELPER.name} 1 วัน</p><p>เก็บผัก รดน้ำ และปลูกซ้ำ<br>ปิดเกมไว้ก็ทำให้</p><p>ปิดเกมแต่ละครั้งเก็บได้ ${cap} แปลง</p>`}</div></div>
<h2>ค่าแรงต่อแปลงที่เก็บ (เหรียญ)</h2><p>ไม่ต้องจ่ายล่วงหน้า หัก 1 ใน 4 ของกำไรผัก</p><div class="pile">${E.unlocked(s).map((k) => `<span aria-label="${D.CROPS[k].name} ${E.wageOf(k)} เหรียญ">${img('icon-' + k)}<b>${E.wageOf(k)}</b></span>`).join('')}</div>${h && h.paid !== null && (h.paid || h.owe) ? `<p>${on ? 'วันนี้' : 'รอบที่แล้ว'}จ่ายไปแล้ว ${n(h.paid)} เหรียญ${h.owe ? ` ค้างอยู่ ${n(h.owe)} จะหักเมื่อมีเหรียญ` : ''}</p>` : ''}
${h && Object.keys(h.got).length ? `<h2>${on ? 'ผักที่ได้' : 'รอบที่แล้วเก็บให้'}</h2>${pile(h.got)}` : ''}
<h2>เมล็ดที่ใช้ปลูกซ้ำ</h2>${seeds ? pile(s.seeds) : '<p>ไม่มีเมล็ดเหลือ เก็บแล้วแปลงจะว่าง</p>'}
<div class="pair">${btn('open:shop:seed', 'ซื้อเมล็ดเพิ่ม', 'white')}${on ? btn('close', 'ตกลง', 'gold') : btn('hire', 'จ้างวันนี้', 'gold')}</div></section>`;
}
function guards(s, ui, bar) {
  const g = E.guardOn(s) ? s.guard : null, low = s.level < D.PRANK.lv, out = !ui.cloud;
  const row = (pic, name, does, on, until, act, cost, off) => `<li class="${on ? 'on' : ''}">${img(pic)}<span><b>${name}</b><small>${does}</small>${on ? `<small class="left">เฝ้าอยู่ อีก ${clock((until - s.at) / 1000, true)}</small>` : ''}</span>${on ? '' : btn(act, coin(cost), 'gold', off || low || out ? 'disabled' : s.coins < cost ? 'data-poor' : '')}</li>`;
  return `<section class="sheet hire" aria-label="จ้างยามและตำรวจ"><header><h1>จ้างคน</h1>${X}</header>${bar}
<ul class="hits staff">${D.GUARDS.map((q, k) => row('item-guard', q.name, `กันแกล้งและขโมย ${q.block}%`, g && g.k === k, g && g.until, 'guard:' + k, q.cost, g && g.k >= k)).join('')}${row('item-police', D.POLICE.name, `จับได้ ${D.POLICE.catch}% ปรับเงินคนร้ายมาให้คุณ`, E.policeOn(s), s.police, 'police', D.POLICE.cost)}</ul>
<p class="note">${low ? `จ้างได้ที่เลเวล ${D.PRANK.lv}` : out ? 'ยังไม่ต้องจ้าง คนอื่นเข้ามาแกล้งได้ก็ต่อเมื่อคุณตั้งชื่อฟาร์มในหน้าเพื่อน' : 'จ้างครั้งละ 1 วัน เฝ้าให้แม้ปิดเกม<br>จ้างยามกับตำรวจพร้อมกันได้'}</p></section>`;
}

export function plotSheet(s, i) {
  const p = s.plots[i], c = p.k ? D.CROPS[p.k] : null, ripe = E.isRipe(p), wet = E.isWet(s, p);
  const next = D.SOILS[p.lv], up = E.boostOf(s, p), slow = !wet ? 'ดินแห้ง โตช้าลงครึ่งหนึ่ง' : p.bug ? 'มีแมลง โตช้าลงครึ่งหนึ่ง' : '';
  const from = [['ดิน', up.soil], ['ชุด', up.gear], [E.seasonAt(s.at).name.slice(3), up.season]].filter((q) => q[1]).map(([t, q]) => `${t} ${q}`).join(' · ');
  const perks = D.SOILS.slice(c && !ripe ? 2 : 1, p.lv).map((q) => q.does.replace('ผัก', '').replace('น้ำเอง', 'น้ำ')).join(' · '); // โตเร็วของดินรวมอยู่ในบรรทัดบนแล้ว
  const use = (k, off, why) => `<button type="button" class="mini-it r-${D.ITEMS[k].rank}" data-act="aim:${k}" ${s.items[k] && !off ? '' : 'disabled'}>${img('item-' + k)}<span><b>${D.ITEMS[k].name}</b><small>${off ? why : s.items[k] ? 'มี ' + s.items[k] : 'ยังไม่มี'}</small></span></button>`;
  return `<section class="sheet plotinfo" aria-label="ข้อมูลแปลง"><header><h1>${c ? c.name : 'แปลงว่าง'} <small>แปลงที่ ${i + 1}</small></h1>${X}</header>
<div class="look"><span class="big">${img(`plot-${p.lv}-${wet ? 'wet' : 'dry'}`, 'soil')}${c ? img(E.stageOf(p) === 1 ? 'veg-sprout' : `veg-${p.k}-${E.stageOf(p)}`, 'veg') : ''}</span><div>${c ? `<p class="left">${ripe ? 'เก็บได้แล้ว' : 'อีก ' + clock(E.leftOf(s, p)).replace(/:\d\d$/, '$& นาที')}</p><span class="bar"><span style="${fill(p.done / c.time)}"></span></span>${ripe ? '' : slow ? `<p class="slow">${slow}</p>` : up.all ? `<p class="fast"><b>โตเร็วขึ้นรวม ${up.all}%</b><br><span>${from}</span></p>` : '<p>ปิดเกมไว้ ผักก็โตต่อ</p>'}` : ''}<p>${D.SOILS[p.lv - 1].name} ขั้น ${p.lv}/4</p>${p.lv > 1 ? (perks ? `<p>${perks}</p>` : '') : c ? '' : '<p>ยังไม่มีโบนัส</p>'}</div></div>
${c && !ripe ? `<div class="pair">${use('fert', p.fed, 'ใส่แล้วรอบนี้')}${use('giant', p.x2, 'ใช้แล้วรอบนี้')}</div>` : ''}
${next ? btn('soil:' + i, `<span>อัปเป็น${next.name}<small>${next.does}</small></span>${coin(next.cost)}`, 'gold wide', s.coins < next.cost ? 'data-poor' : '') : '<p class="note">แปลงนี้ดีที่สุดแล้ว</p>'}</section>`;
}

export function upgrade(s) {
  const h = D.HOUSES[E.houseLv(s) - 1], next = D.HOUSES[E.houseLv(s)];
  const lv = [1, 2, 3, 4].map((v) => s.plots.filter((p) => p.lv === v).length);
  const more = s.plots.length < h.plots, cost = D.plotCost(s.plots.length + 1);
  const low = s.plots.findIndex((p) => p.lv === Math.min(...s.plots.map((q) => q.lv)));
  const nl = D.SOILS[s.plots[low].lv];
  return `<section class="screen up" aria-label="อัปเกรด">${head(s, 'อัปเกรด')}<div class="view">${img('scene-hero', 'bg')}${homeView(s, 'hs')}</div><div class="scroll">
<div class="card"><div class="ln"><h2>${h.name}</h2><span>บ้านขั้น ${E.houseLv(s)}/${D.HOUSES.length}</span></div><p>${next ? `ขั้นต่อไป ${next.name}<br>${next.does || `มีแปลงได้ ${next.plots} แปลง`}` : 'บ้านสวยที่สุดแล้ว'}</p>${next ? btn('house', `<span>อัปเกรดบ้าน</span>${coin(next.cost)}`, 'gold wide', s.coins < next.cost ? 'data-poor' : '') : ''}${btn('open:deco', `${img('deco-bed')}<span>แต่งบ้าน</span>`, 'white wide')}</div>
${s.level >= D.PEN_LV ? `<div class="card"><div class="ln"><h2>คอกสัตว์</h2><span>${E.herdOf(s).length} ตัว</span></div>${btn('open:barn', `${img('pet-hen')}<span>ไปที่คอก</span>`, 'white wide')}</div>` : ''}
<div class="card"><div class="ln"><h2>จำนวนแปลง</h2><span>${s.plots.length}/${h.plots}</span></div>${more ? `<p>เพิ่มพื้นที่ปลูกอีก 1 แปลง</p>${btn('plot', `<span>เปิดแปลงใหม่</span>${coin(cost)}`, 'gold wide', s.coins < cost ? 'data-poor' : '')}` : `<p>${next && next.plots > h.plots ? 'เต็มแล้ว อัปบ้านเพื่อเปิดเพิ่ม' : 'เปิดครบทุกแปลงแล้ว'}</p>`}</div>
<div class="card"><div class="ln"><h2>คุณภาพดิน</h2><span>ดีสุดแล้ว ${lv[3]}/${s.plots.length}</span></div><div class="soils">${D.SOILS.map((q, i) => `<div>${img(`plot-${i + 1}-${i ? 'wet' : 'dry'}`)}<b>${lv[i]} แปลง</b><small>${i ? q.does.replace('ผัก', '') : q.name}</small></div>`).join('')}</div>${nl ? btn('soil:' + low, `<span>อัปแปลงที่ ${low + 1} เป็น${nl.name}</span>${coin(nl.cost)}`, 'gold wide', s.coins < nl.cost ? 'data-poor' : '') : '<p>ทุกแปลงดีที่สุดแล้ว</p>'}</div></div></section>`;
}

// ---------- แต่งบ้านและชุดแฟชั่น ----------
const homePic = (s, k) => (D.HOME[k].kind === 'yard' ? img('deco-' + k) : D.HOME[k].kind === 'suit' ? farmer({ ...s.on, suit: +k.slice(-1) }) : img(`house-${Math.max(2, E.houseLv(s))}-r${k.slice(-1)}`));
const homeOn = (s, k) => (D.HOME[k].kind === 'yard' ? !!s.home.own[k] : E.hasHome(s, k) && s.home[D.HOME[k].kind] === +k.slice(-1));
const aim = (s, k) => { const q = E.seasonOf(s); return q.item === k ? `${q.have}/${q.n}` : D.SEASONS[D.HOME[k].season].name; };
function homeCell(s, k) {
  const q = D.HOME[k], have = E.hasHome(s, k), on = homeOn(s, k), word = on ? 'ใช้อยู่' : have ? 'แตะเพื่อใช้' : q.event ? 'รับฟรี' : q.season !== undefined ? 'รางวัลประจำฤดู' : `ราคา ${n(q.cost)} เหรียญ`;
  return `<button type="button" class="piece ${on ? 'on' : ''}" data-act="home:${k}" aria-pressed="${on}" aria-label="${q.name} ${word}"><span class="pc">${homePic(s, k)}</span><b>${q.name}</b>${have ? `<small>${on ? 'ใช้อยู่' : 'เก็บไว้'}</small>` : q.event ? '<small class="free">รับฟรี</small>' : q.season !== undefined ? `<small class="free">${aim(s, k)}</small>` : coin(q.cost)}</button>`;
}
const onSale = (s, k) => !D.HOME[k].event || E.hasHome(s, k) || E.giving(s, D.HOME[k].event); // ของแจกหมดเขตแล้ว คนที่ไม่ได้รับไม่เห็น
const pieces = (s, kind) => `<div class="pieces">${D.HOME_KEYS.filter((k) => D.HOME[k].kind === kind && onSale(s, k)).sort((a, b) => !!D.HOME[b].event - !!D.HOME[a].event).map((k) => homeCell(s, k)).join('')}</div>`;
export const deco = (s) => `<section class="screen up deco" aria-label="แต่งบ้าน">${head(s, 'แต่งบ้าน').replace('aria-label="กลับฟาร์ม"', 'aria-label="กลับไปอัปเกรด"').replace('data-act="close"', 'data-act="open:up"')}<div class="view">${img('scene-hero', 'bg')}${homeView(s, 'hs')}</div><div class="scroll"><h2>ลานบ้าน</h2>${pieces(s, 'yard')}<h2>สีหลังคา</h2>${E.houseLv(s) > 1 ? pieces(s, 'roof') : '<p>อัปเป็นบ้านไม้ก่อน ถึงเปลี่ยนสีหลังคาได้</p>'}</div></section>`;
const suitCount = (s) => { const all = D.HOME_KEYS.filter((k) => D.HOME[k].kind === 'suit' && onSale(s, k)); return `${all.filter((k) => E.hasHome(s, k)).length}/${all.length}`; };
export const newYear = (s) => `<section class="modal" role="dialog" aria-label="ของขวัญปีใหม่"><h1>สวัสดีปีใหม่ 2570</h1><span class="gift wide pc suit">${homePic(s, 'suit4')}</span><p>รับชุดปีใหม่ฟรี ใส่ทับชุดเดิม ค่าพลังไม่หาย<br>รับได้ถึง ${D.EVENTS.ny27.until}</p>${btn('buyhome:suit4', 'รับชุดฟรี', 'gold wide')}${btn('close', 'ไว้ก่อน', 'plain wide')}</section>`;
export const suits = (s) => `<section class="sheet sets suits" aria-label="ชุดแฟชั่น"><header><h1>ชุดแฟชั่น</h1>${X}</header><p>สวมทับชุดเดิม ค่าพลังยังอยู่ครบ</p>${pieces(s, 'suit')}</section>`;
export function askHome(s, k) {
  const q = D.HOME[k];
  return `<section class="modal" role="dialog" aria-label="ซื้อ${q.name}"><h1>${q.name}</h1><span class="gift wide pc ${q.kind}">${homePic(s, k)}</span><p>${s.coins < q.cost ? `เหรียญยังขาดอีก ${n(q.cost - s.coins)}` : 'ซื้อครั้งเดียว ใช้ได้ตลอด'}</p>${btn('buyhome:' + k, `<span>ซื้อ</span>${coin(q.cost)}`, 'gold wide', s.coins < q.cost ? 'data-poor' : '')}${btn('close', 'ไว้ก่อน', 'plain wide')}</section>`;
}

// ---------- แต่งตัวและสุ่ม ----------
const gear = (slot, r) => img(`gear-${slot}${r + 1}`, 'g-' + slot);
export const boxFor = (s, last) => (s.tut >= 5 && E.lacksOf(s, 'box') ? 'box' : D.MACHINES[last] ? last : 'egg'); // ตู้ที่ปุ่มสุ่มของจะเปิด: ยังขาดชุดก็ไปกล่องแต่งตัว
export function askPiece(s, slot, r) {
  const m = D.MACHINES.egg.slots.includes(slot) ? 'egg' : 'box', st = E.statOf(slot, r), rank = D.RANKS[D.rankOf(r)];
  return `<section class="modal" role="dialog" aria-label="ยังไม่มีชิ้นนี้"><h1>${D.SLOTS[slot].names[r]}</h1><span class="gift wide">${gear(slot, r)}</span><p>อยู่ใน<b class="nb">${D.MACHINES[m].name}</b><br>ระดับ ${rank} ${D.STATS[st].name} +${E.powerOf(slot, r)}%${slot === 'pet' ? `<br>ขโมยผัก ${E.stealPct(s, r)}%` : ''}</p>${btn('godraw:' + m, 'ไปสุ่ม', 'gold wide')}${btn('close', 'ปิด', 'plain wide')}</section>`;
}
export function dress(s, ui) {
  const p = E.power(s);
  const bare = D.SLOT_KEYS.filter((k) => !s.on[k] && (k !== 'neck' || s.on.pet) && D.SLOTS[k].names.some((_, r) => s.own[k + r] !== undefined)).map((k) => D.SLOTS[k].name); // มีของแต่ยังไม่ได้ใส่
  const cells = D.SLOT_KEYS.flatMap((slot) => (D.countOf(slot) > D.SLY ? [[slot, 0], [slot, D.SLY]] : [[slot, 0]])).map(([slot, from]) => D.RANKS.map((rank, q) => {
    const r = from + q, sly = slot === 'pet' && r >= D.SLY;
    const star = s.own[slot + r], have = star !== undefined, on = s.on[slot] === r + 1, st = E.statOf(slot, r);
    const v = E.powerOf(slot, r, star);
    const fresh = have && !on && ui.news.has(slot + r), idle = have && !s.on[slot] && (slot !== 'neck' || s.on.pet); // idle = มีของแต่ช่องนี้ยังไม่ได้ใส่อะไร
    return `<button type="button" class="cell r-${rank} ${have ? '' : 'shut'} ${on ? 'on' : ''}" data-act="wear:${slot}:${r}" aria-pressed="${on}" aria-label="${D.SLOTS[slot].names[r]} ระดับ ${rank} ${D.STATS[st].name} +${v}% ${sly ? `ขโมยผัก ${E.stealPct(s, r)}% ` : ''}${have ? (on ? 'ใส่อยู่' : 'มีแล้ว') : 'ยังไม่มี แตะเพื่อดูว่าสุ่มที่ไหน'}">${have && q >= 2 ? aura(rank, '', true) : ''}<span class="gp">${gear(slot, r)}</span><span class="pw">${sly ? `${img('prank-steal')}${E.stealPct(s, r)}%` : `${img('stat-' + st)}+${v}`}</span>${star && !fresh ? `<span class="st"><i>${STAR}</i>${star}</span>` : ''}${fresh ? '<i class="nw">ใหม่</i>' : ''}${on ? '<span class="ck"><svg viewBox="0 0 12 10" aria-hidden="true"><path d="M1.500 5L4.500 8L10.500 1.500"/></svg></span>' : idle ? '<span class="ck" style="background:var(--gold)">!</span>' : have ? '' : '<span class="lk">สุ่ม</span>'}</button>`;
  }).join('')).join('');
  return `<section class="screen dress" aria-label="แต่งตัว">${head(s, 'แต่งตัว', 'violet').replace(/<div class="pill money">.*?<\/div>/, '<button type="button" class="pill best" data-act="best">ใส่ชุดดีสุด</button>')}<div class="stage">${img('scene-room', 'bg')}${aura(heroAura(s), 'a1')}${farmer(E.lookOf(s))}${aura(petAura(s), 'a2')}${pet(s.on.pet, s.on.neck)}<button type="button" class="goegg" data-act="open:draw">${img('item-' + boxFor(s, ui.machine))}<span>สุ่มของ</span>${E.freeDraw(s) ? '<i class="dot">ฟรี</i>' : ''}</button></div>
<p class="tip" role="status">${esc(ui.tip || (E.freeDraw(s) ? `วันนี้สุ่มฟรีได้ ${E.freeLeft(s)} ครั้ง แตะ “สุ่มของ” เลย` : bare.length ? `มี${bare.join(' ')} รออยู่ แตะรูปเพื่อใส่` : 'แตะรูปเพื่อใส่ แตะซ้ำเพื่อถอด'))}</p>
<div class="stats">${['grow', 'sell', 'luck', 'seed'].map((k) => `<button type="button" data-act="stat:${k}" aria-label="${D.STATS[k].name} +${p[k]}% ${D.STATS[k].does}"><span>${img('stat-' + k)}+${p[k]}%</span><small>${D.STATS[k].name}</small></button>`).join('')}</div>
<div class="setrow">${btn('open:sets', `<span>ชุดสะสม</span><small>${E.setsDone(s)}/${D.SETS.length}</small>`, 'white setbtn')}${btn('open:suits', `<span>ชุดแฟชั่น</span><small>${E.giving(s, 'ny27') ? 'รับฟรี' : suitCount(s)}</small>`, 'white setbtn')}</div><div class="ranks" aria-hidden="true">${D.RANKS.map((r) => img('rank-' + r)).join('')}</div><div class="cells">${cells}</div></section>`;
}
// ชุดสะสม: ชุดใหม่ขึ้นก่อน เห็นว่าขาดหมวกหรือเสื้อ ครบแล้วใส่ทั้งชุดได้
export function sets(s) {
  const cell = (r) => { const h = E.setHas(s, r), all = h.hat && h.shirt, on = s.on.hat === r + 1 && s.on.shirt === r + 1, pic = (slot) => `<span class="${h[slot] ? '' : 'miss'}">${gear(slot, r)}</span>`;
    return `<div class="set1 r-${D.RANKS[D.rankOf(r)]} ${all ? 'all' : ''}">${img('rank-' + D.RANKS[D.rankOf(r)], 'rk')}<div class="two">${pic('hat')}${pic('shirt')}</div><b>${D.SETS[r]}</b>${all ? btn('wearset:' + r, on ? 'ใส่อยู่' : 'ใส่ทั้งชุด', on ? 'white' : 'gold', on ? 'disabled' : '') : `<small>${h.hat ? 'ขาดเสื้อ' : h.shirt ? 'ขาดหมวก' : 'ยังไม่มี'}</small>`}</div>`; };
  const list = (from) => D.RANKS.map((_, q) => cell(from + q)).join('');
  return `<section class="sheet sets" aria-label="ชุดสะสม"><header><h1>ชุดสะสม <small>ครบ ${E.setsDone(s)}/${D.SETS.length} ชุด</small></h1>${X}</header>
<h2>ชุดสายแสบ</h2><p>ใส่ครบคู่ ขโมยผักสำเร็จเพิ่ม ${D.STEAL.suit}%</p><div class="setgrid">${list(D.SLY)}</div><h2>ชุดสายฟาร์ม</h2><div class="setgrid">${list(0)}</div>
${btn('godraw:box', 'ไปสุ่มกล่องแต่งตัว', 'gold wide')}</section>`;
}
const card = (s, g, big) => {
  const st = E.statOf(g.slot, g.r), rank = D.RANKS[D.rankOf(g.r)], isPet = g.slot === 'pet';
  const tag = g.fresh ? 'ใหม่!' : g.paid ? `คืน ${img('item-coin')}${n(g.paid)}` : '+1 ดาว';
  const small = !big && g.paid ? `${img('item-coin')}+${n(g.paid)}` : tag; // การ์ดเล็กที่จอแคบใส่คำว่าคืนไม่พอ
  const said = g.fresh ? 'ชิ้นใหม่' : g.paid ? `ซ้ำ คืน ${g.paid} เหรียญ` : `ได้ดาว ${g.star}`;
  return big
    ? `<div class="won r-${rank}">${img('rank-' + rank, 'rk')}<span class="tg ${g.fresh ? 'new' : ''}">${tag}</span><span class="gp">${gear(g.slot, g.r)}</span><h2>${D.SLOTS[g.slot].names[g.r]}</h2><p>${img('stat-' + st)}${D.STATS[st].name} ${g.star && !g.paid ? `+${E.powerOf(g.slot, g.r, g.star - 1)}% → ` : ''}+${E.powerOf(g.slot, g.r, g.star)}%</p>${s.on[g.slot] === g.r + 1 ? btn('open:dress', isPet ? 'อยู่ด้วยกันแล้ว ไปดู' : 'ใส่อยู่แล้ว ไปดู', 'green wide') : btn('wearnow', isPet ? 'พาไปด้วยเลย' : g.slot === 'neck' ? 'ใส่ให้สัตว์เลี้ยง' : 'ใส่เลย', 'green wide')}</div>`
    : `<div class="mini r-${rank}" role="img" aria-label="ระดับ ${rank} ${D.SLOTS[g.slot].names[g.r]} ${said}">${D.rankOf(g.r) >= 2 ? aura(rank) : ''}<span class="gp">${gear(g.slot, g.r)}</span>${img('rank-' + rank, 'rk')}<span class="tg ${g.fresh ? 'new' : ''}">${small}</span></div>`;
};
export function gacha(s, ui) {
  const m = ui.machine, pity = s.pity[m], got = ui.got || [], one = got.length === 1, best = got.length > 1 ? got.reduce((a, b) => (D.rankOf(b.r) > D.rankOf(a.r) ? b : a)) : null;
  const shown = ui.phase === 'show' && got.length;
  const cost = E.drawCost(s, 1), lack = E.lacksOf(s, m);
  const hunt = m === 'box' ? `<button type="button" class="hunt" data-act="open:sets" aria-label="ดูชุดสะสม">${D.RANKS.map((_, q) => `<span class="${s.own['shirt' + (D.SLY + q)] === undefined ? 'miss' : ''}">${gear('shirt', D.SLY + q)}</span>`).join('')}<u>ดูชุดสะสม</u></button>` : '';
  return `<section class="screen draw" aria-label="สุ่มของ">${head(s, 'สุ่มของ', 'dark').replace('aria-label="กลับฟาร์ม"', 'aria-label="กลับไปแต่งตัว"').replace('data-act="close"', 'data-act="open:dress"')}
${tabs([['egg', 'ไข่สัตว์เลี้ยง', 'item-egg'], ['box', 'กล่องแต่งตัว', 'item-box']], m)}
<div class="arena" id="arena" aria-live="polite">${!shown ? `${aura('A', 'mid')}<span class="prize" id="prize">${img('item-' + m)}</span><p>${ui.phase === 'shake' ? '<b>กำลังเปิด…</b>' : `${m === 'box' ? '' : D.MACHINES[m].about + '<br>'}<b>${lack ? `ยังขาด ${lack} ชิ้น` : 'ครบทุกชิ้นแล้ว'}</b>`}</p>${ui.phase === 'shake' ? '' : hunt}` : one ? `${D.rankOf(got[0].r) >= 2 ? aura(D.RANKS[D.rankOf(got[0].r)], 'mid') : ''}<div class="pop" id="pop">${card(s, got[0], true)}</div>` : `<div class="pop many" id="pop"><div class="ten">${got.map((g) => card(s, g)).join('')}</div><p>ดีที่สุดรอบนี้ ${D.SLOTS[best.slot].names[best.r]} ระดับ ${D.RANKS[D.rankOf(best.r)]}</p>${btn('open:dress', 'ไปลองใส่', 'green')}</div>`}</div>
<div class="odds"><div class="or">${D.RANKS.map((r, i) => `<div>${img('rank-' + r)}<b>${D.RATE[i]}%</b></div>`).join('')}</div>${[[D.SURE_A - pity.a, pity.a / D.SURE_A, 'A ขึ้นไป', 'a'], [D.SURE_SS - pity.ss, pity.ss / D.SURE_SS, 'SS', 'ss']].map(([l, w, t, c]) => `<div class="sure"><span class="bar ${c}"><span style="${fill(w)}"></span></span><span>อีก ${l} ครั้ง ได้ ${t} แน่นอน</span></div>`).join('')}</div>
<div class="pulls">${btn('draw:1', `<span>สุ่ม 1 ครั้ง</span>${cost ? coin(cost) : '<b>ฟรีวันนี้</b>'}`, 'white', ui.phase === 'shake' ? 'disabled' : s.coins < cost ? 'data-poor' : '')}${btn('draw:10', `<span>สุ่ม 10 ครั้ง</span>${coin(E.drawCost(s, 10))}`, 'gold', ui.phase === 'shake' ? 'disabled' : s.coins < E.drawCost(s, 10) ? 'data-poor' : '')}</div></section>`;
}

// ---------- กล่องข้อความ ----------
export const askPlot = (s) => { const c = D.plotCost(s.plots.length + 1); return `<section class="modal" role="dialog" aria-label="เปิดแปลงใหม่"><h1>เปิดแปลงที่ ${s.plots.length + 1}</h1><span class="gift wide">${img('plot-1-dry')}</span><p>ปลูกผักได้เพิ่มอีก 1 แปลง<br>${s.coins < c ? `เหรียญยังขาดอีก ${n(c - s.coins)}` : `จ่ายแล้วเหลือ ${n(s.coins - c)} เหรียญ`}</p>${btn('plot', `<span>เปิดแปลง</span>${coin(c)}`, 'gold wide', s.coins < c ? 'data-poor' : '')}${btn('close', 'ไว้ก่อน', 'plain wide')}</section>`; };
export const mastered = (k, star) => `<section class="modal" role="dialog" aria-label="ได้ดาวชำนาญ">${aura('A', 'mid')}<p class="big">ชำนาญ${D.CROPS[k].name}</p><span class="gift">${img('icon-' + k)}</span><span class="stars lg" role="img" aria-label="${star} จาก 3 ดาว">${[0, 1, 2].map((i) => `<i class="${i < star ? 'got' : ''}">${STAR}</i>`).join('')}</span><p>ขาย${D.CROPS[k].name}ได้แพงขึ้น ${star * D.MASTER_PLUS}%</p>${btn('close', 'เยี่ยมเลย', 'gold wide')}</section>`;
export function levelUp(u) {
  const guest = Object.keys(D.PEOPLE).find((w) => D.PEOPLE[w].lv === u.level);
  const c = u.crop && D.CROPS[u.crop], next = D.CROPS[D.CROP_KEYS.find((k) => D.CROPS[k].lv > u.level)];
  return `<section class="modal lvup" role="dialog" aria-label="เลเวลอัป">${aura('S', 'mid')}<p class="big">เลเวล ${u.level}</p>${c ? `<span class="gift">${img('icon-' + u.crop)}</span><h1>ปลูก${c.name}ได้แล้ว</h1><p>โตใน ${longClock(c.time)} ขายได้${c.unit}ละ ${n(c.sell)}</p>` : `<span class="gift">${img('item-box')}</span><h1>เก่งมาก</h1>${next ? `<p>ถึงเลเวล ${next.lv} ปลูก${next.name}ได้</p>` : ''}`}<div class="loot">${coin('+' + u.coins)}<span>${img('item-' + u.item)}<b>${D.ITEMS[u.item].name} +1</b></span></div>${guest ? `<p class="guest">${img('face-' + guest)}<span>${D.PEOPLE[guest].short}เริ่มมาสั่งผักแล้ว</span></p>` : ''}${u.level === D.HELPER.lv ? '<p class="note"><b>จ้างคนสวนมาช่วยเก็บผักได้แล้ว</b><br>ลุงมีเก็บผักให้แม้ปิดเกม</p>' : u.level === D.PRANK.lv ? '<p class="note"><b>แกล้งฟาร์มเพื่อนได้แล้ว</b><br>จ้างยามกับตำรวจไว้กันสวนตัวเองด้วย</p>' : D.HERD.some((k) => D.ANIMALS[k].lv === u.level) ? `<p class="note"><b>เลี้ยง${D.ANIMALS[D.HERD.find((k) => D.ANIMALS[k].lv === u.level)].name}ได้แล้ว</b><br>กดปุ่ม “คอกสัตว์” ที่แถบล่าง</p>` : u.level < 4 ? `<p class="note">${D.ITEMS[u.item].name} ${D.ITEMS[u.item].does}<br>กดใช้ได้ที่ปุ่ม “ไอเทม”</p>` : ''}${u.level === D.HELPER.lv ? btn('go:helper', 'ไปดูคนสวน', 'white wide') : u.level === D.PRANK.lv ? btn('go:rank', 'ไปหน้าเพื่อน', 'white wide') : D.HERD.some((k) => D.ANIMALS[k].lv === u.level) ? btn('go:barn', 'ไปดูคอก', 'white wide') : ''}${btn('close', 'รับเลย', 'gold wide')}</section>`;
}
export const fixed = (was, s) => `<section class="modal" role="dialog" aria-label="ปรับเซฟให้ตรง"><h1>ปรับเซฟให้ตรงแล้ว</h1><p>ตัวเลขในเซฟนี้มากกว่าที่ฟาร์มหาได้จริง เกมปรับกลับให้ตรงกับที่เล่นมา</p><div class="loot"><span>${coin(was.coins)}</span><span>→</span><span>${coin(s.coins)}</span></div>${was.level !== s.level ? `<p class="note">เลเวล ${n(was.level)} → ${n(s.level)}</p>` : ''}<p class="note">ผักและฟาร์มยังเล่นต่อได้ตามปกติ</p>${btn('close', 'เล่นต่อ', 'gold wide')}</section>`;
// บอกครั้งเดียวตอนเกมเปิดเซฟออนไลน์และพาขึ้นอันดับให้เอง
export const enlisted = () => `<section class="modal" role="dialog" aria-label="ขึ้นอันดับแล้ว"><span class="gift">${img('item-tfriend')}</span><h1>ฟาร์มคุณขึ้นอันดับแล้ว</h1><p>ใช้ชื่อสุ่มให้ก่อน และเก็บเซฟออนไลน์ให้ด้วย<br>เปลี่ยนชื่อหรือออกได้ในหน้าเพื่อน</p>${btn('go:rank', 'ดูอันดับ', 'gold wide')}${btn('close', 'เล่นต่อ', 'plain wide')}</section>`;
export const patch = () => `<section class="modal patch" role="dialog" aria-label="มีอะไรใหม่"><p class="ver">แพตช์ใหม่ ${D.NEWS.v}</p><h1>${D.NEWS.title}</h1><ul>${D.NEWS.list.map(([k, t]) => `<li><span>${img(k)}</span><p>${t}</p></li>`).join('')}</ul>${btn('close', 'ไปเล่นกัน', 'gold wide')}</section>`;
// ถามก่อนขายส่วนที่เหลือทั้งหมด บอกว่าอะไรจะหายไปบ้าง
export const askSpare = (s) => {
  const list = [...D.CROP_KEYS.map((k) => ['icon-' + k, E.spare(s, k), D.CROPS[k].name, E.priceOf(s, k, E.spare(s, k))]), ...D.HERD.map((k) => ['good-' + k, E.spare(s, k), D.ANIMALS[k].good, E.goodPrice(s, k, E.spare(s, k))]), ...D.HERD.map((k) => ['gold-' + k, s.meadow.gold[k] || 0, D.ANIMALS[k].good + 'ทอง', E.goodPrice(s, k, s.meadow.gold[k] || 0, true)])].filter((q) => q[1]);
  return `<section class="modal" role="dialog" aria-label="ยืนยันขายส่วนที่เหลือ"><h1>ขายทั้งหมดนี้ไหม</h1><div class="spares">${list.map(([pic, q, name]) => `<span aria-label="${name} ${q}">${img(pic)}<b>${n(q)}</b></span>`).join('')}</div><p>เก็บของที่ลูกค้าสั่งไว้ให้แล้ว<br>ขายแล้วเอาคืนไม่ได้</p>${btn('soldall', `<span>ขายเลย</span>${coin(list.reduce((a, q) => a + q[3], 0))}`, 'gold wide')}${btn('close', 'ไว้ก่อน', 'plain wide')}</section>`;
};
export const welcome = (r) => `<section class="modal" role="dialog" aria-label="ยินดีต้อนรับกลับ"><span class="gift">${img('item-tbasket')}</span><h1>กลับมาแล้ว</h1><p>ระหว่างที่ไม่อยู่<br>${r.ripe ? `มีผักโตพร้อมเก็บ ${r.ripe} แปลง` : ''}${r.eggs ? `${r.ripe ? '<br>' : ''}สัตว์ในคอกมีของให้เก็บ ${r.eggs} ตัว` : ''}</p>${r.eggs ? btn('go:barn', 'ไปที่คอก', r.ripe ? 'white wide' : 'gold wide') : ''}${r.ripe || !r.eggs ? btn('close', 'ไปเก็บผัก', 'gold wide') : btn('close', 'ไว้ก่อน', 'plain wide')}</section>`;
export const helped = (s, got, wage = 0) => `<section class="modal" role="dialog" aria-label="คนสวนเก็บผักให้แล้ว"><span class="gift face">${img('face-h')}</span><h1>${D.HELPER.name}เก็บผักให้แล้ว</h1>${pile(got)}<p>${wage ? `ค่าแรง ${n(wage)} เหรียญ<br>` : ''}${E.helperOn(s) ? `ยังทำงานต่ออีก ${clock((s.helper.until - s.at) / 1000, true)}` : 'หมดรอบจ้างแล้ว จ้างใหม่ได้เลย'}</p>${btn('close', 'ขอบคุณลุง', 'gold wide')}</section>`;
export const giftBox = (k, much = 1) => `<section class="modal" role="dialog" aria-label="ของขวัญประจำวัน">${D.ITEMS[k].rank === 'A' || D.ITEMS[k].rank === 'S' ? aura(D.ITEMS[k].rank, 'mid') : ''}<span class="gift">${img('item-' + k)}</span><h1>ส่งครบ 3 ใบแล้ว</h1><p>ได้${D.ITEMS[k].name} ${much} ชิ้น<br>${D.ITEMS[k].does}</p><p class="note">พรุ่งนี้ส่งครบ 3 ใบ รับได้อีก</p>${btn('close', 'รับเลย', 'gold wide')}</section>`;
export const nameOf = (r) => { const q = r && r.name; return r && typeof r.title === 'string' && r.title ? r.title.slice(0, 20) : q && D.NAME_A[q[0]] && D.NAME_B[q[1]] ? `${D.NAME_A[q[0]]}${D.NAME_B[q[1]]} ${Math.floor(q[2])}` : 'ฟาร์มนิรนาม'; };
const PUB = /^[0-9a-f-]{36}$/;
const tierChip = (score) => { const t = D.TIERS[D.tierOf(score)]; return `<em class="tier" style="background:${t.color}">${t.name}</em>`; };
const MEDAL = ['ทอง', 'เงิน', 'ทองแดง'];
const medals = (m) => (Array.isArray(m) ? m : []).slice(0, 3).map((v, i) => (v > 0 ? `<span class="medal m${i + 1}" role="img" aria-label="เหรียญ${MEDAL[i]} ${n(v)}"><svg viewBox="0 0 20 24" aria-hidden="true"><path class="rib" d="M4 1H9L11 10H7ZM16 1H11L9 10H13Z"/><circle cx="10" cy="16" r="6.500"/></svg>${v > 1 ? n(v) : ''}</span>` : '')).join('');
const wearing = (on) => Object.fromEntries(D.SLOT_KEYS.map((k) => [k, on && on[k] >= 0 && on[k] <= D.countOf(k) ? Math.floor(on[k]) : 0]).concat([['suit', on && on.suit >= 1 && on.suit <= D.SUITS ? Math.floor(on.suit) : 0]])); // ชุดของคนอื่นมาจากเครื่องเขา รับเฉพาะเลขที่มีภาพ
export const timeLeft = (sec) => (sec >= 86400 ? `เหลือ ${Math.floor(sec / 86400)} วัน ${Math.floor((sec % 86400) / 3600)} ชม.` : `เหลือ ${clock(Math.max(60, sec), true)}`);
const goTo = (s, r, ui) => (s.level < D.PRANK.lv ? '<em class="goto">เข้าดูฟาร์ม</em>' : ui.today && (ui.today.done || []).includes(r.pub) ? '<em class="goto done" role="img" aria-label="วันนี้ไปแล้ว">✓</em>' : '<em class="goto">ไปแกล้ง</em>');
function podium(s, top, ui) { // แท่นรางวัล 3 อันดับแรก ใส่ชุดจริงของเจ้าของฟาร์ม
  return `<ol class="podium">${[0, 1, 2].map((i) => {
    const r = top[i];
    if (!r) return `<li class="p${i + 1} free"><div><span class="step"><i>${i + 1}</i><small>ยังว่าง</small></span></div></li>`;
    const on = wearing(r.on), k = { on }, go = !r.me && PUB.test(r.pub);
    const body = `<span class="who"><span class="one">${aura(heroAura(k))}${farmer(on)}</span>${on.pet ? `<span class="one">${pet(on.pet, on.neck)}</span>` : ''}</span><span class="step"><i>${i + 1}</i><b>${esc(nameOf(r))}</b>${medals(r.medals) ? `<span class="medals">${medals(r.medals)}</span>` : ''}${coin(+r.score)}${go ? goTo(s, r, ui) : r.me ? '<small>ฟาร์มคุณ</small>' : ''}</span>`;
    return `<li class="p${i + 1} ${r.me ? 'me' : ''}">${go ? `<button type="button" data-act="visit:${r.pub}">${body}</button>` : `<div>${body}</div>`}</li>`;
  }).join('')}</ol>`;
}
// เป้าถัดไปของฉัน: แซงคนข้างหน้า หรือรักษาที่หนึ่ง
export function rival(q) {
  const top = q.top || [], at = top.findIndex((r) => r.me), mine = q.me ? +q.me.score : 0;
  if (at === 0) return top[1] ? `นำ ${esc(nameOf(top[1]))} อยู่ ${n(mine - top[1].score)} เหรียญ` : 'ชวนเพื่อนมาแข่งกัน';
  if (at > 0) return `อีก ${n(top[at - 1].score - mine + 1)} แซง ${esc(nameOf(top[at - 1]))}`;
  const last = top.at(-1);
  return !last ? 'ขายผักหรือส่งออเดอร์ก่อนใคร ได้ที่ 1 ทันที' : `อีก ${n(last.score - mine + 1)} ${top.length < 20 ? `แซง ${esc(nameOf(last))}` : 'ติด 20 อันดับแรก'}`;
}
const PEN_ICON = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 17L4 13L13.500 3.500L16.500 6.500L7 16Z"/></svg>';
function mineCard(q, me) { // การ์ดของฉัน: อันดับ ชื่อ คะแนน และเป้าเดียวที่ใกล้ที่สุด ระดับถัดไปเป็นบรรทัดรอง
  if (me.flag) return `<div class="mine"><div class="line"><span class="who2"><b>${esc(nameOf(me))}</b><small>ฟาร์มคุณ</small></span><button type="button" class="pen2" data-act="rename" aria-label="เปลี่ยนชื่อฟาร์ม">${PEN_ICON}</button></div><p>พักจากอันดับถึงวันจันทร์ เพราะเงินเพิ่มเร็วผิดปกติ</p></div>`;
  const top = q.top || [], at = top.findIndex((r) => r.me), score = +me.score, t = D.tierOf(score), next = D.TIERS[t + 1], foe = at > 0 ? top[at - 1] : at < 0 ? top.at(-1) : null;
  const pct = foe ? (score / (+foe.score + 1)) * 100 : next ? ((score - D.TIERS[t].from) / (next.from - D.TIERS[t].from)) * 100 : 100;
  return `<div class="mine"><div class="line"><i class="place" aria-label="${score > 0 ? `อันดับ ${n(me.rank)} จาก ${n(q.count)}` : 'ยังไม่มีคะแนน'}">${score > 0 ? n(me.rank) : '–'}</i><span class="who2"><b>${esc(nameOf(me))}</b><small>${tierChip(score)} ${medals(me.medals)}</small></span>${coin(score)}<button type="button" class="pen2" data-act="rename" aria-label="เปลี่ยนชื่อฟาร์ม">${PEN_ICON}</button></div>
<p class="goal">${foe || !next ? rival(q) : `อีก ${n(next.from - score)} เป็น${next.name}`}</p><span class="bar"><span style="${fill(pct / 100)}"></span></span></div>`;
}
function weekly(s, ui) { // ui.board: null = กำลังโหลด, 'off' = ต่อเน็ตไม่ได้, ไม่งั้นคือคำตอบจาก farm_board / ui.naming = ชื่อที่กำลังแก้ ('' ก็นับว่ากำลังแก้)
  const q = ui.board, me = q && q.me, joined = me && me.name;
  if (q === 'off') return `<p>ต่อเน็ตไม่ได้ ดูอันดับไม่ได้ตอนนี้</p>${btn('board', 'ลองใหม่', 'white wide')}`;
  if (!q) return '<p>กำลังโหลด…</p>';
  const top = q.top || [], past = q.past || {}, form = !joined || ui.naming != null, anon = joined && !me.title;
  const row = (r, i) => { if (r.me) return ''; const go = PUB.test(r.pub), body = `<i>${i + 4}</i><span><b>${esc(nameOf(r))}</b> ${medals(r.medals)}<small>เลเวล ${n(r.lv)}</small></span>${coin(+r.score)}${go ? goTo(s, r, ui) : ''}`; return `<li>${go ? `<button type="button" data-act="visit:${r.pub}">${body}</button>` : `<div>${body}</div>`}</li>`; };
  const list = top.slice(3).map(row).join(''), won = past.champ ? `<div class="past">${CUP}<span><b>${esc(nameOf(past.champ))}</b><small>แชมป์สัปดาห์ก่อน ${n(past.champ.score)}</small></span>${past.mine ? `<small>คุณที่ ${n(past.mine)} จาก ${n(past.count)}</small>` : ''}</div>` : '';
  return `${top.length ? podium(s, top, ui) : joined ? '' : '<p>สัปดาห์นี้ยังไม่มีใครขึ้นอันดับ เริ่มก่อนได้ที่ 1 ก่อน</p>'}${form
    ? `<div class="namer"><label for="fname">ชื่อฟาร์ม</label><div><input id="fname" maxlength="20" autocomplete="off" spellcheck="false" enterkeyhint="done" value="${esc(ui.naming || '')}">${btn('dice', 'สุ่ม', 'white')}</div><p>คนอื่นเห็นชื่อ เลเวล เงินที่หาได้ ชุดที่ใส่ เข้ามาดูฟาร์ม แกล้ง และขโมยผักได้ อย่าใช้ชื่อจริง${ui.cloud ? '' : '<br>เข้าร่วมแล้วจะเปิดเซฟออนไลน์ให้ด้วย'}</p></div>${joined ? `<div class="pair">${btn('unname', 'ยกเลิก', 'white')}${btn('join', 'ใช้ชื่อนี้', 'gold')}</div>` : btn('join', 'เข้าร่วมอันดับ', 'gold wide')}` : mineCard(q, me) + (anon && !me.flag ? btn('rename', 'ตั้งชื่อเอง เปิดให้เพื่อนมาเยี่ยม', 'white wide') : '')}<p class="msg" role="status">${esc(ui.note || '')}</p>${list ? `<ol class="board">${list}</ol>` : ''}
<button type="button" class="rulesbtn" data-act="rules" aria-expanded="${!!ui.rules}">กติกา ${ui.rules ? '▴' : '▾'}</button>${ui.rules ? `<div class="rules">${won}<p>หาเงินได้มากสุดชนะ เริ่มใหม่ทุกวันจันทร์</p><p>3 อันดับแรกได้เหรียญรางวัล <span class="nb">(แข่ง 3 ฟาร์มขึ้นไป)</span></p>${joined && !form ? btn('leave', 'ออกจากอันดับ', 'plain wide') : ''}</div>` : ''}`;
}
// ฟาร์มของคนอื่น: ดูอย่างเดียว ไม่มีปุ่มในฟาร์ม / v: null = กำลังโหลด, 'off' = เปิดไม่ได้, ไม่งั้น { title, s }
// สัตว์เลี้ยงที่มี แตะเพื่อเปลี่ยนตัวก่อนไปขโมย ตัวที่เก่งสุดอยู่ซ้าย
const crew = (my) => { const list = D.SLOTS.pet.names.map((_, r) => r).filter((r) => my.own['pet' + r] !== undefined).sort((a, b) => E.stealPct(my, b) - E.stealPct(my, a)); return list.length > 1 ? `<div class="crew" role="group" aria-label="เลือกสัตว์เลี้ยง">${list.map((r) => `<button type="button" data-act="bring:${r}" class="${my.on.pet === r + 1 ? 'on' : ''}" aria-pressed="${my.on.pet === r + 1}" aria-label="${D.SLOTS.pet.names[r]} ${E.stealPct(my, r)}%">${gear('pet', r)}<b>${E.stealPct(my, r)}%</b></button>`).join('')}</div>` : ''; };
export function visit(v, my = { coins: 0, on: {}, own: {} }, t = 'day') {
  const coins = my.coins, pct = my.on.pet ? E.stealPct(my) : 0;
  const top = (t) => head({ coins: 0 }, esc(t), 'light').replace(/<div class="pill money">.*?<\/div>/, '<span></span>').replace('aria-label="กลับฟาร์ม"', 'aria-label="กลับไปหน้าเพื่อน"').replace('data-act="close"', 'data-act="open:rank"');
  if (!v || v === 'off') return `<section class="screen visit" aria-label="ดูฟาร์ม">${top('ดูฟาร์ม')}<div class="blank"><p>${v ? 'เปิดฟาร์มนี้ไม่ได้<br>อาจปิดไม่ให้เข้าชมแล้ว หรือเน็ตหลุด' : 'กำลังเดินไปที่ฟาร์ม…'}</p></div></section>`;
  const s = v.s;
  return `<section class="screen visit" aria-label="ฟาร์ม ${esc(v.title)}">${top(v.title)}
<div class="strip">${sky(s, t)}<span class="hero"><span class="one">${aura(heroAura(s))}${farmer(E.lookOf(s))}</span>${s.on.pet ? `<span class="one">${aura(petAura(s))}${pet(s.on.pet, s.on.neck)}</span>` : ''}</span><span class="home">${homeView(s, '', D.HOUSES[E.houseLv(s) - 1].name)}</span></div>
<div class="facts"><span>เลเวล <b>${n(s.level)}</b></span><span>เก็บผัก <b>${n(s.total.harvest)}</b></span><span>ส่งออเดอร์ <b>${n(s.total.orders)}</b></span></div>
<div class="scroll"><div class="yard ${s.plots.length > 12 ? 'many' : ''}">${s.plots.map((_, i) => { const p = plotView(s, i); return `<div class="plot ${p.cls}" role="img" aria-label="${p.label}">${p.html}</div>`; }).join('')}</div>${D.HERD.some((k) => s.barn[k]) ? `<div class="herd" role="img" aria-label="คอกสัตว์ ${D.HERD.filter((k) => s.barn[k]).map((k) => `${D.ANIMALS[k].name} ${s.barn[k].length} ตัว`).join(' ')}">${D.HERD.flatMap((k) => (s.barn[k] || []).map((_, i) => beast(s, k, i))).join('')}</div>` : ''}</div>
<div class="prank"><p role="status">${esc(v.note || 'แกล้งหรือขโมย ฟาร์มนี้ได้วันละ 1 ครั้ง')}${v.left >= 0 ? `<br>วันนี้ไปได้อีก ${v.left} ฟาร์ม` : ''}</p>${v.sent ? btn('open:rank', 'กลับไปหน้าเพื่อน', 'white wide') : `<div class="toys">${Object.entries(D.PRANKS).map(([k, q]) => `<button type="button" data-act="toy:${k}" class="${v.pick === k ? 'on' : ''}" aria-pressed="${v.pick === k}" aria-label="${q.name} ${q.cost} เหรียญ ${q.does}">${img('prank-' + k)}<b>${q.name}</b>${coin(q.cost)}</button>`).join('')}<button type="button" data-act="toy:steal" class="${v.pick === 'steal' ? 'on' : ''}" aria-pressed="${v.pick === 'steal'}" aria-label="ขโมยผัก โอกาส ${pct}%">${img('prank-steal')}<b>ขโมย</b><span>${pct}%</span></button></div>${v.pick === 'steal' ? `<p>${pct ? `ให้${D.SLOTS.pet.names[my.on.pet - 1]}ไปคาบผักจากตะกร้าเขา${E.suited(my) ? ' ชุดเข้าคู่ +' + D.STEAL.suit + '%' : ''}<br>ถ้าโดนตำรวจจับ ปรับ ${n(D.STEAL.fine)}` : 'ต้องใส่สัตว์เลี้ยงก่อน ถึงจะขโมยผักได้'}</p>${crew(my)}${btn('prank', `ไปขโมย โอกาส ${pct}%`, 'gold wide', v.busy || !pct ? 'disabled' : '')}` : v.pick ? `<p>${D.PRANKS[v.pick].does}</p>${btn('prank', `<span>ส่ง${D.PRANKS[v.pick].name}</span>${coin(D.PRANKS[v.pick].cost)}`, 'gold wide', v.busy ? 'disabled' : coins < D.PRANKS[v.pick].cost ? 'data-poor' : '')}` : ''}`}</div></section>`;
}
// list = เรื่องจาก farm_news ที่ผ่าน E.happen แล้ว: { title, pub, kind, state, got, lost, safe, veg }
const story = (w) => {
  const steal = w.kind === 'steal', did = steal ? 'มาขโมยผัก' : `ส่ง${D.PRANKS[w.kind].name}มา`;
  if (w.state === 'caught') return `${did} โดนตำรวจจับ คุณได้ค่าปรับ ${n(w.got || 0)}`;
  if (w.state === 'block') return `${did} แต่ยามไล่กลับไป`;
  if (w.state === 'miss') return `${did} แต่คว้าพลาด`;
  if (steal) return w.lost ? `ขโมย${D.CROPS[w.veg].name}ไป ${w.lost} ${D.CROPS[w.veg].unit}` : `${did} แต่ตะกร้าว่างแล้ว`;
  return w.safe ? `${did} แต่สปริงเกลอร์กันไว้ได้` : `${did} ${D.PRANKS[w.kind].hit}`;
};
export const pranked = (list) => { const hit = list.filter((w) => w.state === 'hit').length; return `<section class="modal" role="dialog" aria-label="เรื่องในสวน"><h1>${hit ? `โดนแกล้ง ${n(hit)} ครั้ง` : `กันไว้ได้ ${n(list.length)} ครั้ง`}</h1><ul class="hits">${list.map((w) => `<li>${img(w.state === 'caught' ? 'item-police' : w.state === 'block' ? 'item-guard' : 'prank-' + w.kind)}<span><b>${esc(nameOf(w))}</b><small>${story(w)}</small></span>${PUB.test(w.pub) ? btn('visit:' + w.pub, 'เอาคืน', 'white') : ''}</li>`).join('')}</ul>${btn('close', 'ไปดูสวน', 'gold wide')}</section>`; };
export function me(s) {
  const next = D.CROPS[D.CROP_KEYS.find((k) => D.CROPS[k].lv > s.level)], need = D.xpNeed(s.level);
  return `<section class="sheet me" aria-label="ฟาร์มของฉัน"><header><h1>ฟาร์มของฉัน <small>เลเวล ${s.level}</small></h1>${X}</header>
<span class="bar"><span style="${fill(s.xp / need)}"></span></span><p>อีก ${n(need - s.xp)} XP ถึงเลเวล ${s.level + 1}${next ? ` · ปลูก${next.name}ได้ที่เลเวล ${next.lv}` : ''}</p>
<div class="sum">${[[n(s.total.earned), 'เงินที่หาได้'], [n(s.total.orders), 'ส่งออเดอร์แล้ว'], [Object.keys(s.own).length + '/' + D.PIECES, 'ของสะสม']].map(([v, t]) => `<div><b>${v}</b><small>${t}</small></div>`).join('')}</div>
<div class="pair">${btn('open:people', 'สมุดลูกค้า', 'white')}${btn('open:share', 'แชร์ภาพฟาร์ม', 'gold')}</div></section>`;
}
export const rank = (s, ui) => `<section class="sheet rank" aria-label="เพื่อน"><header><h1 class="ic">${CUP}<span>เพื่อน<small>${ui.board && ui.board.left > 0 ? timeLeft(ui.board.left) : 'อันดับประจำสัปดาห์'}</small></span></h1>${X}</header>${weekly(s, ui)}</section>`;
// ภาพอวดฟาร์ม ui.shot: null = กำลังวาด, 'off' = วาดไม่ได้, ไม่งั้น { url } / ui.canShare = เครื่องนี้ส่งไฟล์เข้าแอปอื่นได้
export function share(ui, skies) {
  const q = ui.shot, ready = q && q !== 'off';
  return `<section class="sheet share" aria-label="แชร์ภาพฟาร์ม"><header><h1>แชร์ภาพฟาร์ม</h1>${X}</header>
<div class="shot">${ready ? `<img src="${esc(q.url)}" alt="ภาพฟาร์มของคุณ">` : `<p>${q === 'off' ? 'สร้างภาพไม่ได้ ลองใหม่อีกครั้ง' : 'กำลังวาด…'}</p>`}</div>
<div class="skies" role="group" aria-label="ฉากหลัง">${Object.entries(skies).map(([k, t]) => `<button type="button" data-act="sky:${k}" class="${ui.sky === k ? 'on' : ''}" aria-pressed="${ui.sky === k}">${t}</button>`).join('')}</div>
${ui.canShare ? `<div class="pair">${btn('saveshot', 'บันทึกรูป', 'white', ready ? '' : 'disabled')}${btn('sendshot', 'แชร์', 'gold', ready ? '' : 'disabled')}</div>` : btn('saveshot', 'บันทึกรูป', 'gold wide', ready ? '' : 'disabled')}
<p class="msg" role="status">${esc(ui.note || '')}</p><p class="note">ถ้าบันทึกไม่ได้ ให้กดค้างที่ภาพแล้วเลือกบันทึก</p></section>`;
}
const HELP = [
  'แตะแปลงว่างเพื่อปลูก แตะที่หยดน้ำเพื่อรดน้ำ',
  'ขึ้นว่า “เก็บได้” แตะหรือลากนิ้วผ่านเพื่อเก็บ',
  'ดินแห้งผักไม่ตาย แค่โตช้าลงครึ่งหนึ่ง',
  'ปิดเกมไว้ ผักก็โตต่อ',
  'ปลูกตามที่ลูกค้าสั่ง ได้เงินมากกว่าขายที่ร้าน',
  'ทุกวันสุ่มฟรี 1 ครั้ง ส่งครบ 3 ใบได้ไอเทมฟรี',
  'เลเวล 8 เลี้ยงสัตว์ได้ ทำอาหารให้กินแล้วรอเก็บของไปขาย',
  'สัตว์อดเกิน 1 วันจะป่วย ให้ยาหรือจ้างหมอภายใน 1 วัน ไม่งั้นตาย',
  'สัตว์โต 2 ตัวที่ไม่หิวไม่ป่วย ถ้าคอกมีที่ว่าง มีลูกเองได้'
];
// ui.canBuzz เป็น false บน iPhone เพราะ Safari สั่นไม่ได้ ใช้เลือกข้อความเรื่องเซฟด้วย
const CLOUD = { ok: 'เก็บออนไลน์แล้ว', off: 'ยังส่งไม่ได้ เกมจะลองส่งใหม่ให้เอง', ask: 'เซฟสองเครื่องไม่ตรงกัน รอคุณเลือก', wait: 'กำลังส่ง…' };
const online = (ui) => (ui.cloud
  ? `<h2>เซฟออนไลน์</h2><p>${CLOUD[ui.cloudState] || CLOUD.wait}<br>เครื่องอื่นเล่นต่อได้ด้วยรหัสฟาร์ม ใครมีรหัสนี้ก็เปิดฟาร์มคุณได้ เก็บไว้ให้ดี</p><p class="farmcode">${ui.peek ? esc(ui.cloud.code) : 'FARM-•••••-•••••-•••••'}</p><div class="pair">${btn('peek', ui.peek ? 'ซ่อนรหัส' : 'แสดงรหัส', 'white', `aria-pressed="${!!ui.peek}"`)}${btn('farmcode', 'คัดลอกรหัส', 'gold')}</div>${btn('offline', 'เลิกใช้บนเครื่องนี้', 'plain wide')}`
  : `<h2>เซฟเกม</h2><p>ตอนนี้เซฟอยู่ในเครื่องนี้ที่เดียว เปิดเซฟออนไลน์แล้วเล่นต่อเครื่องอื่นได้ ไม่ต้องสมัคร</p>${btn('online', 'เปิดเซฟออนไลน์', 'gold wide')}${btn('copy', 'คัดลอกรหัสเซฟเก็บไว้เอง', 'white wide')}`);
// เล่นไปทั้งสองที่: ให้คนเล่นเลือกเอง ไม่ทับให้
export const versus = (mine, theirs, at) => { const row = (t, q, act, cls) => `<div class="side"><h2>${t}</h2><p>เลเวล ${q.level} · ${n(q.coins)} เหรียญ<br>ของสะสม ${Object.keys(q.own).length}/${D.PIECES}</p>${btn(act, 'ใช้อันนี้', cls)}</div>`; return `<section class="modal" role="dialog" aria-label="เลือกเซฟ"><h1>จะใช้เซฟไหน</h1><p>เซฟสองที่ไม่ตรงกัน อันที่ไม่ได้เลือกจะหายไป</p>${row('เครื่องนี้', mine, 'mine', 'white')}${row('ออนไลน์', theirs, 'theirs', 'white')}<p class="note">ออนไลน์เซฟเมื่อ ${esc(new Date(at).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }))}</p>${btn('close', 'ไว้ก่อน', 'plain wide')}</section>`; };
export const settings = (s, ui) => `<section class="sheet set" aria-label="ตั้งค่า"><header><h1>ตั้งค่า</h1>${X}</header>
<div class="opt"><span>เพลง</span>${btn('flip:music', s.set.music ? 'เปิด' : 'ปิด', s.set.music ? 'green' : 'white', `aria-pressed="${s.set.music}"`)}</div><div class="opt"><span>เสียงกด</span>${btn('flip:sound', s.set.sound ? 'เปิด' : 'ปิด', s.set.sound ? 'green' : 'white', `aria-pressed="${s.set.sound}"`)}</div><div class="opt"><span>ภาพเคลื่อนไหว</span>${btn('motion', ui.motion ? 'เปิด' : 'ปิด', ui.motion ? 'green' : 'white', `aria-pressed="${!!ui.motion}"`)}</div><div class="opt"><span>เช้าและกลางคืน</span>${btn('always', ui.always ? 'ปิด' : 'เปิด', ui.always ? 'white' : 'green', `aria-pressed="${!ui.always}"`)}</div>${ui.canBuzz ? `<div class="opt"><span>สั่นตอนเก็บผัก</span>${btn('flip:buzz', s.set.buzz ? 'เปิด' : 'ปิด', s.set.buzz ? 'green' : 'white', `aria-pressed="${s.set.buzz}"`)}</div>` : ''}
${btn('patch', 'มีอะไรใหม่', 'white wide')}<details><summary class="btn white wide" style="list-style:none;text-align:center">วิธีเล่น</summary>${HELP.map((t, i) => `<p style="margin:${i ? 6 : 13}px 4px 0">${t}</p>`).join('')}</details>
${online(ui)}
${ui.canBuzz ? '' : '<p class="note">ไอคอนบนหน้าจอโฮมของ iPhone ใช้เซฟแยกจาก Safari ย้ายได้ด้วยรหัส</p>'}
<label for="code">มีรหัสจากเครื่องอื่น วางที่นี่</label><textarea id="code" rows="2" spellcheck="false" autocomplete="off"></textarea>${btn('restore', 'เปิดจากรหัส', 'white wide')}
<p class="msg" role="status">${esc(ui.note || '')}</p>${btn('reset', ui.sure ? 'แตะอีกครั้งเพื่อลบเซฟทั้งหมด' : 'เริ่มเกมใหม่', 'red wide')}<p class="note">สุ่มของใช้เหรียญในเกมเท่านั้น ไม่มีการเติมเงิน<br>เวอร์ชัน ${D.VERSION}</p></section>`;

// ---------- สอนเล่น ----------
// ตัดบรรทัดเอง (<br>) ให้แต่ละบรรทัดสั้นพอสำหรับจอกว้าง 320 คำจะได้ไม่ขาดกลางคำ
export const TUTOR = [
  { at: '.plot.empty', text: 'แตะแปลงว่าง 3 แปลง<br>เพื่อปลูกผักบุ้ง' },
  { at: '.plot.thirsty', text: 'เห็นหยดน้ำ แตะเพื่อรดน้ำ<br>ผักจะโตเร็วขึ้นมาก' },
  { at: '.plot.ripe', text: 'พอขึ้นว่า “เก็บได้”<br>แตะหรือลากนิ้วผ่านเพื่อเก็บ' },
  { at: '.ticket.ready', text: 'ป้าแดงสั่งผักบุ้ง 3 กำ<br>ครบแล้ว แตะส่งรับเงินเลย' },
  { at: '#nav-dress', text: 'สุ่มสัตว์เลี้ยงฟรีวันละครั้ง<br>แตะ “แต่งตัว” ไปรับตัวแรก' }
];
