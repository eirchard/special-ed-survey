(() => {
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

  const CERT_OPTIONS = [
    'มีบัตรประจำตัวคนพิการ',
    'มีใบรับรองแพทย์',
    'อยู่ระหว่างการคัดกรอง/ประเมิน',
    'ยังไม่มีเอกสารรับรอง',
  ];

  const EDU_FORMAT_OPTIONS = [
    'เรียนรวม (Inclusive Education)',
    'ห้องเรียนคู่ขนาน',
    'โรงเรียนเฉพาะความพิการ',
    'ศูนย์การศึกษาพิเศษ / ปรับพื้นฐาน',
    'จัดการศึกษาโดยครอบครัว / อื่นๆ',
  ];

  const state = {
    entryMode: 'individual',
    studentSeq: 0,
  };

  // DOM Elements
  const form = document.getElementById('surveyForm');
  const studentsContainer = document.getElementById('studentsContainer');
  const addStudentBtn = document.getElementById('addStudentBtn');
  const individualCountEl = document.getElementById('individualCount');
  const summaryTableBody = document.getElementById('summaryTableBody');
  const summaryTotalDisplay = document.getElementById('summaryTotalDisplay');
  const btnModeIndividual = document.getElementById('btnModeIndividual');
  const btnModeSummary = document.getElementById('btnModeSummary');
  const panelIndividual = document.getElementById('panelIndividual');
  const panelSummary = document.getElementById('panelSummary');
  const headPhoneInput = document.getElementById('headPhone');
  const officerPhoneInput = document.getElementById('officerPhone');
  const formAlert = document.getElementById('formAlert');
  const configWarning = document.getElementById('configWarning');
  const apiStatusDot = document.getElementById('apiStatusDot');
  const apiStatusText = document.getElementById('apiStatusText');
  const statSubmissions = document.getElementById('statSubmissions');
  const statStudents = document.getElementById('statStudents');
  const submitBtn = document.getElementById('submitBtn');
  const submitSpinner = document.getElementById('submitSpinner');
  const submitBtnText = document.getElementById('submitBtnText');
  const resetBtn = document.getElementById('resetBtn');
  const successModal = document.getElementById('successModal');
  const modalSubtitle = document.getElementById('modalSubtitle');
  const receiptContent = document.getElementById('receiptContent');
  const printReceiptBtn = document.getElementById('printReceiptBtn');
  const newEntryBtn = document.getElementById('newEntryBtn');

  function getEndpointUrl() {
    const cfg = window.SURVEY_CONFIG || {};
    if (cfg.USE_CLOUDFLARE_PROXY) {
      return cfg.PROXY_ENDPOINT || '/api/survey';
    }
    return (cfg.GAS_WEB_APP_URL || '').trim();
  }

  function init() {
    renderSummaryTable();
    addStudentCard();
    bindEvents();
    checkApiConnection();
  }

  function bindEvents() {
    btnModeIndividual.addEventListener('click', () => setEntryMode('individual'));
    btnModeSummary.addEventListener('click', () => setEntryMode('summary'));
    addStudentBtn.addEventListener('click', () => addStudentCard());

    [headPhoneInput, officerPhoneInput].forEach((input) => {
      input.addEventListener('input', (e) => {
        e.target.value = formatThaiPhoneInput(e.target.value);
        clearFieldError(e.target.id);
      });
    });

    form.addEventListener('input', (e) => {
      if (e.target && e.target.id) {
        clearFieldError(e.target.id);
      }
      hideFormAlert();
    });

    form.addEventListener('submit', handleSubmit);
    resetBtn.addEventListener('click', () => {
      if (window.confirm('ต้องการล้างข้อมูลที่กรอกไว้ทั้งหมดใช่หรือไม่?')) {
        resetForm();
      }
    });

    printReceiptBtn.addEventListener('click', () => window.print());
    newEntryBtn.addEventListener('click', () => {
      successModal.classList.add('hidden');
      resetForm();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function setEntryMode(mode) {
    state.entryMode = mode;
    const isIndividual = mode === 'individual';
    btnModeIndividual.classList.toggle('active', isIndividual);
    btnModeIndividual.setAttribute('aria-selected', String(isIndividual));
    btnModeSummary.classList.toggle('active', !isIndividual);
    btnModeSummary.setAttribute('aria-selected', String(!isIndividual));
    panelIndividual.classList.toggle('hidden', !isIndividual);
    panelSummary.classList.toggle('hidden', isIndividual);
    clearFieldError('students');
    clearFieldError('summaryCounts');
  }

  function renderSummaryTable() {
    summaryTableBody.innerHTML = '';
    DISABILITY_TYPES.forEach((d) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><label for="count_${d.key}">${d.label}</label></td>
        <td class="col-num">
          <input
            type="number"
            id="count_${d.key}"
            data-disability-key="${d.key}"
            min="0"
            value="0"
            inputmode="numeric"
          />
        </td>
      `;
      summaryTableBody.appendChild(tr);
    });

    summaryTableBody.addEventListener('input', updateSummaryTotal);
  }

  function updateSummaryTotal() {
    const inputs = summaryTableBody.querySelectorAll('input[data-disability-key]');
    let total = 0;
    inputs.forEach((inp) => {
      const val = Math.max(0, parseInt(inp.value, 10) || 0);
      total += val;
    });
    summaryTotalDisplay.textContent = total.toLocaleString('th-TH');
    clearFieldError('summaryCounts');
  }

  function addStudentCard() {
    state.studentSeq += 1;
    const id = state.studentSeq;
    const wrapper = document.createElement('div');
    wrapper.className = 'student-item';
    wrapper.dataset.studentId = String(id);

    const disabilityOptionsHtml = DISABILITY_TYPES.map(
      (d) => `<option value="${d.key}">${d.label}</option>`
    ).join('');

    const certOptionsHtml = CERT_OPTIONS.map(
      (c) => `<option value="${c}">${c}</option>`
    ).join('');

    const eduOptionsHtml = EDU_FORMAT_OPTIONS.map(
      (o) => `<option value="${o}">${o}</option>`
    ).join('');

    wrapper.innerHTML = `
      <div class="student-item-header">
        <span class="student-item-title">ผู้เรียนคนที่ <span class="student-order">1</span></span>
        <button type="button" class="btn-remove-student">ลบรายการ</button>
      </div>
      <div class="form-grid">
        <div class="form-group">
          <label>ชื่อ - นามสกุลผู้เรียน <span class="req">*</span></label>
          <input type="text" data-field="fullName" placeholder="เช่น ด.ช.มานะ พากเพียร" required />
        </div>
        <div class="form-group">
          <label>เพศ <span class="req">*</span></label>
          <select data-field="gender" required>
            <option value="ชาย">ชาย</option>
            <option value="หญิง">หญิง</option>
            <option value="ไม่ระบุ">ไม่ระบุ</option>
          </select>
        </div>
        <div class="form-group">
          <label>ระดับชั้น / อายุ <span class="req">*</span></label>
          <input type="text" data-field="gradeLevel" placeholder="เช่น ป.3 หรือ อายุ 9 ปี" required />
        </div>
        <div class="form-group">
          <label>ประเภทความพิการ <span class="req">*</span></label>
          <select data-field="disabilityKey" required>
            <option value="">-- เลือกประเภทความพิการ --</option>
            ${disabilityOptionsHtml}
          </select>
        </div>
        <div class="form-group">
          <label>สถานะการรับรองความพิการ</label>
          <select data-field="certificationStatus">
            ${certOptionsHtml}
          </select>
        </div>
        <div class="form-group">
          <label>รูปแบบการจัดการศึกษา</label>
          <select data-field="educationFormat">
            ${eduOptionsHtml}
          </select>
        </div>
        <div class="form-group col-span-2">
          <label>ความต้องการช่วยเหลือพิเศษ / แผน IEP / หมายเหตุ</label>
          <input type="text" data-field="supportNeeds" placeholder="เช่น ต้องการล่ามภาษามือ, หนังสืออักษรเบรลล์, ครูพี่เลี้ยง" />
        </div>
      </div>
    `;

    wrapper.querySelector('.btn-remove-student').addEventListener('click', () => {
      if (studentsContainer.children.length <= 1) {
        return;
      }
      wrapper.remove();
      refreshStudentNumbers();
    });

    studentsContainer.appendChild(wrapper);
    refreshStudentNumbers();
  }

  function refreshStudentNumbers() {
    const cards = Array.from(studentsContainer.querySelectorAll('.student-item'));
    cards.forEach((card, idx) => {
      card.querySelector('.student-order').textContent = String(idx + 1);
      const removeBtn = card.querySelector('.btn-remove-student');
      removeBtn.classList.toggle('hidden', cards.length <= 1);
    });
    individualCountEl.textContent = String(cards.length);
  }

  function formatThaiPhoneInput(raw) {
    const digits = String(raw || '').replace(/\D/g, '').slice(0, 10);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) {
      return `${digits.slice(0, 3)}-${digits.slice(3)}`;
    }
    if (digits.length === 9 && /^0[2-7]/.test(digits)) {
      return `${digits.slice(0, 2)}-${digits.slice(2, 5)}-${digits.slice(5)}`;
    }
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }

  function isValidThaiPhone(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    return /^0\d{8,9}$/.test(digits);
  }

  function setFieldError(fieldKey, message) {
    const el = document.querySelector(`[data-error-for="${fieldKey}"]`);
    if (el) el.textContent = message;
    const input = document.getElementById(fieldKey);
    if (input) input.classList.add('invalid');
  }

  function clearFieldError(fieldKey) {
    const el = document.querySelector(`[data-error-for="${fieldKey}"]`);
    if (el) el.textContent = '';
    const input = document.getElementById(fieldKey);
    if (input) input.classList.remove('invalid');
  }

  function clearAllErrors() {
    document.querySelectorAll('.error-msg').forEach((el) => {
      el.textContent = '';
    });
    document.querySelectorAll('.invalid').forEach((el) => {
      el.classList.remove('invalid');
    });
    hideFormAlert();
  }

  function showFormAlert(message) {
    formAlert.textContent = message;
    formAlert.classList.remove('hidden');
  }

  function hideFormAlert() {
    formAlert.classList.add('hidden');
    formAlert.textContent = '';
  }

  function collectAndValidate() {
    clearAllErrors();
    let isValid = true;
    let firstInvalidEl = null;

    const markFirst = (el) => {
      if (!firstInvalidEl && el) firstInvalidEl = el;
    };

    const schoolName = document.getElementById('schoolName').value.trim();
    if (!schoolName) {
      setFieldError('schoolName', 'กรุณากรอกชื่อสถานศึกษาหรือหน่วยงาน');
      markFirst(document.getElementById('schoolName'));
      isValid = false;
    }

    const students = [];
    const summaryCounts = {};
    let totalStudents = 0;

    if (state.entryMode === 'individual') {
      const cards = Array.from(studentsContainer.querySelectorAll('.student-item'));
      cards.forEach((card, idx) => {
        const fullNameEl = card.querySelector('[data-field="fullName"]');
        const genderEl = card.querySelector('[data-field="gender"]');
        const gradeEl = card.querySelector('[data-field="gradeLevel"]');
        const disabilityEl = card.querySelector('[data-field="disabilityKey"]');
        const certEl = card.querySelector('[data-field="certificationStatus"]');
        const eduEl = card.querySelector('[data-field="educationFormat"]');
        const supportEl = card.querySelector('[data-field="supportNeeds"]');

        const fullName = fullNameEl.value.trim();
        const gradeLevel = gradeEl.value.trim();
        const disabilityKey = disabilityEl.value;

        if (!fullName) {
          fullNameEl.classList.add('invalid');
          markFirst(fullNameEl);
          isValid = false;
        }
        if (!gradeLevel) {
          gradeEl.classList.add('invalid');
          markFirst(gradeEl);
          isValid = false;
        }
        if (!disabilityKey) {
          disabilityEl.classList.add('invalid');
          markFirst(disabilityEl);
          isValid = false;
        }

        const matchedType = DISABILITY_TYPES.find((d) => d.key === disabilityKey);
        students.push({
          order: idx + 1,
          fullName,
          gender: genderEl.value,
          gradeLevel,
          disabilityKey,
          disabilityLabel: matchedType ? matchedType.label : '',
          certificationStatus: certEl.value,
          educationFormat: eduEl.value,
          supportNeeds: supportEl.value.trim(),
        });
      });

      if (!isValid && students.some((s) => !s.fullName || !s.gradeLevel || !s.disabilityKey)) {
        setFieldError('students', 'กรุณากรอกชื่อ-นามสกุล, ระดับชั้น/อายุ และประเภทความพิการของผู้เรียนทุกคนให้ครบถ้วน');
      }
      totalStudents = students.length;
    } else {
      DISABILITY_TYPES.forEach((d) => {
        const input = document.getElementById(`count_${d.key}`);
        const count = Math.max(0, parseInt(input.value, 10) || 0);
        summaryCounts[d.key] = count;
        totalStudents += count;
      });
      if (totalStudents <= 0) {
        setFieldError('summaryCounts', 'กรุณาระบุจำนวนผู้เรียนพิการปัจจุบันอย่างน้อย 1 คน');
        markFirst(document.getElementById('count_visual'));
        isValid = false;
      }
    }

    // ตรวจสอบหัวหน้าการศึกษาพิเศษและความเสมอภาคทางการศึกษา + เบอร์โทร
    const headFullName = document.getElementById('headFullName').value.trim();
    const headPhone = headPhoneInput.value.trim();
    if (!headFullName) {
      setFieldError('headFullName', 'กรุณากรอกชื่อ-นามสกุล หัวหน้าการศึกษาพิเศษฯ');
      markFirst(document.getElementById('headFullName'));
      isValid = false;
    }
    if (!isValidThaiPhone(headPhone)) {
      setFieldError('headPhone', 'กรุณากรอกเบอร์โทรศัพท์ของหัวหน้าการศึกษาพิเศษฯ ให้ถูกต้อง (9-10 หลัก ขึ้นต้นด้วย 0)');
      markFirst(headPhoneInput);
      isValid = false;
    }

    // ตรวจสอบเจ้าหน้าที่ + เบอร์โทร
    const officerFullName = document.getElementById('officerFullName').value.trim();
    const officerPhone = officerPhoneInput.value.trim();
    if (!officerFullName) {
      setFieldError('officerFullName', 'กรุณากรอกชื่อ-นามสกุล เจ้าหน้าที่');
      markFirst(document.getElementById('officerFullName'));
      isValid = false;
    }
    if (!isValidThaiPhone(officerPhone)) {
      setFieldError('officerPhone', 'กรุณากรอกเบอร์โทรศัพท์ของเจ้าหน้าที่ให้ถูกต้อง (9-10 หลัก ขึ้นต้นด้วย 0)');
      markFirst(officerPhoneInput);
      isValid = false;
    }

    if (!isValid) {
      showFormAlert('กรุณาตรวจสอบและกรอกข้อมูลในช่องที่จำเป็นให้ครบถ้วน โดยเฉพาะเบอร์โทรศัพท์ของหัวหน้าการศึกษาพิเศษฯ และเจ้าหน้าที่');
      if (firstInvalidEl) {
        firstInvalidEl.focus();
        firstInvalidEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return null;
    }

    return {
      entryMode: state.entryMode,
      organization: {
        schoolName,
        affiliation: document.getElementById('affiliation').value.trim(),
        province: document.getElementById('province').value.trim(),
        academicYear: document.getElementById('academicYear').value.trim(),
      },
      students,
      summaryCounts,
      summaryGender: {
        male: Math.max(0, parseInt(document.getElementById('summaryMale').value, 10) || 0),
        female: Math.max(0, parseInt(document.getElementById('summaryFemale').value, 10) || 0),
      },
      totalStudents,
      headOfSpecialEd: {
        fullName: headFullName,
        position: document.getElementById('headPosition').value.trim(),
        phone: headPhone,
        contactExtra: document.getElementById('headContactExtra').value.trim(),
      },
      officer: {
        fullName: officerFullName,
        position: document.getElementById('officerPosition').value.trim(),
        phone: officerPhone,
        contactExtra: document.getElementById('officerContactExtra').value.trim(),
      },
      notes: document.getElementById('notes').value.trim(),
    };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const payload = collectAndValidate();
    if (!payload) return;

    const endpoint = getEndpointUrl();
    setSubmitting(true);

    try {
      // โหมดตัวอย่างเมื่อยังไม่ได้ใส่ URL ของ Google Apps Script
      if (!endpoint) {
        await new Promise((r) => setTimeout(r, 450));
        const nowStr = new Date().toLocaleString('th-TH');
        showReceipt({
          isDemo: true,
          refId: 'DEMO-PREVIEW',
          timestamp: nowStr,
          payload,
        });
        return;
      }

      const cfg = window.SURVEY_CONFIG || {};
      const contentType = cfg.USE_CLOUDFLARE_PROXY
        ? 'application/json'
        : 'text/plain;charset=utf-8';

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': contentType },
        body: JSON.stringify(payload),
        redirect: 'follow',
      });

      const result = await response.json();
      if (!response.ok || result.status !== 'success') {
        throw new Error(result.message || 'ไม่สามารถบันทึกข้อมูลได้ กรุณาลองใหม่อีกครั้ง');
      }

      if (result.stats) {
        updateStatsDisplay(result.stats);
      }

      showReceipt({
        isDemo: false,
        refId: result.refId || '-',
        timestamp: result.timestamp || new Date().toLocaleString('th-TH'),
        payload,
      });
    } catch (err) {
      showFormAlert(
        `เกิดข้อผิดพลาดในการส่งข้อมูล: ${err.message || 'ไม่สามารถเชื่อมต่อ Google Apps Script ได้'}`
      );
    } finally {
      setSubmitting(false);
    }
  }

  function setSubmitting(loading) {
    submitBtn.disabled = loading;
    submitSpinner.classList.toggle('hidden', !loading);
    submitBtnText.textContent = loading
      ? 'กำลังบันทึกข้อมูล...'
      : 'บันทึกข้อมูลสำรวจลงฐานข้อมูล';
  }

  function showReceipt({ isDemo, refId, timestamp, payload }) {
    modalSubtitle.textContent = isDemo
      ? 'ทดสอบฟอร์มสำเร็จ (โหมดตัวอย่าง: ยังไม่ได้เชื่อมต่อ Google Apps Script จริง)'
      : 'ข้อมูลถูกบันทึกลงในฐานข้อมูล Google Sheet เรียบร้อยแล้ว';

    const rows = [
      ['รหัสอ้างอิง', refId],
      ['วันเวลาที่บันทึก', timestamp],
      ['สถานศึกษา / หน่วยงาน', payload.organization.schoolName],
      ['จำนวนผู้เรียนพิการปัจจุบัน', `${payload.totalStudents.toLocaleString('th-TH')} คน`],
      ['หัวหน้าการศึกษาพิเศษฯ', `${payload.headOfSpecialEd.fullName} (${payload.headOfSpecialEd.phone})`],
      ['เจ้าหน้าที่ผู้รับผิดชอบ', `${payload.officer.fullName} (${payload.officer.phone})`],
    ];

    receiptContent.innerHTML = rows
      .map(
        ([label, value]) => `
        <div class="receipt-row">
          <span class="receipt-label">${escapeHtml(label)}</span>
          <span class="receipt-value">${escapeHtml(value)}</span>
        </div>
      `
      )
      .join('');

    successModal.classList.remove('hidden');
  }

  function resetForm() {
    form.reset();
    document.getElementById('academicYear').value = 'ปีการศึกษา 2569 ภาคเรียนที่ 2';
    document.getElementById('headPosition').value =
      'หัวหน้ากลุ่มการศึกษาพิเศษและความเสมอภาคทางการศึกษา';
    studentsContainer.innerHTML = '';
    state.studentSeq = 0;
    addStudentCard();
    updateSummaryTotal();
    setEntryMode('individual');
    clearAllErrors();
  }

  async function checkApiConnection() {
    const endpoint = getEndpointUrl();
    if (!endpoint) {
      configWarning.classList.remove('hidden');
      apiStatusDot.classList.remove('connected', 'offline');
      apiStatusText.textContent = 'โหมดตัวอย่าง (ยังไม่ได้ตั้งค่า Apps Script URL)';
      statSubmissions.textContent = '0';
      statStudents.textContent = '0';
      return;
    }

    try {
      const separator = endpoint.includes('?') ? '&' : '?';
      const res = await fetch(`${endpoint}${separator}action=stats`, {
        method: 'GET',
        redirect: 'follow',
      });
      const json = await res.json();
      if (json && json.status === 'success' && json.data) {
        apiStatusDot.classList.add('connected');
        apiStatusText.textContent = 'เชื่อมต่อฐานข้อมูล Google Sheet พร้อมใช้งาน';
        updateStatsDisplay(json.data);
      } else {
        throw new Error('Invalid API response');
      }
    } catch (_err) {
      apiStatusDot.classList.add('offline');
      apiStatusText.textContent = 'ไม่สามารถดึงสถิติได้ (ยังสามารถส่งข้อมูลได้หากตั้งค่า Deploy ถูกต้อง)';
    }
  }

  function updateStatsDisplay(stats) {
    statSubmissions.textContent = Number(stats.totalSubmissions || 0).toLocaleString('th-TH');
    statStudents.textContent = Number(stats.totalStudents || 0).toLocaleString('th-TH');
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  init();
})();
