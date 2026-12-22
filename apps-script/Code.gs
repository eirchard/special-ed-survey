/**
 * ระบบสำรวจข้อมูลผู้เรียนพิการ - Google Apps Script Backend
 * ประเภทความพิการ 7 ประเภท ตามประกาศกระทรวงการพัฒนาสังคมและความมั่นคงของมนุษย์ (พม.)
 * เชื่อมต่อฐานข้อมูล Google Sheets และรับข้อมูลจากหน้าเว็บ (GitHub + Cloudflare Pages)
 */

const CONFIG = {
  SHEET_SURVEY: 'ข้อมูลการสำรวจ',
  SHEET_SUMMARY: 'สรุปภาพรวม',
  TIMEZONE: 'Asia/Bangkok',
};

const DISABILITY_TYPES = [
  { key: 'visual', label: '1. ความพิการทางการเห็น' },
  { key: 'hearing_comm', label: '2. ความพิการทางการได้ยินหรือสื่อความหมาย' },
  { key: 'physical', label: '3. ความพิการทางการเคลื่อนไหวหรือทางร่างกาย' },
  { key: 'mental_behavioral', label: '4. ความพิการทางจิตใจหรือพฤติกรรม' },
  { key: 'intellectual', label: '5. ความพิการทางสติปัญญา' },
  { key: 'learning', label: '6. ความพิการทางการเรียนรู้' },
  { key: 'autism', label: '7. ความพิการทางออทิสติก' },
];

/**
 * รันฟังก์ชันนี้เพื่อสร้าง/อัปเดตโครงสร้างชีตฐานข้อมูล Google Sheet อัตโนมัติ
 */
function setupDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. ชีตหลัก: ข้อมูลการสำรวจ
  let surveySheet = ss.getSheetByName(CONFIG.SHEET_SURVEY);
  if (!surveySheet) {
    surveySheet = ss.insertSheet(CONFIG.SHEET_SURVEY);
  }
  const surveyHeaders = [
    'รหัสอ้างอิง',
    'วันเวลาที่บันทึก',
    'ชื่อสถานศึกษา/หน่วยงาน',
    'จังหวัด',
    'ปีการศึกษา',
    'จำนวนผู้เรียนพิการรวม (คน)',
    'ชาย (คน)',
    'หญิง (คน)',
    ...DISABILITY_TYPES.map((d) => d.label),
    'ชื่อ-สกุล หัวหน้าการศึกษาพิเศษฯ',
    'ตำแหน่งหัวหน้าฯ',
    'เบอร์โทรหัวหน้าฯ',
    'อีเมล/LINE หัวหน้าฯ',
    'ชื่อ-สกุล เจ้าหน้าที่',
    'ตำแหน่งเจ้าหน้าที่',
    'เบอร์โทรเจ้าหน้าที่',
    'อีเมล/LINE เจ้าหน้าที่',
    'หมายเหตุเพิ่มเติม',
  ];

  // หากยังไม่มีข้อมูลบันทึก (มีเฉพาะแถวหัวตาราง) ให้ล้างแถวหัวตารางเก่าออกก่อน
  if (surveySheet.getLastRow() <= 1) {
    surveySheet.clear();
  }
  initHeaderRow_(surveySheet, surveyHeaders, '#1E3A8A');

  // 2. ชีตสรุปภาพรวม (ใช้สูตรคำนวณอัตโนมัติ)
  setupSummarySheet_(ss);

  // ลบชีตเก่าที่ไม่ได้ใช้งานหากยังว่างอยู่
  ['Sheet1', 'แผ่นงาน1', 'รายชื่อผู้เรียนปัจจุบัน'].forEach((name) => {
    const oldSheet = ss.getSheetByName(name);
    if (oldSheet && oldSheet.getLastRow() <= 1 && ss.getSheets().length > 1) {
      ss.deleteSheet(oldSheet);
    }
  });

  return 'สร้าง/อัปเดตโครงสร้างฐานข้อมูล 7 ประเภทความพิการ (พม.) เรียบร้อยแล้ว';
}

/**
 * จัดรูปแบบแถวหัวตาราง
 */
function initHeaderRow_(sheet, headers, bgColor) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
  } else {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
  const headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange
    .setBackground(bgColor)
    .setFontColor('#FFFFFF')
    .setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle')
    .setWrap(true);
  sheet.setFrozenRows(1);
  sheet.setRowHeight(1, 36);
}

/**
 * สร้างชีตสรุปภาพรวมด้วยสูตร Google Sheets (7 ประเภทตาม พม.)
 */
function setupSummarySheet_(ss) {
  let summarySheet = ss.getSheetByName(CONFIG.SHEET_SUMMARY);
  if (!summarySheet) {
    summarySheet = ss.insertSheet(CONFIG.SHEET_SUMMARY);
  }
  summarySheet.clear();

  const s = `'${CONFIG.SHEET_SURVEY}'`;
  const rows = [
    ['รายงานสรุปภาพรวมการสำรวจข้อมูลผู้เรียนพิการ (7 ประเภท ตาม พม.)', '', ''],
    ['รายการ', 'จำนวน', 'หน่วย'],
    ['จำนวนหน่วยงาน/สถานศึกษาที่ส่งข้อมูล', `=COUNTA(${s}!A2:A)`, 'แห่ง'],
    ['จำนวนผู้เรียนพิการรวมทั้งหมด', `=SUM(${s}!F2:F)`, 'คน'],
    ['ผู้เรียนชาย', `=SUM(${s}!G2:G)`, 'คน'],
    ['ผู้เรียนหญิง', `=SUM(${s}!H2:H)`, 'คน'],
    ['', '', ''],
    ['จำแนกตามประเภทความพิการ 7 ประเภท (ตาม พม.)', 'จำนวน', 'หน่วย'],
    ['1. ความพิการทางการเห็น', `=SUM(${s}!I2:I)`, 'คน'],
    ['2. ความพิการทางการได้ยินหรือสื่อความหมาย', `=SUM(${s}!J2:J)`, 'คน'],
    ['3. ความพิการทางการเคลื่อนไหวหรือทางร่างกาย', `=SUM(${s}!K2:K)`, 'คน'],
    ['4. ความพิการทางจิตใจหรือพฤติกรรม', `=SUM(${s}!L2:L)`, 'คน'],
    ['5. ความพิการทางสติปัญญา', `=SUM(${s}!M2:M)`, 'คน'],
    ['6. ความพิการทางการเรียนรู้', `=SUM(${s}!N2:N)`, 'คน'],
    ['7. ความพิการทางออทิสติก', `=SUM(${s}!O2:O)`, 'คน'],
  ];

  summarySheet.getRange(1, 1, rows.length, 3).setValues(rows);
  summarySheet
    .getRange('A1:C1')
    .merge()
    .setBackground('#1E3A8A')
    .setFontColor('#FFFFFF')
    .setFontWeight('bold')
    .setFontSize(13);
  summarySheet.getRange('A2:C2').setBackground('#DBEAFE').setFontWeight('bold');
  summarySheet.getRange('A8:C8').setBackground('#CCFBF1').setFontWeight('bold');
  summarySheet.getRange('B3:B15').setNumberFormat('#,##0');
  summarySheet.setColumnWidth(1, 360);
  summarySheet.setColumnWidth(2, 120);
  summarySheet.setColumnWidth(3, 80);
}

/**
 * รับคำขอ GET สำหรับตรวจสอบสถานะระบบและดึงยอดสรุปล่าสุด
 */
function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'stats';

    if (action === 'stats') {
      return jsonResponse_({
        status: 'success',
        data: getSummaryStats_(),
      });
    }

    return jsonResponse_({
      status: 'success',
      message: 'Special Education Survey API (7 MSDHS Types) is running',
    });
  } catch (err) {
    return jsonResponse_({
      status: 'error',
      message: err.message || 'เกิดข้อผิดพลาดในการดึงข้อมูล',
    });
  }
}

/**
 * รับคำขอ POST สำหรับบันทึกข้อมูลสำรวจลง Google Sheet
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);

    if (!e || !e.postData || !e.postData.contents) {
      throw new Error('ไม่พบข้อมูลที่ส่งมา');
    }

    const payload = JSON.parse(e.postData.contents);
    const validationError = validatePayload_(payload);
    if (validationError) {
      return jsonResponse_({
        status: 'error',
        message: validationError,
      });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss.getSheetByName(CONFIG.SHEET_SURVEY)) {
      setupDatabase();
    }

    const surveySheet = ss.getSheetByName(CONFIG.SHEET_SURVEY);

    const now = new Date();
    const timestamp = Utilities.formatDate(now, CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
    const buddhistYear = now.getFullYear() + 543;
    const nextSeq = Math.max(surveySheet.getLastRow(), 1);
    const refId = `SED-${buddhistYear}-${String(nextSeq).padStart(4, '0')}`;

    const summaryCounts = payload.summaryCounts || {};
    const countsByType = {};
    let totalStudents = 0;

    DISABILITY_TYPES.forEach((d) => {
      const val = Math.max(0, parseInt(summaryCounts[d.key], 10) || 0);
      countsByType[d.key] = val;
      totalStudents += val;
    });

    const maleCount = Math.max(
      0,
      parseInt(payload.summaryGender && payload.summaryGender.male, 10) || 0
    );
    const femaleCount = Math.max(
      0,
      parseInt(payload.summaryGender && payload.summaryGender.female, 10) || 0
    );

    const org = payload.organization || {};
    const head = payload.headOfSpecialEd || {};
    const officer = payload.officer || {};

    const surveyRow = [
      refId,
      timestamp,
      sanitize_(org.schoolName),
      sanitize_(org.province),
      sanitize_(org.academicYear),
      totalStudents,
      maleCount,
      femaleCount,
      ...DISABILITY_TYPES.map((d) => countsByType[d.key]),
      sanitize_(head.fullName),
      sanitize_(head.position || 'หัวหน้ากลุ่มการศึกษาพิเศษและความเสมอภาคทางการศึกษา'),
      formatPhoneForSheet_(head.phone),
      sanitize_(head.contactExtra),
      sanitize_(officer.fullName),
      sanitize_(officer.position || 'เจ้าหน้าที่ผู้รับผิดชอบ'),
      formatPhoneForSheet_(officer.phone),
      sanitize_(officer.contactExtra),
      sanitize_(payload.notes),
    ];

    surveySheet.appendRow(surveyRow);

    return jsonResponse_({
      status: 'success',
      message: 'บันทึกข้อมูลเรียบร้อยแล้ว',
      refId: refId,
      timestamp: timestamp,
      totalStudents: totalStudents,
      stats: getSummaryStats_(),
    });
  } catch (err) {
    return jsonResponse_({
      status: 'error',
      message: err.message || 'ไม่สามารถบันทึกข้อมูลได้ กรุณาลองใหม่อีกครั้ง',
    });
  } finally {
    lock.releaseLock();
  }
}

/**
 * ตรวจสอบความถูกต้องของข้อมูลฝั่งเซิร์ฟเวอร์
 */
function validatePayload_(payload) {
  if (!payload || typeof payload !== 'object') {
    return 'รูปแบบข้อมูลไม่ถูกต้อง';
  }

  const org = payload.organization || {};
  if (!sanitize_(org.schoolName)) {
    return 'กรุณาระบุชื่อสถานศึกษาหรือหน่วยงาน';
  }
  if (!sanitize_(org.province)) {
    return 'กรุณาเลือกจังหวัด';
  }

  const counts = payload.summaryCounts || {};
  const total = DISABILITY_TYPES.reduce(
    (sum, d) => sum + Math.max(0, parseInt(counts[d.key], 10) || 0),
    0
  );
  if (total <= 0) {
    return 'กรุณาระบุจำนวนผู้เรียนพิการปัจจุบันอย่างน้อย 1 คน';
  }

  const head = payload.headOfSpecialEd || {};
  if (!sanitize_(head.fullName)) {
    return 'กรุณากรอกชื่อ-นามสกุล หัวหน้าการศึกษาพิเศษและความเสมอภาคทางการศึกษา';
  }
  if (!isValidThaiPhone_(head.phone)) {
    return 'กรุณากรอกเบอร์โทรศัพท์ของหัวหน้าการศึกษาพิเศษฯ ให้ถูกต้อง (9-10 หลัก ขึ้นต้นด้วย 0)';
  }

  const officer = payload.officer || {};
  if (!sanitize_(officer.fullName)) {
    return 'กรุณากรอกชื่อ-นามสกุล เจ้าหน้าที่';
  }
  if (!isValidThaiPhone_(officer.phone)) {
    return 'กรุณากรอกเบอร์โทรศัพท์ของเจ้าหน้าที่ให้ถูกต้อง (9-10 หลัก ขึ้นต้นด้วย 0)';
  }

  return null;
}

/**
 * ดึงสถิติสรุปจากชีตข้อมูลการสำรวจ
 */
function getSummaryStats_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const surveySheet = ss.getSheetByName(CONFIG.SHEET_SURVEY);
  if (!surveySheet || surveySheet.getLastRow() <= 1) {
    return {
      totalSubmissions: 0,
      totalStudents: 0,
    };
  }

  const numRows = surveySheet.getLastRow() - 1;
  // คอลัมน์ที่ 6 (F) คือ จำนวนผู้เรียนพิการรวม (คน)
  const studentTotals = surveySheet.getRange(2, 6, numRows, 1).getValues();
  const totalStudents = studentTotals.reduce((acc, row) => acc + (Number(row[0]) || 0), 0);

  return {
    totalSubmissions: numRows,
    totalStudents: totalStudents,
  };
}

/**
 * ตรวจสอบเบอร์โทรศัพท์ไทย (9 หรือ 10 หลัก ขึ้นต้นด้วย 0)
 */
function isValidThaiPhone_(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return /^0\d{8,9}$/.test(digits);
}

/**
 * เติมเครื่องหมาย ' หน้าเบอร์โทรเพื่อรักษาเลข 0 นำหน้าใน Google Sheet
 */
function formatPhoneForSheet_(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) {
    return `'${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 9) {
    return `'${digits.slice(0, 2)}-${digits.slice(2, 5)}-${digits.slice(5)}`;
  }
  return `'${digits}`;
}

/**
 * ทำความสะอาดข้อความและป้องกัน Formula Injection ใน Google Sheets
 */
function sanitize_(value) {
  const str = String(value == null ? '' : value).trim();
  if (/^[=+\-@]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

/**
 * ส่งคืน JSON Response
 */
function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
