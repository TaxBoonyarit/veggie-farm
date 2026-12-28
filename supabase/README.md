เซฟออนไลน์ใช้ตาราง `farms` กับฟังก์ชัน `farm_get` / `farm_put` (เซฟ) `farm_board` (อันดับ) `farm_name` (ชื่อ) `farm_visit` (เข้าชม) `farm_act` / `farm_today` / `farm_news` (แกล้ง ขโมย และรับข่าว) `farm_prank` / `farm_pranks` (เกม 0.8.0-0.10.0) `farm_join` (เกม 0.4.0 ที่ยังค้างในเครื่อง) ใน `migrations/`
ตารางเปิด RLS โดยไม่มี policy และไม่ให้สิทธิ์ตรง เข้าได้ทางฟังก์ชันซึ่งต้องรู้รหัสฟาร์ม (สุ่ม 125 บิต เก็บเฉพาะแฮช)
คำเตือน "Public Can Execute SECURITY DEFINER Function" ของฟังก์ชันเหล่านี้จึงตั้งใจ

ทุกครั้งที่เซฟเปลี่ยน ทริกเกอร์ `farm.score` คิดคะแนนสัปดาห์และเรียก `farm.suspect` ตรวจความเร็ว ผลตรวจมีผลแค่กับอันดับ ไม่ปฏิเสธเซฟ
แก้เวลา ราคา หรือ XP ของผักใน `dist/data.mjs` แล้วต้องเพิ่ม migration ที่แก้ `farm.crops()` ให้ตรงกัน และห้ามสลับลำดับ `NAME_A` / `NAME_B`

ลบชื่อที่ไม่เหมาะสม: `update public.farms set name = null, title = null, pub = null where title = '...'` คำที่ห้ามใช้อยู่ใน `farm.title_ok`

จำนวนครั้งที่แกล้งได้ต่อวันและเลเวลขั้นต่ำอยู่ใน `farm.prank_rule()` โอกาสของยาม ตำรวจ และสัตว์เลี้ยงอยู่ใน `farm.duty()` ค่าปรับอยู่ใน `farm.fines()` ต้องตรงกับ `PRANK` `GUARDS` `POLICE` `STEAL` ใน `dist/data.mjs` ประวัติลบเองหลัง 10 วันเมื่อมีคนแกล้งครั้งถัดไป
