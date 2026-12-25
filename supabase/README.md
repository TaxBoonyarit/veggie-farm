เซฟออนไลน์ใช้ตาราง `farms` กับฟังก์ชัน `farm_get` / `farm_put` ใน `migrations/`
ตารางเปิด RLS โดยไม่มี policy และไม่ให้สิทธิ์ตรง เข้าได้ทางฟังก์ชันซึ่งต้องรู้รหัสฟาร์ม (สุ่ม 125 บิต เก็บเฉพาะแฮช)
คำเตือน "Public Can Execute SECURITY DEFINER Function" ของสองฟังก์ชันนี้จึงตั้งใจ
