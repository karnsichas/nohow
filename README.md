# nohow – ระบบจองโต๊ะ (ใช้งานจริง)

ลูกค้าจองเองผ่านเว็บ ผังโต๊ะอัปเดตเรียลไทม์ทุกเครื่อง พนักงานจัดการโต๊ะผ่านหน้า admin และมีการแจ้งเตือนเข้า LINE ร้านอัตโนมัติ

## ไฟล์ในโฟลเดอร์

| ไฟล์ | หน้าที่ |
|---|---|
| `index.html` | หน้าจองสำหรับลูกค้า |
| `admin.html` | หน้าสำหรับพนักงาน (ต้องล็อกอิน) |
| `config.js` | ที่ใส่ค่าเชื่อมต่อ Supabase และ LINE |
| `shared.js`, `style.css`, `assets/logo.png` | ผังโต๊ะ สไตล์ และโลโก้ที่ใช้ร่วมกัน |
| `supabase/schema.sql` | สร้างฐานข้อมูล สิทธิ์ และฟังก์ชันจอง |
| `supabase/functions/notify-line/index.ts` | ส่งการจองใหม่เข้า LINE |

ใช้ Supabase เป็นหลังบ้าน (ฐานข้อมูล, ล็อกอินพนักงาน, เรียลไทม์) ไม่ต้องดูแลเซิร์ฟเวอร์เอง เริ่มต้นใช้แพ็กเกจฟรีได้

## ขั้นตอนติดตั้ง

### 1. สร้างโปรเจกต์ Supabase
1. สมัครที่ supabase.com แล้วกด New project (เลือก Region ที่ใกล้ไทย เช่น Singapore)
2. ไปที่ Project Settings > API แล้วคัดลอก **Project URL** และ **anon public key**

### 2. สร้างฐานข้อมูล
1. เมนู SQL Editor > New query
2. วางเนื้อหา `supabase/schema.sql` ทั้งไฟล์ แล้วกด Run

### 3. เพิ่มพนักงาน
1. เมนู Authentication > Users > Add user > Create new user ใส่อีเมลและรหัสผ่านของพนักงาน (ติ๊ก Auto Confirm User)
2. กลับไปที่ SQL Editor แล้วรัน (เปลี่ยนเป็นอีเมลเดียวกัน)
   ```sql
   insert into public.staff (email) values ('owner@example.com');
   ```
   เฉพาะอีเมลในตาราง `staff` เท่านั้นที่เห็นชื่อ/เบอร์ลูกค้าและปล่อยโต๊ะได้ แม้ใครจะสมัครบัญชีเองก็ตาม
3. แนะนำให้ปิดการสมัครเอง: Authentication > Sign In / Providers > ปิด "Allow new users to sign up"

### 4. ใส่ค่าใน `config.js`
```js
SUPABASE_URL: "https://ftbxiseovvspjmlsmyuj.supabase.co",  // ใส่ให้แล้ว
SUPABASE_ANON_KEY: "eyJ...",
LINE_OA: "@nohow"   // ไม่บังคับ ดูข้อ 6
```
anon key ใส่ในหน้าเว็บได้ เพราะสิทธิ์ถูกจำกัดด้วย RLS ใน schema.sql แต่ **ห้ามใส่ service_role key**

### 5. นำเว็บขึ้นออนไลน์
อัปโหลดทั้งโฟลเดอร์ขึ้นโฮสต์เว็บแบบ static (ฟรี) เช่น Cloudflare Pages, Netlify (ลากโฟลเดอร์ไปวางที่ Netlify Drop) หรือ GitHub Pages
- ลูกค้าเข้า `https://โดเมนของคุณ/`
- พนักงานเข้า `https://โดเมนของคุณ/admin.html`
- แนะนำให้ใช้ลิงก์หน้าจองในโปรไฟล์ LINE OA / Facebook / Instagram

### 6. แจ้งเตือนเข้า LINE ร้านอัตโนมัติ (ไม่บังคับ)
1. สร้าง LINE Official Account และเปิด Messaging API ที่ LINE Developers Console แล้วออก **Channel access token (long-lived)**
2. หา `LINE_TO` ที่จะรับข้อความ: userId ของเจ้าของร้าน (ดูได้จาก Basic settings ของ channel ในหัวข้อ "Your user ID") หรือ groupId ของกลุ่มพนักงาน (ต้องเชิญบอทเข้ากลุ่ม และดึง groupId จาก webhook event)
3. ติดตั้ง Supabase CLI แล้วรันในโฟลเดอร์นี้
   ```bash
   supabase login
   supabase link --project-ref ftbxiseovvspjmlsmyuj
   supabase secrets set LINE_CHANNEL_TOKEN=... LINE_TO=... WEBHOOK_SECRET=<สุ่มข้อความยาว ๆ>
   supabase functions deploy notify-line --no-verify-jwt
   ```
4. ใน Supabase ไปที่ Database > Webhooks > Create a new hook
   - Table: `bookings`, Events: **Insert**
   - Type: Supabase Edge Functions > `notify-line`
   - HTTP Headers: เพิ่ม `x-webhook-secret` = ค่า `WEBHOOK_SECRET` ที่ตั้งไว้
5. ลองจองจากหน้าเว็บ ข้อความควรเข้า LINE ภายในไม่กี่วินาที

จำนวนข้อความที่ส่งได้ต่อเดือนขึ้นกับแพ็กเกจ LINE OA ของร้าน ตรวจโควตาที่ LINE Official Account Manager

ถ้าไม่ทำข้อ 6 ให้ใส่ `LINE_OA` ใน config.js เพื่อให้มีปุ่ม "ส่งการจองให้ร้านทาง LINE" ในหน้าจองสำเร็จ (ลูกค้าต้องกดส่งเอง)

## กติกาที่ระบบบังคับฝั่งเซิร์ฟเวอร์
- โต๊ะ 1 ตัว จองได้ 1 คนต่อวัน กดพร้อมกันก็ไม่ซ้ำ (primary key ของตาราง `holds`)
- จองล่วงหน้าได้ 14 วัน เวลาตามเขตไทย (Asia/Bangkok)
- โต๊ะเก็บไว้ถึง 20:00 น. หลัง 20:00 ปิดรับจองของวันนั้น และผังของวันนั้นไม่ใช้งานต่อ
- เบอร์ต่อวัน จองได้ไม่เกิน 3 โต๊ะ ป้องกันการจองเหมา
- จำนวนคนไม่จำกัดต่อโต๊ะ (สูงสุด 999 เพื่อกันพิมพ์ผิด) พนักงานจัดโต๊ะเพิ่มหน้าร้านเอง
- ลูกค้ายกเลิกเองได้ด้วยรหัสจอง + เบอร์โทร ที่ "การจองของฉัน" (ใช้ได้เฉพาะเครื่องที่จอง)
- พนักงานกดโต๊ะในผังเพื่อดูรายละเอียด ปล่อยโต๊ะ ทำเครื่องหมายเสร็จสิ้น หรือจองให้ลูกค้าที่โทร/แชทเข้ามา

## ปรับแต่ง
- **ตำแหน่ง/จำนวนโต๊ะ**: แก้อาร์เรย์ `RECTS` ใน `shared.js` และ regex ของเลขโต๊ะ (`^([1-9]|[12][0-9]|3[0-2])$`) ใน `schema.sql` (ฟังก์ชัน `book_table`)
- **เวลาปล่อยโต๊ะ**: แก้ `CUT` ใน `shared.js` และ `time '20:00'` ใน `schema.sql`
- **สี**: แก้ตัวแปรที่บรรทัดแรกของ `style.css`

## ข้อควรรู้
- ชุดนี้ผมทดสอบการทำงานของหน้าเว็บกับข้อมูลจำลอง และตรวจไวยากรณ์ SQL แล้ว แต่ยังไม่ได้รันกับโปรเจกต์ Supabase จริง ให้ลองจองทดสอบหลังติดตั้งเสร็จ (จอง ยกเลิก จองซ้ำโต๊ะเดิมจากสองเบราว์เซอร์)
- ข้อมูลชื่อและเบอร์โทรลูกค้าเป็นข้อมูลส่วนบุคคล ร้านควรมีประกาศความเป็นส่วนตัวสั้น ๆ ตาม PDPA
