// ตัวเลขและชื่อทั้งหมดของเกม แก้สมดุลที่ไฟล์นี้ไฟล์เดียว
export const VERSION = '0.11.0';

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

// คนสวนรับจ้าง: จ้างครั้งละ 1 วัน เก็บได้ไม่เกิน rounds รอบต่อแปลง ไม่จ่ายล่วงหน้า หักส่วนแบ่ง share ของกำไร (ราคาขาย - เมล็ด) ตามผักที่เก็บจริง
export const HELPER = { name: 'ลุงมี', lv: 3, hours: 24, rounds: 3, share: 0.25 };

// ของแกล้งเพื่อน ซื้อตอนเข้าดูฟาร์มเขา ราคาหักเมื่อส่งสำเร็จ จำนวนต่อวันและเลเวลขั้นต่ำคุมที่ฐานข้อมูล (farm.prank_rule) ต้องตรงกัน
// แมลงที่จับได้ให้ปุ๋ยตัวละ 1 ถุง (40 เหรียญ) ราคาของแกล้งต้องแพงกว่าปุ๋ยที่คนโดนได้ ไม่งั้นส่งให้กันเองแล้วกำไร
export const PRANKS = {
  worm: { name: 'หนอน', cost: 100, does: '1 แปลง โตช้าลงครึ่งหนึ่งจนกว่าจะจับ', hit: 'แตะเพื่อจับ ได้ปุ๋ย 1 ถุง', bugs: 1 },
  drought: { name: 'ภัยแล้ง', cost: 250, does: 'ดินแห้งทั้งสวน ต้องรดน้ำใหม่', hit: 'ดินแห้งแล้ว ลากนิ้วรดน้ำใหม่' },
  locust: { name: 'ตั๊กแตน', cost: 300, does: '3 แปลง โตช้าจนกว่าจะไล่ครบ', hit: 'แตะไล่ให้ครบ ได้ปุ๋ยตัวละถุง', bugs: 3 },
  storm: { name: 'พายุ', cost: 600, does: 'ผักที่กำลังโตถอยไป 1 ใน 4', hit: 'ผักที่ยังไม่โตถอยไป 1 ใน 4', back: 0.25 }
};
// ขโมยผักจากตะกร้าเขา ไม่เสียเหรียญ โอกาสตามสัตว์เลี้ยงที่ใส่อยู่ (C ถึง SS) ดาวละ +1 ได้ไม่เกิน take ชิ้น หรือ 1 ใน 5 ของที่เขามี
export const STEAL = { name: 'ขโมยผัก', pct: [20, 30, 40, 55, 70], most: 80, take: 5, fine: 1000 };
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

export const HOUSES = [
  { name: 'กระท่อม', plots: 12, cost: 0 },
  { name: 'บ้านไม้', plots: 16, cost: 1000 },
  { name: 'บ้านใต้ถุนสูง', plots: 20, cost: 6000 },
  { name: 'เรือนไทย', plots: 24, cost: 30000 }
];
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
  hat: { name: 'หมวก', stat: 'grow', names: ['หมวกฟาง', 'งอบ', 'มงกุฎดอกไม้', 'หมวกฟักทองทอง', 'มงกุฎราชาผัก'] },
  shirt: { name: 'ชุด', stat: 'sell', names: ['เสื้อม่อฮ่อม', 'เอี๊ยมยีนส์', 'เสื้อลายดอก', 'ชุดไทยทอง', 'ชุดราชาผัก'] },
  shoes: { name: 'รองเท้า', stat: 'seed', names: ['รองเท้าแตะ', 'บูทยาง', 'รองเท้าลายดอก', 'บูทติดปีก', 'บูทราชาผัก'] },
  pet: { name: 'สัตว์เลี้ยง', stats: ['grow', 'luck', 'sell', 'grow', 'all'], names: ['ไก่', 'หมา', 'แมววิเชียรมาศ', 'ควายเผือก', 'ช้างทรงเครื่อง'] },
  neck: { name: 'เครื่องประดับ', stat: 'luck', names: ['กระดิ่ง', 'ผ้าขาวม้า', 'ปลอกคอดอกไม้', 'มาลัยทอง', 'ผ้าคลุมราชา'] }
};
export const SLOT_KEYS = Object.keys(SLOTS);
export const MACHINES = {
  egg: { name: 'ไข่สัตว์เลี้ยง', slots: ['pet'], about: 'สัตว์เลี้ยง 5 ตัว ตั้งแต่ระดับ C ถึง SS' },
  box: { name: 'กล่องแต่งตัว', slots: ['hat', 'shirt', 'shoes', 'neck'], about: 'หมวก ชุด รองเท้า และเครื่องประดับ 20 ชิ้น' }
};

// ---------- ลูกค้า ----------
export const PEOPLE = {
  a: { name: 'ป้าแดง ร้านส้มตำ', short: 'ป้าแดง', say: ['ขอผักสด ๆ ไว้แกล้มนะ', 'ลูกค้าแน่นร้านเลยจ้ะ', 'ผักสวนนี้กรอบที่สุด'] },
  b: { name: 'ลุงชัย ร้านก๋วยเตี๋ยว', short: 'ลุงชัย', say: ['ผักหมดร้านแล้ว ช่วยที', 'น้ำซุปเดือดรอแล้ว', 'เอาไปลวกใส่ชามพิเศษ'] },
  c: { name: 'ครูนก โรงเรียนบ้านทุ่ง', short: 'ครูนก', say: ['จะทำอาหารกลางวันเด็ก ๆ จ้ะ', 'เด็ก ๆ ชอบผักสวนนี้มาก', 'พรุ่งนี้มีงานโรงเรียน'] }
};
export const ORDER_BONUS = 1.4; // ส่งออเดอร์ได้เงินมากกว่าขายร้าน 40%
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
