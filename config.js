/* ตั้งค่าที่นี่ที่เดียว (ดูขั้นตอนใน README.md)
   anon key ใส่ในหน้าเว็บได้ เพราะสิทธิ์ถูกจำกัดด้วย RLS ใน schema.sql
   ห้ามใส่ service_role key ที่นี่เด็ดขาด */
window.NH_CONFIG = {
  SUPABASE_URL: "https://ftbxiseovvspjmlsmyuj.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_DHczIp3Md7pSseyd3R5FqQ_odGs-TXL",
  LINE_OA: ""             // (ไม่บังคับ) เช่น "@nohow" ใช้กับปุ่มส่ง LINE ในหน้าจองสำเร็จ
};
