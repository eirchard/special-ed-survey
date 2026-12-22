# ระบบสำรวจข้อมูลผู้เรียนพิการ (Google Apps Script + Google Sheets + GitHub + Cloudflare Pages)

ระบบแบบฟอร์มออนไลน์สำหรับสำรวจข้อมูลผู้เรียนพิการปัจจุบัน พร้อมเก็บข้อมูลผู้ประสานงาน 2 ส่วนหลัก ได้แก่ **หัวหน้าการศึกษาพิเศษและความเสมอภาคทางการศึกษา** และ **เจ้าหน้าที่ผู้รับผิดชอบ** (บังคับกรอกและตรวจสอบรูปแบบเบอร์โทรศัพท์ทั้งสองท่าน)

## โครงสร้างไฟล์ในโปรเจกต์

- `index.html` — หน้าแรกของระบบสำรวจ (เผยแพร่บน GitHub และ Cloudflare Pages)
- `css/styles.css` — รูปแบบหน้าเว็บ รองรับทั้งคอมพิวเตอร์และมือถือ (Responsive)
- `js/config.js` — ไฟล์ตั้งค่า URL ของ Google Apps Script Web App
- `js/app.js` — โลจิกฟอร์ม, การเพิ่ม/ลบรายชื่อผู้เรียน, ตรวจสอบเบอร์โทรศัพท์, ส่งข้อมูลและพิมพ์ใบยืนยัน
- `apps-script/Code.gs` — โค้ด Google Apps Script สำหรับสร้างฐานข้อมูล Google Sheet และรับส่งข้อมูล (`doPost` / `doGet`)
- `functions/api/survey.js` — (ทางเลือก) Cloudflare Pages Function ทำหน้าที่ Proxy ซ่อน URL ของ Google Apps Script
- `_headers` — Security headers สำหรับ Cloudflare Pages

---

## ขั้นตอนที่ 1: สร้างฐานข้อมูล Google Sheet และติดตั้ง Google Apps Script

1. เปิด [Google Sheets](https://sheets.google.com) แล้วสร้างสเปรดชีตใหม่ ตั้งชื่อเช่น **`ฐานข้อมูลสำรวจผู้เรียนพิการ`**
2. ไปที่เมนูด้านบน **ส่วนขยาย (Extensions) > Apps Script**
3. ลบโค้ดเดิมในไฟล์ `Code.gs` ออกทั้งหมด แล้วคัดลอกโค้ดจากไฟล์ `apps-script/Code.gs` ไปวางแทน จากนั้นกด **บันทึก (Ctrl+S)**
4. ด้านบนของหน้าต่าง Apps Script เลือกฟังก์ชัน **`setupDatabase`** แล้วกด **เรียกใช้ (Run)** 1 ครั้ง
   - หากมีหน้าต่างขอสิทธิ์ (Authorization required) ให้กด **Review permissions > เลือกบัญชี Google > Advanced > Go to ... (unsafe) > Allow**
   - ระบบจะสร้างชีตให้อัตโนมัติ 3 ชีต ได้แก่:
     1. **`ข้อมูลการสำรวจ`** — บันทึกข้อมูลหน่วยงาน, ยอดผู้เรียนรวมแยก 9 ประเภทความพิการ, ข้อมูล + เบอร์โทรหัวหน้าการศึกษาพิเศษฯ และข้อมูล + เบอร์โทรเจ้าหน้าที่ (รักษาเลข `0` นำหน้าเบอร์โทรอัตโนมัติ)
     2. **`รายชื่อผู้เรียนปัจจุบัน`** — เก็บรายละเอียดผู้เรียนแต่ละคนเชื่อมโยงด้วยรหัสอ้างอิง (`SED-2569-xxxx`)
     3. **`สรุปภาพรวม`** — ตารางสรุปยอดอัตโนมัติด้วยสูตร Google Sheets

---

## ขั้นตอนที่ 2: Deploy Google Apps Script เป็น Web App

1. ในหน้า Apps Script กดปุ่ม **ทำให้ใช้งานได้ (Deploy) > การทำให้ใช้งานได้รายการใหม่ (New deployment)**
2. คลิกไอคอนฟันเฟืองที่ *เลือกประเภท* แล้วเลือก **เว็บแอป (Web app)**
3. ตั้งค่าดังนี้:
   - **คำอธิบาย**: `Special Ed Survey API v1`
   - **ดำเนินการในชื่อ (Execute as)**: `ฉัน (Me)`
   - **ผู้ที่มีสิทธิ์เข้าถึง (Who has access)**: **`ทุกคน (Anyone)`** *(จำเป็นเพื่อให้หน้าเว็บส่งข้อมูลเข้ามาได้)*
4. กด **ทำให้ใช้งานได้ (Deploy)** แล้วคัดลอก **Web app URL** (ลงท้ายด้วย `/exec`) เก็บไว้

> **หมายเหตุ:** หากมีการแก้ไขโค้ดใน `Code.gs` ภายหลัง ให้กด **Deploy > Manage deployments > แก้ไข (ไอคอนดินสอ) > เลือก New version > Deploy** เพื่อให้โค้ดใหม่มีผล

---

## ขั้นตอนที่ 3: นำหน้าแรกขึ้น GitHub

1. สร้าง Repository ใหม่บน [GitHub](https://github.com) เช่น `special-ed-survey`
2. ตั้งค่า URL การเชื่อมต่อ (เลือกทำอย่างใดอย่างหนึ่ง):
   - **แบบที่ A (ง่ายที่สุด)**: เปิดไฟล์ `js/config.js` แล้วนำ Web app URL จากขั้นตอนที่ 2 มาวางใน `GAS_WEB_APP_URL`
   - **แบบที่ B (ซ่อน URL ผ่าน Cloudflare Pages)**: เปิดไฟล์ `js/config.js` เปลี่ยน `USE_CLOUDFLARE_PROXY: true` (แล้วไปใส่ `GAS_WEB_APP_URL` ใน Cloudflare Pages ในขั้นตอนที่ 4)
3. อัปโหลดหรือ Push ไฟล์ทั้งหมดในโฟลเดอร์นี้ขึ้น GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial special education survey app"
   git branch -M main
   git remote add origin https://github.com/<USERNAME>/<REPO_NAME>.git
   git push -u origin main
   ```

---

## ขั้นตอนที่ 4: เผยแพร่ผ่าน Cloudflare Pages

1. เข้าสู่ระบบ [Cloudflare Dashboard](https://dash.cloudflare.com/) > เมนู **Workers & Pages** > กด **Create** > เลือกแท็บ **Pages** > กด **Connect to Git**
2. เชื่อมต่อบัญชี GitHub แล้วเลือก Repository `special-ed-survey`
3. ตั้งค่า Build ดังนี้:
   - **Production branch**: `main`
   - **Framework preset**: `None`
   - **Build command**: *(ปล่อยว่างไว้)*
   - **Build output directory**: `/` (หรือปล่อยว่างไว้)
4. *(เฉพาะกรณีเลือกแบบที่ B)* คลิก **Environment variables** แล้วเพิ่ม:
   - Variable name: `GAS_WEB_APP_URL`
   - Value: *(วาง Web app URL ของ Apps Script ที่ลงท้ายด้วย `/exec`)*
5. กด **Save and Deploy** — รอไม่กี่วินาทีจะได้ลิงก์เว็บใช้งานจริง เช่น `https://special-ed-survey.pages.dev` (และสามารถผูก Custom Domain เพิ่มได้ฟรี)

---

## ฟีเจอร์หลักของระบบ

- **ข้อมูลผู้เรียนปัจจุบัน 2 รูปแบบ**: เลือกกรอกได้ทั้งแบบ **รายบุคคล** (เพิ่มผู้เรียนได้หลายคนในครั้งเดียว) และแบบ **สรุปยอดรวม 9 ประเภทความพิการทางการศึกษา**
- **บังคับกรอกเบอร์โทรศัพท์ทั้ง 2 ตำแหน่ง**:
  - หัวหน้าการศึกษาพิเศษและความเสมอภาคทางการศึกษา
  - เจ้าหน้าที่ผู้รับผิดชอบ
- **ตรวจสอบความถูกต้องทั้งฝั่งหน้าเว็บและฝั่ง Apps Script**: ตรวจสอบรูปแบบเบอร์โทรไทย 9–10 หลักขึ้นต้นด้วย `0`, จัดรูปแบบอัตโนมัติ (`08X-XXX-XXXX`), ป้องกัน Google Sheet ตัดเลข `0` นำหน้า และป้องกัน Formula Injection
- **ป้องกันข้อมูลชนกันด้วย `LockService`**: รองรับหลายหน่วยงานส่งข้อมูลพร้อมกันได้อย่างปลอดภัย
- **ใบยืนยันการบันทึก (Receipt)**: แสดงรหัสอ้างอิง (`SED-2569-xxxx`) และปุ่มสั่งพิมพ์ได้ทันที
