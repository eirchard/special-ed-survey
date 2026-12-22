/**
 * ระบบสำรวจข้อมูลผู้เรียนพิการ - Google Apps Script Backend (v4 Full Admin Suite)
 * - ประเภทความพิการ 7 ประเภท ตามประกาศกระทรวง พม.
 * - ชีตฐานข้อมูล: ข้อมูลการสำรวจ, สรุปภาพรวม, ผู้ดูแลระบบ (Salted SHA-256), ประวัติการใช้งาน (Audit Log)
 * - รองรับแก้ไขข้อมูลส่วนตัว, เปลี่ยนรหัสผ่าน, จัดการผู้ดูแลหลายคน, Bulk Delete, ประกาศหน้าแรก
 */

const CONFIG = {
  SHEET_SURVEY: 'ข้อมูลการสำรวจ',
  SHEET_SUMMARY: 'สรุปภาพรวม',
  SHEET_ADMINS: 'ผู้ดูแลระบบ',
  SHEET_LOGS: 'ประวัติการใช้งาน',
  TIMEZONE: 'Asia/Bangkok',
  PROP_ADMIN_KEY: 'ADMIN_API_KEY',
  PROP_SURVEY_OPEN: 'SURVEY_OPEN',
  PROP_CLOSED_MSG: 'SURVEY_CLOSED_MESSAGE',
  PROP_ANNOUNCEMENT: 'SURVEY_ANNOUNCEMENT',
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

const ADMIN_HEADERS = [
  'ชื่อผู้ใช้',
  'รหัสผ่าน (Hash)',
  'Salt',
  'ชื่อ-นามสกุล',
  'ตำแหน่ง',
  'หน่วยงาน',
  'อีเมล',
  'เบอร์โทรศัพท์',
  'สิทธิ์การใช้งาน',
  'สถานะ',
  'สร้างเมื่อ',
  'เข้าสู่ระบบล่าสุด',
];

const LOG_HEADERS = [
  'วันเวลา',
  'ผู้ดำเนินการ',
  'ชื่อ-นามสกุล',
  'ประเภทกิจกรรม',
  'เป้าหมาย',
  'รายละเอียด',
];

/**
 * สร้างหรือซ่อมแซมโครงสร้างชีตฐานข้อมูลทั้งหมด (ไม่ลบข้อมูลที่มีอยู่แล้ว)
 */
function setupDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  let surveySheet = ss.getSheetByName(CONFIG.SHEET_SURVEY);
  if (!surveySheet) surveySheet = ss.insertSheet(CONFIG.SHEET_SURVEY);
  if (surveySheet.getLastRow() <= 1) surveySheet.clear();
  initHeaderRow_(surveySheet, SURVEY_HEADERS, '#1E3A8A');

  setupSummarySheet_(ss);

  let adminSheet = ss.getSheetByName(CONFIG.SHEET_ADMINS);
  if (!adminSheet) adminSheet = ss.insertSheet(CONFIG.SHEET_ADMINS);
  initHeaderRow_(adminSheet, ADMIN_HEADERS, '#0F172A');

  let logSheet = ss.getSheetByName(CONFIG.SHEET_LOGS);
  if (!logSheet) logSheet = ss.insertSheet(CONFIG.SHEET_LOGS);
  initHeaderRow_(logSheet, LOG_HEADERS, '#0F766E');

  ['Sheet1', 'แผ่นงาน1', 'รายชื่อผู้เรียนปัจจุบัน'].forEach((name) => {
    const oldSheet = ss.getSheetByName(name);
    if (oldSheet && oldSheet.getLastRow() <= 1 && ss.getSheets().length > 1) {
      ss.deleteSheet(oldSheet);
    }
  });

  return 'สร้าง/อัปเดตโครงสร้างฐานข้อมูลทั้งหมด (4 ชีต) เรียบร้อยแล้ว';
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
  sheet.setRowHeight(1, 34);
}

function setupSummarySheet_(ss) {
  let summarySheet = ss.getSheetByName(CONFIG.SHEET_SUMMARY);
  if (!summarySheet) summarySheet = ss.insertSheet(CONFIG.SHEET_SUMMARY);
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
 * รับคำขอ GET (Public stats + สถานะเปิด-ปิดระบบ + ประกาศหน้าแรก)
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
          announcement: settings.announcement,
        },
      });
    }

    return jsonResponse_({
      status: 'success',
      message: 'Special Education Survey API v4 (Full Admin Suite) is running',
    });
  } catch (err) {
    return jsonResponse_({
      status: 'error',
      message: err.message || 'เกิดข้อผิดพลาดในการดึงข้อมูล',
    });
  }
}

/**
 * รับคำขอ POST (Public submit + Admin Actions)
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

function handlePublicSubmit_(payload) {
  const validationError = validatePayload_(payload);
  if (validationError) {
    return jsonResponse_({ status: 'error', message: validationError });
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss.getSheetByName(CONFIG.SHEET_SURVEY)) setupDatabase();
  const surveySheet = ss.getSheetByName(CONFIG.SHEET_SURVEY);

  const now = new Date();
  const timestamp = formatTimestamp_(now);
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
 * จัดการคำสั่งทั้งหมดของระบบ Admin v4
 */
function handleAdminAction_(action, payload) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureAdminSheets_(ss);

  const actorUsername = String(payload.actorUsername || '').trim();

  // 1. ตรวจสอบการเข้าสู่ระบบ (รองรับหลายบัญชี + เปลี่ยนรหัสผ่านได้จริง)
  if (action === 'admin_login') {
    return handleAdminLogin_(ss, payload);
  }

  // 2. ดึงข้อมูลโปรไฟล์ปัจจุบันจาก session
  if (action === 'admin_me') {
    const user = findAdminByUsername_(ss, actorUsername);
    if (!user || user.status !== 'active') {
      return jsonResponse_({ status: 'error', code: 'UNAUTHENTICATED', message: 'บัญชีถูกระงับหรือไม่พบในระบบ' });
    }
    return jsonResponse_({ status: 'success', user: toPublicAdminUser_(user) });
  }

  // ตรวจสอบว่าผู้เรียกยังมีสถานะใช้งานอยู่
  const actor = findAdminByUsername_(ss, actorUsername);
  const actorName = actor ? actor.fullName : actorUsername || 'admin';

  // 3. โหลดข้อมูลหลักทั้งหมดสำหรับ Admin Console
  if (action === 'admin_list') {
    const records = getAllRecords_(ss);
    const settings = getSurveySettings_();
    const logs = getRecentLogs_(ss, 200);
    const admins = getAllAdminUsers_(ss).map(toPublicAdminUser_);

    return jsonResponse_({
      status: 'success',
      data: {
        records: records,
        settings: settings,
        logs: logs,
        admins: admins,
        currentUser: actor ? toPublicAdminUser_(actor) : null,
        sheetUrl: ss.getUrl(),
        disabilityTypes: DISABILITY_TYPES,
      },
    });
  }

  // 4. เพิ่มข้อมูลสำรวจจากหลังบ้าน
  if (action === 'admin_create') {
    const res = handlePublicSubmit_(payload);
    const parsed = JSON.parse(res.getContent());
    if (parsed.status === 'success') {
      appendAuditLog_(
        ss,
        actorUsername,
        actorName,
        'เพิ่มข้อมูล',
        parsed.refId,
        `เพิ่มข้อมูลสถานศึกษา: ${sanitize_(payload.organization && payload.organization.schoolName)} (${parsed.totalStudents} คน)`
      );
    }
    return res;
  }

  // 5. แก้ไขข้อมูลสำรวจ
  if (action === 'admin_update') {
    const refId = sanitize_(payload.refId);
    if (!refId) return jsonResponse_({ status: 'error', message: 'ไม่พบรหัสอ้างอิงที่ต้องการแก้ไข' });

    const validationError = validatePayload_(payload);
    if (validationError) return jsonResponse_({ status: 'error', message: validationError });

    const surveySheet = ss.getSheetByName(CONFIG.SHEET_SURVEY);
    const rowIndex = findRowIndexByRefId_(surveySheet, refId);
    if (rowIndex === -1) return jsonResponse_({ status: 'error', message: `ไม่พบข้อมูลรหัส ${refId}` });

    const existingTimestamp = String(surveySheet.getRange(rowIndex, 2).getDisplayValue() || '');
    const built = buildSurveyRow_(refId, existingTimestamp, payload);
    surveySheet.getRange(rowIndex, 1, 1, built.row.length).setValues([built.row]);

    appendAuditLog_(
      ss,
      actorUsername,
      actorName,
      'แก้ไขข้อมูล',
      refId,
      `แก้ไขข้อมูลสถานศึกษา: ${sanitize_(payload.organization && payload.organization.schoolName)} (${built.totalStudents} คน)`
    );

    return jsonResponse_({
      status: 'success',
      message: `แก้ไขข้อมูลรหัส ${refId} เรียบร้อยแล้ว`,
      refId: refId,
    });
  }

  // 6. ลบข้อมูลสำรวจ (เดี่ยว)
  if (action === 'admin_delete') {
    const refId = sanitize_(payload.refId);
    if (!refId) return jsonResponse_({ status: 'error', message: 'ไม่พบรหัสอ้างอิงที่ต้องการลบ' });

    const surveySheet = ss.getSheetByName(CONFIG.SHEET_SURVEY);
    const rowIndex = findRowIndexByRefId_(surveySheet, refId);
    if (rowIndex === -1) return jsonResponse_({ status: 'error', message: `ไม่พบข้อมูลรหัส ${refId}` });

    const schoolName = String(surveySheet.getRange(rowIndex, 3).getDisplayValue() || '');
    surveySheet.deleteRow(rowIndex);

    appendAuditLog_(ss, actorUsername, actorName, 'ลบข้อมูล', refId, `ลบรายการ: ${schoolName}`);

    return jsonResponse_({
      status: 'success',
      message: `ลบข้อมูลรหัส ${refId} เรียบร้อยแล้ว`,
      refId: refId,
    });
  }

  // 7. ลบข้อมูลสำรวจหลายรายการพร้อมกัน (Bulk Delete)
  if (action === 'admin_bulk_delete') {
    const refIds = Array.isArray(payload.refIds) ? payload.refIds.map((x) => sanitize_(x)).filter(Boolean) : [];
    if (refIds.length === 0) {
      return jsonResponse_({ status: 'error', message: 'กรุณาเลือกรายการที่ต้องการลบ' });
    }

    const surveySheet = ss.getSheetByName(CONFIG.SHEET_SURVEY);
    const lastRow = surveySheet.getLastRow();
    let deletedCount = 0;

    if (lastRow > 1) {
      const idSet = {};
      refIds.forEach((id) => { idSet[id] = true; });
      const ids = surveySheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
      // ลบจากล่างขึ้นบนเพื่อไม่ให้หมายเลขแถวเลื่อน
      for (let i = ids.length - 1; i >= 0; i--) {
        const id = String(ids[i][0] || '').trim();
        if (idSet[id]) {
          surveySheet.deleteRow(i + 2);
          deletedCount += 1;
        }
      }
    }

    appendAuditLog_(
      ss,
      actorUsername,
      actorName,
      'ลบหลายรายการ',
      `${deletedCount} รายการ`,
      `รหัสที่ลบ: ${refIds.slice(0, 10).join(', ')}${refIds.length > 10 ? ' ...' : ''}`
    );

    return jsonResponse_({
      status: 'success',
      message: `ลบข้อมูลสำเร็จจำนวน ${deletedCount} รายการ`,
      deletedCount: deletedCount,
    });
  }

  // 8. แก้ไขข้อมูลส่วนตัวของ Admin ที่ล็อกอินอยู่
  if (action === 'admin_update_profile') {
    return handleUpdateProfile_(ss, actorUsername, payload);
  }

  // 9. เปลี่ยนรหัสผ่านของ Admin ที่ล็อกอินอยู่
  if (action === 'admin_change_password') {
    return handleChangePassword_(ss, actorUsername, payload);
  }

  // 10. จัดการบัญชีผู้ดูแลระบบ (Super Admin)
  if (action === 'admin_user_create') {
    if (!actor || actor.role !== 'superadmin') {
      return jsonResponse_({ status: 'error', message: 'เฉพาะผู้ดูแลระบบหลัก (Super Admin) เท่านั้นที่เพิ่มผู้ดูแลได้' });
    }
    return handleCreateAdminUser_(ss, actor, payload);
  }

  if (action === 'admin_user_update') {
    if (!actor || actor.role !== 'superadmin') {
      return jsonResponse_({ status: 'error', message: 'เฉพาะผู้ดูแลระบบหลัก (Super Admin) เท่านั้นที่แก้ไขผู้ดูแลได้' });
    }
    return handleUpdateAdminUser_(ss, actor, payload);
  }

  if (action === 'admin_user_delete') {
    if (!actor || actor.role !== 'superadmin') {
      return jsonResponse_({ status: 'error', message: 'เฉพาะผู้ดูแลระบบหลัก (Super Admin) เท่านั้นที่ลบผู้ดูแลได้' });
    }
    return handleDeleteAdminUser_(ss, actor, payload);
  }

  // 11. ตั้งค่าระบบ (เปิด-ปิดแบบสำรวจ + ข้อความประกาศหน้าแรก)
  if (action === 'admin_update_settings') {
    const props = PropertiesService.getScriptProperties();
    const isOpen = payload.surveyOpen !== false;
    const closedMsg =
      String(payload.closedMessage || '').trim() ||
      'ขณะนี้ระบบปิดรับการส่งข้อมูลสำรวจชั่วคราว กรุณาติดต่อผู้ดูแลระบบ';
    const announcement = String(payload.announcement || '').trim();

    props.setProperty(CONFIG.PROP_SURVEY_OPEN, isOpen ? 'true' : 'false');
    props.setProperty(CONFIG.PROP_CLOSED_MSG, closedMsg);
    props.setProperty(CONFIG.PROP_ANNOUNCEMENT, announcement);

    appendAuditLog_(
      ss,
      actorUsername,
      actorName,
      'ตั้งค่าระบบ',
      isOpen ? 'เปิดรับสำรวจ' : 'ปิดรับสำรวจ',
      announcement ? `ประกาศหน้าแรก: ${announcement.slice(0, 80)}` : 'อัปเดตสถานะเปิด-ปิดระบบ'
    );

    return jsonResponse_({
      status: 'success',
      message: 'บันทึกการตั้งค่าระบบเรียบร้อยแล้ว',
      settings: getSurveySettings_(),
    });
  }

  // 12. ซ่อมแซม/จัดรูปแบบชีตฐานข้อมูล
  if (action === 'admin_repair_sheets') {
    const msg = setupDatabase();
    appendAuditLog_(ss, actorUsername, actorName, 'ซ่อมแซมฐานข้อมูล', 'Google Sheet', msg);
    return jsonResponse_({ status: 'success', message: msg });
  }

  return jsonResponse_({ status: 'error', message: `ไม่รู้จักคำสั่งผู้ดูแลระบบ: ${action}` });
}

/* ===========================
 * ระบบจัดการบัญชี Admin & รหัสผ่าน
 * =========================== */

function ensureAdminSheets_(ss) {
  if (!ss.getSheetByName(CONFIG.SHEET_ADMINS)) {
    const adminSheet = ss.insertSheet(CONFIG.SHEET_ADMINS);
    initHeaderRow_(adminSheet, ADMIN_HEADERS, '#0F172A');
  }
  if (!ss.getSheetByName(CONFIG.SHEET_LOGS)) {
    const logSheet = ss.insertSheet(CONFIG.SHEET_LOGS);
    initHeaderRow_(logSheet, LOG_HEADERS, '#0F766E');
  }
}

function handleAdminLogin_(ss, payload) {
  const inputUser = String(payload.username || '').trim().toLowerCase();
  const inputPass = String(payload.password || '');
  const bootstrapPass = String(payload.bootstrapPassword || '');

  const adminSheet = ss.getSheetByName(CONFIG.SHEET_ADMINS);
  // สร้างบัญชี admin เริ่มต้นอัตโนมัติในครั้งแรกจาก bootstrapPassword บน Cloudflare
  if (adminSheet.getLastRow() <= 1 && bootstrapPass) {
    const salt = generateSalt_();
    const hash = hashPassword_(inputPass === bootstrapPass ? bootstrapPass : bootstrapPass, salt);
    const nowStr = formatTimestamp_(new Date());
    adminSheet.appendRow([
      'admin',
      hash,
      salt,
      'ผู้ดูแลระบบหลัก',
      'ผู้ดูแลระบบการศึกษาพิเศษและความเสมอภาคทางการศึกษา',
      'หน่วยงานต้นสังกัด',
      '',
      '',
      'superadmin',
      'active',
      nowStr,
      '',
    ]);
  }

  const user = findAdminByUsername_(ss, inputUser);
  if (!user) {
    return jsonResponse_({ status: 'error', message: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' });
  }
  if (user.status !== 'active') {
    return jsonResponse_({ status: 'error', message: 'บัญชีผู้ใช้นี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบหลัก' });
  }

  const expectedHash = hashPassword_(inputPass, user.salt);
  if (!constantTimeEqual_(expectedHash, user.passwordHash)) {
    return jsonResponse_({ status: 'error', message: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' });
  }

  const nowStr = formatTimestamp_(new Date());
  adminSheet.getRange(user.rowIndex, 12).setValue(nowStr);
  user.lastLogin = nowStr;

  appendAuditLog_(ss, user.username, user.fullName, 'เข้าสู่ระบบ', user.username, 'เข้าสู่ระบบหลังบ้านสำเร็จ');

  return jsonResponse_({
    status: 'success',
    message: 'เข้าสู่ระบบสำเร็จ',
    user: toPublicAdminUser_(user),
  });
}

function handleUpdateProfile_(ss, actorUsername, payload) {
  const user = findAdminByUsername_(ss, actorUsername);
  if (!user) return jsonResponse_({ status: 'error', message: 'ไม่พบบัญชีผู้ใช้งาน' });

  const fullName = sanitize_(payload.fullName);
  if (!fullName) return jsonResponse_({ status: 'error', message: 'กรุณากรอกชื่อ-นามสกุล' });

  const phone = String(payload.phone || '').trim();
  if (phone && !isValidThaiPhone_(phone)) {
    return jsonResponse_({ status: 'error', message: 'กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง (9-10 หลัก ขึ้นต้นด้วย 0)' });
  }

  const adminSheet = ss.getSheetByName(CONFIG.SHEET_ADMINS);
  adminSheet.getRange(user.rowIndex, 4, 1, 5).setValues([[
    fullName,
    sanitize_(payload.position),
    sanitize_(payload.department),
    sanitize_(payload.email),
    phone ? formatPhoneForSheet_(phone) : '',
  ]]);

  const updated = findAdminByUsername_(ss, actorUsername);
  appendAuditLog_(ss, user.username, fullName, 'แก้ไขข้อมูลส่วนตัว', user.username, 'อัปเดตข้อมูลโปรไฟล์ผู้ดูแลระบบ');

  return jsonResponse_({
    status: 'success',
    message: 'บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว',
    user: toPublicAdminUser_(updated),
  });
}

function handleChangePassword_(ss, actorUsername, payload) {
  const user = findAdminByUsername_(ss, actorUsername);
  if (!user) return jsonResponse_({ status: 'error', message: 'ไม่พบบัญชีผู้ใช้งาน' });

  const currentPassword = String(payload.currentPassword || '');
  const newPassword = String(payload.newPassword || '');

  if (!currentPassword || !newPassword) {
    return jsonResponse_({ status: 'error', message: 'กรุณากรอกรหัสผ่านเดิมและรหัสผ่านใหม่ให้ครบถ้วน' });
  }
  if (newPassword.length < 8) {
    return jsonResponse_({ status: 'error', message: 'รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 8 ตัวอักษร' });
  }

  const currentHash = hashPassword_(currentPassword, user.salt);
  if (!constantTimeEqual_(currentHash, user.passwordHash)) {
    return jsonResponse_({ status: 'error', message: 'รหัสผ่านเดิมไม่ถูกต้อง' });
  }

  const newSalt = generateSalt_();
  const newHash = hashPassword_(newPassword, newSalt);
  const adminSheet = ss.getSheetByName(CONFIG.SHEET_ADMINS);
  adminSheet.getRange(user.rowIndex, 2, 1, 2).setValues([[newHash, newSalt]]);

  appendAuditLog_(ss, user.username, user.fullName, 'เปลี่ยนรหัสผ่าน', user.username, 'เปลี่ยนรหัสผ่านเข้าสู่ระบบสำเร็จ');

  return jsonResponse_({
    status: 'success',
    message: 'เปลี่ยนรหัสผ่านเรียบร้อยแล้ว กรุณาใช้รหัสผ่านใหม่ในการเข้าสู่ระบบครั้งถัดไป',
  });
}

function handleCreateAdminUser_(ss, actor, payload) {
  const username = String(payload.username || '').trim().toLowerCase();
  const password = String(payload.password || '');
  const fullName = sanitize_(payload.fullName);
  const role = payload.role === 'superadmin' ? 'superadmin' : 'staff';

  if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
    return jsonResponse_({
      status: 'error',
      message: 'ชื่อผู้ใช้ต้องเป็นตัวอักษรภาษาอังกฤษพิมพ์เล็ก ตัวเลข หรือ . _ - ความยาว 3-32 ตัวอักษร',
    });
  }
  if (password.length < 8) {
    return jsonResponse_({ status: 'error', message: 'รหัสผ่านต้องมีความยาวอย่างน้อย 8 ตัวอักษร' });
  }
  if (!fullName) {
    return jsonResponse_({ status: 'error', message: 'กรุณากรอกชื่อ-นามสกุลผู้ดูแลระบบ' });
  }
  if (findAdminByUsername_(ss, username)) {
    return jsonResponse_({ status: 'error', message: `ชื่อผู้ใช้ "${username}" มีอยู่ในระบบแล้ว` });
  }

  const phone = String(payload.phone || '').trim();
  const salt = generateSalt_();
  const hash = hashPassword_(password, salt);
  const nowStr = formatTimestamp_(new Date());

  const adminSheet = ss.getSheetByName(CONFIG.SHEET_ADMINS);
  adminSheet.appendRow([
    username,
    hash,
    salt,
    fullName,
    sanitize_(payload.position),
    sanitize_(payload.department),
    sanitize_(payload.email),
    phone ? formatPhoneForSheet_(phone) : '',
    role,
    'active',
    nowStr,
    '',
  ]);

  appendAuditLog_(ss, actor.username, actor.fullName, 'เพิ่มผู้ดูแลระบบ', username, `เพิ่มบัญชี ${fullName} (${role})`);

  return jsonResponse_({
    status: 'success',
    message: `เพิ่มผู้ดูแลระบบ "${username}" เรียบร้อยแล้ว`,
  });
}

function handleUpdateAdminUser_(ss, actor, payload) {
  const targetUsername = String(payload.username || '').trim().toLowerCase();
  const target = findAdminByUsername_(ss, targetUsername);
  if (!target) return jsonResponse_({ status: 'error', message: 'ไม่พบบัญชีผู้ดูแลระบบที่ต้องการแก้ไข' });

  const newRole = payload.role === 'superadmin' ? 'superadmin' : 'staff';
  const newStatus = payload.status === 'disabled' ? 'disabled' : 'active';
  const newPassword = String(payload.newPassword || '');

  // ป้องกันปิดใช้งานหรือลดสิทธิ์ Super Admin คนสุดท้าย
  if (target.role === 'superadmin' && (newRole !== 'superadmin' || newStatus !== 'active')) {
    const activeSupers = getAllAdminUsers_(ss).filter(
      (u) => u.role === 'superadmin' && u.status === 'active'
    );
    if (activeSupers.length <= 1) {
      return jsonResponse_({
        status: 'error',
        message: 'ไม่สามารถระงับหรือลดสิทธิ์ผู้ดูแลระบบหลักคนสุดท้ายได้',
      });
    }
  }

  const adminSheet = ss.getSheetByName(CONFIG.SHEET_ADMINS);
  const phone = String(payload.phone || '').trim();
  adminSheet.getRange(target.rowIndex, 4, 1, 7).setValues([[
    sanitize_(payload.fullName || target.fullName),
    sanitize_(payload.position),
    sanitize_(payload.department),
    sanitize_(payload.email),
    phone ? formatPhoneForSheet_(phone) : '',
    newRole,
    newStatus,
  ]]);

  if (newPassword) {
    if (newPassword.length < 8) {
      return jsonResponse_({ status: 'error', message: 'รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 8 ตัวอักษร' });
    }
    const newSalt = generateSalt_();
    const newHash = hashPassword_(newPassword, newSalt);
    adminSheet.getRange(target.rowIndex, 2, 1, 2).setValues([[newHash, newSalt]]);
  }

  appendAuditLog_(
    ss,
    actor.username,
    actor.fullName,
    'แก้ไขผู้ดูแลระบบ',
    targetUsername,
    `สิทธิ์: ${newRole}, สถานะ: ${newStatus}${newPassword ? ' (รีเซ็ตรหัสผ่าน)' : ''}`
  );

  return jsonResponse_({
    status: 'success',
    message: `อัปเดตบัญชี "${targetUsername}" เรียบร้อยแล้ว`,
  });
}

function handleDeleteAdminUser_(ss, actor, payload) {
  const targetUsername = String(payload.username || '').trim().toLowerCase();
  if (targetUsername === actor.username) {
    return jsonResponse_({ status: 'error', message: 'ไม่สามารถลบบัญชีของตัวเองที่กำลังใช้งานอยู่ได้' });
  }

  const target = findAdminByUsername_(ss, targetUsername);
  if (!target) return jsonResponse_({ status: 'error', message: 'ไม่พบบัญชีที่ต้องการลบ' });

  if (target.role === 'superadmin') {
    const activeSupers = getAllAdminUsers_(ss).filter(
      (u) => u.role === 'superadmin' && u.status === 'active'
    );
    if (activeSupers.length <= 1) {
      return jsonResponse_({ status: 'error', message: 'ไม่สามารถลบผู้ดูแลระบบหลักคนสุดท้ายได้' });
    }
  }

  const adminSheet = ss.getSheetByName(CONFIG.SHEET_ADMINS);
  adminSheet.deleteRow(target.rowIndex);
  appendAuditLog_(ss, actor.username, actor.fullName, 'ลบผู้ดูแลระบบ', targetUsername, `ลบบัญชี ${target.fullName}`);

  return jsonResponse_({ status: 'success', message: `ลบบัญชี "${targetUsername}" เรียบร้อยแล้ว` });
}

function getAllAdminUsers_(ss) {
  const adminSheet = ss.getSheetByName(CONFIG.SHEET_ADMINS);
  if (!adminSheet || adminSheet.getLastRow() <= 1) return [];

  const numRows = adminSheet.getLastRow() - 1;
  const rows = adminSheet.getRange(2, 1, numRows, ADMIN_HEADERS.length).getDisplayValues();
  const users = [];
  for (let i = 0; i < rows.length; i++) {
    const u = String(rows[i][0] || '').trim().toLowerCase();
    if (!u) continue;
    users.push({
      rowIndex: i + 2,
      username: u,
      passwordHash: String(rows[i][1] || ''),
      salt: String(rows[i][2] || ''),
      fullName: String(rows[i][3] || '').trim(),
      position: String(rows[i][4] || '').trim(),
      department: String(rows[i][5] || '').trim(),
      email: String(rows[i][6] || '').trim(),
      phone: stripLeadingQuote_(rows[i][7]),
      role: String(rows[i][8] || 'staff').trim(),
      status: String(rows[i][9] || 'active').trim(),
      createdAt: String(rows[i][10] || '').trim(),
      lastLogin: String(rows[i][11] || '').trim(),
    });
  }
  return users;
}

function findAdminByUsername_(ss, username) {
  const target = String(username || '').trim().toLowerCase();
  if (!target) return null;
  const all = getAllAdminUsers_(ss);
  for (let i = 0; i < all.length; i++) {
    if (all[i].username === target) return all[i];
  }
  return null;
}

function toPublicAdminUser_(u) {
  return {
    username: u.username,
    fullName: u.fullName,
    position: u.position,
    department: u.department,
    email: u.email,
    phone: u.phone,
    role: u.role,
    status: u.status,
    createdAt: u.createdAt,
    lastLogin: u.lastLogin,
  };
}

function generateSalt_() {
  return Utilities.getUuid().replace(/-/g, '');
}

function hashPassword_(password, salt) {
  const raw = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    `${salt}:${password}`,
    Utilities.Charset.UTF_8
  );
  return raw.map((b) => ('0' + ((b < 0 ? b + 256 : b).toString(16))).slice(-2)).join('');
}

/* ===========================
 * ประวัติการใช้งาน (Audit Log)
 * =========================== */

function appendAuditLog_(ss, username, fullName, actionType, target, details) {
  try {
    const logSheet = ss.getSheetByName(CONFIG.SHEET_LOGS);
    if (!logSheet) return;
    logSheet.appendRow([
      formatTimestamp_(new Date()),
      sanitize_(username || 'system'),
      sanitize_(fullName || '-'),
      sanitize_(actionType),
      sanitize_(target),
      sanitize_(details),
    ]);
  } catch (_err) {
    // ไม่ให้การบันทึก Log ขัดขวางการทำงานหลัก
  }
}

function getRecentLogs_(ss, limit) {
  const logSheet = ss.getSheetByName(CONFIG.SHEET_LOGS);
  if (!logSheet || logSheet.getLastRow() <= 1) return [];

  const totalRows = logSheet.getLastRow() - 1;
  const count = Math.min(totalRows, limit || 150);
  const startRow = logSheet.getLastRow() - count + 1;
  const rows = logSheet.getRange(startRow, 1, count, LOG_HEADERS.length).getDisplayValues();

  return rows
    .map((r) => ({
      timestamp: String(r[0] || ''),
      username: String(r[1] || ''),
      fullName: String(r[2] || ''),
      actionType: String(r[3] || ''),
      target: String(r[4] || ''),
      details: String(r[5] || ''),
    }))
    .reverse();
}

/* ===========================
 * Helpers ฐานข้อมูลแบบสำรวจ
 * =========================== */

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
        if (!isNaN(num) && num > maxNum) maxNum = num;
      }
    });
  }

  return `${prefix}${String(maxNum + 1).padStart(4, '0')}`;
}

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

function getAllRecords_(ss) {
  const surveySheet = ss.getSheetByName(CONFIG.SHEET_SURVEY);
  if (!surveySheet || surveySheet.getLastRow() <= 1) return [];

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
    if (String(ids[i][0] || '').trim() === refId) return i + 2;
  }
  return -1;
}

function verifyAdminKey_(providedKey) {
  const expected = PropertiesService.getScriptProperties().getProperty(CONFIG.PROP_ADMIN_KEY);
  if (!expected || !providedKey) return false;
  return constantTimeEqual_(String(expected), String(providedKey));
}

function constantTimeEqual_(a, b) {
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
  const announcement = props.getProperty(CONFIG.PROP_ANNOUNCEMENT) || '';

  return {
    surveyOpen: openProp !== 'false',
    closedMessage: closedMessage,
    announcement: announcement,
  };
}

function validatePayload_(payload) {
  if (!payload || typeof payload !== 'object') return 'รูปแบบข้อมูลไม่ถูกต้อง';

  const org = payload.organization || {};
  if (!sanitize_(org.schoolName)) return 'กรุณาระบุชื่อสถานศึกษาหรือหน่วยงาน';
  if (!sanitize_(org.province)) return 'กรุณาเลือกจังหวัด';

  const counts = payload.summaryCounts || {};
  const total = DISABILITY_TYPES.reduce(
    (sum, d) => sum + Math.max(0, parseInt(counts[d.key], 10) || 0),
    0
  );
  if (total <= 0) return 'กรุณาระบุจำนวนผู้เรียนพิการปัจจุบันอย่างน้อย 1 คน';

  const head = payload.headOfSpecialEd || {};
  if (!sanitize_(head.fullName)) {
    return 'กรุณากรอกชื่อ-นามสกุล หัวหน้าการศึกษาพิเศษและความเสมอภาคทางการศึกษา';
  }
  if (!isValidThaiPhone_(head.phone)) {
    return 'กรุณากรอกเบอร์โทรศัพท์ของหัวหน้าการศึกษาพิเศษฯ ให้ถูกต้อง (9-10 หลัก ขึ้นต้นด้วย 0)';
  }

  const officer = payload.officer || {};
  if (!sanitize_(officer.fullName)) return 'กรุณากรอกชื่อ-นามสกุล เจ้าหน้าที่';
  if (!isValidThaiPhone_(officer.phone)) {
    return 'กรุณากรอกเบอร์โทรศัพท์ของเจ้าหน้าที่ให้ถูกต้อง (9-10 หลัก ขึ้นต้นด้วย 0)';
  }

  return null;
}

function getSummaryStats_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const surveySheet = ss.getSheetByName(CONFIG.SHEET_SURVEY);
  if (!surveySheet || surveySheet.getLastRow() <= 1) {
    return { totalSubmissions: 0, totalStudents: 0 };
  }
  const numRows = surveySheet.getLastRow() - 1;
  const studentTotals = surveySheet.getRange(2, 6, numRows, 1).getValues();
  const totalStudents = studentTotals.reduce((acc, row) => acc + (Number(row[0]) || 0), 0);
  return { totalSubmissions: numRows, totalStudents: totalStudents };
}

function formatTimestamp_(dateObj) {
  return Utilities.formatDate(dateObj, CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
}

function isValidThaiPhone_(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return /^0\d{8,9}$/.test(digits);
}

function formatPhoneForSheet_(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `'${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  if (digits.length === 9) return `'${digits.slice(0, 2)}-${digits.slice(2, 5)}-${digits.slice(5)}`;
  return `'${digits}`;
}

function stripLeadingQuote_(val) {
  return String(val == null ? '' : val).replace(/^'/, '').trim();
}

function sanitize_(value) {
  const str = String(value == null ? '' : value).trim();
  if (/^[=+\-@]/.test(str)) return `'${str}`;
  return str;
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
