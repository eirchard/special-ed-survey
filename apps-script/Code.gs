/**
 * ระบบสำรวจข้อมูลผู้เรียนพิการ - Google Apps Script Backend (v3 + Admin API)
 * ประเภทความพิการ 7 ประเภท ตามประกาศกระทรวงการพัฒนาสังคมและความมั่นคงของมนุษย์ (พม.)
 *
 * ความปลอดภัยสำหรับ Admin:
 * ตั้งค่า Script Property ชื่อ ADMIN_API_KEY ใน Apps Script > การตั้งค่าโครงการ > พร็อพเพอร์ตี้สคริปต์
 * ให้ตรงกับ Secret ชื่อ ADMIN_API_KEY บน Cloudflare Pages
 */

const CONFIG = {
  SHEET_SURVEY: 'ข้อมูลการสำรวจ',
  SHEET_SUMMARY: 'สรุปภาพรวม',
  TIMEZONE: 'Asia/Bangkok',
  PROP_ADMIN_KEY: 'ADMIN_API_KEY',
  PROP_SURVEY_OPEN: 'SURVEY_OPEN',
  PROP_CLOSED_MSG: 'SURVEY_CLOSED_MESSAGE',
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

const SURVEY_HEADERS = [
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

/**
 * สร้างหรือซ่อมแซมโครงสร้างชีตฐานข้อมูล Google Sheet (ไม่ลบข้อมูลที่มีอยู่แล้ว)
 */
function setupDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  let surveySheet = ss.getSheetByName(CONFIG.SHEET_SURVEY);
  if (!surveySheet) {
    surveySheet = ss.insertSheet(CONFIG.SHEET_SURVEY);
  }
  if (surveySheet.getLastRow() <= 1) {
    surveySheet.clear();
  }
  initHeaderRow_(surveySheet, SURVEY_HEADERS, '#1E3A8A');

  setupSummarySheet_(ss);

  ['Sheet1', 'แผ่นงาน1', 'รายชื่อผู้เรียนปัจจุบัน'].forEach((name) => {
    const oldSheet = ss.getSheetByName(name);
    if (oldSheet && oldSheet.getLastRow() <= 1 && ss.getSheets().length > 1) {
      ss.deleteSheet(oldSheet);
    }
  });

  return 'สร้าง/อัปเดตโครงสร้างฐานข้อมูล 7 ประเภทความพิการ (พม.) เรียบร้อยแล้ว';
}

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
 * รับคำขอ GET (Public stats + สถานะเปิด-ปิดระบบ)
 */
function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'stats';
    if (action === 'stats') {
      const settings = getSurveySettings_();
      const stats = getSummaryStats_();
      return jsonResponse_({
        status: 'success',
        data: {
          totalSubmissions: stats.totalSubmissions,
          totalStudents: stats.totalStudents,
          surveyOpen: settings.surveyOpen,
          closedMessage: settings.closedMessage,
        },
      });
    }

    return jsonResponse_({
      status: 'success',
      message: 'Special Education Survey API v3 (Admin Enabled) is running',
    });
  } catch (err) {
    return jsonResponse_({
      status: 'error',
      message: err.message || 'เกิดข้อผิดพลาดในการดึงข้อมูล',
    });
  }
}

/**
 * รับคำขอ POST (ทั้งการส่งฟอร์มทั่วไป และคำสั่ง Admin ที่ต้องมี adminKey)
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);

    if (!e || !e.postData || !e.postData.contents) {
      throw new Error('ไม่พบข้อมูลที่ส่งมา');
    }

    const payload = JSON.parse(e.postData.contents);
    const action = String(payload.action || 'submit');

    // เส้นทางคำสั่งผู้ดูแลระบบ (ต้องผ่านการตรวจ adminKey)
    if (action.indexOf('admin_') === 0) {
      if (!verifyAdminKey_(payload.adminKey)) {
        return jsonResponse_({
          status: 'error',
          code: 'UNAUTHORIZED',
          message: 'ไม่มีสิทธิ์เข้าถึงระบบผู้ดูแลระบบ (ADMIN_API_KEY ไม่ถูกต้อง)',
        });
      }
      return handleAdminAction_(action, payload);
    }

    // เส้นทางส่งแบบสำรวจทั่วไป
    const settings = getSurveySettings_();
    if (!settings.surveyOpen) {
      return jsonResponse_({
        status: 'error',
        message: settings.closedMessage || 'ขณะนี้ระบบปิดรับการส่งข้อมูลสำรวจชั่วคราว',
      });
    }

    return handlePublicSubmit_(payload);
  } catch (err) {
    return jsonResponse_({
      status: 'error',
      message: err.message || 'ไม่สามารถดำเนินการได้ กรุณาลองใหม่อีกครั้ง',
    });
  } finally {
    lock.releaseLock();
  }
}

/**
 * บันทึกแบบสำรวจจากหน้าเว็บสาธารณะ
 */
function handlePublicSubmit_(payload) {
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
  const refId = generateNextRefId_(surveySheet, now);

  const built = buildSurveyRow_(refId, timestamp, payload);
  surveySheet.appendRow(built.row);

  return jsonResponse_({
    status: 'success',
    message: 'บันทึกข้อมูลเรียบร้อยแล้ว',
    refId: refId,
    timestamp: timestamp,
    totalStudents: built.totalStudents,
    stats: getSummaryStats_(),
  });
}

/**
 * จัดการคำสั่งทั้งหมดของ Admin
 */
function handleAdminAction_(action, payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  if (action === 'admin_list') {
    const records = getAllRecords_(ss);
    const settings = getSurveySettings_();
    return jsonResponse_({
      status: 'success',
      data: {
        records: records,
        settings: settings,
        sheetUrl: ss.getUrl(),
        disabilityTypes: DISABILITY_TYPES,
      },
    });
  }

  if (action === 'admin_create') {
    return handlePublicSubmit_(payload);
  }

  if (action === 'admin_update') {
    const refId = sanitize_(payload.refId);
    if (!refId) {
      return jsonResponse_({ status: 'error', message: 'ไม่พบรหัสอ้างอิงที่ต้องการแก้ไข' });
    }
    const validationError = validatePayload_(payload);
    if (validationError) {
      return jsonResponse_({ status: 'error', message: validationError });
    }

    const surveySheet = ss.getSheetByName(CONFIG.SHEET_SURVEY);
    if (!surveySheet) {
      return jsonResponse_({ status: 'error', message: 'ไม่พบชีตฐานข้อมูล' });
    }

    const rowIndex = findRowIndexByRefId_(surveySheet, refId);
    if (rowIndex === -1) {
      return jsonResponse_({ status: 'error', message: `ไม่พบข้อมูลรหัส ${refId}` });
    }

    const existingTimestamp = String(surveySheet.getRange(rowIndex, 2).getDisplayValue() || '');
    const built = buildSurveyRow_(refId, existingTimestamp, payload);
    surveySheet.getRange(rowIndex, 1, 1, built.row.length).setValues([built.row]);

    return jsonResponse_({
      status: 'success',
      message: `แก้ไขข้อมูลรหัส ${refId} เรียบร้อยแล้ว`,
      refId: refId,
      record: rowToRecord_(built.row, existingTimestamp),
    });
  }

  if (action === 'admin_delete') {
    const refId = sanitize_(payload.refId);
    if (!refId) {
      return jsonResponse_({ status: 'error', message: 'ไม่พบรหัสอ้างอิงที่ต้องการลบ' });
    }

    const surveySheet = ss.getSheetByName(CONFIG.SHEET_SURVEY);
    if (!surveySheet) {
      return jsonResponse_({ status: 'error', message: 'ไม่พบชีตฐานข้อมูล' });
    }

    const rowIndex = findRowIndexByRefId_(surveySheet, refId);
    if (rowIndex === -1) {
      return jsonResponse_({ status: 'error', message: `ไม่พบข้อมูลรหัส ${refId}` });
    }

    surveySheet.deleteRow(rowIndex);
    return jsonResponse_({
      status: 'success',
      message: `ลบข้อมูลรหัส ${refId} เรียบร้อยแล้ว`,
      refId: refId,
    });
  }

  if (action === 'admin_update_settings') {
    const props = PropertiesService.getScriptProperties();
    const isOpen = payload.surveyOpen !== false;
    const closedMsg =
      String(payload.closedMessage || '').trim() ||
      'ขณะนี้ระบบปิดรับการส่งข้อมูลสำรวจชั่วคราว กรุณาติดต่อผู้ดูแลระบบ';

    props.setProperty(CONFIG.PROP_SURVEY_OPEN, isOpen ? 'true' : 'false');
    props.setProperty(CONFIG.PROP_CLOSED_MSG, closedMsg);

    return jsonResponse_({
      status: 'success',
      message: isOpen ? 'เปิดรับการส่งข้อมูลแบบสำรวจแล้ว' : 'ปิดรับการส่งข้อมูลแบบสำรวจชั่วคราวแล้ว',
      settings: getSurveySettings_(),
    });
  }

  if (action === 'admin_repair_sheets') {
    const msg = setupDatabase();
    return jsonResponse_({
      status: 'success',
      message: msg,
    });
  }

  return jsonResponse_({
    status: 'error',
    message: `ไม่รู้จักคำสั่งผู้ดูแลระบบ: ${action}`,
  });
}

/**
 * สร้างรหัสอ้างอิงไม่ซ้ำแม้มีการลบแถวก่อนหน้า
 */
function generateNextRefId_(surveySheet, now) {
  const buddhistYear = now.getFullYear() + 543;
  const prefix = `SED-${buddhistYear}-`;
  const lastRow = surveySheet.getLastRow();
  let maxNum = 0;

  if (lastRow > 1) {
    const ids = surveySheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
    ids.forEach((r) => {
      const id = String(r[0] || '');
      if (id.indexOf(prefix) === 0) {
        const num = parseInt(id.slice(prefix.length), 10);
        if (!isNaN(num) && num > maxNum) {
          maxNum = num;
        }
      }
    });
  }

  return `${prefix}${String(maxNum + 1).padStart(4, '0')}`;
}

/**
 * แปลง Payload เป็นแถวสำหรับบันทึกลง Google Sheet
 */
function buildSurveyRow_(refId, timestamp, payload) {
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

  const row = [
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

  return { row: row, totalStudents: totalStudents };
}

/**
 * ดึงรายการทั้งหมดจากชีตข้อมูลการสำรวจ
 */
function getAllRecords_(ss) {
  const surveySheet = ss.getSheetByName(CONFIG.SHEET_SURVEY);
  if (!surveySheet || surveySheet.getLastRow() <= 1) {
    return [];
  }

  const numRows = surveySheet.getLastRow() - 1;
  const numCols = SURVEY_HEADERS.length;
  const rawValues = surveySheet.getRange(2, 1, numRows, numCols).getValues();
  const displayValues = surveySheet.getRange(2, 1, numRows, numCols).getDisplayValues();

  const records = [];
  for (let i = 0; i < rawValues.length; i++) {
    const refId = String(displayValues[i][0] || '').trim();
    if (!refId) continue;
    records.push(rowToRecord_(rawValues[i], displayValues[i][1], displayValues[i]));
  }

  // เรียงจากล่าสุดขึ้นก่อน
  return records.reverse();
}

function rowToRecord_(rawRow, displayTimestamp, displayRow) {
  const disp = displayRow || rawRow;
  const summaryCounts = {};
  DISABILITY_TYPES.forEach((d, idx) => {
    summaryCounts[d.key] = Number(rawRow[8 + idx]) || 0;
  });

  return {
    refId: String(disp[0] || '').trim(),
    timestamp: String(displayTimestamp || disp[1] || '').trim(),
    organization: {
      schoolName: String(disp[2] || '').trim(),
      province: String(disp[3] || '').trim(),
      academicYear: String(disp[4] || '').trim(),
    },
    totalStudents: Number(rawRow[5]) || 0,
    summaryGender: {
      male: Number(rawRow[6]) || 0,
      female: Number(rawRow[7]) || 0,
    },
    summaryCounts: summaryCounts,
    headOfSpecialEd: {
      fullName: String(disp[15] || '').trim(),
      position: String(disp[16] || '').trim(),
      phone: stripLeadingQuote_(disp[17]),
      contactExtra: String(disp[18] || '').trim(),
    },
    officer: {
      fullName: String(disp[19] || '').trim(),
      position: String(disp[20] || '').trim(),
      phone: stripLeadingQuote_(disp[21]),
      contactExtra: String(disp[22] || '').trim(),
    },
    notes: String(disp[23] || '').trim(),
  };
}

function findRowIndexByRefId_(sheet, refId) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return -1;
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0] || '').trim() === refId) {
      return i + 2;
    }
  }
  return -1;
}

function verifyAdminKey_(providedKey) {
  const expected = PropertiesService.getScriptProperties().getProperty(CONFIG.PROP_ADMIN_KEY);
  if (!expected || !providedKey) return false;
  const a = String(expected);
  const b = String(providedKey);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function getSurveySettings_() {
  const props = PropertiesService.getScriptProperties();
  const openProp = props.getProperty(CONFIG.PROP_SURVEY_OPEN);
  const closedMessage =
    props.getProperty(CONFIG.PROP_CLOSED_MSG) ||
    'ขณะนี้ระบบปิดรับการส่งข้อมูลสำรวจชั่วคราว กรุณาติดต่อผู้ดูแลระบบ';

  return {
    surveyOpen: openProp !== 'false',
    closedMessage: closedMessage,
  };
}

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
  const studentTotals = surveySheet.getRange(2, 6, numRows, 1).getValues();
  const totalStudents = studentTotals.reduce((acc, row) => acc + (Number(row[0]) || 0), 0);

  return {
    totalSubmissions: numRows,
    totalStudents: totalStudents,
  };
}

function isValidThaiPhone_(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return /^0\d{8,9}$/.test(digits);
}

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

function stripLeadingQuote_(val) {
  return String(val == null ? '' : val).replace(/^'/, '').trim();
}

function sanitize_(value) {
  const str = String(value == null ? '' : value).trim();
  if (/^[=+\-@]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
