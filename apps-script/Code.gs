/**
 * ระบบสำรวจข้อมูลผู้เรียนพิการ - Google Apps Script Backend
 * เชื่อมต่อฐานข้อมูล Google Sheets และรับข้อมูลจากหน้าเว็บ (GitHub + Cloudflare Pages)
 *
 * วิธีใช้งานเริ่มต้น:
 * 1. สร้าง Google Sheet ใหม่ -> ไปที่ Extensions (ส่วนขยาย) > Apps Script
 * 2. วางโค้ดนี้ลงในไฟล์ Code.gs แล้วกดบันทึก
 * 3. เลือกฟังก์ชัน setupDatabase ด้านบนแล้วกด Run (เรียกใช้) 1 ครั้ง เพื่อสร้างชีตและหัวตารางอัตโนมัติ
 * 4. กด Deploy > New deployment > Web app
 *    - Execute as: Me (ฉัน)
 *    - Who has access: Anyone (ทุกคน)
 * 5. คัดลอก Web app URL ไปใส่ในไฟล์ js/config.js (หรือ Environment Variable ใน Cloudflare Pages)
 */

const CONFIG = {
  SHEET_SURVEY: 'ข้อมูลการสำรวจ',
  SHEET_STUDENTS: 'รายชื่อผู้เรียนปัจจุบัน',
  SHEET_SUMMARY: 'สรุปภาพรวม',
  TIMEZONE: 'Asia/Bangkok',
};

const DISABILITY_TYPES = [
  { key: 'visual', label: '1. บกพร่องทางการเห็น' },
  { key: 'hearing', label: '2. บกพร่องทางการได้ยิน' },
  { key: 'intellectual', label: '3. บกพร่องทางสติปัญญา' },
  { key: 'physical', label: '4. บกพร่องทางร่างกาย/การเคลื่อนไหว/สุขภาพ' },
  { key: 'learning', label: '5. บกพร่องทางการเรียนรู้ (LD)' },
  { key: 'speech', label: '6. บกพร่องทางการพูดและภาษา' },
  { key: 'behavioral', label: '7. บกพร่องทางพฤติกรรมหรืออารมณ์' },
  { key: 'autism', label: '8. บุคคลออทิสติก' },
  { key: 'multiple', label: '9. บุคคลพิการซ้อน' },
];

/**
 * รันฟังก์ชันนี้ 1 ครั้งเพื่อสร้างชีตและจัดรูปแบบตารางฐานข้อมูลอัตโนมัติ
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
    'สังกัด/เขตพื้นที่',
    'จังหวัด',
    'ปีการศึกษา',
    'รูปแบบการกรอก',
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
  initHeaderRow_(surveySheet, surveyHeaders, '#1E3A8A');

  // 2. ชีตรายละเอียด: รายชื่อผู้เรียนปัจจุบัน
  let studentSheet = ss.getSheetByName(CONFIG.SHEET_STUDENTS);
  if (!studentSheet) {
    studentSheet = ss.insertSheet(CONFIG.SHEET_STUDENTS);
  }
  const studentHeaders = [
    'รหัสอ้างอิง',
    'วันเวลาที่บันทึก',
    'ชื่อสถานศึกษา/หน่วยงาน',
    'ลำดับที่',
    'ชื่อ-นามสกุลผู้เรียน',
    'เพศ',
    'ระดับชั้น/อายุ',
    'ประเภทความพิการ',
    'สถานะการรับรองความพิการ',
    'รูปแบบการจัดการศึกษา',
    'ความต้องการช่วยเหลือพิเศษ/หมายเหตุ',
  ];
  initHeaderRow_(studentSheet, studentHeaders, '#0F766E');

  // 3. ชีตสรุปภาพรวม (ใช้สูตรคำนวณอัตโนมัติ)
  setupSummarySheet_(ss);

  // ลบ Sheet1 เดิมหากยังว่างอยู่
  const defaultSheet = ss.getSheetByName('Sheet1') || ss.getSheetByName('แผ่นงาน1');
  if (defaultSheet && defaultSheet.getLastRow() === 0 && ss.getSheets().length > 1) {
    ss.deleteSheet(defaultSheet);
  }

  return 'สร้างโครงสร้างฐานข้อมูล Google Sheet เรียบร้อยแล้ว';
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
 * สร้างชีตสรุปภาพรวมด้วยสูตร Google Sheets
 */
function setupSummarySheet_(ss) {
  let summarySheet = ss.getSheetByName(CONFIG.SHEET_SUMMARY);
  if (!summarySheet) {
    summarySheet = ss.insertSheet(CONFIG.SHEET_SUMMARY);
  }
  summarySheet.clear();

  const s = `'${CONFIG.SHEET_SURVEY}'`;
  const rows = [
    ['รายงานสรุปภาพรวมการสำรวจข้อมูลผู้เรียนพิการ', '', ''],
    ['รายการ', 'จำนวน', 'หน่วย'],
    ['จำนวนหน่วยงาน/สถานศึกษาที่ส่งข้อมูล', `=COUNTA(${s}!A2:A)`, 'แห่ง'],
    ['จำนวนผู้เรียนพิการรวมทั้งหมด', `=SUM(${s}!H2:H)`, 'คน'],
    ['ผู้เรียนชาย', `=SUM(${s}!I2:I)`, 'คน'],
    ['ผู้เรียนหญิง', `=SUM(${s}!J2:J)`, 'คน'],
    ['', '', ''],
    ['จำแนกตามประเภทความพิการ (9 ประเภท)', 'จำนวน', 'หน่วย'],
    ['1. บกพร่องทางการเห็น', `=SUM(${s}!K2:K)`, 'คน'],
    ['2. บกพร่องทางการได้ยิน', `=SUM(${s}!L2:L)`, 'คน'],
    ['3. บกพร่องทางสติปัญญา', `=SUM(${s}!M2:M)`, 'คน'],
    ['4. บกพร่องทางร่างกาย/การเคลื่อนไหว/สุขภาพ', `=SUM(${s}!N2:N)`, 'คน'],
    ['5. บกพร่องทางการเรียนรู้ (LD)', `=SUM(${s}!O2:O)`, 'คน'],
    ['6. บกพร่องทางการพูดและภาษา', `=SUM(${s}!P2:P)`, 'คน'],
    ['7. บกพร่องทางพฤติกรรมหรืออารมณ์', `=SUM(${s}!Q2:Q)`, 'คน'],
    ['8. บุคคลออทิสติก', `=SUM(${s}!R2:R)`, 'คน'],
    ['9. บุคคลพิการซ้อน', `=SUM(${s}!S2:S)`, 'คน'],
  ];

  summarySheet.getRange(1, 1, rows.length, 3).setValues(rows);
  summarySheet.getRange('A1:C1').merge().setBackground('#1E3A8A').setFontColor('#FFFFFF').setFontWeight('bold').setFontSize(13);
  summarySheet.getRange('A2:C2').setBackground('#DBEAFE').setFontWeight('bold');
  summarySheet.getRange('A8:C8').setBackground('#CCFBF1').setFontWeight('bold');
  summarySheet.getRange('B3:B17').setNumberFormat('#,##0');
  summarySheet.setColumnWidth(1, 340);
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
      message: 'Special Education Survey API is running',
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
 * รองรับ Content-Type: text/plain (เพื่อเลี่ยง CORS preflight จาก GitHub/Cloudflare Pages) และ application/json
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
    if (!ss.getSheetByName(CONFIG.SHEET_SURVEY) || !ss.getSheetByName(CONFIG.SHEET_STUDENTS)) {
      setupDatabase();
    }

    const surveySheet = ss.getSheetByName(CONFIG.SHEET_SURVEY);
    const studentSheet = ss.getSheetByName(CONFIG.SHEET_STUDENTS);

    const now = new Date();
    const timestamp = Utilities.formatDate(now, CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
    const buddhistYear = now.getFullYear() + 543;
    const nextSeq = Math.max(surveySheet.getLastRow(), 1);
    const refId = `SED-${buddhistYear}-${String(nextSeq).padStart(4, '0')}`;

    // คำนวณยอดรวมผู้เรียนตามรูปแบบการกรอก
    const entryMode = payload.entryMode === 'summary' ? 'summary' : 'individual';
    const countsByType = {};
    DISABILITY_TYPES.forEach((d) => {
      countsByType[d.key] = 0;
    });

    let totalStudents = 0;
    let maleCount = 0;
    let femaleCount = 0;
    const studentsList = Array.isArray(payload.students) ? payload.students : [];

    if (entryMode === 'individual') {
      studentsList.forEach((st) => {
        totalStudents += 1;
        if (st.gender === 'ชาย') maleCount += 1;
        else if (st.gender === 'หญิง') femaleCount += 1;
        if (countsByType.hasOwnProperty(st.disabilityKey)) {
          countsByType[st.disabilityKey] += 1;
        }
      });
    } else {
      const summaryCounts = payload.summaryCounts || {};
      DISABILITY_TYPES.forEach((d) => {
        const val = Math.max(0, parseInt(summaryCounts[d.key], 10) || 0);
        countsByType[d.key] = val;
        totalStudents += val;
      });
      maleCount = Math.max(0, parseInt(payload.summaryGender && payload.summaryGender.male, 10) || 0);
      femaleCount = Math.max(0, parseInt(payload.summaryGender && payload.summaryGender.female, 10) || 0);
    }

    const org = payload.organization || {};
    const head = payload.headOfSpecialEd || {};
    const officer = payload.officer || {};

    // บันทึกแถวหลักลงชีต ข้อมูลการสำรวจ
    // ใส่เครื่องหมาย ' หน้าเบอร์โทรเพื่อให้ Google Sheet เก็บเป็นข้อความและไม่ตัดเลข 0 นำหน้า
    const surveyRow = [
      refId,
      timestamp,
      sanitize_(org.schoolName),
      sanitize_(org.affiliation),
      sanitize_(org.province),
      sanitize_(org.academicYear),
      entryMode === 'individual' ? 'กรอกรายบุคคล' : 'กรอกยอดรวมตามประเภท',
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

    // บันทึกรายชื่อผู้เรียนแต่ละคนลงชีต รายชื่อผู้เรียนปัจจุบัน (กรณีกรอกรายบุคคล)
    if (entryMode === 'individual' && studentsList.length > 0) {
      const disabilityLabelMap = {};
      DISABILITY_TYPES.forEach((d) => {
        disabilityLabelMap[d.key] = d.label;
      });

      const studentRows = studentsList.map((st, idx) => [
        refId,
        timestamp,
        sanitize_(org.schoolName),
        idx + 1,
        sanitize_(st.fullName),
        sanitize_(st.gender),
        sanitize_(st.gradeLevel),
        disabilityLabelMap[st.disabilityKey] || sanitize_(st.disabilityLabel),
        sanitize_(st.certificationStatus),
        sanitize_(st.educationFormat),
        sanitize_(st.supportNeeds),
      ]);

      studentSheet
        .getRange(studentSheet.getLastRow() + 1, 1, studentRows.length, studentRows[0].length)
        .setValues(studentRows);
    }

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

  // ตรวจสอบข้อมูลผู้เรียนปัจจุบัน
  if (payload.entryMode === 'summary') {
    const counts = payload.summaryCounts || {};
    const total = DISABILITY_TYPES.reduce((sum, d) => sum + (parseInt(counts[d.key], 10) || 0), 0);
    if (total <= 0) {
      return 'กรุณาระบุจำนวนผู้เรียนพิการปัจจุบันอย่างน้อย 1 คน';
    }
  } else {
    if (!Array.isArray(payload.students) || payload.students.length === 0) {
      return 'กรุณากรอกข้อมูลผู้เรียนพิการปัจจุบันอย่างน้อย 1 คน';
    }
    for (let i = 0; i < payload.students.length; i++) {
      const st = payload.students[i];
      if (!sanitize_(st.fullName) || !sanitize_(st.disabilityKey)) {
        return `กรุณากรอกชื่อ-นามสกุล และประเภทความพิการของผู้เรียนคนที่ ${i + 1} ให้ครบถ้วน`;
      }
    }
  }

  // ตรวจสอบหัวหน้าการศึกษาพิเศษและความเสมอภาคทางการศึกษา + เบอร์โทร
  const head = payload.headOfSpecialEd || {};
  if (!sanitize_(head.fullName)) {
    return 'กรุณากรอกชื่อ-นามสกุล หัวหน้าการศึกษาพิเศษและความเสมอภาคทางการศึกษา';
  }
  if (!isValidThaiPhone_(head.phone)) {
    return 'กรุณากรอกเบอร์โทรศัพท์ของหัวหน้าการศึกษาพิเศษฯ ให้ถูกต้อง (9-10 หลัก ขึ้นต้นด้วย 0)';
  }

  // ตรวจสอบเจ้าหน้าที่ + เบอร์โทร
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
  const studentTotals = surveySheet.getRange(2, 8, numRows, 1).getValues();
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
