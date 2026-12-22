/**
 * การตั้งค่าการเชื่อมต่อ Google Apps Script Web App
 *
 * วิธีที่ 1 (ง่ายที่สุด):
 * นำ Web App URL ที่ได้จากการ Deploy Google Apps Script มาใส่ใน GAS_WEB_APP_URL ด้านล่าง
 * ตัวอย่าง: 'https://script.google.com/macros/s/AKfycbxxxxxxxxxxxxxxxxxxx/exec'
 *
 * วิธีที่ 2 (แนะนำเมื่อใช้งานบน Cloudflare Pages เพื่อซ่อน URL ของ Apps Script):
 * ตั้งค่า USE_CLOUDFLARE_PROXY เป็น true แล้วไปเพิ่ม Environment Variable ชื่อ
 * GAS_WEB_APP_URL ในหน้าตั้งค่า Cloudflare Pages ของโปรเจกต์
 */
window.SURVEY_CONFIG = {
  USE_CLOUDFLARE_PROXY: false,
  PROXY_ENDPOINT: '/api/survey',
  GAS_WEB_APP_URL: '',
};
