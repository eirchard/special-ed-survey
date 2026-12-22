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
    logs: [],
    admins: [],
    currentUser: null,
    settings: { surveyOpen: true, closedMessage: '', announcement: '' },
    sheetUrl: '',
    activeTab: 'dashboard',
    selectedRefs: new Set(),
    currentPage: 1,
    pageSize: 25,
    editingRefId: null,
    viewingRefId: null,
    deleteTarget: null, // { type: 'record'|'bulk'|'admin', value }
    editingAdminUsername: null,
    barChart: null,
    genderChart: null,
  };

  // DOM References
  const loginView = document.getElementById('loginView');
  const adminApp = document.getElementById('adminApp');
  const loginForm = document.getElementById('loginForm');
  const loginUsername = document.getElementById('loginUsername');
  const loginPassword = document.getElementById('loginPassword');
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
  const navUsersBtn = document.getElementById('navUsersBtn');
  const sidebarSurveyStatus = document.getElementById('sidebarSurveyStatus');
  const pageTitle = document.getElementById('pageTitle');
  const lastSyncText = document.getElementById('lastSyncText');
  const toastBanner = document.getElementById('toastBanner');

  const topbarProfileBtn = document.getElementById('topbarProfileBtn');
  const topbarAvatar = document.getElementById('topbarAvatar');
  const topbarUserName = document.getElementById('topbarUserName');
  const topbarUserRole = document.getElementById('topbarUserRole');

  const refreshBtn = document.getElementById('refreshBtn');
  const topExportBtn = document.getElementById('topExportBtn');
  const topAddBtn = document.getElementById('topAddBtn');
  const logoutBtn = document.getElementById('logoutBtn');

  // Dashboard
  const welcomeHeading = document.getElementById('welcomeHeading');
  const welcomeAddBtn = document.getElementById('welcomeAddBtn');
  const welcomeProfileBtn = document.getElementById('welcomeProfileBtn');
  const dashFilterYear = document.getElementById('dashFilterYear');
  const dashFilterProvince = document.getElementById('dashFilterProvince');
  const dashResetFilterBtn = document.getElementById('dashResetFilterBtn');
  const dashPrintBtn = document.getElementById('dashPrintBtn');
  const kpiSubmissions = document.getElementById('kpiSubmissions');
  const kpiTotalStudents = document.getElementById('kpiTotalStudents');
  const kpiGenderRatio = document.getElementById('kpiGenderRatio');
  const kpiGenderPct = document.getElementById('kpiGenderPct');
  const kpiProvinces = document.getElementById('kpiProvinces');
  const genderEmptyState = document.getElementById('genderEmptyState');
  const provinceBreakdownBody = document.getElementById('provinceBreakdownBody');
  const recentList = document.getElementById('recentList');
  const viewAllRecordsLink = document.getElementById('viewAllRecordsLink');

  // Records
  const searchInput = document.getElementById('searchInput');
  const filterProvince = document.getElementById('filterProvince');
  const filterYear = document.getElementById('filterYear');
  const sortBy = document.getElementById('sortBy');
  const pageSizeSelect = document.getElementById('pageSizeSelect');
  const clearFiltersBtn = document.getElementById('clearFiltersBtn');
  const exportFilteredBtn = document.getElementById('exportFilteredBtn');
  const filteredCountEl = document.getElementById('filteredCount');
  const totalCountEl = document.getElementById('totalCount');
  const selectAllCheckbox = document.getElementById('selectAllCheckbox');
  const bulkActionBar = document.getElementById('bulkActionBar');
  const bulkSelectedCount = document.getElementById('bulkSelectedCount');
  const bulkExportBtn = document.getElementById('bulkExportBtn');
  const bulkDeleteBtn = document.getElementById('bulkDeleteBtn');
  const bulkClearBtn = document.getElementById('bulkClearBtn');
  const recordsTableBody = document.getElementById('recordsTableBody');
  const paginationBar = document.getElementById('paginationBar');

  // Directory
  const dirSearchInput = document.getElementById('dirSearchInput');
  const dirProvinceFilter = document.getElementById('dirProvinceFilter');
  const dirRoleFilter = document.getElementById('dirRoleFilter');
  const dirCount = document.getElementById('dirCount');
  const exportDirectoryBtn = document.getElementById('exportDirectoryBtn');
  const directoryTableBody = document.getElementById('directoryTableBody');

  // Reports
  const repExportCsvBtn = document.getElementById('repExportCsvBtn');
  const repExportDirBtn = document.getElementById('repExportDirBtn');
  const repExportJsonBtn = document.getElementById('repExportJsonBtn');
  const repPrintBtn = document.getElementById('repPrintBtn');
  const reportDisabilityBody = document.getElementById('reportDisabilityBody');

  // Logs
  const logSearchInput = document.getElementById('logSearchInput');
  const logTypeFilter = document.getElementById('logTypeFilter');
  const logsTableBody = document.getElementById('logsTableBody');

  // Admin Users
  const addAdminUserBtn = document.getElementById('addAdminUserBtn');
  const adminUsersTableBody = document.getElementById('adminUsersTableBody');
  const adminUserModal = document.getElementById('adminUserModal');
  const adminUserModalTitle = document.getElementById('adminUserModalTitle');
  const adminUserForm = document.getElementById('adminUserForm');
  const auUsername = document.getElementById('auUsername');
  const auFullName = document.getElementById('auFullName');
  const auPosition = document.getElementById('auPosition');
  const auDepartment = document.getElementById('auDepartment');
  const auEmail = document.getElementById('auEmail');
  const auPhone = document.getElementById('auPhone');
  const auRole = document.getElementById('auRole');
  const auStatusGroup = document.getElementById('auStatusGroup');
  const auStatus = document.getElementById('auStatus');
  const auPasswordLabel = document.getElementById('auPasswordLabel');
  const auPassword = document.getElementById('auPassword');
  const adminUserError = document.getElementById('adminUserError');
  const saveAdminUserBtn = document.getElementById('saveAdminUserBtn');

  // Profile & Password
  const profileAvatarLg = document.getElementById('profileAvatarLg');
  const profileDisplayName = document.getElementById('profileDisplayName');
  const profileRoleBadge = document.getElementById('profileRoleBadge');
  const profileUsernameText = document.getElementById('profileUsernameText');
  const profileLastLoginText = document.getElementById('profileLastLoginText');
  const profileForm = document.getElementById('profileForm');
  const profFullName = document.getElementById('profFullName');
  const profPosition = document.getElementById('profPosition');
  const profDepartment = document.getElementById('profDepartment');
  const profPhone = document.getElementById('profPhone');
  const profEmail = document.getElementById('profEmail');
  const profileError = document.getElementById('profileError');
  const saveProfileBtn = document.getElementById('saveProfileBtn');

  const changePasswordForm = document.getElementById('changePasswordForm');
  const currentPassword = document.getElementById('currentPassword');
  const newPassword = document.getElementById('newPassword');
  const confirmNewPassword = document.getElementById('confirmNewPassword');
  const passwordStrengthBar = document.getElementById('passwordStrengthBar');
  const passwordStrengthText = document.getElementById('passwordStrengthText');
  const passwordError = document.getElementById('passwordError');
  const savePasswordBtn = document.getElementById('savePasswordBtn');

  // Settings
  const settingsForm = document.getElementById('settingsForm');
  const settingSurveyOpen = document.getElementById('settingSurveyOpen');
  const settingSurveyOpenLabel = document.getElementById('settingSurveyOpenLabel');
  const settingAnnouncement = document.getElementById('settingAnnouncement');
  const settingClosedMessage = document.getElementById('settingClosedMessage');
  const saveSettingsBtn = document.getElementById('saveSettingsBtn');
  const toolOpenSheetLink = document.getElementById('toolOpenSheetLink');
  const toolRepairSheetBtn = document.getElementById('toolRepairSheetBtn');
  const toolBackupJsonBtn = document.getElementById('toolBackupJsonBtn');

  // Record Modals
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
  const deleteModalTitle = document.getElementById('deleteModalTitle');
  const deleteModalDesc = document.getElementById('deleteModalDesc');
  const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

  let toastTimer = null;

  function showLoading(title, text) {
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

  function closeLoading() {
    if (typeof window.Swal !== 'undefined' && window.Swal.isVisible()) {
      window.Swal.close();
    }
  }

  function showSwalAlert(icon, title, text) {
    if (typeof window.Swal === 'undefined') {
      showToast(text || title, icon === 'error' ? 'error' : 'success');
      return Promise.resolve();
    }
    return window.Swal.fire({
      icon,
      title,
      text,
      confirmButtonColor: '#1e3a8a',
      confirmButtonText: 'ตกลง',
    });
  }

  async function showSwalConfirm(title, text, confirmText = 'ยืนยัน', isDanger = false) {
    if (typeof window.Swal === 'undefined') return window.confirm(text || title);
    const res = await window.Swal.fire({
      title,
      text,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: isDanger ? '#dc2626' : '#1e3a8a',
      cancelButtonColor: '#64748b',
      confirmButtonText: confirmText,
      cancelButtonText: 'ยกเลิก',
    });
    return res.isConfirmed;
  }

  function init() {
    populateProvinceSelects();
    renderEditDisabilityFields();
    bindEvents();
    checkSession();
  }

  function populateProvinceSelects() {
    [editProvince, filterProvince, dashFilterProvince, dirProvinceFilter].forEach((sel) => {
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
    // Password show/hide toggles
    document.querySelectorAll('[data-toggle-pass]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const inp = document.getElementById(btn.dataset.togglePass);
        if (!inp) return;
        const isPass = inp.type === 'password';
        inp.type = isPass ? 'text' : 'password';
        btn.textContent = isPass ? 'ซ่อน' : 'แสดง';
      });
    });

    loginForm.addEventListener('submit', handleLogin);
    logoutBtn.addEventListener('click', handleLogout);
    refreshBtn.addEventListener('click', () => loadAdminData(true));
    topExportBtn.addEventListener('click', () => exportRecordsCsv(state.records, 'special-ed-all'));
    topAddBtn.addEventListener('click', () => openEditModal(null));
    topbarProfileBtn.addEventListener('click', () => switchTab('profile'));

    welcomeAddBtn.addEventListener('click', () => openEditModal(null));
    welcomeProfileBtn.addEventListener('click', () => switchTab('profile'));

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

    // Dashboard
    dashFilterYear.addEventListener('change', renderDashboard);
    dashFilterProvince.addEventListener('change', renderDashboard);
    dashResetFilterBtn.addEventListener('click', () => {
      dashFilterYear.value = '';
      dashFilterProvince.value = '';
      renderDashboard();
    });
    dashPrintBtn.addEventListener('click', () => window.print());
    viewAllRecordsLink.addEventListener('click', () => switchTab('records'));

    // Records
    searchInput.addEventListener('input', () => { state.currentPage = 1; renderRecordsTable(); });
    filterProvince.addEventListener('change', () => { state.currentPage = 1; renderRecordsTable(); });
    filterYear.addEventListener('change', () => { state.currentPage = 1; renderRecordsTable(); });
    sortBy.addEventListener('change', () => { state.currentPage = 1; renderRecordsTable(); });
    pageSizeSelect.addEventListener('change', () => {
      state.pageSize = parseInt(pageSizeSelect.value, 10) || 25;
      state.currentPage = 1;
      renderRecordsTable();
    });
    clearFiltersBtn.addEventListener('click', () => {
      searchInput.value = '';
      filterProvince.value = '';
      filterYear.value = '';
      sortBy.value = 'newest';
      state.currentPage = 1;
      renderRecordsTable();
    });
    exportFilteredBtn.addEventListener('click', () => exportRecordsCsv(getFilteredRecords(), 'special-ed-filtered'));

    selectAllCheckbox.addEventListener('change', () => {
      const checkboxes = recordsTableBody.querySelectorAll('input[data-row-select]');
      checkboxes.forEach((cb) => {
        cb.checked = selectAllCheckbox.checked;
        if (cb.checked) state.selectedRefs.add(cb.dataset.rowSelect);
        else state.selectedRefs.delete(cb.dataset.rowSelect);
      });
      updateBulkBar();
    });

    bulkClearBtn.addEventListener('click', () => {
      state.selectedRefs.clear();
      renderRecordsTable();
    });
    bulkExportBtn.addEventListener('click', () => {
      const selected = state.records.filter((r) => state.selectedRefs.has(r.refId));
      exportRecordsCsv(selected, 'special-ed-selected');
    });
    bulkDeleteBtn.addEventListener('click', () => {
      if (state.selectedRefs.size === 0) return;
      openDeleteConfirm(
        'bulk',
        Array.from(state.selectedRefs),
        'ยืนยันการลบหลายรายการ',
        `ต้องการลบข้อมูลที่เลือกทั้งหมด ${state.selectedRefs.size} รายการออกจาก Google Sheet ใช่หรือไม่? การลบไม่สามารถกู้คืนได้`
      );
    });

    // Directory
    dirSearchInput.addEventListener('input', renderDirectory);
    dirProvinceFilter.addEventListener('change', renderDirectory);
    dirRoleFilter.addEventListener('change', renderDirectory);
    exportDirectoryBtn.addEventListener('click', exportDirectoryCsv);

    // Reports
    repExportCsvBtn.addEventListener('click', () => exportRecordsCsv(state.records, 'special-ed-all'));
    repExportDirBtn.addEventListener('click', exportDirectoryCsv);
    repExportJsonBtn.addEventListener('click', exportJsonBackup);
    repPrintBtn.addEventListener('click', () => {
      switchTab('dashboard');
      setTimeout(() => window.print(), 250);
    });

    // Logs
    logSearchInput.addEventListener('input', renderLogs);
    logTypeFilter.addEventListener('change', renderLogs);

    // Admin Users
    addAdminUserBtn.addEventListener('click', () => openAdminUserModal(null));
    adminUserForm.addEventListener('submit', handleSaveAdminUser);

    // Profile & Password
    [profPhone, auPhone, editHeadPhone, editOfficerPhone].forEach((inp) => {
      inp.addEventListener('input', (e) => {
        e.target.value = formatThaiPhoneInput(e.target.value);
      });
    });
    profileForm.addEventListener('submit', handleSaveProfile);
    newPassword.addEventListener('input', updatePasswordStrength);
    changePasswordForm.addEventListener('submit', handleChangePassword);

    // Settings
    settingSurveyOpen.addEventListener('change', () => {
      settingSurveyOpenLabel.textContent = settingSurveyOpen.checked
        ? 'เปิดรับข้อมูลแบบสำรวจตามปกติ'
        : 'ปิดรับข้อมูลแบบสำรวจชั่วคราว';
    });
    settingsForm.addEventListener('submit', handleSaveSettings);
    toolRepairSheetBtn.addEventListener('click', handleRepairSheets);
    toolBackupJsonBtn.addEventListener('click', exportJsonBackup);

    // Modals
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    viewToEditBtn.addEventListener('click', () => {
      const rec = state.records.find((r) => r.refId === state.viewingRefId);
      closeModal('viewModal');
      if (rec) openEditModal(rec);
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
      directory: 'ทำเนียบผู้ประสานงาน',
      reports: 'รายงานและส่งออกข้อมูล',
      logs: 'ประวัติการใช้งานระบบ (Audit Log)',
      users: 'จัดการผู้ดูแลระบบ',
      profile: 'ข้อมูลส่วนตัวและรหัสผ่าน',
      settings: 'ตั้งค่าระบบและฐานข้อมูล',
    };
    pageTitle.textContent = titles[tab] || 'ระบบผู้ดูแลระบบ';

    navItems.forEach((btn) => btn.classList.toggle('active', btn.dataset.tab === tab));
    Object.keys(titles).forEach((id) => {
      const panel = document.getElementById(`tab-${id}`);
      if (panel) panel.classList.toggle('hidden', id !== tab);
    });

    if (tab === 'dashboard') renderDashboard();
    if (tab === 'directory') renderDirectory();
    if (tab === 'reports') renderReports();
    if (tab === 'logs') renderLogs();
    if (tab === 'users') renderAdminUsers();
    if (tab === 'profile') renderProfile();
  }

  async function checkSession() {
    showLoading('กำลังตรวจสอบสิทธิ์การใช้งาน...', 'กรุณารอสักครู่');
    try {
      const res = await fetch(`${API_URL}?action=session`, { credentials: 'same-origin' });
      const data = await res.json();
      if (data && data.authenticated && data.user) {
        state.currentUser = data.user;
        updateUserChrome();
        showAdminApp();
        await loadAdminData(false);
        return;
      }
    } catch {
      // show login
    }
    closeLoading();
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
    showLoading('กำลังเข้าสู่ระบบ...', 'กำลังตรวจสอบชื่อผู้ใช้และรหัสผ่าน');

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

      state.currentUser = json.user;
      updateUserChrome();
      showAdminApp();
      await loadAdminData(false);
      showToast('เข้าสู่ระบบผู้ดูแลระบบสำเร็จ', 'success');
    } catch (err) {
      closeLoading();
      loginError.textContent = err.message || 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง';
      loginError.classList.remove('hidden');
    } finally {
      loginSubmitBtn.disabled = false;
      loginSpinner.classList.add('hidden');
      loginBtnText.textContent = 'เข้าสู่ระบบหลังบ้าน';
    }
  }

  async function handleLogout() {
    const ok = await showSwalConfirm('ออกจากระบบ?', 'คุณต้องการออกจากระบบผู้ดูแลระบบใช่หรือไม่', 'ออกจากระบบ', true);
    if (!ok) return;
    showLoading('กำลังออกจากระบบ...', 'กรุณารอสักครู่');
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
    closeLoading();
    state.records = [];
    state.currentUser = null;
    state.selectedRefs.clear();
    showLoginView();
  }

  async function loadAdminData(showNotify) {
    refreshBtn.disabled = true;
    lastSyncText.textContent = 'กำลังโหลดข้อมูลจาก Google Sheet...';
    showLoading('กำลังโหลดข้อมูล...', 'กำลังดึงข้อมูลล่าสุดจากฐานข้อมูล Google Sheet');

    try {
      const res = await fetch(`${API_URL}?action=list`, { credentials: 'same-origin' });
      if (res.status === 401) {
        closeLoading();
        showLoginView();
        return;
      }
      const json = await res.json();
      if (!res.ok || json.status !== 'success') {
        throw new Error(json.message || 'ไม่สามารถโหลดข้อมูลได้');
      }

      const d = json.data || {};
      state.records = Array.isArray(d.records) ? d.records : [];
      state.logs = Array.isArray(d.logs) ? d.logs : [];
      state.admins = Array.isArray(d.admins) ? d.admins : [];
      state.settings = d.settings || { surveyOpen: true, closedMessage: '', announcement: '' };
      state.sheetUrl = d.sheetUrl || '';
      if (d.currentUser) state.currentUser = d.currentUser;

      const validIds = new Set(state.records.map((r) => r.refId));
      state.selectedRefs.forEach((id) => { if (!validIds.has(id)) state.selectedRefs.delete(id); });

      updateUserChrome();
      updateYearFilterOptions();
      updateSettingsUI();
      navRecordCount.textContent = String(state.records.length);
      lastSyncText.textContent = `อัปเดตล่าสุด: ${new Date().toLocaleTimeString('th-TH')} • ${state.records.length.toLocaleString('th-TH')} รายการ`;

      renderDashboard();
      renderRecordsTable();
      renderDirectory();
      renderReports();
      renderLogs();
      renderAdminUsers();
      renderProfile();

      closeLoading();
      if (showNotify) showToast('รีเฟรชข้อมูลล่าสุดเรียบร้อยแล้ว', 'success');
    } catch (err) {
      closeLoading();
      lastSyncText.textContent = 'โหลดข้อมูลไม่สำเร็จ';
      showSwalAlert('error', 'โหลดข้อมูลไม่สำเร็จ', err.message || 'เกิดข้อผิดพลาดในการโหลดข้อมูล');
    } finally {
      refreshBtn.disabled = false;
    }
  }

  function updateUserChrome() {
    const u = state.currentUser || { username: 'admin', fullName: 'ผู้ดูแลระบบหลัก', role: 'superadmin' };
    const initial = (u.fullName || u.username || 'A').trim().charAt(0).toUpperCase();
    const roleLabel = u.role === 'superadmin' ? 'ผู้ดูแลระบบหลัก' : 'เจ้าหน้าที่หลังบ้าน';

    topbarAvatar.textContent = initial;
    topbarUserName.textContent = u.fullName || u.username;
    topbarUserRole.textContent = roleLabel;
    welcomeHeading.textContent = `สวัสดี, ${u.fullName || u.username}`;

    // ซ่อนเมนูจัดการผู้ดูแลระบบหากไม่ใช่ superadmin
    navUsersBtn.classList.toggle('hidden', u.role !== 'superadmin');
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
      if (years.includes(current)) sel.value = current;
    });
  }

  function updateSettingsUI() {
    const isOpen = state.settings.surveyOpen !== false;
    settingSurveyOpen.checked = isOpen;
    settingSurveyOpenLabel.textContent = isOpen
      ? 'เปิดรับข้อมูลแบบสำรวจตามปกติ'
      : 'ปิดรับข้อมูลแบบสำรวจชั่วคราว';
    settingAnnouncement.value = state.settings.announcement || '';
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

  /* ===== TAB 1: DASHBOARD ===== */
  function renderDashboard() {
    const yFilter = dashFilterYear.value;
    const pFilter = dashFilterProvince.value;

    const list = state.records.filter((r) => {
      if (yFilter && r.organization.academicYear !== yFilter) return false;
      if (pFilter && r.organization.province !== pFilter) return false;
      return true;
    });

    let totalStudents = 0;
    let male = 0;
    let female = 0;
    const provinceMap = new Map();
    const disabilityTotals = {};
    DISABILITY_TYPES.forEach((d) => { disabilityTotals[d.key] = 0; });

    list.forEach((r) => {
      totalStudents += Number(r.totalStudents) || 0;
      male += Number(r.summaryGender && r.summaryGender.male) || 0;
      female += Number(r.summaryGender && r.summaryGender.female) || 0;
      DISABILITY_TYPES.forEach((d) => {
        disabilityTotals[d.key] += Number(r.summaryCounts && r.summaryCounts[d.key]) || 0;
      });
      const prov = (r.organization && r.organization.province) || 'ไม่ระบุจังหวัด';
      if (!provinceMap.has(prov)) provinceMap.set(prov, { province: prov, schools: 0, students: 0 });
      const entry = provinceMap.get(prov);
      entry.schools += 1;
      entry.students += Number(r.totalStudents) || 0;
    });

    kpiSubmissions.textContent = list.length.toLocaleString('th-TH');
    kpiTotalStudents.textContent = totalStudents.toLocaleString('th-TH');
    kpiGenderRatio.textContent = `${male.toLocaleString('th-TH')} / ${female.toLocaleString('th-TH')}`;
    const gSum = male + female;
    const malePct = gSum > 0 ? Math.round((male / gSum) * 100) : 0;
    const femalePct = gSum > 0 ? 100 - malePct : 0;
    kpiGenderPct.textContent = `ชาย ${malePct}% • หญิง ${femalePct}%`;
    kpiProvinces.textContent = String(provinceMap.size);

    renderCharts(disabilityTotals, male, female);
    renderProvinceBreakdown(provinceMap, totalStudents);
    renderRecentList(list.slice(0, 5));
  }

  function renderCharts(disabilityTotals, male, female) {
    if (typeof window.Chart === 'undefined') return;

    const barCtx = document.getElementById('disabilityBarChart').getContext('2d');
    if (state.barChart) state.barChart.destroy();
    state.barChart = new window.Chart(barCtx, {
      type: 'bar',
      data: {
        labels: DISABILITY_TYPES.map((d) => d.short),
        datasets: [
          {
            label: 'จำนวนผู้เรียน (คน)',
            data: DISABILITY_TYPES.map((d) => disabilityTotals[d.key] || 0),
            backgroundColor: ['#1e3a8a', '#2563eb', '#0f766e', '#0891b2', '#4f46e5', '#d97706', '#059669'],
            borderRadius: 8,
            maxBarThickness: 42,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
      },
    });

    const hasGender = male + female > 0;
    genderEmptyState.classList.toggle('hidden', hasGender);
    const genderCtx = document.getElementById('genderDoughnutChart').getContext('2d');
    if (state.genderChart) state.genderChart.destroy();
    state.genderChart = new window.Chart(genderCtx, {
      type: 'doughnut',
      data: {
        labels: ['ผู้เรียนชาย', 'ผู้เรียนหญิง'],
        datasets: [
          {
            data: hasGender ? [male, female] : [1],
            backgroundColor: hasGender ? ['#2563eb', '#14b8a6'] : ['#e2e8f0'],
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: hasGender, position: 'bottom' } },
      },
    });
  }

  function renderProvinceBreakdown(provinceMap, totalStudents) {
    const sorted = Array.from(provinceMap.values()).sort((a, b) => b.students - a.students);
    if (sorted.length === 0) {
      provinceBreakdownBody.innerHTML = '<tr><td colspan="4" class="empty-cell">ยังไม่มีข้อมูลการสำรวจ</td></tr>';
      return;
    }

    provinceBreakdownBody.innerHTML = sorted
      .map((item, idx) => {
        const pct = totalStudents > 0 ? Math.round((item.students / totalStudents) * 100) : 0;
        return `
        <tr>
          <td>${idx + 1}</td>
          <td>
            <strong>${escapeHtml(item.province)}</strong>
            <div class="mini-progress"><div class="mini-progress-fill" style="width:${pct}%"></div></div>
          </td>
          <td class="text-right">${item.schools.toLocaleString('th-TH')}</td>
          <td class="text-right"><strong>${item.students.toLocaleString('th-TH')}</strong></td>
        </tr>`;
      })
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
      </div>`
      )
      .join('');
  }

  /* ===== TAB 2: RECORDS ===== */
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
          r.refId, r.organization.schoolName, r.organization.province, r.organization.academicYear,
          r.headOfSpecialEd.fullName, r.headOfSpecialEd.phone, r.officer.fullName, r.officer.phone,
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sort === 'oldest') filtered.reverse();
    else if (sort === 'students_desc') filtered.sort((a, b) => (b.totalStudents || 0) - (a.totalStudents || 0));
    else if (sort === 'students_asc') filtered.sort((a, b) => (a.totalStudents || 0) - (b.totalStudents || 0));
    else if (sort === 'school_asc') {
      filtered.sort((a, b) => (a.organization.schoolName || '').localeCompare(b.organization.schoolName || '', 'th'));
    }
    return filtered;
  }

  function renderRecordsTable() {
    const list = getFilteredRecords();
    filteredCountEl.textContent = list.length.toLocaleString('th-TH');
    totalCountEl.textContent = state.records.length.toLocaleString('th-TH');

    const totalPages = Math.max(1, Math.ceil(list.length / state.pageSize));
    if (state.currentPage > totalPages) state.currentPage = totalPages;
    const startIdx = (state.currentPage - 1) * state.pageSize;
    const pageItems = list.slice(startIdx, startIdx + state.pageSize);

    if (pageItems.length === 0) {
      recordsTableBody.innerHTML = '<tr><td colspan="8" class="empty-cell">ไม่พบข้อมูลตามเงื่อนไขที่ค้นหา</td></tr>';
      selectAllCheckbox.checked = false;
      paginationBar.innerHTML = '';
      updateBulkBar();
      return;
    }

    recordsTableBody.innerHTML = pageItems
      .map((r) => {
        const checked = state.selectedRefs.has(r.refId) ? 'checked' : '';
        return `
        <tr>
          <td class="col-check">
            <input type="checkbox" data-row-select="${escapeHtml(r.refId)}" ${checked} />
          </td>
          <td>
            <span class="cell-main">${escapeHtml(r.refId)}</span>
            <span class="cell-sub">${escapeHtml(r.timestamp)}</span>
          </td>
          <td><span class="cell-main">${escapeHtml(r.organization.schoolName)}</span></td>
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
        </tr>`;
      })
      .join('');

    selectAllCheckbox.checked = pageItems.length > 0 && pageItems.every((r) => state.selectedRefs.has(r.refId));

    recordsTableBody.querySelectorAll('input[data-row-select]').forEach((cb) => {
      cb.addEventListener('change', () => {
        if (cb.checked) state.selectedRefs.add(cb.dataset.rowSelect);
        else state.selectedRefs.delete(cb.dataset.rowSelect);
        updateBulkBar();
      });
    });

    recordsTableBody.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rec = state.records.find((x) => x.refId === btn.dataset.ref);
        if (!rec) return;
        if (btn.dataset.action === 'view') openViewModal(rec);
        else if (btn.dataset.action === 'edit') openEditModal(rec);
        else if (btn.dataset.action === 'delete') {
          openDeleteConfirm(
            'record',
            rec.refId,
            'ยืนยันการลบข้อมูล',
            `ต้องการลบข้อมูล "${rec.organization.schoolName}" (รหัส ${rec.refId}) ออกจาก Google Sheet ใช่หรือไม่?`
          );
        }
      });
    });

    renderPagination(list.length, totalPages);
    updateBulkBar();
  }

  function renderPagination(totalItems, totalPages) {
    if (totalPages <= 1) {
      paginationBar.innerHTML = `<span>ทั้งหมด ${totalItems.toLocaleString('th-TH')} รายการ</span>`;
      return;
    }
    paginationBar.innerHTML = `
      <span>หน้า ${state.currentPage} จาก ${totalPages} (ทั้งหมด ${totalItems.toLocaleString('th-TH')} รายการ)</span>
      <div class="pagination-btns">
        <button type="button" class="btn btn-ghost btn-sm" id="prevPageBtn" ${state.currentPage <= 1 ? 'disabled' : ''}>← ก่อนหน้า</button>
        <button type="button" class="btn btn-ghost btn-sm" id="nextPageBtn" ${state.currentPage >= totalPages ? 'disabled' : ''}>ถัดไป →</button>
      </div>
    `;
    const prev = document.getElementById('prevPageBtn');
    const next = document.getElementById('nextPageBtn');
    if (prev) prev.addEventListener('click', () => { state.currentPage -= 1; renderRecordsTable(); });
    if (next) next.addEventListener('click', () => { state.currentPage += 1; renderRecordsTable(); });
  }

  function updateBulkBar() {
    const count = state.selectedRefs.size;
    bulkSelectedCount.textContent = String(count);
    bulkActionBar.classList.toggle('hidden', count === 0);
  }

  /* ===== TAB 3: DIRECTORY ===== */
  function getDirectoryEntries() {
    const q = dirSearchInput.value.trim().toLowerCase();
    const prov = dirProvinceFilter.value;
    const role = dirRoleFilter.value;
    const rows = [];

    state.records.forEach((r) => {
      if (prov && r.organization.province !== prov) return;
      if (!role || role === 'head') {
        rows.push({
          roleType: 'head',
          roleLabel: 'หัวหน้าการศึกษาพิเศษฯ',
          name: r.headOfSpecialEd.fullName,
          position: r.headOfSpecialEd.position,
          phone: r.headOfSpecialEd.phone,
          contactExtra: r.headOfSpecialEd.contactExtra,
          schoolName: r.organization.schoolName,
          province: r.organization.province,
        });
      }
      if (!role || role === 'officer') {
        rows.push({
          roleType: 'officer',
          roleLabel: 'เจ้าหน้าที่',
          name: r.officer.fullName,
          position: r.officer.position,
          phone: r.officer.phone,
          contactExtra: r.officer.contactExtra,
          schoolName: r.organization.schoolName,
          province: r.organization.province,
        });
      }
    });

    return rows.filter((item) => {
      if (!q) return true;
      return [item.name, item.position, item.phone, item.contactExtra, item.schoolName, item.province]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }

  function renderDirectory() {
    const list = getDirectoryEntries();
    dirCount.textContent = list.length.toLocaleString('th-TH');
    if (list.length === 0) {
      directoryTableBody.innerHTML = '<tr><td colspan="5" class="empty-cell">ยังไม่มีรายชื่อผู้ประสานงาน</td></tr>';
      return;
    }

    directoryTableBody.innerHTML = list
      .map(
        (c) => `
      <tr>
        <td><span class="badge ${c.roleType === 'head' ? 'badge-blue' : 'badge-teal'}">${escapeHtml(c.roleLabel)}</span></td>
        <td>
          <span class="cell-main">${escapeHtml(c.name)}</span>
          <span class="cell-sub">${escapeHtml(c.position || '-')}</span>
        </td>
        <td>
          <a class="phone-link" href="tel:${escapeHtml(cleanDigits(c.phone))}">${escapeHtml(c.phone)}</a>
          <button type="button" class="btn-chip" data-copy-phone="${escapeHtml(c.phone)}" style="margin-left:6px;">คัดลอก</button>
        </td>
        <td>${escapeHtml(c.contactExtra || '-')}</td>
        <td>
          <span class="cell-main">${escapeHtml(c.schoolName)}</span>
          <span class="cell-sub">${escapeHtml(c.province)}</span>
        </td>
      </tr>`
      )
      .join('');

    directoryTableBody.querySelectorAll('[data-copy-phone]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(btn.dataset.copyPhone);
          showToast(`คัดลอกเบอร์ ${btn.dataset.copyPhone} แล้ว`, 'success');
        } catch {
          showToast('ไม่สามารถคัดลอกอัตโนมัติได้', 'error');
        }
      });
    });
  }

  function exportDirectoryCsv() {
    const list = getDirectoryEntries();
    if (list.length === 0) return showToast('ไม่มีข้อมูลผู้ประสานงานสำหรับส่งออก', 'error');
    const headers = ['บทบาท', 'ชื่อ-นามสกุล', 'ตำแหน่ง', 'เบอร์โทรศัพท์', 'อีเมล/LINE', 'สถานศึกษา/หน่วยงาน', 'จังหวัด'];
    const rows = list.map((c) => [c.roleLabel, c.name, c.position, c.phone, c.contactExtra, c.schoolName, c.province]);
    downloadCsv(headers, rows, 'coordinators-directory');
  }

  /* ===== TAB 4: REPORTS ===== */
  function renderReports() {
    const totals = {};
    let grandTotal = 0;
    DISABILITY_TYPES.forEach((d) => { totals[d.key] = 0; });
    state.records.forEach((r) => {
      DISABILITY_TYPES.forEach((d) => {
        const val = Number(r.summaryCounts && r.summaryCounts[d.key]) || 0;
        totals[d.key] += val;
        grandTotal += val;
      });
    });

    const rowsHtml = DISABILITY_TYPES.map((d) => {
      const val = totals[d.key] || 0;
      const pct = grandTotal > 0 ? ((val / grandTotal) * 100).toFixed(1) : '0.0';
      return `
        <tr>
          <td><strong>${escapeHtml(d.label)}</strong></td>
          <td class="text-right"><strong>${val.toLocaleString('th-TH')}</strong></td>
          <td class="text-right">${pct}%</td>
          <td><div class="mini-progress"><div class="mini-progress-fill" style="width:${pct}%"></div></div></td>
        </tr>`;
    }).join('');

    reportDisabilityBody.innerHTML =
      rowsHtml +
      `<tr style="background:#eff6ff;">
        <td><strong>รวมผู้เรียนพิการทุกประเภท</strong></td>
        <td class="text-right"><strong>${grandTotal.toLocaleString('th-TH')}</strong></td>
        <td class="text-right"><strong>${grandTotal > 0 ? '100.0%' : '0.0%'}</strong></td>
        <td></td>
      </tr>`;
  }

  /* ===== TAB 5: AUDIT LOGS ===== */
  function renderLogs() {
    const q = logSearchInput.value.trim().toLowerCase();
    const type = logTypeFilter.value;

    const list = state.logs.filter((l) => {
      if (type && l.actionType !== type) return false;
      if (q) {
        const hay = [l.timestamp, l.username, l.fullName, l.actionType, l.target, l.details].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (list.length === 0) {
      logsTableBody.innerHTML = '<tr><td colspan="5" class="empty-cell">ยังไม่มีประวัติการใช้งาน</td></tr>';
      return;
    }

    const badgeClass = (act) => {
      if (act.includes('ลบ')) return 'badge-red';
      if (act.includes('เพิ่ม') || act.includes('เข้าสู่ระบบ')) return 'badge-green';
      if (act.includes('รหัสผ่าน') || act.includes('ตั้งค่า')) return 'badge-amber';
      return 'badge-blue';
    };

    logsTableBody.innerHTML = list
      .map(
        (l) => `
      <tr>
        <td style="white-space:nowrap;">${escapeHtml(l.timestamp)}</td>
        <td>
          <span class="cell-main">${escapeHtml(l.fullName)}</span>
          <span class="cell-sub">@${escapeHtml(l.username)}</span>
        </td>
        <td><span class="badge ${badgeClass(l.actionType)}">${escapeHtml(l.actionType)}</span></td>
        <td><strong>${escapeHtml(l.target || '-')}</strong></td>
        <td>${escapeHtml(l.details || '-')}</td>
      </tr>`
      )
      .join('');
  }

  /* ===== TAB 6: ADMIN USERS ===== */
  function renderAdminUsers() {
    if (!state.admins || state.admins.length === 0) {
      adminUsersTableBody.innerHTML = '<tr><td colspan="7" class="empty-cell">ไม่พบบัญชีผู้ดูแลระบบ</td></tr>';
      return;
    }

    const myUser = state.currentUser ? state.currentUser.username : '';
    adminUsersTableBody.innerHTML = state.admins
      .map(
        (u) => `
      <tr>
        <td><span class="cell-main">@${escapeHtml(u.username)}</span></td>
        <td>
          <span class="cell-main">${escapeHtml(u.fullName)}</span>
          <span class="cell-sub">${escapeHtml([u.position, u.department].filter(Boolean).join(' • ') || '-')}</span>
        </td>
        <td>
          <span class="cell-sub">${escapeHtml(u.email || '-')}</span>
          <span class="cell-sub">${escapeHtml(u.phone || '')}</span>
        </td>
        <td><span class="badge ${u.role === 'superadmin' ? 'badge-blue' : 'badge-teal'}">${u.role === 'superadmin' ? 'Super Admin' : 'Staff'}</span></td>
        <td><span class="badge ${u.status === 'active' ? 'badge-green' : 'badge-red'}">${u.status === 'active' ? 'ใช้งานอยู่' : 'ระงับใช้งาน'}</span></td>
        <td style="white-space:nowrap;">${escapeHtml(u.lastLogin || 'ยังไม่เคยเข้าสู่ระบบ')}</td>
        <td class="text-center">
          <div class="action-btns">
            <button type="button" class="btn-chip edit" data-au-edit="${escapeHtml(u.username)}">แก้ไข</button>
            ${
              u.username !== myUser
                ? `<button type="button" class="btn-chip delete" data-au-delete="${escapeHtml(u.username)}">ลบ</button>`
                : ''
            }
          </div>
        </td>
      </tr>`
      )
      .join('');

    adminUsersTableBody.querySelectorAll('[data-au-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const user = state.admins.find((x) => x.username === btn.dataset.auEdit);
        if (user) openAdminUserModal(user);
      });
    });

    adminUsersTableBody.querySelectorAll('[data-au-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const user = state.admins.find((x) => x.username === btn.dataset.auDelete);
        if (!user) return;
        openDeleteConfirm(
          'admin',
          user.username,
          'ยืนยันการลบบัญชีผู้ดูแลระบบ',
          `ต้องการลบบัญชี "${user.fullName}" (@${user.username}) ออกจากระบบใช่หรือไม่?`
        );
      });
    });
  }

  function openAdminUserModal(user) {
    adminUserError.classList.add('hidden');
    state.editingAdminUsername = user ? user.username : null;

    if (user) {
      adminUserModalTitle.textContent = `แก้ไขผู้ดูแลระบบ (@${user.username})`;
      auUsername.value = user.username;
      auUsername.disabled = true;
      auFullName.value = user.fullName || '';
      auPosition.value = user.position || '';
      auDepartment.value = user.department || '';
      auEmail.value = user.email || '';
      auPhone.value = formatThaiPhoneInput(user.phone || '');
      auRole.value = user.role || 'staff';
      auStatus.value = user.status || 'active';
      auStatusGroup.classList.remove('hidden');
      auPasswordLabel.innerHTML = 'รีเซ็ตรหัสผ่านใหม่ (ปล่อยว่างหากไม่ต้องการเปลี่ยน)';
      auPassword.value = '';
      auPassword.required = false;
    } else {
      adminUserModalTitle.textContent = 'เพิ่มผู้ดูแลระบบใหม่';
      adminUserForm.reset();
      auUsername.disabled = false;
      auStatusGroup.classList.add('hidden');
      auPasswordLabel.innerHTML = 'รหัสผ่าน (อย่างน้อย 8 ตัวอักษร) <span class="req">*</span>';
      auPassword.required = true;
    }
    adminUserModal.classList.remove('hidden');
  }

  async function handleSaveAdminUser(e) {
    e.preventDefault();
    adminUserError.classList.add('hidden');

    const isUpdate = Boolean(state.editingAdminUsername);
    const payload = {
      action: isUpdate ? 'user_update' : 'user_create',
      username: isUpdate ? state.editingAdminUsername : auUsername.value.trim().toLowerCase(),
      fullName: auFullName.value.trim(),
      position: auPosition.value.trim(),
      department: auDepartment.value.trim(),
      email: auEmail.value.trim(),
      phone: auPhone.value.trim(),
      role: auRole.value,
      status: auStatus.value,
      password: auPassword.value,
      newPassword: auPassword.value,
    };

    if (!payload.username || !payload.fullName) {
      adminUserError.textContent = 'กรุณากรอกชื่อผู้ใช้และชื่อ-นามสกุล';
      adminUserError.classList.remove('hidden');
      return;
    }
    if (!isUpdate && payload.password.length < 8) {
      adminUserError.textContent = 'รหัสผ่านต้องมีความยาวอย่างน้อย 8 ตัวอักษร';
      adminUserError.classList.remove('hidden');
      return;
    }

    saveAdminUserBtn.disabled = true;
    showLoading('กำลังบันทึกบัญชีผู้ดูแลระบบ...', 'กรุณารอสักครู่');
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || json.status !== 'success') throw new Error(json.message || 'บันทึกไม่สำเร็จ');
      closeModal('adminUserModal');
      await loadAdminData(false);
      showSwalAlert('success', 'สำเร็จ', json.message || 'บันทึกบัญชีผู้ดูแลแล้ว');
    } catch (err) {
      closeLoading();
      adminUserError.textContent = err.message;
      adminUserError.classList.remove('hidden');
    } finally {
      saveAdminUserBtn.disabled = false;
    }
  }

  /* ===== TAB 7: PROFILE & PASSWORD ===== */
  function renderProfile() {
    const u = state.currentUser;
    if (!u) return;
    profileAvatarLg.textContent = (u.fullName || u.username || 'A').trim().charAt(0).toUpperCase();
    profileDisplayName.textContent = u.fullName || u.username;
    profileRoleBadge.textContent = u.role === 'superadmin' ? 'ผู้ดูแลระบบหลัก (Super Admin)' : 'เจ้าหน้าที่หลังบ้าน (Staff)';
    profileUsernameText.textContent = `@${u.username}`;
    profileLastLoginText.textContent = `เข้าสู่ระบบล่าสุด: ${u.lastLogin || '-'}`;

    profFullName.value = u.fullName || '';
    profPosition.value = u.position || '';
    profDepartment.value = u.department || '';
    profPhone.value = formatThaiPhoneInput(u.phone || '');
    profEmail.value = u.email || '';
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    profileError.classList.add('hidden');
    if (!profFullName.value.trim()) {
      profileError.textContent = 'กรุณากรอกชื่อ - นามสกุล';
      profileError.classList.remove('hidden');
      return;
    }
    if (profPhone.value.trim() && !isValidThaiPhone(profPhone.value)) {
      profileError.textContent = 'กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง (9-10 หลัก ขึ้นต้นด้วย 0)';
      profileError.classList.remove('hidden');
      return;
    }

    saveProfileBtn.disabled = true;
    saveProfileBtn.textContent = 'กำลังบันทึก...';
    showLoading('กำลังบันทึกข้อมูลส่วนตัว...', 'กำลังอัปเดตข้อมูลโปรไฟล์ในฐานข้อมูล');
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_profile',
          fullName: profFullName.value.trim(),
          position: profPosition.value.trim(),
          department: profDepartment.value.trim(),
          phone: profPhone.value.trim(),
          email: profEmail.value.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || json.status !== 'success') throw new Error(json.message || 'ไม่สามารถบันทึกข้อมูลส่วนตัวได้');

      if (json.user) state.currentUser = json.user;
      updateUserChrome();
      renderProfile();
      await loadAdminData(false);
      showSwalAlert('success', 'บันทึกเรียบร้อย', json.message || 'บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว');
    } catch (err) {
      closeLoading();
      profileError.textContent = err.message;
      profileError.classList.remove('hidden');
    } finally {
      saveProfileBtn.disabled = false;
      saveProfileBtn.textContent = 'บันทึกข้อมูลส่วนตัว';
    }
  }

  function updatePasswordStrength() {
    const val = newPassword.value || '';
    if (!val) {
      passwordStrengthBar.style.width = '0%';
      passwordStrengthText.textContent = 'ระดับความปลอดภัย: ยังไม่ได้กรอก';
      return;
    }
    let score = 0;
    if (val.length >= 8) score += 1;
    if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score += 1;
    if (/\d/.test(val)) score += 1;
    if (/[^A-Za-z0-9]/.test(val)) score += 1;

    const levels = [
      { w: '25%', color: '#dc2626', text: 'อ่อนมาก (ควรมีอย่างน้อย 8 ตัวอักษร)' },
      { w: '50%', color: '#d97706', text: 'พอใช้ (ควรเพิ่มตัวพิมพ์ใหญ่หรือตัวเลข)' },
      { w: '75%', color: '#2563eb', text: 'ดี' },
      { w: '100%', color: '#15803d', text: 'แข็งแรงมาก' },
    ];
    const lvl = levels[Math.max(0, score - 1)];
    passwordStrengthBar.style.width = lvl.w;
    passwordStrengthBar.style.backgroundColor = lvl.color;
    passwordStrengthText.textContent = `ระดับความปลอดภัย: ${lvl.text}`;
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    passwordError.classList.add('hidden');

    if (!currentPassword.value || !newPassword.value) {
      passwordError.textContent = 'กรุณากรอกรหัสผ่านเดิมและรหัสผ่านใหม่';
      passwordError.classList.remove('hidden');
      return;
    }
    if (newPassword.value.length < 8) {
      passwordError.textContent = 'รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 8 ตัวอักษร';
      passwordError.classList.remove('hidden');
      return;
    }
    if (newPassword.value !== confirmNewPassword.value) {
      passwordError.textContent = 'รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน';
      passwordError.classList.remove('hidden');
      return;
    }

    savePasswordBtn.disabled = true;
    savePasswordBtn.textContent = 'กำลังเปลี่ยนรหัสผ่าน...';
    showLoading('กำลังเปลี่ยนรหัสผ่าน...', 'กำลังเข้ารหัสรหัสผ่านใหม่ด้วย Salted SHA-256');
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'change_password',
          currentPassword: currentPassword.value,
          newPassword: newPassword.value,
        }),
      });
      const json = await res.json();
      if (!res.ok || json.status !== 'success') throw new Error(json.message || 'ไม่สามารถเปลี่ยนรหัสผ่านได้');

      changePasswordForm.reset();
      updatePasswordStrength();
      await loadAdminData(false);
      showSwalAlert('success', 'เปลี่ยนรหัสผ่านสำเร็จ', json.message || 'เปลี่ยนรหัสผ่านเรียบร้อยแล้ว');
    } catch (err) {
      closeLoading();
      passwordError.textContent = err.message;
      passwordError.classList.remove('hidden');
    } finally {
      savePasswordBtn.disabled = false;
      savePasswordBtn.textContent = 'อัปเดตรหัสผ่านใหม่';
    }
  }

  /* ===== MODALS & SHARED CRUD ===== */
  function openViewModal(rec) {
    state.viewingRefId = rec.refId;
    viewModalTitle.textContent = rec.organization.schoolName;
    viewModalSub.textContent = `รหัสอ้างอิง ${rec.refId} • บันทึกเมื่อ ${rec.timestamp}`;

    const disabilityRows = DISABILITY_TYPES.map(
      (d) => `<tr><td>${escapeHtml(d.label)}</td><td class="text-right"><strong>${Number(rec.summaryCounts[d.key] || 0).toLocaleString('th-TH')}</strong> คน</td></tr>`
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
        <thead><tr><th>ประเภทความพิการ 7 ประเภท (ตาม พม.)</th><th class="text-right">จำนวน</th></tr></thead>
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
      editHeadPos.value = rec.headOfSpecialEd.position || 'หัวหน้ากลุ่มการศึกษาพิเศษและความเสมอภาคทางการศึกษา';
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

    if (!editSchoolName.value.trim()) return showEditError('กรุณาระบุชื่อสถานศึกษา / หน่วยงาน');
    if (!editProvince.value) return showEditError('กรุณาเลือกจังหวัด');
    if (total <= 0) return showEditError('กรุณาระบุจำนวนผู้เรียนพิการอย่างน้อย 1 คน');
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
    showLoading(
      isUpdate ? 'กำลังบันทึกการแก้ไข...' : 'กำลังบันทึกข้อมูลใหม่...',
      'กำลังอัปเดตฐานข้อมูล Google Sheet กรุณารอสักครู่'
    );
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) { closeLoading(); closeModal('editModal'); showLoginView(); return; }
      const json = await res.json();
      if (!res.ok || json.status !== 'success') throw new Error(json.message || 'ไม่สามารถบันทึกข้อมูลได้');

      closeModal('editModal');
      await loadAdminData(false);
      showSwalAlert('success', 'บันทึกข้อมูลสำเร็จ', json.message || 'บันทึกข้อมูลเรียบร้อยแล้ว');
    } catch (err) {
      closeLoading();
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

  function openDeleteConfirm(type, value, title, desc) {
    state.deleteTarget = { type, value };
    deleteModalTitle.textContent = title;
    deleteModalDesc.textContent = desc;
    deleteModal.classList.remove('hidden');
  }

  async function handleConfirmDelete() {
    if (!state.deleteTarget) return;
    confirmDeleteBtn.disabled = true;
    confirmDeleteBtn.textContent = 'กำลังลบ...';
    closeModal('deleteModal');
    showLoading('กำลังลบข้อมูล...', 'กำลังดำเนินการลบออกจากฐานข้อมูล Google Sheet');

    try {
      let body;
      if (state.deleteTarget.type === 'record') {
        body = { action: 'delete', refId: state.deleteTarget.value };
      } else if (state.deleteTarget.type === 'bulk') {
        body = { action: 'bulk_delete', refIds: state.deleteTarget.value };
      } else if (state.deleteTarget.type === 'admin') {
        body = { action: 'user_delete', username: state.deleteTarget.value };
      }

      const res = await fetch(API_URL, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.status === 401) { closeLoading(); showLoginView(); return; }
      const json = await res.json();
      if (!res.ok || json.status !== 'success') throw new Error(json.message || 'ไม่สามารถลบได้');

      if (state.deleteTarget.type === 'bulk') state.selectedRefs.clear();
      await loadAdminData(false);
      showSwalAlert('success', 'ลบข้อมูลสำเร็จ', json.message || 'ลบข้อมูลเรียบร้อยแล้ว');
    } catch (err) {
      closeLoading();
      showSwalAlert('error', 'ลบข้อมูลไม่สำเร็จ', err.message || 'เกิดข้อผิดพลาดในการลบ');
    } finally {
      confirmDeleteBtn.disabled = false;
      confirmDeleteBtn.textContent = 'ยืนยันการลบ';
      state.deleteTarget = null;
    }
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    saveSettingsBtn.disabled = true;
    saveSettingsBtn.textContent = 'กำลังบันทึก...';
    showLoading('กำลังบันทึกการตั้งค่าระบบ...', 'กรุณารอสักครู่');
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_settings',
          surveyOpen: settingSurveyOpen.checked,
          announcement: settingAnnouncement.value.trim(),
          closedMessage: settingClosedMessage.value.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || json.status !== 'success') throw new Error(json.message || 'บันทึกการตั้งค่าไม่สำเร็จ');
      state.settings = json.settings || state.settings;
      updateSettingsUI();
      await loadAdminData(false);
      showSwalAlert('success', 'บันทึกการตั้งค่าแล้ว', json.message || 'บันทึกการตั้งค่าระบบเรียบร้อยแล้ว');
    } catch (err) {
      closeLoading();
      showSwalAlert('error', 'เกิดข้อผิดพลาด', err.message);
    } finally {
      saveSettingsBtn.disabled = false;
      saveSettingsBtn.textContent = 'บันทึกการตั้งค่าระบบ';
    }
  }

  async function handleRepairSheets() {
    const ok = await showSwalConfirm(
      'จัดรูปแบบชีต Google Sheet?',
      'ระบบจะจัดรูปแบบหัวตารางและสูตรในทุกชีตใหม่ โดยข้อมูลที่บันทึกไว้เดิมจะไม่ถูกลบ',
      'ดำเนินการ',
      false
    );
    if (!ok) return;
    toolRepairSheetBtn.disabled = true;
    showLoading('กำลังจัดรูปแบบฐานข้อมูล...', 'กำลังรัน setupDatabase บน Google Sheet');
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'repair_sheets' }),
      });
      const json = await res.json();
      if (!res.ok || json.status !== 'success') throw new Error(json.message || 'ดำเนินการไม่สำเร็จ');
      closeLoading();
      showSwalAlert('success', 'เรียบร้อยแล้ว', json.message || 'จัดรูปแบบชีตเรียบร้อยแล้ว');
    } catch (err) {
      closeLoading();
      showSwalAlert('error', 'เกิดข้อผิดพลาด', err.message);
    } finally {
      toolRepairSheetBtn.disabled = false;
    }
  }

  function exportRecordsCsv(records, prefix) {
    if (!records || records.length === 0) return showToast('ไม่มีข้อมูลสำหรับส่งออก', 'error');
    const headers = [
      'รหัสอ้างอิง', 'วันเวลาที่บันทึก', 'ชื่อสถานศึกษา/หน่วยงาน', 'จังหวัด', 'ปีการศึกษา',
      'จำนวนผู้เรียนพิการรวม', 'ชาย', 'หญิง',
      ...DISABILITY_TYPES.map((d) => d.label),
      'ชื่อหัวหน้าการศึกษาพิเศษฯ', 'ตำแหน่งหัวหน้าฯ', 'เบอร์โทรหัวหน้าฯ', 'อีเมล/LINE หัวหน้าฯ',
      'ชื่อเจ้าหน้าที่', 'ตำแหน่งเจ้าหน้าที่', 'เบอร์โทรเจ้าหน้าที่', 'อีเมล/LINE เจ้าหน้าที่',
    ];
    const rows = records.map((r) => [
      r.refId, r.timestamp, r.organization.schoolName, r.organization.province, r.organization.academicYear,
      r.totalStudents, r.summaryGender.male, r.summaryGender.female,
      ...DISABILITY_TYPES.map((d) => r.summaryCounts[d.key] || 0),
      r.headOfSpecialEd.fullName, r.headOfSpecialEd.position, r.headOfSpecialEd.phone, r.headOfSpecialEd.contactExtra,
      r.officer.fullName, r.officer.position, r.officer.phone, r.officer.contactExtra,
    ]);
    downloadCsv(headers, rows, prefix);
  }

  function downloadCsv(headers, rows, prefix) {
    const cell = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const csv = '\uFEFF' + [headers.map(cell).join(','), ...rows.map((r) => r.map(cell).join(','))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    triggerDownload(blob, `${prefix}-${new Date().toISOString().slice(0, 10)}.csv`);
    showToast(`ส่งออกไฟล์ CSV (${rows.length} รายการ) สำเร็จ`, 'success');
  }

  function exportJsonBackup() {
    const backup = {
      exportedAt: new Date().toISOString(),
      totalRecords: state.records.length,
      settings: state.settings,
      records: state.records,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8;' });
    triggerDownload(blob, `special-ed-backup-${new Date().toISOString().slice(0, 10)}.json`);
    showToast('ดาวน์โหลดไฟล์สำรองข้อมูล (JSON) สำเร็จ', 'success');
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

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

  function cleanDigits(val) { return String(val || '').replace(/\D/g, ''); }
  function isValidThaiPhone(phone) { return /^0\d{8,9}$/.test(cleanDigits(phone)); }

  function showToast(message, type = 'success') {
    toastBanner.textContent = message;
    toastBanner.className = `toast ${type}`;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastBanner.classList.add('hidden'), 3600);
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
