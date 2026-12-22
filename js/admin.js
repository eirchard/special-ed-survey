(() => {
  const API_URL = '/api/admin';

  const THAI_PROVINCES = [
    'กระบี่', 'กรุงเทพมหานคร', 'กาญจนบุรี', 'กาฬสินธุ์', 'กำแพงเพชร',
    'ขอนแก่น', 'จันทบุรี', 'ฉะเชิงเทรา', 'ชลบุรี', 'ชัยนาท',
    'ชัยภูมิ', 'ชุมพร', 'เชียงราย', 'เชียงใหม่', 'ตรัง',
    'ตราด', 'ตาก', 'นครนายก', 'นครปฐม', 'นครพนม',
    'นครราชสีมา', 'นครศรีธรรมราช', 'นครสวรรค์', 'นนทบุรี', 'นราธิวาส',
    'น่าน', 'บึงกาฬ', 'บุรีรัมย์', 'ปทุมธานี', 'ประจวบคีรีขันธ์',
    'ปราจีนบุรี', 'ปัตตานี', 'พระนครศรีอยุธยา', 'พะเยา', 'พังงา',
    'พัทลุง', 'พิจิตร', 'พิษณุโลก', 'เพชรบุรี', 'เพชรบูรณ์',
    'แพร่', 'ภูเก็ต', 'มหาสารคาม', 'มุกดาหาร', 'แม่ฮ่องสอน',
    'ยโสธร', 'ยะลา', 'ร้อยเอ็ด', 'ระนอง', 'ระยอง',
    'ราชบุรี', 'ลพบุรี', 'ลำปาง', 'ลำพูน', 'เลย',
    'ศรีสะเกษ', 'สกลนคร', 'สงขลา', 'สตูล', 'สมุทรปราการ',
    'สมุทรสงคราม', 'สมุทรสาคร', 'สระแก้ว', 'สระบุรี', 'สิงห์บุรี',
    'สุโขทัย', 'สุพรรณบุรี', 'สุราษฎร์ธานี', 'สุรินทร์', 'หนองคาย',
    'หนองบัวลำภู', 'อ่างทอง', 'อำนาจเจริญ', 'อุดรธานี', 'อุตรดิตถ์',
    'อุทัยธานี', 'อุบลราชธานี',
  ];

  const DISABILITY_TYPES = [
    { key: 'visual', label: '1. ความพิการทางการเห็น', short: 'ทางการเห็น' },
    { key: 'hearing_comm', label: '2. ความพิการทางการได้ยินหรือสื่อความหมาย', short: 'การได้ยิน/สื่อความหมาย' },
    { key: 'physical', label: '3. ความพิการทางการเคลื่อนไหวหรือทางร่างกาย', short: 'เคลื่อนไหว/ร่างกาย' },
    { key: 'mental_behavioral', label: '4. ความพิการทางจิตใจหรือพฤติกรรม', short: 'จิตใจ/พฤติกรรม' },
    { key: 'intellectual', label: '5. ความพิการทางสติปัญญา', short: 'สติปัญญา' },
    { key: 'learning', label: '6. ความพิการทางการเรียนรู้', short: 'การเรียนรู้' },
    { key: 'autism', label: '7. ความพิการทางออทิสติก', short: 'ออทิสติก' },
  ];

  const state = {
    records: [],
    settings: { surveyOpen: true, closedMessage: '' },
    sheetUrl: '',
    activeTab: 'dashboard',
    editingRefId: null,
    viewingRefId: null,
    deletingRefId: null,
    barChart: null,
    genderChart: null,
  };

  // DOM References
  const loginView = document.getElementById('loginView');
  const adminApp = document.getElementById('adminApp');
  const loginForm = document.getElementById('loginForm');
  const loginUsername = document.getElementById('loginUsername');
  const loginPassword = document.getElementById('loginPassword');
  const togglePassBtn = document.getElementById('togglePassBtn');
  const loginError = document.getElementById('loginError');
  const loginSubmitBtn = document.getElementById('loginSubmitBtn');
  const loginSpinner = document.getElementById('loginSpinner');
  const loginBtnText = document.getElementById('loginBtnText');

  const sidebar = document.getElementById('sidebar');
  const sidebarBackdrop = document.getElementById('sidebarBackdrop');
  const openSidebarBtn = document.getElementById('openSidebarBtn');
  const closeSidebarBtn = document.getElementById('closeSidebarBtn');
  const navItems = document.querySelectorAll('.nav-item');
  const navRecordCount = document.getElementById('navRecordCount');
  const sidebarSurveyStatus = document.getElementById('sidebarSurveyStatus');
  const pageTitle = document.getElementById('pageTitle');
  const lastSyncText = document.getElementById('lastSyncText');
  const toastBanner = document.getElementById('toastBanner');

  const refreshBtn = document.getElementById('refreshBtn');
  const topExportBtn = document.getElementById('topExportBtn');
  const topAddBtn = document.getElementById('topAddBtn');
  const logoutBtn = document.getElementById('logoutBtn');

  // Dashboard elements
  const dashFilterYear = document.getElementById('dashFilterYear');
  const dashFilterProvince = document.getElementById('dashFilterProvince');
  const dashResetFilterBtn = document.getElementById('dashResetFilterBtn');
  const dashPrintBtn = document.getElementById('dashPrintBtn');
  const kpiSubmissions = document.getElementById('kpiSubmissions');
  const kpiTotalStudents = document.getElementById('kpiTotalStudents');
  const kpiGenderRatio = document.getElementById('kpiGenderRatio');
  const kpiGenderPct = document.getElementById('kpiGenderPct');
  const kpiProvinces = document.getElementById('kpiProvinces');
  const provinceBreakdownBody = document.getElementById('provinceBreakdownBody');
  const recentList = document.getElementById('recentList');
  const viewAllRecordsLink = document.getElementById('viewAllRecordsLink');

  // Records elements
  const searchInput = document.getElementById('searchInput');
  const filterProvince = document.getElementById('filterProvince');
  const filterYear = document.getElementById('filterYear');
  const sortBy = document.getElementById('sortBy');
  const clearFiltersBtn = document.getElementById('clearFiltersBtn');
  const exportFilteredBtn = document.getElementById('exportFilteredBtn');
  const filteredCountEl = document.getElementById('filteredCount');
  const totalCountEl = document.getElementById('totalCount');
  const recordsTableBody = document.getElementById('recordsTableBody');

  // Tools & Settings elements
  const settingsForm = document.getElementById('settingsForm');
  const settingSurveyOpen = document.getElementById('settingSurveyOpen');
  const settingSurveyOpenLabel = document.getElementById('settingSurveyOpenLabel');
  const settingClosedMessage = document.getElementById('settingClosedMessage');
  const saveSettingsBtn = document.getElementById('saveSettingsBtn');
  const toolExportAllBtn = document.getElementById('toolExportAllBtn');
  const toolPrintReportBtn = document.getElementById('toolPrintReportBtn');
  const toolOpenSheetLink = document.getElementById('toolOpenSheetLink');
  const toolRepairSheetBtn = document.getElementById('toolRepairSheetBtn');

  // Modals
  const viewModal = document.getElementById('viewModal');
  const viewModalTitle = document.getElementById('viewModalTitle');
  const viewModalSub = document.getElementById('viewModalSub');
  const viewModalBody = document.getElementById('viewModalBody');
  const viewToEditBtn = document.getElementById('viewToEditBtn');

  const editModal = document.getElementById('editModal');
  const editModalTitle = document.getElementById('editModalTitle');
  const editModalSub = document.getElementById('editModalSub');
  const editForm = document.getElementById('editForm');
  const editRefId = document.getElementById('editRefId');
  const editSchoolName = document.getElementById('editSchoolName');
  const editProvince = document.getElementById('editProvince');
  const editAcademicYear = document.getElementById('editAcademicYear');
  const editSemester = document.getElementById('editSemester');
  const editMale = document.getElementById('editMale');
  const editFemale = document.getElementById('editFemale');
  const editDisabilityGrid = document.getElementById('editDisabilityGrid');
  const editTotalStudents = document.getElementById('editTotalStudents');
  const editHeadName = document.getElementById('editHeadName');
  const editHeadPos = document.getElementById('editHeadPos');
  const editHeadPhone = document.getElementById('editHeadPhone');
  const editHeadExtra = document.getElementById('editHeadExtra');
  const editOfficerName = document.getElementById('editOfficerName');
  const editOfficerPos = document.getElementById('editOfficerPos');
  const editOfficerPhone = document.getElementById('editOfficerPhone');
  const editOfficerExtra = document.getElementById('editOfficerExtra');
  const editFormError = document.getElementById('editFormError');
  const saveEditBtn = document.getElementById('saveEditBtn');
  const editSpinner = document.getElementById('editSpinner');
  const saveEditBtnText = document.getElementById('saveEditBtnText');

  const deleteModal = document.getElementById('deleteModal');
  const deleteModalDesc = document.getElementById('deleteModalDesc');
  const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

  let toastTimer = null;

  function init() {
    populateStaticSelects();
    renderEditDisabilityFields();
    bindEvents();
    checkSession();
  }

  function populateStaticSelects() {
    [editProvince, filterProvince, dashFilterProvince].forEach((sel) => {
      const frag = document.createDocumentFragment();
      THAI_PROVINCES.forEach((p) => {
        const opt = document.createElement('option');
        opt.value = p;
        opt.textContent = p;
        frag.appendChild(opt);
      });
      sel.appendChild(frag);
    });
  }

  function renderEditDisabilityFields() {
    editDisabilityGrid.innerHTML = '';
    DISABILITY_TYPES.forEach((d) => {
      const div = document.createElement('div');
      div.className = 'edit-disability-row';
      div.innerHTML = `
        <label for="edit_d_${d.key}">${d.label}</label>
        <input type="number" id="edit_d_${d.key}" data-edit-disability="${d.key}" min="0" value="0" />
      `;
      editDisabilityGrid.appendChild(div);
    });
    editDisabilityGrid.addEventListener('input', updateEditTotal);
  }

  function updateEditTotal() {
    let total = 0;
    editDisabilityGrid.querySelectorAll('input[data-edit-disability]').forEach((inp) => {
      total += Math.max(0, parseInt(inp.value, 10) || 0);
    });
    editTotalStudents.textContent = total.toLocaleString('th-TH');
  }

  function bindEvents() {
    togglePassBtn.addEventListener('click', () => {
      const isHidden = loginPassword.type === 'password';
      loginPassword.type = isHidden ? 'text' : 'password';
      togglePassBtn.textContent = isHidden ? 'ซ่อน' : 'แสดง';
    });

    loginForm.addEventListener('submit', handleLogin);
    logoutBtn.addEventListener('click', handleLogout);
    refreshBtn.addEventListener('click', () => loadAdminData(true));
    topExportBtn.addEventListener('click', () => exportCsv(state.records, 'special-ed-all'));
    topAddBtn.addEventListener('click', () => openEditModal(null));

    navItems.forEach((btn) => {
      btn.addEventListener('click', () => {
        switchTab(btn.dataset.tab);
        closeMobileSidebar();
      });
    });

    openSidebarBtn.addEventListener('click', () => {
      sidebar.classList.add('open');
      sidebarBackdrop.classList.remove('hidden');
    });
    closeSidebarBtn.addEventListener('click', closeMobileSidebar);
    sidebarBackdrop.addEventListener('click', closeMobileSidebar);

    // Dashboard filters
    dashFilterYear.addEventListener('change', renderDashboard);
    dashFilterProvince.addEventListener('change', renderDashboard);
    dashResetFilterBtn.addEventListener('click', () => {
      dashFilterYear.value = '';
      dashFilterProvince.value = '';
      renderDashboard();
    });
    dashPrintBtn.addEventListener('click', () => window.print());
    viewAllRecordsLink.addEventListener('click', () => switchTab('records'));

    // Records filters
    searchInput.addEventListener('input', renderRecordsTable);
    filterProvince.addEventListener('change', renderRecordsTable);
    filterYear.addEventListener('change', renderRecordsTable);
    sortBy.addEventListener('change', renderRecordsTable);
    clearFiltersBtn.addEventListener('click', () => {
      searchInput.value = '';
      filterProvince.value = '';
      filterYear.value = '';
      sortBy.value = 'newest';
      renderRecordsTable();
    });
    exportFilteredBtn.addEventListener('click', () => {
      exportCsv(getFilteredRecords(), 'special-ed-filtered');
    });

    // Settings & Tools
    settingSurveyOpen.addEventListener('change', () => {
      settingSurveyOpenLabel.textContent = settingSurveyOpen.checked
        ? 'เปิดรับข้อมูลแบบสำรวจตามปกติ'
        : 'ปิดรับข้อมูลแบบสำรวจชั่วคราว';
    });
    settingsForm.addEventListener('submit', handleSaveSettings);
    toolExportAllBtn.addEventListener('click', () => exportCsv(state.records, 'special-ed-all'));
    toolPrintReportBtn.addEventListener('click', () => {
      switchTab('dashboard');
      setTimeout(() => window.print(), 250);
    });
    toolRepairSheetBtn.addEventListener('click', handleRepairSheets);

    // Modals
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    viewToEditBtn.addEventListener('click', () => {
      const rec = state.records.find((r) => r.refId === state.viewingRefId);
      closeModal('viewModal');
      if (rec) openEditModal(rec);
    });

    [editHeadPhone, editOfficerPhone].forEach((inp) => {
      inp.addEventListener('input', (e) => {
        e.target.value = formatThaiPhoneInput(e.target.value);
      });
    });

    editForm.addEventListener('submit', handleSaveEdit);
    confirmDeleteBtn.addEventListener('click', handleConfirmDelete);
  }

  function closeMobileSidebar() {
    sidebar.classList.remove('open');
    sidebarBackdrop.classList.add('hidden');
  }

  function switchTab(tab) {
    state.activeTab = tab;
    const titles = {
      dashboard: 'แดชบอร์ดภาพรวม',
      records: 'จัดการข้อมูลสำรวจ',
      tools: 'เครื่องมือและการตั้งค่าระบบ',
    };
    pageTitle.textContent = titles[tab] || 'ระบบผู้ดูแลระบบ';

    navItems.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });

    ['dashboard', 'records', 'tools'].forEach((id) => {
      document.getElementById(`tab-${id}`).classList.toggle('hidden', id !== tab);
    });

    if (tab === 'dashboard') {
      renderDashboard();
    }
  }

  async function checkSession() {
    try {
      const res = await fetch(`${API_URL}?action=session`, { credentials: 'same-origin' });
      const data = await res.json();
      if (data && data.authenticated) {
        showAdminApp();
        await loadAdminData(false);
        return;
      }
    } catch {
      // แสดงหน้า Login
    }
    showLoginView();
  }

  function showLoginView() {
    adminApp.classList.add('hidden');
    loginView.classList.remove('hidden');
    loginPassword.value = '';
    loginPassword.focus();
  }

  function showAdminApp() {
    loginView.classList.add('hidden');
    adminApp.classList.remove('hidden');
  }

  async function handleLogin(e) {
    e.preventDefault();
    loginError.classList.add('hidden');
    loginSubmitBtn.disabled = true;
    loginSpinner.classList.remove('hidden');
    loginBtnText.textContent = 'กำลังตรวจสอบ...';

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'login',
          username: loginUsername.value.trim(),
          password: loginPassword.value,
        }),
      });
      const json = await res.json();
      if (!res.ok || json.status !== 'success') {
        throw new Error(json.message || 'เข้าสู่ระบบไม่สำเร็จ');
      }

      showAdminApp();
      await loadAdminData(false);
      showToast('เข้าสู่ระบบผู้ดูแลระบบสำเร็จ', 'success');
    } catch (err) {
      loginError.textContent = err.message || 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง';
      loginError.classList.remove('hidden');
    } finally {
      loginSubmitBtn.disabled = false;
      loginSpinner.classList.add('hidden');
      loginBtnText.textContent = 'เข้าสู่ระบบหลังบ้าน';
    }
  }

  async function handleLogout() {
    try {
      await fetch(API_URL, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' }),
      });
    } catch {
      // ignore
    }
    state.records = [];
    showLoginView();
  }

  async function loadAdminData(showNotify) {
    refreshBtn.disabled = true;
    lastSyncText.textContent = 'กำลังโหลดข้อมูลจาก Google Sheet...';

    try {
      const res = await fetch(`${API_URL}?action=list`, { credentials: 'same-origin' });
      if (res.status === 401) {
        showLoginView();
        return;
      }
      const json = await res.json();
      if (!res.ok || json.status !== 'success') {
        throw new Error(json.message || 'ไม่สามารถโหลดข้อมูลได้');
      }

      const payload = json.data || {};
      state.records = Array.isArray(payload.records) ? payload.records : [];
      state.settings = payload.settings || { surveyOpen: true, closedMessage: '' };
      state.sheetUrl = payload.sheetUrl || '';

      updateYearFilterOptions();
      updateSettingsUI();
      navRecordCount.textContent = String(state.records.length);
      lastSyncText.textContent = `อัปเดตล่าสุด: ${new Date().toLocaleTimeString('th-TH')} • ข้อมูลทั้งหมด ${state.records.length.toLocaleString('th-TH')} รายการ`;

      renderDashboard();
      renderRecordsTable();

      if (showNotify) {
        showToast('รีเฟรชข้อมูลล่าสุดเรียบร้อยแล้ว', 'success');
      }
    } catch (err) {
      lastSyncText.textContent = 'โหลดข้อมูลไม่สำเร็จ';
      showToast(err.message || 'เกิดข้อผิดพลาดในการโหลดข้อมูล', 'error');
    } finally {
      refreshBtn.disabled = false;
    }
  }

  function updateYearFilterOptions() {
    const years = Array.from(
      new Set(state.records.map((r) => (r.organization && r.organization.academicYear) || '').filter(Boolean))
    ).sort();

    [filterYear, dashFilterYear].forEach((sel) => {
      const current = sel.value;
      sel.innerHTML = '<option value="">ทั้งหมด</option>';
      years.forEach((y) => {
        const opt = document.createElement('option');
        opt.value = y;
        opt.textContent = y;
        sel.appendChild(opt);
      });
      if (years.includes(current)) {
        sel.value = current;
      }
    });
  }

  function updateSettingsUI() {
    const isOpen = state.settings.surveyOpen !== false;
    settingSurveyOpen.checked = isOpen;
    settingSurveyOpenLabel.textContent = isOpen
      ? 'เปิดรับข้อมูลแบบสำรวจตามปกติ'
      : 'ปิดรับข้อมูลแบบสำรวจชั่วคราว';
    settingClosedMessage.value = state.settings.closedMessage || '';

    sidebarSurveyStatus.innerHTML = `
      <span class="dot ${isOpen ? 'open' : 'closed'}"></span>
      <span>${isOpen ? 'เปิดรับแบบสำรวจ' : 'ปิดรับแบบสำรวจ'}</span>
    `;

    if (state.sheetUrl) {
      toolOpenSheetLink.href = state.sheetUrl;
      toolOpenSheetLink.classList.remove('hidden');
    } else {
      toolOpenSheetLink.classList.add('hidden');
    }
  }

  function renderDashboard() {
    const yFilter = dashFilterYear.value;
    const pFilter = dashFilterProvince.value;

    const list = state.records.filter((r) => {
      if (yFilter && r.organization.academicYear !== yFilter) return false;
      if (pFilter && r.organization.province !== pFilter) return false;
      return true;
    });

    const totalSubmissions = list.length;
    let totalStudents = 0;
    let male = 0;
    let female = 0;
    const provinceMap = new Map();
    const disabilityTotals = {};
    DISABILITY_TYPES.forEach((d) => {
      disabilityTotals[d.key] = 0;
    });

    list.forEach((r) => {
      totalStudents += Number(r.totalStudents) || 0;
      male += Number(r.summaryGender && r.summaryGender.male) || 0;
      female += Number(r.summaryGender && r.summaryGender.female) || 0;

      DISABILITY_TYPES.forEach((d) => {
        disabilityTotals[d.key] += Number(r.summaryCounts && r.summaryCounts[d.key]) || 0;
      });

      const prov = (r.organization && r.organization.province) || 'ไม่ระบุจังหวัด';
      if (!provinceMap.has(prov)) {
        provinceMap.set(prov, { province: prov, schools: 0, students: 0 });
      }
      const entry = provinceMap.get(prov);
      entry.schools += 1;
      entry.students += Number(r.totalStudents) || 0;
    });

    kpiSubmissions.textContent = totalSubmissions.toLocaleString('th-TH');
    kpiTotalStudents.textContent = totalStudents.toLocaleString('th-TH');
    kpiGenderRatio.textContent = `${male.toLocaleString('th-TH')} / ${female.toLocaleString('th-TH')}`;
    const genderSum = male + female;
    const malePct = genderSum > 0 ? Math.round((male / genderSum) * 100) : 0;
    const femalePct = genderSum > 0 ? 100 - malePct : 0;
    kpiGenderPct.textContent = `ชาย ${malePct}% • หญิง ${femalePct}%`;
    kpiProvinces.textContent = String(provinceMap.size);

    renderCharts(disabilityTotals, male, female);
    renderProvinceBreakdown(provinceMap);
    renderRecentList(list.slice(0, 5));
  }

  function renderCharts(disabilityTotals, male, female) {
    if (typeof window.Chart === 'undefined') return;

    const barCtx = document.getElementById('disabilityBarChart').getContext('2d');
    const barLabels = DISABILITY_TYPES.map((d) => d.short);
    const barValues = DISABILITY_TYPES.map((d) => disabilityTotals[d.key] || 0);

    if (state.barChart) state.barChart.destroy();
    state.barChart = new window.Chart(barCtx, {
      type: 'bar',
      data: {
        labels: barLabels,
        datasets: [
          {
            label: 'จำนวนผู้เรียน (คน)',
            data: barValues,
            backgroundColor: [
              '#1e3a8a', '#2563eb', '#0f766e', '#0891b2', '#4f46e5', '#d97706', '#059669',
            ],
            borderRadius: 8,
            maxBarThickness: 44,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0 },
          },
        },
      },
    });

    const genderCtx = document.getElementById('genderDoughnutChart').getContext('2d');
    if (state.genderChart) state.genderChart.destroy();
    state.genderChart = new window.Chart(genderCtx, {
      type: 'doughnut',
      data: {
        labels: ['ผู้เรียนชาย', 'ผู้เรียนหญิง'],
        datasets: [
          {
            data: male + female > 0 ? [male, female] : [0, 0],
            backgroundColor: ['#2563eb', '#14b8a6'],
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
        },
      },
    });
  }

  function renderProvinceBreakdown(provinceMap) {
    const sorted = Array.from(provinceMap.values()).sort((a, b) => b.students - a.students);
    if (sorted.length === 0) {
      provinceBreakdownBody.innerHTML =
        '<tr><td colspan="4" class="empty-cell">ยังไม่มีข้อมูลการสำรวจ</td></tr>';
      return;
    }

    provinceBreakdownBody.innerHTML = sorted
      .map(
        (item, idx) => `
        <tr>
          <td>${idx + 1}</td>
          <td><strong>${escapeHtml(item.province)}</strong></td>
          <td class="text-right">${item.schools.toLocaleString('th-TH')}</td>
          <td class="text-right"><strong>${item.students.toLocaleString('th-TH')}</strong></td>
        </tr>
      `
      )
      .join('');
  }

  function renderRecentList(items) {
    if (items.length === 0) {
      recentList.innerHTML = '<div class="empty-cell">ยังไม่มีรายการบันทึกข้อมูล</div>';
      return;
    }

    recentList.innerHTML = items
      .map(
        (r) => `
        <div class="recent-item">
          <div>
            <strong>${escapeHtml(r.organization.schoolName)}</strong>
            <small>${escapeHtml(r.organization.province)} • ${escapeHtml(r.refId)} • ${escapeHtml(r.timestamp)}</small>
          </div>
          <span class="recent-badge">${Number(r.totalStudents || 0).toLocaleString('th-TH')} คน</span>
        </div>
      `
      )
      .join('');
  }

  function getFilteredRecords() {
    const q = searchInput.value.trim().toLowerCase();
    const prov = filterProvince.value;
    const yr = filterYear.value;
    const sort = sortBy.value;

    const filtered = state.records.filter((r) => {
      if (prov && r.organization.province !== prov) return false;
      if (yr && r.organization.academicYear !== yr) return false;
      if (q) {
        const hay = [
          r.refId,
          r.organization.schoolName,
          r.organization.province,
          r.organization.academicYear,
          r.headOfSpecialEd.fullName,
          r.headOfSpecialEd.phone,
          r.officer.fullName,
          r.officer.phone,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sort === 'oldest') {
      filtered.reverse();
    } else if (sort === 'students_desc') {
      filtered.sort((a, b) => (b.totalStudents || 0) - (a.totalStudents || 0));
    } else if (sort === 'students_asc') {
      filtered.sort((a, b) => (a.totalStudents || 0) - (b.totalStudents || 0));
    } else if (sort === 'school_asc') {
      filtered.sort((a, b) =>
        (a.organization.schoolName || '').localeCompare(b.organization.schoolName || '', 'th')
      );
    }

    return filtered;
  }

  function renderRecordsTable() {
    const list = getFilteredRecords();
    filteredCountEl.textContent = list.length.toLocaleString('th-TH');
    totalCountEl.textContent = state.records.length.toLocaleString('th-TH');

    if (list.length === 0) {
      recordsTableBody.innerHTML =
        '<tr><td colspan="7" class="empty-cell">ไม่พบข้อมูลตามเงื่อนไขที่ค้นหา</td></tr>';
      return;
    }

    recordsTableBody.innerHTML = list
      .map(
        (r) => `
        <tr>
          <td>
            <span class="cell-main">${escapeHtml(r.refId)}</span>
            <span class="cell-sub">${escapeHtml(r.timestamp)}</span>
          </td>
          <td>
            <span class="cell-main">${escapeHtml(r.organization.schoolName)}</span>
          </td>
          <td>
            <span class="cell-main">${escapeHtml(r.organization.province)}</span>
            <span class="cell-sub">${escapeHtml(r.organization.academicYear)}</span>
          </td>
          <td class="text-right">
            <span class="cell-main">${Number(r.totalStudents || 0).toLocaleString('th-TH')} คน</span>
            <span class="cell-sub">ช ${r.summaryGender.male || 0} / ญ ${r.summaryGender.female || 0}</span>
          </td>
          <td>
            <span class="cell-main">${escapeHtml(r.headOfSpecialEd.fullName)}</span>
            <a class="phone-link" href="tel:${escapeHtml(cleanDigits(r.headOfSpecialEd.phone))}">${escapeHtml(r.headOfSpecialEd.phone)}</a>
          </td>
          <td>
            <span class="cell-main">${escapeHtml(r.officer.fullName)}</span>
            <a class="phone-link" href="tel:${escapeHtml(cleanDigits(r.officer.phone))}">${escapeHtml(r.officer.phone)}</a>
          </td>
          <td class="text-center">
            <div class="action-btns">
              <button type="button" class="btn-chip" data-action="view" data-ref="${escapeHtml(r.refId)}">ดู</button>
              <button type="button" class="btn-chip edit" data-action="edit" data-ref="${escapeHtml(r.refId)}">แก้ไข</button>
              <button type="button" class="btn-chip delete" data-action="delete" data-ref="${escapeHtml(r.refId)}">ลบ</button>
            </div>
          </td>
        </tr>
      `
      )
      .join('');

    recordsTableBody.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ref = btn.dataset.ref;
        const rec = state.records.find((x) => x.refId === ref);
        if (!rec) return;
        if (btn.dataset.action === 'view') openViewModal(rec);
        else if (btn.dataset.action === 'edit') openEditModal(rec);
        else if (btn.dataset.action === 'delete') openDeleteModal(rec);
      });
    });
  }

  function openViewModal(rec) {
    state.viewingRefId = rec.refId;
    viewModalTitle.textContent = rec.organization.schoolName;
    viewModalSub.textContent = `รหัสอ้างอิง ${rec.refId} • บันทึกเมื่อ ${rec.timestamp}`;

    const disabilityRows = DISABILITY_TYPES.map(
      (d) => `
      <tr>
        <td>${escapeHtml(d.label)}</td>
        <td class="text-right"><strong>${Number(rec.summaryCounts[d.key] || 0).toLocaleString('th-TH')}</strong> คน</td>
      </tr>
    `
    ).join('');

    viewModalBody.innerHTML = `
      <div class="detail-grid">
        <div class="detail-box">
          <h4>ข้อมูลหน่วยงานและยอดรวม</h4>
          <div class="detail-line"><span>จังหวัด:</span> <strong>${escapeHtml(rec.organization.province)}</strong></div>
          <div class="detail-line"><span>ปีการศึกษา:</span> <strong>${escapeHtml(rec.organization.academicYear)}</strong></div>
          <div class="detail-line"><span>ผู้เรียนพิการรวม:</span> <strong>${Number(rec.totalStudents || 0).toLocaleString('th-TH')} คน</strong> (ชาย ${rec.summaryGender.male || 0} / หญิง ${rec.summaryGender.female || 0})</div>
        </div>
        <div class="detail-box">
          <h4>ผู้ประสานงาน</h4>
          <div class="detail-line"><span>หัวหน้าฯ:</span> <strong>${escapeHtml(rec.headOfSpecialEd.fullName)}</strong></div>
          <div class="detail-line"><span>โทรหัวหน้าฯ:</span> <a class="phone-link" href="tel:${escapeHtml(cleanDigits(rec.headOfSpecialEd.phone))}">${escapeHtml(rec.headOfSpecialEd.phone)}</a> ${rec.headOfSpecialEd.contactExtra ? `(${escapeHtml(rec.headOfSpecialEd.contactExtra)})` : ''}</div>
          <div class="detail-line"><span>เจ้าหน้าที่:</span> <strong>${escapeHtml(rec.officer.fullName)}</strong></div>
          <div class="detail-line"><span>โทรเจ้าหน้าที่:</span> <a class="phone-link" href="tel:${escapeHtml(cleanDigits(rec.officer.phone))}">${escapeHtml(rec.officer.phone)}</a> ${rec.officer.contactExtra ? `(${escapeHtml(rec.officer.contactExtra)})` : ''}</div>
        </div>
      </div>

      <table class="data-table compact-table">
        <thead>
          <tr>
            <th>ประเภทความพิการ 7 ประเภท (ตาม พม.)</th>
            <th class="text-right">จำนวน</th>
          </tr>
        </thead>
        <tbody>${disabilityRows}</tbody>
      </table>
    `;

    viewModal.classList.remove('hidden');
  }

  function openEditModal(rec) {
    editFormError.classList.add('hidden');
    state.editingRefId = rec ? rec.refId : null;

    if (rec) {
      editModalTitle.textContent = 'แก้ไขข้อมูลสำรวจ';
      editModalSub.textContent = `รหัสอ้างอิง ${rec.refId}`;
      saveEditBtnText.textContent = 'บันทึกการเปลี่ยนแปลง';
      editRefId.value = rec.refId;
      editSchoolName.value = rec.organization.schoolName || '';
      editProvince.value = rec.organization.province || '';

      const parsedTerm = parseAcademicYear(rec.organization.academicYear);
      editAcademicYear.value = parsedTerm.year;
      editSemester.value = parsedTerm.semester;

      editMale.value = rec.summaryGender.male || 0;
      editFemale.value = rec.summaryGender.female || 0;
      DISABILITY_TYPES.forEach((d) => {
        const inp = document.getElementById(`edit_d_${d.key}`);
        if (inp) inp.value = rec.summaryCounts[d.key] || 0;
      });

      editHeadName.value = rec.headOfSpecialEd.fullName || '';
      editHeadPos.value =
        rec.headOfSpecialEd.position || 'หัวหน้ากลุ่มการศึกษาพิเศษและความเสมอภาคทางการศึกษา';
      editHeadPhone.value = formatThaiPhoneInput(rec.headOfSpecialEd.phone || '');
      editHeadExtra.value = rec.headOfSpecialEd.contactExtra || '';

      editOfficerName.value = rec.officer.fullName || '';
      editOfficerPos.value = rec.officer.position || '';
      editOfficerPhone.value = formatThaiPhoneInput(rec.officer.phone || '');
      editOfficerExtra.value = rec.officer.contactExtra || '';
    } else {
      editModalTitle.textContent = 'เพิ่มข้อมูลสำรวจใหม่ (Admin)';
      editModalSub.textContent = 'บันทึกข้อมูลเข้าสู่ฐานข้อมูล Google Sheet โดยตรง';
      saveEditBtnText.textContent = 'บันทึกข้อมูลใหม่';
      editForm.reset();
      editRefId.value = '';
      editAcademicYear.value = '2569';
      editSemester.value = 'ภาคเรียนที่ 2';
      editHeadPos.value = 'หัวหน้ากลุ่มการศึกษาพิเศษและความเสมอภาคทางการศึกษา';
      DISABILITY_TYPES.forEach((d) => {
        const inp = document.getElementById(`edit_d_${d.key}`);
        if (inp) inp.value = 0;
      });
    }

    updateEditTotal();
    editModal.classList.remove('hidden');
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    editFormError.classList.add('hidden');

    const summaryCounts = {};
    let total = 0;
    DISABILITY_TYPES.forEach((d) => {
      const val = Math.max(0, parseInt(document.getElementById(`edit_d_${d.key}`).value, 10) || 0);
      summaryCounts[d.key] = val;
      total += val;
    });

    if (!editSchoolName.value.trim()) {
      return showEditError('กรุณาระบุชื่อสถานศึกษา / หน่วยงาน');
    }
    if (!editProvince.value) {
      return showEditError('กรุณาเลือกจังหวัด');
    }
    if (total <= 0) {
      return showEditError('กรุณาระบุจำนวนผู้เรียนพิการอย่างน้อย 1 คน');
    }
    if (!editHeadName.value.trim() || !isValidThaiPhone(editHeadPhone.value)) {
      return showEditError('กรุณากรอกชื่อและเบอร์โทรหัวหน้าการศึกษาพิเศษฯ ให้ถูกต้อง (9-10 หลัก ขึ้นต้นด้วย 0)');
    }
    if (!editOfficerName.value.trim() || !isValidThaiPhone(editOfficerPhone.value)) {
      return showEditError('กรุณากรอกชื่อและเบอร์โทรเจ้าหน้าที่ให้ถูกต้อง (9-10 หลัก ขึ้นต้นด้วย 0)');
    }

    const isUpdate = Boolean(state.editingRefId);
    const payload = {
      action: isUpdate ? 'update' : 'create',
      refId: state.editingRefId || undefined,
      organization: {
        schoolName: editSchoolName.value.trim(),
        province: editProvince.value,
        academicYear: `ปีการศึกษา ${editAcademicYear.value} ${editSemester.value}`,
      },
      summaryCounts,
      summaryGender: {
        male: Math.max(0, parseInt(editMale.value, 10) || 0),
        female: Math.max(0, parseInt(editFemale.value, 10) || 0),
      },
      headOfSpecialEd: {
        fullName: editHeadName.value.trim(),
        position: editHeadPos.value.trim(),
        phone: editHeadPhone.value.trim(),
        contactExtra: editHeadExtra.value.trim(),
      },
      officer: {
        fullName: editOfficerName.value.trim(),
        position: editOfficerPos.value.trim(),
        phone: editOfficerPhone.value.trim(),
        contactExtra: editOfficerExtra.value.trim(),
      },
      notes: '',
    };

    saveEditBtn.disabled = true;
    editSpinner.classList.remove('hidden');

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        closeModal('editModal');
        showLoginView();
        return;
      }
      const json = await res.json();
      if (!res.ok || json.status !== 'success') {
        throw new Error(json.message || 'ไม่สามารถบันทึกข้อมูลได้');
      }

      closeModal('editModal');
      showToast(json.message || 'บันทึกข้อมูลสำเร็จ', 'success');
      await loadAdminData(false);
    } catch (err) {
      showEditError(err.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล');
    } finally {
      saveEditBtn.disabled = false;
      editSpinner.classList.add('hidden');
    }
  }

  function showEditError(msg) {
    editFormError.textContent = msg;
    editFormError.classList.remove('hidden');
  }

  function openDeleteModal(rec) {
    state.deletingRefId = rec.refId;
    deleteModalDesc.textContent = `ต้องการลบข้อมูล "${rec.organization.schoolName}" (รหัส ${rec.refId}) ออกจาก Google Sheet ใช่หรือไม่? การลบไม่สามารถกู้คืนได้`;
    deleteModal.classList.remove('hidden');
  }

  async function handleConfirmDelete() {
    if (!state.deletingRefId) return;
    confirmDeleteBtn.disabled = true;
    confirmDeleteBtn.textContent = 'กำลังลบ...';

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete',
          refId: state.deletingRefId,
        }),
      });
      if (res.status === 401) {
        closeModal('deleteModal');
        showLoginView();
        return;
      }
      const json = await res.json();
      if (!res.ok || json.status !== 'success') {
        throw new Error(json.message || 'ไม่สามารถลบข้อมูลได้');
      }

      closeModal('deleteModal');
      showToast(json.message || 'ลบข้อมูลเรียบร้อยแล้ว', 'success');
      await loadAdminData(false);
    } catch (err) {
      showToast(err.message || 'เกิดข้อผิดพลาดในการลบข้อมูล', 'error');
    } finally {
      confirmDeleteBtn.disabled = false;
      confirmDeleteBtn.textContent = 'ยืนยันการลบ';
      state.deletingRefId = null;
    }
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    saveSettingsBtn.disabled = true;
    saveSettingsBtn.textContent = 'กำลังบันทึก...';

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_settings',
          surveyOpen: settingSurveyOpen.checked,
          closedMessage: settingClosedMessage.value.trim(),
        }),
      });
      if (res.status === 401) {
        showLoginView();
        return;
      }
      const json = await res.json();
      if (!res.ok || json.status !== 'success') {
        throw new Error(json.message || 'ไม่สามารถบันทึกการตั้งค่าได้');
      }

      state.settings = json.settings || state.settings;
      updateSettingsUI();
      showToast(json.message || 'บันทึกการตั้งค่าแล้ว', 'success');
    } catch (err) {
      showToast(err.message || 'เกิดข้อผิดพลาดในการบันทึกการตั้งค่า', 'error');
    } finally {
      saveSettingsBtn.disabled = false;
      saveSettingsBtn.textContent = 'บันทึกการตั้งค่าสถานะ';
    }
  }

  async function handleRepairSheets() {
    if (!window.confirm('ต้องการจัดรูปแบบหัวตารางและสูตรในชีต "สรุปภาพรวม" ใหม่ใช่หรือไม่? (ข้อมูลเดิมจะไม่ถูกลบ)')) {
      return;
    }
    toolRepairSheetBtn.disabled = true;

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'repair_sheets' }),
      });
      const json = await res.json();
      if (!res.ok || json.status !== 'success') {
        throw new Error(json.message || 'ดำเนินการไม่สำเร็จ');
      }
      showToast(json.message || 'จัดรูปแบบชีตเรียบร้อยแล้ว', 'success');
    } catch (err) {
      showToast(err.message || 'เกิดข้อผิดพลาด', 'error');
    } finally {
      toolRepairSheetBtn.disabled = false;
    }
  }

  function exportCsv(records, filenamePrefix) {
    if (!records || records.length === 0) {
      showToast('ไม่มีข้อมูลสำหรับส่งออก', 'error');
      return;
    }

    const headers = [
      'รหัสอ้างอิง',
      'วันเวลาที่บันทึก',
      'ชื่อสถานศึกษา/หน่วยงาน',
      'จังหวัด',
      'ปีการศึกษา',
      'จำนวนผู้เรียนพิการรวม',
      'ชาย',
      'หญิง',
      ...DISABILITY_TYPES.map((d) => d.label),
      'ชื่อหัวหน้าการศึกษาพิเศษฯ',
      'ตำแหน่งหัวหน้าฯ',
      'เบอร์โทรหัวหน้าฯ',
      'อีเมล/LINE หัวหน้าฯ',
      'ชื่อเจ้าหน้าที่',
      'ตำแหน่งเจ้าหน้าที่',
      'เบอร์โทรเจ้าหน้าที่',
      'อีเมล/LINE เจ้าหน้าที่',
    ];

    const rows = records.map((r) => [
      r.refId,
      r.timestamp,
      r.organization.schoolName,
      r.organization.province,
      r.organization.academicYear,
      r.totalStudents,
      r.summaryGender.male,
      r.summaryGender.female,
      ...DISABILITY_TYPES.map((d) => r.summaryCounts[d.key] || 0),
      r.headOfSpecialEd.fullName,
      r.headOfSpecialEd.position,
      r.headOfSpecialEd.phone,
      r.headOfSpecialEd.contactExtra,
      r.officer.fullName,
      r.officer.position,
      r.officer.phone,
      r.officer.contactExtra,
    ]);

    const csvCell = (val) => `"${String(val == null ? '' : val).replace(/"/g, '""')}"`;
    const csvContent =
      '\uFEFF' + [headers.map(csvCell).join(','), ...rows.map((row) => row.map(csvCell).join(','))].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `${filenamePrefix}-${dateStamp}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`ส่งออกไฟล์ CSV (${records.length} รายการ) สำเร็จ`, 'success');
  }

  function closeModal(id) {
    document.getElementById(id).classList.add('hidden');
  }

  function parseAcademicYear(str) {
    const text = String(str || '');
    const yearMatch = text.match(/25\d{2}/);
    const semMatch = text.match(/ภาคเรียนที่\s*[12]|ภาคฤดูร้อน/);
    return {
      year: yearMatch ? yearMatch[0] : '2569',
      semester: semMatch ? semMatch[0].replace(/\s+/g, ' ') : 'ภาคเรียนที่ 2',
    };
  }

  function formatThaiPhoneInput(raw) {
    const digits = cleanDigits(raw).slice(0, 10);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
    if (digits.length === 9 && /^0[2-7]/.test(digits)) {
      return `${digits.slice(0, 2)}-${digits.slice(2, 5)}-${digits.slice(5)}`;
    }
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }

  function cleanDigits(val) {
    return String(val || '').replace(/\D/g, '');
  }

  function isValidThaiPhone(phone) {
    return /^0\d{8,9}$/.test(cleanDigits(phone));
  }

  function showToast(message, type = 'success') {
    toastBanner.textContent = message;
    toastBanner.className = `toast ${type}`;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastBanner.classList.add('hidden');
    }, 3600);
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
