// ตัวเลขและชื่อทั้งหมดของเกม แก้สมดุลที่ไฟล์นี้ไฟล์เดียว
export const VERSION = '0.20.1';

const MIN = 60, HOUR = 3600;

// time = วินาที, cost = ค่าเมล็ด, sell = ราคาขาย, lv = เลเวลที่ปลดล็อก
export const CROPS = {
  bung: { name: 'ผักบุ้ง', unit: 'กำ', time: 30, cost: 5, sell: 9, xp: 1, lv: 1 },
  kad: { name: 'ผักกาด', unit: 'หัว', time: MIN, cost: 12, sell: 22, xp: 3, lv: 2 },
  chili: { name: 'พริก', unit: 'ถุง', time: 5 * MIN, cost: 20, sell: 38, xp: 6, lv: 3 },
  tomato: { name: 'มะเขือเทศ', unit: 'ลูก', time: 10 * MIN, cost: 30, sell: 58, xp: 10, lv: 5 },
  corn: { name: 'ข้าวโพด', unit: 'ฝัก', time: 30 * MIN, cost: 50, sell: 95, xp: 18, lv: 7 },
  pumpkin: { name: 'ฟักทอง', unit: 'ลูก', time: HOUR, cost: 80, sell: 150, xp: 28, lv: 9 },
  eggplant: { name: 'มะเขือม่วง', unit: 'ลูก', time: 4 * HOUR, cost: 150, sell: 280, xp: 55, lv: 12 },
  melon: { name: 'แตงโม', unit: 'ลูก', time: 8 * HOUR, cost: 260, sell: 480, xp: 90, lv: 15 }
};
export const CROP_KEYS = Object.keys(CROPS);

// ความชำนาญ: เก็บผักชนิดเดิมครบจำนวนได้ดาว ดาวละ +5% ราคาขายของผักชนิดนั้น
export const MASTER = { bung: [40, 250, 1200], kad: [30, 200, 900], chili: [30, 150, 700], tomato: [20, 120, 500], corn: [20, 100, 400], pumpkin: [15, 80, 350], eggplant: [15, 80, 350], melon: [15, 80, 350] };
export const MASTER_PLUS = 5;

// คนสวนรับจ้าง: จ้างครั้งละ 1 วัน ทำงานครบเวลา ตอนคนเล่นไม่อยู่เก็บได้ไม่เกิน rounds รอบต่อแปลง (more = บ้านขั้น 5 ขึ้นไป) กลับมาแตะเกมแล้วนับใหม่ ไม่จ่ายล่วงหน้า หักส่วนแบ่ง share ของกำไร (ราคาขาย - เมล็ด) ตามผักที่เก็บจริง
export const HELPER = { name: 'ลุงมี', lv: 3, hours: 24, rounds: 3, more: 4, share: 0.25 };

// ของแกล้งเพื่อน ซื้อตอนเข้าดูฟาร์มเขา ราคาหักเมื่อส่งสำเร็จ จำนวนต่อวันและเลเวลขั้นต่ำคุมที่ฐานข้อมูล (farm.prank_rule) ต้องตรงกัน
// แมลงที่จับได้ให้ปุ๋ยตัวละ 1 ถุง (40 เหรียญ) ราคาของแกล้งต้องแพงกว่าปุ๋ยที่คนโดนได้ ไม่งั้นส่งให้กันเองแล้วกำไร
export const PRANKS = {
  worm: { name: 'หนอน', cost: 100, does: '1 แปลง โตช้าลงครึ่งหนึ่งจนกว่าจะจับ', hit: 'แตะเพื่อจับ ได้ปุ๋ย 1 ถุง', bugs: 1 },
  drought: { name: 'ภัยแล้ง', cost: 250, does: 'ดินแห้งทั้งสวน ต้องรดน้ำใหม่', hit: 'ดินแห้งแล้ว ลากนิ้วรดน้ำใหม่' },
  locust: { name: 'ตั๊กแตน', cost: 300, does: '3 แปลง โตช้าจนกว่าจะไล่ครบ', hit: 'แตะไล่ให้ครบ ได้ปุ๋ยตัวละถุง', bugs: 3 },
  storm: { name: 'พายุ', cost: 600, does: 'ผักที่กำลังโตถอยไป 1 ใน 4', hit: 'ผักที่ยังไม่โตถอยไป 1 ใน 4', back: 0.25 }
};
// ขโมยผักจากตะกร้าเขา ไม่เสียเหรียญ โอกาสตามสัตว์เลี้ยงที่ใส่อยู่ ดาวละ +1 ใส่หมวกกับชุดสายแสบเข้าคู่ +suit ได้ 1 ใน 5 ของที่เขามี ไม่เกิน take ชิ้น
// extra = หยิบเพิ่ม, slip = โอกาสหลบยาม (ยกเว้นยามที่กัน 100%), dodge = โอกาสหลบตำรวจ เรียงตามตัวสัตว์
export const STEAL = { name: 'ขโมยผัก', pct: [20, 30, 40, 55, 70, 35, 45, 55, 65, 75], most: 85, take: 5, fine: 1000, suit: 5, extra: [0, 0, 0, 0, 0, 0, 0, 1, 0, 2], slip: [0, 0, 0, 0, 0, 0, 0, 0, 25, 0], dodge: [0, 0, 0, 0, 0, 0, 0, 0, 0, 25] };
// จ้างครั้งละ 1 วัน ตัวเลขทั้งหมดในส่วนนี้ต้องตรงกับฐานข้อมูล (farm.duty, farm.fines) ซึ่งเป็นคนทอยผลจริง
export const GUARDS = [{ name: 'ยามฝึกหัด', block: 50, cost: 500 }, { name: 'ยามมือเก๋า', block: 75, cost: 1500 }, { name: 'ยามเหล็ก', block: 100, cost: 4000 }];
export const POLICE = { name: 'ตำรวจหมู่บ้าน', catch: 60, cost: 1200, fine: 2 }; // ค่าปรับของแกล้ง = ราคาของ x fine
export const DUTY = 24 * HOUR;
export const LOOT_DAY = 15000; // เหรียญจากขโมยและค่าปรับรวมกันได้ไม่ถึงนี้ต่อวัน ใช้ตรวจบัญชี
export const PRANK = { slow: 0.5, lv: 5, out: 3, in: 3, storms: 1 };
export const BIRTH = Date.UTC(2026, 11, 24); // วันที่เปิดเกม ฟาร์มที่ไม่ได้จดวันเริ่มไว้ (ก่อน 0.6.0) ถือว่าเริ่มวันนี้
export const START = { coins: 40, seeds: { bung: 6 }, plots: 6 };

// ประสบการณ์ที่ต้องใช้จากเลเวล n ไป n + 1
export const xpNeed = (lv) => Math.round((12 * lv ** 1.7) / 2) * 2;

export const ITEMS = {
  can: { name: 'บัวทอง', does: 'รดน้ำทุกแปลงทันที', rank: 'C', cost: 30 },
  fert: { name: 'ปุ๋ยเร่งโต', does: 'ลดเวลาที่เหลือครึ่งหนึ่ง', rank: 'C', cost: 40, aim: true },
  bell: { name: 'กระดิ่งเรียกลูกค้า', does: 'เปลี่ยนออเดอร์ 1 ใบ', rank: 'B', cost: 50 },
  seed: { name: 'ซองเมล็ดปริศนา', does: 'สุ่มเมล็ดผัก 3 เมล็ด', rank: 'B', cost: 60 },
  rain: { name: 'สปริงเกลอร์', does: 'ดินชุ่มทุกแปลง 8 ชั่วโมง', rank: 'A', cost: 100 },
  giant: { name: 'ยาผักยักษ์', does: 'แปลงนั้นได้ผัก 2 เท่า', rank: 'S', cost: 120, aim: true, daily: 2 }
};
export const ITEM_KEYS = Object.keys(ITEMS);
export const RAIN_SECONDS = 8 * HOUR;

// ภารกิจ 7 วันแรก วันละข้อ kind = ช่องใน total ที่นับ seeds = เมล็ดของผักที่ดีที่สุดที่ปลูกได้
export const QUESTS = [
  { kind: 'harvest', n: 15, seeds: 5 }, { kind: 'orders', n: 3, item: 'fert', q: 5 }, { kind: 'harvest', n: 40, seeds: 10 },
  { kind: 'orders', n: 4, item: 'rain', q: 2 }, { kind: 'draws', n: 1, seeds: 12 }, { kind: 'harvest', n: 60, item: 'giant', q: 2 }, { kind: 'orders', n: 6, item: 'rain', q: 2, seeds: 15 }
];
export const QUEST_LV = 12; // คนที่เลเวลถึงนี้ก่อนมีภารกิจ ไม่ต้องทำ
export const HOUSES = [
  { name: 'กระท่อม', plots: 12, cost: 0 },
  { name: 'บ้านไม้', plots: 16, cost: 1000 },
  { name: 'บ้านใต้ถุนสูง', plots: 20, cost: 6000 },
  { name: 'เรือนไทย', plots: 24, cost: 30000 },
  { name: 'เรือนไทยหมู่', plots: 24, cost: 150000, does: 'ปิดเกมไว้ ลุงมีเก็บได้ 4 รอบ' },
  { name: 'คฤหาสน์กลางทุ่ง', plots: 24, cost: 400000, does: 'สุ่มฟรีได้วันละ 2 ครั้ง' }
];
export const BASE_HOUSE = 4; // เซฟเก็บบ้านขั้น 1-4 ใน house ขั้นที่สูงกว่านี้เก็บเป็นจำนวนขั้นใน home.up เกมรุ่นเก่าจะได้ไม่ตัดทิ้ง
// ของแต่งบ้าน สีหลังคา และชุดแฟชั่น: สวยอย่างเดียว ไม่เพิ่มค่าพลัง ซื้อครั้งเดียวได้เลย ราคาต้องตรงกับ farm.homes() ในฐานข้อมูล
export const HOME = {
  fence: { kind: 'yard', name: 'รั้วดอกไม้', cost: 3000 },
  bed: { kind: 'yard', name: 'สวนดอกไม้', cost: 5000 },
  scare: { kind: 'yard', name: 'หุ่นไล่กา', cost: 8000 },
  lamp: { kind: 'yard', name: 'โคมไฟ', cost: 15000 },
  pond: { kind: 'yard', name: 'บ่อปลาคาร์ป', cost: 30000 },
  roof1: { kind: 'roof', name: 'หลังคาฟ้า', cost: 4000, color: '#5CC3F0' },
  roof2: { kind: 'roof', name: 'หลังคาชมพู', cost: 4000, color: '#FF9FC0' },
  roof3: { kind: 'roof', name: 'หลังคาทอง', cost: 50000, color: '#FFD84D' },
  suit1: { kind: 'suit', name: 'เชฟ', cost: 15000 },
  suit2: { kind: 'suit', name: 'คาวบอยบ้านทุ่ง', cost: 30000 },
  suit3: { kind: 'suit', name: 'หมอลำ', cost: 60000 },
  fire: { kind: 'yard', name: 'กองไฟ', cost: 0, season: 0 },
  kite: { kind: 'yard', name: 'ว่าวจุฬา', cost: 0, season: 1 },
  frog: { kind: 'yard', name: 'กบถือใบบัว', cost: 0, season: 2 },
  suit4: { kind: 'suit', name: 'ปีใหม่ 2570', cost: 0, event: 'ny27' }
};
// ของแจกตามเทศกาล: รับได้เฉพาะช่วง from ถึง to (เวลาไทย) ได้แล้วเก็บไว้ตลอด จดไว้ใน event ของเซฟ เพราะเกมรุ่นเก่าตัด home.own ที่ไม่รู้จัก แต่พก event ให้
export const EVENTS = { ny27: { item: 'suit4', from: Date.UTC(2026, 11, 30, 17), to: Date.UTC(2027, 0, 7, 17), until: '7 ม.ค.' } };
// ฤดูกาล: หมุนทุกวันจันทร์พร้อมรอบอันดับ นับจาก from (จันทร์ 4 ม.ค. 2570 เวลาไทย) ก่อนหน้านั้นเป็นฤดูแรก
// ผักประจำฤดูโตไวขึ้น grow % และลูกค้าสั่งถี่ขึ้น want เท่า ราคาเท่าเดิม เก็บครบ goal ในสัปดาห์นั้นได้ item ฟรี (จดไว้ใน season.got ของเซฟด้วย เหตุผลเดียวกับ event)
export const SEASON = { from: Date.UTC(2027, 0, 3, 17), grow: 15, want: 2, lv: 3 };
export const SEASONS = [
  { k: 'cool', name: 'ฤดูหนาว', crops: ['kad', 'tomato', 'pumpkin'], item: 'fire', goal: 200, does: 'สัตว์ไม่ป่วยเอง' },
  { k: 'hot', name: 'ฤดูร้อน', crops: ['chili', 'corn', 'melon'], item: 'kite', goal: 200, does: 'ส่งครบ 3 ใบ ได้ไอเทม 2 ชิ้น' },
  { k: 'rain', name: 'ฤดูฝน', crops: ['bung', 'eggplant'], item: 'frog', goal: 100, does: 'ไม่ต้องรดน้ำ' }
];
export const TIMES = [[5, 'morn'], [9, 'day'], [17, 'dusk'], [19, 'night']]; // เริ่มกี่โมง (เวลาไทย) เปลี่ยนแค่ภาพ
export const HOME_KEYS = Object.keys(HOME);
export const YARD = HOME_KEYS.filter((k) => HOME[k].kind === 'yard'); // เรียงจากหลังไปหน้า: รั้วอยู่หลังบ้าน ที่เหลืออยู่หน้าบ้าน
export const ROOFS = 3;
export const SUITS = 4;
export const emptyHome = () => ({ up: 0, own: {}, roof: 0, suit: 0, free: '' }); // own: 1 = มีแล้ว ของแต่งลานเป็น 0 ได้ = มีแต่เก็บไว้ก่อน, free = วันที่ใช้สุ่มฟรีครั้งที่ 2
export const SOILS = [
  { name: 'ดินธรรมดา', does: 'แปลงเริ่มต้น', cost: 0 },
  { name: 'ดินดำ', does: 'ผักโตเร็วขึ้น 15%', cost: 250 },
  { name: 'แปลงยกขอบ', does: 'ขายผักได้เพิ่ม 20%', cost: 1200 },
  { name: 'ระบบน้ำหยด', does: 'ไม่ต้องรดน้ำเอง', cost: 4000 }
];
// ราคาเปิดแปลงที่ n (นับจาก 1) แพงขึ้นทีละ 25%
export const plotCost = (n) => (n <= START.plots ? 0 : Math.round((100 * 1.25 ** (n - START.plots - 1)) / 5) * 5);

// ---------- ของสุ่ม 5 rank ----------
export const RANKS = ['C', 'B', 'A', 'S', 'SS'];
export const RATE = [50, 30, 14, 5, 1];
export const PLUS = [2, 4, 7, 11, 16];
export const ALL_PLUS = 8; // ช้างเพิ่มทุกค่า
export const maxStar = (slot) => (slot === 'pet' ? 10 : 3); // สัตว์เลี้ยงมีตัวละชิ้น เลยเลี้ยงให้สนิทได้นานกว่า
export const REFUND = [30, 50, 100, 300, 1000]; // ของซ้ำที่ดาวเต็มแล้ว คืนเป็นเหรียญ
export const SURE_A = 10; // ครบ 10 ครั้งได้ A ขึ้นไปแน่นอน
export const SURE_SS = 80; // ครบ 80 ครั้งได้ SS แน่นอน
export const DRAW_ONE = 200;
export const DRAW_TEN = 1800;

export const STATS = {
  grow: { name: 'โตไว', does: 'ผักโตเร็วขึ้น' },
  sell: { name: 'ขายดี', does: 'ขายผักและส่งออเดอร์ได้เงินเพิ่ม' },
  luck: { name: 'โชคดี', does: 'โอกาสเก็บได้ผัก 2 เท่า' },
  seed: { name: 'คืนเมล็ด', does: 'โอกาสได้เมล็ดคืนตอนเก็บ' },
  all: { name: 'ทุกค่า', does: 'เพิ่มทั้งสี่ค่า' }
};
export const SLOTS = {
  hat: { name: 'หมวก', stat: 'grow', names: ['หมวกฟาง', 'งอบ', 'มงกุฎดอกไม้', 'หมวกฟักทองทอง', 'มงกุฎราชาผัก', 'หมวกกันฝน', 'ผ้าโพกชาวเล', 'ผ้าคาดนินจา', 'หมวกโจรสลัด', 'มงกุฎนาคราช'] },
  shirt: { name: 'ชุด', stat: 'sell', names: ['เสื้อม่อฮ่อม', 'เอี๊ยมยีนส์', 'เสื้อลายดอก', 'ชุดไทยทอง', 'ชุดราชาผัก', 'เสื้อกันฝน', 'เสื้อชาวเล', 'ชุดนินจา', 'เสื้อคลุมโจรสลัด', 'ชุดนาคราช'] },
  shoes: { name: 'รองเท้า', stat: 'seed', names: ['รองเท้าแตะ', 'บูทยาง', 'รองเท้าลายดอก', 'บูทติดปีก', 'บูทราชาผัก'] },
  pet: { name: 'สัตว์เลี้ยง', stats: ['grow', 'luck', 'sell', 'grow', 'all', 'seed', 'luck', 'sell', 'luck', 'all'], names: ['ไก่', 'หมา', 'แมววิเชียรมาศ', 'ควายเผือก', 'ช้างทรงเครื่อง', 'หนูนา', 'กระรอก', 'ลิงแสม', 'จิ้งจอก', 'พญานาคน้อย'] },
  neck: { name: 'เครื่องประดับ', stat: 'luck', names: ['กระดิ่ง', 'ผ้าขาวม้า', 'ปลอกคอดอกไม้', 'มาลัยทอง', 'ผ้าคลุมราชา'] }
};
export const SLOT_KEYS = Object.keys(SLOTS);
export const SETS = ['ม่อฮ่อม', 'เอี๊ยมยีนส์', 'ลายดอก', 'ไทยทอง', 'ราชาผัก', 'กันฝน', 'ชาวเล', 'นินจา', 'โจรสลัด', 'นาคราช']; // ลำดับเดียวกับหมวกและเสื้อ
// ชิ้นที่ 0-4 คือ C ถึง SS ชุดแรก ชิ้นที่ 5-9 คือ C ถึง SS ของสายแสบ (หมวก ชุด สัตว์เลี้ยง) ห้ามสลับลำดับ เซฟเก็บเป็นเลขนี้
export const SLY = 5;
export const rankOf = (i) => i % 5;
export const countOf = (slot) => SLOTS[slot].names.length;
export const PIECES = SLOT_KEYS.reduce((a, k) => a + countOf(k), 0);
export const MACHINES = {
  egg: { name: 'ไข่สัตว์เลี้ยง', slots: ['pet'], about: 'สัตว์เลี้ยง 10 ตัว สายฟาร์มและสายแสบ' },
  box: { name: 'กล่องแต่งตัว', slots: ['hat', 'shirt', 'shoes', 'neck'], about: 'หมวก ชุด รองเท้า และเครื่องประดับ 30 ชิ้น' }
};

// ---------- ลูกค้า ----------
export const PEOPLE = {
  a: { name: 'ป้าแดง ร้านส้มตำ', short: 'ป้าแดง', say: ['ขอผักสด ๆ ไว้แกล้มนะ', 'ลูกค้าแน่นร้านเลยจ้ะ', 'ผักสวนนี้กรอบที่สุด'] },
  b: { name: 'ลุงชัย ร้านก๋วยเตี๋ยว', short: 'ลุงชัย', say: ['ผักหมดร้านแล้ว ช่วยที', 'น้ำซุปเดือดรอแล้ว', 'เอาไปลวกใส่ชามพิเศษ'] },
  c: { name: 'ครูนก โรงเรียนบ้านทุ่ง', short: 'ครูนก', say: ['จะทำอาหารกลางวันเด็ก ๆ จ้ะ', 'เด็ก ๆ ชอบผักสวนนี้มาก', 'พรุ่งนี้มีงานโรงเรียน'] },
  f: { lv: 5, name: 'พี่ต้น ร้านปิ้งย่าง', short: 'พี่ต้น', likes: ['kad', 'chili'], size: 1.3, say: ['เตาร้อนแล้ว ขอผักเยอะ ๆ', 'น้ำจิ้มต้องพริกสวนนี้', 'คืนนี้โต๊ะเต็มอีกแล้ว'] },
  e: { lv: 6, name: 'น้องมะลิ ข้างบ้าน', short: 'น้องมะลิ', likes: ['bung', 'kad'], size: 0.8, bonus: 1.25, gift: { seed: 2 }, say: ['แม่ใช้มาซื้อผักค่ะ', 'หนูมีเมล็ดมาแลกด้วย', 'หนูอยากปลูกผักเก่ง ๆ'] },
  d: { lv: 7, name: 'ยายปุ๊ ขายขนม', short: 'ยายปุ๊', likes: ['corn', 'pumpkin'], say: ['จะทำขนมไปขายที่วัด', 'ขอลูกสวย ๆ นะลูก', 'ขนมยายหวานกำลังดี'] },
  g: { lv: 9, name: 'หมออร อนามัย', short: 'หมออร', kinds: 3, size: 0.7, bonus: 1.36, gift: { item: 'fert' }, say: ['คนไข้ต้องกินผักให้ครบ', 'ผักหลายสีดีต่อสุขภาพ', 'มีปุ๋ยดี ๆ มาฝาก'] },
  k: { lv: 12, name: 'เชฟเมย์ โรงแรม', short: 'เชฟเมย์', likes: ['eggplant', 'tomato', 'corn'], say: ['เมนูใหม่ต้องใช้ผักชั้นหนึ่ง', 'แขกถามหาผักสวนนี้', 'ขอของสดที่สุดนะคะ'] },
  i: { lv: 13, name: 'หลวงตา วัดบ้านทุ่ง', short: 'หลวงตา', likes: ['bung', 'kad'], size: 1.3, bonus: 1.35, gift: { item: 'can' }, say: ['เจริญพรโยม', 'วันนี้มีโรงทาน', 'ผักสดดี อนุโมทนา'] },
  j: { lv: 15, name: 'เจ๊หงส์ แม่ค้าส่ง', short: 'เจ๊หงส์', likes: ['corn', 'tomato', 'chili', 'pumpkin'], size: 1.4, kinds: 3, daily: true, gift: { item: 'rain' }, say: ['เหมาหมดเลยจ้า', 'รถรออยู่หน้าไร่แล้ว', 'ของดีเจ๊จ่ายไม่อั้น'] }
};
// likes = ผักที่ชอบสั่ง, size = จำนวนเทียบปกติ, kinds = จำนวนชนิด, bonus = ราคาเทียบขายร้าน (คนที่มีของแถมจ่ายน้อยลง ห้ามเกิน ORDER_BONUS เพราะตัวตรวจบัญชีใช้เป็นเพดาน), daily = มาวันละครั้ง
export const HEARTS = [{ n: 5, item: 'seed' }, { n: 20, item: 'rain' }, { n: 50, item: 'giant' }]; // ส่งให้คนเดิมครบ ได้หัวใจและของขวัญ
export const ORDER_BONUS = 1.4; // ส่งออเดอร์ได้เงินมากกว่าขายร้าน 40%
// ฟาร์มใหญ่ขึ้น ลูกค้าสั่งมากขึ้น ราคาต่อชิ้นเท่าเดิม: ตั้งแต่เลเวล from ผักที่โตช้าสั่งเพิ่มเลเวลละ step ไม่เกิน most เท่า dear = สั่งผักแพงถี่ขึ้นแค่ไหน two = เกินกี่เท่าถึงมีใบผักโตนานพร้อมกันได้ 2 ใบ (ปรับด้วย qa/sim ถ้าเพิ่มจำนวนโดยไม่เพิ่มผักแพง คนเล่นจะจนลง)
export const ORDER_GROW = { from: 8, step: 0.12, most: 5, dear: 2, two: 1.5 };
export const DAILY_ORDERS = 3; // ส่งครบวันละ 3 ใบ ได้ไอเทมฟรี

// ชื่อฟาร์มบนอันดับ: สุ่มจากรายการนี้กับเลข 2 หลัก ไม่ให้พิมพ์เอง จะได้ไม่มีคำหยาบหรือข้อมูลส่วนตัว (ฐานข้อมูลเก็บแค่ลำดับ ห้ามสลับที่)
export const NAME_A = ['ผักบุ้ง', 'ผักกาด', 'พริก', 'มะเขือเทศ', 'ข้าวโพด', 'ฟักทอง', 'มะเขือม่วง', 'แตงโม', 'ลูกเจี๊ยบ', 'น้องหมา', 'น้องแมว', 'ควายน้อย', 'ช้างน้อย', 'ทุ่งนา', 'ดอกไม้', 'สายรุ้ง', 'ก้อนเมฆ', 'พระจันทร์', 'หยดน้ำ', 'ตะวัน'];
export const NAME_B = ['ยิ้มแฉ่ง', 'ใจดี', 'สดชื่น', 'ขยัน', 'อารมณ์ดี', 'แสนซน', 'นอนดึก', 'ตื่นเช้า', 'หิวข้าว', 'แก้มแดง', 'ตัวกลม', 'ใจสู้', 'ชิลชิล', 'ร่าเริง', 'พุงป่อง', 'ขี้เล่น', 'สายลุย', 'ฟูฟู', 'สุขใจ', 'นำโชค'];

// ระดับประจำสัปดาห์ นับจากเงินที่หาได้ในสัปดาห์นั้น (สัปดาห์แรก: เล่นน้อยราว 40,000 เล่นประจำ 200,000 เล่นหนัก 600,000 / พอฟาร์มเต็ม: 300,000 / 650,000 / 1,100,000)
export const TIERS = [
  { name: 'ต้นกล้า', from: 0, color: '#d6ecc0' },
  { name: 'มือปลูก', from: 3000, color: '#a9dd7c' },
  { name: 'เจ้าของสวน', from: 20000, color: '#8fd3e8' },
  { name: 'เศรษฐีผัก', from: 100000, color: '#d3b2ff' },
  { name: 'เจ้าสัวไร่', from: 350000, color: '#ffb765' },
  { name: 'ราชาผัก', from: 900000, color: '#ffd84d' }
];
export const tierOf = (score) => Math.max(0, TIERS.findLastIndex((t) => score >= t.from));

// คอกสัตว์: ให้กินผัก รอครบเวลา แล้วเก็บของไปขาย อดนานเกินไปจะป่วย ป่วยแล้วไม่รักษาจะตาย
// เวลา ราคาขาย และ XP ต้องตรงกับ farm.herd() ในฐานข้อมูล
// room = ค่าขยายคอกตัวที่ 4 5 6 (ต้องตรงกับ farm.rooms()), vet = ค่าหมอต่อตัวต่อวัน food, bags = กินอาหารแบบไหนมื้อละกี่ถุง, pellet = ใช้อาหารเม็ดกี่ถุงแทน (ต้องไม่ถูกกว่าทำเอง)
export const PEN = 3; // เริ่มต้นชนิดละกี่ตัว ขยายได้ถึง PEN_MAX
export const PEN_MAX = 6;
export const ANIMALS = {
  hen: { lv: 8, name: 'ไก่', unit: 'ฟอง', good: 'ไข่ไก่', cost: 1000, food: 'mash', bags: 1, time: 4 * HOUR, sell: 100, xp: 6, pellet: 1, vet: 30, room: [1000, 2000, 3000], baby: 'ลูกไก่' },
  sheep: { lv: 13, name: 'แกะ', unit: 'ก้อน', good: 'ขนแกะ', cost: 6000, food: 'hay', bags: 1, time: 8 * HOUR, sell: 400, xp: 18, pellet: 2, vet: 80, room: [5000, 10000, 15000], baby: 'ลูกแกะ' },
  duck: { lv: 17, name: 'เป็ด', unit: 'ฟอง', good: 'ไข่เป็ด', cost: 7500, food: 'mash', bags: 12, time: 6 * HOUR, sell: 400, xp: 22, pellet: 3, vet: 100, room: [8000, 16000, 24000], baby: 'ลูกเป็ด' },
  cow: { lv: 22, name: 'วัว', unit: 'ขวด', good: 'นมวัว', cost: 18000, food: 'hay', bags: 4, time: 8 * HOUR, sell: 700, xp: 35, pellet: 5, vet: 140, room: [15000, 30000, 45000], baby: 'ลูกวัว' },
  buffalo: { lv: 26, name: 'ควาย', unit: 'ขวด', good: 'นมควาย', cost: 45000, food: 'hay', bags: 9, time: 12 * HOUR, sell: 1400, xp: 70, pellet: 12, vet: 220, room: [35000, 70000, 105000], baby: 'ลูกควาย' }
};
export const ANIMAL_KEYS = Object.keys(ANIMALS);
export const HERD = ANIMAL_KEYS;
// ครัวอาหารสัตว์: ผัก need ทำได้ชุดละ out ถุง เก็บลงราง สัตว์กินต่อเองทุกครั้งที่เก็บของ รางละไม่เกิน FEED_MAX gift = มื้อที่แจกครั้งเดียวให้คอกที่มีสัตว์อยู่แล้วหรือซื้อตัวแรก
export const FEEDS = {
  mash: { name: 'ข้าวโพดบด', need: { corn: 1 }, out: 12 },
  hay: { name: 'หญ้าหมัก', need: { corn: 1, pumpkin: 1 }, out: 6 }
};
export const FEED_KEYS = Object.keys(FEEDS), FEED_MAX = 300, FEED_GIFT = 3;
export const PEN_LV = ANIMALS.hen.lv;
// เวลาเป็นวินาที โอกาสเป็น % ต่อวัน / ขายสัตว์ที่ซื้อมาได้ sale ของราคา ตัวที่เกิดในคอกได้ saleBorn กันปั๊มลูกขาย
export const RANCH = { starve: 24 * HOUR, dying: 24 * HOUR, full: 12 * HOUR, ill: 3, breed: 20, breedVita: 40, grown: 48 * HOUR, calm: 72 * HOUR, vita: 72 * HOUR, sale: 0.5, saleBorn: 0.25 };
export const VET = { name: 'หมอสัตว์', short: 'หมอต้อม', least: 100 };
export const KEEPER = { name: 'คนเลี้ยงสัตว์', short: 'พี่ฝ้าย', share: 0.15 };
export const CARE = {
  pellet: { name: 'อาหารเม็ด', does: 'ใช้แทนเมื่ออาหารในรางหมด', cost: 40 },
  med: { name: 'ยาสัตว์', does: 'รักษาสัตว์ป่วย 1 ตัว', cost: 60 },
  vita: { name: 'วิตามิน', does: 'ทั้งคอกไม่ป่วยเอง 3 วัน มีลูกง่ายขึ้น', cost: 300 }
};
export const CARE_KEYS = Object.keys(CARE);
export const emptyRanch = () => ({ size: {}, bag: {}, vita: 0, vet: 0, calm: 0, sold: 0, keep: null }); // แล้วมีรายการต่อชนิด เรียงตรงกับ barn

// ผูกพันกับสัตว์: ลูบวันละครั้งได้ pet แต้ม เก็บของได้ take แต้ม ป่วยเสีย ill แต้ม ครบ steps ได้หัวใจ หัวใจละ gold % ที่จะได้ของทอง ขายได้ 2 เท่า
export const LOVE = { pet: 2, take: 1, ill: 6, steps: [6, 18, 36, 60, 90], gold: 3, worth: 2, name: 16 };
// ลูกที่เกิดในคอกมีโอกาสเป็นสีหายาก (%) [สีพิเศษ, สีทอง] พ่อแม่ตัวไหนมีสีอยู่แล้ว โอกาสเป็น 2 เท่า สวยอย่างเดียว ราคาเท่าเดิม
export const COATS = { hen: ['ดำ', 'ทอง'], sheep: ['ชมพู', 'ทอง'], duck: ['ฟ้า', 'ทอง'], cow: ['น้ำตาล', 'ทอง'], buffalo: ['เผือก', 'ทอง'] };
export const COAT_ODDS = [12, 3];
export const emptyMeadow = () => ({ pals: {}, gold: {}, shine: {}, seen: {}, buf: null }); // pals เรียงตรงกับ barn, gold = ของทองที่ถืออยู่, shine = ของทองที่เคยได้ทั้งหมด, seen = สีที่เคยได้
// ของที่ลูกค้าสั่งได้: ผักทุกชนิด และของจากคอก (ใช้ชื่อสัตว์เป็นรหัส)
export const STUFF = { ...Object.fromEntries(CROP_KEYS.map((k) => [k, { ...CROPS[k], pic: 'icon-' + k }])), ...Object.fromEntries(ANIMAL_KEYS.map((k) => [k, { name: ANIMALS[k].good, unit: ANIMALS[k].unit, time: ANIMALS[k].time, sell: ANIMALS[k].sell, xp: ANIMALS[k].xp, pic: 'good-' + k, beast: true }])) };
export const GOOD_ORDER = { pct: 20, hen: 3, sheep: 2, duck: 2, cow: 2, buffalo: 1 }; // โอกาสที่ใบใหม่จะขอของจากคอกด้วย และขอมากสุดกี่ชิ้น

// ประกาศแพตช์ในเกม โชว์ครั้งเดียวต่อเครื่องเมื่อ v เปลี่ยน และเปิดดูซ้ำได้จากหน้าตั้งค่า
export const NEWS = { v: '0.20.0', title: 'ครัวอาหารสัตว์', list: [
  ['feed-mash', 'ไก่กับเป็ดกินข้าวโพดบด<br>ทำจากข้าวโพด'], ['feed-hay', 'แกะ วัว ควาย กินหญ้าหมัก<br>ทำจากข้าวโพดกับฟักทอง'], ['m-trough', 'ใส่รางไว้ เก็บของแล้ว<br>สัตว์กินต่อเอง']
] };
