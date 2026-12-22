(() => {
  const THAI_PROVINCES = [
    'กระบี่',
    'กรุงเทพมหานคร',
    'กาญจนบุรี',
    'กาฬสินธุ์',
    'กำแพงเพชร',
    'ขอนแก่น',
    'จันทบุรี',
    'ฉะเชิงเทรา',
    'ชลบุรี',
    'ชัยนาท',
    'ชัยภูมิ',
    'ชุมพร',
    'เชียงราย',
    'เชียงใหม่',
    'ตรัง',
    'ตราด',
    'ตาก',
    'นครนายก',
    'นครปฐม',
    'นครพนม',
    'นครราชสีมา',
    'นครศรีธรรมราช',
    'นครสวรรค์',
    'นนทบุรี',
    'นราธิวาส',
    'น่าน',
    'บึงกาฬ',
    'บุรีรัมย์',
    'ปทุมธานี',
    'ประจวบคีรีขันธ์',
    'ปราจีนบุรี',
    'ปัตตานี',
    'พระนครศรีอยุธยา',
    'พะเยา',
    'พังงา',
    'พัทลุง',
    'พิจิตร',
    'พิษณุโลก',
    'เพชรบุรี',
    'เพชรบูรณ์',
    'แพร่',
    'ภูเก็ต',
    'มหาสารคาม',
    'มุกดาหาร',
    'แม่ฮ่องสอน',
    'ยโสธร',
    'ยะลา',
    'ร้อยเอ็ด',
    'ระนอง',
    'ระยอง',
    'ราชบุรี',
    'ลพบุรี',
    'ลำปาง',
    'ลำพูน',
    'เลย',
    'ศรีสะเกษ',
    'สกลนคร',
    'สงขลา',
    'สตูล',
    'สมุทรปราการ',
    'สมุทรสงคราม',
    'สมุทรสาคร',
    'สระแก้ว',
    'สระบุรี',
    'สิงห์บุรี',
    'สุโขทัย',
    'สุพรรณบุรี',
    'สุราษฎร์ธานี',
    'สุรินทร์',
    'หนองคาย',
    'หนองบัวลำภู',
    'อ่างทอง',
    'อำนาจเจริญ',
    'อุดรธานี',
    'อุตรดิตถ์',
    'อุทัยธานี',
    'อุบลราชธานี',
  ];

  const DISABILITY_TYPES = [
    { key: 'visual', label: '1. ความพิการทางการเห็น' },
    { key: 'hearing_comm', label: '2. ความพิการทางการได้ยินหรือสื่อความหมาย' },
    { key: 'physical', label: '3. ความพิการทางการเคลื่อนไหวหรือทางร่างกาย' },
    { key: 'mental_behavioral', label: '4. ความพิการทางจิตใจหรือพฤติกรรม' },
    { key: 'intellectual', label: '5. ความพิการทางสติปัญญา' },
    { key: 'learning', label: '6. ความพิการทางการเรียนรู้' },
    { key: 'autism', label: '7. ความพิการทางออทิสติก' },
  ];

  // DOM Elements
  const form = document.getElementById('surveyForm');
  const provinceSelect = document.getElementById('province');
  const summaryTableBody = document.getElementById('summaryTableBody');
  const summaryTotalDisplay = document.getElementById('summaryTotalDisplay');
  const headPhoneInput = document.getElementById('headPhone');
  const officerPhoneInput = document.getElementById('officerPhone');
  const formAlert = document.getElementById('formAlert');
  const configWarning = document.getElementById('configWarning');
  const apiStatusDot = document.getElementById('apiStatusDot');
  const apiStatusText = document.getElementById('apiStatusText');
  const statSubmissions = document.getElementById('statSubmissions');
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
    renderProvinces();
    renderSummaryTable();
    bindEvents();
    checkApiConnection();
  }

  function renderProvinces() {
    const fragment = document.createDocumentFragment();
    THAI_PROVINCES.forEach((prov) => {
      const option = document.createElement('option');
      option.value = prov;
      option.textContent = prov;
      fragment.appendChild(option);
    });
    provinceSelect.appendChild(fragment);
  }

  function bindEvents() {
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

    form.addEventListener('change', (e) => {
      if (e.target && e.target.id) {
        clearFieldError(e.target.id);
      }
      hideFormAlert();
    });

    form.addEventListener('submit', handleSubmit);
    resetBtn.addEventListener('click', async () => {
      if (typeof window.Swal !== 'undefined') {
        const res = await window.Swal.fire({
          title: 'ยืนยันการล้างข้อมูลฟอร์ม?',
          text: 'ข้อมูลที่คุณกรอกไว้ทั้งหมดจะถูกล้างออก',
          icon: 'warning',
          showCancelButton: true,
          confirmButtonColor: '#1e3a8a',
          cancelButtonColor: '#64748b',
          confirmButtonText: 'ล้างข้อมูล',
          cancelButtonText: 'ยกเลิก',
        });
        if (res.isConfirmed) resetForm();
      } else if (window.confirm('ต้องการล้างข้อมูลที่กรอกไว้ทั้งหมดใช่หรือไม่?')) {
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

    const province = provinceSelect.value.trim();
    if (!province) {
      setFieldError('province', 'กรุณาเลือกจังหวัด');
      markFirst(provinceSelect);
      isValid = false;
    }

    const summaryCounts = {};
    let totalStudents = 0;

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
      showFormAlert('กรุณาตรวจสอบและกรอกข้อมูลในช่องที่จำเป็นให้ครบถ้วน โดยเฉพาะจังหวัด ยอดผู้เรียน และเบอร์โทรศัพท์ของหัวหน้าการศึกษาพิเศษฯ และเจ้าหน้าที่');
      if (firstInvalidEl) {
        firstInvalidEl.focus();
        firstInvalidEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return null;
    }

    const academicYear = document.getElementById('academicYear').value.trim();
    const semester = document.getElementById('semester').value.trim();

    return {
      entryMode: 'summary',
      organization: {
        schoolName,
        affiliation: '',
        province,
        academicYear: `ปีการศึกษา ${academicYear} ${semester}`.trim(),
      },
      students: [],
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
      notes: '',
    };
  }

  function showLoadingModal(title, text) {
    if (typeof window.Swal === 'undefined') return;
    window.Swal.fire({
      title: title || 'กำลังดำเนินการ...',
      text: text || 'กรุณารอสักครู่',
      allowOutsideClick: false,
      allowEscapeKey: false,
      showConfirmButton: false,
      didOpen: () => {
        window.Swal.showLoading();
      },
    });
  }

  function closeLoadingModal() {
    if (typeof window.Swal !== 'undefined' && window.Swal.isVisible()) {
      window.Swal.close();
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const payload = collectAndValidate();
    if (!payload) return;

    const endpoint = getEndpointUrl();
    setSubmitting(true);
    showLoadingModal('กำลังบันทึกข้อมูลสำรวจ...', 'กำลังส่งข้อมูลเข้าสู่ฐานข้อมูล Google Sheet กรุณารอสักครู่');

    try {
      if (!endpoint) {
        await new Promise((r) => setTimeout(r, 450));
        closeLoadingModal();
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

      if (result.stats && typeof result.stats.totalSubmissions !== 'undefined' && statSubmissions) {
        statSubmissions.textContent = Number(result.stats.totalSubmissions || 0).toLocaleString('th-TH');
      }

      closeLoadingModal();
      showReceipt({
        isDemo: false,
        refId: result.refId || '-',
        timestamp: result.timestamp || new Date().toLocaleString('th-TH'),
        payload,
      });
    } catch (err) {
      closeLoadingModal();
      const errMsg = err.message || 'ไม่สามารถเชื่อมต่อ Google Apps Script ได้';
      showFormAlert(`เกิดข้อผิดพลาดในการส่งข้อมูล: ${errMsg}`);
      if (typeof window.Swal !== 'undefined') {
        window.Swal.fire({
          icon: 'error',
          title: 'บันทึกข้อมูลไม่สำเร็จ',
          text: errMsg,
          confirmButtonColor: '#1e3a8a',
          confirmButtonText: 'ตกลง',
        });
      }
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
      ['จังหวัด', payload.organization.province],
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
    document.getElementById('academicYear').value = '2569';
    document.getElementById('semester').value = 'ภาคเรียนที่ 2';
    document.getElementById('headPosition').value =
      'หัวหน้ากลุ่มการศึกษาพิเศษและความเสมอภาคทางการศึกษา';
    updateSummaryTotal();
    clearAllErrors();
  }

  async function checkApiConnection() {
    const endpoint = getEndpointUrl();
    if (!endpoint) {
      configWarning.classList.remove('hidden');
      apiStatusDot.classList.remove('connected', 'offline');
      apiStatusText.textContent = 'โหมดตัวอย่าง (ยังไม่ได้ตั้งค่า Apps Script URL)';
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
        if (statSubmissions && typeof json.data.totalSubmissions !== 'undefined') {
          statSubmissions.textContent = Number(json.data.totalSubmissions || 0).toLocaleString('th-TH');
        }
        const closedBanner = document.getElementById('surveyClosedBanner');
        const announcementBanner = document.getElementById('announcementBanner');
        if (announcementBanner && json.data.announcement) {
          announcementBanner.textContent = `ประกาศ: ${json.data.announcement}`;
          announcementBanner.classList.remove('hidden');
        }
        if (json.data.surveyOpen === false) {
          apiStatusDot.classList.add('offline');
          apiStatusText.textContent = 'ปิดรับการส่งข้อมูลชั่วคราว';
          if (closedBanner) {
            closedBanner.textContent =
              json.data.closedMessage || 'ขณะนี้ระบบปิดรับการส่งข้อมูลสำรวจชั่วคราว';
            closedBanner.classList.remove('hidden');
          }
          submitBtn.disabled = true;
          submitBtnText.textContent = 'ปิดรับข้อมูลชั่วคราว';
        } else {
          apiStatusDot.classList.add('connected');
          apiStatusText.textContent = 'เชื่อมต่อฐานข้อมูล Google Sheet พร้อมใช้งาน';
        }
      } else {
        throw new Error('Invalid API response');
      }
    } catch (_err) {
      apiStatusDot.classList.add('offline');
      apiStatusText.textContent = 'ไม่สามารถเชื่อมต่อระบบได้ กรุณาลองใหม่อีกครั้ง';
    }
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
