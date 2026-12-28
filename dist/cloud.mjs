// เซฟออนไลน์บน Supabase: เซฟในเครื่องยังเป็นตัวหลัก ที่นี่เก็บสำเนาไว้เปิดต่อเครื่องอื่น
// คีย์นี้เป็น publishable key ออกแบบให้อยู่ในหน้าเว็บได้ สิทธิ์ทั้งหมดคุมที่ฐานข้อมูล (supabase/migrations) ห้ามใส่ secret key ในโฟลเดอร์นี้
const API = 'https://ystffoypowxcoqthruxk.supabase.co/rest/v1/rpc/', PUBLIC = 'sb_publishable_pawkppSRwNy5y4Gp4NraAQ_qnqtQoC0';
export const KEY = 'veggie-farm:cloud';
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 ตัว ไม่มี I O 0 1 ที่อ่านสับสน

// บันทึกในเครื่อง: code, ver = รุ่นออนไลน์ที่เครื่องนี้รู้จัก, dirty = จำนวนครั้งที่เล่นเพิ่มแล้วเซิร์ฟเวอร์ยังไม่ยืนยันว่าได้รับ (0 = ไม่มีอะไรค้าง), sent = ลายเซ็นของเซฟที่เพิ่งส่ง, at = ส่งสำเร็จล่าสุด
const read = () => { try { const r = JSON.parse(localStorage.getItem(KEY)); return r && parse(r.code) ? r : null; } catch { return null; } };
const write = (r) => { try { localStorage.setItem(KEY, JSON.stringify(r)); return true; } catch { return false; } };
const patch = (o) => { const r = read(); if (r) write({ ...r, ...o }); };
const mark = (save) => String(save).split('.')[1] || '';

export function parse(text) { // รับรหัสที่มีขีด ช่องว่าง หรือตัวพิมพ์เล็กติดมา
  const m = /^FARM([A-Z2-9]{25})$/.exec(String(text).toUpperCase().replace(/[^A-Z0-9]/g, ''));
  return m && [...m[1]].every((c) => ABC.includes(c)) ? show(m[1]) : null;
}
const show = (c) => 'FARM-' + c.match(/.{5}/g).join('-');
const bare = (code) => code.replace(/^FARM|-/g, '');
export const newCode = () => show([...crypto.getRandomValues(new Uint8Array(25))].map((b) => ABC[b & 31]).join(''));

async function call(name, body) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 8000);
  try { // keepalive: ส่งให้จบแม้เพิ่งปิดหน้าเว็บ
    const res = await fetch(API + name, { method: 'POST', keepalive: true, signal: stop.signal, headers: { apikey: PUBLIC, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } finally { clearTimeout(timer); }
}

export const info = () => read();
export const touch = () => { const r = read(); if (r) write({ ...r, dirty: r.dirty + 1 }); };
export const link = (code, ver, dirty) => write({ code, ver, dirty: +dirty, sent: [], at: Date.now() });
export const unlink = () => { try { localStorage.removeItem(KEY); } catch { /* ไม่มีที่เก็บ */ } };
export const look = (code) => call('farm_get', { code: bare(code) }); // ไม่มีฟาร์มนี้คืน null
export const board = () => { const r = read(); return call('farm_board', { code: r ? bare(r.code) : '' }); };
export const setName = (title) => { const r = read(); return r ? call('farm_name', { code: bare(r.code), title }) : Promise.resolve('none'); }; // null = ออกจากอันดับ, คืน ok bad taken none
export const visit = (pub) => call('farm_visit', { pub }); // ไม่มีหรือปิดไม่ให้เข้าชมคืน null
export const sendPrank = (pub, kind) => { const r = read(); return r ? call('farm_act', { code: bare(r.code), pub, kind }) : Promise.resolve({ r: 'name' }); };
export const today = () => { const r = read(); return r ? call('farm_today', { code: bare(r.code) }) : Promise.resolve(null); }; // { left, done } วันนี้ไปฟาร์มไหนมาแล้ว
export const pranks = () => call('farm_news', { code: bare(read().code) }); // ของแกล้งที่เพิ่งมาถึง ส่งให้ครั้งเดียว
export const keepMine = (ver) => patch({ ver, dirty: 1 }); // เลือกเซฟเครื่องนี้ ส่งทับรุ่นที่เห็นอยู่
export const took = (ver) => patch({ ver, dirty: 0, sent: [], at: Date.now() });

// คืน state: 'ok' | 'off' (ต่อเน็ตไม่ได้) | 'take' (อีกเครื่องเล่นต่อไปแล้ว เครื่องนี้ไม่มีอะไรค้าง) | 'ask' (เล่นทั้งสองที่ ต้องให้คนเล่นเลือก)
let busy = false;
export async function sync(getSave, hello = false) {
  if (busy || !read()) return null;
  busy = true;
  try {
    if (hello) {
      const was = read().code, g = await look(was), r = read();
      if (!r || r.code !== was) return null;
      if (!g) patch({ ver: 0, dirty: r.dirty || 1 });
      else if (g.ver !== r.ver) { const d = differ(g, r); if (d) return d; }
    }
    for (let i = 0; i < 3; i++) {
      const r = read();
      if (!r) return null;
      if (!r.dirty) return { state: 'ok' };
      const save = getSave();
      write({ ...r, sent: [mark(save), ...(r.sent || [])].slice(0, 4) });
      const p = await call('farm_put', { code: bare(r.code), save, ver: r.ver }), now = read();
      if (!now || now.code !== r.code) return null; // เลิกใช้หรือเปลี่ยนฟาร์มระหว่างรอ
      if (p.ok) { patch({ ver: p.ver, at: Date.now(), dirty: now.dirty === r.dirty ? 0 : now.dirty }); continue; }
      const d = p.save ? differ(p, now) : null;
      if (d) return d;
    }
    return { state: 'ok' };
  } catch { return { state: 'off' }; } finally { busy = false; }
}
function differ(g, r) {
  if ((r.sent || []).includes(mark(g.save))) { patch({ ver: g.ver }); return null; } // เซฟของเครื่องนี้เองที่ส่งถึงแล้วแต่ปิดเว็บก่อนได้คำตอบ
  return { state: r.dirty ? 'ask' : 'take', ver: g.ver, save: g.save, at: Date.parse(g.at) };
}
