/**
 * البوابة الأكاديمية والتعليمية — معاهد الفراعنة العليا
 * Pharaohs Higher Institutes Smart Educational Portal - Web Frontend
 */

const DEFAULT_NEWS_TICKER_TEXT =
  'معاهد الفراعنة العليا للحاسب الآلي ونظم المعلومات والإدارة والسياحة والفنادق ★ لعام دراسي 2026-2027 • أهلاً بكم في البوابة الأكاديمية الرسمية لمعاهد الفراعنة العليا • نظم معلومات الأعمال (MIS) • إدارة الأعمال (BA) • علوم الحاسب (CS) • الشعبة العامة (GEN) • سياحة وإدارة الضيافة (THM) • الدراسات السياحية (TS) • إدارة الضيافة (HM) • إدارة الأعمال السياحية (TBA) • إدارة الفنادق (HOT) • الإرشاد السياحي (TG)';

// ========================================================
// الهيكل الرسمي للأقسام والشعب المعتمدة لكل فرقة دراسية
// ========================================================
const DEPARTMENTS_BY_YEAR = {
  1: [
    { code: 'MIS', name: 'نظم معلومات الأعمال' },
    { code: 'BA', name: 'إدارة الأعمال' },
    { code: 'CS', name: 'علوم الحاسب' },
    { code: 'GEN', name: 'عامة' }
  ],
  2: [
    { code: 'MIS', name: 'نظم معلومات الأعمال' },
    { code: 'BA', name: 'إدارة الأعمال' },
    { code: 'CS', name: 'علوم الحاسب' },
    { code: 'THM', name: 'سياحة وإدارة الضيافة' },
    { code: 'TG', name: 'الإرشاد السياحي' }
  ],
  3: [
    { code: 'MIS', name: 'نظم معلومات الأعمال' },
    { code: 'BA', name: 'إدارة الأعمال' },
    { code: 'CS', name: 'علوم الحاسب' },
    { code: 'TS', name: 'دراسات سياحية' },
    { code: 'HM', name: 'إدارة الضيافة' },
    { code: 'TG', name: 'إرشاد سياحي' }
  ],
  4: [
    { code: 'MIS', name: 'نظم معلومات الأعمال' },
    { code: 'BA', name: 'إدارة الأعمال' },
    { code: 'CS', name: 'علوم الحاسب' },
    { code: 'TBA', name: 'إدارة الأعمال السياحية' },
    { code: 'HOT', name: 'إدارة الفنادق' },
    { code: 'TG', name: 'الإرشاد السياحي' }
  ]
};

const ALL_OFFICIAL_DEPARTMENTS = [
  { code: 'MIS', name: 'نظم معلومات الأعمال' },
  { code: 'BA', name: 'إدارة الأعمال' },
  { code: 'CS', name: 'علوم الحاسب' },
  { code: 'GEN', name: 'عامة (الفرقة الأولى)' },
  { code: 'THM', name: 'سياحة وإدارة الضيافة (الفرقة الثانية)' },
  { code: 'TS', name: 'دراسات سياحية (الفرقة الثالثة)' },
  { code: 'HM', name: 'إدارة الضيافة (الفرقة الثالثة)' },
  { code: 'TBA', name: 'إدارة الأعمال السياحية (الفرقة الرابعة)' },
  { code: 'HOT', name: 'إدارة الفنادق (الفرقة الرابعة)' },
  { code: 'TG', name: 'الإرشاد السياحي' }
];

function getDepartmentsForYear(yearGroup) {
  const yg = Number(yearGroup);
  if (DEPARTMENTS_BY_YEAR[yg]) return DEPARTMENTS_BY_YEAR[yg];
  return ALL_OFFICIAL_DEPARTMENTS;
}

function coerceDepartmentForYearClient(deptCode, yearGroup) {
  const yg = Number(yearGroup) || 1;
  const c = String(deptCode || '').trim().toUpperCase();
  const list = DEPARTMENTS_BY_YEAR[yg] || DEPARTMENTS_BY_YEAR[1];
  if (list.some(d => d.code === c)) return c;

  if (yg === 1) {
    if (['THM', 'TS', 'HM', 'TBA', 'HOT', 'TG', 'GEN'].includes(c)) return 'GEN';
    return 'MIS';
  }
  if (yg === 2) {
    if (['TS', 'HM', 'TBA', 'HOT', 'THM', 'GEN'].includes(c)) return 'THM';
    return 'MIS';
  }
  if (yg === 3) {
    if (['THM', 'TBA', 'TS', 'GEN'].includes(c)) return 'TS';
    if (['HOT', 'HM'].includes(c)) return 'HM';
    return 'MIS';
  }
  if (yg === 4) {
    if (['TS', 'THM', 'TBA', 'GEN'].includes(c)) return 'TBA';
    if (['HM', 'HOT'].includes(c)) return 'HOT';
    return 'MIS';
  }
  return 'MIS';
}

function syncDepartmentSelectByYear(yearSelectId, deptSelectId, includeAllOption = false) {
  const yearEl = document.getElementById(yearSelectId);
  const deptEl = document.getElementById(deptSelectId);
  if (!deptEl) return;
  const yearVal = yearEl ? yearEl.value : 'ALL';
  const prevVal = deptEl.value;
  const depts = (yearVal && yearVal !== 'ALL' && DEPARTMENTS_BY_YEAR[Number(yearVal)])
    ? DEPARTMENTS_BY_YEAR[Number(yearVal)]
    : ALL_OFFICIAL_DEPARTMENTS;

  let html = includeAllOption ? `<option value="ALL">جميع الشعب والأقسام</option>` : '';
  html += depts.map(d => `<option value="${d.code}">${d.name} (${d.code})</option>`).join('');
  deptEl.innerHTML = html;

  if (includeAllOption && prevVal === 'ALL') {
    deptEl.value = 'ALL';
  } else if (depts.some(d => d.code === prevVal)) {
    deptEl.value = prevVal;
  } else if (yearVal && yearVal !== 'ALL') {
    deptEl.value = coerceDepartmentForYearClient(prevVal, Number(yearVal));
  } else if (depts.length > 0) {
    deptEl.value = depts[0].code;
  }
}

/**
 * تنظيف الأرقام القومية والأكواد الرقمية الطويلة من الصيغة العلمية في الإكسيل (مثل 3.07052E+13 أو .0)
 */
function cleanExcelNumericIdentifierClient(rawVal) {
  if (rawVal === undefined || rawVal === null) return '';
  if (typeof rawVal === 'number') {
    if (!Number.isFinite(rawVal)) return '';
    return Math.round(rawVal).toLocaleString('fullwide', { useGrouping: false });
  }
  let str = String(rawVal).trim();
  if (!str) return '';
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  const persianDigits = '۰۱۲۳۴۵۶۷۸۹';
  for (let i = 0; i < 10; i++) {
    str = str.replace(new RegExp(arabicDigits[i], 'g'), String(i))
             .replace(new RegExp(persianDigits[i], 'g'), String(i));
  }
  str = str.replace(/\.0+$/, '');
  if (/^[+-]?\d+(?:\.\d+)?e[+-]?\d+$/i.test(str)) {
    const num = Number(str);
    if (Number.isFinite(num)) {
      return Math.round(num).toLocaleString('fullwide', { useGrouping: false });
    }
  }
  return str;
}

/**
 * استخراج مصفوفة 2D نظيفة من ورقة SheetJS مع الحفاظ على الأرقام القومية المكونة من 14 رقماً من التحول إلى 3.07E+13
 */
function sheetToCleanMatrix(sheet) {
  if (!window.XLSX || !sheet) return [];
  const rawMatrix = window.XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: true });
  return (rawMatrix || []).map(row => {
    if (!Array.isArray(row)) return [];
    return row.map(cell => {
      if (typeof cell === 'number') {
        if (Number.isInteger(cell) || Math.abs(cell) >= 1e9) {
          return Math.round(cell).toLocaleString('fullwide', { useGrouping: false });
        }
        return String(cell);
      }
      if (cell === undefined || cell === null) return '';
      return String(cell).trim();
    });
  });
}

// ========================================================
// حالة التطبيق العامة (Application State)
// ========================================================
const state = {
  user: null, // { role: 'GUEST' | 'STUDENT' | 'DOCTOR' | 'ADMIN', data: {...} }
  currentRoute: 'home',
  activeDept: 'ALL',
  activeYear: 'ALL',
  authTab: 0, // 0: Student Login, 1: Doctor Login, 2: Admin Login
  lectures: [],
  books: [],
  bookSearchQuery: '',
  academicMaterialsTab: 'lectures', // 'lectures' | 'books'
  bookFilterDept: 'ALL',
  bookFilterYear: 'ALL',
  videos: [],
  cloudLinks: [],
  assignments: [],
  submissions: [],
  selectedSubmissionAssignmentId: 'ALL',
  submissionSearchQuery: '',
  exams: [],
  lectureSchedules: [],
  scheduleImages: [],
  siteSettings: {
    newsTickerText: DEFAULT_NEWS_TICKER_TEXT
  },
  activeScheduleTab: 'lectures', // 'lectures' | 'exams'
  scheduleFilterDept: 'ALL',
  scheduleFilterYear: 'ALL',
  examResults: [],
  myExamResults: [],
  myExamResultsSummary: null,
  myExamResultsScope: null,
  examResultsLoading: false,
  examResultsFilterDept: 'ALL',
  examResultsFilterYear: 'ALL',
  examResultsFilterType: 'ALL',
  examResultsUploadParsedRows: [],
  examResultsUploadFileName: '',
  activeViewExamSheetId: null,
  activeViewExamSheetSearch: '',
  students: [],
  deletedStudents: [],
  doctors: [],
  studentSearchQuery: '',
  studentFilterDept: 'ALL',
  studentFilterYear: 'ALL',
  studentFilterStatus: 'ALL',
  studentFilterBatch: 'ALL',
  studentsCurrentPage: 1,
  studentsPageSize: 100,
  studentLoginBlockedAlert: '',
  studentImportBatches: [],
  bulkImportRows: [],
  bulkImportSheets: [],
  bulkImportFileName: '',
  bulkImportUploadedCompleted: false,
  bulkEmbeddedCoursesRows: [],
  bulkCoursesImportRows: [],
  bulkCoursesGroupedPreview: [],
  bulkCoursesFileName: '',
  bulkCoursesUploadedCompleted: false,
  r2Files: [],
  courses: [],
  courseRegistrations: [],
  myRegistration: null,
  selectedCourseIds: [],
  courseRegYear: 'ALL',
  courseCategoryFilter: 'ALL',
  courseSearchQuery: '',
  isEditingRegistration: false,
  courseRules: {
    hoursPerCourse: 3,
    currentSemester: 'الفصل الدراسي الأول 2026/2027',
    academicAdvisor: 'الإرشاد الأكاديمي - معاهد الفراعنة العليا'
  },
  stats: {},
  health: {},
  searchQuery: '',
  chat: {
    activeRoomId: 'MIS-1',
    rooms: [],
    messages: [],
    inputMessage: '',
    attachedFile: null,
    isUploadingFile: false,
    filterDept: 'ALL',
    filterYear: 'ALL',
    autoPollInterval: null
  },
  aiTutor: {
    isOpenFloating: false,
    messages: [
      {
        role: 'assistant',
        text: 'أهلاً بك في المساعد الأكاديمي الذكي لمعاهد الفراعنة العليا! 🤖\nكيف يمكنني مساعدتك اليوم في شرح المقررات، ملخصات المحاضرات، أقسام المعاهد، أو لائحة الساعات المعتمدة؟',
        timestamp: new Date().toISOString()
      }
    ],
    isLoading: false,
    inputPrompt: ''
  },
  phoneOtp: {
    phone: '',
    channel: 'whatsapp', // 'whatsapp' | 'telegram'
    isVerified: false,
    timer: 60,
    interval: null,
    demoCode: '',
    whatsappLink: '',
    telegramLink: '',
    botUsername: 'pharaohs_university_otp_bot',
    whatsappPhone: '201012345678'
  },
  get telegramOtp() { return this.phoneOtp; },
  set telegramOtp(v) { this.phoneOtp = v; },
};

// ========================================================
// تهيئة التطبيق عند تحميل الصفحة
// ========================================================
document.addEventListener('DOMContentLoaded', async () => {
  // تهيئة مستمعي لوحة تحكم المطور السرية (#dev-control أو ?dev=1 أو Ctrl+Shift+L)
  initDevControlTriggers();

  // التحقق الفوري من حالة ترخيص وتشغيل النظام قبل عرض البيانات
  await fetchSystemLicenseStatus(true, false);

  // استعادة جلسة المستخدم من LocalStorage
  loadSavedSession();

  // عرض الواجهة فوراً برسم أولي للمستخدم
  updateUI();

  if (!state.license || state.license.status !== 'SUSPENDED') {
    // فحص حالة السيرفر و Cloudflare R2 وجلب البيانات الأساسية معاً
    await Promise.all([
      fetchHealthAndStats(),
      fetchAllInitialData()
    ]);

    // تحديث واجهة المستخدم بالبيانات وحالة السحابة الفعلية
    updateUI();
  }

  // إعداد مستمعي أحداث السحب والإفلات لـ R2
  setupDropZones();

  // مراقبة تلقائية لحالة الترخيص كل 30 ثانية لتنفيذ الإيقاف الفوري حتى للصفحات المفتوحة
  startLicenseStatusWatchdog();
});

// ========================================================
// استرجاع وحفظ الجلسات (Session Management)
// ========================================================
function loadSavedSession() {
  try {
    const saved = localStorage.getItem('pharaohs_user_session');
    if (saved) {
      state.user = JSON.parse(saved);
      state.currentRoute = state.user.role === 'ADMIN' ? 'admin' : 'lectures';
    } else {
      state.user = { role: 'GUEST', data: null };
      state.currentRoute = 'auth';
    }
  } catch (e) {
    state.user = { role: 'GUEST', data: null };
    state.currentRoute = 'auth';
  }
}

async function saveUserSession(role, data) {
  state.user = { role, data };
  localStorage.setItem('pharaohs_user_session', JSON.stringify(state.user));
  showToast(`مرحباً بك: ${data.fullName || data.name || 'في المنظومة'}`, 'success');
  state.currentRoute = role === 'ADMIN' ? 'admin' : 'lectures';
  state.chat.hasUserSwitchedRoom = false;
  state.chat.rooms = [];
  state.chat.messages = [];
  if (role === 'STUDENT' && data) {
    state.chat.activeRoomId = `${data.departmentCode || 'MIS'}-${data.yearGroup || 1}`;
  }
  updateUI();
  await Promise.all([
    fetchHealthAndStats(),
    fetchAllInitialData()
  ]);
  updateUI();
}

function logout() {
  localStorage.removeItem('pharaohs_user_session');
  state.user = { role: 'GUEST', data: null };
  state.students = [];
  state.lectures = [];
  state.books = [];
  state.videos = [];
  state.assignments = [];
  state.submissions = [];
  state.r2Files = [];
  state.courseRegistrations = [];
  state.myRegistration = null;
  state.selectedCourseIds = [];
  state.studentImportBatches = [];
  state.examResults = [];
  state.myExamResults = [];
  state.myExamResultsSummary = null;
  state.myExamResultsScope = null;
  state.chat.rooms = [];
  state.chat.messages = [];
  state.chat.hasUserSwitchedRoom = false;
  state.currentRoute = 'auth';
  showToast('تم تسجيل الخروج بنجاح', 'info');
  updateUI();
}

// ========================================================
// جلب البيانات من الخادم (API Calls)
// ========================================================
async function fetchHealthAndStats() {
  try {
    const [hRes, sRes] = await Promise.all([
      fetch('/api/health'),
      fetch('/api/stats')
    ]);
    if (hRes.ok) state.health = await hRes.json();
    if (sRes.ok) {
      const sData = await sRes.json();
      state.stats = sData.stats || {};
    }
  } catch (e) {
    console.warn('Stats fetch warning:', e);
  }
}

async function fetchAllInitialData() {
  try {
    const callerHeaders = getCallerAuthHeaders(false);
    const [lRes, bRes, vRes, lnkRes, aRes, eRes, lsRes, siRes, sRes, dRes, fRes, cRes, setRes] = await Promise.all([
      fetch('/api/lectures', { headers: callerHeaders }).catch(() => ({ ok: false })),
      fetch('/api/books', { headers: callerHeaders }).catch(() => ({ ok: false })),
      fetch('/api/videos', { headers: callerHeaders }).catch(() => ({ ok: false })),
      fetch('/api/links', { headers: callerHeaders }).catch(() => ({ ok: false })),
      fetch('/api/assignments', { headers: callerHeaders }).catch(() => ({ ok: false })),
      fetch('/api/exams').catch(() => ({ ok: false })),
      fetch('/api/lecture-schedules').catch(() => ({ ok: false })),
      fetch('/api/schedule-images').catch(() => ({ ok: false })),
      fetch('/api/students', { headers: callerHeaders }).catch(() => ({ ok: false })),
      fetch('/api/doctors').catch(() => ({ ok: false })),
      (state.user && state.user.role === 'ADMIN')
        ? fetch('/api/files', { headers: callerHeaders }).catch(() => ({ ok: false }))
        : Promise.resolve({ ok: false }),
      fetch('/api/courses', { headers: callerHeaders }).catch(() => ({ ok: false })),
      fetch('/api/settings').catch(() => ({ ok: false }))
    ]);

    if (lRes.ok) {
      const data = await lRes.json();
      state.lectures = data.lectures || [];
    } else {
      state.lectures = [];
    }
    if (bRes && bRes.ok) {
      const data = await bRes.json();
      state.books = data.books || [];
    } else {
      state.books = [];
    }
    if (vRes.ok) {
      const data = await vRes.json();
      state.videos = data.videos || [];
    } else {
      state.videos = [];
    }
    if (lnkRes && lnkRes.ok) {
      const data = await lnkRes.json();
      state.cloudLinks = data.links || [];
    } else {
      state.cloudLinks = [];
    }
    if (aRes.ok) {
      const data = await aRes.json();
      state.assignments = data.assignments || [];
    } else {
      state.assignments = [];
    }
    if (eRes.ok) {
      const data = await eRes.json();
      state.exams = data.exams || [];
    }
    if (lsRes && lsRes.ok) {
      const data = await lsRes.json();
      state.lectureSchedules = data.lectureSchedules || [];
    }
    if (siRes && siRes.ok) {
      const data = await siRes.json();
      state.scheduleImages = data.scheduleImages || [];
    }
    if (sRes.ok) {
      const data = await sRes.json();
      state.students = data.students || [];
      state.deletedStudents = data.deletedStudents || [];
    } else {
      state.students = [];
      state.deletedStudents = [];
    }
    if (dRes && dRes.ok) {
      const data = await dRes.json();
      state.doctors = data.doctors || [];
    }
    if (fRes.ok) {
      const data = await fRes.json();
      state.r2Files = data.files || [];
      if (Array.isArray(data.links)) {
        state.cloudLinks = data.links;
      }
    } else {
      state.r2Files = [];
    }
    if (cRes && cRes.ok) {
      const data = await cRes.json();
      state.courses = data.courses || [];
      if (data.rules) state.courseRules = data.rules;
    }
    if (setRes && setRes.ok) {
      const data = await setRes.json();
      if (data && data.settings) {
        state.siteSettings = {
          ...state.siteSettings,
          ...data.settings
        };
      }
    }

    // التحقق الفوري مما إذا كان الطالب المسجل حالياً قد تم حظره بواسطة مسؤول النظام
    if (state.user && state.user.role === 'STUDENT') {
      await verifyActiveStudentNotBlocked();
    }

    if (state.user && state.user.role === 'ADMIN') {
      await fetchStudentImportBatches();
    }

    if (state.user && state.user.role !== 'GUEST') {
      fetchChatRooms();
      fetchSubmissions();
      await fetchCourseRegistrationData();
      await fetchExamResultsData(false);
    }
  } catch (e) {
    console.error('Initial data fetch error:', e);
  }
}

async function fetchStudentImportBatches() {
  if (!state.user || state.user.role !== 'ADMIN') {
    state.studentImportBatches = [];
    return;
  }
  try {
    const res = await fetch('/api/students/batches', {
      headers: getAdminAuthHeaders()
    });
    if (res.ok) {
      const data = await res.json();
      state.studentImportBatches = data.batches || [];
    }
  } catch (e) {
    console.warn('Fetch import batches warning:', e);
  }
}

const DEFAULT_STUDENT_BLOCK_MESSAGE = 'يرجى التواصل مع شؤون الطلاب لأنه يوجد مشكلة بخصوص بياناتك.';

function escapeHtmlClient(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// يسمح فقط بروابط http/https داخل سمات href (حماية من javascript: و data:)
function safeUrlClient(url) {
  const u = String(url || '').trim();
  if (/^https?:\/\//i.test(u)) return escapeHtmlClient(u);
  return '#';
}

async function verifyActiveStudentNotBlocked() {
  if (!state.user || state.user.role !== 'STUDENT' || !state.user.data) return false;
  try {
    const natId = encodeURIComponent(state.user.data.nationalId || '');
    const code = encodeURIComponent(state.user.data.studentCode || '');
    const res = await fetch(`/api/auth/student/status?nationalId=${natId}&studentCode=${code}`);
    if (!res.ok) return false;
    const data = await res.json();
    if (data && data.isBlocked) {
      const reason = data.blockReason || DEFAULT_STUDENT_BLOCK_MESSAGE;
      localStorage.removeItem('pharaohs_user_session');
      state.user = { role: 'GUEST', data: null };
      state.authTab = 0;
      state.currentRoute = 'auth';
      state.studentLoginBlockedAlert = reason;
      showToast(reason, 'error');
      updateUI();
      return true;
    }
  } catch (e) {
    console.warn('Student status check warning:', e);
  }
  return false;
}

async function fetchCourseRegistrationData() {
  try {
    const callerHeaders = getCallerAuthHeaders(false);
    if (state.user && state.user.role === 'STUDENT' && state.user.data && state.user.data.studentCode) {
      const res = await fetch(`/api/courses/my-registration?studentCode=${encodeURIComponent(state.user.data.studentCode)}`, {
        headers: callerHeaders
      });
      if (res.ok) {
        const data = await res.json();
        if (data.registered && data.registration) {
          state.myRegistration = data.registration;
          state.selectedCourseIds = data.registration.registeredCourseIds || [];
        } else {
          state.myRegistration = null;
          state.selectedCourseIds = [];
        }
      }
    }
    if (state.user && (state.user.role === 'ADMIN' || state.user.role === 'DOCTOR')) {
      const res = await fetch('/api/courses/registrations', {
        headers: callerHeaders
      });
      if (res.ok) {
        const data = await res.json();
        state.courseRegistrations = data.registrations || [];
      }
    }
  } catch (e) {
    console.warn('Course registration data fetch warning:', e);
  }
}

async function fetchSubmissions() {
  try {
    if (!state.user || state.user.role === 'GUEST') {
      state.submissions = [];
      return;
    }
    const query = state.user.role === 'STUDENT' ? `?studentCode=${encodeURIComponent(state.user.data?.studentCode || '')}` : '';
    const res = await fetch(`/api/submissions${query}`, {
      headers: getCallerAuthHeaders(false)
    });
    if (res.ok) {
      const data = await res.json();
      state.submissions = data.submissions || [];
    } else {
      state.submissions = [];
    }
  } catch (e) {
    console.warn('Submissions fetch error:', e);
  }
}

// ========================================================
// التوجيه وتحديث الواجهة (Routing & UI Updates)
// ========================================================
const GUEST_ALLOWED_ROUTES = ['auth', 'exams', 'ai-tutor'];

function navigateTo(route) {
  const role = state.user ? state.user.role : 'GUEST';
  let targetRoute = route;

  if (targetRoute === 'books') {
    state.academicMaterialsTab = 'books';
    targetRoute = 'lectures';
  }

  if (role === 'GUEST') {
    if (!GUEST_ALLOWED_ROUTES.includes(targetRoute)) {
      targetRoute = 'auth';
    }
  } else if (role === 'DOCTOR' && targetRoute === 'courses') {
    showToast('تسجيل المواد والساعات غير متاح لحساب عضو هيئة التدريس', 'info');
    targetRoute = 'lectures';
  } else if (role !== 'ADMIN' && targetRoute === 'cloudflare') {
    showToast('إدارة سحابة R2 مخصصة لمسؤول النظام فقط', 'info');
    targetRoute = 'lectures';
  } else if (targetRoute === 'home') {
    targetRoute = role === 'ADMIN' ? 'admin' : 'lectures';
  }

  state.currentRoute = targetRoute;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  updateUI();
  if (targetRoute === 'results' && state.user && state.user.role !== 'GUEST') {
    fetchExamResultsData(true);
  }
  if (targetRoute === 'chat' && state.user && state.user.role !== 'GUEST') {
    fetchChatRooms();
  }
  if (state.user && state.user.role === 'STUDENT') {
    verifyActiveStudentNotBlocked();
  }
}

function renderNewsTickerBar() {
  const displayEl = document.getElementById('newsTickerTextDisplay');
  const editBtn = document.getElementById('newsTickerEditBtn');
  if (displayEl) {
    displayEl.textContent = (state.siteSettings && state.siteSettings.newsTickerText)
      ? state.siteSettings.newsTickerText
      : DEFAULT_NEWS_TICKER_TEXT;
  }
  if (editBtn) {
    const isAdmin = state.user && state.user.role === 'ADMIN';
    if (isAdmin) editBtn.classList.remove('hidden');
    else editBtn.classList.add('hidden');
  }
}

function openAdminNewsTickerModal() {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('تعديل شريط الأخبار مخصص لمسؤول النظام فقط', 'error');
    return;
  }
  const input = document.getElementById('adminNewsTickerInput');
  if (input) {
    input.value = (state.siteSettings && state.siteSettings.newsTickerText) || DEFAULT_NEWS_TICKER_TEXT;
  }
  openModal('adminNewsTickerModal');
}

function openAdminChangePasswordModal() {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('تغيير كلمة المرور مخصص لمسؤول النظام فقط', 'error');
    return;
  }
  ['adminCurrentPasswordInput', 'adminNewPasswordInput', 'adminConfirmPasswordInput'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  openModal('adminChangePasswordModal');
}

async function handleAdminChangePasswordSubmit(e) {
  e.preventDefault();
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('هذه الصلاحية مخصصة لمسؤول النظام فقط', 'error');
    return;
  }
  const current = document.getElementById('adminCurrentPasswordInput')?.value || '';
  const next = document.getElementById('adminNewPasswordInput')?.value || '';
  const confirmPass = document.getElementById('adminConfirmPasswordInput')?.value || '';
  if (!current.trim() || !next.trim() || !confirmPass.trim()) {
    showToast('يرجى ملء كل الحقول', 'error');
    return;
  }
  if (next.trim().length < 8) {
    showToast('كلمة المرور الجديدة يجب ألا تقل عن 8 أحرف', 'error');
    return;
  }
  if (next !== confirmPass) {
    showToast('تأكيد كلمة المرور الجديدة غير متطابق', 'error');
    return;
  }
  const btn = document.getElementById('adminChangePasswordSubmitBtn');
  if (btn) btn.disabled = true;
  try {
    const res = await fetch('/api/admin/change-password', {
      method: 'POST',
      headers: getAdminAuthHeaders(),
      body: JSON.stringify({ currentPassword: current, newPassword: next })
    });
    const data = await res.json();
    if (res.ok && data.success) {
      closeModal('adminChangePasswordModal');
      showToast('تم تغيير كلمة مرور الأدمن وحفظها بشكل دائم ✓', 'success');
    } else {
      showToast(data.error || 'تعذر تغيير كلمة المرور', 'error');
    }
  } catch (err) {
    showToast('حدث خطأ أثناء الاتصال بالسيرفر', 'error');
  } finally {
    if (btn) btn.disabled = false;
  }
}

function resetDefaultNewsTickerInput() {
  const input = document.getElementById('adminNewsTickerInput');
  if (input) input.value = DEFAULT_NEWS_TICKER_TEXT;
}

async function handleSaveNewsTickerSubmit(e) {
  e.preventDefault();
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('هذه الصلاحية مخصصة لمسؤول النظام فقط', 'error');
    return;
  }
  const text = document.getElementById('adminNewsTickerInput')?.value.trim() || '';
  if (!text) {
    showToast('يرجى كتابة نص شريط الأخبار أولاً', 'error');
    return;
  }
  const btn = document.getElementById('saveNewsTickerSubmitBtn');
  if (btn) btn.disabled = true;
  try {
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: getAdminAuthHeaders(),
      body: JSON.stringify({ newsTickerText: text })
    });
    const data = await res.json();
    if (res.ok && data.success) {
      state.siteSettings = data.settings || { newsTickerText: text };
      renderNewsTickerBar();
      closeModal('adminNewsTickerModal');
      showToast('تم تحديث شريط الأخبار وحفظه سحابياً بنجاح ✓', 'success');
    } else {
      showToast(data.error || 'تعذر حفظ شريط الأخبار', 'error');
    }
  } catch (err) {
    showToast('حدث خطأ أثناء الاتصال بالسيرفر لحفظ الشريط', 'error');
  } finally {
    if (btn) btn.disabled = false;
  }
}

function updateUI() {
  renderNewsTickerBar();
  renderNavLinks();
  renderAuthHeaderControls();
  renderCurrentView();
  // إعادة تشغيل أيقونات Lucide
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

function renderNavLinks() {
  const desktopNav = document.getElementById('mainNavLinks');
  const mobileNav = document.getElementById('mobileNavLinks');
  if (!desktopNav) return;

  const role = state.user ? state.user.role : 'GUEST';
  let links = [];

  if (role === 'GUEST') {
    // قبل تسجيل الدخول: إظهار الجداول والمساعد الذكي فقط (وزر تسجيل الدخول يظهر مرة واحدة فقط في الهيدر)
    links = [
      { id: 'exams', label: 'الجداول', icon: 'calendar' },
      { id: 'ai-tutor', label: 'المساعد الذكي 🤖', icon: 'sparkles' },
    ];
  } else if (role === 'STUDENT') {
    links = [
      { id: 'results', label: 'النتائج', icon: 'award' },
      { id: 'ai-tutor', label: 'المساعد الذكي 🤖', icon: 'sparkles' },
      { id: 'chat', label: 'غرفة فرقتي 💬', icon: 'message-square' },
      { id: 'lectures', label: 'مراجع ومواد علمية', icon: 'book-open' },
      { id: 'courses', label: 'تسجيل المواد والساعات', icon: 'calendar-check' },
      { id: 'assignments', label: 'الواجبات والتسليمات', icon: 'file-check-2' },
      { id: 'exams', label: 'الجداول', icon: 'calendar' },
      { id: 'card', label: 'الكارنيه الجامعي', icon: 'credit-card' },
    ];
  } else if (role === 'DOCTOR') {
    links = [
      { id: 'results', label: 'النتائج', icon: 'award' },
      { id: 'ai-tutor', label: 'المساعد الذكي 🤖', icon: 'sparkles' },
      { id: 'chat', label: 'غرف الدردشة 💬', icon: 'message-square' },
      { id: 'lectures', label: 'مراجع ومواد علمية', icon: 'book-open' },
      { id: 'students', label: 'الطلاب والمواد', icon: 'users' },
      { id: 'assignments', label: 'التكليفات', icon: 'file-plus' },
      { id: 'submissions', label: 'تسليمات الطلاب', icon: 'check-square' },
      { id: 'exams', label: 'الجداول', icon: 'calendar' },
    ];
  } else if (role === 'ADMIN') {
    links = [
      { id: 'admin', label: 'الصفحة الرئيسية', icon: 'home' },
      { id: 'students', label: 'شؤون الطلاب', icon: 'users' },
      { id: 'doctors', label: 'الدكاترة', icon: 'graduation-cap' },
      { id: 'results', label: 'النتائج', icon: 'award' },
      { id: 'ai-tutor', label: 'المساعد الذكي 🤖', icon: 'sparkles' },
      { id: 'chat', label: 'غرف الدردشة 💬', icon: 'message-square' },
      { id: 'courses', label: 'تسجيل المواد والساعات', icon: 'calendar-check' },
      { id: 'lectures', label: 'مراجع ومواد علمية', icon: 'book-open' },
      { id: 'assignments', label: 'التكليفات', icon: 'file-plus' },
      { id: 'submissions', label: 'تسليمات الطلاب', icon: 'file-check' },
      { id: 'exams', label: 'الجداول', icon: 'calendar' },
      { id: 'cloudflare', label: 'سحابة R2', icon: 'cloud' },
    ];
  }

  const renderButtons = (container, isMobile = false) => {
    container.innerHTML = links.map(link => {
      const isActive = state.currentRoute === link.id || (link.id === 'lectures' && state.currentRoute === 'books');
      const baseClass = isMobile 
        ? "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition"
        : "flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] xl:text-xs font-bold whitespace-nowrap shrink-0 transition";
      
      const activeClass = isActive
        ? "bg-pharaoh-gold text-pharaoh-navyDark shadow-md shadow-pharaoh-gold/20"
        : "text-slate-200 hover:text-pharaoh-gold hover:bg-white/5";

      return `
        <button onclick="navigateTo('${link.id}')" class="${baseClass} ${activeClass}">
          <i data-lucide="${link.icon}" class="w-3.5 h-3.5 shrink-0"></i>
          <span>${link.label}</span>
        </button>
      `;
    }).join('');
  };

  renderButtons(desktopNav, false);
  renderButtons(mobileNav, true);
}

function renderAuthHeaderControls() {
  const container = document.getElementById('authHeaderControls');
  if (!container) return;

  const role = state.user ? state.user.role : 'GUEST';

  if (role === 'GUEST') {
    container.innerHTML = `
      <button onclick="navigateTo('auth')" class="px-4 py-2 bg-pharaoh-gold text-pharaoh-navyDark rounded-xl text-xs sm:text-sm font-black shadow-md hover:bg-amber-400 transition flex items-center gap-2">
        <i data-lucide="log-in" class="w-4 h-4"></i>
        <span>تسجيل الدخول</span>
      </button>
    `;
  } else {
    const roleBadge = 
      role === 'ADMIN' ? '👑 مسؤول النظام' :
      role === 'DOCTOR' ? '👨‍🏫 عضو هيئة التدريس' : '🎓 طالب';
    
    const userName = state.user.data.fullName || state.user.data.name || 'المستخدم';

    container.innerHTML = `
      <div class="flex items-center gap-2 bg-pharaoh-navyLight/80 border border-pharaoh-gold/30 px-3 py-1.5 rounded-2xl">
        <div class="text-right hidden sm:block">
          <p class="text-xs font-black text-pharaoh-goldLight leading-tight truncate max-w-[140px]">${userName}</p>
          <p class="text-[10px] text-slate-300 font-semibold">${roleBadge}</p>
        </div>
        <button onclick="logout()" title="تسجيل الخروج" class="p-2 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-xl transition">
          <i data-lucide="log-out" class="w-4 h-4"></i>
        </button>
      </div>
    `;
  }
}

function renderCurrentView() {
  const container = document.getElementById('appContainer');
  if (!container) return;

  // إيقاف أي التزام بالـ Polling إن وجد عند تغيير الصفحة
  stopChatAutoPoll();

  const role = state.user ? state.user.role : 'GUEST';
  if (role === 'GUEST' && !GUEST_ALLOWED_ROUTES.includes(state.currentRoute)) {
    state.currentRoute = 'auth';
  }

  switch (state.currentRoute) {
    case 'auth':
      container.innerHTML = getAuthViewHTML();
      break;
    case 'ai-tutor':
      container.innerHTML = getAiTutorViewHTML();
      setTimeout(initAiTutorScrollAndFocus, 50);
      break;
    case 'lectures':
    case 'books':
      container.innerHTML = getAcademicMaterialsHubViewHTML();
      break;
    case 'chat':
      container.innerHTML = getChatRoomsViewHTML();
      setTimeout(initChatScrollAndFocus, 50);
      startChatAutoPoll();
      break;
    case 'courses':
      container.innerHTML = getCourseRegistrationViewHTML();
      break;
    case 'assignments':
      container.innerHTML = getAssignmentsViewHTML();
      break;
    case 'submissions':
      container.innerHTML = getSubmissionsViewHTML();
      break;
    case 'exams':
      container.innerHTML = getExamsViewHTML();
      break;
    case 'results':
      container.innerHTML = getExamResultsViewHTML();
      break;
    case 'card':
      container.innerHTML = getStudentCardViewHTML();
      setTimeout(initStudentCardVisuals, 50);
      break;
    case 'admin':
      container.innerHTML = getAdminDashboardViewHTML();
      break;
    case 'students':
      container.innerHTML = getStudentsListViewHTML();
      break;
    case 'doctors':
      container.innerHTML = getDoctorsListViewHTML();
      break;
    case 'cloudflare':
      container.innerHTML = getCloudflareManagerViewHTML();
      break;
    default:
      container.innerHTML = role === 'GUEST' ? getAuthViewHTML() : getLecturesViewHTML();
      break;
  }

  // شريط تنبيه حاسم لمسؤول النظام عند تعطل الحفظ السحابي على R2 (مثل خطأ 401 Unauthorized) مع أزرار النسخ الاحتياطي والاستعادة
  if (role === 'ADMIN' && state.currentRoute !== 'auth') {
    const alertBannerHTML = getAdminCloudPersistenceAlertHTML();
    if (alertBannerHTML) {
      container.innerHTML = alertBannerHTML + container.innerHTML;
    }
  }
}

function getAdminCloudPersistenceAlertHTML() {
  const cp = state.health?.cloudPersistence || state.stats?.cloudPersistence;
  if (!cp) return '';
  const isHealthy = Boolean(cp.isHealthy || (!cp.authError && !cp.lastError && cp.source && cp.source !== 'local'));
  if (isHealthy) return '';

  const isAuthErr = Boolean(cp.authError || cp.r2Status === 'auth_error' || String(cp.lastError || '').includes('401') || String(cp.lastError || '').toLowerCase().includes('unauthorized'));
  return `
    <div class="mb-6 bg-rose-50 border-2 border-rose-300 rounded-3xl p-4 sm:p-5 shadow-md text-right space-y-3">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="flex items-start gap-3">
          <div class="w-11 h-11 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow">
            <i data-lucide="alert-triangle" class="w-6 h-6"></i>
          </div>
          <div class="space-y-1">
            <h4 class="font-black text-sm sm:text-base text-rose-900">
              ${isAuthErr
                ? '⚠️ تنبيه هام: مفاتيح Cloudflare R2 مرفوضة (401 Unauthorized) — الحفظ السحابي متوقف حالياً!'
                : '⚠️ تنبيه هام: الحفظ السحابي على Cloudflare R2 غير متصل حالياً'}
            </h4>
            <p class="text-xs text-rose-800 leading-relaxed">
              ${isAuthErr
                ? 'أي شيتات أو طلاب أو دكاترة أو محاضرات يتم رفعها الآن تُحفظ مؤقتاً فقط وستُمسح عند إعادة تشغيل السيرفر أو رفع تحديث من GitHub! <strong>الحل النهائي:</strong> أنشئ <strong>R2 API Token</strong> جديد (بصلاحية Object Read & Write) من لوحة Cloudflare، وأضف <code>R2_ACCESS_KEY_ID</code> و <code>R2_SECRET_ACCESS_KEY</code> داخل <strong>Environment Variables</strong> على منصة Render (ولا ترفعهما داخل GitHub).'
                : escapeHtmlClient(cp.lastError || 'تعذر الاتصال بحاوية Cloudflare R2 حالياً — يُنصح بتنزيل نسخة احتياطية قبل رفع أي تحديث.')}
            </p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2 shrink-0">
          <button type="button" onclick="triggerManualCloudSync()" class="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs rounded-xl shadow flex items-center gap-1.5 transition">
            <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i>
            <span>اختبار الاتصال والمزامنة</span>
          </button>
          <button type="button" onclick="downloadFullDatabaseBackup()" class="px-3.5 py-2 bg-pharaoh-navy hover:bg-pharaoh-navyLight text-pharaoh-gold font-black text-xs rounded-xl shadow flex items-center gap-1.5 transition">
            <i data-lucide="download" class="w-3.5 h-3.5"></i>
            <span>تنزيل نسخة احتياطية كاملة</span>
          </button>
          <button type="button" onclick="triggerRestoreDatabaseBackup()" class="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-black text-xs rounded-xl flex items-center gap-1.5 transition">
            <i data-lucide="upload" class="w-3.5 h-3.5"></i>
            <span>استعادة نسخة</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

// ========================================================
// شاشات العرض المضمنة (HTML View Generators)
// ========================================================

/**
 * 1. شاشة الدخول والتسجيل (Auth View)
 */
function getAuthViewHTML() {
  return `
    <div class="max-w-4xl mx-auto py-4">
      
      <!-- Welcome Hero Banner -->
      <div class="bg-gradient-to-br from-pharaoh-navy via-pharaoh-navyDark to-pharaoh-navyLight text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-pharaoh-gold/30 text-center relative overflow-hidden mb-8">
        <div class="absolute -right-16 -top-16 w-52 h-52 bg-pharaoh-gold/10 rounded-full blur-3xl pointer-events-none"></div>
        <div class="w-24 h-24 mx-auto mb-4 rounded-2xl bg-white p-1.5 shadow-xl border-2 border-pharaoh-gold overflow-hidden flex items-center justify-center">
          <img src="/assets/logo.jpg" alt="شعار معاهد الفراعنة العليا" class="w-full h-full object-contain">
        </div>
        <h2 class="text-2xl sm:text-3xl font-black text-pharaoh-goldLight">
          مرحباً بكم في معاهد الفراعنة العليا
        </h2>
      </div>

      <!-- Auth Box Card -->
      <div class="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
        
        <!-- Auth Tabs Header (تم إلغاء قيد الطالب الذاتي - الإضافة للأدمن فقط) -->
        <div class="grid grid-cols-3 bg-pharaoh-navyDark text-slate-300 border-b border-pharaoh-gold/30 text-xs sm:text-sm font-bold text-center">
          <button onclick="switchAuthTab(0)" class="py-3.5 px-2 transition flex items-center justify-center gap-1.5 ${state.authTab === 0 ? 'bg-pharaoh-navy text-pharaoh-gold border-b-2 border-pharaoh-gold' : 'hover:bg-white/5'}">
            <i data-lucide="badge-check" class="w-4 h-4"></i>
            <span>دخول الطلاب</span>
          </button>
          <button onclick="switchAuthTab(1)" class="py-3.5 px-2 transition flex items-center justify-center gap-1.5 ${state.authTab === 1 ? 'bg-pharaoh-navy text-pharaoh-gold border-b-2 border-pharaoh-gold' : 'hover:bg-white/5'}">
            <i data-lucide="graduation-cap" class="w-4 h-4"></i>
            <span>دخول الدكاترة</span>
          </button>
          <button onclick="switchAuthTab(2)" class="py-3.5 px-2 transition flex items-center justify-center gap-1.5 ${state.authTab === 2 ? 'bg-pharaoh-navy text-pharaoh-gold border-b-2 border-pharaoh-gold' : 'hover:bg-white/5'}">
            <i data-lucide="shield" class="w-4 h-4"></i>
            <span>مسؤول النظام</span>
          </button>
        </div>

        <!-- Auth Body Content -->
        <div class="p-6 sm:p-8">
          ${getAuthTabContentHTML()}
        </div>

      </div>

      <!-- Academic Departments Directory -->
      <div class="mt-8 bg-white rounded-3xl shadow-sm border border-slate-200 p-6 sm:p-7 space-y-5">
        <div class="text-center space-y-1">
          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pharaoh-gold/15 text-pharaoh-navyDark text-[11px] font-black border border-pharaoh-gold/40">
            <i data-lucide="building-2" class="w-3.5 h-3.5 text-pharaoh-goldDark"></i>
            الأقسام والشعب الأكاديمية بالمعاهد
          </span>
          <h3 class="text-lg sm:text-xl font-black text-pharaoh-navy">الأقسام والشعب المعتمدة لكل فرقة دراسية في معاهد الفراعنة العليا</h3>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-right">
          <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 hover:border-pharaoh-gold/60 transition space-y-2">
            <div class="flex items-center justify-between">
              <span class="font-black text-sm text-pharaoh-navy">الفرقة الأولى</span>
              <span class="text-[10px] font-black px-2 py-0.5 rounded-lg bg-pharaoh-navy text-pharaoh-gold">4 شعب</span>
            </div>
            <ul class="space-y-1 text-xs font-bold text-slate-700">
              <li>• نظم معلومات الأعمال (MIS)</li>
              <li>• إدارة الأعمال (BA)</li>
              <li>• علوم الحاسب (CS)</li>
              <li>• عامة (GEN)</li>
            </ul>
          </div>

          <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 hover:border-pharaoh-gold/60 transition space-y-2">
            <div class="flex items-center justify-between">
              <span class="font-black text-sm text-pharaoh-navy">الفرقة الثانية</span>
              <span class="text-[10px] font-black px-2 py-0.5 rounded-lg bg-pharaoh-navy text-pharaoh-gold">5 شعب</span>
            </div>
            <ul class="space-y-1 text-xs font-bold text-slate-700">
              <li>• نظم معلومات الأعمال (MIS)</li>
              <li>• إدارة الأعمال (BA)</li>
              <li>• علوم الحاسب (CS)</li>
              <li>• سياحة وإدارة الضيافة (THM)</li>
              <li>• الإرشاد السياحي (TG)</li>
            </ul>
          </div>

          <div class="p-4 rounded-2xl bg-amber-50/50 border border-amber-200/80 hover:border-pharaoh-gold transition space-y-2">
            <div class="flex items-center justify-between">
              <span class="font-black text-sm text-pharaoh-navy">الفرقة الثالثة</span>
              <span class="text-[10px] font-black px-2 py-0.5 rounded-lg bg-pharaoh-navy text-pharaoh-gold">6 شعب</span>
            </div>
            <ul class="space-y-1 text-xs font-bold text-slate-700">
              <li>• نظم معلومات الأعمال (MIS)</li>
              <li>• إدارة الأعمال (BA)</li>
              <li>• علوم الحاسب (CS)</li>
              <li>• دراسات سياحية (TS)</li>
              <li>• إدارة الضيافة (HM)</li>
              <li>• إرشاد سياحي (TG)</li>
            </ul>
          </div>

          <div class="p-4 rounded-2xl bg-amber-50/50 border border-amber-200/80 hover:border-pharaoh-gold transition space-y-2">
            <div class="flex items-center justify-between">
              <span class="font-black text-sm text-pharaoh-navy">الفرقة الرابعة</span>
              <span class="text-[10px] font-black px-2 py-0.5 rounded-lg bg-pharaoh-navy text-pharaoh-gold">6 شعب</span>
            </div>
            <ul class="space-y-1 text-xs font-bold text-slate-700">
              <li>• نظم معلومات الأعمال (MIS)</li>
              <li>• إدارة الأعمال (BA)</li>
              <li>• علوم الحاسب (CS)</li>
              <li>• إدارة الأعمال السياحية (TBA)</li>
              <li>• إدارة الفنادق (HOT)</li>
              <li>• الإرشاد السياحي (TG)</li>
            </ul>
          </div>
        </div>
      </div>

    </div>
  `;
}

function switchAuthTab(tabIndex) {
  state.authTab = tabIndex;
  updateUI();
}

function getAuthTabContentHTML() {
  if (state.authTab === 0) {
    // 1. تسجيل دخول الطلاب (بالرقم القومي + الكود الجامعي فقط)
    return `
      <form onsubmit="handleStudentLoginSubmit(event)" class="space-y-5 max-w-md mx-auto">
        <div class="text-center space-y-1">
          <h3 class="text-xl font-black text-slate-800">تسجيل دخول الطلاب</h3>
          <p class="text-xs text-slate-500">أدخل الرقم القومي (14 رقماً) والكود الجامعي الصادر لك من شؤون الطلاب</p>
        </div>

        <!-- Blocked Account Prominent Alert Box -->
        <div id="studentBlockedAlertBox" class="${state.studentLoginBlockedAlert ? '' : 'hidden'} bg-rose-50 border-2 border-rose-400 rounded-2xl p-4 shadow-md space-y-2">
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-start gap-3">
              <div class="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow">
                <i data-lucide="ban" class="w-5 h-5"></i>
              </div>
              <div class="text-right">
                <h4 class="text-sm font-black text-rose-800">تم حظر حسابك من دخول المنظومة</h4>
                <p id="studentBlockedAlertMessage" class="text-xs sm:text-sm font-bold text-rose-900 mt-1 leading-relaxed">
                  ${escapeHtmlClient(state.studentLoginBlockedAlert)}
                </p>
              </div>
            </div>
            <button type="button" onclick="dismissStudentBlockedAlert()" class="text-rose-400 hover:text-rose-700 p-1 rounded-lg" title="إغلاق التنبيه">
              <i data-lucide="x" class="w-4 h-4"></i>
            </button>
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1.5">الرقم القومي المصري (14 رقماً) *</label>
          <div class="relative">
            <input 
              type="text" 
              id="studentLoginNationalId" 
              required 
              maxlength="14"
              placeholder="أدخل الرقم القومي (14 رقماً)" 
              oninput="handleNationalIdLiveCheck(this.value, 'studentLoginIdFeedback')"
              class="w-full pl-4 pr-11 py-3 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-pharaoh-gold focus:border-pharaoh-gold outline-none font-mono"
            >
            <div class="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400">
              <i data-lucide="fingerprint" class="w-5 h-5"></i>
            </div>
          </div>
          <!-- Live Validation Feedback Box -->
          <div id="studentLoginIdFeedback" class="mt-1.5 text-xs"></div>
        </div>

        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1.5">الكود الجامعي للطالب *</label>
          <div class="relative">
            <input 
              type="text" 
              id="studentLoginCode" 
              required 
              placeholder="أدخل الكود الجامعي الخاص بك" 
              class="w-full pl-4 pr-11 py-3 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-pharaoh-gold focus:border-pharaoh-gold outline-none font-mono uppercase"
            >
            <div class="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400">
              <i data-lucide="key-round" class="w-5 h-5"></i>
            </div>
          </div>
        </div>

        <button type="submit" id="studentLoginBtn" class="w-full py-3 bg-pharaoh-navy hover:bg-pharaoh-navyLight text-pharaoh-gold font-black rounded-xl shadow-lg transition flex items-center justify-center gap-2">
          <i data-lucide="log-in" class="w-5 h-5"></i>
          <span>تسجيل الدخول للمنظومة</span>
        </button>
      </form>
    `;
  } else if (state.authTab === 1) {
    // 2. بوابة أعضاء هيئة التدريس (الدكاترة المضافين بواسطة الأدمن فقط)
    return `
      <form onsubmit="handleDoctorLoginSubmit(event)" class="space-y-5 max-w-md mx-auto">
        <div class="text-center space-y-1">
          <h3 class="text-xl font-black text-slate-800">بوابة أعضاء هيئة التدريس</h3>
          <p class="text-xs text-slate-500">دخول خاص بأساتذة المواد المقيدين عبر إدارة المنظومة</p>
        </div>

        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1.5">الرقم القومي لعضو هيئة التدريس (14 رقماً) *</label>
          <input 
            type="text" 
            id="doctorNatId" 
            required 
            maxlength="14"
            placeholder="أدخل الرقم القومي (14 رقماً)" 
            oninput="handleNationalIdLiveCheck(this.value, 'doctorNatIdFeedback')"
            class="w-full px-3.5 py-3 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-pharaoh-gold outline-none font-mono"
          >
          <div id="doctorNatIdFeedback" class="mt-1.5 text-xs"></div>
        </div>

        <button type="submit" id="doctorLoginBtn" class="w-full py-3 bg-pharaoh-navy hover:bg-pharaoh-navyLight text-pharaoh-gold font-black rounded-xl shadow-lg transition flex items-center justify-center gap-2">
          <i data-lucide="graduation-cap" class="w-5 h-5"></i>
          <span>دخول بوابة الدكتور</span>
        </button>

        <div class="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-xs text-slate-600 leading-relaxed flex items-start gap-2.5">
          <i data-lucide="shield-check" class="w-4 h-4 text-pharaoh-navy shrink-0 mt-0.5"></i>
          <p>إضافة وتفعيل حسابات أعضاء هيئة التدريس تتم حصراً بواسطة <strong>مسؤول النظام (Admin)</strong>.</p>
        </div>
      </form>
    `;
  } else {
    // 3. بوابة مسؤول النظام (Admin)
    return `
      <form onsubmit="handleAdminLoginSubmit(event)" class="space-y-5 max-w-md mx-auto">
        <div class="text-center space-y-1">
          <div class="w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto mb-2 border border-rose-200">
            <i data-lucide="shield-alert" class="w-6 h-6"></i>
          </div>
          <h3 class="text-xl font-black text-slate-800">بوابة إدارة النظام والتحكم (Admin)</h3>
          <p class="text-xs text-slate-500">منطقة محمية حصراً بإدخال الكود السري لإدارة معاهد الفراعنة العليا</p>
        </div>

        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1.5">كود الدخول السري للأدمن (Admin Passcode) *</label>
          <input 
            type="password" 
            id="adminPasscodeInput" 
            required 
            autocomplete="off"
            placeholder="أدخل كود الدخول السري" 
            class="w-full px-3.5 py-3 text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-rose-500 outline-none font-mono"
          >
          <p class="text-[11px] text-slate-400 mt-1">الدخول مقتصر على مسؤول النظام المعتمد فقط.</p>
        </div>

        <button type="submit" class="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white font-black rounded-xl shadow-lg transition flex items-center justify-center gap-2">
          <i data-lucide="key" class="w-5 h-5"></i>
          <span>فتح لوحة تحكم الإدارة</span>
        </button>
      </form>
    `;
  }
}

/**
 * 2. الشاشة الموحدة: مراجع ومواد علمية (تضم المحاضرات والمقررات + المراجع)
 */
function switchAcademicMaterialsTab(tab) {
  state.academicMaterialsTab = tab === 'books' ? 'books' : 'lectures';
  updateUI();
}

function getAcademicMaterialsHubViewHTML() {
  const activeTab = state.academicMaterialsTab === 'books' ? 'books' : 'lectures';
  const lecturesCount = (state.lectures || []).length;
  const booksCount = (state.books || []).length;

  return `
    <div class="space-y-5">
      <!-- Unified Academic Materials Tab Bar -->
      <div class="bg-gradient-to-l from-pharaoh-navyDark via-pharaoh-navy to-pharaoh-navyLight text-white rounded-3xl p-4 sm:p-5 shadow-lg border border-pharaoh-gold/30 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div class="flex items-center gap-3 text-right">
          <div class="w-11 h-11 rounded-2xl bg-pharaoh-gold/20 border border-pharaoh-gold/40 text-pharaoh-gold flex items-center justify-center shrink-0">
            <i data-lucide="book-open" class="w-6 h-6"></i>
          </div>
          <div>
            <h2 class="text-lg sm:text-xl font-black text-white">مراجع ومواد علمية</h2>
            <p class="text-[11px] sm:text-xs text-slate-300">المحاضرات والمقررات الدراسية، المراجع، والروابط والفيديوهات التعليمية في مكان واحد</p>
          </div>
        </div>

        <div class="inline-flex bg-white/10 p-1 rounded-2xl border border-white/15 shrink-0">
          <button
            onclick="switchAcademicMaterialsTab('lectures')"
            class="px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition flex items-center gap-2 ${activeTab === 'lectures' ? 'bg-pharaoh-gold text-pharaoh-navyDark shadow' : 'text-slate-200 hover:text-white'}"
          >
            <i data-lucide="book-marked" class="w-4 h-4"></i>
            <span>المقررات والمحاضرات (${lecturesCount})</span>
          </button>
          <button
            onclick="switchAcademicMaterialsTab('books')"
            class="px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition flex items-center gap-2 ${activeTab === 'books' ? 'bg-emerald-500 text-white shadow' : 'text-slate-200 hover:text-white'}"
          >
            <i data-lucide="library" class="w-4 h-4"></i>
            <span>المراجع (${booksCount})</span>
          </button>
        </div>
      </div>

      ${activeTab === 'books' ? getBooksViewHTML() : getLecturesViewHTML()}
    </div>
  `;
}

/**
 * 2.1 شاشة المحاضرات والمقررات والروابط الخارجية (Lectures View)
 */
function getLecturesViewHTML() {
  const filtered = filterLecturesAndContent();
  const role = state.user ? state.user.role : 'GUEST';
  const student = (role === 'STUDENT' && state.user?.data) ? state.user.data : null;
  const filteredLinks = (state.cloudLinks || []).filter(lnk => {
    if (student) {
      if (lnk.departmentCode && lnk.departmentCode !== 'ALL' && lnk.departmentCode !== student.departmentCode) return false;
      if (lnk.yearGroup && Number(lnk.yearGroup) !== Number(student.yearGroup)) return false;
    } else {
      if (state.activeDept !== 'ALL' && lnk.departmentCode && lnk.departmentCode !== state.activeDept) return false;
      if (state.activeYear !== 'ALL' && lnk.yearGroup && String(lnk.yearGroup) !== String(state.activeYear)) return false;
    }
    const q = (state.searchQuery || '').trim().toLowerCase();
    if (!q) return true;
    return (
      (lnk.title || '').toLowerCase().includes(q) ||
      (lnk.subjectName || '').toLowerCase().includes(q) ||
      (lnk.url || '').toLowerCase().includes(q) ||
      (lnk.platform || '').toLowerCase().includes(q)
    );
  });

  return `
    <div class="space-y-6">

      <!-- Action Bar & Filter Header -->
      <div class="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h3 class="text-lg sm:text-xl font-black text-pharaoh-navy flex items-center gap-2">
            <i data-lucide="book-marked" class="w-6 h-6 text-pharaoh-goldDark"></i>
            المقررات والمحاضرات والروابط التعليمية
          </h3>
          <p class="text-xs sm:text-sm text-slate-500">تحميل مباشر للمحاضرات والمراجع ومذكرات الشرح والروابط الخارجية عبر المنصة الأكاديمية</p>
        </div>

        <div class="flex items-center gap-3 w-full md:w-auto justify-end">
          ${(role === 'DOCTOR' || role === 'ADMIN') ? `
            <button onclick="openModal('uploadModal')" class="px-5 py-2.5 bg-pharaoh-gold hover:bg-amber-400 text-pharaoh-navyDark font-bold text-xs sm:text-sm rounded-xl shadow transition flex items-center gap-2">
              <i data-lucide="upload-cloud" class="w-4 h-4"></i>
              <span>إضافة محاضرة / ملف / رابط جديد</span>
            </button>
          ` : ''}
        </div>
      </div>

      <!-- Filters Row -->
      <div class="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-4">
        ${role === 'STUDENT' && state.user?.data ? `
          <div class="flex items-center gap-2 text-xs font-black bg-pharaoh-navy text-pharaoh-gold px-4 py-2 rounded-xl">
            <i data-lucide="shield-check" class="w-4 h-4"></i>
            <span>محتوى فرقتك وقسمك فقط: ${escapeHtmlClient(getDeptName(state.user.data.departmentCode))} • ${escapeHtmlClient(state.user.data.academicYear || `الفرقة ${state.user.data.yearGroup || 1}`)}</span>
          </div>
        ` : `
          <!-- Department Select Pills -->
          <div class="flex flex-wrap items-center gap-1.5 text-xs font-bold">
            <span class="text-slate-400 ml-1">الشعبة:</span>
            <button onclick="setFilterDept('ALL')" class="px-3 py-1.5 rounded-xl transition ${state.activeDept === 'ALL' ? 'bg-pharaoh-navy text-pharaoh-gold' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">الكل</button>
            ${getDepartmentsForYear(state.activeYear !== 'ALL' ? Number(state.activeYear) : null).map(d => `
              <button onclick="setFilterDept('${d.code}')" class="px-3 py-1.5 rounded-xl transition ${state.activeDept === d.code ? 'bg-pharaoh-navy text-pharaoh-gold' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">${d.name} (${d.code})</button>
            `).join('')}
          </div>

          <!-- Year Group Select Pills -->
          <div class="flex flex-wrap items-center gap-1.5 text-xs font-bold">
            <span class="text-slate-400 ml-1">الفرقة:</span>
            <button onclick="setFilterYear('ALL')" class="px-3 py-1.5 rounded-xl transition ${state.activeYear === 'ALL' ? 'bg-pharaoh-navy text-pharaoh-gold' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">جميع الفرق</button>
            <button onclick="setFilterYear('1')" class="px-3 py-1.5 rounded-xl transition ${state.activeYear === '1' ? 'bg-pharaoh-navy text-pharaoh-gold' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">الأولى</button>
            <button onclick="setFilterYear('2')" class="px-3 py-1.5 rounded-xl transition ${state.activeYear === '2' ? 'bg-pharaoh-navy text-pharaoh-gold' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">الثانية</button>
            <button onclick="setFilterYear('3')" class="px-3 py-1.5 rounded-xl transition ${state.activeYear === '3' ? 'bg-pharaoh-navy text-pharaoh-gold' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">الثالثة</button>
            <button onclick="setFilterYear('4')" class="px-3 py-1.5 rounded-xl transition ${state.activeYear === '4' ? 'bg-pharaoh-navy text-pharaoh-gold' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">الرابعة</button>
          </div>
        `}

        <!-- Search Input -->
        <div class="relative w-full sm:w-64">
          <input 
            type="text" 
            placeholder="بحث عن مادة، محاضرة، أستاذ..." 
            value="${state.searchQuery}" 
            oninput="handleSearchInput(this.value)"
            class="w-full pl-3 pr-9 py-1.5 text-xs rounded-xl border border-slate-300 focus:ring-2 focus:ring-pharaoh-gold outline-none"
          >
          <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute right-3 top-2 pointer-events-none"></i>
        </div>

      </div>

      <!-- Lectures Grid -->
      ${filtered.length === 0 ? `
        <div class="bg-white rounded-3xl p-12 text-center border border-slate-200">
          <i data-lucide="file-question" class="w-12 h-12 text-slate-300 mx-auto mb-3"></i>
          <h4 class="font-bold text-slate-700">لا توجد محاضرات مطابقة للمعايير المحددة</h4>
          <p class="text-xs text-slate-400 mt-1">جرّب تغيير الفرقة أو الشعبة أو إضافة محاضرة جديدة</p>
        </div>
      ` : `
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          ${filtered.map(lec => getLectureCardHTML(lec)).join('')}
        </div>
      `}

      <!-- External Links & Online Resources Section -->
      ${filteredLinks.length > 0 ? `
        <div class="mt-10 space-y-4">
          <div class="flex items-center justify-between border-b border-slate-200 pb-3">
            <div class="flex items-center gap-2">
              <i data-lucide="link-2" class="w-6 h-6 text-sky-600"></i>
              <h3 class="text-lg font-black text-pharaoh-navy">الروابط والمصادر الخارجية (يوتيوب / قنوات / منشورات)</h3>
            </div>
            <span class="text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1 rounded-full">${filteredLinks.length} رابط</span>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            ${filteredLinks.map(lnk => `
              <div class="bg-white rounded-2xl p-4 shadow-sm border border-sky-100 hover:border-sky-300 transition flex flex-col justify-between gap-3">
                <div class="space-y-1.5">
                  <div class="flex items-center justify-between gap-2 text-[11px]">
                    <span class="px-2.5 py-0.5 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 font-black">${escapeHtmlClient(lnk.platform || 'رابط خارجي')}</span>
                    <span class="text-slate-500 font-bold">${escapeHtmlClient(getDeptName(lnk.departmentCode, lnk.yearGroup))} • ${escapeHtmlClient(lnk.academicYear || `الفرقة ${lnk.yearGroup || 1}`)}</span>
                  </div>
                  <p class="text-xs font-bold text-pharaoh-goldDark">${escapeHtmlClient(lnk.subjectName || '')}</p>
                  <h4 class="font-black text-slate-900 text-sm">${escapeHtmlClient(lnk.title || '')}</h4>
                  <p class="text-[11px] font-mono text-sky-700 truncate" dir="ltr">${escapeHtmlClient(lnk.url || '')}</p>
                </div>
                <div class="pt-2 border-t border-slate-100 flex items-center gap-2">
                  <a href="${escapeHtmlClient(lnk.url || '#')}" target="_blank" rel="noopener noreferrer" class="flex-1 py-2 px-3 bg-sky-600 hover:bg-sky-700 text-white text-xs font-black rounded-xl transition flex items-center justify-center gap-1.5">
                    <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
                    <span>فتح الرابط</span>
                  </a>
                  <button onclick="copyToClipboard('${escapeHtmlClient(lnk.url || '')}')" class="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition" title="نسخ الرابط">
                    <i data-lucide="copy" class="w-3.5 h-3.5"></i>
                  </button>
                  ${(role === 'ADMIN' || role === 'DOCTOR') ? `
                    <button onclick="handleDeleteCloudLink('${escapeHtmlClient(lnk.id)}')" class="p-2 text-rose-500 hover:bg-rose-50 rounded-xl transition" title="حذف الرابط">
                      <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    </button>
                  ` : ''}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <!-- Video Lectures Section -->
      ${state.videos.length > 0 ? `
        <div class="mt-12 space-y-4">
          <div class="flex items-center gap-2 border-b border-slate-200 pb-3">
            <i data-lucide="video" class="w-6 h-6 text-rose-500"></i>
            <h3 class="text-lg font-black text-pharaoh-navy">الفيديوهات والشروحات المسجلة</h3>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${state.videos.map(vid => getVideoCardHTML(vid)).join('')}
          </div>
        </div>
      ` : ''}

    </div>
  `;
}

function getLectureCardHTML(lec) {
  const deptBadge = getDeptName(lec.departmentCode);
  
  const yearBadge = `الفرقة ${lec.yearGroup === 1 ? 'الأولى' : lec.yearGroup === 2 ? 'الثانية' : lec.yearGroup === 3 ? 'الثالثة' : 'الرابعة'}`;

  const role = state.user ? state.user.role : 'GUEST';

  return `
    <div class="bg-white rounded-3xl p-5 shadow-sm hover:shadow-md transition border border-slate-200 flex flex-col justify-between space-y-4 group">
      
      <div class="space-y-2.5">
        
        <!-- Header Badges -->
        <div class="flex items-center justify-between gap-2 text-[11px]">
          <span class="bg-pharaoh-navy text-pharaoh-gold font-bold px-2.5 py-1 rounded-lg">
            ${deptBadge} • ${yearBadge}
          </span>
          <span class="bg-slate-100 text-slate-600 font-semibold px-2 py-0.5 rounded-lg flex items-center gap-1">
            <i data-lucide="file-text" class="w-3 h-3"></i>
            ${lec.fileType || 'PDF'}
          </span>
        </div>

        <!-- Subject & Lecture Title -->
        <div>
          <p class="text-xs font-bold text-pharaoh-goldDark mb-0.5">${lec.subjectName}</p>
          <h4 class="font-extrabold text-slate-900 text-base leading-snug group-hover:text-pharaoh-navy transition">${lec.title}</h4>
        </div>

        <!-- Doctor Info -->
        <div class="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl">
          <div class="w-7 h-7 rounded-full bg-pharaoh-gold/20 flex items-center justify-center text-pharaoh-goldDark font-bold text-xs">
            👨‍🏫
          </div>
          <div class="truncate">
            <p class="font-bold text-slate-800 text-xs truncate">${lec.doctorName}</p>
            <p class="text-[10px] text-slate-400">${lec.date || 'الفصل الدراسي الأول'}</p>
          </div>
        </div>

        <!-- Summary -->
        <p class="text-xs text-slate-500 line-clamp-2 leading-relaxed">
          ${lec.summary || 'ملف دراسي معتمد يتضمن محاور الشرح والتطبيقات العملية.'}
        </p>

      </div>

      <!-- Action Footer -->
      <div class="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        ${lec.fileUrl && lec.fileUrl !== lec.externalUrl ? `
          <a 
            href="${escapeHtmlClient(lec.fileUrl || '#')}" 
            target="_blank" 
            download="${escapeHtmlClient(lec.fileName || 'lecture.pdf')}"
            class="flex-1 py-2 px-3 bg-pharaoh-navy text-pharaoh-goldLight hover:bg-pharaoh-navyLight text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm"
          >
            <i data-lucide="download" class="w-4 h-4"></i>
            <span>تحميل الملف</span>
          </a>
        ` : ''}

        ${lec.externalUrl ? `
          <a 
            href="${escapeHtmlClient(lec.externalUrl)}" 
            target="_blank"
            rel="noopener noreferrer"
            class="flex-1 py-2 px-3 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm"
          >
            <i data-lucide="external-link" class="w-4 h-4"></i>
            <span>فتح الرابط</span>
          </a>
        ` : (!lec.fileUrl ? `
          <a 
            href="#" 
            class="flex-1 py-2 px-3 bg-slate-100 text-slate-400 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5"
          >
            <span>لا يوجد ملف</span>
          </a>
        ` : '')}

        ${lec.allowSubmissions && role === 'STUDENT' ? `
          <button 
            onclick="openSubmissionModal(${lec.id}, '${escapeHtmlClient(lec.title)}', '${escapeHtmlClient(lec.subjectName)}')" 
            class="py-2 px-3 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold rounded-xl transition flex items-center gap-1"
          >
            <i data-lucide="send" class="w-3.5 h-3.5"></i>
            <span>تسليم واجب</span>
          </button>
        ` : ''}

        ${role === 'ADMIN' ? `
          <button onclick="handleDeleteLecture(${lec.id})" class="text-rose-500 hover:bg-rose-50 p-2 rounded-xl" title="حذف المحاضرة">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        ` : ''}
      </div>

    </div>
  `;
}

function getVideoCardHTML(vid) {
  return `
    <div class="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex gap-4 items-center">
      <div class="w-20 h-16 bg-slate-900 rounded-xl flex items-center justify-center text-white shrink-0 relative overflow-hidden group">
        <i data-lucide="play" class="w-6 h-6 text-pharaoh-gold"></i>
        <span class="absolute bottom-1 right-1 text-[9px] bg-black/80 px-1 rounded text-white font-mono">${vid.durationMinutes} د</span>
      </div>
      <div class="flex-1 min-w-0">
        <h5 class="text-sm font-bold text-slate-900 truncate">${vid.title}</h5>
        <p class="text-xs text-slate-500 mt-0.5 truncate">${vid.subjectName} • ${vid.doctorName}</p>
        <p class="text-[11px] text-slate-400 mt-1 line-clamp-1">${vid.description}</p>
      </div>
      <a href="${vid.videoUrl}" target="_blank" class="px-3 py-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-xl text-xs font-bold shrink-0">
        مشاهدة
      </a>
    </div>
  `;
}

/**
 * 2.5 شاشة كتب المواد الدراسية (قسم مستقل تماماً عن المحاضرات)
 */
function getBooksViewHTML() {
  const role = state.user ? state.user.role : 'GUEST';
  const student = (role === 'STUDENT' && state.user.data) ? state.user.data : null;
  const q = (state.bookSearchQuery || '').trim().toLowerCase();

  const filteredBooks = (state.books || []).filter(b => {
    if (student) {
      if (String(b.departmentCode).toUpperCase() !== String(student.departmentCode).toUpperCase()) return false;
      if (Number(b.yearGroup) !== Number(student.yearGroup)) return false;
    } else {
      if (state.bookFilterDept && state.bookFilterDept !== 'ALL' && b.departmentCode !== state.bookFilterDept) return false;
      if (state.bookFilterYear && state.bookFilterYear !== 'ALL' && String(b.yearGroup) !== String(state.bookFilterYear)) return false;
    }
    if (!q) return true;
    return (
      (b.title || '').toLowerCase().includes(q) ||
      (b.subjectName || '').toLowerCase().includes(q) ||
      (b.authorName || '').toLowerCase().includes(q) ||
      (b.notes || '').toLowerCase().includes(q)
    );
  });

  const canUpload = role === 'DOCTOR' || role === 'ADMIN';

  return `
    <div class="space-y-6">
      <div class="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl sm:text-2xl font-black text-pharaoh-navy flex items-center gap-2">
            <i data-lucide="library" class="w-7 h-7 text-emerald-600"></i>
            <span>المراجع</span>
            <span class="text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full font-black">${filteredBooks.length} مرجع</span>
          </h2>
          <p class="text-xs sm:text-sm text-slate-500 mt-1">
            قسم مستقل مخصص للمراجع الدراسية — يظهر لكل طالب مراجع فرقته وقسمه فقط
          </p>
        </div>

        ${canUpload ? `
          <button onclick="openUploadCourseBookModal()" class="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm rounded-xl shadow transition flex items-center gap-2 shrink-0">
            <i data-lucide="book-plus" class="w-4 h-4"></i>
            <span>رفع مرجع جديد 📖</span>
          </button>
        ` : ''}
      </div>

      <div class="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-4">
        ${student ? `
          <div class="flex items-center gap-2 text-xs font-black bg-pharaoh-navy text-pharaoh-gold px-4 py-2 rounded-xl">
            <i data-lucide="shield-check" class="w-4 h-4"></i>
            <span>مراجع فرقتك وقسمك فقط: ${escapeHtmlClient(getDeptName(student.departmentCode))} • ${escapeHtmlClient(student.academicYear || `الفرقة ${student.yearGroup || 1}`)}</span>
          </div>
        ` : `
          <div class="flex flex-wrap items-center gap-2.5">
            <select onchange="state.bookFilterDept = this.value; updateUI();" class="px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 outline-none">
              <option value="ALL" ${state.bookFilterDept === 'ALL' ? 'selected' : ''}>جميع الشعب والأقسام</option>
              ${getDepartmentsForYear(state.bookFilterYear !== 'ALL' ? Number(state.bookFilterYear) : null).map(d => `
                <option value="${d.code}" ${state.bookFilterDept === d.code ? 'selected' : ''}>${d.name} (${d.code})</option>
              `).join('')}
            </select>
            <select onchange="state.bookFilterYear = this.value; updateUI();" class="px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 outline-none">
              <option value="ALL" ${state.bookFilterYear === 'ALL' ? 'selected' : ''}>جميع الفرق الدراسية</option>
              <option value="1" ${state.bookFilterYear === '1' ? 'selected' : ''}>الفرقة الأولى</option>
              <option value="2" ${state.bookFilterYear === '2' ? 'selected' : ''}>الفرقة الثانية</option>
              <option value="3" ${state.bookFilterYear === '3' ? 'selected' : ''}>الفرقة الثالثة</option>
              <option value="4" ${state.bookFilterYear === '4' ? 'selected' : ''}>الفرقة الرابعة</option>
            </select>
          </div>
        `}

        <div class="relative w-full sm:w-72">
          <input
            type="text"
            value="${escapeHtmlClient(state.bookSearchQuery || '')}"
            oninput="state.bookSearchQuery = this.value; updateUI();"
            placeholder="بحث باسم المادة أو عنوان المرجع أو المؤلف..."
            class="w-full pl-3 pr-9 py-2 text-xs rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none"
          >
          <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none"></i>
        </div>
      </div>

      ${filteredBooks.length === 0 ? `
        <div class="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-2">
          <i data-lucide="book-open" class="w-12 h-12 text-slate-300 mx-auto"></i>
          <h4 class="font-black text-slate-700">لا توجد مراجع مرفوعة حتى الآن</h4>
          <p class="text-xs text-slate-400">${canUpload ? 'يمكنك رفع أي مرجع من زر "رفع مرجع جديد" بالأعلى.' : 'سيتم عرض المراجع الخاصة بفرقتك فور رفعها من دكاترة المواد.'}</p>
        </div>
      ` : `
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          ${filteredBooks.map(book => {
            const deptName = getDeptName(book.departmentCode);
            const yearLabel = YEAR_LABELS_MAP[Number(book.yearGroup)] || `الفرقة ${book.yearGroup}`;
            return `
              <div class="bg-white rounded-3xl p-5 shadow-sm hover:shadow-md transition border border-slate-200 flex flex-col justify-between space-y-4">
                <div class="space-y-2.5">
                  <div class="flex items-center justify-between gap-2 text-[11px]">
                    <span class="bg-emerald-700 text-white font-bold px-2.5 py-1 rounded-lg">${escapeHtmlClient(deptName)} • ${escapeHtmlClient(yearLabel)}</span>
                    <span class="bg-slate-100 text-slate-700 font-bold px-2 py-0.5 rounded-lg uppercase">${escapeHtmlClient(book.fileType || 'PDF')}</span>
                  </div>
                  <div>
                    <p class="text-xs font-bold text-emerald-700 mb-0.5">${escapeHtmlClient(book.subjectName || '')}</p>
                    <h4 class="font-black text-slate-900 text-base leading-snug">${escapeHtmlClient(book.title || '')}</h4>
                  </div>
                  <div class="bg-slate-50 rounded-xl p-2.5 text-xs text-slate-600 space-y-1">
                    <p class="font-bold text-slate-800">✍️ المؤلف: ${escapeHtmlClient(book.authorName || 'عضو هيئة التدريس')}</p>
                    ${book.edition ? `<p class="text-[11px] text-slate-500">الطبعة: ${escapeHtmlClient(book.edition)}</p>` : ''}
                    ${book.formattedSize ? `<p class="text-[11px] text-slate-400 font-mono">الحجم: ${escapeHtmlClient(book.formattedSize)}</p>` : ''}
                  </div>
                  ${book.notes ? `<p class="text-xs text-slate-500 leading-relaxed line-clamp-2">${escapeHtmlClient(book.notes)}</p>` : ''}
                </div>

                <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <a href="${escapeHtmlClient(book.fileUrl || '#')}" target="_blank" download="${escapeHtmlClient(book.fileName || 'reference.pdf')}" class="flex-1 py-2.5 px-3 bg-pharaoh-navy hover:bg-pharaoh-navyLight text-pharaoh-goldLight text-xs font-black rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm">
                    <i data-lucide="download" class="w-4 h-4"></i>
                    <span>تحميل المرجع</span>
                  </a>
                  ${canUpload ? `
                    <button onclick="handleDeleteCourseBook(${Number(book.id)})" class="p-2 text-rose-500 hover:bg-rose-50 rounded-xl transition" title="حذف المرجع">
                      <i data-lucide="trash-2" class="w-4 h-4"></i>
                    </button>
                  ` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    </div>
  `;
}

let selectedCourseBookFile = null;

function openUploadCourseBookModal() {
  if (!state.user || (state.user.role !== 'DOCTOR' && state.user.role !== 'ADMIN')) {
    showToast('رفع كتب المواد متاح لأعضاء هيئة التدريس ومسؤول النظام فقط', 'error');
    return;
  }
  clearBookFile();
  document.getElementById('uploadCourseBookForm')?.reset();
  if (state.user.role === 'DOCTOR' && state.user.data) {
    const authorInp = document.getElementById('bookAuthorInput');
    const subjInp = document.getElementById('bookSubjectInput');
    const deptInp = document.getElementById('bookDeptInput');
    if (authorInp && state.user.data.name) authorInp.value = state.user.data.name;
    if (subjInp && state.user.data.subjectName) subjInp.value = state.user.data.subjectName;
    if (deptInp && state.user.data.departmentCode) deptInp.value = state.user.data.departmentCode;
  }
  openModal('uploadCourseBookModal');
}

function handleBookFileSelect(input) {
  const file = input && input.files && input.files[0];
  if (!file) return;
  selectedCourseBookFile = file;
  const label = document.getElementById('bookSelectedFileName');
  if (label) label.textContent = `الملف المختار: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`;
}

function clearBookFile() {
  selectedCourseBookFile = null;
  const inp = document.getElementById('bookFileInput');
  if (inp) inp.value = '';
  const label = document.getElementById('bookSelectedFileName');
  if (label) label.textContent = 'أقصى حجم مسموح: 100 ميجابايت';
}

async function handleUploadCourseBookSubmit(e) {
  e.preventDefault();
  if (!selectedCourseBookFile) {
    showToast('يرجى اختيار ملف الكتاب أولاً', 'error');
    return;
  }
  const formData = new FormData();
  formData.append('file', selectedCourseBookFile);
  formData.append('subjectName', document.getElementById('bookSubjectInput')?.value.trim() || '');
  formData.append('title', document.getElementById('bookTitleInput')?.value.trim() || '');
  formData.append('authorName', document.getElementById('bookAuthorInput')?.value.trim() || '');
  formData.append('edition', document.getElementById('bookEditionInput')?.value.trim() || '');
  formData.append('departmentCode', document.getElementById('bookDeptInput')?.value || 'MIS');
  formData.append('yearGroup', document.getElementById('bookYearInput')?.value || '1');
  formData.append('notes', document.getElementById('bookNotesInput')?.value.trim() || '');

  const btn = document.getElementById('uploadCourseBookSubmitBtn');
  if (btn) btn.disabled = true;
  try {
    const res = await fetch('/api/books', {
      method: 'POST',
      headers: getCallerAuthHeaders(false),
      body: formData
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast(data.message || 'تم رفع كتاب المادة بنجاح ✓', 'success');
      clearBookFile();
      document.getElementById('uploadCourseBookForm')?.reset();
      closeModal('uploadCourseBookModal');
      state.currentRoute = 'books';
      await fetchAllInitialData();
      updateUI();
    } else {
      showToast(data.error || 'تعذر رفع كتاب المادة', 'error');
    }
  } catch (err) {
    showToast('حدث خطأ أثناء رفع الكتاب إلى السيرفر', 'error');
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function handleDeleteCourseBook(bookId) {
  if (!confirm('هل أنت متأكد من حذف كتاب المادة هذا نهائياً؟')) return;
  try {
    const res = await fetch(`/api/books/${bookId}`, {
      method: 'DELETE',
      headers: getCallerAuthHeaders(false)
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast('تم حذف كتاب المادة بنجاح', 'info');
      await fetchAllInitialData();
      updateUI();
    } else {
      showToast(data.error || 'تعذر حذف كتاب المادة', 'error');
    }
  } catch (err) {
    showToast('خطأ أثناء الاتصال بالخادم', 'error');
  }
}

/**
 * 3. شاشة التكليفات والواجبات (Assignments View)
 */
function getAssignmentsViewHTML() {
  const role = state.user ? state.user.role : 'GUEST';
  const isStaff = role === 'DOCTOR' || role === 'ADMIN';
  const assignments = state.assignments || [];
  const allSubmissions = state.submissions || [];

  return `
    <div class="space-y-6">
      
      <div class="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h2 class="text-xl sm:text-2xl font-black text-pharaoh-navy flex items-center gap-2">
            <i data-lucide="clipboard-check" class="w-7 h-7 text-pharaoh-goldDark"></i>
            <span>التكليفات والواجبات الأكاديمية</span>
            <span class="text-xs bg-amber-100 text-amber-900 border border-amber-200 px-2.5 py-1 rounded-full font-black">${assignments.length} تكليف</span>
          </h2>
          <p class="text-xs sm:text-sm text-slate-500 mt-1">رفع التكليفات في قسم مستقل ومتابعة مواعيد التسليم وقائمة الطلاب المسلّمين لكل تكليف على حدة</p>
        </div>

        ${isStaff ? `
          <button onclick="openUploadModalWithCategory('واجب')" class="px-4 py-2.5 bg-pharaoh-gold hover:bg-amber-400 text-pharaoh-navyDark font-black rounded-xl text-xs sm:text-sm flex items-center gap-2 shadow transition shrink-0">
            <i data-lucide="plus-circle" class="w-4 h-4"></i>
            <span>إضافة / رفع تكليف جديد</span>
          </button>
        ` : ''}
      </div>

      <!-- Assignments List -->
      ${assignments.length === 0 ? `
        <div class="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-3">
          <i data-lucide="clipboard-list" class="w-12 h-12 text-slate-300 mx-auto"></i>
          <h4 class="font-black text-slate-700">لا توجد تكليفات مرفوعة حالياً</h4>
          <p class="text-xs text-slate-400">${isStaff ? 'اضغط على "إضافة / رفع تكليف جديد" بالأعلى لرفع أول تكليف وسيظهر هنا مباشرةً.' : 'سيتم عرض التكليفات المطلوبة من فرقتك فور رفعها من أستاذ المادة.'}</p>
        </div>
      ` : `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          ${assignments.map(assign => {
            const assignIdNum = Number(assign.id);
            const assignSubs = allSubmissions.filter(s => Number(s.assignmentId) === assignIdNum);
            const userSub = role === 'STUDENT' ? assignSubs[0] : null;
            const deptName = getDeptName(assign.departmentCode, assign.yearGroup);
            const yearLabel = YEAR_LABELS_MAP[Number(assign.yearGroup)] || `الفرقة ${assign.yearGroup || 1}`;
            const safeTitleJs = String(assign.title || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
            const safeSubjectJs = String(assign.subjectName || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');

            return `
              <div class="bg-white rounded-3xl p-6 shadow-sm hover:shadow-md transition border border-slate-200 space-y-4 flex flex-col justify-between">
                <div class="space-y-2.5">
                  <div class="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span class="bg-amber-100 text-amber-900 px-2.5 py-1 rounded-lg">${escapeHtmlClient(assign.subjectName || '')}</span>
                      <span class="bg-slate-100 text-slate-700 px-2 py-1 rounded-lg text-[11px]">${escapeHtmlClient(deptName)} • ${escapeHtmlClient(yearLabel)}</span>
                    </div>
                    <span class="text-rose-600 bg-rose-50 px-2.5 py-1 rounded-lg flex items-center gap-1">
                      <i data-lucide="clock" class="w-3 h-3"></i>
                      آخر موعد: ${escapeHtmlClient(assign.dueDate || 'غير محدد')}
                    </span>
                  </div>

                  <h4 class="text-base font-extrabold text-slate-900">${escapeHtmlClient(assign.title || '')}</h4>
                  <p class="text-xs text-slate-500 leading-relaxed">${escapeHtmlClient(assign.description || '')}</p>
                  <p class="text-xs text-slate-400">أستاذ المادة: <span class="font-bold text-slate-700">${escapeHtmlClient(assign.doctorName || 'دكتور المادة')}</span></p>

                  ${(assign.attachmentUrl || assign.externalUrl) ? `
                    <div class="flex flex-wrap items-center gap-2 pt-1">
                      ${assign.attachmentUrl ? `
                        <a href="${escapeHtmlClient(assign.attachmentUrl)}" target="_blank" class="px-3 py-1.5 bg-slate-100 hover:bg-pharaoh-navy hover:text-pharaoh-gold text-pharaoh-navy text-xs font-bold rounded-xl inline-flex items-center gap-1.5 transition">
                          <i data-lucide="paperclip" class="w-3.5 h-3.5"></i>
                          <span>تحميل ملف التكليف${assign.formattedSize ? ` (${escapeHtmlClient(assign.formattedSize)})` : ''}</span>
                        </a>
                      ` : ''}
                      ${assign.externalUrl && assign.externalUrl !== assign.attachmentUrl ? `
                        <a href="${escapeHtmlClient(assign.externalUrl)}" target="_blank" class="px-3 py-1.5 bg-sky-50 hover:bg-sky-600 hover:text-white text-sky-700 border border-sky-200 text-xs font-bold rounded-xl inline-flex items-center gap-1.5 transition">
                          <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
                          <span>فتح رابط التكليف</span>
                        </a>
                      ` : ''}
                    </div>
                  ` : ''}
                </div>

                <div class="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  ${isStaff ? `
                    <button onclick="openAssignmentSubmissions(${assignIdNum})" class="px-4 py-2 bg-pharaoh-navy hover:bg-pharaoh-navyLight text-pharaoh-gold text-xs font-black rounded-xl transition flex items-center gap-2 shadow-sm">
                      <i data-lucide="users" class="w-4 h-4"></i>
                      <span>الطلاب المسلّمون لهذا التكليف (${assignSubs.length})</span>
                    </button>
                    <button onclick="handleDeleteAssignment(${assignIdNum})" class="p-2 text-rose-500 hover:bg-rose-50 rounded-xl transition" title="حذف التكليف">
                      <i data-lucide="trash-2" class="w-4 h-4"></i>
                    </button>
                  ` : userSub ? `
                    <div class="flex items-center gap-2 text-xs">
                      <span class="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-xl font-bold flex items-center gap-1">
                        <i data-lucide="check-circle" class="w-3.5 h-3.5"></i>
                        تم التسليم (${escapeHtmlClient(userSub.grade || 'قيد المراجعة')})
                      </span>
                      <a href="${escapeHtmlClient(userSub.fileUrl)}" target="_blank" class="text-pharaoh-navy underline font-semibold">عرض الحل</a>
                    </div>
                  ` : role === 'STUDENT' ? `
                    <button onclick="openSubmissionModal(${assignIdNum}, '${safeTitleJs}', '${safeSubjectJs}')" class="px-5 py-2.5 bg-pharaoh-navy text-pharaoh-gold hover:bg-pharaoh-navyLight text-xs font-bold rounded-xl transition flex items-center gap-2 shadow">
                      <i data-lucide="upload" class="w-4 h-4"></i>
                      <span>تسليم الحل الآن</span>
                    </button>
                  ` : `
                    <span class="text-xs text-slate-400">تسجيل الدخول كطالب مطلوب لرفع الحل</span>
                  `}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}

    </div>
  `;
}

function openAssignmentSubmissions(assignmentId) {
  state.selectedSubmissionAssignmentId = String(assignmentId || 'ALL');
  navigateTo('submissions');
}

function selectSubmissionAssignmentFilter(assignmentId) {
  state.selectedSubmissionAssignmentId = String(assignmentId || 'ALL');
  updateUI();
}

async function handleDeleteAssignment(assignId) {
  if (!confirm('هل أنت متأكد من حذف هذا التكليف نهائياً؟')) return;
  try {
    const res = await fetch(`/api/assignments/${assignId}`, {
      method: 'DELETE',
      headers: getCallerAuthHeaders(false)
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast('تم حذف التكليف بنجاح', 'info');
      if (String(state.selectedSubmissionAssignmentId) === String(assignId)) {
        state.selectedSubmissionAssignmentId = 'ALL';
      }
      await fetchAllInitialData();
      updateUI();
    } else {
      showToast(data.error || 'تعذر حذف التكليف', 'error');
    }
  } catch (err) {
    showToast('تعذر الاتصال بالخادم', 'error');
  }
}

/**
 * 4. شاشة مراجعة تسليمات الطلاب — قائمة مخصصة ومستقلة لكل تكليف (Submissions View - Doctor / Admin)
 */
function renderSubmissionsTableRowsHTML(subsList) {
  if (!subsList || subsList.length === 0) {
    return `
      <tr>
        <td colspan="6" class="p-8 text-center text-slate-400 font-bold">لم يقم أي طالب بتسليم هذا التكليف حتى الآن</td>
      </tr>
    `;
  }
  return subsList.map(sub => {
    const safeGrade = String(sub.grade || '').replace(/'/g, "\\'");
    const safeNotes = String(sub.notes || '').replace(/'/g, "\\'");
    const studentInfo = (state.students || []).find(s =>
      String(s.studentCode || '').toUpperCase() === String(sub.studentCode || '').toUpperCase()
    );
    const deptLabel = sub.departmentCode || studentInfo?.departmentCode
      ? getDeptName(sub.departmentCode || studentInfo?.departmentCode, sub.yearGroup || studentInfo?.yearGroup)
      : '';
    const yearLabel = (sub.yearGroup || studentInfo?.yearGroup)
      ? (YEAR_LABELS_MAP[Number(sub.yearGroup || studentInfo?.yearGroup)] || '')
      : '';

    return `
      <tr class="hover:bg-slate-50 transition">
        <td class="p-4">
          <p class="font-black text-slate-900">${escapeHtmlClient(sub.studentName || 'طالب')}</p>
          ${deptLabel || yearLabel ? `<p class="text-[11px] text-slate-400">${escapeHtmlClient([deptLabel, yearLabel].filter(Boolean).join(' • '))}</p>` : ''}
        </td>
        <td class="p-4 font-mono font-bold text-pharaoh-navy">${escapeHtmlClient(sub.studentCode || '—')}</td>
        <td class="p-4">
          <a href="${escapeHtmlClient(sub.fileUrl || '#')}" target="_blank" class="px-3 py-1.5 bg-slate-100 text-pharaoh-navy hover:bg-pharaoh-gold hover:text-pharaoh-navyDark rounded-lg font-bold inline-flex items-center gap-1.5 transition">
            <i data-lucide="download" class="w-3.5 h-3.5"></i>
            <span>تحميل الحل (${escapeHtmlClient(sub.formattedSize || 'ملف')})</span>
          </a>
          ${sub.notes ? `<p class="text-[11px] text-slate-500 mt-1 max-w-xs truncate" title="${escapeHtmlClient(sub.notes)}">📝 ${escapeHtmlClient(sub.notes)}</p>` : ''}
        </td>
        <td class="p-4 text-slate-500 text-[11px]">${sub.submissionDate ? new Date(sub.submissionDate).toLocaleString('ar-EG') : '—'}</td>
        <td class="p-4 font-bold">
          <span class="px-2.5 py-1 rounded-full ${sub.grade && sub.grade !== 'قيد المراجعة' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">
            ${escapeHtmlClient(sub.grade || 'قيد المراجعة')}
          </span>
        </td>
        <td class="p-4">
          <button onclick="openGradeModal(${Number(sub.id)}, '${safeGrade}', '${safeNotes}')" class="px-3 py-1.5 bg-pharaoh-navy text-pharaoh-gold hover:bg-pharaoh-navyLight rounded-xl font-bold transition">
            رصد الدرجة
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

function getSubmissionsViewHTML() {
  const role = state.user ? state.user.role : 'GUEST';
  if (role !== 'DOCTOR' && role !== 'ADMIN') {
    return `
      <div class="max-w-lg mx-auto bg-white rounded-3xl p-8 text-center shadow-sm border border-rose-200 space-y-4">
        <i data-lucide="lock" class="w-10 h-10 text-rose-500 mx-auto"></i>
        <h3 class="text-xl font-black text-slate-900">صلاحية مقصورة على أعضاء هيئة التدريس والإدارة</h3>
        <p class="text-xs text-slate-500">لا يمكن استعراض تسليمات الطلاب إلا بواسطة الدكتور أو مسؤول النظام.</p>
      </div>
    `;
  }

  const assignments = state.assignments || [];
  const allSubmissions = state.submissions || [];
  const q = (state.submissionSearchQuery || '').trim().toLowerCase();

  const matchesSearch = (sub) => {
    if (!q) return true;
    return (
      String(sub.studentName || '').toLowerCase().includes(q) ||
      String(sub.studentCode || '').toLowerCase().includes(q) ||
      String(sub.notes || '').toLowerCase().includes(q)
    );
  };

  // التأكد من صلاحية الفلتر المختار
  const selectedId = String(state.selectedSubmissionAssignmentId || 'ALL');
  const selectedAssignment = selectedId !== 'ALL'
    ? assignments.find(a => String(a.id) === selectedId)
    : null;
  const activeFilterId = selectedAssignment ? selectedId : 'ALL';

  const assignmentIdsSet = new Set(assignments.map(a => String(a.id)));
  const orphanSubmissions = allSubmissions.filter(s => !assignmentIdsSet.has(String(s.assignmentId)) && matchesSearch(s));

  const renderAssignmentTableSection = (assign, subsForAssign, indexNum) => {
    const deptName = getDeptName(assign.departmentCode, assign.yearGroup);
    const yearLabel = YEAR_LABELS_MAP[Number(assign.yearGroup)] || `الفرقة ${assign.yearGroup || 1}`;
    return `
      <div class="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
        <div class="bg-gradient-to-l from-pharaoh-navyDark via-pharaoh-navy to-pharaoh-navyLight text-white px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="bg-pharaoh-gold text-pharaoh-navyDark text-[11px] font-black px-2.5 py-0.5 rounded-lg">تكليف #${indexNum}</span>
              <span class="bg-white/15 text-amber-200 text-[11px] font-bold px-2.5 py-0.5 rounded-lg">${escapeHtmlClient(assign.subjectName || '')}</span>
              <span class="bg-white/10 text-slate-200 text-[11px] font-bold px-2 py-0.5 rounded-lg">${escapeHtmlClient(deptName)} • ${escapeHtmlClient(yearLabel)}</span>
            </div>
            <h3 class="text-base sm:text-lg font-black text-white">${escapeHtmlClient(assign.title || '')}</h3>
            <p class="text-[11px] text-slate-300">أستاذ المادة: ${escapeHtmlClient(assign.doctorName || 'دكتور المادة')} • آخر موعد: ${escapeHtmlClient(assign.dueDate || 'غير محدد')}</p>
          </div>
          <div class="flex flex-wrap items-center gap-2 shrink-0">
            <span class="px-3.5 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 text-xs font-black">
              ✓ عدد الطلاب المسلّمين: ${subsForAssign.length} طالب
            </span>
            ${assign.attachmentUrl ? `
              <a href="${escapeHtmlClient(assign.attachmentUrl)}" target="_blank" class="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1 transition">
                <i data-lucide="paperclip" class="w-3.5 h-3.5"></i>
                <span>ملف التكليف</span>
              </a>
            ` : ''}
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-right text-xs">
            <thead class="bg-slate-50 text-slate-700 uppercase font-black border-b border-slate-200">
              <tr>
                <th class="p-4">اسم الطالب</th>
                <th class="p-4">كود الطالب</th>
                <th class="p-4">الملف المسلّم</th>
                <th class="p-4">تاريخ الرفع</th>
                <th class="p-4">التقييم / الدرجة</th>
                <th class="p-4">إجراءات</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${renderSubmissionsTableRowsHTML(subsForAssign)}
            </tbody>
          </table>
        </div>
      </div>
    `;
  };

  return `
    <div class="space-y-6">
      <div class="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl sm:text-2xl font-black text-pharaoh-navy flex flex-wrap items-center gap-2">
            <i data-lucide="file-check-2" class="w-7 h-7 text-pharaoh-goldDark"></i>
            <span>تسليمات الطلاب — قائمة مخصصة لكل تكليف</span>
            <span class="text-xs bg-pharaoh-navy text-pharaoh-gold px-2.5 py-1 rounded-full font-black">${allSubmissions.length} إجمالي التسليمات</span>
          </h2>
          <p class="text-xs sm:text-sm text-slate-500 mt-1">اختر أي تكليف بالأسفل لمعرفة قائمة الطلاب الذين سلّموا هذا التكليف بالتحديد، أو استعرض جميع التكليفات مقسمةً كل تكليف في قائمته الخاصة</p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <div class="relative w-full sm:w-64">
            <input
              type="text"
              value="${escapeHtmlClient(state.submissionSearchQuery || '')}"
              oninput="state.submissionSearchQuery = this.value; updateUI();"
              placeholder="بحث باسم الطالب أو الكود..."
              class="w-full pl-3 pr-9 py-2 text-xs rounded-xl border border-slate-300 focus:ring-2 focus:ring-pharaoh-gold outline-none"
            >
            <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none"></i>
          </div>
          <button onclick="openUploadModalWithCategory('واجب')" class="px-4 py-2 bg-pharaoh-gold hover:bg-amber-400 text-pharaoh-navyDark font-black rounded-xl text-xs flex items-center gap-1.5 shadow transition shrink-0">
            <i data-lucide="plus-circle" class="w-4 h-4"></i>
            <span>رفع تكليف جديد</span>
          </button>
        </div>
      </div>

      <!-- Per-Assignment Quick Selector Cards -->
      <div class="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <h3 class="text-sm font-black text-pharaoh-navy flex items-center gap-2">
            <i data-lucide="folder-open" class="w-4 h-4 text-pharaoh-goldDark"></i>
            <span>التكليفات المرفوعة (${assignments.length}) — اضغط على أي تكليف لعرض قائمة المسلّمين له:</span>
          </h3>
          ${activeFilterId !== 'ALL' ? `
            <button onclick="selectSubmissionAssignmentFilter('ALL')" class="text-xs font-bold text-indigo-700 hover:underline">عرض جميع التكليفات</button>
          ` : ''}
        </div>

        <div class="flex flex-wrap gap-2.5">
          <button
            onclick="selectSubmissionAssignmentFilter('ALL')"
            class="px-4 py-2.5 rounded-2xl text-xs font-black border transition flex items-center gap-2 ${activeFilterId === 'ALL' ? 'bg-pharaoh-navy text-pharaoh-gold border-pharaoh-navy shadow' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'}"
          >
            <i data-lucide="layers" class="w-4 h-4"></i>
            <span>جميع التكليفات (مقسمة)</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] ${activeFilterId === 'ALL' ? 'bg-pharaoh-gold text-pharaoh-navyDark' : 'bg-slate-200 text-slate-700'}">${allSubmissions.length}</span>
          </button>

          ${assignments.map((assign, idx) => {
            const countForThis = allSubmissions.filter(s => String(s.assignmentId) === String(assign.id)).length;
            const isSel = activeFilterId === String(assign.id);
            return `
              <button
                onclick="selectSubmissionAssignmentFilter('${assign.id}')"
                class="px-4 py-2.5 rounded-2xl text-xs font-black border transition flex items-center gap-2 text-right ${isSel ? 'bg-emerald-600 text-white border-emerald-600 shadow' : 'bg-white text-slate-800 border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40'}"
              >
                <span class="px-1.5 py-0.5 rounded-md text-[10px] ${isSel ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-900'}">#${idx + 1}</span>
                <span class="max-w-[180px] truncate">${escapeHtmlClient(assign.title || '')}</span>
                <span class="text-[10px] opacity-80">(${escapeHtmlClient(assign.subjectName || '')})</span>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-black ${isSel ? 'bg-white text-emerald-700' : (countForThis > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500')}">
                  ${countForThis} تسليم
                </span>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Dedicated Per-Assignment Lists -->
      ${assignments.length === 0 && orphanSubmissions.length === 0 ? `
        <div class="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-3">
          <i data-lucide="inbox" class="w-12 h-12 text-slate-300 mx-auto"></i>
          <h4 class="font-black text-slate-700">لا توجد تكليفات أو تسليمات مسجلة حتى الآن</h4>
          <p class="text-xs text-slate-400">عند رفع أي تكليف في قسم التكليفات سيظهر له هنا قائمة مخصصة تلقائياً بأسماء الطلاب المسلّمين.</p>
        </div>
      ` : activeFilterId !== 'ALL' && selectedAssignment ? `
        ${renderAssignmentTableSection(
          selectedAssignment,
          allSubmissions.filter(s => String(s.assignmentId) === String(selectedAssignment.id) && matchesSearch(s)),
          assignments.findIndex(a => String(a.id) === String(selectedAssignment.id)) + 1
        )}
      ` : `
        <div class="space-y-6">
          ${assignments.map((assign, idx) => {
            const subsForAssign = allSubmissions.filter(s => String(s.assignmentId) === String(assign.id) && matchesSearch(s));
            return renderAssignmentTableSection(assign, subsForAssign, idx + 1);
          }).join('')}

          ${orphanSubmissions.length > 0 ? `
            <div class="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
              <div class="bg-slate-100 px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <h3 class="text-sm font-black text-slate-800">تسليمات سابقة غير مرتبطة بتكليف حالي (${orphanSubmissions.length})</h3>
              </div>
              <div class="overflow-x-auto">
                <table class="w-full text-right text-xs">
                  <thead class="bg-slate-50 text-slate-700 uppercase font-black border-b border-slate-200">
                    <tr>
                      <th class="p-4">اسم الطالب</th>
                      <th class="p-4">كود الطالب</th>
                      <th class="p-4">الملف المسلّم</th>
                      <th class="p-4">تاريخ الرفع</th>
                      <th class="p-4">التقييم / الدرجة</th>
                      <th class="p-4">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100">
                    ${renderSubmissionsTableRowsHTML(orphanSubmissions)}
                  </tbody>
                </table>
              </div>
            </div>
          ` : ''}
        </div>
      `}
    </div>
  `;
}

/**
 * 5. شاشة الجداول الأكاديمية (جدول المحاضرات + جدول الامتحانات + صور الجداول الرسمية)
 */
function getExamsViewHTML() {
  const role = state.user ? state.user.role : 'GUEST';
  const activeTab = state.activeScheduleTab === 'exams' ? 'exams' : 'lectures';
  const fDept = state.scheduleFilterDept || 'ALL';
  const fYear = state.scheduleFilterYear || 'ALL';

  const allLectureSchedules = state.lectureSchedules || [];
  const allExamSchedules = state.exams || [];
  const allImages = state.scheduleImages || [];

  const lectureImagesCount = allImages.filter(i => i.scheduleType === 'lectures').length;
  const examImagesCount = allImages.filter(i => i.scheduleType === 'exams').length;

  const filteredImages = allImages.filter(img => {
    if (img.scheduleType !== activeTab) return false;
    const matchDept = fDept === 'ALL' || img.departmentCode === fDept || img.departmentCode === 'ALL';
    const matchYear = fYear === 'ALL' || String(img.yearGroup) === String(fYear) || Number(img.yearGroup) === 0;
    return matchDept && matchYear;
  });

  const filteredLectures = allLectureSchedules.filter(item => {
    const matchDept = fDept === 'ALL' || item.departmentCode === fDept;
    const matchYear = fYear === 'ALL' || String(item.yearGroup) === String(fYear);
    return matchDept && matchYear;
  });

  const filteredExams = allExamSchedules.filter(exam => {
    const matchDept = fDept === 'ALL' || exam.departmentCode === fDept;
    const matchYear = fYear === 'ALL' || String(exam.yearGroup) === String(fYear);
    return matchDept && matchYear;
  });

  const student = (role === 'STUDENT' && state.user && state.user.data) ? state.user.data : null;
  const yearLabelFn = (y) => {
    const n = Number(y);
    if (n === 0) return 'جميع الفرق';
    if (n === 1) return 'الفرقة الأولى';
    if (n === 2) return 'الفرقة الثانية';
    if (n === 3) return 'الفرقة الثالثة';
    if (n === 4) return 'الفرقة الرابعة';
    return `الفرقة ${y}`;
  };

  return `
    <div class="space-y-6">
      
      <!-- Top Header Card -->
      <div class="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl sm:text-2xl font-black text-pharaoh-navy flex items-center gap-2">
            <i data-lucide="calendar-days" class="w-7 h-7 text-pharaoh-goldDark"></i>
            الجداول الدراسية — معاهد الفراعنة العليا
          </h2>
          <p class="text-xs sm:text-sm text-slate-500 mt-1">
            جداول المحاضرات الأسبوعية وجداول الامتحانات الرسمية لجميع الأقسام والفرق (2026 / 2027)
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2 no-print">
          <button onclick="window.print()" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm rounded-xl transition flex items-center gap-1.5">
            <i data-lucide="printer" class="w-4 h-4"></i>
            <span>طباعة</span>
          </button>

          ${role === 'ADMIN' ? `
            <button onclick="openUploadScheduleImageModal('${activeTab}')" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm rounded-xl shadow transition flex items-center gap-1.5">
              <i data-lucide="image-plus" class="w-4 h-4"></i>
              <span>رفع صورة جدول</span>
            </button>
            ${activeTab === 'lectures' ? `
              <button onclick="openModal('addLectureScheduleModal')" class="px-4 py-2 bg-pharaoh-gold hover:bg-amber-400 text-pharaoh-navyDark font-black text-xs sm:text-sm rounded-xl shadow transition flex items-center gap-1.5">
                <i data-lucide="calendar-plus" class="w-4 h-4"></i>
                <span>إضافة موعد محاضرة</span>
              </button>
            ` : `
              <button onclick="openModal('addExamModal')" class="px-4 py-2 bg-pharaoh-gold hover:bg-amber-400 text-pharaoh-navyDark font-black text-xs sm:text-sm rounded-xl shadow transition flex items-center gap-1.5">
                <i data-lucide="calendar-plus" class="w-4 h-4"></i>
                <span>إضافة موعد امتحان</span>
              </button>
            `}
          ` : ''}
        </div>
      </div>

      <!-- Main 2-Section Switcher Tabs: جدول المحاضرات | جدول الامتحانات -->
      <div class="grid grid-cols-2 gap-3 no-print">
        <button onclick="switchScheduleTab('lectures')" class="p-4 sm:p-5 rounded-3xl border-2 transition text-right flex items-center justify-between gap-3 ${activeTab === 'lectures' ? 'bg-pharaoh-navy text-white border-pharaoh-gold shadow-lg' : 'bg-white text-slate-700 border-slate-200 hover:border-pharaoh-gold/60'}">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${activeTab === 'lectures' ? 'bg-pharaoh-gold text-pharaoh-navyDark' : 'bg-slate-100 text-pharaoh-navy'}">
              <i data-lucide="book-open-check" class="w-5 h-5"></i>
            </div>
            <div class="min-w-0">
              <h3 class="font-black text-sm sm:text-base truncate">جدول المحاضرات</h3>
              <p class="text-[11px] ${activeTab === 'lectures' ? 'text-slate-300' : 'text-slate-400'} truncate">مواعيد المحاضرات الأسبوعية والقاعات</p>
            </div>
          </div>
          <span class="px-2.5 py-1 rounded-full text-xs font-black shrink-0 ${activeTab === 'lectures' ? 'bg-pharaoh-gold/20 text-pharaoh-goldLight border border-pharaoh-gold/40' : 'bg-slate-100 text-slate-600'}">
            ${allLectureSchedules.length + lectureImagesCount}
          </span>
        </button>

        <button onclick="switchScheduleTab('exams')" class="p-4 sm:p-5 rounded-3xl border-2 transition text-right flex items-center justify-between gap-3 ${activeTab === 'exams' ? 'bg-pharaoh-navy text-white border-pharaoh-gold shadow-lg' : 'bg-white text-slate-700 border-slate-200 hover:border-pharaoh-gold/60'}">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${activeTab === 'exams' ? 'bg-pharaoh-gold text-pharaoh-navyDark' : 'bg-slate-100 text-pharaoh-navy'}">
              <i data-lucide="file-spreadsheet" class="w-5 h-5"></i>
            </div>
            <div class="min-w-0">
              <h3 class="font-black text-sm sm:text-base truncate">جدول الامتحانات</h3>
              <p class="text-[11px] ${activeTab === 'exams' ? 'text-slate-300' : 'text-slate-400'} truncate">مواعيد الامتحانات الرسمية واللجان</p>
            </div>
          </div>
          <span class="px-2.5 py-1 rounded-full text-xs font-black shrink-0 ${activeTab === 'exams' ? 'bg-pharaoh-gold/20 text-pharaoh-goldLight border border-pharaoh-gold/40' : 'bg-slate-100 text-slate-600'}">
            ${allExamSchedules.length + examImagesCount}
          </span>
        </button>
      </div>

      <!-- Filter Bar by Department & Year -->
      <div class="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-3 no-print">
        <div class="flex flex-wrap items-center gap-2.5">
          <select onchange="state.scheduleFilterDept=this.value; updateUI();" class="px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 focus:border-pharaoh-gold focus:outline-none">
            <option value="ALL" ${fDept === 'ALL' ? 'selected' : ''}>جميع الأقسام والشعب</option>
            ${getDepartmentsForYear(fYear !== 'ALL' ? Number(fYear) : null).map(d => `
              <option value="${d.code}" ${fDept === d.code ? 'selected' : ''}>${d.name} (${d.code})</option>
            `).join('')}
          </select>

          <select onchange="state.scheduleFilterYear=this.value; updateUI();" class="px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 focus:border-pharaoh-gold focus:outline-none">
            <option value="ALL" ${fYear === 'ALL' ? 'selected' : ''}>جميع الفرق الدراسية</option>
            <option value="1" ${fYear === '1' ? 'selected' : ''}>الفرقة الأولى</option>
            <option value="2" ${fYear === '2' ? 'selected' : ''}>الفرقة الثانية</option>
            <option value="3" ${fYear === '3' ? 'selected' : ''}>الفرقة الثالثة</option>
            <option value="4" ${fYear === '4' ? 'selected' : ''}>الفرقة الرابعة</option>
          </select>

          ${(fDept !== 'ALL' || fYear !== 'ALL') ? `
            <button onclick="state.scheduleFilterDept='ALL'; state.scheduleFilterYear='ALL'; updateUI();" class="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl transition">
              إلغاء التصفية
            </button>
          ` : ''}
        </div>

        ${student ? `
          <button onclick="applyMyStudentScheduleFilter()" class="px-3.5 py-2 bg-pharaoh-navy/10 hover:bg-pharaoh-navy text-pharaoh-navy hover:text-pharaoh-gold font-bold text-xs rounded-xl transition flex items-center gap-1.5">
            <i data-lucide="filter" class="w-3.5 h-3.5"></i>
            <span>عرض جدول فرقتي (${escapeHtmlClient(getDeptName(student.departmentCode))} - ${escapeHtmlClient(student.academicYear || `الفرقة ${student.yearGroup || 1}`)})</span>
          </button>
        ` : ''}
      </div>

      <!-- Uploaded Schedule Images Gallery (إن وجدت صور مرفوعة لهذا القسم) -->
      ${filteredImages.length > 0 ? `
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-base sm:text-lg font-black text-pharaoh-navy flex items-center gap-2">
              <i data-lucide="images" class="w-5 h-5 text-emerald-600"></i>
              <span>${activeTab === 'lectures' ? 'صور وملفات جدول المحاضرات الرسمية' : 'صور وملفات جدول الامتحانات الرسمية'}</span>
            </h3>
            <span class="text-xs font-bold text-slate-500">${filteredImages.length} جدول مرفوع</span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            ${filteredImages.map(img => {
              const deptText = img.departmentCode === 'ALL' ? 'جميع الأقسام' : `${getDeptName(img.departmentCode)} (${img.departmentCode})`;
              const yearText = yearLabelFn(img.yearGroup);
              const dateStr = img.uploadedAt ? new Date(img.uploadedAt).toLocaleDateString('ar-EG', { dateStyle: 'medium' }) : '';
              return `
                <div class="bg-white rounded-3xl border border-slate-200 hover:border-pharaoh-gold shadow-sm hover:shadow-md transition overflow-hidden flex flex-col">
                  ${img.isPdf ? `
                    <a href="${escapeHtmlClient(img.imageUrl)}" target="_blank" class="h-52 bg-gradient-to-br from-rose-50 to-amber-50 flex flex-col items-center justify-center gap-2.5 p-6 border-b border-slate-100 group">
                      <div class="w-16 h-16 rounded-2xl bg-rose-600 text-white flex items-center justify-center shadow-lg group-hover:scale-105 transition">
                        <i data-lucide="file-text" class="w-8 h-8"></i>
                      </div>
                      <span class="font-black text-sm text-pharaoh-navy">ملف PDF للجدول الرسمي</span>
                      <span class="text-xs text-slate-500">اضغط للفتح أو التحميل (${escapeHtmlClient(img.formattedSize || '')})</span>
                    </a>
                  ` : `
                    <div class="relative bg-slate-100 border-b border-slate-100 cursor-zoom-in group overflow-hidden" onclick="openScheduleImageLightbox(${img.id})">
                      <img src="${escapeHtmlClient(img.imageUrl)}" alt="${escapeHtmlClient(img.title)}" loading="lazy" class="w-full max-h-80 object-contain bg-white group-hover:scale-[1.02] transition duration-300">
                      <div class="absolute bottom-3 left-3 bg-pharaoh-navyDark/85 text-pharaoh-goldLight px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 shadow no-print">
                        <i data-lucide="maximize-2" class="w-3.5 h-3.5"></i>
                        <span>اضغط للتكبير</span>
                      </div>
                    </div>
                  `}

                  <div class="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                    <div class="space-y-2">
                      <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span class="px-2.5 py-0.5 rounded-full font-black bg-pharaoh-navy text-pharaoh-gold">${escapeHtmlClient(deptText)}</span>
                        <span class="px-2.5 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">${escapeHtmlClient(yearText)}</span>
                        ${dateStr ? `<span class="text-slate-400 mr-auto">${dateStr}</span>` : ''}
                      </div>
                      <h4 class="font-black text-base text-slate-900">${escapeHtmlClient(img.title)}</h4>
                      ${img.notes ? `<p class="text-xs text-slate-600 leading-relaxed">${escapeHtmlClient(img.notes)}</p>` : ''}
                    </div>

                    <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 no-print">
                      <div class="flex items-center gap-2">
                        ${!img.isPdf ? `
                          <button onclick="openScheduleImageLightbox(${img.id})" class="px-3 py-1.5 bg-pharaoh-navy hover:bg-pharaoh-navyLight text-pharaoh-gold text-xs font-bold rounded-xl flex items-center gap-1.5 transition">
                            <i data-lucide="eye" class="w-3.5 h-3.5"></i>
                            <span>عرض كامل</span>
                          </button>
                        ` : ''}
                        <a href="${escapeHtmlClient(img.imageUrl)}" target="_blank" download class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition">
                          <i data-lucide="download" class="w-3.5 h-3.5"></i>
                          <span>تحميل</span>
                        </a>
                      </div>
                      ${role === 'ADMIN' ? `
                        <button onclick="handleDeleteScheduleImage(${img.id})" class="px-3 py-1.5 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-bold rounded-xl flex items-center gap-1 transition" title="حذف صورة الجدول">
                          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                          <span>حذف</span>
                        </button>
                      ` : ''}
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      ${activeTab === 'lectures' ? `
        <!-- SECTION 1: جدول المحاضرات الأسبوعي -->
        ${filteredLectures.length > 0 || filteredImages.length === 0 ? `
          <div class="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
            <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 class="font-black text-sm sm:text-base text-pharaoh-navy flex items-center gap-2">
                <i data-lucide="clock" class="w-4 h-4 text-pharaoh-goldDark"></i>
                <span>مواعيد جدول المحاضرات الأسبوعي</span>
              </h3>
              <span class="text-xs text-slate-400 font-bold">${filteredLectures.length} موعد</span>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-right text-xs sm:text-sm">
                <thead class="bg-pharaoh-navyDark text-pharaoh-goldLight font-bold">
                  <tr>
                    <th class="p-4">اليوم</th>
                    <th class="p-4">التوقيت</th>
                    <th class="p-4">المادة الدراسية</th>
                    <th class="p-4">أستاذ المادة</th>
                    <th class="p-4">الشعبة والفرقة</th>
                    <th class="p-4">المدرج / القاعة</th>
                    ${role === 'ADMIN' ? '<th class="p-4 no-print">إجراء</th>' : ''}
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${filteredLectures.length === 0 ? `
                    <tr>
                      <td colspan="${role === 'ADMIN' ? 7 : 6}" class="p-10 text-center text-slate-400 space-y-2">
                        <p class="font-bold text-slate-500">لا توجد مواعيد محاضرات مسجلة حالياً</p>
                        ${role === 'ADMIN' ? `<p class="text-xs">يمكنك رفع <strong>صورة جدول المحاضرات</strong> مباشرة أو إضافة المواعيد يدوياً من الأزرار بالأعلى.</p>` : ''}
                      </td>
                    </tr>
                  ` : filteredLectures.map(item => `
                    <tr class="hover:bg-slate-50 transition">
                      <td class="p-4 font-black text-pharaoh-navy whitespace-nowrap">${escapeHtmlClient(item.dayOfWeek)}</td>
                      <td class="p-4 font-bold text-emerald-700 whitespace-nowrap">${escapeHtmlClient(item.startTime)}${item.endTime ? ` — ${escapeHtmlClient(item.endTime)}` : ''}</td>
                      <td class="p-4 font-extrabold text-slate-900">${escapeHtmlClient(item.subjectName)}</td>
                      <td class="p-4 text-slate-600">${escapeHtmlClient(item.doctorName || 'هيئة التدريس')}</td>
                      <td class="p-4 text-slate-600 whitespace-nowrap">
                        <span class="bg-slate-100 px-2.5 py-1 rounded-lg text-xs font-bold text-pharaoh-navy">
                          ${escapeHtmlClient(getDeptName(item.departmentCode))} (${escapeHtmlClient(item.departmentCode)}) • ${yearLabelFn(item.yearGroup)}
                        </span>
                      </td>
                      <td class="p-4 font-bold text-slate-800">${escapeHtmlClient(item.hall)}</td>
                      ${role === 'ADMIN' ? `
                        <td class="p-4 no-print">
                          <button onclick="handleDeleteLectureSchedule(${item.id})" class="text-rose-500 hover:bg-rose-50 p-1.5 rounded-lg" title="حذف الموعد">
                            <i data-lucide="trash-2" class="w-4 h-4"></i>
                          </button>
                        </td>
                      ` : ''}
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        ` : ''}
      ` : `
        <!-- SECTION 2: جدول الامتحانات الرسمية -->
        <div class="bg-amber-50 border-r-4 border-amber-500 p-4 rounded-2xl flex items-start gap-3">
          <i data-lucide="alert-circle" class="w-5 h-5 text-amber-600 shrink-0 mt-0.5"></i>
          <div class="text-xs text-amber-900 space-y-1">
            <p class="font-bold">تعليمات هامة للطلاب أثناء فترة الامتحانات:</p>
            <p>1. الحضور قبل موعد بدء اللجنة بـ 30 دقيقة على الأقل، ولن يُسمح بالدخول بعد انقضاء ربع ساعة من بدء الامتحان.</p>
            <p>2. إبراز الكارنيه الجامعي الرقمي أو الورقي المعتمد شرط أساسي لدخول قاعات ومدرجات الامتحان.</p>
            <p>3. يُحظر تماماً اصطحاب الهواتف المحمولة أو أي أجهزة ذكية داخل اللجان.</p>
          </div>
        </div>

        ${filteredExams.length > 0 || filteredImages.length === 0 ? `
          <div class="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
            <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 class="font-black text-sm sm:text-base text-pharaoh-navy flex items-center gap-2">
                <i data-lucide="calendar-check-2" class="w-4 h-4 text-pharaoh-goldDark"></i>
                <span>مواعيد جدول الامتحانات الرسمية</span>
              </h3>
              <span class="text-xs text-slate-400 font-bold">${filteredExams.length} امتحان</span>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-right text-xs sm:text-sm">
                <thead class="bg-pharaoh-navyDark text-pharaoh-goldLight font-bold">
                  <tr>
                    <th class="p-4">تاريخ الامتحان</th>
                    <th class="p-4">المادة الدراسية</th>
                    <th class="p-4">الشعبة والفرقة</th>
                    <th class="p-4">توقيت البدء</th>
                    <th class="p-4">المدة</th>
                    <th class="p-4">المدرج / القاعة</th>
                    ${role === 'ADMIN' ? '<th class="p-4 no-print">إجراء</th>' : ''}
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${filteredExams.length === 0 ? `
                    <tr>
                      <td colspan="${role === 'ADMIN' ? 7 : 6}" class="p-10 text-center text-slate-400 space-y-2">
                        <p class="font-bold text-slate-500">لا توجد مواعيد امتحانات مسجلة حالياً</p>
                        ${role === 'ADMIN' ? `<p class="text-xs">يمكنك رفع <strong>صورة جدول الامتحانات</strong> مباشرة أو إضافة المواعيد يدوياً من الأزرار بالأعلى.</p>` : ''}
                      </td>
                    </tr>
                  ` : filteredExams.map(exam => `
                    <tr class="hover:bg-slate-50 transition">
                      <td class="p-4 font-bold text-pharaoh-navy whitespace-nowrap">${escapeHtmlClient(exam.examDate)}</td>
                      <td class="p-4 font-extrabold text-slate-900">${escapeHtmlClient(exam.subjectName)}</td>
                      <td class="p-4 text-slate-600 whitespace-nowrap">
                        <span class="bg-slate-100 px-2.5 py-1 rounded-lg text-xs font-bold text-pharaoh-navy">
                          ${escapeHtmlClient(getDeptName(exam.departmentCode))} (${escapeHtmlClient(exam.departmentCode)}) • ${yearLabelFn(exam.yearGroup)}
                        </span>
                      </td>
                      <td class="p-4 font-bold text-emerald-600 whitespace-nowrap">${escapeHtmlClient(exam.startTime)}</td>
                      <td class="p-4 text-slate-500 whitespace-nowrap">${exam.durationHours || 2} ساعات</td>
                      <td class="p-4 font-bold text-slate-800">${escapeHtmlClient(exam.hall)}</td>
                      ${role === 'ADMIN' ? `
                        <td class="p-4 no-print">
                          <button onclick="handleDeleteExam(${exam.id})" class="text-rose-500 hover:bg-rose-50 p-1.5 rounded-lg" title="حذف الامتحان">
                            <i data-lucide="trash-2" class="w-4 h-4"></i>
                          </button>
                        </td>
                      ` : ''}
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        ` : ''}
      `}

    </div>
  `;
}

/**
 * 6. شاشة الكارنيه الجامعي الذكي (Digital Student ID Card)
 */
function getStudentCardViewHTML() {
  const student = (state.user && state.user.role === 'STUDENT' && state.user.data) ? state.user.data : null;

  if (!student) {
    return `
      <div class="max-w-xl mx-auto bg-white rounded-3xl p-10 text-center border border-slate-200 shadow-sm space-y-4">
        <div class="w-16 h-16 mx-auto rounded-2xl bg-pharaoh-navy/10 text-pharaoh-navy flex items-center justify-center">
          <i data-lucide="id-card" class="w-8 h-8"></i>
        </div>
        <h2 class="text-xl font-black text-pharaoh-navy">الكارنيه الجامعي الرقمي</h2>
        <p class="text-xs sm:text-sm text-slate-500">لا توجد بيانات طالب لعرض الكارنيه حالياً. يرجى تسجيل الدخول بحساب طالب مسجل في معاهد الفراعنة العليا.</p>
        <button onclick="navigateTo('home')" class="px-5 py-2.5 bg-pharaoh-navy text-pharaoh-gold font-bold text-xs rounded-xl shadow">العودة لصفحة الدخول</button>
      </div>
    `;
  }

  return `
    <div class="max-w-xl mx-auto space-y-6">
      
      <div class="text-center space-y-1">
        <h2 class="text-2xl font-black text-pharaoh-navy">الكارنيه الجامعي الرقمي المعتمد</h2>
        <p class="text-xs text-slate-500">بطاقة إثبات القيد الرسمية الصادرة من إدارة شؤون طلاب معاهد الفراعنة العليا</p>
      </div>

      <!-- The Digital Card (Official Pharaohs Theme) -->
      <div id="printableArea" class="flex justify-center">
        <div class="w-full card-gold-gradient rounded-3xl p-6 sm:p-7 text-white shadow-2xl relative overflow-hidden">
          
          <!-- Decorative Background Elements -->
          <div class="absolute -left-16 -bottom-16 w-48 h-48 bg-pharaoh-gold/15 rounded-full blur-2xl pointer-events-none"></div>
          <div class="absolute -right-16 -top-16 w-48 h-48 bg-pharaoh-navyLight/60 rounded-full blur-2xl pointer-events-none"></div>

          <!-- Card Header -->
          <div class="flex items-center justify-between border-b border-pharaoh-gold/40 pb-4 mb-5">
            <div class="flex items-center gap-3">
              <div class="w-12 h-12 rounded-2xl bg-white p-1 shadow-md border border-pharaoh-gold overflow-hidden shrink-0 flex items-center justify-center">
                <img src="/assets/logo.jpg" alt="شعار معاهد الفراعنة العليا" class="w-full h-full object-contain">
              </div>
              <div>
                <h3 class="text-lg font-black text-pharaoh-goldLight tracking-wide">معاهد الفراعنة العليا</h3>
                <p class="text-[11px] text-slate-300">شؤون الطلاب • العام الأكاديمي 2026/2027</p>
              </div>
            </div>
            <div class="text-left">
              <span class="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 px-2.5 py-1 rounded-full font-bold">
                ✓ قيد سارٍ ومعتمد
              </span>
            </div>
          </div>

          <!-- Student Profile Body -->
          <div class="flex flex-col sm:flex-row gap-5 items-center sm:items-start mb-6">
            
            <!-- Photo Avatar -->
            <div class="w-28 h-32 rounded-2xl bg-slate-800 border-2 border-pharaoh-gold flex flex-col items-center justify-center p-2 text-center shadow-lg relative group">
              <i data-lucide="user" class="w-14 h-14 text-pharaoh-goldLight/70"></i>
              <span class="text-[10px] text-pharaoh-gold font-bold mt-1">صورة الطالب</span>
            </div>

            <!-- Details Fields -->
            <div class="flex-1 space-y-2 text-right w-full">
              <div>
                <p class="text-[11px] text-pharaoh-goldLight font-bold">اسم الطالب:</p>
                <h4 class="text-base sm:text-lg font-black text-white">${escapeHtmlClient(student.fullName || '')}</h4>
              </div>

              <div class="grid grid-cols-2 gap-2 text-xs pt-1">
                <div>
                  <p class="text-[10px] text-slate-300">الكود الأكاديمي:</p>
                  <p class="font-mono font-bold text-pharaoh-gold text-sm">${escapeHtmlClient(student.studentCode || '')}</p>
                </div>
                <div>
                  <p class="text-[10px] text-slate-300">الرقم القومي:</p>
                  <p class="font-mono font-bold text-slate-200 text-xs">${escapeHtmlClient(student.nationalId || '')}</p>
                </div>
                <div>
                  <p class="text-[10px] text-slate-300">الشعبة / التخصص:</p>
                  <p class="font-bold text-slate-100">${escapeHtmlClient(getDeptName(student.departmentCode))}</p>
                </div>
                <div>
                  <p class="text-[10px] text-slate-300">الفرقة المقيد بها:</p>
                  <p class="font-bold text-slate-100">${escapeHtmlClient(student.academicYear || 'الفرقة الأولى')}</p>
                </div>
              </div>
            </div>

          </div>

          <!-- Barcode & QR Code Footer -->
          <div class="bg-pharaoh-navyDark/90 rounded-2xl p-4 border border-pharaoh-gold/30 flex flex-col sm:flex-row items-center justify-between gap-4">
            
            <!-- Live Barcode -->
            <div class="flex flex-col items-center">
              <svg id="studentBarcode" class="max-h-12 bg-white rounded p-1"></svg>
              <span class="text-[10px] font-mono text-slate-300 mt-1">${escapeHtmlClient(student.studentCode || '')}</span>
            </div>

            <!-- Official Stamp -->
            <div class="text-center">
              <div class="w-14 h-14 rounded-full border-2 border-pharaoh-gold/60 border-dashed flex flex-col items-center justify-center p-1 text-pharaoh-gold">
                <i data-lucide="stamp" class="w-5 h-5"></i>
                <span class="text-[8px] font-bold">خاتم المعهد</span>
              </div>
            </div>

            <!-- Live QR Code -->
            <div class="flex flex-col items-center">
              <div id="studentQrcode" class="bg-white p-1 rounded-xl"></div>
              <span class="text-[9px] text-slate-400 mt-1">مسح للتحقق</span>
            </div>

          </div>

        </div>
      </div>

      <!-- Card Action Buttons -->
      <div class="flex flex-wrap items-center justify-center gap-3 no-print">
        <button onclick="window.print()" class="px-6 py-2.5 bg-pharaoh-navy hover:bg-pharaoh-navyLight text-pharaoh-gold font-bold text-sm rounded-xl shadow-lg transition flex items-center gap-2">
          <i data-lucide="printer" class="w-4 h-4"></i>
          <span>طباعة الكارنيه الرسمي</span>
        </button>
      </div>

    </div>
  `;
}

function initStudentCardVisuals() {
  const student = (state.user && state.user.role === 'STUDENT' && state.user.data) ? state.user.data : null;
  if (!student || !student.studentCode) return;

  // 1. توليد الباركود
  if (window.JsBarcode && document.getElementById('studentBarcode')) {
    try {
      JsBarcode('#studentBarcode', student.studentCode, {
        format: 'CODE128',
        lineColor: '#0F1C3F',
        width: 1.5,
        height: 35,
        displayValue: false
      });
    } catch (e) {
      console.warn('Barcode error:', e);
    }
  }

  // 2. توليد رمز QR
  const qrContainer = document.getElementById('studentQrcode');
  if (window.QRCode && qrContainer) {
    qrContainer.innerHTML = '';
    new QRCode(qrContainer, {
      text: `PHARAOHS-VERIFIED:${student.studentCode}:${student.nationalId}`,
      width: 56,
      height: 56,
      colorDark: '#0F1C3F',
      colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.M
    });
  }
}

/**
 * 6.5 شاشة تسجيل المقررات بنظام الساعات المعتمدة (Credit Hour Course Registration View)
 * تتيح حرية تامة للطالب لاختيار أي مواد، تصفيتها، البحث فيها، أو إضافة أي مادة مخصصة
 */
function getCourseRegistrationViewHTML() {
  const role = state.user ? state.user.role : 'GUEST';
  if (role === 'DOCTOR') {
    return `
      <div class="max-w-lg mx-auto bg-white rounded-3xl p-8 text-center shadow-sm border border-amber-200 space-y-4">
        <div class="w-16 h-16 mx-auto rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center">
          <i data-lucide="shield-alert" class="w-8 h-8"></i>
        </div>
        <h3 class="text-xl font-black text-slate-900">قسم تسجيل المواد غير متاح لحساب الدكتور</h3>
        <p class="text-xs text-slate-500">إدارة تسجيل المواد والساعات مخصصة لمسؤول النظام (إدارة شؤون الطلاب) فقط. يمكنك متابعة المواد المسجلة لطلابك من قسم "الطلاب والمواد".</p>
        <button onclick="navigateTo('students')" class="px-5 py-2.5 bg-pharaoh-navy text-pharaoh-gold font-bold text-xs rounded-xl">الذهاب لقسم الطلاب والمواد</button>
      </div>
    `;
  }

  // واجهة الطالب: عرض المواد المسجلة له فقط من شيت مسؤول النظام (للعرض والطباعة فقط بدون اختيار أو إضافة أو حذف)
  if (role === 'STUDENT') {
    const student = (state.user && state.user.data) ? state.user.data : {
      fullName: 'طالب',
      studentCode: '—',
      nationalId: '—',
      academicYear: 'الفرقة الأولى',
      departmentCode: 'GENERAL'
    };
    const myReg = state.myRegistration;
    const assignedCourses = (myReg && Array.isArray(myReg.courses) && myReg.courses.length > 0)
      ? myReg.courses
      : (myReg && Array.isArray(myReg.registeredCourseIds) && myReg.registeredCourseIds.length > 0)
        ? myReg.registeredCourseIds.map(cid => (state.courses || []).find(c => c.id === cid) || {
            id: cid,
            name: cid,
            code: cid,
            creditHours: 3,
            type: 'مقرر مسجل',
            doctorName: 'هيئة التدريس',
            academicYear: student.academicYear || ''
          })
        : [];
    const totalAssignedHours = assignedCourses.reduce((sum, c) => sum + (Number(c.creditHours) || 3), 0);
    const isRegConfirmed = Boolean(myReg && myReg.confirmed);
    const regSemesterSel = state.regSemester || (myReg && myReg.semesterKey) || 'first';
    const regYearSel = state.regAcademicYear || (myReg && myReg.academicYearLabel) || '2026/2027';

    return `
      <div class="space-y-6">

        <!-- Student Hero Header -->
        <div class="bg-gradient-to-br from-pharaoh-navyDark via-pharaoh-navy to-pharaoh-navyLight text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-pharaoh-gold/30 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
          <div class="absolute -left-16 -top-16 w-56 h-56 bg-pharaoh-gold/10 rounded-full blur-3xl pointer-events-none"></div>
          <div class="space-y-2 text-right z-10">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs bg-pharaoh-gold text-pharaoh-navyDark font-black px-3 py-1 rounded-full uppercase tracking-wider">
                نظام الساعات المعتمدة (Credit Hours)
              </span>
              <span class="text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 px-3 py-1 rounded-full font-bold">
                ${escapeHtmlClient((myReg && myReg.semester) || state.courseRules.currentSemester || 'الفصل الدراسي الأول 2026/2027')}
              </span>
            </div>
            <h2 class="text-2xl sm:text-3xl font-black text-white">
              المواد المسجلة والساعات المعتمدة
            </h2>
            <p class="text-xs text-slate-300">
              المقررات الدراسية المعتمدة لك من خلال إدارة شؤون الطلاب (مسؤول النظام)
            </p>
          </div>

          <div class="flex flex-wrap items-end gap-3 z-10 justify-end w-full md:w-auto">
            ${assignedCourses.length > 0 ? `
              <div class="flex flex-col gap-1 text-right">
                <label class="text-[10px] font-bold text-slate-300">الفصل الدراسي</label>
                <select id="regSemesterSelect" onchange="state.regSemester=this.value" ${isRegConfirmed ? 'disabled' : ''} class="px-3 py-2 rounded-xl bg-white text-pharaoh-navyDark font-bold text-xs">
                  <option value="first" ${regSemesterSel === 'first' ? 'selected' : ''}>الفصل الدراسي الأول</option>
                  <option value="second" ${regSemesterSel === 'second' ? 'selected' : ''}>الفصل الدراسي الثاني</option>
                </select>
              </div>
              <div class="flex flex-col gap-1 text-right">
                <label class="text-[10px] font-bold text-slate-300">العام الدراسي</label>
                <select id="regAcademicYearSelect" onchange="state.regAcademicYear=this.value" ${isRegConfirmed ? 'disabled' : ''} class="px-3 py-2 rounded-xl bg-white text-pharaoh-navyDark font-bold text-xs">
                  ${['2025/2026', '2026/2027', '2027/2028'].map(y => `<option value="${y}" ${regYearSel === y ? 'selected' : ''}>${y}</option>`).join('')}
                </select>
              </div>
              ${isRegConfirmed ? `
                <span id="regConfirmedBadge" class="px-5 py-2.5 bg-emerald-500 text-white font-black text-xs sm:text-sm rounded-xl shadow-lg flex items-center gap-2">
                  <i data-lucide="check-circle-2" class="w-4 h-4"></i>
                  <span>تم تأكيد التسجيل</span>
                </span>
              ` : `
                <button id="confirmRegistrationBtn" onclick="handleStudentConfirmRegistration()" class="px-5 py-2.5 bg-pharaoh-gold hover:bg-amber-400 text-pharaoh-navyDark font-black text-xs sm:text-sm rounded-xl shadow-lg transition flex items-center gap-2 active:scale-95">
                  <i data-lucide="check-check" class="w-4 h-4"></i>
                  <span>تأكيد التسجيل</span>
                </button>
              `}
            ` : ''}
          </div>
        </div>

        <!-- Student Info & Total Credit Hours Card -->
        <div class="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
          <div class="space-y-2 text-right border-b lg:border-b-0 lg:border-l border-slate-100 pb-4 lg:pb-0 lg:pl-6">
            <div class="flex items-center gap-2.5">
              <div class="w-10 h-10 rounded-xl bg-pharaoh-navy text-pharaoh-gold flex items-center justify-center font-bold text-lg">
                🎓
              </div>
              <div>
                <h4 class="text-sm font-black text-slate-900">${escapeHtmlClient(student.fullName)}</h4>
                <p class="text-[11px] font-mono text-pharaoh-navyDark font-bold">كود الطالب: ${escapeHtmlClient(student.studentCode)}</p>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2 text-xs text-slate-600 pt-1">
              <div class="bg-slate-50 p-2 rounded-xl">
                <span class="text-slate-400 block text-[10px]">الفرقة المقيد بها:</span>
                <span class="font-bold text-slate-800">${escapeHtmlClient(student.academicYear || 'الفرقة الأولى')}</span>
              </div>
              <div class="bg-slate-50 p-2 rounded-xl">
                <span class="text-slate-400 block text-[10px]">الشعبة / التخصص:</span>
                <span class="font-bold text-slate-800">${escapeHtmlClient(getDeptName(student.departmentCode, student.yearGroup))}</span>
              </div>
            </div>
          </div>

          <div class="lg:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span class="text-xs font-bold text-slate-500 block">إجمالي الساعات المسجلة لك:</span>
              <div class="flex items-baseline gap-2 mt-1">
                <span class="text-3xl font-black text-pharaoh-navy font-mono">${totalAssignedHours}</span>
                <span class="text-sm font-bold text-slate-500">ساعة معتمدة</span>
                <span class="text-xs font-bold text-slate-400">(${assignedCourses.length} مواد)</span>
              </div>
            </div>
            <div class="text-right">
              ${assignedCourses.length > 0 ? `
                <span class="inline-flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-xl font-bold border bg-emerald-50 text-emerald-800 border-emerald-200">
                  <i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-600"></i>
                  <span>مسجل ومعتمد من إدارة شؤون الطلاب ✓</span>
                </span>
              ` : `
                <span class="inline-flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-xl font-bold border bg-slate-100 text-slate-600 border-slate-200">
                  <i data-lucide="clock" class="w-4 h-4 text-slate-400"></i>
                  <span>بانتظار رفع كشف المواد من الإدارة</span>
                </span>
              `}
            </div>
          </div>
        </div>

        <!-- Assigned Courses Only (Read-Only) -->
        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="text-base font-black text-slate-900 flex items-center gap-2">
              <i data-lucide="book-open-check" class="w-5 h-5 text-pharaoh-navy"></i>
              <span>المقررات المسجلة لك (${assignedCourses.length})</span>
            </h3>
          </div>

          ${assignedCourses.length === 0 ? `
            <div class="bg-white rounded-3xl p-10 text-center border border-slate-200 space-y-3">
              <div class="w-14 h-14 mx-auto rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center text-2xl">
                📚
              </div>
              <h4 class="font-black text-base text-slate-800">لم يتم تسجيل موادك الدراسية بعد</h4>
              <p class="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                ستظهر هنا المقررات الدراسية المعتمدة لك تلقائياً فور رفع كشف المواد المسجلة من قِبل مسؤول النظام (إدارة شؤون الطلاب).
              </p>
            </div>
          ` : `
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              ${assignedCourses.map(course => `
                <div class="rounded-3xl p-5 border-2 border-emerald-200 bg-white shadow-sm flex flex-col justify-between">
                  <div>
                    <div class="flex items-start justify-between gap-3 mb-2.5">
                      <span class="course-code font-mono text-xs font-black text-pharaoh-navy bg-slate-100 px-2.5 py-1 rounded-lg">
                        كود المادة: ${escapeHtmlClient(course.code || course.id || '—')}
                      </span>
                      <span class="text-xs font-black px-2.5 py-0.5 rounded-full bg-emerald-600 text-white">
                        ${Number(course.creditHours) || 3} ساعات
                      </span>
                    </div>

                    <h4 class="font-black text-base text-slate-900 mb-1.5 leading-snug">
                      ${escapeHtmlClient(course.name || course.id)}
                    </h4>

                    ${course.description ? `
                      <p class="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-3">
                        ${escapeHtmlClient(course.description)}
                      </p>
                    ` : ''}

                    <div class="flex items-center justify-between text-xs text-slate-600 pb-3 mb-3 border-b border-slate-100">
                      <span class="font-semibold flex items-center gap-1 text-[11px]">
                        <i data-lucide="user" class="w-3.5 h-3.5 text-slate-400"></i>
                        ${escapeHtmlClient(course.doctorName || 'هيئة التدريس')}
                      </span>
                      <span class="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md">
                        ${escapeHtmlClient(course.academicYear || student.academicYear || 'مقرر دراسي')} • ${escapeHtmlClient(course.type || 'مقرر مسجل')}
                      </span>
                    </div>
                  </div>

                  <div class="pt-1 space-y-2">
                    <div class="w-full py-2 px-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl font-black text-xs flex items-center justify-center gap-1.5">
                      <i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-600"></i>
                      <span>${isRegConfirmed ? 'مقرر مسجل ومؤكد ✓' : 'مقرر مستورد من الكشف'}</span>
                    </div>
                    ${isRegConfirmed ? '' : `
                    <button onclick="handleStudentRemoveCourse('${escapeHtmlClient(String(course.id))}', '${escapeHtmlClient(course.name || course.id)}')" class="remove-course-btn w-full py-2 px-3 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition">
                      <i data-lucide="trash-2" class="w-4 h-4"></i>
                      <span>إزالة المقرر من الكشف</span>
                    </button>`}
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>

      </div>
    `;
  }

  if (role !== 'ADMIN') {
    return `
      <div class="max-w-lg mx-auto bg-white rounded-3xl p-8 text-center shadow-sm border border-slate-200 space-y-4">
        <div class="w-16 h-16 mx-auto rounded-2xl bg-slate-100 text-pharaoh-navy flex items-center justify-center">
          <i data-lucide="lock" class="w-8 h-8"></i>
        </div>
        <h3 class="text-xl font-black text-slate-900">يرجى تسجيل الدخول أولاً</h3>
        <p class="text-xs text-slate-500">قم بتسجيل الدخول بحسابك الجامعي للاطلاع على المواد الدراسية المسجلة لك.</p>
        <button onclick="navigateTo('auth')" class="px-5 py-2.5 bg-pharaoh-navy text-pharaoh-gold font-bold text-xs rounded-xl">تسجيل الدخول</button>
      </div>
    `;
  }

  // واجهة مسؤول النظام (إدارة شؤون الطلاب): رفع شيت إكسيل، استعراض وإدارة كشف تسجيلات الطلاب، وإدارة المقررات
  const allAvailableCourses = state.courses || [];

  // تصفية المواد حسب البحث أو التبويب
  let filteredCourses = allAvailableCourses;
  if (state.courseSearchQuery && state.courseSearchQuery.trim()) {
    const q = state.courseSearchQuery.trim().toLowerCase();
    filteredCourses = filteredCourses.filter(c =>
      (c.name && c.name.toLowerCase().includes(q)) ||
      (c.code && c.code.toLowerCase().includes(q)) ||
      (c.doctorName && c.doctorName.toLowerCase().includes(q)) ||
      (c.description && c.description.toLowerCase().includes(q))
    );
  } else {
    const cat = state.courseCategoryFilter || 'ALL';
    if (cat === '2') {
      filteredCourses = filteredCourses.filter(c => String(c.yearGroup) === '2');
    } else if (cat === 'ELECTIVE') {
      filteredCourses = filteredCourses.filter(c => c.type && (c.type.includes('اختياري') || c.type.includes('متطلب')));
    } else if (cat === '1') {
      filteredCourses = filteredCourses.filter(c => String(c.yearGroup) === '1');
    } else if (cat === '3') {
      filteredCourses = filteredCourses.filter(c => String(c.yearGroup) === '3');
    } else if (cat === '4') {
      filteredCourses = filteredCourses.filter(c => String(c.yearGroup) === '4');
    }
  }

  return `
    <div class="space-y-6">

      <!-- Admin Hero Header -->
      <div class="bg-gradient-to-br from-pharaoh-navyDark via-pharaoh-navy to-pharaoh-navyLight text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-pharaoh-gold/30 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
        <div class="absolute -left-16 -top-16 w-56 h-56 bg-pharaoh-gold/10 rounded-full blur-3xl pointer-events-none"></div>
        <div class="space-y-2 text-right z-10">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-xs bg-pharaoh-gold text-pharaoh-navyDark font-black px-3 py-1 rounded-full uppercase tracking-wider">
              نظام الساعات المعتمدة (Credit Hours)
            </span>
            <span class="text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 px-3 py-1 rounded-full font-bold">
              ${state.courseRules.currentSemester || 'الفصل الدراسي الأول 2026/2027'}
            </span>
          </div>
          <h2 class="text-2xl sm:text-3xl font-black text-white">
            إدارة تسجيل المواد والساعات للطلاب
          </h2>
          <p class="text-xs text-slate-300">
            ارفع شيت إكسيل المواد المسجلة ليظهر لكل طالب مواده المعتمدة فقط (بدون إمكانية التعديل أو الإضافة من الطالب)
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3 z-10 justify-end w-full md:w-auto">
          <button onclick="openBulkCoursesModal()" class="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs sm:text-sm rounded-xl shadow-lg transition flex items-center gap-2 active:scale-95">
            <i data-lucide="file-spreadsheet" class="w-4 h-4"></i>
            <span>رفع شيت إكسيل المواد المسجلة</span>
          </button>
          <button onclick="openAddCustomCourseModal()" class="px-4 py-2.5 bg-gradient-to-r from-pharaoh-gold to-amber-400 hover:from-amber-400 hover:to-pharaoh-gold text-pharaoh-navyDark font-black text-xs sm:text-sm rounded-xl shadow-lg transition flex items-center gap-2 active:scale-95 border border-pharaoh-goldLight/40">
            <i data-lucide="plus-circle" class="w-4 h-4 text-pharaoh-navyDark"></i>
            <span>إضافة مادة جديدة ➕</span>
          </button>
        </div>
      </div>

      <!-- Admin View: All Student Course Registrations -->
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div class="flex items-center gap-2">
            <i data-lucide="clipboard-list" class="w-6 h-6 text-pharaoh-navy"></i>
            <h3 class="text-lg font-black text-pharaoh-navy">كشف تسجيلات الطلاب والمواد المسجلة (لوحة إدارة شؤون الطلاب)</h3>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-xs bg-pharaoh-navy text-pharaoh-gold px-3 py-1 rounded-full font-bold font-mono">
              ${(state.courseRegistrations || []).length} تسجيلات معتمدة
            </span>
          </div>
        </div>

        <div class="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-right text-xs">
              <thead class="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <tr>
                  <th class="p-4">اسم الطالب</th>
                  <th class="p-4">الكود الأكاديمي</th>
                  <th class="p-4">الفرقة والشعبة</th>
                  <th class="p-4">المقررات المسجلة</th>
                  <th class="p-4">إجمالي الساعات</th>
                  <th class="p-4">الحالة</th>
                  <th class="p-4">إجراءات</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 font-normal">
                ${(state.courseRegistrations || []).length === 0 ? `
                  <tr><td colspan="7" class="p-8 text-center text-slate-400">لا توجد تسجيلات بعد — قم برفع شيت إكسيل المواد المسجلة من الزر بالأعلى</td></tr>
                ` : (state.courseRegistrations || []).slice(0, 150).map((reg, regIdx) => {
                  const resolvedCourses = Array.isArray(reg.courses) && reg.courses.length > 0
                    ? reg.courses
                    : (reg.registeredCourseIds || []).map(cid => (state.courses || []).find(c => c.id === cid) || { id: cid, name: cid });
                  const extraCourses = resolvedCourses.slice(6);
                  const expandBoxId = `regExtraCourses_${regIdx}_${String(reg.studentCode || '').replace(/[^a-zA-Z0-9]/g, '')}`;
                  return `
                  <tr class="hover:bg-slate-50 transition">
                    <td class="p-4 font-bold text-slate-900">${escapeHtmlClient(reg.studentName)}</td>
                    <td class="p-4 font-mono font-bold text-pharaoh-navy">${escapeHtmlClient(reg.studentCode)}</td>
                    <td class="p-4 text-slate-600">${escapeHtmlClient(reg.academicYear)} • ${escapeHtmlClient(reg.departmentCode)}</td>
                    <td class="p-4 text-slate-700 max-w-md">
                      <div class="flex flex-wrap items-center gap-1">
                        <span class="font-black text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md text-[10px]">
                          ${resolvedCourses.length} مواد
                        </span>
                        ${resolvedCourses.slice(0, 6).map(c => `
                          <span class="px-2 py-0.5 bg-slate-100 text-slate-700 border border-slate-200 rounded-md text-[10px] font-bold">
                            ${escapeHtmlClient(c.name || c.id)}
                          </span>
                        `).join('')}
                        ${extraCourses.length > 0 ? `
                          <span id="${expandBoxId}" class="hidden flex-wrap items-center gap-1 contents-inline">
                            ${extraCourses.map(c => `
                              <span class="px-2 py-0.5 bg-indigo-50 text-indigo-800 border border-indigo-200 rounded-md text-[10px] font-bold">
                                ${escapeHtmlClient(c.name || c.id)}
                              </span>
                            `).join('')}
                          </span>
                          <button
                            type="button"
                            onclick="toggleExpandExtraCourses('${expandBoxId}', ${extraCourses.length}, this)"
                            class="px-2 py-0.5 bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 rounded-md text-[10px] font-black transition cursor-pointer"
                          >+${extraCourses.length} أخرى</button>
                        ` : ''}
                      </div>
                    </td>
                    <td class="p-4 font-mono font-black text-base text-pharaoh-navy whitespace-nowrap">
                      ${reg.totalCreditHours || 0} ساعة
                    </td>
                    <td class="p-4">
                      <span class="px-2.5 py-1 bg-emerald-500/20 text-emerald-800 border border-emerald-300 rounded-full font-bold text-[11px]">
                        ${reg.status === 'APPROVED' ? 'معتمد رسمياً ✓' : 'قيد المراجعة'}
                      </span>
                    </td>
                    <td class="p-4">
                      <div class="flex items-center gap-1.5">
                        <button onclick="previewCourseRegistrationForm('${escapeHtmlClient(reg.studentCode)}')" class="px-3 py-1 bg-pharaoh-navy text-pharaoh-gold rounded-xl font-bold hover:bg-pharaoh-navyLight flex items-center gap-1 transition">
                          <i data-lucide="printer" class="w-3.5 h-3.5"></i>
                          <span>الاستمارة</span>
                        </button>
                        <button onclick="handleResetCourseRegistration('${escapeHtmlClient(reg.studentCode)}')" class="px-2.5 py-1 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 rounded-xl font-bold transition" title="حذف تسجيل هذا الطالب">
                          حذف
                        </button>
                      </div>
                    </td>
                  </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Controls & Search Bar & Filter Categories (Admin Catalog) -->
      <div class="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
        <div class="relative">
          <input 
            type="text" 
            oninput="handleCourseSearchInput(this.value)" 
            value="${escapeHtmlClient(state.courseSearchQuery || '')}" 
            placeholder="🔍 ابحث عن أي مقرر في دليل النظام بالاسم أو الكود..." 
            class="w-full pl-4 pr-11 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-pharaoh-gold focus:ring-2 focus:ring-pharaoh-gold/20 outline-none transition"
          >
          <div class="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400">
            <i data-lucide="search" class="w-4 h-4"></i>
          </div>
          ${state.courseSearchQuery ? `
            <button onclick="handleCourseSearchInput('')" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-sm font-bold">
              مسح
            </button>
          ` : ''}
        </div>

        <div class="flex items-center justify-between gap-3 flex-wrap pt-1 border-t border-slate-100">
          <div class="flex items-center gap-1.5 text-xs font-bold flex-wrap">
            <span class="text-slate-400 ml-1">تصفية المقررات:</span>
            <button onclick="setCourseCategoryFilter('ALL')" class="px-3.5 py-1.5 rounded-xl transition ${state.courseCategoryFilter === 'ALL' ? 'bg-pharaoh-navy text-pharaoh-gold font-black shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
              <span>كافة المقررات (${(state.courses || []).length})</span>
            </button>
            <button onclick="setCourseCategoryFilter('1')" class="px-3 py-1.5 rounded-xl transition ${state.courseCategoryFilter === '1' ? 'bg-pharaoh-navy text-pharaoh-gold font-bold shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
              <span>الفرقة الأولى</span>
            </button>
            <button onclick="setCourseCategoryFilter('2')" class="px-3 py-1.5 rounded-xl transition ${state.courseCategoryFilter === '2' ? 'bg-pharaoh-navy text-pharaoh-gold font-bold shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
              <span>الفرقة الثانية</span>
            </button>
            <button onclick="setCourseCategoryFilter('3')" class="px-3 py-1.5 rounded-xl transition ${state.courseCategoryFilter === '3' ? 'bg-pharaoh-navy text-pharaoh-gold font-bold shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
              <span>الفرقة الثالثة</span>
            </button>
            <button onclick="setCourseCategoryFilter('4')" class="px-3 py-1.5 rounded-xl transition ${state.courseCategoryFilter === '4' ? 'bg-pharaoh-navy text-pharaoh-gold font-bold shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
              <span>الفرقة الرابعة</span>
            </button>
            <button onclick="setCourseCategoryFilter('ELECTIVE')" class="px-3.5 py-1.5 rounded-xl transition ${state.courseCategoryFilter === 'ELECTIVE' ? 'bg-pharaoh-navy text-pharaoh-gold font-bold shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
              <span>المواد الاختيارية</span>
            </button>
          </div>

          <button onclick="openAddCustomCourseModal()" class="text-xs font-bold text-pharaoh-navy hover:text-pharaoh-goldDark flex items-center gap-1">
            <i data-lucide="plus" class="w-3.5 h-3.5"></i>
            <span>إضافة مادة جديدة</span>
          </button>
        </div>
      </div>

      <!-- Admin Courses Catalog Grid -->
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-black text-slate-900 flex items-center gap-2">
            <i data-lucide="book-open-check" class="w-5 h-5 text-pharaoh-navy"></i>
            <span>المقررات المدرجة بالنظام (${filteredCourses.length})</span>
          </h3>
        </div>

        ${filteredCourses.length === 0 ? `
          <div class="bg-white rounded-3xl p-10 text-center border border-slate-200 space-y-3">
            <div class="w-12 h-12 mx-auto rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center text-xl">
              📚
            </div>
            <h4 class="font-black text-base text-slate-800">لا توجد مواد مضافة حالياً</h4>
            <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button onclick="openBulkCoursesModal()" class="px-5 py-2.5 bg-indigo-600 text-white font-bold text-xs rounded-xl shadow">
                رفع شيت إكسيل المواد المسجلة للطلبة
              </button>
              <button onclick="openAddCustomCourseModal()" class="px-5 py-2.5 bg-pharaoh-navy text-pharaoh-gold font-bold text-xs rounded-xl shadow">
                إضافة مادة جديدة يدوياً
              </button>
            </div>
          </div>
        ` : `
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            ${filteredCourses.map(course => `
              <div class="rounded-3xl p-5 border border-slate-200 bg-white hover:shadow-sm transition-all flex flex-col justify-between">
                <div>
                  <div class="flex items-start justify-between gap-3 mb-2.5">
                    <span class="font-mono text-xs font-black text-pharaoh-navy bg-slate-100 px-2.5 py-1 rounded-lg">
                      ${escapeHtmlClient(course.code || course.id)}
                    </span>
                    <span class="text-xs font-black px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      ${Number(course.creditHours) || 3} ساعات
                    </span>
                  </div>

                  <h4 class="font-black text-base text-slate-900 mb-1 leading-snug">
                    ${escapeHtmlClient(course.name)}
                  </h4>

                  ${course.description ? `
                    <p class="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-3">
                      ${escapeHtmlClient(course.description)}
                    </p>
                  ` : ''}

                  <div class="flex items-center justify-between text-xs text-slate-600 pt-2 border-t border-slate-100">
                    <span class="font-semibold flex items-center gap-1 text-[11px]">
                      <i data-lucide="user" class="w-3.5 h-3.5 text-slate-400"></i>
                      ${escapeHtmlClient(course.doctorName || 'هيئة التدريس')}
                    </span>
                    <span class="text-[10px] font-bold ${(course.type || '').includes('إجباري') ? 'text-blue-700 bg-blue-50 border border-blue-200' : 'text-amber-800 bg-amber-50 border border-amber-200'} px-2 py-0.5 rounded-md">
                      ${escapeHtmlClient(course.academicYear || `الفرقة ${course.yearGroup || 1}`)} • ${escapeHtmlClient(course.type || 'مقرر دراسي')}
                    </span>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>

    </div>
  `;
}

// التعديل اليدوي لقائمة المواد محصور في مسؤول النظام فقط
function toggleCourseSelection(courseId) {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('المواد الدراسية يتم اعتمادها حصراً من مسؤول النظام (إدارة شؤون الطلاب)', 'info');
    return;
  }
  if (!state.selectedCourseIds) state.selectedCourseIds = [];
  const idx = state.selectedCourseIds.indexOf(courseId);
  const targetCourse = (state.courses || []).find(c => c.id === courseId);
  const courseName = targetCourse ? targetCourse.name : 'المادة';

  if (idx >= 0) {
    state.selectedCourseIds.splice(idx, 1);
    showToast(`تمت إزالة "${courseName}" من سلة المواد`, 'info');
  } else {
    state.selectedCourseIds.push(courseId);
    const selectedList = (state.courses || []).filter(c => state.selectedCourseIds.includes(c.id));
    const totalHours = selectedList.reduce((sum, c) => sum + (c.creditHours || 3), 0);
    showToast(`تمت إضافة "${courseName}" بنجاح (إجمالي الساعات: ${totalHours} ساعة)`, 'success');
  }
  updateUI();
}

// تفريغ سلة المواد (حصراً لمسؤول النظام)
function clearCourseSelection() {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('إدارة المواد المسجلة مخصصة لمسؤول النظام فقط', 'info');
    return;
  }
  state.selectedCourseIds = [];
  showToast('تم تفريغ سلة المواد المختارة', 'info');
  updateUI();
}

// البحث الحي في المقررات
function handleCourseSearchInput(query) {
  state.courseSearchQuery = query;
  updateUI();
}

// تغيير تصفية الفئات
function setCourseCategoryFilter(filter) {
  state.courseCategoryFilter = filter;
  state.courseRegYear = (filter === '1' || filter === '2' || filter === '3' || filter === '4') ? filter : 'ALL';
  updateUI();
}

// فتح نافذة إضافة مادة مخصصة (حصراً لمسؤول النظام)
function openAddCustomCourseModal() {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('إضافة المواد الدراسية متاحة لمسؤول النظام فقط', 'error');
    return;
  }
  const nameInp = document.getElementById('customCourseNameInput');
  if (nameInp) nameInp.value = '';
  const descInp = document.getElementById('customCourseDescInput');
  if (descInp) descInp.value = '';
  openModal('addCustomCourseModal');
}

// معالجة إضافة مقرر دراسي جديد وحفظه في النظام (حصراً لمسؤول النظام)
async function handleAddNewCourseSubmit(e) {
  e.preventDefault();
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('إضافة المواد الدراسية متاحة لمسؤول النظام فقط', 'error');
    return;
  }
  const name = document.getElementById('customCourseNameInput').value;
  const code = document.getElementById('customCourseCodeInput').value;
  const creditHours = parseInt(document.getElementById('customCourseHoursInput').value) || 3;
  const yearGroup = parseInt(document.getElementById('customCourseYearInput').value) || 2;
  const type = document.getElementById('customCourseTypeInput').value || 'اختياري';
  const departmentCode = document.getElementById('customCourseDeptInput').value || 'ALL';
  const doctorName = document.getElementById('customCourseDoctorInput').value || 'د. عضو هيئة التدريس';
  const description = document.getElementById('customCourseDescInput').value;

  try {
    const res = await fetch('/api/courses', {
      method: 'POST',
      headers: getCallerAuthHeaders(true),
      body: JSON.stringify({ name, code, creditHours, yearGroup, type, departmentCode, doctorName, description })
    });
    const data = await res.json();
    if (res.ok && data.success && data.course) {
      if (!state.courses) state.courses = [];
      state.courses.push(data.course);
      closeModal('addCustomCourseModal');
      showToast(`تمت إضافة المقرر "${data.course.name}" بنجاح!`, 'success');
      updateUI();
    } else {
      showToast(data.error || 'تعذر إضافة المقرر', 'error');
    }
  } catch (err) {
    showToast('حدث خطأ أثناء إضافة المقرر', 'error');
  }
}

// تأكيد واعتماد تسجيل المقررات (حصراً لمسؤول النظام)
async function handleConfirmCourseRegistration() {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('اعتماد وتسجيل المواد يتم حصراً من خلال مسؤول النظام (إدارة شؤون الطلاب)', 'error');
    return;
  }
  showToast('استخدم زر "رفع شيت إكسيل المواد المسجلة" لاعتماد مواد الطلاب', 'info');
}

// حذف تسجيل المواد لطالب (حصراً لمسؤول النظام)
async function handleResetCourseRegistration(studentCode) {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('تعديل أو حذف تسجيل المواد متاح لمسؤول النظام فقط', 'error');
    return;
  }
  if (!confirm(`هل ترغب في حذف تسجيل المواد المسجلة للطالب (${studentCode})؟`)) return;
  try {
    const res = await fetch(`/api/courses/register/${encodeURIComponent(studentCode)}`, {
      method: 'DELETE',
      headers: getCallerAuthHeaders(true)
    });
    const data = await res.json();
    if (res.ok && data.success) {
      if (state.courseRegistrations) {
        state.courseRegistrations = state.courseRegistrations.filter(r => r.studentCode !== studentCode);
      }
      showToast('تم حذف تسجيل المقررات للطالب بنجاح', 'info');
      updateUI();
    } else {
      showToast(data.error || 'تعذر حذف التسجيل', 'error');
    }
  } catch (e) {
    showToast('خطأ أثناء الاتصال بالخادم', 'error');
  }
}

// معاينة وطباعة استمارة تسجيل المقررات الرسمية
function previewCourseRegistrationForm(studentCode) {
  const reg = (state.courseRegistrations || []).find(r => r.studentCode === studentCode) || state.myRegistration;
  const student = (state.students || []).find(s => s.studentCode === studentCode) || (state.user && state.user.data) || {
    fullName: reg ? reg.studentName : '—',
    studentCode: studentCode || '—',
    nationalId: reg ? reg.nationalId : '—',
    academicYear: reg ? reg.academicYear : 'الفرقة الثانية',
    departmentCode: reg ? reg.departmentCode : 'MIS'
  };

  const registeredIds = reg ? (reg.registeredCourseIds || []) : [];
  const coursesList = (reg && Array.isArray(reg.courses) && reg.courses.length > 0)
    ? reg.courses
    : registeredIds.map(cid => (state.courses || []).find(c => c.id === cid) || { id: cid, name: cid, code: cid, creditHours: 3, type: 'مقرر مسجل', doctorName: 'هيئة التدريس' });
  const totalHours = coursesList.reduce((sum, c) => sum + (Number(c.creditHours) || 3), 0);

  const container = document.getElementById('modalCourseRegPreviewContainer');
  if (!container) return;

  container.innerHTML = `
    <div class="bg-white border-2 border-slate-300 rounded-2xl p-6 sm:p-8 text-right text-slate-800 space-y-6 relative shadow-lg">
      
      <!-- Official Header -->
      <div class="border-b-2 border-pharaoh-navy pb-4 flex items-center justify-between">
        <div class="text-right">
          <p class="font-bold text-xs text-slate-500">جمهورية مصر العربية</p>
          <p class="font-bold text-xs text-slate-600">وزارة التعليم العالي والبحث العلمي</p>
          <h3 class="font-black text-base text-pharaoh-navy">معاهد الفراعنة العليا</h3>
          <p class="text-[11px] text-slate-500">إدارة شؤون التعليم والطلاب • الكنترول المركزي</p>
        </div>
        <div class="text-center">
          <div class="w-16 h-16 rounded-2xl bg-white border-2 border-pharaoh-gold flex items-center justify-center mx-auto shadow-sm p-1 overflow-hidden">
            <img src="/assets/logo.jpg" alt="شعار معاهد الفراعنة العليا المعتمد" class="w-full h-full object-contain">
          </div>
          <span class="text-[10px] font-bold text-pharaoh-goldDark block mt-1">معتمد أكاديمياً</span>
        </div>
        <div class="text-left flex flex-col items-end">
          <svg id="regFormBarcode" class="max-h-11 bg-white"></svg>
          <span class="font-mono text-[10px] text-slate-400 mt-0.5">${escapeHtmlClient(student.studentCode || '')}</span>
        </div>
      </div>

      <!-- Title Banner -->
      <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
        <h4 class="font-black text-lg text-pharaoh-navy">استمارة قيد وتسجيل المقررات الدراسية الرسمية</h4>
        <p class="text-xs text-slate-500 font-bold mt-0.5">
          نظام الساعات المعتمدة (Credit Hours) • ${state.courseRules.currentSemester || 'الفصل الدراسي الأول 2026/2027'}
        </p>
      </div>

      <!-- Student Data Grid -->
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-slate-50/70 p-4 rounded-xl border border-slate-200">
        <div>
          <span class="text-slate-400 block text-[10px]">اسم الطالب الرباعي:</span>
          <span class="font-black text-slate-900">${escapeHtmlClient(student.fullName || reg?.studentName || '—')}</span>
        </div>
        <div>
          <span class="text-slate-400 block text-[10px]">الكود الأكاديمي:</span>
          <span class="font-mono font-black text-pharaoh-navy">${escapeHtmlClient(student.studentCode || '—')}</span>
        </div>
        <div>
          <span class="text-slate-400 block text-[10px]">الرقم القومي:</span>
          <span class="font-mono font-bold text-slate-800">${escapeHtmlClient(student.nationalId || reg?.nationalId || '—')}</span>
        </div>
        <div>
          <span class="text-slate-400 block text-[10px]">الفرقة الدراسية:</span>
          <span class="font-bold text-slate-800">${escapeHtmlClient(student.academicYear || reg?.academicYear || 'الفرقة الثانية')}</span>
        </div>
        <div>
          <span class="text-slate-400 block text-[10px]">الشعبة / التخصص:</span>
          <span class="font-bold text-slate-800">${escapeHtmlClient(getDeptName(student.departmentCode || reg?.departmentCode))}</span>
        </div>
        <div>
          <span class="text-slate-400 block text-[10px]">المرشد الأكاديمي:</span>
          <span class="font-bold text-slate-800">${state.courseRules.academicAdvisor || 'الإرشاد الأكاديمي - معاهد الفراعنة العليا'}</span>
        </div>
      </div>

      <!-- Registered Courses Table -->
      <div>
        <h5 class="font-black text-xs text-slate-800 mb-2">المقررات المعتمدة للتسجيل في الفصل الدراسي:</h5>
        <div class="border border-slate-300 rounded-xl overflow-hidden">
          <table class="w-full text-right text-xs">
            <thead class="bg-pharaoh-navy text-white font-bold">
              <tr>
                <th class="p-2.5 text-center w-10">م</th>
                <th class="p-2.5">كود المقرر</th>
                <th class="p-2.5">اسم المادة الدراسية</th>
                <th class="p-2.5 text-center">الساعات</th>
                <th class="p-2.5 text-center">نوع المقرر</th>
                <th class="p-2.5">أستاذ المادة</th>
                <th class="p-2.5 text-center">توقيع أستاذ المادة</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              ${coursesList.map((c, idx) => `
                <tr class="${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}">
                  <td class="p-2.5 text-center font-bold font-mono text-slate-500">${idx + 1}</td>
                  <td class="p-2.5 font-mono font-bold text-pharaoh-navy">${c.code}</td>
                  <td class="p-2.5 font-bold text-slate-900">${c.name}</td>
                  <td class="p-2.5 text-center font-mono font-black">${c.creditHours}</td>
                  <td class="p-2.5 text-center">${c.type}</td>
                  <td class="p-2.5 text-slate-600">${c.doctorName || 'دكتور المادة'}</td>
                  <td class="p-2.5 text-center text-slate-300">_________________</td>
                </tr>
              `).join('')}
              <tr class="bg-pharaoh-navy/5 font-black border-t-2 border-slate-300 text-slate-900">
                <td colspan="3" class="p-3 text-left">إجمالي الساعات المعتمدة المسجلة:</td>
                <td class="p-3 text-center font-mono text-base text-pharaoh-navy">${totalHours} ساعة</td>
                <td colspan="3" class="p-3 text-slate-500 text-[11px] font-bold">
                  إجمالي المقررات المسجلة: ${coursesList.length} مقررات
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Signatures & Stamp Block -->
      <div class="pt-4 border-t border-slate-200 grid grid-cols-4 gap-4 text-center text-xs">
        <div class="space-y-8">
          <p class="font-bold text-slate-700">توقيع الطالب المسجل</p>
          <p class="text-slate-400 font-mono text-[11px]">..................................</p>
        </div>
        <div class="space-y-8">
          <p class="font-bold text-slate-700">المرشد الأكاديمي</p>
          <p class="text-slate-400 font-mono text-[11px]">..................................</p>
        </div>
        <div class="space-y-8">
          <p class="font-bold text-slate-700">مدير شؤون الطلاب</p>
          <p class="text-slate-400 font-mono text-[11px]">..................................</p>
        </div>
        <div class="space-y-2 flex flex-col items-center justify-center">
          <div class="w-16 h-16 rounded-full border-2 border-pharaoh-navy border-dashed flex flex-col items-center justify-center text-pharaoh-navy">
            <span class="text-[9px] font-bold">خاتم الكلية</span>
            <span class="text-[8px]">وشؤون الطلاب</span>
          </div>
        </div>
      </div>

    </div>
  `;

  openModal('courseRegFormModal');

  // رسم الباركود في الاستمارة
  setTimeout(() => {
    if (window.JsBarcode && document.getElementById('regFormBarcode') && student.studentCode && student.studentCode !== '—') {
      try {
        JsBarcode('#regFormBarcode', student.studentCode, {
          format: 'CODE128',
          lineColor: '#0F1C3F',
          width: 1.3,
          height: 32,
          displayValue: false
        });
      } catch (e) {
        console.warn('Barcode error:', e);
      }
    }
  }, 100);
}

/**
 * 7. شاشة لوحة تحكم الأدمن الشاملة (Admin Dashboard View)
 */
function getAdminDashboardViewHTML() {
  if (!state.user || state.user.role !== 'ADMIN') {
    return `
      <div class="max-w-lg mx-auto bg-white rounded-3xl p-8 text-center shadow-sm border border-rose-200 space-y-4">
        <div class="w-16 h-16 mx-auto rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
          <i data-lucide="shield-alert" class="w-8 h-8"></i>
        </div>
        <h3 class="text-xl font-black text-slate-900">منطقة مخصصة لمسؤول النظام فقط</h3>
        <p class="text-xs text-slate-500">يرجى تسجيل الدخول بحساب مسؤول النظام (Admin) للوصول إلى لوحة التحكم.</p>
        <button onclick="switchAuthTab(2); navigateTo('auth')" class="px-6 py-2.5 bg-rose-600 text-white font-bold text-xs rounded-xl">تسجيل دخول الأدمن</button>
      </div>
    `;
  }

  return `
    <div class="space-y-8">
      
      <!-- Admin Hero -->
      <div class="bg-gradient-to-r from-pharaoh-navyDark via-pharaoh-navy to-pharaoh-navyLight text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-pharaoh-gold/30 flex flex-col lg:flex-row items-center justify-between gap-6">
        <div>
          <span class="text-xs bg-pharaoh-gold text-pharaoh-navyDark font-bold px-3 py-1 rounded-full uppercase tracking-wider">
            Admin Control Center
          </span>
          <h2 class="text-2xl sm:text-3xl font-black text-pharaoh-goldLight mt-2">
            لوحة التحكم الشاملة وإدارة المنظومة
          </h2>
          <p class="text-xs sm:text-sm text-slate-300 mt-1">
            الإدارة الحصرية لإضافة الطلاب (يدوياً أو بشيت إكسيل)، وإضافة أعضاء هيئة التدريس، والملفات والامتحانات
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <button onclick="openModal('adminAddStudentModal')" class="px-4 py-2.5 bg-pharaoh-gold hover:bg-amber-400 text-pharaoh-navyDark font-black text-xs sm:text-sm rounded-xl shadow transition flex items-center gap-2">
            <i data-lucide="user-plus" class="w-4 h-4"></i>
            <span>إضافة طالب يدوياً</span>
          </button>
          <button onclick="resetBulkImportModal(); openModal('adminBulkImportStudentsModal')" class="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm rounded-xl shadow transition flex items-center gap-2">
            <i data-lucide="file-spreadsheet" class="w-4 h-4"></i>
            <span>رفع شيت إكسيل طلاب</span>
          </button>
          <button onclick="openBulkCoursesModal()" class="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs sm:text-sm rounded-xl shadow transition flex items-center gap-2">
            <i data-lucide="book-check" class="w-4 h-4"></i>
            <span>رفع إكسيل المواد المسجلة</span>
          </button>
          <button onclick="openImportBatchesModal()" class="px-4 py-2.5 bg-rose-600/90 hover:bg-rose-600 text-white font-black text-xs sm:text-sm rounded-xl shadow transition flex items-center gap-2">
            <i data-lucide="folder-kanban" class="w-4 h-4"></i>
            <span>الشيتات المرفوعة (${(state.studentImportBatches || []).length})</span>
          </button>
          <button onclick="openModal('adminAddDoctorModal')" class="px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-black text-xs sm:text-sm rounded-xl shadow transition flex items-center gap-2">
            <i data-lucide="graduation-cap" class="w-4 h-4"></i>
            <span>إضافة دكتور جديد</span>
          </button>
          <button onclick="openUploadCourseBookModal()" class="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-black text-xs sm:text-sm rounded-xl shadow transition flex items-center gap-2">
            <i data-lucide="book-plus" class="w-4 h-4"></i>
            <span>رفع كتاب مادة</span>
          </button>
          <button onclick="openUploadExamResultsModal()" class="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-black text-xs sm:text-sm rounded-xl shadow transition flex items-center gap-2">
            <i data-lucide="award" class="w-4 h-4"></i>
            <span>رفع نتائج اختبار</span>
          </button>
          <button onclick="openAdminNewsTickerModal()" class="px-4 py-2.5 bg-amber-500/20 hover:bg-amber-500/30 text-pharaoh-goldLight font-black text-xs sm:text-sm rounded-xl border border-pharaoh-gold/40 transition flex items-center gap-2">
            <i data-lucide="megaphone" class="w-4 h-4"></i>
            <span>شريط الأخبار</span>
          </button>
          <button onclick="openAdminChangePasswordModal()" class="px-4 py-2.5 bg-slate-700 hover:bg-slate-800 text-white font-black text-xs sm:text-sm rounded-xl shadow transition flex items-center gap-2">
            <i data-lucide="key-round" class="w-4 h-4"></i>
            <span>تغيير كلمة مرور الأدمن</span>
          </button>
          <button onclick="openModal('uploadModal')" class="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm rounded-xl border border-white/20 transition flex items-center gap-2">
            <i data-lucide="cloud-upload" class="w-4 h-4"></i>
            <span>رفع لـ R2</span>
          </button>
        </div>
      </div>

      <!-- KPI Statistics Cards -->
      <div class="grid grid-cols-2 lg:grid-cols-5 gap-4">
        
        <div onclick="navigateTo('students')" class="cursor-pointer bg-white rounded-2xl p-5 shadow-sm border border-slate-200 hover:border-pharaoh-gold transition flex items-center gap-4">
          <div class="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <i data-lucide="users" class="w-6 h-6"></i>
          </div>
          <div>
            <p class="text-xs text-slate-400 font-bold">إجمالي الطلاب</p>
            <div class="flex items-center gap-2">
              <h4 class="text-xl sm:text-2xl font-black text-slate-800">${state.students.length}</h4>
              ${(state.students || []).filter(s => s.isBlocked).length > 0 ? `
                <span class="text-[10px] bg-rose-100 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-full font-black">
                  ${(state.students || []).filter(s => s.isBlocked).length} محظور
                </span>
              ` : ''}
            </div>
          </div>
        </div>

        <div onclick="navigateTo('doctors')" class="cursor-pointer bg-white rounded-2xl p-5 shadow-sm border border-slate-200 hover:border-pharaoh-gold transition flex items-center gap-4">
          <div class="w-12 h-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
            <i data-lucide="graduation-cap" class="w-6 h-6"></i>
          </div>
          <div>
            <p class="text-xs text-slate-400 font-bold">أعضاء هيئة التدريس</p>
            <h4 class="text-xl sm:text-2xl font-black text-slate-800">${(state.doctors || []).length}</h4>
          </div>
        </div>

        <div class="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 flex items-center gap-4">
          <div class="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <i data-lucide="cloud" class="w-6 h-6"></i>
          </div>
          <div>
            <p class="text-xs text-slate-400 font-bold">ملفات Cloudflare R2</p>
            <h4 class="text-xl sm:text-2xl font-black text-slate-800">${state.r2Files.length || state.lectures.length}</h4>
          </div>
        </div>

        <div class="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 flex items-center gap-4">
          <div class="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <i data-lucide="book-open" class="w-6 h-6"></i>
          </div>
          <div>
            <p class="text-xs text-slate-400 font-bold">المحاضرات والمقررات</p>
            <h4 class="text-xl sm:text-2xl font-black text-slate-800">${state.lectures.length}</h4>
          </div>
        </div>

        <div class="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 flex items-center gap-4">
          <div class="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
            <i data-lucide="check-square" class="w-6 h-6"></i>
          </div>
          <div>
            <p class="text-xs text-slate-400 font-bold">تسليمات الواجبات</p>
            <h4 class="text-xl sm:text-2xl font-black text-slate-800">${state.submissions.length}</h4>
          </div>
        </div>

      </div>

      <!-- Quick Action Navigation Blocks -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div onclick="navigateTo('students')" class="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm hover:border-pharaoh-gold cursor-pointer transition space-y-2">
          <i data-lucide="users" class="w-8 h-8 text-pharaoh-goldDark"></i>
          <h4 class="font-black text-slate-900 text-base">إدارة شؤون الطلاب</h4>
          <p class="text-xs text-slate-500">إضافة الطلاب يدوياً، رفع شيت إكسيل/CSV، حظر أو فك حظر الطلاب برسالة مخصصة، وطباعة الكارنيهات.</p>
        </div>
        <div onclick="navigateTo('doctors')" class="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm hover:border-pharaoh-gold cursor-pointer transition space-y-2">
          <i data-lucide="graduation-cap" class="w-8 h-8 text-sky-600"></i>
          <h4 class="font-black text-slate-900 text-base">إدارة الدكاترة وهيئة التدريس</h4>
          <p class="text-xs text-slate-500">إضافة وحذف أعضاء هيئة التدريس المسموح لهم بالدخول وإدارة المقررات والمحاضرات.</p>
        </div>
        <div onclick="navigateTo('courses')" class="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm hover:border-pharaoh-gold cursor-pointer transition space-y-2">
          <i data-lucide="calendar-check" class="w-8 h-8 text-emerald-600"></i>
          <h4 class="font-black text-slate-900 text-base">تسجيل المواد والساعات</h4>
          <p class="text-xs text-slate-500">إدارة تسجيلات المقررات، حساب إجمالي الساعات المسجلة للطلاب، وطباعة الاستمارات.</p>
        </div>
        <div onclick="navigateTo('cloudflare')" class="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm hover:border-pharaoh-gold cursor-pointer transition space-y-2">
          <i data-lucide="hard-drive" class="w-8 h-8 text-pharaoh-navy"></i>
          <h4 class="font-black text-slate-900 text-base">مستعرض ملفات Cloudflare R2</h4>
          <p class="text-xs text-slate-500">تصفح حاوية lecture-data، ونسخ الروابط المباشرة، وحذف الملفات الزائدة.</p>
        </div>
      </div>

    </div>
  `;
}

/**
 * 8. شاشة شؤون الطلاب والمواد المسجلة (Admin & Doctor View)
 */
function buildStudentCourseRegLookupMaps() {
  const byCode = new Map();
  const byNid = new Map();
  const courseById = new Map((state.courses || []).map(c => [c.id, c]));

  (state.courseRegistrations || []).forEach(r => {
    const courses = (Array.isArray(r.courses) && r.courses.length > 0)
      ? r.courses
      : (r.registeredCourseIds || []).map(cid => courseById.get(cid) || { id: cid, name: cid, creditHours: 3 });
    const info = {
      registration: r,
      courses,
      totalHours: r.totalCreditHours || courses.reduce((s, c) => s + (Number(c.creditHours) || 3), 0)
    };
    const sc = normalizeDigitsClient(r.studentCode || '').toUpperCase();
    const nid = normalizeDigitsClient(r.nationalId || '');
    if (sc) byCode.set(sc, info);
    if (nid && !nid.startsWith('NO-NID')) byNid.set(nid, info);
  });

  return { byCode, byNid };
}

function getStudentRegisteredCoursesInfo(std, lookupMaps = null) {
  if (!std) return { registration: null, courses: [], totalHours: 0 };
  const sc = normalizeDigitsClient(std.studentCode || '').toUpperCase();
  const nid = normalizeDigitsClient(std.nationalId || '');

  if (lookupMaps) {
    return (sc && lookupMaps.byCode.get(sc)) ||
           (nid && lookupMaps.byNid.get(nid)) ||
           { registration: null, courses: [], totalHours: 0 };
  }

  const reg = (state.courseRegistrations || []).find(r =>
    (sc && normalizeDigitsClient(r.studentCode || '').toUpperCase() === sc) ||
    (nid && !nid.startsWith('NO-NID') && normalizeDigitsClient(r.nationalId || '') === nid)
  ) || null;
  if (!reg) return { registration: null, courses: [], totalHours: 0 };

  const courses = (Array.isArray(reg.courses) && reg.courses.length > 0)
    ? reg.courses
    : (reg.registeredCourseIds || []).map(cid => (state.courses || []).find(c => c.id === cid) || { id: cid, name: cid, creditHours: 3 });

  return {
    registration: reg,
    courses,
    totalHours: reg.totalCreditHours || courses.reduce((s, c) => s + (Number(c.creditHours) || 3), 0)
  };
}

function getFilteredStudentsList() {
  const q = normalizeDigitsClient(state.studentSearchQuery || '').trim().toLowerCase();
  const lookupMaps = q ? buildStudentCourseRegLookupMaps() : null;
  const isDeletedMode = state.studentFilterStatus === 'DELETED';
  const sourceList = isDeletedMode ? (state.deletedStudents || []) : (state.students || []);

  return sourceList.filter(std => {
    const matchDept = !state.studentFilterDept || state.studentFilterDept === 'ALL' || std.departmentCode === state.studentFilterDept;
    const matchYear = !state.studentFilterYear || state.studentFilterYear === 'ALL' || String(std.yearGroup) === String(state.studentFilterYear);
    const matchStatus = isDeletedMode || !state.studentFilterStatus || state.studentFilterStatus === 'ALL' ||
      (state.studentFilterStatus === 'BLOCKED' && Boolean(std.isBlocked)) ||
      (state.studentFilterStatus === 'ACTIVE' && !std.isBlocked);
    const matchBatch = isDeletedMode || !state.studentFilterBatch || state.studentFilterBatch === 'ALL' || std.importBatchId === state.studentFilterBatch;
    if (!matchDept || !matchYear || !matchStatus || !matchBatch) return false;
    if (!q) return true;

    if (
      (std.fullName || '').toLowerCase().includes(q) ||
      (std.studentCode || '').toLowerCase().includes(q) ||
      (std.nationalId || '').toLowerCase().includes(q) ||
      (std.phone || '').toLowerCase().includes(q)
    ) {
      return true;
    }

    const regInfo = getStudentRegisteredCoursesInfo(std, lookupMaps);
    return regInfo.courses.some(c =>
      String(c.name || '').toLowerCase().includes(q) ||
      String(c.code || '').toLowerCase().includes(q)
    );
  });
}

function setStudentsPage(pageNum) {
  state.studentsCurrentPage = Math.max(1, parseInt(pageNum, 10) || 1);
  refreshStudentsTableOnly();
}

function renderStudentsPaginationBarHTML(totalCount) {
  const pageSize = state.studentsPageSize || 100;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const curPage = Math.min(totalPages, Math.max(1, state.studentsCurrentPage || 1));
  if (totalCount <= pageSize) return '';

  const startIdx = (curPage - 1) * pageSize + 1;
  const endIdx = Math.min(totalCount, curPage * pageSize);

  return `
    <div class="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
      <div class="font-bold text-slate-600">
        عرض الطلاب من <span class="font-black text-pharaoh-navy font-mono">${startIdx}</span> إلى <span class="font-black text-pharaoh-navy font-mono">${endIdx}</span> من إجمالي <span class="font-black text-pharaoh-navy font-mono">${totalCount}</span> طالب (صفحة ${curPage} من ${totalPages})
      </div>
      <div class="flex items-center gap-1.5">
        <button onclick="setStudentsPage(1)" ${curPage <= 1 ? 'disabled' : ''} class="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-bold disabled:opacity-40">الأولى</button>
        <button onclick="setStudentsPage(${curPage - 1})" ${curPage <= 1 ? 'disabled' : ''} class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-bold disabled:opacity-40">السابق</button>
        <span class="px-3 py-1.5 rounded-lg bg-pharaoh-navy text-pharaoh-gold font-black font-mono">${curPage} / ${totalPages}</span>
        <button onclick="setStudentsPage(${curPage + 1})" ${curPage >= totalPages ? 'disabled' : ''} class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-bold disabled:opacity-40">التالي</button>
        <button onclick="setStudentsPage(${totalPages})" ${curPage >= totalPages ? 'disabled' : ''} class="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-bold disabled:opacity-40">الأخيرة</button>
      </div>
    </div>
  `;
}

function renderStudentsTableRowsHTML(filteredStudents, isAdminUser = (state.user && state.user.role === 'ADMIN')) {
  if (!filteredStudents || filteredStudents.length === 0) {
    return '<tr><td colspan="8" class="p-10 text-center text-slate-400 font-bold">لا يوجد طلاب مطابقون للبحث الحالي</td></tr>';
  }
  const pageSize = state.studentsPageSize || 100;
  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  if (!state.studentsCurrentPage || state.studentsCurrentPage > totalPages) {
    state.studentsCurrentPage = 1;
  }
  const startIdx = (state.studentsCurrentPage - 1) * pageSize;
  const pageStudents = filteredStudents.slice(startIdx, startIdx + pageSize);
  const lookupMaps = buildStudentCourseRegLookupMaps();

  const isDeletedView = state.studentFilterStatus === 'DELETED';

  return pageStudents.map((std, rowIdx) => {
    const isDeleted = isDeletedView || Boolean(std.isDeleted);
    const isBlocked = Boolean(std.isBlocked);
    const targetId = String(std.id || std.studentCode);
    const blockReasonText = escapeHtmlClient(std.blockReason || DEFAULT_STUDENT_BLOCK_MESSAGE);
    const deleteReasonText = escapeHtmlClient(std.deleteReason || 'تم الحذف بواسطة مسؤول النظام');
    const deletedDateStr = std.deletedAt ? new Date(std.deletedAt).toLocaleDateString('ar-EG') : '';
    const regInfo = getStudentRegisteredCoursesInfo(std, lookupMaps);
    const displayNid = (!std.nationalId || String(std.nationalId).startsWith('NO-NID')) ? '—' : std.nationalId;
    const extraStdCourses = regInfo.courses.slice(5);
    const stdExpandId = `stdExtraCourses_${rowIdx}_${String(std.studentCode || std.id || '').replace(/[^a-zA-Z0-9]/g, '')}`;

    return `
    <tr class="${isDeleted ? 'bg-slate-50/90 hover:bg-slate-100/80' : isBlocked ? 'bg-rose-50/60 hover:bg-rose-50' : 'hover:bg-slate-50'} transition">
      <td class="p-4 font-bold text-slate-900">
        <p class="flex items-center gap-1.5">
          <span class="${isDeleted ? 'line-through text-slate-500' : ''}">${escapeHtmlClient(std.fullName)}</span>
        </p>
        ${std.parentName ? `<p class="text-[11px] text-slate-500 font-normal mt-0.5">ولي الأمر: ${escapeHtmlClient(std.parentName)} ${std.parentPhone ? `(${escapeHtmlClient(std.parentPhone)})` : ''}</p>` : ''}
        ${isAdminUser && std.importFileName ? `
          <span class="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
            <i data-lucide="file-spreadsheet" class="w-3 h-3"></i>
            <span>${escapeHtmlClient(std.importFileName)}</span>
          </span>
        ` : ''}
      </td>
      <td class="p-4 font-mono font-black text-pharaoh-navy">
        <span class="bg-pharaoh-gold/15 border border-pharaoh-gold/40 px-2.5 py-1 rounded-lg">${escapeHtmlClient(std.studentCode)}</span>
      </td>
      <td class="p-4 font-mono text-slate-600">${escapeHtmlClient(displayNid)}</td>
      <td class="p-4 text-slate-700 font-bold">${escapeHtmlClient(getDeptName(std.departmentCode, std.yearGroup))} (${escapeHtmlClient(std.departmentCode)}) • ${escapeHtmlClient(std.academicYear || 'الفرقة الأولى')}</td>
      <td class="p-4 max-w-[280px]">
        ${regInfo.courses.length > 0 ? `
          <div class="space-y-1">
            <div class="flex items-center gap-1 text-[10px] font-black text-indigo-800">
              <span class="bg-indigo-100 border border-indigo-200 px-2 py-0.5 rounded-md">${regInfo.courses.length} مواد</span>
              <span class="text-slate-500 font-mono">${regInfo.totalHours} ساعة</span>
            </div>
            <div class="flex flex-wrap items-center gap-1">
              ${regInfo.courses.slice(0, 5).map(c => `
                <span class="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-bold">${escapeHtmlClient(c.name || c.id)}</span>
              `).join('')}
              ${extraStdCourses.length > 0 ? `
                <span id="${stdExpandId}" class="hidden flex-wrap items-center gap-1 contents-inline">
                  ${extraStdCourses.map(c => `
                    <span class="px-1.5 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-800 text-[10px] font-bold">${escapeHtmlClient(c.name || c.id)}</span>
                  `).join('')}
                </span>
                <button
                  type="button"
                  onclick="toggleExpandExtraCourses('${stdExpandId}', ${extraStdCourses.length}, this)"
                  class="px-1.5 py-0.5 rounded bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 text-[10px] font-black transition cursor-pointer"
                >+${extraStdCourses.length} أخرى</button>
              ` : ''}
            </div>
          </div>
        ` : `<span class="text-[11px] text-slate-400">غير مسجل بمواد بعد</span>`}
      </td>
      <td class="p-4">
        ${isDeleted ? `
          <div class="space-y-1 max-w-[190px]">
            <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700 border border-slate-300 font-black text-[11px]">
              <i data-lucide="trash-2" class="w-3 h-3"></i>
              <span>محذوف</span>
            </span>
            <p class="text-[10px] text-slate-500 leading-snug" title="${deleteReasonText}">
              ${deleteReasonText}${deletedDateStr ? ` • ${deletedDateStr}` : ''}
            </p>
          </div>
        ` : isBlocked ? `
          <div class="space-y-1 max-w-[180px]">
            <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-300 font-black text-[11px]">
              <i data-lucide="ban" class="w-3 h-3"></i>
              <span>محظور من الدخول</span>
            </span>
            <p class="text-[11px] text-rose-700/90 leading-snug line-clamp-2" title="${blockReasonText}">
              "${blockReasonText}"
            </p>
          </div>
        ` : `
          <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200 font-black text-[11px]">
            <i data-lucide="check-circle-2" class="w-3 h-3"></i>
            <span>نشط</span>
          </span>
        `}
      </td>
      <td class="p-4 text-slate-600">
        <p class="font-bold text-slate-700">${escapeHtmlClient(std.governorate || 'القاهرة')}</p>
        ${std.phone ? `<p class="text-[11px] font-mono text-slate-500">${escapeHtmlClient(std.phone)}</p>` : ''}
      </td>
      <td class="p-4">
        <div class="flex flex-wrap items-center gap-1.5">
          ${isDeleted ? `
            ${isAdminUser ? `
              <button data-sid="${escapeHtmlClient(targetId)}" data-sname="${escapeHtmlClient(std.fullName)}" onclick="handleRestoreDeletedStudent(this.dataset.sid, this.dataset.sname)" class="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold flex items-center gap-1 transition" title="استعادة الطالب إلى القائمة النشطة">
                <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
                <span>استعادة</span>
              </button>
              <button data-sid="${escapeHtmlClient(targetId)}" data-sname="${escapeHtmlClient(std.fullName)}" onclick="handlePermanentDeleteStudent(this.dataset.sid, this.dataset.sname)" class="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 rounded-lg font-bold flex items-center gap-1 transition" title="حذف نهائي لا يمكن التراجع عنه">
                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                <span>حذف نهائي</span>
              </button>
            ` : `<span class="text-[11px] text-slate-400">مؤرشف</span>`}
          ` : `
            <button onclick="previewStudentCard('${escapeHtmlClient(std.studentCode)}')" class="px-2.5 py-1.5 bg-pharaoh-navy text-pharaoh-gold rounded-lg font-bold hover:bg-pharaoh-navyLight flex items-center gap-1" title="معاينة الكارنيه">
              <i data-lucide="credit-card" class="w-3.5 h-3.5"></i>
              <span>الكارنيه</span>
            </button>
            ${regInfo.courses.length > 0 ? `
              <button onclick="previewCourseRegistrationForm('${escapeHtmlClient(std.studentCode)}')" class="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 rounded-lg font-bold flex items-center gap-1 transition" title="استمارة المواد المسجلة">
                <i data-lucide="book-open-check" class="w-3.5 h-3.5"></i>
                <span>المواد</span>
              </button>
            ` : ''}
            ${isAdminUser ? `
              ${isBlocked ? `
                <button onclick="handleUnblockStudent('${escapeHtmlClient(targetId)}')" class="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold flex items-center gap-1 transition" title="فك الحظر والسماح للطالب بالدخول">
                  <i data-lucide="shield-check" class="w-3.5 h-3.5"></i>
                  <span>فك الحظر</span>
                </button>
                <button onclick="openBlockStudentModal('${escapeHtmlClient(targetId)}')" class="p-1.5 text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition" title="تعديل رسالة الحظر">
                  <i data-lucide="message-square-warning" class="w-4 h-4"></i>
                </button>
              ` : `
                <button onclick="openBlockStudentModal('${escapeHtmlClient(targetId)}')" class="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 rounded-lg font-bold flex items-center gap-1 transition" title="حظر الطالب من تسجيل الدخول">
                  <i data-lucide="ban" class="w-3.5 h-3.5"></i>
                  <span>حظر</span>
                </button>
              `}
              <button onclick="openEditStudentModal('${escapeHtmlClient(targetId)}')" class="edit-student-btn px-2.5 py-1.5 bg-amber-50 hover:bg-amber-500 text-amber-800 hover:text-white border border-amber-200 rounded-lg font-bold flex items-center gap-1 transition" title="تعديل بيانات الطالب">
                <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                <span>تعديل</span>
              </button>
              <button data-sid="${escapeHtmlClient(targetId)}" data-sname="${escapeHtmlClient(std.fullName)}" onclick="handleDeleteStudent(this.dataset.sid, this.dataset.sname)" class="delete-student-btn text-slate-400 hover:text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg transition" title="حذف الطالب (ينتقل لقائمة الطلاب المحذوفين)">
                <i data-lucide="trash-2" class="w-4 h-4"></i>
              </button>
            ` : ''}
          `}
        </div>
      </td>
    </tr>
    `;
  }).join('');
}

function refreshStudentsTableOnly() {
  const filtered = getFilteredStudentsList();
  const isAdmin = Boolean(state.user && state.user.role === 'ADMIN');
  const tbody = document.getElementById('studentsTableBody');
  if (tbody) {
    tbody.innerHTML = renderStudentsTableRowsHTML(filtered, isAdmin);
  }
  const paginationContainer = document.getElementById('studentsPaginationContainer');
  if (paginationContainer) {
    paginationContainer.innerHTML = renderStudentsPaginationBarHTML(filtered.length);
  }
  const countBadge = document.getElementById('studentsFilteredCount');
  if (countBadge) {
    countBadge.innerText = `${filtered.length} طالب`;
  }
  if (window.lucide) window.lucide.createIcons();
}

function getStudentsListViewHTML() {
  const role = state.user ? state.user.role : 'GUEST';
  const isAdmin = role === 'ADMIN';
  const isDoctor = role === 'DOCTOR';

  if (!isAdmin && !isDoctor) {
    return `
      <div class="max-w-lg mx-auto bg-white rounded-3xl p-8 text-center shadow-sm border border-rose-200 space-y-4">
        <div class="w-16 h-16 mx-auto rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
          <i data-lucide="lock" class="w-8 h-8"></i>
        </div>
        <h3 class="text-xl font-black text-slate-900">صلاحية مقصورة على الدكاترة ومسؤول النظام</h3>
        <p class="text-xs text-slate-500">كشف الطلاب والمواد المسجلة متاح حصراً لأعضاء هيئة التدريس ومسؤول النظام.</p>
        <button onclick="switchAuthTab(1); navigateTo('auth')" class="px-6 py-2.5 bg-pharaoh-navy text-pharaoh-gold font-bold text-xs rounded-xl">تسجيل الدخول</button>
      </div>
    `;
  }

  const filteredStudents = getFilteredStudentsList();
  const blockedTotal = (state.students || []).filter(s => Boolean(s.isBlocked)).length;
  const deletedTotal = (state.deletedStudents || []).length;
  const batches = state.studentImportBatches || [];
  const activeBatch = isAdmin && state.studentFilterBatch && state.studentFilterBatch !== 'ALL'
    ? batches.find(b => b.id === state.studentFilterBatch)
    : null;

  return `
    <div class="space-y-6">
      
      <div class="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl sm:text-2xl font-black text-pharaoh-navy flex flex-wrap items-center gap-2">
            <i data-lucide="users-2" class="w-7 h-7 text-pharaoh-goldDark"></i>
            <span>${isAdmin ? 'إدارة شؤون الطلاب والمواد المسجلة' : 'كشف جميع الطلاب والمواد المسجلة — بوابة عضو هيئة التدريس'}</span>
            <span id="studentsFilteredCount" class="text-xs bg-pharaoh-navy text-pharaoh-gold px-2.5 py-1 rounded-full font-bold">${filteredStudents.length} طالب</span>
            ${isAdmin && blockedTotal > 0 ? `
              <span class="text-xs bg-rose-100 text-rose-700 border border-rose-200 px-2.5 py-1 rounded-full font-black">
                🚫 ${blockedTotal} محظور
              </span>
            ` : ''}
            ${isAdmin && deletedTotal > 0 ? `
              <span class="text-xs bg-slate-100 text-slate-700 border border-slate-300 px-2.5 py-1 rounded-full font-black">
                🗑️ ${deletedTotal} محذوف
              </span>
            ` : ''}
            ${(() => {
              if (!isAdmin) return '';
              const cp = state.health?.cloudPersistence || state.stats?.cloudPersistence;
              const synced = Boolean(cp && (cp.isHealthy || (!cp.authError && !cp.lastError && cp.source !== 'local')));
              return synced
                ? `<button type="button" onclick="triggerManualCloudSync()" class="text-[11px] bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full font-bold transition cursor-pointer" title="قاعدة البيانات محفوظة سحابياً على Cloudflare R2 ولن تُمسح عند رفع أي تحديث جديد — اضغط لتأكيد المزامنة الفورية">☁️ حفظ سحابي دائم (R2) ✓</button>`
                : `<button type="button" onclick="triggerManualCloudSync()" class="text-[11px] bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 px-2.5 py-1 rounded-full font-bold transition cursor-pointer" title="الحفظ السحابي على R2 غير متصل حالياً — اضغط لاختبار الاتصال">⚠️ R2 غير متصل (اضغط للفحص)</button>`;
            })()}
          </h2>
          <p class="text-xs sm:text-sm text-slate-500 mt-1">
            ${isAdmin
              ? 'أضف الطلاب يدوياً أو عبر شيت إكسيل، وارفع شيت المواد المسجلة للطلبة، وصدّر القوائم، وتحكم في حظر أو فك حظر أي طالب.'
              : 'استعرض جميع الطلاب المسجلين بالمعاهد بجميع الفرق والأقسام مع عرض المواد المسجلة لكل طالب (للعرض والاطلاع الأكاديمي فقط — دون إضافة أو استيراد أو تصدير شيتات).'}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          ${isAdmin ? `
            <button onclick="syncDepartmentSelectByYear('adminStdYear', 'adminStdDept'); openModal('adminAddStudentModal')" class="px-4 py-2.5 bg-pharaoh-gold hover:bg-amber-400 text-pharaoh-navyDark font-black text-xs sm:text-sm rounded-xl shadow flex items-center gap-1.5 transition">
              <i data-lucide="user-plus" class="w-4 h-4"></i>
              <span>إضافة طالب يدوياً</span>
            </button>
            <button onclick="resetBulkImportModal(); openModal('adminBulkImportStudentsModal')" class="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm rounded-xl shadow flex items-center gap-1.5 transition">
              <i data-lucide="file-spreadsheet" class="w-4 h-4"></i>
              <span>رفع شيت إكسيل / CSV</span>
            </button>
            <button onclick="openBulkCoursesModal()" class="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs sm:text-sm rounded-xl shadow flex items-center gap-1.5 transition">
              <i data-lucide="book-check" class="w-4 h-4"></i>
              <span>رفع إكسيل المواد المسجلة</span>
            </button>
            <button onclick="openImportBatchesModal()" class="px-4 py-2.5 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 font-black text-xs sm:text-sm rounded-xl shadow-sm flex items-center gap-1.5 transition">
              <i data-lucide="folder-kanban" class="w-4 h-4"></i>
              <span>الشيتات المرفوعة (${batches.length})</span>
            </button>
            <button onclick="exportStudentsToExcel()" class="px-4 py-2.5 bg-pharaoh-navy hover:bg-pharaoh-navyLight text-pharaoh-gold font-bold text-xs sm:text-sm rounded-xl shadow flex items-center gap-1.5 transition">
              <i data-lucide="download" class="w-4 h-4"></i>
              <span>تصدير إكسيل</span>
            </button>
            <button onclick="downloadAdminDatabaseBackup()" class="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 font-bold text-xs sm:text-sm rounded-xl shadow-sm flex items-center gap-1.5 transition" title="تنزيل نسخة احتياطية كاملة من قاعدة بيانات المنصة">
              <i data-lucide="hard-drive-download" class="w-4 h-4"></i>
              <span>نسخة احتياطية</span>
            </button>
          ` : ''}
        </div>
      </div>

      ${activeBatch ? `
        <div class="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <i data-lucide="file-spreadsheet" class="w-5 h-5"></i>
            </div>
            <div>
              <p class="text-xs font-black text-emerald-900">عرض طلاب الشيت: ${escapeHtmlClient(activeBatch.fileName)}</p>
              <p class="text-[11px] text-emerald-700">عدد الطلاب المعروضين من هذا الشيت: ${filteredStudents.length} طالب</p>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button onclick="handleDeleteImportBatch('${escapeHtmlClient(activeBatch.id)}')" class="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs rounded-xl shadow flex items-center gap-1.5 transition">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
              <span>حذف هذا الشيت بالكامل</span>
            </button>
            <button onclick="clearBatchFilter()" class="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-bold text-xs rounded-xl transition">
              عرض جميع الطلاب
            </button>
          </div>
        </div>
      ` : ''}

      <!-- Search & Filter Bar -->
      <div class="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-center">
        <div class="sm:col-span-2 relative">
          <input
            type="text"
            value="${escapeHtmlClient(state.studentSearchQuery || '')}"
            oninput="state.studentSearchQuery = this.value; state.studentsCurrentPage = 1; refreshStudentsTableOnly();"
            placeholder="ابحث بالاسم أو الكود الجامعي أو الرقم القومي أو اسم المادة المسجلة..."
            class="w-full pr-10 pl-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 focus:ring-2 focus:ring-pharaoh-gold outline-none"
          >
          <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none"></i>
        </div>
        <select onchange="state.studentFilterDept = this.value; state.studentsCurrentPage = 1; refreshStudentsTableOnly();" class="px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 bg-white font-bold text-slate-700 outline-none">
          <option value="ALL" ${state.studentFilterDept === 'ALL' ? 'selected' : ''}>جميع الشعب والأقسام</option>
          ${getDepartmentsForYear(state.studentFilterYear !== 'ALL' ? Number(state.studentFilterYear) : null).map(d => `
            <option value="${d.code}" ${state.studentFilterDept === d.code ? 'selected' : ''}>${d.name} (${d.code})</option>
          `).join('')}
        </select>
        <select onchange="state.studentFilterYear = this.value; state.studentsCurrentPage = 1; updateUI();" class="px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 bg-white font-bold text-slate-700 outline-none">
          <option value="ALL" ${state.studentFilterYear === 'ALL' ? 'selected' : ''}>جميع الفرق</option>
          <option value="1" ${state.studentFilterYear === '1' ? 'selected' : ''}>الفرقة الأولى</option>
          <option value="2" ${state.studentFilterYear === '2' ? 'selected' : ''}>الفرقة الثانية</option>
          <option value="3" ${state.studentFilterYear === '3' ? 'selected' : ''}>الفرقة الثالثة</option>
          <option value="4" ${state.studentFilterYear === '4' ? 'selected' : ''}>الفرقة الرابعة</option>
        </select>
        <select onchange="state.studentFilterStatus = this.value; state.studentsCurrentPage = 1; refreshStudentsTableOnly();" class="px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 bg-white font-bold text-slate-700 outline-none">
          <option value="ALL" ${state.studentFilterStatus === 'ALL' ? 'selected' : ''}>جميع الحالات (نشط + محظور)</option>
          <option value="ACTIVE" ${state.studentFilterStatus === 'ACTIVE' ? 'selected' : ''}>الطلاب النشطون فقط ✓</option>
          <option value="BLOCKED" ${state.studentFilterStatus === 'BLOCKED' ? 'selected' : ''}>الطلاب المحظورون فقط 🚫 (${blockedTotal})</option>
          <option value="DELETED" ${state.studentFilterStatus === 'DELETED' ? 'selected' : ''}>الطلاب المحذوفون 🗑️ (${deletedTotal})</option>
        </select>
      </div>

      <!-- Students Table Card -->
      <div class="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-right text-xs">
            <thead class="bg-pharaoh-navyDark text-pharaoh-goldLight uppercase font-bold">
              <tr>
                <th class="p-4">اسم الطالب</th>
                <th class="p-4">الكود الجامعي</th>
                <th class="p-4">الرقم القومي</th>
                <th class="p-4">الشعبة والفرقة</th>
                <th class="p-4">المواد المسجلة</th>
                <th class="p-4">حالة الحساب</th>
                <th class="p-4">المحافظة / الهاتف</th>
                <th class="p-4">إجراءات</th>
              </tr>
            </thead>
            <tbody id="studentsTableBody" class="divide-y divide-slate-100">
              ${renderStudentsTableRowsHTML(filteredStudents, isAdmin)}
            </tbody>
          </table>
        </div>
        <div id="studentsPaginationContainer">
          ${renderStudentsPaginationBarHTML(filteredStudents.length)}
        </div>
      </div>

    </div>
  `;
}

/**
 * 8.5 شاشة إدارة أعضاء هيئة التدريس / الدكاترة (Admin Only)
 */
function getDoctorsListViewHTML() {
  if (!state.user || state.user.role !== 'ADMIN') {
    return `
      <div class="max-w-lg mx-auto bg-white rounded-3xl p-8 text-center shadow-sm border border-rose-200 space-y-4">
        <div class="w-16 h-16 mx-auto rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
          <i data-lucide="lock" class="w-8 h-8"></i>
        </div>
        <h3 class="text-xl font-black text-slate-900">صلاحية مقصورة على مسؤول النظام</h3>
        <p class="text-xs text-slate-500">إدارة وإضافة الدكاترة مخصصة حصراً لمسؤول النظام (Admin).</p>
        <button onclick="switchAuthTab(2); navigateTo('auth')" class="px-6 py-2.5 bg-pharaoh-navy text-pharaoh-gold font-bold text-xs rounded-xl">دخول مسؤول النظام</button>
      </div>
    `;
  }

  const doctors = state.doctors || [];

  return `
    <div class="space-y-6">
      <div class="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl sm:text-2xl font-black text-pharaoh-navy flex items-center gap-2">
            <i data-lucide="graduation-cap" class="w-7 h-7 text-sky-600"></i>
            إدارة أعضاء هيئة التدريس (الدكاترة)
          </h2>
          <p class="text-xs sm:text-sm text-slate-500 mt-1">
            يمكن لمسؤول النظام فقط إضافة أو حذف الدكاترة المسموح لهم بالدخول لبوابة أعضاء هيئة التدريس عبر الرقم القومي
          </p>
        </div>

        <button onclick="openModal('adminAddDoctorModal')" class="px-5 py-2.5 bg-pharaoh-navy hover:bg-pharaoh-navyLight text-pharaoh-gold font-black text-xs sm:text-sm rounded-xl shadow flex items-center gap-2 transition">
          <i data-lucide="user-plus" class="w-4 h-4"></i>
          <span>إضافة دكتور جديد</span>
        </button>
      </div>

      <div class="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-right text-xs">
            <thead class="bg-pharaoh-navyDark text-pharaoh-goldLight uppercase font-bold">
              <tr>
                <th class="p-4">اسم عضو هيئة التدريس</th>
                <th class="p-4">الرقم القومي (للدخول)</th>
                <th class="p-4">القسم / الشعبة</th>
                <th class="p-4">المادة / التخصص</th>
                <th class="p-4">إجراءات</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${doctors.length === 0 ? `
                <tr><td colspan="5" class="p-10 text-center text-slate-400 font-bold">لا يوجد أعضاء هيئة تدريس مسجلون حالياً</td></tr>
              ` : doctors.map(doc => `
                <tr class="hover:bg-slate-50 transition">
                  <td class="p-4 font-black text-slate-900">
                    <p>${doc.name}</p>
                    ${doc.phone ? `<p class="text-[11px] font-mono text-slate-400 font-normal mt-0.5">${doc.phone}</p>` : ''}
                  </td>
                  <td class="p-4 font-mono font-bold text-pharaoh-navy">${doc.nationalId}</td>
                  <td class="p-4">
                    <span class="px-2.5 py-1 bg-sky-50 text-sky-800 border border-sky-200 rounded-lg font-bold">${doc.departmentCode} • ${doc.departmentName || ''}</span>
                  </td>
                  <td class="p-4 text-slate-700 font-bold">${doc.subjectName || 'المقررات الأكاديمية'}</td>
                  <td class="p-4">
                    <button onclick="handleDeleteDoctor('${doc.id || doc.nationalId}', '${doc.name}')" class="px-3 py-1.5 text-rose-600 hover:bg-rose-50 rounded-lg font-bold flex items-center gap-1 transition" title="حذف الدكتور">
                      <i data-lucide="trash-2" class="w-4 h-4"></i>
                      <span>حذف</span>
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

/**
 * 9. شاشة مستعرض سحابة Cloudflare R2 المباشرة (Cloudflare Manager View)
 */
function getCloudflareManagerViewHTML() {
  const role = state.user ? state.user.role : 'GUEST';
  if (role !== 'ADMIN') {
    return `
      <div class="max-w-lg mx-auto bg-white rounded-3xl p-8 text-center shadow-sm border border-amber-200 space-y-4">
        <div class="w-16 h-16 mx-auto rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center">
          <i data-lucide="shield-alert" class="w-8 h-8"></i>
        </div>
        <h3 class="text-xl font-black text-slate-900">سحابة R2 مخصصة لمسؤول النظام فقط</h3>
        <p class="text-xs text-slate-500">إدارة حاوية التخزين السحابي والنسخ الاحتياطية مخصصة لحساب مسؤول النظام فقط.</p>
        <button onclick="navigateTo('lectures')" class="px-5 py-2.5 bg-pharaoh-navy text-pharaoh-gold font-bold text-xs rounded-xl">العودة للمراجع والمواد العلمية</button>
      </div>
    `;
  }

  const cp = state.health?.cloudPersistence || state.stats?.cloudPersistence || {};
  const isHealthy = Boolean(cp.isHealthy || (!cp.authError && !cp.lastError && cp.source && cp.source !== 'local'));

  return `
    <div class="space-y-6">
      
      <!-- Hero -->
      <div class="bg-gradient-to-br from-pharaoh-navy to-pharaoh-navyDark text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-pharaoh-gold/20 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div>
          <span class="text-xs ${isHealthy ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40' : 'bg-rose-500/20 text-rose-200 border-rose-400/40'} border px-3 py-1 rounded-full font-bold">
            ${isHealthy ? 'Cloudflare R2 Object Storage • متصل ومحفوظ ✓' : 'Cloudflare R2 Object Storage • غير متصل ⚠️'}
          </span>
          <h2 class="text-2xl sm:text-3xl font-black text-white mt-2">
            سحابة التخزين والنسخ الاحتياطي الدائم
          </h2>
          <p class="text-xs sm:text-sm text-slate-300 mt-1">
            حاوية التخزين: <span class="font-mono text-pharaoh-gold">${escapeHtmlClient(cp.bucket || 'lecture-data')}</span> • الدومين العام: <span class="font-mono text-pharaoh-gold">your-public-domain.example</span>
          </p>
        </div>

        <button onclick="openModal('uploadModal')" class="px-6 py-3 bg-pharaoh-gold hover:bg-amber-400 text-pharaoh-navyDark font-black text-xs sm:text-sm rounded-xl shadow-lg transition flex items-center gap-2">
          <i data-lucide="cloud-upload" class="w-5 h-5"></i>
          <span>رفع ملف أو إضافة رابط إلى R2</span>
        </button>
      </div>

      <!-- Full Database Cloud Sync & Local JSON Backup/Restore Controls -->
      <div class="bg-white rounded-3xl p-5 shadow-sm border ${isHealthy ? 'border-emerald-200' : 'border-rose-200'} flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="space-y-1">
          <h4 class="font-black text-sm text-slate-900 flex items-center gap-2">
            <i data-lucide="database" class="w-4 h-4 ${isHealthy ? 'text-emerald-600' : 'text-rose-600'}"></i>
            <span>حالة قاعدة البيانات والنسخ الاحتياطي الكامل</span>
          </h4>
          <p class="text-xs text-slate-500">
            ${isHealthy
              ? `آخر مزامنة ناجحة على R2: <span class="font-mono font-bold text-emerald-700">${escapeHtmlClient(cp.lastSyncedAt || 'الآن')}</span> — جميع الطلاب والشيتات والدكاترة والمحاضرات محفوظة سحابياً.`
              : `الحالة الحالية: <span class="font-bold text-rose-700">${escapeHtmlClient(cp.lastError || 'غير متصل بـ Cloudflare R2')}</span>`}
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" onclick="triggerManualCloudSync()" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow flex items-center gap-1.5 transition">
            <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i>
            <span>مزامنة فورية مع R2</span>
          </button>
          <button type="button" onclick="downloadFullDatabaseBackup()" class="px-4 py-2 bg-pharaoh-navy hover:bg-pharaoh-navyLight text-pharaoh-gold font-black text-xs rounded-xl shadow flex items-center gap-1.5 transition">
            <i data-lucide="download" class="w-3.5 h-3.5"></i>
            <span>تنزيل نسخة احتياطية (JSON)</span>
          </button>
          <button type="button" onclick="triggerRestoreDatabaseBackup()" class="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl shadow flex items-center gap-1.5 transition">
            <i data-lucide="upload" class="w-3.5 h-3.5"></i>
            <span>استعادة نسخة احتياطية</span>
          </button>
        </div>
      </div>

      <!-- Files Table -->
      <div class="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
        <div class="p-5 border-b border-slate-100 flex items-center justify-between">
          <h4 class="font-bold text-slate-800 text-sm">الملفات المتاحة في سحابة Cloudflare R2</h4>
          <span class="text-xs font-bold text-slate-500">${state.r2Files.length} ملفات</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-right text-xs">
            <thead class="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
              <tr>
                <th class="p-4">اسم الملف</th>
                <th class="p-4">الحجم</th>
                <th class="p-4">الامتداد</th>
                <th class="p-4">الرابط المباشر</th>
                <th class="p-4">إجراءات</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${state.r2Files.length === 0 ? `
                <tr><td colspan="5" class="p-8 text-center text-slate-400">لا توجد ملفات مرفوعة بعد</td></tr>
              ` : state.r2Files.map(file => `
                <tr class="hover:bg-slate-50 transition">
                  <td class="p-4 font-bold text-slate-900 truncate max-w-xs">${escapeHtmlClient(file.fileName)}</td>
                  <td class="p-4 font-mono text-slate-600">${escapeHtmlClient(file.formattedSize)}</td>
                  <td class="p-4 font-bold uppercase text-pharaoh-goldDark">${escapeHtmlClient(file.extension)}</td>
                  <td class="p-4">
                    <button onclick="copyToClipboard('${escapeHtmlClient(file.downloadUrl)}')" class="text-xs text-pharaoh-navy font-bold hover:underline flex items-center gap-1">
                      <i data-lucide="copy" class="w-3.5 h-3.5"></i>
                      <span>نسخ الرابط</span>
                    </button>
                  </td>
                  <td class="p-4 flex items-center gap-2">
                    <a href="${escapeHtmlClient(file.downloadUrl)}" target="_blank" download class="px-2.5 py-1 bg-pharaoh-navy text-pharaoh-gold rounded-lg font-bold text-xs flex items-center gap-1">
                      <i data-lucide="download" class="w-3 h-3"></i>
                      <span>تحميل</span>
                    </a>
                    <button onclick="handleDeleteR2File('${escapeHtmlClient(file.key)}')" class="text-rose-500 hover:bg-rose-50 p-1 rounded-lg">
                      <i data-lucide="trash" class="w-3.5 h-3.5"></i>
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Saved External Links Table (YouTube / Channels / Posts / Drive / Any URL) -->
      <div class="bg-white rounded-3xl shadow-sm border border-sky-200 overflow-hidden">
        <div class="p-5 border-b border-sky-100 bg-sky-50/40 flex items-center justify-between">
          <div class="flex items-center gap-2">
            <i data-lucide="link-2" class="w-5 h-5 text-sky-600"></i>
            <h4 class="font-black text-slate-800 text-sm">الروابط الخارجية المحفوظة (يوتيوب، قنوات، منشورات، ومصادر)</h4>
          </div>
          <span class="text-xs font-bold text-sky-700 bg-sky-100 px-2.5 py-0.5 rounded-full">${(state.cloudLinks || []).length} رابط</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-right text-xs">
            <thead class="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
              <tr>
                <th class="p-4">العنوان والمادة</th>
                <th class="p-4">المنصة</th>
                <th class="p-4">الفرقة والشعبة</th>
                <th class="p-4">الرابط</th>
                <th class="p-4">إجراءات</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${(state.cloudLinks || []).length === 0 ? `
                <tr><td colspan="5" class="p-8 text-center text-slate-400">لا توجد روابط خارجية مضافة بعد — اضغط "رفع ملف أو إضافة رابط إلى R2" لإضافة أي رابط يوتيوب أو قناة أو منشور.</td></tr>
              ` : (state.cloudLinks || []).map(lnk => `
                <tr class="hover:bg-slate-50 transition">
                  <td class="p-4">
                    <p class="font-bold text-slate-900">${escapeHtmlClient(lnk.title || '')}</p>
                    <p class="text-[11px] text-slate-500">${escapeHtmlClient(lnk.subjectName || '')}</p>
                  </td>
                  <td class="p-4">
                    <span class="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 font-black">${escapeHtmlClient(lnk.platform || 'رابط خارجي')}</span>
                  </td>
                  <td class="p-4 text-slate-600 font-bold">${escapeHtmlClient(lnk.academicYear || `الفرقة ${lnk.yearGroup || 1}`)} • ${escapeHtmlClient(getDeptName(lnk.departmentCode, lnk.yearGroup))}</td>
                  <td class="p-4 max-w-xs">
                    <a href="${escapeHtmlClient(lnk.url || '#')}" target="_blank" rel="noopener noreferrer" dir="ltr" class="font-mono text-sky-700 hover:underline block truncate">${escapeHtmlClient(lnk.url || '')}</a>
                  </td>
                  <td class="p-4">
                    <div class="flex items-center gap-2">
                      <a href="${escapeHtmlClient(lnk.url || '#')}" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1 bg-sky-600 hover:bg-sky-700 text-white rounded-lg font-bold text-xs flex items-center gap-1">
                        <i data-lucide="external-link" class="w-3 h-3"></i>
                        <span>فتح</span>
                      </a>
                      <button onclick="copyToClipboard('${escapeHtmlClient(lnk.url || '')}')" class="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg" title="نسخ الرابط">
                        <i data-lucide="copy" class="w-3.5 h-3.5"></i>
                      </button>
                      <button onclick="handleDeleteCloudLink('${escapeHtmlClient(lnk.id)}')" class="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg" title="حذف الرابط">
                        <i data-lucide="trash" class="w-3.5 h-3.5"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  `;
}

// ========================================================
// التفاعلات والأحداث (Event Handlers & API Submissions)
// ========================================================

/**
 * فحص الرقم القومي المصري لحظياً
 */
async function handleNationalIdLiveCheck(value, targetElementId) {
  const container = document.getElementById(targetElementId);
  if (!container) return;

  const clean = String(value || '').trim();
  if (clean.length < 14) {
    if (clean.length > 0) {
      container.innerHTML = `<span class="text-slate-400">متبقي ${14 - clean.length} أرقام لاكتمال الرقم القومي (14 رقماً)</span>`;
    } else {
      container.innerHTML = '';
    }
    return;
  }

  try {
    const res = await fetch(`/api/auth/validate-national-id/${clean}`);
    if (res.ok) {
      const info = await res.json();
      if (info.isValid) {
        container.innerHTML = `
          <div class="p-2 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200 flex items-center gap-2">
            <i data-lucide="check-circle" class="w-4 h-4 text-emerald-600"></i>
            <span>بيانات صحيحة: مواليد ${info.birthDate} • محافظة ${info.governorate} • ${info.gender}</span>
          </div>
        `;
        if (window.lucide) window.lucide.createIcons();
      } else {
        container.innerHTML = `<span class="text-rose-600 font-bold">⚠️ ${info.errorMessage}</span>`;
      }
    }
  } catch (e) {
    container.innerHTML = '';
  }
}

/**
 * ترويسات المصادقة الموحدة للمستخدم الحالي (Admin / Doctor / Student / Guest)
 */
function getCallerAuthHeaders(includeJson = true) {
  const headers = {};
  if (includeJson) headers['Content-Type'] = 'application/json';
  const role = state.user ? state.user.role : 'GUEST';
  headers['x-user-role'] = role;

  if (role === 'ADMIN') {
    headers['x-admin-token'] = (state.user.data && state.user.data.adminToken) ? state.user.data.adminToken : '';
    headers['x-admin-role'] = 'ADMIN';
    headers['x-admin-id'] = (state.user.data && state.user.data.nationalId) ? state.user.data.nationalId : 'ADMIN_SUPER_USER';
  } else if (role === 'DOCTOR' && state.user.data && state.user.data.nationalId) {
    headers['x-doctor-national-id'] = state.user.data.nationalId;
  } else if (role === 'STUDENT' && state.user.data) {
    if (state.user.data.nationalId) headers['x-student-national-id'] = state.user.data.nationalId;
    if (state.user.data.studentCode) headers['x-student-code'] = state.user.data.studentCode;
  }
  return headers;
}

/**
 * ترويسات المصادقة الخاصة بمسؤول النظام (Admin)
 */
function getAdminAuthHeaders() {
  const isAdmin = state.user && state.user.role === 'ADMIN';
  return {
    'Content-Type': 'application/json',
    'x-admin-token': (isAdmin && state.user.data && state.user.data.adminToken) ? state.user.data.adminToken : (isAdmin ? '' : ''),
    'x-admin-role': isAdmin ? 'ADMIN' : '',
    'x-admin-id': isAdmin ? ((state.user.data && state.user.data.nationalId) ? state.user.data.nationalId : 'ADMIN_SUPER_USER') : ''
  };
}

/**
 * تحويل الأرقام العربية والهندية إلى أرقام إنجليزية
 */
function normalizeDigitsClient(str) {
  if (str === null || str === undefined) return '';
  const arabic = '٠١٢٣٤٥٦٧٨٩';
  const persian = '۰۱۲۳۴۵۶۷۸۹';
  return String(str)
    .replace(/[٠-٩]/g, d => String(arabic.indexOf(d)))
    .replace(/[۰-۹]/g, d => String(persian.indexOf(d)))
    .trim();
}

function dismissStudentBlockedAlert() {
  state.studentLoginBlockedAlert = '';
  const box = document.getElementById('studentBlockedAlertBox');
  if (box) box.classList.add('hidden');
}

/**
 * تسجيل دخول الطالب (الرقم القومي + الكود الجامعي)
 */
async function handleStudentLoginSubmit(e) {
  e.preventDefault();
  const nationalId = normalizeDigitsClient(document.getElementById('studentLoginNationalId').value).replace(/\s+/g, '');
  const studentCode = normalizeDigitsClient(document.getElementById('studentLoginCode').value).replace(/\s+/g, '').toUpperCase();

  if (!nationalId || !studentCode) {
    showToast('يرجى إدخال الرقم القومي والكود الجامعي معاً', 'error');
    return;
  }

  dismissStudentBlockedAlert();

  const btn = document.getElementById('studentLoginBtn');
  btn.disabled = true;
  btn.innerText = 'جاري التحقق من بيانات القيد...';

  try {
    const res = await fetch('/api/auth/student', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nationalId, studentCode })
    });
    const data = await res.json();
    if (res.ok && data.success) {
      state.studentLoginBlockedAlert = '';
      saveUserSession('STUDENT', data.student);
    } else if (res.status === 403 || data.blocked) {
      const blockMsg = data.blockReason || data.error || DEFAULT_STUDENT_BLOCK_MESSAGE;
      state.studentLoginBlockedAlert = blockMsg;
      const box = document.getElementById('studentBlockedAlertBox');
      const msgEl = document.getElementById('studentBlockedAlertMessage');
      if (msgEl) msgEl.textContent = blockMsg;
      if (box) box.classList.remove('hidden');
      if (window.lucide) window.lucide.createIcons();
      showToast(blockMsg, 'error');
    } else {
      showToast(data.error || 'فشل تسجيل الدخول، تأكد من الرقم القومي والكود الجامعي', 'error');
    }
  } catch (err) {
    showToast('خطأ أثناء الاتصال بالخادم', 'error');
  } finally {
    btn.disabled = false;
    btn.innerText = 'تسجيل الدخول للمنظومة';
  }
}

/**
 * تسجيل دخول الدكتور (للأساتذة المقيدين بواسطة الأدمن فقط)
 */
async function handleDoctorLoginSubmit(e) {
  e.preventDefault();
  const nationalId = normalizeDigitsClient(document.getElementById('doctorNatId').value).replace(/\s+/g, '');
  const btn = document.getElementById('doctorLoginBtn');
  if (btn) {
    btn.disabled = true;
    btn.innerText = 'جاري التحقق...';
  }

  try {
    const res = await fetch('/api/auth/doctor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nationalId })
    });
    const data = await res.json();
    if (res.ok && data.success) {
      saveUserSession('DOCTOR', data.doctor);
    } else {
      showToast(data.error || 'الرقم القومي غير مسجل كعضو هيئة تدريس', 'error');
    }
  } catch (err) {
    showToast('خطأ أثناء الاتصال بالخادم', 'error');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerText = 'دخول بوابة الدكتور';
    }
  }
}

/**
 * تسجيل دخول الأدمن
 */
async function handleAdminLoginSubmit(e) {
  e.preventDefault();
  const passcode = document.getElementById('adminPasscodeInput').value.trim();

  try {
    const res = await fetch('/api/auth/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode })
    });
    const data = await res.json();
    if (res.ok && data.success) {
      saveUserSession('ADMIN', data.admin);
    } else {
      showToast(data.error || 'كود الأدمن غير صحيح', 'error');
    }
  } catch (err) {
    showToast('خطأ أثناء الاتصال بالخادم', 'error');
  }
}

/**
 * إضافة طالب يدوياً (مسؤول النظام فقط)
 */
async function handleAdminAddStudentSubmit(e) {
  e.preventDefault();
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('هذه الصلاحية مخصصة لمسؤول النظام فقط', 'error');
    return;
  }

  const fullName = document.getElementById('adminStdFullName').value.trim();
  const nationalId = normalizeDigitsClient(document.getElementById('adminStdNationalId').value).replace(/\s+/g, '');
  const studentCode = normalizeDigitsClient(document.getElementById('adminStdCode').value).replace(/\s+/g, '').toUpperCase();
  const department = document.getElementById('adminStdDept').value;
  const academicYear = document.getElementById('adminStdYear').value;
  const phone = normalizeDigitsClient(document.getElementById('adminStdPhone').value);
  const parentName = document.getElementById('adminStdParentName').value.trim();
  const parentPhone = normalizeDigitsClient(document.getElementById('adminStdParentPhone').value);

  const btn = document.getElementById('adminAddStudentSubmitBtn');
  btn.disabled = true;
  btn.innerText = 'جاري حفظ الطالب...';

  try {
    const res = await fetch('/api/students', {
      method: 'POST',
      headers: getAdminAuthHeaders(),
      body: JSON.stringify({
        fullName,
        nationalId,
        studentCode,
        department,
        academicYear,
        phone,
        parentName,
        parentPhone
      })
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast(data.message || `تمت إضافة الطالب بنجاح بكود: ${data.student.studentCode}`, 'success');
      document.getElementById('adminAddStudentForm').reset();
      const fb = document.getElementById('adminStdNatIdFeedback');
      if (fb) fb.innerHTML = '';
      closeModal('adminAddStudentModal');
      await fetchAllInitialData();
      updateUI();
    } else {
      showToast(data.error || 'تعذر إضافة الطالب', 'error');
    }
  } catch (err) {
    showToast('خطأ في الاتصال بالخادم أثناء إضافة الطالب', 'error');
  } finally {
    btn.disabled = false;
    btn.innerText = 'حفظ وإضافة الطالب للنظام';
  }
}

/**
 * تحميل نموذج شيت إكسيل متعدد الفرق جاهز للطلاب (.xlsx أو .csv)
 */
function downloadStudentsExcelTemplate() {
  const sheet1Rows = [
    {
      'الاسم': 'يوسف أحمد محمود حسن',
      'الرقم القومي': '30804150101235',
      'الكود': '',
      'الهاتف': '01012345678'
    },
    {
      'الاسم': 'نور محمد إبراهيم علي',
      'الرقم القومي': '30807202104568',
      'الكود': '',
      'الهاتف': '01122334455'
    }
  ];

  const sheet2Rows = [
    {
      'الاسم': 'أحمد محمد علي محمود',
      'الرقم القومي': '30705150101235',
      'الكود': 'MIS-2-1235',
      'الهاتف': '01012345679'
    },
    {
      'الاسم': 'مريم طارق حسن إبراهيم',
      'الرقم القومي': '30708202104568',
      'الكود': '',
      'الهاتف': '01122334456'
    }
  ];

  const sheet3Rows = [
    {
      'الاسم': 'كريم خالد عبد الرحمن',
      'الرقم القومي': '30603120102345',
      'الكود': '',
      'الهاتف': '01234567891'
    },
    {
      'الاسم': 'سلمى هشام فؤاد سالم',
      'الرقم القومي': '30609181203456',
      'الكود': '',
      'الهاتف': '01555667788'
    }
  ];

  const sheet4Rows = [
    {
      'الاسم': 'عمر سامي عبد العزيز',
      'الرقم القومي': '30502100105671',
      'الكود': '',
      'الهاتف': '01099887766'
    }
  ];

  if (window.XLSX) {
    const wb = window.XLSX.utils.book_new();
    const cols = [{ wch: 28 }, { wch: 18 }, { wch: 15 }, { wch: 15 }];
    const sheets = [
      { name: 'الفرقة الأولى - MIS', rows: sheet1Rows },
      { name: 'Sheet2', rows: sheet2Rows }, // مثال لشيت بدون اسم ليستنتج الفرقة الثانية تلقائياً من مواليد 2007
      { name: 'الفرقة الثالثة - CS', rows: sheet3Rows },
      { name: 'الفرقة الرابعة - BA', rows: sheet4Rows }
    ];
    sheets.forEach(s => {
      const ws = window.XLSX.utils.json_to_sheet(s.rows);
      ws['!cols'] = cols;
      window.XLSX.utils.book_append_sheet(wb, ws, s.name);
    });
    window.XLSX.writeFile(wb, 'نموذج_طلاب_الفرق_الأربعة_الفراعنة.xlsx');
    showToast('تم تحميل نموذج الإكسيل متعدد الشيتات والفرق (.xlsx)', 'success');
  } else {
    const headers = Object.keys(sheet2Rows[0]);
    const csvLines = [
      headers.join(','),
      ...sheet2Rows.map(r => headers.map(h => `"${String(r[h] || '').replace(/"/g, '""')}"`).join(','))
    ];
    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'نموذج_بيانات_الطلاب_الفراعنة.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('تم تحميل نموذج CSV الجاهز', 'success');
  }
}

/**
 * تصدير قائمة الطلاب المسجلين حالياً إلى ملف إكسيل
 */
async function triggerManualCloudSync() {
  if (!state.user || state.user.role !== 'ADMIN') return;
  try {
    showToast('جاري اختبار الاتصال وتأكيد الحفظ السحابي على Cloudflare R2...', 'info');
    const res = await fetch('/api/admin/database/sync', {
      method: 'POST',
      headers: getAdminAuthHeaders()
    });
    const data = await safeParseFetchJson(res);
    await fetchHealthAndStats();
    if (res.ok && data.success) {
      showToast(data.message || 'تمت المزامنة السحابية على Cloudflare R2 بنجاح ✓', 'success');
      await fetchAllInitialData();
      updateUI();
    } else {
      showToast(data.error || data.message || 'تعذرت المزامنة السحابية مع R2 حالياً', 'error');
      updateUI();
    }
  } catch (err) {
    showToast('تعذر الاتصال بالخادم لإتمام المزامنة السحابية', 'error');
  }
}

async function downloadFullDatabaseBackup() {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('تنزيل النسخة الاحتياطية مخصص لمسؤول النظام فقط', 'error');
    return;
  }
  try {
    showToast('جاري تجهيز النسخة الاحتياطية الكاملة...', 'info');
    const res = await fetch('/api/admin/database/backup', {
      headers: getAdminAuthHeaders(false)
    });
    if (!res.ok) {
      const errData = await safeParseFetchJson(res);
      showToast(errData.error || 'تعذر تنزيل النسخة الاحتياطية', 'error');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pharaohs_full_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('تم تنزيل النسخة الاحتياطية الكاملة بنجاح ✓', 'success');
  } catch (err) {
    showToast('حدث خطأ أثناء تنزيل النسخة الاحتياطية', 'error');
  }
}

function triggerRestoreDatabaseBackup() {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('استعادة النسخة الاحتياطية مخصصة لمسؤول النظام فقط', 'error');
    return;
  }
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.onchange = async (evt) => {
    const file = evt.target.files && evt.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object') {
        showToast('ملف النسخة الاحتياطية غير صالح', 'error');
        return;
      }
      showToast('جاري استعادة ودمج جميع البيانات من النسخة الاحتياطية...', 'info');
      const res = await fetch('/api/admin/database/restore', {
        method: 'POST',
        headers: getAdminAuthHeaders(true),
        body: JSON.stringify({ snapshot: parsed, mode: 'merge' })
      });
      const data = await safeParseFetchJson(res);
      await fetchHealthAndStats();
      if (res.ok && data.success) {
        showToast(data.message || 'تمت استعادة النسخة الاحتياطية بنجاح ✓', data.cloudSynced ? 'success' : 'info');
        await fetchAllInitialData();
        updateUI();
      } else {
        showToast(data.error || 'تعذرت استعادة النسخة الاحتياطية', 'error');
      }
    } catch (err) {
      showToast('تعذر قراءة ملف JSON — تأكد من اختيار ملف نسخة احتياطية صحيح', 'error');
    }
  };
  input.click();
}

function exportStudentsToExcel() {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('تصدير شيتات الطلاب متاح لمسؤول النظام فقط', 'error');
    return;
  }
  const rows = (state.students || []).map(s => ({
    'الاسم': s.fullName || '',
    'الكود الجامعي': s.studentCode || '',
    'الرقم القومي': s.nationalId || '',
    'الشعبة': s.departmentCode || '',
    'الفرقة': s.academicYear || '',
    'حالة الحساب': s.isBlocked ? 'محظور' : 'نشط',
    'رسالة الحظر': s.isBlocked ? (s.blockReason || DEFAULT_STUDENT_BLOCK_MESSAGE) : '',
    'الهاتف': s.phone || '',
    'المحافظة': s.governorate || '',
    'ولي الأمر': s.parentName || '',
    'هاتف ولي الأمر': s.parentPhone || ''
  }));

  if (rows.length === 0) {
    showToast('لا يوجد طلاب لتصديرهم حالياً', 'info');
    return;
  }

  if (window.XLSX) {
    const ws = window.XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [
      { wch: 28 }, { wch: 15 }, { wch: 18 }, { wch: 10 },
      { wch: 16 }, { wch: 15 }, { wch: 14 }, { wch: 22 }, { wch: 15 }
    ];
    const wb = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(wb, ws, 'قائمة الطلاب');
    window.XLSX.writeFile(wb, 'قائمة_طلاب_معاهد_الفراعنة_العليا.xlsx');
    showToast(`تم تصدير ${rows.length} طالب إلى ملف إكسيل بنجاح`, 'success');
  } else {
    const headers = Object.keys(rows[0]);
    const csvLines = [
      headers.join(','),
      ...rows.map(r => headers.map(h => `"${String(r[h] || '').replace(/"/g, '""')}"`).join(','))
    ];
    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'قائمة_طلاب_معاهد_الفراعنة_العليا.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast(`تم تصدير ${rows.length} طالب إلى ملف CSV بنجاح`, 'success');
  }
}

function resetBulkImportModal() {
  state.bulkImportRows = [];
  state.bulkImportSheets = [];
  state.bulkImportFileName = '';
  state.bulkEmbeddedCoursesRows = [];
  state.bulkStandaloneCourseSheetRows = [];
  state.bulkImportUploadedCompleted = false;
  const fileInput = document.getElementById('bulkStudentsFileInput');
  if (fileInput) fileInput.value = '';
  const fileNameEl = document.getElementById('bulkSelectedFileName');
  if (fileNameEl) fileNameEl.innerText = 'الصيغ المدعومة: .xlsx (شيت واحد أو عدة شيتات أو عدة ملفات) , .xls , .csv';
  const previewSec = document.getElementById('bulkPreviewSection');
  if (previewSec) previewSec.classList.add('hidden');
  const reuploadBanner = document.getElementById('bulkReuploadNoticeBanner');
  if (reuploadBanner) reuploadBanner.classList.add('hidden');
  const embeddedBanner = document.getElementById('bulkEmbeddedCoursesBanner');
  if (embeddedBanner) {
    embeddedBanner.classList.add('hidden');
    embeddedBanner.innerHTML = '';
  }
  const sheetsContainer = document.getElementById('bulkSheetsBreakdownContainer');
  if (sheetsContainer) sheetsContainer.innerHTML = '';
  const tbody = document.getElementById('bulkPreviewTableBody');
  if (tbody) tbody.innerHTML = '';
  const resultBox = document.getElementById('bulkImportResultBox');
  if (resultBox) {
    resultBox.classList.add('hidden');
    resultBox.innerHTML = '';
  }
  const confirmBtn = document.getElementById('bulkConfirmUploadBtn');
  if (confirmBtn) {
    confirmBtn.disabled = true;
    confirmBtn.innerHTML = '<i data-lucide="database" class="w-4 h-4"></i><span>رفع وحفظ الطلاب على السيرفر</span>';
  }
}

async function safeParseFetchJson(res) {
  const rawText = await res.text();
  if (!rawText) return {};
  try {
    return JSON.parse(rawText);
  } catch (e) {
    return {
      success: false,
      error: res.ok
        ? 'استجابة غير متوقعة من الخادم'
        : `خطأ من الخادم (HTTP ${res.status}) — يرجى المحاولة مرة أخرى`
    };
  }
}

// ========================================================
// محرك التحليل والفرز الذكي لملفات الإكسيل متعددة الشيتات
// ========================================================
const YEAR_LABELS_MAP = {
  1: 'الفرقة الأولى',
  2: 'الفرقة الثانية',
  3: 'الفرقة الثالثة',
  4: 'الفرقة الرابعة'
};

function isGenericExcelSheetName(name) {
  const clean = normalizeDigitsClient(String(name || '')).trim();
  return /^(sheet|ورقة|ورقه|صفحة|صفحه|جدول|table|tab|data|بيانات|شيت)[\s\-_]*\d*$/i.test(clean);
}

function detectAcademicYearFromText(text, allowStandaloneNumber = true) {
  const raw = normalizeDigitsClient(String(text || '')).trim().toLowerCase();
  if (!raw) return null;

  if (/(الرابعة|الرابعه|رابعة|رابعه|رابع|4th|year\s*4|level\s*4|grade\s*4|\by4\b|\bl4\b)/.test(raw)) return 4;
  if (/(الثالثة|الثالثه|ثالثة|ثالثه|تالتة|تالته|ثالث|تالت|3rd|year\s*3|level\s*3|grade\s*3|\by3\b|\bl3\b)/.test(raw)) return 3;
  if (/(الثانية|الثانيه|ثانية|ثانيه|تانية|تانيه|ثاني|تاني|2nd|year\s*2|level\s*2|grade\s*2|\by2\b|\bl2\b)/.test(raw)) return 2;
  if (/(الأولى|الاولى|الأولي|الاولي|أولى|اولى|اولي|أولي|اول|أول|1st|year\s*1|level\s*1|grade\s*1|\by1\b|\bl1\b)/.test(raw)) return 1;

  if (allowStandaloneNumber) {
    // مثل "فرقة 2" أو "سنة 3" أو "MIS 2" أو "2"
    const m = raw.match(/(?:^|[\s\-_/])([1-4])(?:$|[\s\-_/])/);
    if (m) return parseInt(m[1], 10);
  }
  return null;
}

function detectDepartmentFromText(text, yearGroup = null) {
  const raw = String(text || '').trim().toLowerCase();
  if (!raw) return null;
  let detected = null;

  if (/(الإرشاد\s*السياحي|الارشاد\s*السياحي|إرشاد\s*سياحي|ارشاد\s*سياحي|إرشاد|ارشاد|tour\s*guid|guidance|\btg\b)/.test(raw)) {
    detected = 'TG';
  } else if (/(سياحة\s*و\s*إدارة\s*الضيافة|سياحة\s*و\s*ادارة\s*الضيافة|سياحه\s*و\s*اداره\s*الضيافه|سياحة\s*وضيافة|سياحه\s*وضيافه|\bthm\b)/.test(raw)) {
    detected = 'THM';
  } else if (/(إدارة\s*الأعمال\s*السياحية|ادارة\s*الاعمال\s*السياحية|اداره\s*الاعمال\s*السياحيه|أعمال\s*سياحية|اعمال\s*سياحيه|\btba\b)/.test(raw)) {
    detected = 'TBA';
  } else if (/(إدارة\s*الفنادق|ادارة\s*الفنادق|اداره\s*الفنادق|فنادق|فندقة|فندقه|hotel|\bhot\b)/.test(raw)) {
    detected = 'HOT';
  } else if (/(إدارة\s*الضيافة|ادارة\s*الضيافة|اداره\s*الضيافه|ضيافة|ضيافه|hospitality|\bhm\b)/.test(raw)) {
    detected = 'HM';
  } else if (/(الدراسات\s*السياحية|دراسات\s*سياحية|دراسات\s*سياحيه|سياحة|سياحه|سياحي|tourism|travel|\bts\b)/.test(raw)) {
    detected = 'TS';
  } else if (/(شعبة\s*عامة|شعبه\s*عامه|عامة|عامه|general|\bgen\b)/.test(raw)) {
    detected = 'GEN';
  } else if (/(علوم\s*حاسب|علوم\s*الحاسب|حاسب\s*آلي|حاسب\s*الي|حاسبات|computer|\bcs\b|(^|[\s/\-_])علوم($|[\s/\-_]))/.test(raw)) {
    detected = 'CS';
  } else if (/(نظم\s*معلومات|نظم\s*ومعلومات|نظم\s*المعلومات|نظم|معلومات|\bmis\b)/.test(raw)) {
    // نظم معلومات الأعمال تُفحص قبل إدارة الأعمال لأن اسمها يحتوي كلمة "الأعمال" أيضاً
    detected = 'MIS';
  } else if (/(إدارة\s*أعمال|ادارة\s*اعمال|إدارة\s*اعمال|ادارة\s*أعمال|إدارة\s*الأعمال|ادارة\s*الاعمال|أعمال|اعمال|تجارة|تجاره|business|\bba\b|(^|[\s/\-_])(إدارة|ادارة|اداره)($|[\s/\-_]))/.test(raw)) {
    detected = 'BA';
  }

  if (detected && yearGroup) {
    return coerceDepartmentForYearClient(detected, yearGroup);
  }
  return detected;
}

function extractBirthInfoFromNationalId(nationalId) {
  const clean = cleanExcelNumericIdentifierClient(nationalId || '').replace(/\D/g, '');
  if (!/^[23]\d{13}$/.test(clean)) return null;
  const century = clean[0] === '2' ? 1900 : 2000;
  const birthYear = century + parseInt(clean.slice(1, 3), 10);
  const birthMonth = parseInt(clean.slice(3, 5), 10);
  const birthDay = parseInt(clean.slice(5, 7), 10);
  if (birthMonth < 1 || birthMonth > 12 || birthDay < 1 || birthDay > 31) return null;
  // في مصر سن دخول المدرسة يُحسب على 1 أكتوبر، فمواليد أكتوبر–ديسمبر يلتحقون بدفعة السنة التالية
  const cohortYear = birthMonth >= 10 ? birthYear + 1 : birthYear;
  return { birthYear, birthMonth, cohortYear };
}

/**
 * تحليل الأرقام القومية لشيت كامل واستنتاج الفرقة الدراسية من أغلبية/متوسط سنة الميلاد
 * العام الدراسي 2026/2027: 2008 ← أولى | 2007 ← ثانية | 2006 ← ثالثة | 2005 ← رابعة
 */
function analyzeNationalIdsCohortForSheet(rows) {
  const cohortCounts = new Map();
  const rawYearCounts = new Map();
  const cohortYearsList = [];

  (rows || []).forEach(r => {
    const info = extractBirthInfoFromNationalId(r.nationalId);
    if (!info) return;
    cohortYearsList.push(info.cohortYear);
    cohortCounts.set(info.cohortYear, (cohortCounts.get(info.cohortYear) || 0) + 1);
    rawYearCounts.set(info.birthYear, (rawYearCounts.get(info.birthYear) || 0) + 1);
  });

  if (cohortYearsList.length === 0) {
    return null;
  }

  // إيجاد الأغلبية (Mode) لسنة الدفعة، وفي حالة التساوي نأخذ الوسيط (Median)
  let bestCohortYear = null;
  let bestCount = -1;
  cohortCounts.forEach((cnt, yr) => {
    if (cnt > bestCount) {
      bestCount = cnt;
      bestCohortYear = yr;
    }
  });

  // إذا لم تكن هناك أغلبية واضحة (كل سنة متكررة مرة واحدة مثلاً)، نستخدم الوسيط لتفادي الشواذ
  if (bestCount === 1 && cohortYearsList.length > 2) {
    const sorted = [...cohortYearsList].sort((a, b) => a - b);
    bestCohortYear = sorted[Math.floor(sorted.length / 2)];
  }

  // أيضاً نعرف سنة الميلاد الخام الأكثر شيوعاً للعرض الواضح للأدمن (مثلاً 2007)
  let dominantRawYear = bestCohortYear;
  let bestRawCount = -1;
  rawYearCounts.forEach((cnt, yr) => {
    if (cnt > bestRawCount) {
      bestRawCount = cnt;
      dominantRawYear = yr;
    }
  });

  const inferredYearGroup = Math.min(4, Math.max(1, 2009 - bestCohortYear));
  return {
    cohortYear: bestCohortYear,
    dominantRawYear,
    validCount: cohortYearsList.length,
    majorityCount: bestCount,
    inferredYearGroup
  };
}

/**
 * تحويل مصفوفة 2D لورقة إكسيل إلى صفوف منظمة (يدعم وجود صف عنوان علوي أو شيت بدون عناوين أعمدة)
 */
function parseMatrixSheetToObjects(matrix) {
  const cleanMatrix = (matrix || []).filter(row =>
    Array.isArray(row) && row.some(cell => String(cell ?? '').trim() !== '')
  );
  if (cleanMatrix.length === 0) {
    return { bannerText: '', rawRows: [], startRowOffset: 2 };
  }

  const headerKeywords = [
    'الاسم', 'اسم الطالب', 'الاسم الرباعي', 'name', 'fullname', 'full_name',
    'الرقم القومي', 'رقم قومي', 'قومي', 'national', 'nid',
    'الكود', 'كود الطالب', 'الكود الجامعي', 'رقم الطالب', 'رقم القيد', 'code', 'student_code', 'studentcode', 'id', 'student_id',
    'الفرقة', 'السنة', 'الشعبة', 'القسم', 'التخصص', 'department', 'year',
    'المادة', 'المواد', 'اسم المادة', 'المقررات', 'course', 'subject'
  ];

  let headerRowIdx = -1;
  const maxScan = Math.min(cleanMatrix.length, 10);
  for (let i = 0; i < maxScan; i++) {
    const row = cleanMatrix[i];
    let hits = 0;
    row.forEach(cell => {
      const val = String(cell ?? '').trim().toLowerCase();
      if (val && headerKeywords.some(kw => val === kw || val.includes(kw))) {
        hits++;
      }
    });
    if (hits >= 2 || (hits >= 1 && row.filter(c => String(c ?? '').trim() !== '').length >= 2)) {
      // نتأكد أن هذا الصف ليس صف بيانات يحتوي على رقم قومي من 14 رقم
      const has14Digit = row.some(c => /^[23]\d{13}$/.test(cleanExcelNumericIdentifierClient(c).replace(/\D/g, '')));
      if (!has14Digit) {
        headerRowIdx = i;
        break;
      }
    }
  }

  // جمع نصوص الصفوف التي تعلو جدول البيانات (مثل عنوان: "كشف طلاب الفرقة الثانية نظم")
  const bannerLines = [];
  if (headerRowIdx > 0) {
    for (let i = 0; i < headerRowIdx; i++) {
      bannerLines.push(cleanMatrix[i].map(c => String(c ?? '').trim()).filter(Boolean).join(' '));
    }
  }
  const bannerText = bannerLines.join(' | ');

  if (headerRowIdx !== -1) {
    const headers = cleanMatrix[headerRowIdx].map((h, idx) => {
      const text = String(h ?? '').trim();
      return text || `col_${idx}`;
    });
    const rawRows = cleanMatrix.slice(headerRowIdx + 1).map(row => {
      const obj = {};
      headers.forEach((h, idx) => {
        obj[h] = row[idx] !== undefined && row[idx] !== null ? String(row[idx]).trim() : '';
      });
      return obj;
    });
    return { bannerText, rawRows, startRowOffset: headerRowIdx + 2 };
  }

  // حالة شيت بدون عناوين أعمدة نهائياً: نستنتج عمود الرقم القومي والاسم والكود والفرقة والشعبة تلقائياً
  const sample = cleanMatrix.slice(0, 25);
  const colCount = Math.max(...sample.map(r => r.length));
  let nidCol = -1;
  let nameCol = -1;
  let phoneCol = -1;
  let codeCol = -1;
  let deptCol = -1;
  let yearCol = -1;
  let bestNidScore = 0;
  let bestNameScore = 0;
  let bestCodeScore = 0;
  let bestDeptScore = 0;
  let bestYearScore = 0;

  for (let c = 0; c < colCount; c++) {
    let nidScore = 0;
    let nameScore = 0;
    let phoneScore = 0;
    let codeScore = 0;
    let deptScore = 0;
    let yearScore = 0;
    sample.forEach(r => {
      const raw = String(r[c] ?? '').trim();
      if (!raw) return;
      const digits = cleanExcelNumericIdentifierClient(raw).replace(/[\s\-_]/g, '');
      if (/^[23]\d{13}$/.test(digits)) nidScore++;
      else if (/^01[0125]\d{8}$/.test(digits)) phoneScore++;
      else if (detectDepartmentFromText(raw) && raw.length <= 36) deptScore++;
      else if (detectAcademicYearFromText(raw, false) && raw.length <= 24) yearScore++;
      else if (/^(MIS|CS|BA|GEN|THM|TS|HM|TBA|HOT|TG)[\-_]?\d/i.test(raw) || (/^\d{2,10}$/.test(digits) && digits.length >= 2 && digits.length <= 10)) codeScore++;
      else if (/[\u0600-\u06FFa-zA-Z]{3,}/.test(raw) && !/^\d+$/.test(digits)) nameScore++;
    });
    if (nidScore > bestNidScore) { bestNidScore = nidScore; nidCol = c; }
    if (nameScore > bestNameScore) { bestNameScore = nameScore; nameCol = c; }
    if (deptScore > bestDeptScore && deptScore >= Math.ceil(sample.length * 0.4)) { bestDeptScore = deptScore; deptCol = c; }
    if (yearScore > bestYearScore && yearScore >= Math.ceil(sample.length * 0.4)) { bestYearScore = yearScore; yearCol = c; }
    if (phoneScore >= 1 && phoneCol === -1) phoneCol = c;
    if (codeScore > bestCodeScore) { bestCodeScore = codeScore; codeCol = c; }
  }

  const rawRows = cleanMatrix.map(row => ({
    'الاسم': nameCol >= 0 ? String(row[nameCol] ?? '').trim() : '',
    'الرقم القومي': nidCol >= 0 ? String(row[nidCol] ?? '').trim() : '',
    'الكود': codeCol >= 0 ? String(row[codeCol] ?? '').trim() : '',
    'الشعبة': deptCol >= 0 ? String(row[deptCol] ?? '').trim() : '',
    'الفرقة': yearCol >= 0 ? String(row[yearCol] ?? '').trim() : '',
    'الهاتف': phoneCol >= 0 ? String(row[phoneCol] ?? '').trim() : ''
  }));
  return { bannerText: '', rawRows, startRowOffset: 1 };
}

/**
 * قراءة وتحليل صف واحد من الشيت مع تنظيف الصيغة العلمية (3.07E+13) للأرقام القومية والأكواد
 */
function extractStudentRowFromSheet(rawRow, rowIndex, sheetName = '', rowOffset = 2) {
  const keys = Object.keys(rawRow || {});
  const pick = (patterns, excludeSubstrings = []) => {
    for (const p of patterns) {
      for (const k of keys) {
        const normalizedKey = String(k).trim().toLowerCase();
        if (excludeSubstrings.some(ex => normalizedKey.includes(ex))) continue;
        if (normalizedKey === p || normalizedKey.includes(p)) {
          const val = rawRow[k];
          if (val !== undefined && val !== null && String(val).trim() !== '') {
            return String(val).trim();
          }
        }
      }
    }
    return '';
  };

  const fullName = pick(
    ['الاسم الرباعي', 'اسم الطالب', 'الاسم', 'fullname', 'full_name', 'name'],
    ['ولي الأمر', 'parent', 'مادة', 'مقرر', 'course', 'subject']
  );
  const nationalId = cleanExcelNumericIdentifierClient(
    pick(['الرقم القومي', 'رقم قومي', 'الرقم_القومي', 'قومي', 'nationalid', 'national_id', 'nid'])
  ).replace(/[\s\-_]/g, '');
  const studentCode = cleanExcelNumericIdentifierClient(
    pick(
      ['الكود الجامعي', 'كود الطالب', 'رقم القيد', 'رقم الطالب', 'studentcode', 'student_code', 'student_id', 'الكود', 'كود', 'code'],
      ['department', 'dept', 'الشعبة', 'القسم', 'مادة', 'مقرر', 'course', 'subject', 'national', 'قومي']
    )
  ).replace(/\s+/g, '').toUpperCase();
  const explicitDeptRaw = pick(['الشعبة', 'القسم', 'التخصص', 'departmentcode', 'department', 'dept']);
  const explicitYearRaw = pick(['الفرقة الدراسية', 'الفرقة', 'السنة', 'الصف', 'academicyear', 'yeargroup', 'year']);
  const phone = cleanExcelNumericIdentifierClient(pick(['رقم الهاتف', 'الهاتف', 'الموبايل', 'التليفون', 'phone', 'mobile'], ['ولي', 'parent']));
  const parentName = pick(['اسم ولي الأمر', 'ولي الأمر', 'parentname', 'parent_name']);
  const parentPhone = cleanExcelNumericIdentifierClient(pick(['هاتف ولي الأمر', 'رقم ولي الأمر', 'parentphone', 'parent_phone']));

  // استخراج أي مواد مسجلة مدمجة في نفس شيت الطلاب (مثلاً عمود "المواد المسجلة" أو أعمدة "مادة 1، مادة 2...")
  const inlineCourses = [];
  keys.forEach(k => {
    const lk = normalizeDigitsClient(String(k)).trim().toLowerCase();
    const val = rawRow[k];
    if (val === undefined || val === null || String(val).trim() === '') return;
    if (
      /^(المواد|المواد المسجلة|المقررات|مقررات الطالب|registered_courses|courses)$/.test(lk) ||
      /^(?:ال)?(?:مادة|ماده|مقرر|course|subject)[\s_\-]*\d*$/i.test(lk) ||
      lk.includes('اسم المادة') || lk.includes('المادة المسجلة')
    ) {
      String(val)
        .split(/[,،;|/\n]+/)
        .map(s => s.trim())
        .filter(Boolean)
        .forEach(cName => inlineCourses.push({ name: cName, code: '' }));
    }
  });

  const explicitYearGroup = explicitYearRaw ? detectAcademicYearFromText(explicitYearRaw, true) : null;
  const birthInfo = extractBirthInfoFromNationalId(nationalId);
  const inferredBirthYearGroup = birthInfo ? Math.min(4, Math.max(1, 2009 - birthInfo.cohortYear)) : null;
  const rowYear = explicitYearGroup || inferredBirthYearGroup || null;
  const explicitDept = explicitDeptRaw ? (detectDepartmentFromText(explicitDeptRaw, rowYear) || null) : null;

  return {
    _rowNumber: rowIndex + rowOffset,
    sheetName,
    fullName,
    nationalId,
    studentCode,
    explicitDept,
    explicitYearGroup,
    inferredBirthYearGroup,
    department: explicitDept || '',
    yearGroup: rowYear,
    academicYear: explicitYearGroup ? YEAR_LABELS_MAP[explicitYearGroup] : '',
    phone,
    parentName,
    parentPhone,
    inlineCourses
  };
}

function parseSimpleCsvFallback(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) return [];
  const splitLine = (line) => {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if ((ch === ',' || ch === ';') && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };
  const headers = splitLine(lines[0]);
  return lines.slice(1).map(line => {
    const cols = splitLine(line);
    const obj = {};
    headers.forEach((h, i) => { obj[h] = cols[i] || ''; });
    return obj;
  });
}

function detectDeptFromStudentCodes(rows) {
  const counts = { MIS: 0, CS: 0, BA: 0, GEN: 0, THM: 0, TS: 0, HM: 0, TBA: 0, HOT: 0, TG: 0 };
  (rows || []).forEach(r => {
    const c = String(r.studentCode || '').toUpperCase();
    if (c.startsWith('TBA')) counts.TBA++;
    else if (c.startsWith('THM')) counts.THM++;
    else if (c.startsWith('HOT')) counts.HOT++;
    else if (c.startsWith('GEN')) counts.GEN++;
    else if (c.startsWith('MIS')) counts.MIS++;
    else if (c.startsWith('TG')) counts.TG++;
    else if (c.startsWith('HM')) counts.HM++;
    else if (c.startsWith('TS')) counts.TS++;
    else if (c.startsWith('CS')) counts.CS++;
    else if (c.startsWith('BA')) counts.BA++;
  });
  const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return (best && best[1] > 0) ? best[0] : null;
}

/**
 * تطبيق التصنيف المحدد لكل شيت على صفوفه وبناء المعاينة الحية
 */
function rebuildBulkPreviewFromSheets() {
  const sheets = state.bulkImportSheets || [];
  const activeRows = [];
  const embeddedCourses = [];

  sheets.forEach(sheetObj => {
    sheetObj.departmentCode = coerceDepartmentForYearClient(sheetObj.departmentCode, sheetObj.yearGroup);
    // تحديث صفوف الشيت حسب الفرقة والشعبة المحددة للشيت (مع احترام تعديل الأدمن وفرز الصفوف المختلطة)
    sheetObj.rows.forEach(row => {
      const effectiveYearGroup = sheetObj.userOverriddenYear
        ? sheetObj.yearGroup
        : (row.explicitYearGroup || (sheetObj.isMixedCohort && row.inferredBirthYearGroup) || sheetObj.yearGroup || 1);
      const rawEffectiveDept = sheetObj.userOverriddenDept
        ? sheetObj.departmentCode
        : (row.explicitDept || sheetObj.departmentCode || 'MIS');
      const effectiveDept = coerceDepartmentForYearClient(rawEffectiveDept, effectiveYearGroup);

      row.yearGroup = effectiveYearGroup;
      row.academicYear = YEAR_LABELS_MAP[effectiveYearGroup] || 'الفرقة الأولى';
      row.department = effectiveDept;
      row.departmentCode = effectiveDept;

      if (sheetObj.included && Array.isArray(row.inlineCourses) && row.inlineCourses.length > 0) {
        embeddedCourses.push({
          studentCode: row.studentCode,
          nationalId: row.nationalId,
          studentName: row.fullName,
          courses: row.inlineCourses,
          rowNumber: row._rowNumber
        });
      }
    });

    if (sheetObj.included) {
      activeRows.push(...sheetObj.rows);
    }
  });

  state.bulkImportRows = activeRows;
  // دمج أي صفوف من شيتات المواد المستقلة داخل نفس المصنف + الأعمدة المدمجة في صفوف الطلاب
  const standaloneSheetCourses = Array.isArray(state.bulkStandaloneCourseSheetRows) ? state.bulkStandaloneCourseSheetRows : [];
  state.bulkEmbeddedCoursesRows = [...embeddedCourses, ...standaloneSheetCourses];

  const embeddedBanner = document.getElementById('bulkEmbeddedCoursesBanner');
  if (embeddedBanner) {
    if (state.bulkEmbeddedCoursesRows.length > 0) {
      const totalCrs = state.bulkEmbeddedCoursesRows.reduce((s, r) => s + (Array.isArray(r.courses) ? r.courses.length : 1), 0);
      embeddedBanner.classList.remove('hidden');
      embeddedBanner.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p class="font-black text-indigo-900">📚 تم اكتشاف مواد مسجلة مدمجة داخل نفس ملف الإكسيل (${totalCrs} مادة لـ ${state.bulkEmbeddedCoursesRows.length} قيد)!</p>
            <p class="text-[11px] text-indigo-700">سيتم ربط وتوزيع المواد المسجلة للطلبة تلقائياً فور حفظ الطلاب على السيرفر، أو يمكنك ربطها مباشرة.</p>
          </div>
          <button type="button" onclick="importEmbeddedCoursesFromStudentWorkbook()" class="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl shadow transition">
            ربط المواد المسجلة الآن
          </button>
        </div>
      `;
    } else {
      embeddedBanner.classList.add('hidden');
      embeddedBanner.innerHTML = '';
    }
  }

  // 1. رسم بطاقات الشيتات المكتشفة (مع الأقسام المعتمدة لكل فرقة)
  const sheetsContainer = document.getElementById('bulkSheetsBreakdownContainer');
  if (sheetsContainer) {
    sheetsContainer.innerHTML = sheets.map((s, sIdx) => {
      const badgeColor =
        s.yearSource === 'nid' ? 'bg-indigo-50 text-indigo-800 border-indigo-200' :
        s.yearSource === 'sheetName' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' :
        s.yearSource === 'column' ? 'bg-sky-50 text-sky-800 border-sky-200' :
        'bg-amber-50 text-amber-800 border-amber-200';
      const yearDepts = getDepartmentsForYear(s.yearGroup);
      return `
        <div class="rounded-2xl p-3.5 border-2 transition ${s.included ? 'bg-white border-emerald-200 shadow-sm' : 'bg-slate-50 border-slate-200 opacity-60'} space-y-2.5">
          <div class="flex items-start justify-between gap-2">
            <label class="flex items-center gap-2 cursor-pointer min-w-0">
              <input type="checkbox" ${s.included ? 'checked' : ''} onchange="toggleBulkSheetInclude(${sIdx}, this.checked)" class="w-4 h-4 rounded accent-emerald-600 shrink-0">
              <div class="min-w-0">
                <p class="font-black text-xs sm:text-sm text-pharaoh-navy truncate" title="${escapeHtmlClient(s.sheetName)}">
                  📑 ${escapeHtmlClient(s.sheetName)}
                </p>
                <p class="text-[11px] text-slate-500 font-bold">${s.rows.length} طالب داخل هذا الشيت</p>
              </div>
            </label>
            <span class="px-2 py-0.5 rounded-lg border text-[10px] font-black shrink-0 ${badgeColor}">
              ${escapeHtmlClient(s.detectionNote)}
            </span>
          </div>

          <div class="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
            <div>
              <label class="block text-[10px] font-bold text-slate-500 mb-0.5">الفرقة الدراسية:</label>
              <select onchange="updateBulkSheetYear(${sIdx}, this.value)" class="w-full px-2 py-1.5 text-xs font-bold rounded-xl border border-slate-300 bg-white text-pharaoh-navy outline-none focus:border-emerald-500">
                <option value="1" ${Number(s.yearGroup) === 1 ? 'selected' : ''}>الفرقة الأولى</option>
                <option value="2" ${Number(s.yearGroup) === 2 ? 'selected' : ''}>الفرقة الثانية</option>
                <option value="3" ${Number(s.yearGroup) === 3 ? 'selected' : ''}>الفرقة الثالثة</option>
                <option value="4" ${Number(s.yearGroup) === 4 ? 'selected' : ''}>الفرقة الرابعة</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-bold text-slate-500 mb-0.5">الشعبة / القسم:</label>
              <select onchange="updateBulkSheetDept(${sIdx}, this.value)" class="w-full px-2 py-1.5 text-xs font-bold rounded-xl border border-slate-300 bg-white text-pharaoh-navy outline-none focus:border-emerald-500">
                ${yearDepts.map(d => `<option value="${d.code}" ${s.departmentCode === d.code ? 'selected' : ''}>${escapeHtmlClient(d.name)} (${d.code})</option>`).join('')}
              </select>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  // 2. رسم جدول معاينة الصفوف المحددة مع مقارنة ذكية بالفروق ضد البيانات المحفوظة
  const updateExistingChecked = Boolean(document.getElementById('bulkUpdateExistingCheckbox')?.checked);
  const existingByNid = new Map();
  const existingByCode = new Map();
  const existingByNameCohort = new Map();
  (state.students || []).forEach(s => {
    const nid = cleanExcelNumericIdentifierClient(s.nationalId).replace(/[\s\-_]/g, '');
    if (nid && !nid.startsWith('SYNTH-') && nid.length >= 7) existingByNid.set(nid, s);
    const sc = cleanExcelNumericIdentifierClient(s.studentCode).replace(/\s+/g, '').toUpperCase();
    if (sc) existingByCode.set(sc, s);
    const nn = normalizeArabicNameClient(s.fullName);
    if (nn) existingByNameCohort.set(`${nn}|${s.departmentCode || ''}|${s.yearGroup || ''}`, s);
  });

  const findExistingStudentPreview = (row) => {
    const nid = cleanExcelNumericIdentifierClient(row.nationalId || '').replace(/[\s\-_]/g, '');
    if (nid && nid.length >= 7 && existingByNid.has(nid)) return existingByNid.get(nid);
    const sc = cleanExcelNumericIdentifierClient(row.studentCode || '').replace(/\s+/g, '').toUpperCase();
    if (sc) {
      const direct = existingByCode.get(sc) || existingByCode.get(`${row.departmentCode || 'MIS'}-${row.yearGroup || 1}-${sc}`.toUpperCase());
      if (direct) return direct;
    }
    const nn = normalizeArabicNameClient(row.fullName || '');
    if (nn) {
      const byCohort = existingByNameCohort.get(`${nn}|${row.departmentCode || 'MIS'}|${row.yearGroup || 1}`);
      if (byCohort) return byCohort;
    }
    return null;
  };

  const getRowChangesPreview = (row, existing) => {
    const diffs = [];
    if (row.fullName && row.fullName.trim() !== String(existing.fullName || '').trim()) diffs.push('الاسم');
    if (row.departmentCode && row.departmentCode !== String(existing.departmentCode || '').toUpperCase()) diffs.push('الشعبة');
    if (row.yearGroup && Number(row.yearGroup) !== Number(existing.yearGroup)) diffs.push('الفرقة');
    if (row.phone && row.phone.trim() !== String(existing.phone || '').trim()) diffs.push('الهاتف');
    if (row.parentName && row.parentName.trim() !== String(existing.parentName || '').trim()) diffs.push('ولي الأمر');
    if (row.parentPhone && row.parentPhone.trim() !== String(existing.parentPhone || '').trim()) diffs.push('هاتف ولي الأمر');
    if (row.studentCode && row.studentCode !== String(existing.studentCode || '').trim().toUpperCase()) diffs.push('الكود');
    return diffs;
  };

  let newCount = 0;
  let willUpdateCount = 0;
  let unchangedCount = 0;
  let skippedDupCount = 0;
  let invalidCount = 0;

  const previewHtml = activeRows.slice(0, 120).map((row, idx) => {
    const hasIdentity = Boolean(row.fullName || row.studentCode || row.nationalId);
    const idStandard = /^[23]\d{13}$/.test(row.nationalId);
    const existing = hasIdentity ? findExistingStudentPreview(row) : null;
    let statusHtml = '';

    if (!hasIdentity) {
      invalidCount++;
      statusHtml = `<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold">صف فارغ</span>`;
    } else if (existing) {
      if (updateExistingChecked) {
        const diffs = getRowChangesPreview(row, existing);
        if (diffs.length > 0) {
          willUpdateCount++;
          statusHtml = `<span class="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold" title="الحقول المعدلة: ${escapeHtmlClient(diffs.join('، '))}">تحديث (${escapeHtmlClient(diffs.slice(0, 2).join('، '))}) ↻</span>`;
        } else {
          unchangedCount++;
          statusHtml = `<span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold">مطابق (لا تغيير)</span>`;
        }
      } else {
        skippedDupCount++;
        statusHtml = `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">مسجل مسبقاً (سيُتخطى)</span>`;
      }
    } else {
      newCount++;
      statusHtml = `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">جديد (سيُضاف) ✓</span>`;
    }

    return `
      <tr class="hover:bg-slate-50">
        <td class="p-2 font-mono text-slate-400">${idx + 1}</td>
        <td class="p-2"><span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-[10px]">${escapeHtmlClient(row.sheetName || 'الشيت')}</span></td>
        <td class="p-2 font-bold text-slate-800">${row.fullName ? escapeHtmlClient(row.fullName) : `<span class="text-amber-600">طالب ${escapeHtmlClient(row.studentCode || String(idx + 1))}</span>`}</td>
        <td class="p-2 font-mono ${idStandard ? 'text-slate-700' : 'text-amber-700 font-bold'}">${escapeHtmlClient(row.nationalId || 'تلقائي')}</td>
        <td class="p-2 font-mono text-pharaoh-navy font-bold">${row.studentCode ? escapeHtmlClient(row.studentCode) : '<span class="text-slate-400 font-normal">توليد تلقائي</span>'}</td>
        <td class="p-2 font-bold">${escapeHtmlClient(getDeptName(row.departmentCode || 'MIS', row.yearGroup))} (${escapeHtmlClient(row.departmentCode || 'MIS')})</td>
        <td class="p-2 font-bold text-pharaoh-navy">${escapeHtmlClient(row.academicYear || 'الفرقة الأولى')}</td>
        <td class="p-2">${statusHtml}</td>
      </tr>
    `;
  }).join('');

  if (activeRows.length > 120) {
    activeRows.slice(120).forEach(row => {
      const hasIdentity = Boolean(row.fullName || row.studentCode || row.nationalId);
      if (!hasIdentity) {
        invalidCount++;
        return;
      }
      const existing = findExistingStudentPreview(row);
      if (existing) {
        if (updateExistingChecked) {
          const diffs = getRowChangesPreview(row, existing);
          if (diffs.length > 0) willUpdateCount++;
          else unchangedCount++;
        } else {
          skippedDupCount++;
        }
      } else {
        newCount++;
      }
    });
  }

  // إظهار تنبيه ذكي واضح إذا كان الملف مرفوعاً مسبقاً لتوضيح أنه سيتم تحديثه مكانياً بدون أي أخطاء
  const reuploadBanner = document.getElementById('bulkReuploadNoticeBanner');
  const reuploadText = document.getElementById('bulkReuploadNoticeText');
  if (reuploadBanner && reuploadText) {
    const normCurrentName = String(state.bulkImportFileName || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const matchedBatch = (state.studentImportBatches || []).find(
      b => String(b.fileName || '').trim().toLowerCase().replace(/\s+/g, ' ') === normCurrentName
    );
    const totalMatched = willUpdateCount + unchangedCount + skippedDupCount;
    if (matchedBatch || totalMatched > 0) {
      reuploadBanner.classList.remove('hidden');
      if (updateExistingChecked) {
        reuploadText.innerText = matchedBatch
          ? `وضع التحديث الذكي للملف الأصلي ("${matchedBatch.fileName}"): سيتم إضافة ${newCount} طالب جديد، وتحديث ${willUpdateCount} طالب تم تعديل بياناتهم، والإبقاء على ${unchangedCount} طالب مطابق بدون تكرار أو أخطاء.`
          : `تم اكتشاف ${totalMatched} طالب مسجل مسبقاً: سيتم إضافة ${newCount} جديد، وتطبيق التعديلات على ${willUpdateCount} طالب، والإبقاء على ${unchangedCount} مطابق بدون تغيير.`;
      } else {
        reuploadText.innerText = `تنبيه: خيار التحديث التلقائي غير مفعل — سيتم إضافة ${newCount} طالب جديد وتخطي ${skippedDupCount} طالب مسجل مسبقاً.`;
      }
    } else {
      reuploadBanner.classList.add('hidden');
    }
  }

  const tbody = document.getElementById('bulkPreviewTableBody');
  if (tbody) {
    tbody.innerHTML = activeRows.length === 0
      ? '<tr><td colspan="8" class="p-6 text-center text-slate-400 font-bold">يرجى تحديد شيت واحد على الأقل للرفع</td></tr>'
      : previewHtml + (
          activeRows.length > 120
            ? `<tr><td colspan="8" class="p-3 text-center text-slate-500 font-bold bg-slate-50">... وعدد ${activeRows.length - 120} طالب إضافي جاهز للمعالجة</td></tr>`
            : ''
        );
  }

  const includedSheetsCount = sheets.filter(s => s.included).length;
  const summaryEl = document.getElementById('bulkPreviewSummaryText');
  if (summaryEl) {
    summaryEl.innerText = updateExistingChecked
      ? `الشيتات: ${includedSheetsCount}/${sheets.length} • الإجمالي: ${activeRows.length} • جديد: ${newCount} • تعديلات: ${willUpdateCount} • مطابق: ${unchangedCount}${invalidCount ? ` • فارغ: ${invalidCount}` : ''}`
      : `الشيتات: ${includedSheetsCount}/${sheets.length} • الإجمالي: ${activeRows.length} • جديد: ${newCount} • مسجل مسبقاً: ${skippedDupCount}${invalidCount ? ` • فارغ: ${invalidCount}` : ''}`;
  }

  const confirmBtn = document.getElementById('bulkConfirmUploadBtn');
  if (confirmBtn) confirmBtn.disabled = activeRows.length === 0;
  if (window.lucide) window.lucide.createIcons();
}

function toggleBulkSheetInclude(sheetIdx, checked) {
  if (!state.bulkImportSheets[sheetIdx]) return;
  state.bulkImportSheets[sheetIdx].included = Boolean(checked);
  rebuildBulkPreviewFromSheets();
}

function updateBulkSheetYear(sheetIdx, yearVal) {
  const s = state.bulkImportSheets[sheetIdx];
  if (!s) return;
  s.yearGroup = parseInt(yearVal, 10) || 1;
  s.academicYear = YEAR_LABELS_MAP[s.yearGroup] || 'الفرقة الأولى';
  s.departmentCode = coerceDepartmentForYearClient(s.departmentCode, s.yearGroup);
  s.userOverriddenYear = true;
  s.isMixedCohort = false;
  s.detectionNote = '✏️ تعديل يدوي من الأدمن';
  rebuildBulkPreviewFromSheets();
}

function updateBulkSheetDept(sheetIdx, deptVal) {
  const s = state.bulkImportSheets[sheetIdx];
  if (!s) return;
  s.departmentCode = coerceDepartmentForYearClient(deptVal || 'MIS', s.yearGroup);
  s.userOverriddenDept = true;
  rebuildBulkPreviewFromSheets();
}

function readSingleStudentWorkbookFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    const isCsv = file.name.toLowerCase().endsWith('.csv');

    reader.onerror = () => reject(new Error(`تعذر قراءة الملف ${file.name}`));
    reader.onload = (e) => {
      try {
        const detectedSheets = [];
        const standaloneCourseRows = [];

        if (window.XLSX) {
          const workbook = isCsv
            ? window.XLSX.read(e.target.result, { type: 'string', raw: true })
            : window.XLSX.read(new Uint8Array(e.target.result), { type: 'array' });

          workbook.SheetNames.forEach(rawSheetName => {
            const sheet = workbook.Sheets[rawSheetName];
            if (!sheet) return;
            const sheetLabel = workbook.SheetNames.length > 1 ? `${rawSheetName}` : `${rawSheetName} (${file.name})`;
            const matrix = sheetToCleanMatrix(sheet);
            const { bannerText, rawRows, startRowOffset } = parseMatrixSheetToObjects(matrix);

            const parsedCoursesForSheet = extractCourseRegistrationRowsFromObjects(rawRows, startRowOffset);
            const rows = rawRows
              .map((r, idx) => extractStudentRowFromSheet(r, idx, sheetLabel, startRowOffset))
              .filter(r => r.fullName || r.nationalId || r.studentCode);

            if (parsedCoursesForSheet.length > 0 && rows.every(r => !r.nationalId)) {
              standaloneCourseRows.push(...parsedCoursesForSheet);
              return;
            }

            if (rows.length === 0) return;

            // 1. استنتاج الفرقة الدراسية بذكاء
            const explicitYearRows = rows.filter(r => r.explicitYearGroup);
            const isGenericName = isGenericExcelSheetName(rawSheetName);
            const yearFromName = !isGenericName ? detectAcademicYearFromText(rawSheetName, true) : null;
            const yearFromBanner = detectAcademicYearFromText(bannerText, false);
            const yearFromFile = detectAcademicYearFromText(file.name, false);
            const nidCohort = analyzeNationalIdsCohortForSheet(rows);

            let yearGroup = 1;
            let yearSource = 'default';
            let isMixedCohort = false;
            let detectionNote = 'افتراضي (الفرقة الأولى)';

            const distinctBirthYears = new Set(rows.map(r => r.inferredBirthYearGroup).filter(Boolean));

            if (explicitYearRows.length >= Math.ceil(rows.length * 0.5)) {
              const counts = new Map();
              explicitYearRows.forEach(r => counts.set(r.explicitYearGroup, (counts.get(r.explicitYearGroup) || 0) + 1));
              yearGroup = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
              yearSource = 'column';
              detectionNote = '📋 من عمود الفرقة';
            } else if (yearFromName) {
              yearGroup = yearFromName;
              yearSource = 'sheetName';
              detectionNote = '📑 من اسم الشيت';
            } else if (yearFromBanner) {
              yearGroup = yearFromBanner;
              yearSource = 'sheetName';
              detectionNote = '📑 من عنوان الشيت';
            } else if (yearFromFile) {
              yearGroup = yearFromFile;
              yearSource = 'sheetName';
              detectionNote = '📑 من اسم الملف';
            } else if (distinctBirthYears.size >= 2 && rows.length >= 2 && (!nidCohort || nidCohort.majorityCount < Math.ceil(rows.length * 0.7))) {
              isMixedCohort = true;
              yearGroup = nidCohort ? nidCohort.inferredYearGroup : 1;
              yearSource = 'nid';
              detectionNote = '🧠 فرز تلقائي لعدة فرق من الرقم القومي';
            } else if (nidCohort) {
              yearGroup = nidCohort.inferredYearGroup;
              yearSource = 'nid';
              detectionNote = `🧠 من الرقم القومي (أغلبية ${nidCohort.dominantRawYear})`;
            }

            // 2. استنتاج الشعبة بذكاء مع الالتزام بالأقسام المعتمدة لهذه الفرقة
            const explicitDeptRows = rows.filter(r => r.explicitDept);
            let departmentCode = 'MIS';
            if (explicitDeptRows.length >= Math.ceil(rows.length * 0.5)) {
              const dCounts = new Map();
              explicitDeptRows.forEach(r => dCounts.set(r.explicitDept, (dCounts.get(r.explicitDept) || 0) + 1));
              departmentCode = [...dCounts.entries()].sort((a, b) => b[1] - a[1])[0][0];
            } else {
              departmentCode =
                detectDepartmentFromText(rawSheetName, yearGroup) ||
                detectDepartmentFromText(bannerText, yearGroup) ||
                detectDepartmentFromText(file.name, yearGroup) ||
                detectDeptFromStudentCodes(rows) ||
                'MIS';
            }
            departmentCode = coerceDepartmentForYearClient(departmentCode, yearGroup);

            detectedSheets.push({
              sourceFileName: file.name,
              sheetName: sheetLabel,
              rows,
              yearGroup,
              academicYear: YEAR_LABELS_MAP[yearGroup] || 'الفرقة الأولى',
              yearSource,
              isMixedCohort,
              nidCohort,
              detectionNote,
              departmentCode,
              included: true,
              userOverriddenYear: false,
              userOverriddenDept: false
            });
          });
        } else if (isCsv) {
          const rawJson = parseSimpleCsvFallback(e.target.result);
          const rows = rawJson
            .map((row, idx) => extractStudentRowFromSheet(row, idx, file.name, 2))
            .filter(r => r.fullName || r.nationalId || r.studentCode);

          if (rows.length > 0) {
            const nidCohort = analyzeNationalIdsCohortForSheet(rows);
            const yearFromFile = detectAcademicYearFromText(file.name, false);
            let yearGroup = 1;
            let yearSource = 'default';
            let detectionNote = 'افتراضي (الفرقة الأولى)';
            if (yearFromFile) {
              yearGroup = yearFromFile;
              yearSource = 'sheetName';
              detectionNote = '📑 من اسم الملف';
            } else if (nidCohort) {
              yearGroup = nidCohort.inferredYearGroup;
              yearSource = 'nid';
              detectionNote = `🧠 من الرقم القومي (أغلبية ${nidCohort.dominantRawYear})`;
            }
            const deptCode = coerceDepartmentForYearClient(
              detectDepartmentFromText(file.name, yearGroup) || detectDeptFromStudentCodes(rows) || 'MIS',
              yearGroup
            );
            detectedSheets.push({
              sourceFileName: file.name,
              sheetName: file.name,
              rows,
              yearGroup,
              academicYear: YEAR_LABELS_MAP[yearGroup] || 'الفرقة الأولى',
              yearSource,
              isMixedCohort: false,
              nidCohort,
              detectionNote,
              departmentCode: deptCode,
              included: true,
              userOverriddenYear: false,
              userOverriddenDept: false
            });
          }
        }

        resolve({ detectedSheets, standaloneCourseRows, fileName: file.name, fileSize: file.size });
      } catch (err) {
        reject(err);
      }
    };

    if (isCsv) reader.readAsText(file, 'UTF-8');
    else reader.readAsArrayBuffer(file);
  });
}

async function handleBulkStudentsFileSelect(event) {
  const files = Array.from((event.target && event.target.files) || []);
  if (files.length === 0) return;

  if (!window.XLSX && files.some(f => !f.name.toLowerCase().endsWith('.csv'))) {
    showToast('تعذر تحميل مكتبة قراءة الإكسيل، يرجى حفظ الملف بصيغة CSV أو إعادة تحميل الصفحة', 'error');
    return;
  }

  const resultBox = document.getElementById('bulkImportResultBox');
  if (resultBox) resultBox.classList.add('hidden');

  try {
    const results = [];
    for (const file of files) {
      results.push(await readSingleStudentWorkbookFile(file));
    }

    const newlyDetectedSheets = [];
    const newlyStandaloneCourseRows = [];
    results.forEach(r => {
      newlyDetectedSheets.push(...r.detectedSheets);
      newlyStandaloneCourseRows.push(...r.standaloneCourseRows);
    });

    if (newlyDetectedSheets.length === 0) {
      if (newlyStandaloneCourseRows.length > 0) {
        showToast('هذا الملف مخصص للمواد المسجلة — يمكنك رفعه من نافذة "رفع إكسيل المواد المسجلة"', 'info');
      } else {
        showToast('الملف فارغ أو لا يحتوي على أعمدة طلاب صالحة', 'error');
      }
      return;
    }

    // إذا كان هناك شيت مختلف في المعاينة لم يُرفع بعد، ندمج الشيت الجديد معه؛ أما إذا اختار الأدمن نفس اسم الملف فنستبدل نسخته في المعاينة تلقائياً بدون مضاعفة!
    const shouldAppendToExistingPreview =
      Array.isArray(state.bulkImportSheets) &&
      state.bulkImportSheets.length > 0 &&
      !state.bulkImportUploadedCompleted;

    const incomingFileNamesLower = new Set(files.map(f => String(f.name || '').trim().toLowerCase()));
    let replacedSameFileInPreview = false;

    if (shouldAppendToExistingPreview) {
      const keptSheets = state.bulkImportSheets.filter(s => {
        const sFile = String(s.sourceFileName || '').trim().toLowerCase();
        if (sFile && incomingFileNamesLower.has(sFile)) {
          replacedSameFileInPreview = true;
          return false;
        }
        return true;
      });
      state.bulkImportSheets = [...keptSheets, ...newlyDetectedSheets];
      state.bulkStandaloneCourseSheetRows = replacedSameFileInPreview
        ? newlyStandaloneCourseRows
        : [...(state.bulkStandaloneCourseSheetRows || []), ...newlyStandaloneCourseRows];
      const uniqueNames = Array.from(new Set(state.bulkImportSheets.map(s => s.sourceFileName).filter(Boolean)));
      state.bulkImportFileName = uniqueNames.length > 0 ? uniqueNames.join(' + ') : files.map(f => f.name).join(' + ');
    } else {
      state.bulkImportSheets = newlyDetectedSheets;
      state.bulkStandaloneCourseSheetRows = newlyStandaloneCourseRows;
      state.bulkImportFileName = files.map(f => f.name).join(' + ');
      state.bulkImportUploadedCompleted = false;
    }

    // ترتيب نسبي للدُفعات غير المسماة عند اختلاف سنوات الميلاد
    const nidSheets = state.bulkImportSheets.filter(s => s.yearSource === 'nid' && !s.isMixedCohort && s.nidCohort);
    if (nidSheets.length > 1) {
      const uniqueCohortYears = [...new Set(nidSheets.map(s => s.nidCohort.cohortYear))].sort((a, b) => b - a);
      const uniqueInferredYears = new Set(nidSheets.map(s => s.yearGroup));
      if (uniqueCohortYears.length > uniqueInferredYears.size && uniqueCohortYears.length <= 4) {
        nidSheets.forEach(s => {
          const rankYear = uniqueCohortYears.indexOf(s.nidCohort.cohortYear) + 1;
          s.yearGroup = Math.min(4, Math.max(1, rankYear));
          s.academicYear = YEAR_LABELS_MAP[s.yearGroup];
          s.departmentCode = coerceDepartmentForYearClient(s.departmentCode, s.yearGroup);
          s.detectionNote = `🧠 من الرقم القومي (دفعة ${s.nidCohort.dominantRawYear})`;
        });
      }
    }

    const fileNameEl = document.getElementById('bulkSelectedFileName');
    if (fileNameEl) {
      fileNameEl.innerText = `الملفات المجهزة للرفع (${state.bulkImportSheets.length} شيت): ${state.bulkImportFileName}`;
    }

    document.getElementById('bulkPreviewSection').classList.remove('hidden');
    rebuildBulkPreviewFromSheets();

    showToast(
      replacedSameFileInPreview
        ? `تم تحديث معاينة نفس الملف بأحدث التعديلات (${state.bulkImportRows.length} طالب) ✓`
        : shouldAppendToExistingPreview
          ? `تمت إضافة الشيت الجديد إلى القائمة بدون مسح الشيت السابق (الإجمالي: ${state.bulkImportRows.length} طالب) ✓`
          : `تم تحليل ${newlyDetectedSheets.length} ${newlyDetectedSheets.length === 1 ? 'شيت' : 'شيتات'} (${state.bulkImportRows.length} طالب) بنجاح ✓`,
      'success'
    );
  } catch (err) {
    console.error('Excel parse error:', err);
    showToast('تعذر قراءة الملف، تأكد أنه ملف إكسيل أو CSV سليم', 'error');
  } finally {
    if (event.target) event.target.value = '';
  }
}

/**
 * تأكيد ورفع صفوف شيت الإكسيل على دفعات متتالية (Chunked 1,000 rows) لدعم 5,000+ طالب بسرعة وبدون استبدال الشيتات السابقة
 */
async function confirmBulkStudentsUpload() {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('هذه الصلاحية مخصصة لمسؤول النظام فقط', 'error');
    return;
  }

  if (!state.bulkImportRows || state.bulkImportRows.length === 0) {
    showToast('يرجى اختيار ملف إكسيل وتحديد شيت واحد على الأقل', 'error');
    return;
  }

  const updateExisting = Boolean(document.getElementById('bulkUpdateExistingCheckbox')?.checked);
  const sheetsSummary = (state.bulkImportSheets || [])
    .filter(s => s.included)
    .map(s => ({
      sheetName: s.sheetName,
      academicYear: s.academicYear,
      departmentCode: s.departmentCode,
      count: s.rows.length
    }));

  const btn = document.getElementById('bulkConfirmUploadBtn');
  btn.disabled = true;

  const allRows = state.bulkImportRows;
  const CHUNK_SIZE = 1000;
  let activeBatchId = `BATCH-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const totalSummary = { totalRows: allRows.length, added: 0, updated: 0, unchanged: 0, skipped: 0, errors: 0 };
  const allErrors = [];
  const allUpdatedSamples = [];
  let lastBatchObj = null;
  let isFileUpdateMode = false;
  let lastCloudSynced = true;
  let lastCloudError = '';

  try {
    for (let offset = 0; offset < allRows.length; offset += CHUNK_SIZE) {
      const chunk = allRows.slice(offset, offset + CHUNK_SIZE);
      const processedSoFar = Math.min(allRows.length, offset + chunk.length);
      const isFirstChunk = offset === 0;
      const isLastChunk = offset + CHUNK_SIZE >= allRows.length;
      btn.innerText = `جاري فحص وحفظ التحديثات على السيرفر... (${processedSoFar} / ${allRows.length})`;

      const res = await fetch('/api/students/bulk', {
        method: 'POST',
        headers: getAdminAuthHeaders(),
        body: JSON.stringify({
          students: chunk,
          updateExisting,
          fileName: state.bulkImportFileName || 'شيت_طلاب.xlsx',
          sheetsSummary: isFirstChunk ? sheetsSummary : [],
          batchId: isFirstChunk ? '' : activeBatchId,
          isFirstChunk,
          isLastChunk
        })
      });

      const data = await safeParseFetchJson(res);
      if (!res.ok || !data.success) {
        throw new Error(data.error || `تعذر معالجة الدفعة (${offset + 1} - ${processedSoFar})`);
      }

      if (data.batchId) activeBatchId = data.batchId;
      if (data.isFileUpdate) isFileUpdateMode = true;
      if (isLastChunk && data.cloudSynced === false) {
        lastCloudSynced = false;
        lastCloudError = data.cloudError || 'تعذر الحفظ السحابي الفوري على R2';
      }

      const s = data.summary || {};
      totalSummary.added += Number(s.added || 0);
      totalSummary.updated += Number(s.updated || 0);
      totalSummary.unchanged += Number(s.unchanged || 0);
      totalSummary.skipped += Number(s.skipped || 0);
      totalSummary.errors += Number(s.errors || 0);
      if (Array.isArray(data.errors)) allErrors.push(...data.errors);
      if (Array.isArray(data.updatedSamples)) allUpdatedSamples.push(...data.updatedSamples);
      if (data.batch) lastBatchObj = data.batch;
    }

    const resultBox = document.getElementById('bulkImportResultBox');
    state.bulkImportUploadedCompleted = true;
    state.studentFilterBatch = 'ALL';
    state.studentsCurrentPage = 1;

    const toastMsg = (totalSummary.added === 0 && totalSummary.updated === 0 && totalSummary.unchanged > 0)
      ? `الملف مطابق تماماً للبيانات المحفوظة (${totalSummary.unchanged} طالب بدون أي تغييرات) ✓`
      : isFileUpdateMode
        ? `تم تحديث الملف الأصلي وحفظه سحابياً بنجاح (${totalSummary.added} جديد • ${totalSummary.updated} تم تعديله • ${totalSummary.unchanged} مطابق) ✓`
        : `تم استيراد الشيت وحفظه سحابياً بنجاح (${totalSummary.added} طالب جديد، ${totalSummary.updated} محدث) مع الاحتفاظ بجميع الشيتات السابقة ✓`;
    showToast(toastMsg, 'success');
    if (!lastCloudSynced) {
      showToast(`⚠️ تنبيه: تم حفظ الشيت محلياً لكن تعذرت المزامنة الفورية مع R2 (${lastCloudError}). اضغط زر "المزامنة السحابية" لإعادة المحاولة.`, 'error');
    }

    // إذا احتوى نفس الملف على مواد مسجلة مدمجة، نربطها تلقائياً على دفعات بنظام الدمج (merge)
    let embeddedCourseMsg = '';
    if (Array.isArray(state.bulkEmbeddedCoursesRows) && state.bulkEmbeddedCoursesRows.length > 0) {
      try {
        const crsRows = state.bulkEmbeddedCoursesRows;
        const CRS_CHUNK = 800;
        let crsAdded = 0, crsUpdated = 0, crsUnchanged = 0, crsCreated = 0;
        for (let i = 0; i < crsRows.length; i += CRS_CHUNK) {
          const cChunk = crsRows.slice(i, i + CRS_CHUNK);
          const crsRes = await fetch('/api/courses/registrations/bulk', {
            method: 'POST',
            headers: getAdminAuthHeaders(),
            body: JSON.stringify({
              rows: cChunk,
              mode: 'merge',
              fileName: state.bulkImportFileName || 'شيت_طلاب.xlsx',
              isLastChunk: i + CRS_CHUNK >= crsRows.length
            })
          });
          const crsData = await safeParseFetchJson(crsRes);
          if (crsRes.ok && crsData.success && crsData.summary) {
            crsAdded += Number(crsData.summary.addedStudents || 0);
            crsUpdated += Number(crsData.summary.updatedStudents || 0);
            crsUnchanged += Number(crsData.summary.unchangedStudents || 0);
            crsCreated += Number(crsData.summary.createdCourses || 0);
          }
        }
        embeddedCourseMsg = `<p class="font-bold text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-xl p-2">📚 تم تحديث المواد المسجلة المدمجة: ${crsAdded} جديد • ${crsUpdated} محدث • ${crsUnchanged} مطابق${crsCreated ? ` • ${crsCreated} مقرر جديد` : ''} ✓</p>`;
      } catch (e) {
        console.warn('Auto embedded course import warning:', e);
      }
    }

    if (resultBox) {
      resultBox.className = 'rounded-2xl p-4 border border-emerald-300 bg-emerald-50 text-emerald-950 text-xs space-y-2.5';
      const headerTitle = isFileUpdateMode
        ? '🔄 تم فحص وتحديث الملف الأصلي بنجاح (بدون تكرار أو أخطاء):'
        : '✅ اكتملت عملية رفع شيت الطلاب بنجاح (محفوظة مع الشيتات السابقة):';
      let detailsHtml = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="font-black text-sm flex items-center gap-1.5">${headerTitle}</p>
          ${lastBatchObj && lastBatchObj.addedCount > 0 ? `
            <button type="button" onclick="handleDeleteImportBatch('${escapeHtmlClient(lastBatchObj.id)}', true)" class="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] rounded-xl shadow flex items-center gap-1 transition">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
              <span>حذف هذا الشيت فقط (${lastBatchObj.addedCount} طالب)</span>
            </button>
          ` : ''}
        </div>
        ${embeddedCourseMsg}
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          <div class="bg-white p-2 rounded-xl border border-emerald-200 text-center">
            <span class="block text-[10px] text-slate-500">جديد (تمت إضافته)</span>
            <span class="text-base font-black text-emerald-600">${totalSummary.added || 0}</span>
          </div>
          <div class="bg-white p-2 rounded-xl border border-sky-200 text-center">
            <span class="block text-[10px] text-slate-500">تم تعديله (تحديث)</span>
            <span class="text-base font-black text-sky-600">${totalSummary.updated || 0}</span>
          </div>
          <div class="bg-white p-2 rounded-xl border border-slate-200 text-center">
            <span class="block text-[10px] text-slate-500">${updateExisting ? 'مطابق (بدون تغيير)' : 'مكرر (تم تخطيه)'}</span>
            <span class="text-base font-black text-slate-600">${updateExisting ? (totalSummary.unchanged || 0) : (totalSummary.skipped || 0)}</span>
          </div>
          <div class="bg-white p-2 rounded-xl border border-rose-200 text-center">
            <span class="block text-[10px] text-slate-500">ملاحظات / أخطاء</span>
            <span class="text-base font-black text-rose-600">${totalSummary.errors || 0}</span>
          </div>
        </div>
      `;

      if (allUpdatedSamples.length > 0) {
        detailsHtml += `
          <div class="bg-white rounded-xl p-3 border border-sky-200 max-h-32 overflow-y-auto space-y-1">
            <p class="font-bold text-sky-800">أبرز التعديلات التي تم تطبيقها على الملف الأصلي:</p>
            ${allUpdatedSamples.slice(0, 12).map(u => `<p class="text-[11px] text-slate-700">• <strong>${escapeHtmlClient(u.name)}</strong> (${escapeHtmlClient(u.studentCode || '')}) — تعديل: <span class="text-sky-700 font-bold">${escapeHtmlClient((u.changedFields || []).join('، '))}</span></p>`).join('')}
          </div>
        `;
      }

      if (lastBatchObj && Array.isArray(lastBatchObj.sheetsSummary) && lastBatchObj.sheetsSummary.length > 0) {
        detailsHtml += `
          <div class="bg-white rounded-xl p-3 border border-emerald-200 space-y-1.5">
            <p class="font-bold text-emerald-900">توزيع الطلاب حسب الشيت والفرقة:</p>
            <div class="flex flex-wrap gap-1.5">
              ${lastBatchObj.sheetsSummary.map(item => `
                <span class="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold text-[11px]">
                  📑 ${escapeHtmlClient(item.sheetName)} ← ${escapeHtmlClient(item.academicYear)} • ${escapeHtmlClient(getDeptName(item.departmentCode))} (${item.count} طالب)
                </span>
              `).join('')}
            </div>
          </div>
        `;
      }

      if (allErrors.length > 0) {
        detailsHtml += `
          <div class="bg-white rounded-xl p-3 border border-rose-200 max-h-32 overflow-y-auto">
            <p class="font-bold text-rose-700 mb-1">تفاصيل الصفوف التي لم تُقبل:</p>
            ${allErrors.slice(0, 20).map(e => `<p class="text-[11px] text-rose-600">• صف ${e.row} (${escapeHtmlClient(e.name)}): ${escapeHtmlClient(e.reason)}</p>`).join('')}
          </div>
        `;
      }

      resultBox.innerHTML = detailsHtml;
      resultBox.classList.remove('hidden');
    }

    await fetchAllInitialData();
    rebuildBulkPreviewFromSheets();
    updateUI();
  } catch (err) {
    const resultBox = document.getElementById('bulkImportResultBox');
    showToast(err.message || 'حدث خطأ في الاتصال بالسيرفر أثناء رفع الشيت', 'error');
    if (resultBox) {
      resultBox.className = 'rounded-2xl p-4 border border-rose-300 bg-rose-50 text-rose-900 text-xs';
      resultBox.innerText = err.message || 'تعذر معالجة الشيت';
      resultBox.classList.remove('hidden');
    }
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i data-lucide="database" class="w-4 h-4"></i><span>رفع وحفظ الطلاب على السيرفر</span>';
    if (window.lucide) window.lucide.createIcons();
  }
}

/**
 * فتح نافذة الشيتات المرفوعة (لاستعراض وحذف أي شيت بالكامل دفعة واحدة)
 */
async function openImportBatchesModal() {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('هذه الصلاحية مخصصة لمسؤول النظام فقط', 'error');
    return;
  }
  await fetchStudentImportBatches();
  renderImportBatchesModalContent();
  openModal('adminImportBatchesModal');
}

function renderImportBatchesModalContent() {
  const container = document.getElementById('importBatchesListContainer');
  if (!container) return;

  const batches = state.studentImportBatches || [];
  if (batches.length === 0) {
    container.innerHTML = `
      <div class="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-8 text-center space-y-2">
        <i data-lucide="file-spreadsheet" class="w-10 h-10 text-slate-300 mx-auto"></i>
        <p class="text-sm font-black text-slate-600">لا توجد شيتات إكسيل مرفوعة حالياً</p>
        <p class="text-xs text-slate-400">عندما تقوم برفع أي شيت طلاب، سيظهر هنا مع إمكانية استعراض طلابه أو حذفه بالكامل دفعة واحدة.</p>
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();
    return;
  }

  container.innerHTML = batches.map(batch => {
    const remaining = batch.remainingCount !== undefined ? batch.remainingCount : (batch.addedCount || 0);
    const dateStr = batch.uploadedAt
      ? new Date(batch.uploadedAt).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' })
      : '';
    const sheetsSummary = Array.isArray(batch.sheetsSummary) ? batch.sheetsSummary : [];
    const sheetsCount = batch.sheetsCount || sheetsSummary.length || 1;
    const sheetsPillsHtml = sheetsSummary.length > 0
      ? `
        <div class="flex flex-wrap items-center gap-1.5 mt-2">
          ${sheetsSummary.map(item => `
            <span class="px-2 py-0.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-900 font-bold text-[10px]">
              📑 ${escapeHtmlClient(item.sheetName || 'شيت')} ← ${escapeHtmlClient(item.academicYear || '')} • ${escapeHtmlClient(item.departmentCode || '')} (${item.count || 0})
            </span>
          `).join('')}
        </div>
      `
      : '';
    return `
      <div class="bg-white border border-slate-200 hover:border-rose-300 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition">
        <div class="flex items-start gap-3 min-w-0 flex-1">
          <div class="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
            <i data-lucide="file-spreadsheet" class="w-5 h-5"></i>
          </div>
          <div class="min-w-0 flex-1">
            <h4 class="font-black text-sm text-slate-900 truncate" title="${escapeHtmlClient(batch.fileName)}">${escapeHtmlClient(batch.fileName)}</h4>
            <div class="flex flex-wrap items-center gap-2 mt-1 text-[11px]">
              <span class="px-2 py-0.5 rounded-full bg-pharaoh-navy/10 text-pharaoh-navy font-bold">
                مرفوع: ${batch.addedCount || 0} طالب
              </span>
              ${sheetsCount > 1 ? `
                <span class="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-bold">
                  ${sheetsCount} شيتات
                </span>
              ` : ''}
              <span class="px-2 py-0.5 rounded-full ${remaining > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'} font-bold">
                موجود حالياً: ${remaining} طالب
              </span>
              ${dateStr ? `<span class="text-slate-400">${dateStr}</span>` : ''}
            </div>
            ${sheetsPillsHtml}
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
          ${remaining > 0 ? `
            <button type="button" onclick="filterStudentsByBatch('${escapeHtmlClient(batch.id)}')" class="px-3 py-2 bg-slate-100 hover:bg-pharaoh-navy hover:text-pharaoh-gold text-slate-700 font-bold text-xs rounded-xl transition flex items-center gap-1.5">
              <i data-lucide="eye" class="w-3.5 h-3.5"></i>
              <span>عرض الطلاب</span>
            </button>
          ` : ''}
          <button type="button" onclick="handleDeleteImportBatch('${escapeHtmlClient(batch.id)}')" class="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs rounded-xl shadow flex items-center gap-1.5 transition">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            <span>${remaining > 0 ? `حذف الشيت بالكامل (${remaining})` : 'إزالة من السجل'}</span>
          </button>
        </div>
      </div>
    `;
  }).join('');

  if (window.lucide) window.lucide.createIcons();
}

function filterStudentsByBatch(batchId) {
  state.studentFilterBatch = batchId;
  closeModal('adminImportBatchesModal');
  if (state.currentRoute !== 'students') {
    state.currentRoute = 'students';
  }
  updateUI();
}

function clearBatchFilter() {
  state.studentFilterBatch = 'ALL';
  updateUI();
}

/**
 * حذف شيت إكسيل بالكامل وجميع طلابه دفعة واحدة (صلاحية الأدمن فقط)
 */
async function handleDeleteImportBatch(batchId, fromUploadModal = false) {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('هذه الصلاحية مخصصة لمسؤول النظام فقط', 'error');
    return;
  }

  const batch = (state.studentImportBatches || []).find(b => b.id === batchId);
  const fileName = batch ? batch.fileName : 'هذا الشيت';
  const remaining = batch && batch.remainingCount !== undefined ? batch.remainingCount : (batch ? batch.addedCount : '');
  const countText = remaining !== '' ? ` (عدد ${remaining} طالب)` : '';

  if (!confirm(`⚠️ هل أنت متأكد تماماً من حذف الشيت (${fileName}) وإزالة جميع الطلاب الذين تم رفعهم به${countText} دفعة واحدة؟\n\nلن يتأثر الطلاب المضافون يدوياً أو من شيتات أخرى.`)) {
    return;
  }

  try {
    const res = await fetch(`/api/students/batches/${encodeURIComponent(batchId)}`, {
      method: 'DELETE',
      headers: getAdminAuthHeaders()
    });
    const data = await res.json();

    if (res.ok && data.success) {
      showToast(data.message || 'تم حذف الشيت وجميع طلابه دفعة واحدة بنجاح', 'success');
      if (state.studentFilterBatch === batchId) {
        state.studentFilterBatch = 'ALL';
      }
      if (fromUploadModal) {
        resetBulkImportModal();
        closeModal('adminBulkImportStudentsModal');
      }
      await fetchAllInitialData();
      renderImportBatchesModalContent();
      updateUI();
    } else {
      showToast(data.error || 'تعذر حذف الشيت', 'error');
    }
  } catch (err) {
    showToast('حدث خطأ أثناء الاتصال بالخادم لحذف الشيت', 'error');
  }
}

/**
 * تنزيل نسخة احتياطية كاملة (JSON) من قاعدة بيانات المنصة (صلاحية الأدمن فقط)
 */
async function downloadAdminDatabaseBackup() {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('هذه الصلاحية مخصصة لمسؤول النظام فقط', 'error');
    return;
  }
  try {
    const res = await fetch('/api/admin/database/backup', {
      headers: getAdminAuthHeaders()
    });
    if (!res.ok) {
      showToast('تعذر تحميل النسخة الاحتياطية حالياً', 'error');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pharaohs_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('تم تنزيل النسخة الاحتياطية الكاملة بنجاح ✓', 'success');
  } catch (err) {
    showToast('حدث خطأ أثناء تنزيل النسخة الاحتياطية', 'error');
  }
}

/**
 * إضافة دكتور جديد (مسؤول النظام فقط)
 */
async function handleAdminAddDoctorSubmit(e) {
  e.preventDefault();
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('هذه الصلاحية مخصصة لمسؤول النظام فقط', 'error');
    return;
  }

  const name = document.getElementById('adminDocName').value.trim();
  const nationalId = normalizeDigitsClient(document.getElementById('adminDocNationalId').value).replace(/\s+/g, '');
  const departmentCode = document.getElementById('adminDocDept').value;
  const subjectName = document.getElementById('adminDocSubject').value.trim();
  const phone = normalizeDigitsClient(document.getElementById('adminDocPhone').value);

  const btn = document.getElementById('adminAddDoctorSubmitBtn');
  btn.disabled = true;
  btn.innerText = 'جاري الإضافة...';

  try {
    const res = await fetch('/api/doctors', {
      method: 'POST',
      headers: getAdminAuthHeaders(),
      body: JSON.stringify({ name, nationalId, departmentCode, subjectName, phone })
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast(data.message || 'تم إضافة عضو هيئة التدريس بنجاح', 'success');
      document.getElementById('adminAddDoctorForm').reset();
      const fb = document.getElementById('adminDocNatIdFeedback');
      if (fb) fb.innerHTML = '';
      closeModal('adminAddDoctorModal');
      await fetchAllInitialData();
      updateUI();
    } else {
      showToast(data.error || 'تعذر إضافة الدكتور', 'error');
    }
  } catch (err) {
    showToast('خطأ في الاتصال بالخادم', 'error');
  } finally {
    btn.disabled = false;
    btn.innerText = 'حفظ وإضافة الدكتور للنظام';
  }
}

/**
 * حذف دكتور (مسؤول النظام فقط)
 */
async function handleDeleteDoctor(id, name) {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('هذه الصلاحية مخصصة لمسؤول النظام فقط', 'error');
    return;
  }
  if (!confirm(`هل أنت متأكد من حذف (${name}) من قائمة أعضاء هيئة التدريس؟`)) return;
  try {
    const res = await fetch(`/api/doctors/${id}`, {
      method: 'DELETE',
      headers: getAdminAuthHeaders()
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast(data.message || `تم حذف ${name} بنجاح`, 'info');
      await fetchAllInitialData();
      updateUI();
    } else {
      showToast(data.error || 'تعذر حذف الدكتور', 'error');
    }
  } catch (e) {
    showToast('خطأ أثناء الحذف', 'error');
  }
}



/**
 * رفع ملف لـ Cloudflare R2 عبر الـ Modal
 */
let selectedModalFile = null;

function handleModalFileSelect(input) {
  if (input.files && input.files[0]) {
    selectedModalFile = input.files[0];
    document.getElementById('modalDropPrompt').classList.add('hidden');
    const preview = document.getElementById('modalSelectedFile');
    preview.classList.remove('hidden');
    preview.classList.add('flex');
    document.getElementById('modalFileName').innerText = selectedModalFile.name;
    document.getElementById('modalFileSize').innerText = `${(selectedModalFile.size / (1024 * 1024)).toFixed(2)} MB`;
    const ext = selectedModalFile.name.split('.').pop();
    document.getElementById('modalFileExt').innerText = ext;
  }
}

function clearModalFile() {
  selectedModalFile = null;
  const fInp = document.getElementById('modalFileInput');
  if (fInp) fInp.value = '';
  document.getElementById('modalSelectedFile')?.classList.add('hidden');
  document.getElementById('modalSelectedFile')?.classList.remove('flex');
  document.getElementById('modalDropPrompt')?.classList.remove('hidden');
}

function toggleModalUploadAssignmentFields() {
  const catEl = document.getElementById('modalUploadCategory');
  const dueWrap = document.getElementById('modalUploadDueDateWrap');
  const dueInp = document.getElementById('modalUploadDueDate');
  if (!catEl || !dueWrap) return;
  if (catEl.value === 'واجب') {
    dueWrap.classList.remove('hidden');
    if (dueInp && !dueInp.value) {
      dueInp.value = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    }
  } else {
    dueWrap.classList.add('hidden');
  }
}

function openUploadModalWithCategory(defaultCategory = 'محاضرة') {
  clearModalFile();
  const catEl = document.getElementById('modalUploadCategory');
  if (catEl) {
    catEl.value = defaultCategory;
  }
  toggleModalUploadAssignmentFields();
  openModal('uploadModal');
}

async function handleModalUpload(e) {
  e.preventDefault();
  const externalUrlInput = document.getElementById('modalUploadExternalUrl');
  const externalUrl = externalUrlInput ? externalUrlInput.value.trim() : '';

  if (!selectedModalFile && !externalUrl) {
    showToast('يرجى اختيار ملف للرفع أو إدخال رابط خارجي أولاً', 'error');
    return;
  }

  const title = document.getElementById('modalUploadTitle').value.trim();
  const subjectName = document.getElementById('modalUploadSubject').value.trim();
  const yearGroup = document.getElementById('modalUploadYear').value;
  const department = document.getElementById('modalUploadDept').value;
  const category = document.getElementById('modalUploadCategory').value;
  const dueDateInput = document.getElementById('modalUploadDueDate');
  const descInput = document.getElementById('modalUploadDescription');

  const formData = new FormData();
  if (selectedModalFile) {
    formData.append('file', selectedModalFile);
  }
  if (externalUrl) {
    formData.append('externalUrl', externalUrl);
  }
  formData.append('title', title);
  formData.append('subjectName', subjectName);
  formData.append('yearGroup', yearGroup);
  formData.append('department', department);
  formData.append('category', category);
  if (dueDateInput && dueDateInput.value) {
    formData.append('dueDate', dueDateInput.value);
  }
  if (descInput && descInput.value.trim()) {
    formData.append('description', descInput.value.trim());
  }

  const progContainer = document.getElementById('modalUploadProgressContainer');
  const progBar = document.getElementById('modalUploadProgressBar');
  const progText = document.getElementById('modalUploadPercent');
  const submitBtn = document.getElementById('modalUploadSubmitBtn');

  progContainer.classList.remove('hidden');
  progBar.style.width = '10%';
  progText.innerText = '10%';
  submitBtn.disabled = true;

  try {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/upload', true);
    const callerHeaders = getCallerAuthHeaders(false);
    Object.entries(callerHeaders).forEach(([k, v]) => {
      if (v) xhr.setRequestHeader(k, v);
    });

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable) {
        const percent = Math.round((evt.loaded / evt.total) * 100);
        progBar.style.width = `${percent}%`;
        progText.innerText = `${percent}%`;
      }
    };

    xhr.onload = async () => {
      let parsedRes = null;
      try {
        parsedRes = JSON.parse(xhr.responseText || '{}');
      } catch (parseErr) {
        parsedRes = null;
      }

      if (xhr.status >= 200 && xhr.status < 300 && parsedRes && parsedRes.success) {
        showToast(parsedRes.message || 'تم الرفع والحفظ بنجاح ✓', 'success');
        closeModal('uploadModal');
        clearModalFile();
        if (externalUrlInput) externalUrlInput.value = '';
        if (dueDateInput) dueDateInput.value = '';
        if (descInput) descInput.value = '';
        const titleEl = document.getElementById('modalUploadTitle');
        const subjEl = document.getElementById('modalUploadSubject');
        if (titleEl) titleEl.value = '';
        if (subjEl) subjEl.value = '';
        await fetchAllInitialData();
        if (category === 'واجب') {
          state.currentRoute = 'assignments';
        }
        updateUI();
      } else {
        const errMsg = (parsedRes && parsedRes.error)
          ? parsedRes.error
          : `فشل الرفع (رمز الاستجابة ${xhr.status}). يرجى التأكد من تسجيل الدخول وحجم وصيغة الملف.`;
        showToast(errMsg, 'error');
      }
      progContainer.classList.add('hidden');
      submitBtn.disabled = false;
    };

    xhr.onerror = () => {
      showToast('تعذر الاتصال بالخادم أثناء رفع الملف', 'error');
      progContainer.classList.add('hidden');
      submitBtn.disabled = false;
    };

    xhr.send(formData);
  } catch (err) {
    showToast('حدث خطأ أثناء إرسال الملف: ' + (err.message || ''), 'error');
    progContainer.classList.add('hidden');
    submitBtn.disabled = false;
  }
}

/**
 * تسليم واجب الطالب
 */
function openSubmissionModal(assignmentId, title, subject) {
  document.getElementById('submissionAssignmentId').value = assignmentId;
  document.getElementById('submissionModalTitle').innerText = title;
  document.getElementById('submissionModalSubject').innerText = subject;
  openModal('submissionModal');
}

async function handleStudentSubmission(e) {
  e.preventDefault();
  const assignmentId = document.getElementById('submissionAssignmentId').value;
  const fileInput = document.getElementById('submissionFileInput');
  const notes = document.getElementById('submissionNotesInput').value.trim();

  if (!fileInput.files || !fileInput.files[0]) {
    showToast('يرجى اختيار ملف الإجابة لرفعه', 'error');
    return;
  }

  const file = fileInput.files[0];
  const submitBtn = document.getElementById('submissionSubmitBtn');
  submitBtn.disabled = true;
  submitBtn.innerText = 'جاري الرفع لـ R2...';

  try {
    // 1. رفع الملف إلى R2 أولاً
    const uploadData = new FormData();
    uploadData.append('file', file);
    uploadData.append('title', `حل واجب: ${file.name}`);
    uploadData.append('category', 'واجب');

    const upRes = await fetch('/api/upload', {
      method: 'POST',
      headers: getCallerAuthHeaders(false),
      body: uploadData
    });
    const upJson = await upRes.json();

    if (!upRes.ok || !upJson.success) {
      throw new Error(upJson.error || 'فشل رفع ملف الحل');
    }

    const downloadUrl = upJson.file.downloadUrl;
    const formattedSize = upJson.file.formattedSize;

    // 2. تسجيل التسليم في النظام
    const subRes = await fetch('/api/submissions', {
      method: 'POST',
      headers: getCallerAuthHeaders(true),
      body: JSON.stringify({
        assignmentId,
        studentName: state.user.data.fullName,
        studentNationalId: state.user.data.nationalId,
        studentCode: state.user.data.studentCode,
        fileUrl: downloadUrl,
        fileName: file.name,
        formattedSize: formattedSize,
        notes: notes
      })
    });

    if (subRes.ok) {
      showToast('تم تسليم الحل بنجاح لأستاذ المادة!', 'success');
      closeModal('submissionModal');
      await fetchSubmissions();
      updateUI();
    } else {
      showToast('فشل تسجيل التسليم', 'error');
    }
  } catch (err) {
    showToast(err.message || 'خطأ أثناء تسليم الواجب', 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerText = 'إرسال الحل للدكتور';
  }
}

/**
 * تقييم ورصد درجة الطالب
 */
function openGradeModal(submissionId, currentGrade, currentNotes) {
  document.getElementById('gradeSubmissionId').value = submissionId;
  document.getElementById('gradeInput').value = currentGrade || '10/10';
  document.getElementById('gradeNotesInput').value = currentNotes || '';
  openModal('gradeModal');
}

async function handleGradeSubmit(e) {
  e.preventDefault();
  const id = document.getElementById('gradeSubmissionId').value;
  const grade = document.getElementById('gradeInput').value.trim();
  const notes = document.getElementById('gradeNotesInput').value.trim();

  try {
    const res = await fetch(`/api/submissions/${id}`, {
      method: 'PATCH',
      headers: getCallerAuthHeaders(true),
      body: JSON.stringify({ grade, notes })
    });
    if (res.ok) {
      showToast('تم رصد الدرجة بنجاح!', 'success');
      closeModal('gradeModal');
      await fetchSubmissions();
      updateUI();
    }
  } catch (err) {
    showToast('خطأ أثناء حفظ التقييم', 'error');
  }
}

/**
 * التبديل بين قسمي الجداول (جدول المحاضرات / جدول الامتحانات)
 */
function switchScheduleTab(tab) {
  state.activeScheduleTab = tab === 'exams' ? 'exams' : 'lectures';
  updateUI();
}

function applyMyStudentScheduleFilter() {
  if (!state.user || state.user.role !== 'STUDENT' || !state.user.data) return;
  const std = state.user.data;
  state.scheduleFilterDept = std.departmentCode || 'ALL';
  state.scheduleFilterYear = std.yearGroup ? String(std.yearGroup) : 'ALL';
  updateUI();
}

/**
 * إضافة ميعاد امتحان جديد (صلاحية الأدمن)
 */
async function handleAddExamSubmit(e) {
  e.preventDefault();
  const subjectName = document.getElementById('examSubjectInput').value.trim();
  const departmentCode = document.getElementById('examDeptInput').value;
  const yearGroup = document.getElementById('examYearInput').value;
  const examDate = document.getElementById('examDateInput').value;
  const startTime = document.getElementById('examTimeInput').value.trim();
  const hall = document.getElementById('examHallInput').value.trim();

  try {
    const res = await fetch('/api/exams', {
      method: 'POST',
      headers: getAdminAuthHeaders(),
      body: JSON.stringify({ subjectName, departmentCode, yearGroup, examDate, startTime, hall })
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast('تمت إضافة موعد الامتحان للجدول!', 'success');
      document.getElementById('addExamForm')?.reset();
      closeModal('addExamModal');
      state.activeScheduleTab = 'exams';
      await fetchAllInitialData();
      updateUI();
    } else {
      showToast(data.error || 'تعذر إضافة موعد الامتحان', 'error');
    }
  } catch (err) {
    showToast('خطأ أثناء إضافة الامتحان', 'error');
  }
}

/**
 * حذف امتحان (صلاحية الأدمن)
 */
async function handleDeleteExam(id) {
  if (!confirm('هل أنت متأكد من حذف هذا الامتحان من الجدول الرسمي؟')) return;
  try {
    const res = await fetch(`/api/exams/${id}`, {
      method: 'DELETE',
      headers: getAdminAuthHeaders()
    });
    if (res.ok) {
      showToast('تم حذف الامتحان', 'info');
      await fetchAllInitialData();
      updateUI();
    } else {
      const data = await res.json().catch(() => ({}));
      showToast(data.error || 'تعذر حذف الامتحان', 'error');
    }
  } catch (e) {
    showToast('خطأ أثناء الحذف', 'error');
  }
}

/**
 * إضافة ميعاد محاضرة لجدول المحاضرات الأسبوعي (صلاحية الأدمن)
 */
async function handleAddLectureScheduleSubmit(e) {
  e.preventDefault();
  const subjectName = document.getElementById('lecSchedSubjectInput').value.trim();
  const dayOfWeek = document.getElementById('lecSchedDayInput').value;
  const doctorName = document.getElementById('lecSchedDoctorInput').value.trim();
  const departmentCode = document.getElementById('lecSchedDeptInput').value;
  const yearGroup = document.getElementById('lecSchedYearInput').value;
  const startTime = document.getElementById('lecSchedStartTimeInput').value.trim();
  const endTime = document.getElementById('lecSchedEndTimeInput').value.trim();
  const hall = document.getElementById('lecSchedHallInput').value.trim();

  const btn = document.getElementById('addLectureScheduleSubmitBtn');
  if (btn) btn.disabled = true;

  try {
    const res = await fetch('/api/lecture-schedules', {
      method: 'POST',
      headers: getAdminAuthHeaders(),
      body: JSON.stringify({ subjectName, dayOfWeek, doctorName, departmentCode, yearGroup, startTime, endTime, hall })
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast('تمت إضافة موعد المحاضرة لجدول المحاضرات بنجاح ✓', 'success');
      document.getElementById('addLectureScheduleForm')?.reset();
      closeModal('addLectureScheduleModal');
      state.activeScheduleTab = 'lectures';
      await fetchAllInitialData();
      updateUI();
    } else {
      showToast(data.error || 'تعذر إضافة موعد المحاضرة', 'error');
    }
  } catch (err) {
    showToast('خطأ أثناء إضافة موعد المحاضرة', 'error');
  } finally {
    if (btn) btn.disabled = false;
  }
}

/**
 * حذف ميعاد من جدول المحاضرات (صلاحية الأدمن)
 */
async function handleDeleteLectureSchedule(id) {
  if (!confirm('هل أنت متأكد من حذف هذا الموعد من جدول المحاضرات؟')) return;
  try {
    const res = await fetch(`/api/lecture-schedules/${id}`, {
      method: 'DELETE',
      headers: getAdminAuthHeaders()
    });
    if (res.ok) {
      showToast('تم حذف موعد المحاضرة بنجاح', 'info');
      await fetchAllInitialData();
      updateUI();
    } else {
      const data = await res.json().catch(() => ({}));
      showToast(data.error || 'تعذر حذف الموعد', 'error');
    }
  } catch (e) {
    showToast('خطأ أثناء الحذف', 'error');
  }
}

/**
 * رفع صورة أو PDF للجدول (جدول المحاضرات / جدول الامتحانات) — صلاحية الأدمن
 */
let selectedScheduleImageFile = null;

function openUploadScheduleImageModal(defaultType) {
  clearScheduleImageFile();
  const form = document.getElementById('uploadScheduleImageForm');
  if (form) form.reset();
  const typeEl = document.getElementById('scheduleImageTypeInput');
  if (typeEl) {
    typeEl.value = (defaultType === 'exams' || state.activeScheduleTab === 'exams') ? 'exams' : 'lectures';
  }
  openModal('uploadScheduleImageModal');
}

function handleScheduleImageFileSelect(input) {
  const file = input && input.files && input.files[0];
  if (!file) return;
  selectedScheduleImageFile = file;

  const promptEl = document.getElementById('scheduleImageDropPrompt');
  const previewBox = document.getElementById('scheduleImagePreviewBox');
  const thumbEl = document.getElementById('scheduleImageThumb');
  const pdfBadge = document.getElementById('scheduleImagePdfBadge');
  const nameEl = document.getElementById('scheduleImageFileName');

  if (promptEl) promptEl.classList.add('hidden');
  if (previewBox) previewBox.classList.remove('hidden');
  if (nameEl) nameEl.textContent = `${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`;

  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  if (isPdf) {
    if (thumbEl) { thumbEl.classList.add('hidden'); thumbEl.src = ''; }
    if (pdfBadge) pdfBadge.classList.remove('hidden');
  } else {
    if (pdfBadge) pdfBadge.classList.add('hidden');
    if (thumbEl) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        thumbEl.src = ev.target.result;
        thumbEl.classList.remove('hidden');
      };
      reader.readAsDataURL(file);
    }
  }
}

function clearScheduleImageFile() {
  selectedScheduleImageFile = null;
  const input = document.getElementById('scheduleImageFileInput');
  if (input) input.value = '';
  const promptEl = document.getElementById('scheduleImageDropPrompt');
  const previewBox = document.getElementById('scheduleImagePreviewBox');
  const thumbEl = document.getElementById('scheduleImageThumb');
  const pdfBadge = document.getElementById('scheduleImagePdfBadge');
  if (promptEl) promptEl.classList.remove('hidden');
  if (previewBox) previewBox.classList.add('hidden');
  if (thumbEl) { thumbEl.classList.add('hidden'); thumbEl.src = ''; }
  if (pdfBadge) pdfBadge.classList.add('hidden');
}

async function handleUploadScheduleImageSubmit(e) {
  e.preventDefault();
  if (!selectedScheduleImageFile) {
    showToast('يرجى اختيار صورة أو ملف PDF للجدول أولاً', 'error');
    return;
  }

  const scheduleType = document.getElementById('scheduleImageTypeInput')?.value || 'lectures';
  const title = document.getElementById('scheduleImageTitleInput')?.value.trim() || '';
  const departmentCode = document.getElementById('scheduleImageDeptInput')?.value || 'ALL';
  const yearGroup = document.getElementById('scheduleImageYearInput')?.value || '0';
  const notes = document.getElementById('scheduleImageNotesInput')?.value.trim() || '';

  const formData = new FormData();
  formData.append('file', selectedScheduleImageFile);
  formData.append('scheduleType', scheduleType);
  formData.append('title', title);
  formData.append('departmentCode', departmentCode);
  formData.append('yearGroup', yearGroup);
  formData.append('notes', notes);

  const btn = document.getElementById('uploadScheduleImageSubmitBtn');
  const originalHtml = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<span>جاري رفع الصورة...</span>';
  }

  try {
    const adminHeaders = getAdminAuthHeaders();
    delete adminHeaders['Content-Type']; // نترك للمتصفح تعيين multipart boundary

    const res = await fetch('/api/schedule-images', {
      method: 'POST',
      headers: adminHeaders,
      body: formData
    });
    const data = await res.json();

    if (res.ok && data.success) {
      showToast(data.message || 'تم رفع صورة الجدول بنجاح ✓', 'success');
      clearScheduleImageFile();
      document.getElementById('uploadScheduleImageForm')?.reset();
      closeModal('uploadScheduleImageModal');
      state.activeScheduleTab = scheduleType;
      await fetchAllInitialData();
      updateUI();
    } else {
      showToast(data.error || 'تعذر رفع صورة الجدول', 'error');
    }
  } catch (err) {
    console.error('Upload schedule image error:', err);
    showToast('حدث خطأ أثناء الاتصال بالسيرفر لرفع الصورة', 'error');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = originalHtml;
    }
  }
}

async function handleDeleteScheduleImage(id) {
  if (!confirm('هل أنت متأكد من حذف صورة الجدول هذه نهائياً؟')) return;
  try {
    const res = await fetch(`/api/schedule-images/${id}`, {
      method: 'DELETE',
      headers: getAdminAuthHeaders()
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast('تم حذف صورة الجدول بنجاح', 'info');
      await fetchAllInitialData();
      updateUI();
    } else {
      showToast(data.error || 'تعذر حذف صورة الجدول', 'error');
    }
  } catch (err) {
    showToast('خطأ أثناء حذف صورة الجدول', 'error');
  }
}

function openScheduleImageLightbox(id) {
  const img = (state.scheduleImages || []).find(item => Number(item.id) === Number(id));
  if (!img) return;

  const titleEl = document.getElementById('lightboxScheduleTitle');
  const metaEl = document.getElementById('lightboxScheduleMeta');
  const imgEl = document.getElementById('lightboxScheduleImg');
  const dlEl = document.getElementById('lightboxScheduleDownloadBtn');

  const typeLabel = img.scheduleType === 'exams' ? 'جدول الامتحانات' : 'جدول المحاضرات';
  const deptLabel = img.departmentCode === 'ALL' ? 'جميع الأقسام' : getDeptName(img.departmentCode);
  const yearLabel = Number(img.yearGroup) === 0 ? 'جميع الفرق' : `الفرقة ${img.yearGroup}`;

  if (titleEl) titleEl.textContent = img.title || typeLabel;
  if (metaEl) metaEl.textContent = `${typeLabel} • ${deptLabel} • ${yearLabel}`;
  if (imgEl) imgEl.src = img.imageUrl;
  if (dlEl) dlEl.href = img.imageUrl;

  openModal('scheduleImageLightboxModal');
}

/**
 * حذف محاضرة
 */
async function handleDeleteLecture(id) {
  if (!confirm('هل تريد حذف هذه المحاضرة نهائياً؟')) return;
  try {
    const res = await fetch(`/api/lectures/${id}`, {
      method: 'DELETE',
      headers: getCallerAuthHeaders(true)
    });
    if (res.ok) {
      showToast('تم حذف المحاضرة بنجاح', 'info');
      await fetchAllInitialData();
      updateUI();
    }
  } catch (e) {
    showToast('خطأ أثناء الحذف', 'error');
  }
}

/**
 * فتح نافذة حظر طالب أو تعديل رسالة الحظر (صلاحية الأدمن فقط)
 */
function openBlockStudentModal(targetId) {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('هذه الصلاحية مخصصة لمسؤول النظام فقط', 'error');
    return;
  }

  const std = (state.students || []).find(
    s => String(s.id) === String(targetId) || s.studentCode === targetId || s.nationalId === targetId
  );
  if (!std) {
    showToast('لم يتم العثور على بيانات الطالب', 'error');
    return;
  }

  const isEditing = Boolean(std.isBlocked);
  document.getElementById('blockStudentTargetId').value = String(std.id || std.studentCode);
  document.getElementById('blockStudentTargetName').textContent = std.fullName || 'طالب';
  document.getElementById('blockStudentTargetMeta').textContent = `الكود: ${std.studentCode} • الرقم القومي: ${std.nationalId}`;
  document.getElementById('blockStudentReasonInput').value = isEditing ? (std.blockReason || '') : '';

  const titleEl = document.getElementById('blockModalTitle');
  if (titleEl) {
    titleEl.textContent = isEditing ? 'تعديل رسالة حظر الطالب' : 'حظر طالب من دخول المنظومة';
  }
  const btnEl = document.getElementById('adminBlockStudentSubmitBtn');
  if (btnEl) {
    btnEl.innerHTML = `<i data-lucide="ban" class="w-4 h-4"></i><span>${isEditing ? 'حفظ تحديث رسالة الحظر' : 'تأكيد حظر الطالب'}</span>`;
  }

  openModal('adminBlockStudentModal');
}

function applyBlockPresetMessage(msg) {
  const input = document.getElementById('blockStudentReasonInput');
  if (input) {
    input.value = msg;
    input.focus();
  }
}

/**
 * تنفيذ حظر طالب برسالة مخصصة أو افتراضية (صلاحية الأدمن فقط)
 */
async function handleAdminBlockStudentSubmit(e) {
  e.preventDefault();
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('هذه الصلاحية مخصصة لمسؤول النظام فقط', 'error');
    return;
  }

  const targetId = document.getElementById('blockStudentTargetId').value;
  const blockReason = document.getElementById('blockStudentReasonInput').value.trim();
  const btn = document.getElementById('adminBlockStudentSubmitBtn');
  if (btn) {
    btn.disabled = true;
    btn.innerText = 'جاري حفظ الحظر...';
  }

  try {
    const res = await fetch(`/api/students/${encodeURIComponent(targetId)}/block`, {
      method: 'PATCH',
      headers: getAdminAuthHeaders(),
      body: JSON.stringify({
        isBlocked: true,
        blockReason
      })
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast(data.message || 'تم حظر الطالب بنجاح', 'success');
      closeModal('adminBlockStudentModal');
      await fetchAllInitialData();
      updateUI();
    } else {
      showToast(data.error || 'تعذر حظر الطالب', 'error');
    }
  } catch (err) {
    showToast('حدث خطأ أثناء الاتصال بالخادم', 'error');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i data-lucide="ban" class="w-4 h-4"></i><span>تأكيد حظر الطالب</span>';
      if (window.lucide) window.lucide.createIcons();
    }
  }
}

/**
 * فك حظر طالب (صلاحية الأدمن فقط)
 */
async function handleUnblockStudent(targetId) {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('هذه الصلاحية مخصصة لمسؤول النظام فقط', 'error');
    return;
  }

  const std = (state.students || []).find(
    s => String(s.id) === String(targetId) || s.studentCode === targetId || s.nationalId === targetId
  );
  const name = std ? std.fullName : 'الطالب';

  if (!confirm(`هل تريد فك الحظر عن الطالب (${name}) والسماح له بتسجيل الدخول مجدداً؟`)) return;

  try {
    const res = await fetch(`/api/students/${encodeURIComponent(targetId)}/block`, {
      method: 'PATCH',
      headers: getAdminAuthHeaders(),
      body: JSON.stringify({ isBlocked: false })
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast(data.message || `تم فك الحظر عن الطالب (${name})`, 'success');
      await fetchAllInitialData();
      updateUI();
    } else {
      showToast(data.error || 'تعذر فك الحظر عن الطالب', 'error');
    }
  } catch (err) {
    showToast('حدث خطأ أثناء الاتصال بالخادم', 'error');
  }
}

/**
 * توسيع أو طي المواد المتبقية (+N أخرى) في جداول المواد المسجلة والطلاب
 */
function toggleExpandExtraCourses(containerId, count, btnEl) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const isHidden = el.classList.contains('hidden');
  if (isHidden) {
    el.classList.remove('hidden');
    el.classList.add('inline-flex');
    if (btnEl) btnEl.textContent = 'إخفاء ▲';
  } else {
    el.classList.add('hidden');
    el.classList.remove('inline-flex');
    if (btnEl) btnEl.textContent = `+${count} أخرى`;
  }
}

/**
 * حذف طالب ونقله إلى قائمة الطلاب المحذوفين (صلاحية الأدمن فقط)
 */
async function handleDeleteStudent(id, name) {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('هذه الصلاحية مخصصة لمسؤول النظام فقط', 'error');
    return;
  }
  if (!confirm(`هل أنت متأكد من حذف الطالب (${name})؟ سيتم نقله إلى قائمة "الطلاب المحذوفون" ويمكنك استعادته لاحقاً.`)) return;
  try {
    const res = await fetch(`/api/students/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAdminAuthHeaders()
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast(data.message || `تم نقل الطالب (${name}) إلى قائمة الطلاب المحذوفين`, 'info');
      await fetchAllInitialData();
      updateUI();
    } else {
      showToast(data.error || 'تعذر حذف الطالب', 'error');
    }
  } catch (e) {
    showToast('خطأ أثناء حذف الطالب', 'error');
  }
}

/**
 * استعادة طالب من قائمة الطلاب المحذوفين (صلاحية الأدمن فقط)
 */
async function handleRestoreDeletedStudent(id, name) {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('هذه الصلاحية مخصصة لمسؤول النظام فقط', 'error');
    return;
  }
  try {
    const res = await fetch(`/api/students/deleted/${encodeURIComponent(id)}/restore`, {
      method: 'POST',
      headers: getAdminAuthHeaders()
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast(data.message || `تمت استعادة الطالب (${name}) بنجاح ✓`, 'success');
      await fetchAllInitialData();
      updateUI();
    } else {
      showToast(data.error || 'تعذر استعادة الطالب', 'error');
    }
  } catch (e) {
    showToast('خطأ أثناء استعادة الطالب', 'error');
  }
}

/**
 * حذف نهائي لطالب من قائمة الطلاب المحذوفين (صلاحية الأدمن فقط)
 */
async function handlePermanentDeleteStudent(id, name) {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('هذه الصلاحية مخصصة لمسؤول النظام فقط', 'error');
    return;
  }
  if (!confirm(`تحذير: هل أنت متأكد من الحذف النهائي لسجل الطالب (${name})؟ لا يمكن التراجع بعد الحذف النهائي.`)) return;
  try {
    const res = await fetch(`/api/students/deleted/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAdminAuthHeaders()
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast(data.message || `تم الحذف النهائي لسجل الطالب (${name})`, 'info');
      await fetchAllInitialData();
      updateUI();
    } else {
      showToast(data.error || 'تعذر الحذف النهائي للطالب', 'error');
    }
  } catch (e) {
    showToast('خطأ أثناء الحذف النهائي للطالب', 'error');
  }
}

/**
 * حذف رابط خارجي محفوظ في سحابة R2
 */
async function handleDeleteCloudLink(linkId) {
  if (!confirm('هل تريد حذف هذا الرابط الخارجي؟')) return;
  try {
    const res = await fetch(`/api/links/${encodeURIComponent(linkId)}`, {
      method: 'DELETE',
      headers: getCallerAuthHeaders(true)
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast('تم حذف الرابط الخارجي بنجاح', 'info');
      await fetchAllInitialData();
      updateUI();
    } else {
      showToast(data.error || 'تعذر حذف الرابط', 'error');
    }
  } catch (e) {
    showToast('خطأ أثناء حذف الرابط', 'error');
  }
}

/**
 * حذف ملف من Cloudflare R2
 */
async function handleDeleteR2File(key) {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('حذف ملفات سحابة R2 مخصص لمسؤول النظام فقط', 'error');
    return;
  }
  if (!confirm(`هل تريد حذف الملف (${key}) نهائياً من سحابة Cloudflare R2؟`)) return;
  try {
    const res = await fetch(`/api/files/${encodeURIComponent(key)}`, {
      method: 'DELETE',
      headers: getCallerAuthHeaders(true)
    });
    if (res.ok) {
      showToast('تم حذف الملف من سحابة R2', 'info');
      await fetchAllInitialData();
      updateUI();
    }
  } catch (e) {
    showToast('خطأ أثناء حذف الملف', 'error');
  }
}

/**
 * معاينة كارنيه الطالب من لوحة الإدارة
 */
function previewStudentCard(studentCode) {
  const std = state.students.find(s => s.studentCode === studentCode);
  if (!std) return;

  const container = document.getElementById('modalCardPreviewContainer');
  container.innerHTML = `
    <div class="card-gold-gradient rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
      <div class="flex items-center justify-between border-b border-pharaoh-gold/40 pb-3 mb-4">
        <h4 class="font-black text-pharaoh-goldLight text-base">معاهد الفراعنة العليا • شؤون الطلاب</h4>
        <span class="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full font-bold">معتمد</span>
      </div>
      <div class="space-y-1.5 text-xs text-right">
        <p class="text-sm font-black">${escapeHtmlClient(std.fullName || '')}</p>
        <p class="font-mono text-pharaoh-gold font-bold">كود: ${escapeHtmlClient(std.studentCode || '')}</p>
        <p class="font-mono text-slate-300">الرقم القومي: ${escapeHtmlClient(std.nationalId || '')}</p>
        <p class="text-slate-200">الشعبة: ${escapeHtmlClient(getDeptName(std.departmentCode))} (${escapeHtmlClient(std.departmentCode || '')}) • ${escapeHtmlClient(std.academicYear || 'الفرقة الأولى')}</p>
        <p class="text-slate-200">المحافظة: ${std.governorate || 'القاهرة'}</p>
        ${std.parentName ? `<p class="text-pharaoh-goldLight font-bold">ولي الأمر: ${std.parentName} ${std.parentPhone ? `• ت: ${std.parentPhone}` : ''}</p>` : ''}
      </div>
    </div>
  `;
  openModal('cardModal');
}

// ========================================================
// دوال مساعدة عامة (Helpers & Utilities)
// ========================================================
function filterLecturesAndContent() {
  return state.lectures.filter(lec => {
    const matchDept = state.activeDept === 'ALL' || lec.departmentCode === state.activeDept;
    const matchYear = state.activeYear === 'ALL' || String(lec.yearGroup) === String(state.activeYear);
    const matchSearch = !state.searchQuery || 
      lec.title.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
      lec.subjectName.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
      lec.doctorName.toLowerCase().includes(state.searchQuery.toLowerCase());
    return matchDept && matchYear && matchSearch;
  });
}

function setFilterDept(dept) {
  state.activeDept = dept;
  updateUI();
}

function setFilterYear(year) {
  state.activeYear = year;
  updateUI();
}

function handleSearchInput(query) {
  state.searchQuery = query;
  updateUI();
}

function openModal(id) {
  const m = document.getElementById(id);
  if (m) {
    m.classList.remove('hidden');
    if (window.lucide) window.lucide.createIcons();
  }
}

function closeModal(id) {
  const m = document.getElementById(id);
  if (m) m.classList.add('hidden');
}

function copyToClipboard(text) {
  navigator.clipboard.writeText(text).then(() => {
    showToast('تم نسخ الرابط المباشر إلى الحافظة!', 'success');
  }).catch(() => {
    showToast('تعذر نسخ الرابط', 'error');
  });
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  const bg = type === 'success' ? 'bg-emerald-600' : type === 'error' ? 'bg-rose-600' : 'bg-pharaoh-navyDark';
  
  toast.className = `${bg} text-white px-4 py-3 rounded-2xl shadow-xl text-xs font-bold flex items-center gap-2 transform transition-all duration-300 pointer-events-auto border border-pharaoh-gold/30`;
  toast.innerHTML = `
    <span>${type === 'success' ? '✓' : type === 'error' ? '⚠️' : 'ℹ️'}</span>
    <span>${message}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

function setupDropZones() {
  const dropZone = document.getElementById('modalDropZone');
  if (!dropZone) return;

  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropZone.classList.add('border-pharaoh-gold', 'bg-amber-50/50');
    }, false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropZone.classList.remove('border-pharaoh-gold', 'bg-amber-50/50');
    }, false);
  });

  dropZone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files && files[0]) {
      handleModalFileSelect({ files: files });
    }
  });
}

// ========================================================
// التحقق من رقم الهاتف الموحد (WhatsApp & Telegram OTP Handlers)
// ========================================================

function handleRegPhoneInput(val) {
  const clean = (val || '').trim();
  if (state.phoneOtp.isVerified && clean !== state.phoneOtp.phone) {
    state.phoneOtp.isVerified = false;
    updateUI();
  }
}

function switchOtpChannel(channel) {
  state.phoneOtp.channel = channel;
  
  const waBtn = document.getElementById('otpChannelWhatsAppBtn');
  const tgBtn = document.getElementById('otpChannelTelegramBtn');
  const actionLink = document.getElementById('otpActionLinkBtn');
  const actionText = document.getElementById('otpActionLinkText');
  const stepLabel = document.getElementById('otpStep1Label');
  const instText = document.getElementById('otpInstructionText');

  if (channel === 'whatsapp') {
    if (waBtn) {
      waBtn.className = "py-2.5 px-3 rounded-xl border-2 border-[#25D366] bg-emerald-50 text-[#128C7E] font-black text-xs flex items-center justify-center gap-1.5 shadow-sm transition active:scale-95";
    }
    if (tgBtn) {
      tgBtn.className = "py-2.5 px-3 rounded-xl border-2 border-slate-200 hover:border-[#229ED9] bg-white text-slate-600 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95";
    }
    if (actionLink) {
      actionLink.className = "w-full py-3 bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-sm rounded-xl shadow-md flex items-center justify-center gap-2 transition active:scale-95";
      if (state.phoneOtp.whatsappLink) actionLink.href = state.phoneOtp.whatsappLink;
    }
    if (actionText) actionText.textContent = "فتح واتساب واستلام الكود فوراً 💬";
    if (stepLabel) stepLabel.textContent = "الخطوة 1: استلام الكود على حسابك في واتساب";
    if (instText) instText.textContent = "📌 اضغط على الزر، سيفتح لك تطبيق واتساب مباشرة لتأكيد رقمك وتلقي كود التحقق السري المكون من 6 أرقام.";
  } else {
    if (waBtn) {
      waBtn.className = "py-2.5 px-3 rounded-xl border-2 border-slate-200 hover:border-[#25D366] bg-white text-slate-600 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95";
    }
    if (tgBtn) {
      tgBtn.className = "py-2.5 px-3 rounded-xl border-2 border-[#229ED9] bg-sky-50 text-[#229ED9] font-black text-xs flex items-center justify-center gap-1.5 shadow-sm transition active:scale-95";
    }
    if (actionLink) {
      actionLink.className = "w-full py-3 bg-[#229ED9] hover:bg-[#1a88bb] text-white font-bold text-sm rounded-xl shadow-md flex items-center justify-center gap-2 transition active:scale-95";
      if (state.phoneOtp.telegramLink) actionLink.href = state.phoneOtp.telegramLink;
    }
    if (actionText) actionText.textContent = "فتح تيليجرام واستلام الكود فوراً ✈️";
    if (stepLabel) stepLabel.textContent = "الخطوة 1: استلام الكود على حسابك في تيليجرام";
    if (instText) instText.textContent = "📌 اضغط على الزر، سيفتح لك بوت تيليجرام مباشرة لتأكيد رقمك وتلقي كود التحقق السري المكون من 6 أرقام.";
  }

  if (state.phoneOtp.phone) {
    sendOtpCode(state.phoneOtp.phone, channel);
  }
}

async function startPhoneOtpVerification() {
  const phoneInput = document.getElementById('regPhone');
  const phone = phoneInput ? phoneInput.value.trim() : state.phoneOtp.phone;

  if (!phone || phone.length < 10) {
    showToast('يرجى كتابة رقم الهاتف أولاً (11 رقماً)', 'error');
    if (phoneInput) phoneInput.focus();
    return;
  }

  state.phoneOtp.phone = phone;
  await sendOtpCode(phone, state.phoneOtp.channel || 'whatsapp');
}

// alias لتوافق الكود القديم
async function startTelegramVerification() {
  return startPhoneOtpVerification();
}

async function sendOtpCode(phone, channel = 'whatsapp') {
  try {
    const channelName = channel === 'whatsapp' ? 'واتساب 💬' : 'تيليجرام ✈️';
    showToast(`جاري طلب كود التحقق عبر ${channelName}...`, 'info');
    const res = await fetch('/api/auth/send-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, channel })
    });
    const data = await res.json();
    if (res.ok && data.success) {
      state.phoneOtp.whatsappLink = data.whatsappLink || '';
      state.phoneOtp.telegramLink = data.telegramLink || '';
      state.phoneOtp.botUsername = data.botUsername || '';
      state.phoneOtp.demoCode = data.demoCode || '';

      // تحديث عناصر المودال
      const phoneDisplay = document.getElementById('otpTargetPhoneDisplay');
      if (phoneDisplay) phoneDisplay.textContent = phone;

      const actionLink = document.getElementById('otpActionLinkBtn');
      if (actionLink) {
        actionLink.href = channel === 'whatsapp' ? data.whatsappLink : data.telegramLink;
      }

      const legacyLinkBtn = document.getElementById('otpTelegramLinkBtn');
      if (legacyLinkBtn && data.telegramLink) legacyLinkBtn.href = data.telegramLink;

      const input = document.getElementById('otpInputCode');
      if (input) {
        input.value = '';
        setTimeout(() => input.focus(), 300);
      }

      startOtpCountdown();
      openModal('telegramOtpModal');
      showToast(`تم تجهيز كود التحقق! افتح ${channelName} لاستلامه`, 'success');
    } else {
      showToast(data.error || 'تعذر إرسال كود التحقق', 'error');
    }
  } catch (err) {
    console.error('sendOtpCode error:', err);
    showToast('خطأ في الاتصال بالخادم', 'error');
  }
}

// alias لتوافق الكود القديم
async function sendTelegramOtpCode(phone) {
  return sendOtpCode(phone, 'telegram');
}

function startOtpCountdown() {
  if (state.phoneOtp.interval) {
    clearInterval(state.phoneOtp.interval);
  }
  state.phoneOtp.timer = 60;
  const resendBtn = document.getElementById('otpResendBtn');
  const countdownSpan = document.getElementById('otpCountdown');

  if (resendBtn) resendBtn.disabled = true;
  if (countdownSpan) countdownSpan.textContent = '60';

  state.phoneOtp.interval = setInterval(() => {
    state.phoneOtp.timer--;
    if (countdownSpan) countdownSpan.textContent = state.phoneOtp.timer;
    if (state.phoneOtp.timer <= 0) {
      clearInterval(state.phoneOtp.interval);
      if (resendBtn) resendBtn.disabled = false;
    }
  }, 1000);
}



async function handleVerifyOtpCode() {
  const input = document.getElementById('otpInputCode');
  const code = input ? input.value.trim() : '';
  const phone = state.phoneOtp.phone;

  if (!code || code.length !== 6) {
    showToast('يرجى إدخال كود التحقق المكون من 6 أرقام', 'error');
    if (input) input.focus();
    return;
  }

  const btn = document.getElementById('otpConfirmBtn');
  if (btn) {
    btn.disabled = true;
    btn.innerText = 'جاري تأكيد الكود...';
  }

  try {
    const res = await fetch('/api/auth/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, code })
    });
    const data = await res.json();
    if (res.ok && data.success) {
      state.phoneOtp.isVerified = true;
      if (state.phoneOtp.interval) clearInterval(state.phoneOtp.interval);
      closeModal('telegramOtpModal');
      showToast('تهانينا! تم توثيق رقم الهاتف بنجاح ✓', 'success');
      updateUI();
    } else {
      showToast(data.error || 'كود التحقق غير صحيح، يرجى المحاولة مجدداً', 'error');
    }
  } catch (err) {
    console.error('handleVerifyOtpCode error:', err);
    showToast('خطأ أثناء فحص كود التحقق', 'error');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `
        <i data-lucide="check-circle-2" class="w-4 h-4"></i>
        <span>تأكيد الكود وتوثيق رقم الهاتف</span>
      `;
      if (window.lucide) window.lucide.createIcons();
    }
  }
}

// alias لتوافق الكود القديم
async function handleVerifyTelegramOtp() {
  return handleVerifyOtpCode();
}

async function resendOtpCode() {
  if (state.phoneOtp.timer > 0) return;
  if (!state.phoneOtp.phone) return;
  await sendOtpCode(state.phoneOtp.phone, state.phoneOtp.channel || 'whatsapp');
}

// alias لتوافق الكود القديم
async function resendTelegramOtp() {
  return resendOtpCode();
}

// ========================================================
// 💬 غرف الدردشة والتواصل الأكاديمي المقسمة (Chat Rooms)
// ========================================================

function getChatAuthHeaders() {
  return getCallerAuthHeaders(true);
}

function getStudentStrictChatRoomId() {
  if (state.user && state.user.role === 'STUDENT' && state.user.data) {
    const dept = state.user.data.departmentCode || 'MIS';
    const year = state.user.data.yearGroup || 1;
    return `${dept}-${year}`;
  }
  return null;
}

async function fetchChatRooms() {
  if (!state.user || state.user.role === 'GUEST') {
    state.chat.rooms = [];
    state.chat.messages = [];
    return;
  }

  try {
    const strictStudentRoomId = getStudentStrictChatRoomId();
    const res = await fetch('/api/chat/rooms', {
      headers: getChatAuthHeaders()
    });
    if (res.ok) {
      const data = await res.json();
      let rooms = data.rooms || [];

      // عزل تام للطلاب: لا يظهر للطالب سوى غرفة فرقته وقسمه فقط لا غير
      if (strictStudentRoomId) {
        rooms = rooms.filter(r => r.id === strictStudentRoomId);
        state.chat.activeRoomId = strictStudentRoomId;
        state.chat.hasUserSwitchedRoom = false;
      } else if (!state.chat.activeRoomId && rooms.length > 0) {
        state.chat.activeRoomId = rooms[0].id;
      }

      state.chat.rooms = rooms;

      // جلب رسائل الغرفة النشطة
      if (state.chat.activeRoomId) {
        await fetchChatMessages(state.chat.activeRoomId, state.currentRoute === 'chat');
      }
    }
  } catch (e) {
    console.warn('fetchChatRooms error:', e);
  }
}

async function fetchChatMessages(roomId, triggerUpdateUI = true) {
  if (!state.user || state.user.role === 'GUEST') return;
  try {
    const strictStudentRoomId = getStudentStrictChatRoomId();
    const targetRoomId = strictStudentRoomId || roomId || state.chat.activeRoomId || 'MIS-2';
    state.chat.activeRoomId = targetRoomId;

    const res = await fetch(`/api/chat/messages?roomId=${encodeURIComponent(targetRoomId)}`, {
      headers: getChatAuthHeaders()
    });
    if (res.ok) {
      const data = await res.json();
      state.chat.messages = data.messages || [];
      if (triggerUpdateUI && state.currentRoute === 'chat') {
        updateUI();
        setTimeout(initChatScrollAndFocus, 30);
      }
    }
  } catch (e) {
    console.warn('fetchChatMessages error:', e);
  }
}

function switchChatRoom(roomId) {
  // منع الطالب من الانتقال لأي غرفة أخرى خارج فرقته وقسمه
  const strictStudentRoomId = getStudentStrictChatRoomId();
  if (strictStudentRoomId && roomId !== strictStudentRoomId) {
    showToast('يمكنك الدخول إلى غرفة الدردشة الخاصة بفرقتك وقسمك فقط', 'error');
    return;
  }
  state.chat.activeRoomId = roomId;
  state.chat.hasUserSwitchedRoom = true;
  fetchChatMessages(roomId, true);
}

function filterChatRoomsByDept(dept) {
  if (state.user && state.user.role === 'STUDENT') return;
  state.chat.filterDept = dept;
  updateUI();
}

function filterChatRoomsByYear(year) {
  if (state.user && state.user.role === 'STUDENT') return;
  state.chat.filterYear = String(year);
  updateUI();
}

function startChatAutoPoll() {
  stopChatAutoPoll();
  state.chat.autoPollInterval = setInterval(() => {
    if (state.currentRoute === 'chat' && state.chat.activeRoomId) {
      fetchChatMessages(state.chat.activeRoomId, false).then(() => {
        const listContainer = document.getElementById('chatMessagesFeedContainer');
        if (listContainer) {
          const isAtBottom = (listContainer.scrollHeight - listContainer.scrollTop - listContainer.clientHeight) < 100;
          listContainer.innerHTML = renderChatMessagesListHTML();
          if (isAtBottom) {
            listContainer.scrollTop = listContainer.scrollHeight;
          }
        }
      });
    }
  }, 4000);
}

function stopChatAutoPoll() {
  if (state.chat.autoPollInterval) {
    clearInterval(state.chat.autoPollInterval);
    state.chat.autoPollInterval = null;
  }
}

function initChatScrollAndFocus() {
  const container = document.getElementById('chatMessagesFeedContainer');
  if (container) {
    container.scrollTop = container.scrollHeight;
  }
  const input = document.getElementById('chatTextInput');
  if (input) {
    input.focus();
  }
}

function insertEmojiIntoChat(emoji) {
  const input = document.getElementById('chatTextInput');
  if (input) {
    input.value = (input.value || '') + emoji + ' ';
    state.chat.inputMessage = input.value;
    input.focus();
  }
}

async function handleChatFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  if (file.size > 25 * 1024 * 1024) {
    showToast('حجم الملف كبير جداً. الحد الأقصى المسموح به 25 ميجابايت', 'error');
    return;
  }

  const formData = new FormData();
  formData.append('file', file);

  try {
    showToast(`جاري رفع الملف "${file.name}" لسحابة Cloudflare R2...`, 'info');
    state.chat.isUploadingFile = true;
    updateUI();

    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: getCallerAuthHeaders(false),
      body: formData
    });
    const data = await res.json();
    if (res.ok && data.success) {
      state.chat.attachedFile = {
        name: data.fileName || file.name,
        url: data.downloadUrl,
        size: data.fileSize || file.size
      };
      showToast('تم رفع الملف وإرفاقه بالرسالة بنجاح ✓', 'success');
    } else {
      showToast(data.error || 'تعذر رفع الملف', 'error');
    }
  } catch (err) {
    console.error('Chat file upload error:', err);
    showToast('خطأ أثناء رفع الملف', 'error');
  } finally {
    state.chat.isUploadingFile = false;
    updateUI();
  }
}

function removeChatAttachedFile() {
  state.chat.attachedFile = null;
  updateUI();
}

async function sendChatMessage(e) {
  if (e) e.preventDefault();
  const input = document.getElementById('chatTextInput');
  const text = input ? input.value.trim() : (state.chat.inputMessage || '');

  if (!text && !state.chat.attachedFile) {
    showToast('يرجى كتابة رسالة أو إرفاق ملف للرسالة', 'error');
    return;
  }

  const role = state.user ? state.user.role : 'GUEST';
  let senderCode = 'GUEST';
  let senderName = 'زائر أكاديمي';

  if (role === 'STUDENT' && state.user.data) {
    senderCode = state.user.data.studentCode || 'STUDENT';
    senderName = state.user.data.fullName || 'طالب';
  } else if (role === 'DOCTOR' && state.user.data) {
    senderCode = state.user.data.nationalId || 'DOCTOR';
    senderName = state.user.data.name || 'دكتور المادة';
  } else if (role === 'ADMIN' && state.user.data) {
    senderCode = 'ADMIN-01';
    senderName = state.user.data.name || 'مسؤول النظام';
  }

  const strictStudentRoomId = getStudentStrictChatRoomId();
  const roomId = strictStudentRoomId || state.chat.activeRoomId || 'MIS-2';
  const fileUrl = state.chat.attachedFile ? state.chat.attachedFile.url : null;
  const fileName = state.chat.attachedFile ? state.chat.attachedFile.name : null;

  try {
    const res = await fetch('/api/chat/messages', {
      method: 'POST',
      headers: getChatAuthHeaders(),
      body: JSON.stringify({
        roomId,
        senderCode,
        senderName,
        senderRole: role,
        studentNationalId: (role === 'STUDENT' && state.user.data) ? state.user.data.nationalId : '',
        text,
        fileUrl,
        fileName
      })
    });

    const data = await res.json();
    if (res.ok && data.success) {
      if (!state.chat.messages) state.chat.messages = [];
      state.chat.messages.push(data.data);
      state.chat.inputMessage = '';
      state.chat.attachedFile = null;
      if (input) input.value = '';
      updateUI();
      setTimeout(initChatScrollAndFocus, 30);
    } else {
      showToast(data.error || 'تعذر إرسال الرسالة', 'error');
    }
  } catch (err) {
    console.error('sendChatMessage error:', err);
    showToast('خطأ أثناء إرسال الرسالة', 'error');
  }
}

async function deleteChatMessage(msgId) {
  if (!confirm('هل ترغب في حذف هذه الرسالة من الغرفة؟')) return;

  try {
    const res = await fetch(`/api/chat/messages/${encodeURIComponent(msgId)}`, {
      method: 'DELETE',
      headers: getCallerAuthHeaders(true)
    });
    const data = await res.json();
    if (res.ok && data.success) {
      state.chat.messages = (state.chat.messages || []).filter(m => m.id !== msgId);
      showToast('تم حذف الرسالة من الغرفة', 'info');
      updateUI();
    } else {
      showToast(data.error || 'تعذر حذف الرسالة', 'error');
    }
  } catch (err) {
    showToast('خطأ في الاتصال بالخادم', 'error');
  }
}

// إنشاء عناصر رسائل المحادثة داخل الغرفة
function renderChatMessagesListHTML() {
  const messages = state.chat.messages || [];
  const role = state.user ? state.user.role : 'GUEST';
  const myCode = (role === 'STUDENT' && state.user.data) ? state.user.data.studentCode :
                 (role === 'DOCTOR' && state.user.data) ? state.user.data.nationalId :
                 (role === 'ADMIN') ? 'ADMIN-01' : 'GUEST';

  if (messages.length === 0) {
    return `
      <div class="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400 space-y-2">
        <div class="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center text-2xl shadow-inner">
          💬
        </div>
        <h4 class="font-black text-slate-700 text-sm">الغرفة خالية من الرسائل حالياً</h4>
        <p class="text-xs text-slate-500 max-w-sm">كن أول من يرحب بزملاء الفرقة أو يطرح سؤالاً أكاديمياً هنا!</p>
      </div>
    `;
  }

  return messages.map(msg => {
    const isMe = msg.senderCode === myCode;
    const isDoc = msg.senderRole === 'DOCTOR';
    const isAdmin = msg.senderRole === 'ADMIN';

    // شارة الرتبة واللون
    let badgeLabel = '🎓 طالب';
    let badgeClass = 'bg-blue-100 text-blue-800 border-blue-200';
    let avatarBg = 'bg-blue-600 text-white';

    if (isAdmin) {
      badgeLabel = '👑 مسؤول النظام';
      badgeClass = 'bg-pharaoh-navy text-pharaoh-gold font-black border-pharaoh-gold/40';
      avatarBg = 'bg-pharaoh-navyDark text-pharaoh-gold';
    } else if (isDoc) {
      badgeLabel = '👨‍🏫 عضو هيئة التدريس';
      badgeClass = 'bg-emerald-100 text-emerald-800 font-bold border-emerald-300';
      avatarBg = 'bg-emerald-700 text-white';
    } else if (msg.senderRole === 'GUEST') {
      badgeLabel = '👤 زائر';
      badgeClass = 'bg-slate-100 text-slate-600';
      avatarBg = 'bg-slate-500 text-white';
    }

    const formattedTime = msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : '';
    const canDelete = isMe || role === 'ADMIN' || role === 'DOCTOR';

    return `
      <div class="flex items-start gap-3 ${isMe ? 'flex-row-reverse' : ''} group animate-in fade-in duration-150">
        <!-- Avatar -->
        <div class="w-9 h-9 rounded-2xl ${avatarBg} font-black text-xs flex items-center justify-center shrink-0 shadow-sm">
          ${escapeHtmlClient(msg.senderName ? msg.senderName.slice(0, 1) : 'م')}
        </div>

        <!-- Bubble Container -->
        <div class="max-w-[82%] sm:max-w-[70%] space-y-1 ${isMe ? 'items-end text-left' : 'items-start text-right'}">
          
          <!-- Sender Info Header -->
          <div class="flex items-center gap-2 ${isMe ? 'justify-end' : 'justify-start'} text-xs">
            <span class="font-bold text-slate-900">${escapeHtmlClient(msg.senderName || '')}</span>
            <span class="text-[10px] px-2 py-0.5 rounded-full border ${badgeClass}">
              ${badgeLabel}
            </span>
            <span class="text-[10px] text-slate-400 font-mono">${formattedTime}</span>
          </div>

          <!-- Message Text Bubble -->
          <div class="rounded-2xl p-3.5 text-xs leading-relaxed shadow-sm relative ${isMe ? 'bg-pharaoh-navy text-white rounded-tl-none' : isDoc ? 'bg-emerald-50 text-emerald-950 border border-emerald-200 rounded-tr-none' : isAdmin ? 'bg-amber-50 text-amber-950 border border-amber-300 rounded-tr-none' : 'bg-slate-100 text-slate-800 rounded-tr-none'}">
            
            ${msg.isPinned ? `
              <div class="flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-100/80 px-2 py-0.5 rounded-md mb-2 w-fit">
                <i data-lucide="pin" class="w-3 h-3 text-amber-600"></i>
                <span>إعلان مكرر ومثبت</span>
              </div>
            ` : ''}

            <p class="whitespace-pre-wrap break-words">${escapeHtmlClient(msg.text || '')}</p>

            <!-- File Attachment if Present -->
            ${msg.fileUrl ? `
              <div class="mt-2.5 pt-2 border-t border-slate-200/50 flex items-center gap-2">
                <div class="w-8 h-8 rounded-lg bg-white/20 text-pharaoh-gold flex items-center justify-center shrink-0">
                  📄
                </div>
                <div class="flex-1 min-w-0 text-right">
                  <p class="font-bold text-[11px] truncate ${isMe ? 'text-pharaoh-goldLight' : 'text-slate-900'}">${escapeHtmlClient(msg.fileName || 'مرفق أكاديمي')}</p>
                  <a href="${safeUrlClient(msg.fileUrl)}" target="_blank" rel="noopener noreferrer" class="text-[10px] underline hover:text-pharaoh-gold flex items-center gap-1 font-bold">
                    <span>تحميل من Cloudflare R2</span>
                  </a>
                </div>
              </div>
            ` : ''}

            <!-- Delete Button (Hover Action) -->
            ${canDelete ? `
              <button 
                onclick="deleteChatMessage('${escapeHtmlClient(msg.id)}')"
                class="opacity-0 group-hover:opacity-100 transition absolute -bottom-2 ${isMe ? '-left-2' : '-right-2'} bg-rose-500 text-white w-5 h-5 rounded-full flex items-center justify-center shadow"
                title="حذف الرسالة"
              >
                &times;
              </button>
            ` : ''}

          </div>
        </div>
      </div>
    `;
  }).join('');
}

/**
 * 6.6 شاشة غرف الدردشة والمناقشات الطلابية المقسمة (Chat Rooms View)
 */
function getChatRoomsViewHTML() {
  const role = state.user ? state.user.role : 'GUEST';
  if (role === 'GUEST') {
    return `
      <div class="max-w-2xl mx-auto py-12">
        <div class="bg-white rounded-3xl p-8 border border-slate-200 shadow-lg text-center space-y-4">
          <div class="w-16 h-16 mx-auto rounded-2xl bg-pharaoh-navy text-pharaoh-gold flex items-center justify-center shadow-lg">
            <i data-lucide="lock" class="w-8 h-8"></i>
          </div>
          <h2 class="text-2xl font-black text-pharaoh-navy">غرف الدردشة مخصصة للطلاب وأعضاء هيئة التدريس فقط</h2>
          <p class="text-sm text-slate-600">يرجى تسجيل الدخول أولاً للدخول إلى غرفة الدردشة الخاصة بفرقتك وقسمك.</p>
          <button onclick="navigateTo('auth')" class="px-6 py-3 bg-pharaoh-gold hover:bg-amber-400 text-pharaoh-navyDark font-black text-sm rounded-xl shadow transition">
            تسجيل الدخول الآن
          </button>
        </div>
      </div>
    `;
  }

  const isStudent = role === 'STUDENT';
  const student = (isStudent && state.user.data) ? state.user.data : null;
  const strictStudentRoomId = getStudentStrictChatRoomId();

  const roomsList = state.chat.rooms || [];

  // تصفية الغرف: للطلاب غرفة فرقتهم وقسمهم فقط، وللدكاترة والأدمن جميع الغرف مع الفلترة
  let filteredRooms = roomsList;
  if (isStudent && strictStudentRoomId) {
    filteredRooms = roomsList.filter(r => r.id === strictStudentRoomId);
  } else {
    if (state.chat.filterDept && state.chat.filterDept !== 'ALL') {
      filteredRooms = filteredRooms.filter(r => r.departmentCode === state.chat.filterDept || r.departmentCode === 'ALL');
    }
    if (state.chat.filterYear && state.chat.filterYear !== 'ALL') {
      filteredRooms = filteredRooms.filter(r => String(r.yearGroup) === state.chat.filterYear || r.yearGroup === 0);
    }
  }

  // الغرفة النشطة الحالية
  const activeRoomId = strictStudentRoomId || state.chat.activeRoomId || 'MIS-2';
  const fallbackStudentRoom = student ? {
    id: strictStudentRoomId,
    name: `غرفة ${getDeptName(student.departmentCode)} - ${student.academicYear || `الفرقة ${student.yearGroup || 1}`}`,
    departmentCode: student.departmentCode,
    yearGroup: student.yearGroup,
    academicYear: student.academicYear || `الفرقة ${student.yearGroup || 1}`,
    icon: student.departmentCode === 'CS' ? '⚡' : student.departmentCode === 'BA' ? '📊' : student.departmentCode === 'TS' ? '✈️' : student.departmentCode === 'HM' ? '🏨' : student.departmentCode === 'TG' ? '🏛️' : '💻'
  } : null;
  const activeRoom = roomsList.find(r => r.id === activeRoomId) || fallbackStudentRoom || roomsList[0];

  return `
    <div class="space-y-6">

      <!-- Hero Header -->
      <div class="bg-gradient-to-br from-pharaoh-navyDark via-pharaoh-navy to-pharaoh-navyLight text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-pharaoh-gold/30 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
        <div class="absolute -left-16 -top-16 w-56 h-56 bg-pharaoh-gold/10 rounded-full blur-3xl pointer-events-none"></div>
        <div class="space-y-2 text-right z-10">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-xs bg-pharaoh-gold text-pharaoh-navyDark font-black px-3 py-1 rounded-full uppercase tracking-wider">
              ${isStudent ? 'غرفة الدردشة الخاصة بفرقتك 💬' : 'غرف الدردشة والمناقشات الأكاديمية 💬'}
            </span>
            <span class="text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-3 py-1 rounded-full font-bold">
              ${isStudent ? '🔒 معزولة تماماً حسب قسمك وفرقتك فقط' : 'مقسمة حسب الشعبة والفرقة الدراسية'}
            </span>
          </div>
          <h2 class="text-2xl sm:text-3xl font-black text-white">
            ${isStudent && activeRoom ? escapeHtmlClient(activeRoom.name) : 'قاعات التفاعل والدردشة الطلابية الأكاديمية'}
          </h2>
          <p class="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            ${isStudent && student
              ? `هذه الغرفة مخصصة حصرياً لطلاب <strong>${escapeHtmlClient(student.academicYear || `الفرقة ${student.yearGroup}`)} — قسم ${escapeHtmlClient(getDeptName(student.departmentCode))} (${escapeHtmlClient(student.departmentCode)})</strong> وأساتذة المواد لمناقشة المحاضرات والواجبات.`
              : 'غرف تفاعلية مخصصة لكل فرقة وقسم لمناقشة المحاضرات، طرح الأسئلة، ومشاركة الملفات والتكليفات الدراسية مباشرة.'}
          </p>
        </div>

        ${student ? `
          <div class="bg-white/10 border border-pharaoh-gold/40 rounded-2xl p-4 text-right space-y-1 shrink-0 z-10">
            <span class="text-[10px] text-pharaoh-gold block font-bold">نطاق غرفتك الحصري:</span>
            <div class="flex items-center gap-2 text-xs font-black text-white">
              <span>${activeRoom ? activeRoom.icon : '💬'} قسم ${escapeHtmlClient(getDeptName(student.departmentCode))} (${escapeHtmlClient(student.departmentCode)})</span>
              <span>•</span>
              <span>${escapeHtmlClient(student.academicYear || `الفرقة ${student.yearGroup}`)}</span>
            </div>
          </div>
        ` : ''}
      </div>

      <!-- Main Layout: للطلاب غرفة واحدة بعرض كامل بدون قوائم فرق أخرى، وللدكاترة/الأدمن قائمة الغرف + المحادثة -->
      <div class="${isStudent ? 'max-w-5xl mx-auto' : 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'}">

        ${!isStudent ? `
          <!-- Sidebar Column: Rooms Selector (Col 4) — للدكاترة ومسؤول النظام فقط -->
          <div class="lg:col-span-4 space-y-4">
            
            <!-- Filters Card -->
            <div class="bg-white rounded-3xl p-4 shadow-sm border border-slate-200 space-y-3">
              <h4 class="font-black text-slate-900 text-xs flex items-center justify-between">
                <span>تصفية قاعات الدردشة:</span>
                <span class="text-slate-400 font-normal font-mono">(${filteredRooms.length} غرف)</span>
              </h4>

              <!-- Dept Filter Buttons -->
              <div class="grid grid-cols-4 gap-1 text-[11px] font-bold">
                <button onclick="filterChatRoomsByDept('ALL')" class="py-1.5 rounded-xl transition ${state.chat.filterDept === 'ALL' ? 'bg-pharaoh-navy text-pharaoh-gold font-black' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                  الكل
                </button>
                <button onclick="filterChatRoomsByDept('MIS')" class="py-1.5 rounded-xl transition ${state.chat.filterDept === 'MIS' ? 'bg-pharaoh-navy text-pharaoh-gold font-black' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}" title="نظم معلومات الأعمال">
                  MIS
                </button>
                <button onclick="filterChatRoomsByDept('BA')" class="py-1.5 rounded-xl transition ${state.chat.filterDept === 'BA' ? 'bg-pharaoh-navy text-pharaoh-gold font-black' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}" title="إدارة الأعمال">
                  BA
                </button>
                <button onclick="filterChatRoomsByDept('CS')" class="py-1.5 rounded-xl transition ${state.chat.filterDept === 'CS' ? 'bg-pharaoh-navy text-pharaoh-gold font-black' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}" title="علوم الحاسب">
                  CS
                </button>
                <button onclick="filterChatRoomsByDept('GEN')" class="py-1.5 rounded-xl transition ${state.chat.filterDept === 'GEN' ? 'bg-pharaoh-navy text-pharaoh-gold font-black' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}" title="عامة (الفرقة الأولى)">
                  GEN
                </button>
                <button onclick="filterChatRoomsByDept('THM')" class="py-1.5 rounded-xl transition ${state.chat.filterDept === 'THM' ? 'bg-pharaoh-navy text-pharaoh-gold font-black' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}" title="سياحة وإدارة الضيافة (الفرقة الثانية)">
                  THM
                </button>
                <button onclick="filterChatRoomsByDept('TS')" class="py-1.5 rounded-xl transition ${state.chat.filterDept === 'TS' ? 'bg-pharaoh-navy text-pharaoh-gold font-black' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}" title="دراسات سياحية (الفرقة الثالثة)">
                  TS
                </button>
                <button onclick="filterChatRoomsByDept('HM')" class="py-1.5 rounded-xl transition ${state.chat.filterDept === 'HM' ? 'bg-pharaoh-navy text-pharaoh-gold font-black' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}" title="إدارة الضيافة (الفرقة الثالثة)">
                  HM
                </button>
                <button onclick="filterChatRoomsByDept('TBA')" class="py-1.5 rounded-xl transition ${state.chat.filterDept === 'TBA' ? 'bg-pharaoh-navy text-pharaoh-gold font-black' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}" title="إدارة الأعمال السياحية (الفرقة الرابعة)">
                  TBA
                </button>
                <button onclick="filterChatRoomsByDept('HOT')" class="py-1.5 rounded-xl transition ${state.chat.filterDept === 'HOT' ? 'bg-pharaoh-navy text-pharaoh-gold font-black' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}" title="إدارة الفنادق (الفرقة الرابعة)">
                  HOT
                </button>
                <button onclick="filterChatRoomsByDept('TG')" class="py-1.5 rounded-xl transition col-span-2 ${state.chat.filterDept === 'TG' ? 'bg-pharaoh-navy text-pharaoh-gold font-black' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}" title="الإرشاد السياحي">
                  🏛️ TG (الإرشاد)
                </button>
              </div>

              <!-- Year Filter Buttons -->
              <div class="grid grid-cols-5 gap-1 text-[10px] font-bold pt-1 border-t border-slate-100">
                <button onclick="filterChatRoomsByYear('ALL')" class="py-1 rounded-lg transition ${state.chat.filterYear === 'ALL' ? 'bg-slate-800 text-white font-bold' : 'bg-slate-100 text-slate-600'}">
                  الكل
                </button>
                <button onclick="filterChatRoomsByYear('1')" class="py-1 rounded-lg transition ${state.chat.filterYear === '1' ? 'bg-slate-800 text-white font-bold' : 'bg-slate-100 text-slate-600'}">
                  أولى
                </button>
                <button onclick="filterChatRoomsByYear('2')" class="py-1 rounded-lg transition ${state.chat.filterYear === '2' ? 'bg-slate-800 text-white font-bold' : 'bg-slate-100 text-slate-600'}">
                  ثانية
                </button>
                <button onclick="filterChatRoomsByYear('3')" class="py-1 rounded-lg transition ${state.chat.filterYear === '3' ? 'bg-slate-800 text-white font-bold' : 'bg-slate-100 text-slate-600'}">
                  ثالثة
                </button>
                <button onclick="filterChatRoomsByYear('4')" class="py-1 rounded-lg transition ${state.chat.filterYear === '4' ? 'bg-slate-800 text-white font-bold' : 'bg-slate-100 text-slate-600'}">
                  رابعة
                </button>
              </div>
            </div>

            <!-- Rooms Cards Scroll List -->
            <div class="space-y-2.5 max-h-[600px] overflow-y-auto custom-scrollbar pl-1">
              ${filteredRooms.map(rm => {
                const isActive = activeRoom && activeRoom.id === rm.id;
                return `
                  <div 
                    onclick="switchChatRoom('${rm.id}')"
                    class="cursor-pointer rounded-2xl p-4 border-2 transition-all text-right select-none flex items-center justify-between gap-3 ${isActive ? 'border-pharaoh-navy bg-pharaoh-navy/5 shadow-md ring-2 ring-pharaoh-navy/20' : 'border-slate-200 bg-white hover:border-slate-300 shadow-sm'}"
                  >
                    <div class="flex items-center gap-3">
                      <div class="w-10 h-10 rounded-2xl bg-gradient-to-br ${rm.color || 'from-pharaoh-navy to-pharaoh-navyDark'} text-white flex items-center justify-center font-bold text-base shrink-0 shadow-sm">
                        ${rm.icon || '💬'}
                      </div>
                      <div class="space-y-0.5">
                        <h4 class="font-black text-xs text-slate-900 leading-snug">
                          ${rm.name}
                        </h4>
                        <p class="text-[10px] text-slate-500 line-clamp-1">
                          ${rm.lastMessageSnippet || 'اضغط للدخول والدردشة'}
                        </p>
                      </div>
                    </div>

                    <div class="text-left shrink-0">
                      <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${isActive ? 'bg-pharaoh-navy text-pharaoh-gold font-black' : 'bg-slate-100 text-slate-600'}">
                        ${rm.messagesCount || 0} رسالة
                      </span>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>

          </div>
        ` : ''}

        <!-- Main Column: Chat Conversation Room -->
        <div class="${isStudent ? 'w-full' : 'lg:col-span-8'} bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[680px]">
          
          <!-- Room Header -->
          <div class="bg-gradient-to-r from-pharaoh-navyDark via-pharaoh-navy to-pharaoh-navyLight p-4 sm:p-5 text-white flex items-center justify-between gap-4 border-b border-pharaoh-gold/20 shrink-0">
            <div class="flex items-center gap-3">
              <div class="w-11 h-11 rounded-2xl bg-pharaoh-gold text-pharaoh-navyDark flex items-center justify-center font-black text-lg shadow-md">
                ${activeRoom ? activeRoom.icon : '💬'}
              </div>
              <div class="text-right space-y-0.5">
                <div class="flex items-center gap-2">
                  <h3 class="font-black text-base text-white">
                    ${activeRoom ? activeRoom.name : 'غرفة الدردشة الأكاديمية'}
                  </h3>
                  <span class="text-[10px] bg-pharaoh-gold/20 text-pharaoh-goldLight border border-pharaoh-gold/40 px-2 py-0.5 rounded-full font-bold font-mono">
                    ${activeRoom ? activeRoom.id : ''}
                  </span>
                </div>
                <p class="text-xs text-slate-300">
                  ${isStudent ? 'غرفة فرقتك وقسمك الحصرية • ' : 'قاعة التواصل الطلابي المعتمدة • '}${(state.chat.messages || []).length} رسالة ومناقشة
                </p>
              </div>
            </div>

            <button onclick="fetchChatMessages('${activeRoom ? activeRoom.id : ''}', true)" class="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-xl text-xs font-bold transition flex items-center gap-1.5" title="تحديث الرسائل">
              <i data-lucide="rotate-cw" class="w-3.5 h-3.5 text-pharaoh-gold"></i>
              <span class="hidden sm:inline">تحديث</span>
            </button>
          </div>

          <!-- Messages Feed Box -->
          <div id="chatMessagesFeedContainer" class="flex-1 p-4 sm:p-6 overflow-y-auto custom-scrollbar space-y-4 bg-slate-50/50">
            ${renderChatMessagesListHTML()}
          </div>

          <!-- Attached File Preview Pill (If Any) -->
          ${state.chat.attachedFile ? `
            <div class="px-4 py-2 bg-emerald-50 border-t border-emerald-200 flex items-center justify-between text-xs text-emerald-900 shrink-0">
              <div class="flex items-center gap-2 truncate">
                <i data-lucide="paperclip" class="w-4 h-4 text-emerald-600 shrink-0"></i>
                <span class="font-bold truncate">مرفق جاهز: ${state.chat.attachedFile.name}</span>
              </div>
              <button onclick="removeChatAttachedFile()" class="text-rose-600 hover:text-rose-800 font-black text-sm px-2">
                &times; إلغاء
              </button>
            </div>
          ` : ''}

          <!-- Quick Emoji Toolbar -->
          <div class="px-4 py-1.5 bg-slate-100 border-t border-slate-200 flex items-center gap-1.5 overflow-x-auto text-sm shrink-0">
            <span class="text-[11px] font-bold text-slate-400 ml-1 shrink-0">تفاعل سريع:</span>
            ${['👍', '📚', '❓', '🎓', '✅', '⚡', '🙏', '📢', '💡', '💯', '❤️'].map(emo => `
              <button type="button" onclick="insertEmojiIntoChat('${emo}')" class="px-2 py-0.5 hover:bg-white rounded-lg transition active:scale-95 shrink-0">
                ${emo}
              </button>
            `).join('')}
          </div>

          <!-- Message Composer Input Bar -->
          <form onsubmit="sendChatMessage(event)" class="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0">
            
            <!-- File Attachment Button -->
            <label class="cursor-pointer p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition flex items-center justify-center shrink-0 active:scale-95" title="إرفاق ملف أو صوره من جهازك">
              <i data-lucide="paperclip" class="w-5 h-5"></i>
              <input type="file" class="hidden" onchange="handleChatFileUpload(event)">
            </label>

            <!-- Main Input Textarea -->
            <input 
              type="text" 
              id="chatTextInput" 
              oninput="state.chat.inputMessage = this.value"
              placeholder="اكتب رسالتك أو استفسارك الأكاديمي هنا..." 
              class="flex-1 px-4 py-3 text-sm rounded-xl border border-slate-300 focus:border-pharaoh-navy focus:ring-2 focus:ring-pharaoh-navy/20 outline-none transition"
              autocomplete="off"
            >

            <!-- Send Button -->
            <button 
              type="submit" 
              class="px-5 py-3 bg-pharaoh-navy hover:bg-pharaoh-navyDark text-pharaoh-gold font-black text-xs sm:text-sm rounded-xl shadow-md transition flex items-center gap-2 shrink-0 active:scale-95 border border-pharaoh-gold/40"
            >
              <span>إرسال</span>
              <i data-lucide="send" class="w-4 h-4 text-pharaoh-gold"></i>
            </button>

          </form>

        </div>

      </div>

    </div>
  `;
}

// ========================================================
// 🤖 المساعد الأكاديمي والتعليمي الذكي (AI Tutor & Advisor)
// ========================================================

function initAiTutorScrollAndFocus() {
  const container = document.getElementById('aiMessagesFeedContainer');
  if (container) {
    container.scrollTop = container.scrollHeight;
  }
  const input = document.getElementById('aiTutorInputText');
  if (input) {
    input.focus();
  }
}

function clearAiChatMessages() {
  state.aiTutor.messages = [
    {
      role: 'assistant',
      text: 'أهلاً بك في المساعد الأكاديمي الذكي لمعاهد الفراعنة العليا! 🤖\nكيف يمكنني مساعدتك اليوم في شرح المقررات، ملخصات المحاضرات، أقسام المعاهد، أو لائحة الساعات المعتمدة؟',
      timestamp: new Date().toISOString()
    }
  ];
  if (state.currentRoute === 'ai-tutor') {
    updateUI();
  }
}

function handleAiFormSubmit(e) {
  if (e) e.preventDefault();
  const input = document.getElementById('aiTutorInputText');
  const text = input ? input.value.trim() : '';
  if (text) {
    sendAiPrompt(text);
  }
}

async function sendAiPrompt(customPrompt) {
  const inputEl = document.getElementById('aiTutorInputText');
  const prompt = customPrompt || (inputEl ? inputEl.value.trim() : '');

  if (!prompt) {
    showToast('يرجى كتابة استفسارك أولاً', 'error');
    return;
  }

  if (inputEl) inputEl.value = '';

  const userMsg = {
    role: 'user',
    text: prompt,
    timestamp: new Date().toISOString()
  };

  if (!state.aiTutor.messages) state.aiTutor.messages = [];
  state.aiTutor.messages.push(userMsg);
  state.aiTutor.isLoading = true;

  if (state.currentRoute === 'ai-tutor') {
    updateUI();
    setTimeout(initAiTutorScrollAndFocus, 30);
  }

  const role = state.user ? state.user.role : 'GUEST';
  const student = (role === 'STUDENT' && state.user.data) ? state.user.data : null;
  const dept = student ? student.departmentCode : 'MIS';
  const year = student ? student.yearGroup : 2;

  try {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: prompt,
        studentCode: student ? student.studentCode : 'GUEST',
        departmentCode: dept,
        yearGroup: year,
        history: state.aiTutor.messages.slice(-6)
      })
    });

    const data = await res.json();
    if (res.ok && data.success && data.reply) {
      state.aiTutor.messages.push({
        role: 'assistant',
        text: data.reply,
        timestamp: new Date().toISOString(),
        source: data.source
      });
    } else {
      state.aiTutor.messages.push({
        role: 'assistant',
        text: 'عذراً، حدث خطأ أثناء الاتصال بالمساعد الذكي. يرجى إعادة المحاولة.',
        timestamp: new Date().toISOString()
      });
    }
  } catch (err) {
    console.error('sendAiPrompt error:', err);
    state.aiTutor.messages.push({
      role: 'assistant',
      text: 'حدث خطأ في الشبكة، يرجى المحاولة لاحقاً.',
      timestamp: new Date().toISOString()
    });
  } finally {
    state.aiTutor.isLoading = false;
    if (state.currentRoute === 'ai-tutor') {
      updateUI();
      setTimeout(initAiTutorScrollAndFocus, 30);
    }
  }
}

function renderAiMessagesListHTML() {
  const msgs = state.aiTutor.messages || [];

  let listHtml = '';
  for (let i = 0; i < msgs.length; i++) {
    const m = msgs[i];
    const isUser = m.role === 'user';
    const formattedTime = m.timestamp ? new Date(m.timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : '';
    const badge = m.source === 'gemini' ? '<span class="text-[9px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded">Gemini AI</span>' : '';
    const name = isUser ? 'أنت' : 'المساعد الأكاديمي الذكي';
    const icon = isUser ? '👤' : '🤖';
    const avatarClass = isUser ? 'bg-pharaoh-navy text-pharaoh-gold' : 'bg-gradient-to-br from-pharaoh-gold to-amber-500 text-pharaoh-navyDark';
    const alignClass = isUser ? 'flex-row-reverse' : '';
    const textAlignClass = isUser ? 'items-end text-left' : 'items-start text-right';
    const headerAlignClass = isUser ? 'justify-end' : 'justify-start';
    const bubbleClass = isUser ? 'bg-pharaoh-navy text-white rounded-tl-none' : 'bg-white text-slate-900 border border-slate-200 rounded-tr-none';
    const textContent = m.text || '';

    listHtml += '<div class="flex items-start gap-3 ' + alignClass + ' animate-in fade-in duration-200">' +
      '<div class="w-9 h-9 rounded-2xl ' + avatarClass + ' font-black text-sm flex items-center justify-center shrink-0 shadow-md">' + icon + '</div>' +
      '<div class="max-w-[85%] sm:max-w-[75%] space-y-1 ' + textAlignClass + '">' +
        '<div class="flex items-center gap-2 ' + headerAlignClass + ' text-xs text-slate-500">' +
          '<span class="font-bold text-slate-800">' + name + '</span>' +
          '<span class="text-[10px] font-mono">' + formattedTime + '</span>' +
          badge +
        '</div>' +
        '<div class="rounded-3xl p-4 text-xs sm:text-sm leading-relaxed shadow-sm ' + bubbleClass + '">' +
          '<p class="whitespace-pre-wrap break-words">' + textContent + '</p>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  if (state.aiTutor.isLoading) {
    listHtml += '<div class="flex items-start gap-3 animate-in fade-in">' +
      '<div class="w-9 h-9 rounded-2xl bg-gradient-to-br from-pharaoh-gold to-amber-500 text-pharaoh-navyDark font-black text-sm flex items-center justify-center shrink-0 shadow-md">🤖</div>' +
      '<div class="bg-white rounded-3xl p-4 border border-slate-200 text-xs font-bold text-slate-500 flex items-center gap-2 shadow-sm">' +
        '<span class="w-2 h-2 rounded-full bg-pharaoh-gold animate-ping"></span>' +
        '<span>جاري الشرح وتحليل الاستفسار الأكاديمي...</span>' +
      '</div>' +
    '</div>';
  }

  return listHtml;
}

/**
 * 6.7 شاشة المساعد الأكاديمي والتعليمي الذكي (AI Tutor View)
 */
function getAiTutorViewHTML() {
  return `
    <div class="space-y-6">

      <!-- Hero Header Banner -->
      <div class="bg-gradient-to-br from-pharaoh-navyDark via-pharaoh-navy to-pharaoh-navyLight text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-pharaoh-gold/30 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
        <div class="absolute -left-16 -top-16 w-56 h-56 bg-pharaoh-gold/10 rounded-full blur-3xl pointer-events-none"></div>
        <div class="space-y-2 text-right z-10">
          <div class="flex items-center gap-2">
            <span class="text-xs bg-pharaoh-gold text-pharaoh-navyDark font-black px-3 py-1 rounded-full uppercase tracking-wider">
              مساعد الذكاء الاصطناعي الأكاديمي 🤖
            </span>
            <span class="text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-3 py-1 rounded-full font-bold">
              Gemini AI Engine Active
            </span>
          </div>
          <h2 class="text-2xl sm:text-3xl font-black text-white">
            المساعد الأكاديمي والتعليمي الذكي
          </h2>
          <p class="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            استفسر عن أي مادة أكاديمية، اطلب شرح المحاضرات وتلخيصها، احصل على مراجعات للامتحانات، وتوجيهات لائحة الساعات المعتمدة في أي وقت.
          </p>
        </div>
      </div>

      <!-- Quick Suggestion Prompts Row -->
      <div class="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-2.5">
        <span class="text-xs font-bold text-slate-500 block text-right">💡 أسئلة واقتراحات سريعة بنقرة واحدة:</span>
        <div class="flex flex-wrap gap-2 text-xs">
          <button onclick="sendAiPrompt('ما هي الأقسام والشعب المعتمدة لكل فرقة في معاهد الفراعنة العليا؟')" class="px-3.5 py-2 bg-slate-100 hover:bg-pharaoh-gold hover:text-pharaoh-navyDark rounded-xl font-bold transition flex items-center gap-1.5 shadow-sm active:scale-95">
            <span>🏛️ أقسام وشعب الفرق الأربع</span>
          </button>
          <button onclick="sendAiPrompt('كيف أنظم وقتي للمذاكرة والاستعداد لامتحانات الميدتيرم والفاينل؟')" class="px-3.5 py-2 bg-slate-100 hover:bg-pharaoh-gold hover:text-pharaoh-navyDark rounded-xl font-bold transition flex items-center gap-1.5 shadow-sm active:scale-95">
            <span>📚 خطة المذاكرة للامتحانات</span>
          </button>
          <button onclick="sendAiPrompt('اشرح لي أساسيات قواعد البيانات ونظم معلومات الأعمال')" class="px-3.5 py-2 bg-slate-100 hover:bg-pharaoh-gold hover:text-pharaoh-navyDark rounded-xl font-bold transition flex items-center gap-1.5 shadow-sm active:scale-95">
            <span>💻 نظم معلومات الأعمال</span>
          </button>
          <button onclick="sendAiPrompt('اشرح لي أهم مبادئ إدارة الأعمال والتسويق الحديث')" class="px-3.5 py-2 bg-slate-100 hover:bg-pharaoh-gold hover:text-pharaoh-navyDark rounded-xl font-bold transition flex items-center gap-1.5 shadow-sm active:scale-95">
            <span>📊 مبادئ إدارة الأعمال</span>
          </button>
          <button onclick="sendAiPrompt('ما هي مجالات الدراسة والعمل في السياحة وإدارة الضيافة والفنادق والإرشاد السياحي؟')" class="px-3.5 py-2 bg-slate-100 hover:bg-pharaoh-gold hover:text-pharaoh-navyDark rounded-xl font-bold transition flex items-center gap-1.5 shadow-sm active:scale-95">
            <span>✈️ أقسام السياحة والفنادق والإرشاد</span>
          </button>
        </div>
      </div>

      <!-- AI Tutor Main Chat Box -->
      <div class="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[650px]">
        
        <!-- Header bar inside chat -->
        <div class="bg-gradient-to-r from-pharaoh-navyDark via-pharaoh-navy to-pharaoh-navyLight p-4 text-white flex items-center justify-between border-b border-pharaoh-gold/20 shrink-0">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-2xl bg-pharaoh-gold text-pharaoh-navyDark font-black flex items-center justify-center text-xl shadow">
              🤖
            </div>
            <div class="text-right">
              <h4 class="font-black text-sm text-white">المساعد الأكاديمي الذكي (Pharaohs AI Tutor)</h4>
              <span class="text-[11px] text-emerald-300 font-bold flex items-center gap-1">
                <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                متصل وجاهز للشرح والإجابة
              </span>
            </div>
          </div>

          <button onclick="clearAiChatMessages()" class="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition">
            بدء محادثة جديدة 🔄
          </button>
        </div>

        <!-- AI Messages Feed -->
        <div id="aiMessagesFeedContainer" class="flex-1 p-4 sm:p-6 overflow-y-auto custom-scrollbar space-y-4 bg-slate-50/50">
          ${renderAiMessagesListHTML()}
        </div>

        <!-- AI Input Composer Bar -->
        <form onsubmit="handleAiFormSubmit(event)" class="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0">
          <input 
            type="text" 
            id="aiTutorInputText" 
            placeholder="اسأل المساعد الذكي عن أي مادة، سؤال، أو ملخص للمحاضرة..." 
            class="flex-1 px-4 py-3 text-sm rounded-xl border border-slate-300 focus:border-pharaoh-gold focus:ring-2 focus:ring-pharaoh-gold/20 outline-none transition"
            autocomplete="off"
            ${state.aiTutor.isLoading ? 'disabled' : ''}
          >
          <button 
            type="submit" 
            ${state.aiTutor.isLoading ? 'disabled' : ''}
            class="px-6 py-3 bg-pharaoh-navy hover:bg-pharaoh-navyDark text-pharaoh-gold font-black text-xs sm:text-sm rounded-xl shadow-md transition flex items-center gap-2 active:scale-95 disabled:opacity-50 border border-pharaoh-gold/40"
          >
            ${state.aiTutor.isLoading ? 'جاري التفكير...' : 'إرسال 🚀'}
          </button>
        </form>

      </div>

    </div>
  `;
}

// ========================================================
// 🏆 نظام نتائج الاختبارات والتوزيع التلقائي المحمي بالخصوصية (Exam Results)
// ========================================================

function getDoctorOrAdminAuthHeaders() {
  return getCallerAuthHeaders(true);
}

function getDeptName(code, yearGroup = null) {
  const c = String(code || '').trim().toUpperCase();
  if (yearGroup && DEPARTMENTS_BY_YEAR[Number(yearGroup)]) {
    const found = DEPARTMENTS_BY_YEAR[Number(yearGroup)].find(d => d.code === c);
    if (found) return found.name;
  }
  if (c === 'MIS') return 'نظم معلومات الأعمال';
  if (c === 'BA') return 'إدارة الأعمال';
  if (c === 'CS') return 'علوم الحاسب';
  if (c === 'GEN') return 'عامة';
  if (c === 'THM') return 'سياحة وإدارة الضيافة';
  if (c === 'TS') return 'دراسات سياحية';
  if (c === 'HM') return 'إدارة الضيافة';
  if (c === 'TBA') return 'إدارة الأعمال السياحية';
  if (c === 'HOT') return 'إدارة الفنادق';
  if (c === 'TG') return Number(yearGroup) === 3 ? 'إرشاد سياحي' : 'الإرشاد السياحي';
  return c || 'نظم معلومات الأعمال';
}

function normalizeArabicNameClient(rawName) {
  if (!rawName) return '';
  return String(rawName)
    .trim()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/عبد\s+ال/g, 'عبدال')
    .replace(/[^\u0600-\u06FFa-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function computeArabicNameMatchScoreClient(nameA, nameB) {
  const normA = normalizeArabicNameClient(nameA);
  const normB = normalizeArabicNameClient(nameB);
  if (!normA || !normB) return 0;
  if (normA === normB) return 1.0;

  const tokensA = normA.split(' ').filter(Boolean);
  const tokensB = normB.split(' ').filter(Boolean);
  if (tokensA.length < 2 || tokensB.length < 2) return 0;

  const minLen = Math.min(tokensA.length, tokensB.length);
  if (minLen >= 2) {
    let prefixMatches = 0;
    for (let i = 0; i < minLen; i++) {
      if (tokensA[i] === tokensB[i]) prefixMatches++;
      else break;
    }
    if (prefixMatches >= 3) return 0.95;
    if (prefixMatches === minLen && minLen >= 2) return 0.9;
  }

  if (tokensA[0] !== tokensB[0]) return 0;
  const setB = new Set(tokensB);
  let overlap = 0;
  tokensA.forEach(t => { if (setB.has(t)) overlap++; });
  const ratio = overlap / Math.max(tokensA.length, tokensB.length);
  if (overlap >= 3 && ratio >= 0.75) return 0.85;
  return 0;
}

function previewMatchExamRowClient(row, deptCode, yearGroup) {
  const cleanNat = normalizeDigitsClient(row.nationalId || '').replace(/\D/g, '');
  const cleanCode = normalizeDigitsClient(row.studentCode || '').replace(/\s+/g, '').toUpperCase();
  const rawName = String(row.studentName || '').trim();
  const normName = normalizeArabicNameClient(rawName);

  const allStudents = state.students || [];
  const cohortStudents = allStudents.filter(
    s => s.departmentCode === deptCode && Number(s.yearGroup) === Number(yearGroup)
  );

  if (cleanNat.length === 14) {
    const byNat = cohortStudents.find(s => normalizeDigitsClient(s.nationalId) === cleanNat)
      || allStudents.find(s => normalizeDigitsClient(s.nationalId) === cleanNat);
    if (byNat) return { student: byNat, matchedBy: 'nationalId' };
  }

  if (cleanCode.length >= 4) {
    const byCode = cohortStudents.find(s => normalizeDigitsClient(s.studentCode || '').toUpperCase() === cleanCode)
      || allStudents.find(s => normalizeDigitsClient(s.studentCode || '').toUpperCase() === cleanCode);
    if (byCode) return { student: byCode, matchedBy: 'studentCode' };
  }

  if (normName) {
    const exactInCohort = cohortStudents.find(s => normalizeArabicNameClient(s.fullName) === normName);
    if (exactInCohort) return { student: exactInCohort, matchedBy: 'exactName' };

    const exactAny = allStudents.find(s => normalizeArabicNameClient(s.fullName) === normName);
    if (exactAny) return { student: exactAny, matchedBy: 'exactName' };

    let bestStudent = null;
    let bestScore = 0;
    let tieCount = 0;
    for (const s of cohortStudents) {
      const sc = computeArabicNameMatchScoreClient(rawName, s.fullName);
      if (sc > bestScore) {
        bestScore = sc;
        bestStudent = s;
        tieCount = 1;
      } else if (sc === bestScore && sc > 0) {
        tieCount++;
      }
    }
    if (bestStudent && bestScore >= 0.85 && tieCount === 1) {
      return { student: bestStudent, matchedBy: 'fuzzyName' };
    }
  }

  return { student: null, matchedBy: 'unmatched' };
}

function getMatchMethodBadgeHTML(matchedBy) {
  switch (matchedBy) {
    case 'nationalId':
      return `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-[10px]">✅ بالرقم القومي</span>`;
    case 'studentCode':
      return `<span class="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-200 font-bold text-[10px]">✅ بكود الطالب</span>`;
    case 'exactName':
      return `<span class="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200 font-bold text-[10px]">✅ بالاسم تلقائياً</span>`;
    case 'fuzzyName':
      return `<span class="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 border border-purple-200 font-bold text-[10px]">🧠 تطابق اسم ذكي</span>`;
    default:
      return `<span class="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[10px]">⏳ يُربط عند تسجيل الطالب</span>`;
  }
}

function getExamTypeBadgeClass(examType) {
  const t = String(examType || '');
  if (t.includes('فاينل')) return 'bg-rose-100 text-rose-800 border-rose-200';
  if (t.includes('ميدتيرم')) return 'bg-indigo-100 text-indigo-800 border-indigo-200';
  if (t.includes('عملي')) return 'bg-teal-100 text-teal-800 border-teal-200';
  if (t.includes('كويز')) return 'bg-amber-100 text-amber-800 border-amber-200';
  return 'bg-sky-100 text-sky-800 border-sky-200';
}

function computeScorePreviewClient(rawScore, maxScore, passScore) {
  const cleanMax = Number(maxScore) > 0 ? Number(maxScore) : 20;
  const cleanPass = (!isNaN(Number(passScore)) && passScore !== '') ? Number(passScore) : cleanMax * 0.5;
  const rawStr = normalizeDigitsClient(String(rawScore ?? '')).trim();
  const lower = rawStr.toLowerCase();

  if (!rawStr || /^(غائب|غ|غياب|absent|ab|abs|-|—)$/.test(lower)) {
    return { scoreDisplay: (!rawStr || /^(-|—)$/.test(lower)) ? 'غير مرصود' : 'غائب', scoreNumeric: null, percentage: null, status: 'غائب', gradeLetter: 'غائب' };
  }
  const slashMatch = rawStr.match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
  let num = slashMatch ? parseFloat(slashMatch[1]) : parseFloat((rawStr.match(/-?\d+(?:\.\d+)?/) || [])[0]);
  if (isNaN(num)) {
    const isFail = /راسب|ضعيف|fail/i.test(lower);
    return { scoreDisplay: rawStr, scoreNumeric: null, percentage: null, status: isFail ? 'راسب' : 'مرصود', gradeLetter: rawStr };
  }
  const pct = Math.max(0, Math.min(100, Math.round((num / cleanMax) * 1000) / 10));
  const passed = num >= cleanPass;
  let grade = 'راسب (F)';
  if (!passed) grade = 'راسب (F)';
  else if (pct >= 90) grade = 'امتياز (A+)';
  else if (pct >= 85) grade = 'ممتاز (A)';
  else if (pct >= 75) grade = 'جيد جداً (B+)';
  else if (pct >= 65) grade = 'جيد (C+)';
  else grade = 'مقبول (D)';
  return { scoreDisplay: String(num), scoreNumeric: num, percentage: pct, status: passed ? 'ناجح' : 'راسب', gradeLetter: grade };
}

async function fetchExamResultsData(triggerUpdate = false) {
  if (!state.user || state.user.role === 'GUEST') {
    state.examResults = [];
    state.myExamResults = [];
    return;
  }

  state.examResultsLoading = true;
  try {
    if (state.user.role === 'STUDENT') {
      const natId = encodeURIComponent(state.user.data?.nationalId || '');
      const code = encodeURIComponent(state.user.data?.studentCode || '');
      const res = await fetch(`/api/exam-results/my?nationalId=${natId}&studentCode=${code}`);
      if (res.ok) {
        const data = await res.json();
        state.myExamResults = data.results || [];
        state.myExamResultsSummary = data.summary || null;
        state.myExamResultsScope = data.studentScope || null;
      }
    } else if (state.user.role === 'DOCTOR' || state.user.role === 'ADMIN') {
      const res = await fetch('/api/exam-results', {
        headers: getDoctorOrAdminAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        state.examResults = data.results || [];
      }
    }
  } catch (err) {
    console.warn('Exam results fetch warning:', err);
  } finally {
    state.examResultsLoading = false;
    if (triggerUpdate && state.currentRoute === 'results') {
      updateUI();
    }
  }
}

function getExamResultsViewHTML() {
  const role = state.user ? state.user.role : 'GUEST';
  if (role === 'GUEST') {
    return `
      <div class="max-w-2xl mx-auto py-12">
        <div class="bg-white rounded-3xl p-8 border border-slate-200 shadow-lg text-center space-y-4">
          <div class="w-16 h-16 mx-auto rounded-2xl bg-pharaoh-navy text-pharaoh-gold flex items-center justify-center shadow-lg">
            <i data-lucide="lock" class="w-8 h-8"></i>
          </div>
          <h2 class="text-2xl font-black text-pharaoh-navy">نتائج الاختبارات محمية بالخصوصية 🔒</h2>
          <p class="text-sm text-slate-600 leading-relaxed">
            للحفاظ على سرية درجات الطلاب، يجب تسجيل الدخول بحسابك (كطالب بالرقم القومي والكود الجامعي، أو كدكتور/مسؤول نظام) لعرض نتائج فرقتك وقسمك فقط.
          </p>
          <button onclick="navigateTo('auth')" class="px-6 py-3 bg-pharaoh-gold hover:bg-amber-400 text-pharaoh-navyDark font-black text-sm rounded-xl shadow transition">
            تسجيل الدخول الآن
          </button>
        </div>
      </div>
    `;
  }

  if (role === 'STUDENT') {
    return getStudentExamResultsViewHTML();
  }
  return getStaffExamResultsViewHTML();
}

function getStudentExamResultsViewHTML() {
  const student = state.user.data || {};
  const scope = state.myExamResultsScope || student;
  const deptName = getDeptName(scope.departmentCode || student.departmentCode);
  const yearLabel = scope.academicYear || student.academicYear || `الفرقة ${scope.yearGroup || student.yearGroup || ''}`;
  const allMyResults = state.myExamResults || [];
  const summary = state.myExamResultsSummary || {
    totalExams: allMyResults.length,
    gradedCount: allMyResults.filter(r => r.hasMyResult).length,
    passedCount: allMyResults.filter(r => r.myResult && r.myResult.status === 'ناجح').length,
    averagePercentage: null
  };

  const activeType = state.examResultsFilterType || 'ALL';
  const filtered = activeType === 'ALL'
    ? allMyResults
    : allMyResults.filter(r => r.examType === activeType);

  const examTypes = ['ALL', 'ميدتيرم', 'فاينل', 'أعمال سنة', 'عملي', 'كويز'];

  return `
    <div class="space-y-6">
      <!-- Privacy & Scope Hero Banner -->
      <div class="bg-gradient-to-br from-pharaoh-navy via-pharaoh-navyDark to-indigo-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-pharaoh-gold/40 relative overflow-hidden">
        <div class="absolute -left-16 -top-16 w-56 h-56 bg-pharaoh-gold/10 rounded-full blur-3xl pointer-events-none"></div>
        <div class="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div class="space-y-2">
            <div class="flex flex-wrap items-center gap-2">
              <span class="px-3 py-1 rounded-full bg-pharaoh-gold/20 border border-pharaoh-gold/40 text-pharaoh-goldLight text-xs font-black">
                🏆 نتائج الاختبارات الشخصية
              </span>
              <span class="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center gap-1">
                <i data-lucide="shield-check" class="w-3.5 h-3.5"></i>
                <span>خصوصية تامة — درجتك الشخصية فقط</span>
              </span>
            </div>
            <h2 class="text-2xl sm:text-3xl font-black text-white">
              نتائج الطالب: <span class="text-pharaoh-goldLight">${escapeHtmlClient(student.fullName || '')}</span>
            </h2>
            <p class="text-xs sm:text-sm text-slate-300">
              يظهر لك هنا حصراً نتائج اختبارات <strong>${escapeHtmlClient(yearLabel)}</strong> — قسم <strong>${escapeHtmlClient(deptName)} (${escapeHtmlClient(scope.departmentCode || student.departmentCode || '')})</strong> • الكود: <span class="font-mono text-pharaoh-goldLight font-bold">${escapeHtmlClient(student.studentCode || '')}</span>
            </p>
          </div>

          <button onclick="fetchExamResultsData(true)" class="self-start lg:self-center px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs rounded-xl flex items-center gap-2 transition">
            <i data-lucide="refresh-cw" class="w-4 h-4"></i>
            <span>تحديث النتائج</span>
          </button>
        </div>

        <!-- Personal KPI Summary -->
        <div class="relative grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
          <div class="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-3.5 text-center">
            <span class="block text-[11px] text-slate-300">اختبارات فرقتك المعلنة</span>
            <span class="text-2xl font-black text-pharaoh-goldLight">${summary.totalExams}</span>
          </div>
          <div class="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-3.5 text-center">
            <span class="block text-[11px] text-slate-300">نتائجك المرصودة</span>
            <span class="text-2xl font-black text-sky-300">${summary.gradedCount}</span>
          </div>
          <div class="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-3.5 text-center">
            <span class="block text-[11px] text-slate-300">مواد ناجح بها</span>
            <span class="text-2xl font-black text-emerald-300">${summary.passedCount}</span>
          </div>
          <div class="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-3.5 text-center">
            <span class="block text-[11px] text-slate-300">متوسط نسبتك</span>
            <span class="text-2xl font-black text-amber-300">${summary.averagePercentage !== null && summary.averagePercentage !== undefined ? summary.averagePercentage + '%' : '—'}</span>
          </div>
        </div>
      </div>

      <!-- Exam Type Filter Pills -->
      <div class="flex flex-wrap items-center gap-2 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
        <span class="text-xs font-black text-slate-500 px-2">تصفية حسب نوع الاختبار:</span>
        ${examTypes.map(t => {
          const isSelected = activeType === t;
          const label = t === 'ALL' ? 'جميع الاختبارات' : t;
          return `
            <button onclick="state.examResultsFilterType='${t}'; updateUI();" class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${isSelected ? 'bg-pharaoh-navy text-pharaoh-gold shadow' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
              ${label}
            </button>
          `;
        }).join('')}
      </div>

      <!-- Results List -->
      ${state.examResultsLoading ? `
        <div class="bg-white rounded-3xl p-10 text-center border border-slate-200 text-slate-500 font-bold">
          جاري تحميل نتائجك الشخصية...
        </div>
      ` : filtered.length === 0 ? `
        <div class="bg-white rounded-3xl p-10 text-center border border-dashed border-slate-300 space-y-3">
          <div class="w-16 h-16 mx-auto rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
            <i data-lucide="award" class="w-8 h-8"></i>
          </div>
          <h3 class="text-lg font-black text-slate-700">لا توجد نتائج اختبارات معلنة لفرقتك وقسمك حالياً</h3>
          <p class="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            بمجرد قيام أستاذ المادة برفع شيت درجات <strong>${escapeHtmlClient(yearLabel)} — ${escapeHtmlClient(deptName)}</strong>، ستظهر درجتك الخاصة هنا تلقائياً وفوراً.
          </p>
        </div>
      ` : `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          ${filtered.map(item => {
            const r = item.myResult;
            const dateStr = item.publishedAt
              ? new Date(item.publishedAt).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' })
              : '';
            const typeBadge = getExamTypeBadgeClass(item.examType);

            if (!item.hasMyResult || !r) {
              return `
                <div class="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between gap-4">
                  <div class="space-y-2">
                    <div class="flex items-center justify-between gap-2">
                      <span class="px-2.5 py-1 rounded-full text-[11px] font-black border ${typeBadge}">${escapeHtmlClient(item.examType)}</span>
                      <span class="text-[11px] text-slate-400">${dateStr}</span>
                    </div>
                    <h3 class="text-base font-black text-pharaoh-navy">${escapeHtmlClient(item.subjectName)}</h3>
                    <p class="text-xs text-slate-500">${escapeHtmlClient(item.title)} • ${escapeHtmlClient(item.doctorName || '')}</p>
                  </div>
                  <div class="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 flex items-start gap-2.5">
                    <i data-lucide="info" class="w-4 h-4 text-amber-600 shrink-0 mt-0.5"></i>
                    <span>لم يتم العثور على درجة مرصودة لك في هذا الكشف بعد. يرجى مراجعة أستاذ المادة أو التأكد من تطابق اسمك/رقمك القومي.</span>
                  </div>
                </div>
              `;
            }

            const isPassed = r.status === 'ناجح';
            const isAbsent = r.status === 'غائب';
            const statusColor = isPassed
              ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
              : isAbsent
                ? 'bg-slate-200 text-slate-700 border-slate-300'
                : 'bg-rose-100 text-rose-800 border-rose-200';
            const barColor = isPassed
              ? (r.percentage >= 85 ? 'bg-emerald-500' : 'bg-indigo-500')
              : 'bg-rose-500';
            const matchText =
              r.matchedBy === 'nationalId' ? 'تم ربط الدرجة عبر الرقم القومي' :
              r.matchedBy === 'studentCode' ? 'تم ربط الدرجة عبر كود الطالب' :
              'تم ربط الدرجة تلقائياً عبر الاسم';

            return `
              <div class="bg-white rounded-3xl p-5 sm:p-6 border-2 ${isPassed ? 'border-emerald-200/80' : isAbsent ? 'border-slate-200' : 'border-rose-200/80'} shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4">
                <div class="space-y-2">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-2">
                      <span class="px-2.5 py-1 rounded-full text-[11px] font-black border ${typeBadge}">${escapeHtmlClient(item.examType)}</span>
                      <span class="px-2.5 py-1 rounded-full text-[11px] font-black border ${statusColor}">${escapeHtmlClient(r.status)}</span>
                    </div>
                    <span class="text-[11px] text-slate-400 font-semibold">${dateStr}</span>
                  </div>
                  <h3 class="text-lg font-black text-pharaoh-navy">${escapeHtmlClient(item.subjectName)}</h3>
                  <p class="text-xs text-slate-500 font-semibold">${escapeHtmlClient(item.title)} • ${escapeHtmlClient(item.doctorName || '')}</p>
                </div>

                <!-- Score Showcase Box -->
                <div class="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                  <div class="flex items-end justify-between gap-3">
                    <div>
                      <span class="block text-[11px] font-bold text-slate-500">درجتك الشخصية</span>
                      <div class="flex items-baseline gap-1.5 mt-0.5">
                        <span class="text-3xl font-black ${isPassed ? 'text-emerald-700' : isAbsent ? 'text-slate-600' : 'text-rose-700'}">${escapeHtmlClient(r.scoreDisplay)}</span>
                        ${r.scoreNumeric !== null ? `<span class="text-sm font-bold text-slate-400">/ ${r.maxScore}</span>` : ''}
                      </div>
                    </div>
                    <div class="text-left">
                      <span class="inline-block px-3 py-1 rounded-xl bg-pharaoh-navy text-pharaoh-gold font-black text-xs shadow-sm">
                        ${escapeHtmlClient(r.gradeLetter)}
                      </span>
                      ${r.percentage !== null && r.percentage !== undefined ? `
                        <span class="block text-xs font-black text-slate-600 mt-1 text-center">${r.percentage}%</span>
                      ` : ''}
                    </div>
                  </div>

                  ${r.percentage !== null && r.percentage !== undefined ? `
                    <div class="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                      <div class="h-full ${barColor} rounded-full transition-all duration-500" style="width: ${Math.max(4, Math.min(100, r.percentage))}%"></div>
                    </div>
                  ` : ''}

                  <div class="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500 border-t border-slate-200/80">
                    <span class="flex items-center gap-1 text-emerald-700 font-bold">
                      <i data-lucide="lock" class="w-3 h-3"></i>
                      <span>${matchText}</span>
                    </span>
                    <span>النجاح من: ${item.passingScore ?? Math.round((item.maxScore || 20) * 0.5)}</span>
                  </div>
                </div>

                ${(r.notes || item.notes) ? `
                  <div class="text-xs bg-indigo-50/70 border border-indigo-100 text-indigo-900 rounded-xl px-3.5 py-2.5">
                    <strong class="font-black">ملاحظة:</strong> ${escapeHtmlClient(r.notes || item.notes)}
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      `}
    </div>
  `;
}

function getStaffExamResultsViewHTML() {
  const isDoctor = state.user && state.user.role === 'DOCTOR';
  const allSheets = state.examResults || [];

  const fDept = state.examResultsFilterDept || 'ALL';
  const fYear = state.examResultsFilterYear || 'ALL';
  const fType = state.examResultsFilterType || 'ALL';

  const filtered = allSheets.filter(s => {
    if (fDept !== 'ALL' && s.departmentCode !== fDept) return false;
    if (fYear !== 'ALL' && String(s.yearGroup) !== String(fYear)) return false;
    if (fType !== 'ALL' && s.examType !== fType) return false;
    return true;
  });

  const totalStudentsGraded = allSheets.reduce((acc, s) => acc + ((s.stats && s.stats.totalEntries) || (s.entries ? s.entries.length : 0)), 0);

  return `
    <div class="space-y-6">
      <!-- Staff Hero Header -->
      <div class="bg-gradient-to-br from-pharaoh-navy via-pharaoh-navyDark to-indigo-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-pharaoh-gold/40 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div class="space-y-1.5">
          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pharaoh-gold/20 border border-pharaoh-gold/40 text-pharaoh-goldLight text-xs font-black">
            <i data-lucide="award" class="w-3.5 h-3.5"></i>
            <span>إدارة ورفع نتائج الاختبارات (ميدتيرم • فاينل • أعمال سنة)</span>
          </span>
          <h2 class="text-2xl sm:text-3xl font-black text-white">
            رفع كشوف الدرجات والتوزيع التلقائي للطلاب
          </h2>
          <p class="text-xs sm:text-sm text-slate-300 max-w-2xl">
            ارفع شيت إكسيل لكل فرقة وقسم على حدة — يتعرف النظام تلقائياً على كل طالب عبر <strong>الرقم القومي أو الاسم</strong> ويوزع الدرجات بخصوصية تامة بحيث يرى كل طالب درجته فقط.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5 shrink-0">
          <button onclick="openUploadExamResultsModal()" class="px-5 py-3 bg-pharaoh-gold hover:bg-amber-400 text-pharaoh-navyDark font-black text-xs sm:text-sm rounded-xl shadow-lg flex items-center gap-2 transition">
            <i data-lucide="file-spreadsheet" class="w-4 h-4"></i>
            <span>رفع شيت نتائج اختبار (Excel)</span>
          </button>
          <button onclick="downloadExamResultsExcelTemplate()" class="px-4 py-3 bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs sm:text-sm rounded-xl flex items-center gap-2 transition">
            <i data-lucide="download" class="w-4 h-4"></i>
            <span>نموذج إكسيل جاهز</span>
          </button>
        </div>
      </div>

      <!-- Filters & Counters -->
      <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2.5">
          <select onchange="state.examResultsFilterYear=this.value; if(state.examResultsFilterDept!=='ALL'){state.examResultsFilterDept=coerceDepartmentForYearClient(state.examResultsFilterDept, this.value);} updateUI();" class="px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 focus:border-pharaoh-gold focus:outline-none">
            <option value="ALL" ${fYear === 'ALL' ? 'selected' : ''}>جميع الفرق</option>
            <option value="1" ${fYear === '1' ? 'selected' : ''}>الفرقة الأولى</option>
            <option value="2" ${fYear === '2' ? 'selected' : ''}>الفرقة الثانية</option>
            <option value="3" ${fYear === '3' ? 'selected' : ''}>الفرقة الثالثة</option>
            <option value="4" ${fYear === '4' ? 'selected' : ''}>الفرقة الرابعة</option>
          </select>

          <select onchange="state.examResultsFilterDept=this.value; updateUI();" class="px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 focus:border-pharaoh-gold focus:outline-none">
            <option value="ALL" ${fDept === 'ALL' ? 'selected' : ''}>جميع الأقسام المعتمدة</option>
            ${getDepartmentsForYear(fYear === 'ALL' ? null : Number(fYear)).map(d => `
              <option value="${d.code}" ${fDept === d.code ? 'selected' : ''}>${d.name} (${d.code})</option>
            `).join('')}
          </select>

          <select onchange="state.examResultsFilterType=this.value; updateUI();" class="px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 focus:border-pharaoh-gold focus:outline-none">
            <option value="ALL" ${fType === 'ALL' ? 'selected' : ''}>جميع أنواع الاختبارات</option>
            <option value="ميدتيرم" ${fType === 'ميدتيرم' ? 'selected' : ''}>ميدتيرم</option>
            <option value="فاينل" ${fType === 'فاينل' ? 'selected' : ''}>فاينل</option>
            <option value="أعمال سنة" ${fType === 'أعمال سنة' ? 'selected' : ''}>أعمال سنة</option>
            <option value="عملي" ${fType === 'عملي' ? 'selected' : ''}>عملي / شفوي</option>
            <option value="كويز" ${fType === 'كويز' ? 'selected' : ''}>كويز</option>
          </select>
        </div>

        <div class="flex items-center gap-2 text-xs">
          <span class="px-3 py-1.5 rounded-xl bg-pharaoh-navy/10 text-pharaoh-navy font-black">
            ${filtered.length} كشف نتائج
          </span>
          <span class="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
            إجمالي الدرجات المرصودة: ${totalStudentsGraded}
          </span>
        </div>
      </div>

      <!-- Published Result Sheets Grid -->
      ${filtered.length === 0 ? `
        <div class="bg-white rounded-3xl p-10 text-center border border-dashed border-slate-300 space-y-3">
          <div class="w-16 h-16 mx-auto rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center">
            <i data-lucide="file-spreadsheet" class="w-8 h-8"></i>
          </div>
          <h3 class="text-lg font-black text-slate-700">لا توجد كشوف نتائج مرفوعة مطابقة للفلتر</h3>
          <p class="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            اضغط على «رفع شيت نتائج اختبار (Excel)» لرفع درجات الميدتيرم أو الفاينل وتوزيعها تلقائياً على طلاب الفرقة والقسم المحدد.
          </p>
          <button onclick="openUploadExamResultsModal()" class="px-5 py-2.5 bg-pharaoh-navy text-pharaoh-gold font-black text-xs rounded-xl shadow">
            رفع أول شيت نتائج الآن
          </button>
        </div>
      ` : `
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
          ${filtered.map(sheet => {
            const st = sheet.stats || {
              totalEntries: (sheet.entries || []).length,
              matchedCount: 0,
              passedCount: 0,
              failedCount: 0,
              absentCount: 0,
              averageScore: null,
              highestScore: null,
              passRate: 0
            };
            const dateStr = sheet.publishedAt
              ? new Date(sheet.publishedAt).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' })
              : '';
            const typeBadge = getExamTypeBadgeClass(sheet.examType);
            const canDelete = !isDoctor || !sheet.doctorNationalId || (state.user.data && state.user.data.nationalId === sheet.doctorNationalId);

            return `
              <div class="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 hover:border-pharaoh-gold shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4">
                <div class="space-y-2.5">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span class="px-2.5 py-1 rounded-full text-[11px] font-black border ${typeBadge}">${escapeHtmlClient(sheet.examType)}</span>
                      <span class="px-2.5 py-1 rounded-full text-[11px] font-black bg-pharaoh-navy text-pharaoh-gold">${escapeHtmlClient(sheet.departmentCode)} • ${escapeHtmlClient(sheet.academicYear)}</span>
                    </div>
                    <span class="text-[11px] text-slate-400">${dateStr}</span>
                  </div>

                  <div>
                    <h3 class="text-base sm:text-lg font-black text-pharaoh-navy">${escapeHtmlClient(sheet.title)}</h3>
                    <p class="text-xs text-slate-500 mt-0.5">
                      المادة: <strong>${escapeHtmlClient(sheet.subjectName)}</strong> • بواسطة: ${escapeHtmlClient(sheet.doctorName || '')} • النهاية العظمى: <strong>${sheet.maxScore}</strong>
                    </p>
                  </div>

                  <!-- Sheet Analytics Grid -->
                  <div class="grid grid-cols-4 gap-2 pt-1">
                    <div class="bg-slate-50 border border-slate-200 rounded-xl p-2 text-center">
                      <span class="block text-[10px] text-slate-500">الطلاب</span>
                      <span class="text-sm font-black text-slate-800">${st.totalEntries}</span>
                    </div>
                    <div class="bg-emerald-50 border border-emerald-200 rounded-xl p-2 text-center">
                      <span class="block text-[10px] text-emerald-700">مربوط تلقائياً</span>
                      <span class="text-sm font-black text-emerald-800">${st.matchedCount}</span>
                    </div>
                    <div class="bg-indigo-50 border border-indigo-200 rounded-xl p-2 text-center">
                      <span class="block text-[10px] text-indigo-700">نسبة النجاح</span>
                      <span class="text-sm font-black text-indigo-800">${st.passRate}%</span>
                    </div>
                    <div class="bg-amber-50 border border-amber-200 rounded-xl p-2 text-center">
                      <span class="block text-[10px] text-amber-700">المتوسط</span>
                      <span class="text-sm font-black text-amber-800">${st.averageScore !== null ? st.averageScore : '—'}</span>
                    </div>
                  </div>
                </div>

                <div class="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <span class="text-[11px] text-slate-400 truncate max-w-[200px]" title="${escapeHtmlClient(sheet.fileName || '')}">📄 ${escapeHtmlClient(sheet.fileName || '')}</span>
                  <div class="flex items-center gap-2">
                    <button onclick="openViewExamResultSheetModal('${escapeHtmlClient(sheet.id)}')" class="px-3.5 py-2 bg-pharaoh-navy hover:bg-pharaoh-navyLight text-pharaoh-gold font-bold text-xs rounded-xl flex items-center gap-1.5 transition">
                      <i data-lucide="eye" class="w-3.5 h-3.5"></i>
                      <span>عرض الكشف الكامل</span>
                    </button>
                    ${canDelete ? `
                      <button onclick="handleDeleteExamResultSheet('${escapeHtmlClient(sheet.id)}')" class="px-3 py-2 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 font-bold text-xs rounded-xl flex items-center gap-1 transition" title="حذف الكشف بالكامل">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                        <span>حذف</span>
                      </button>
                    ` : ''}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    </div>
  `;
}

function openUploadExamResultsModal() {
  if (!state.user || (state.user.role !== 'DOCTOR' && state.user.role !== 'ADMIN')) {
    showToast('رفع نتائج الاختبارات مخصص لأعضاء هيئة التدريس ومسؤول النظام فقط', 'error');
    return;
  }

  state.examResultsUploadParsedRows = [];
  state.examResultsUploadFileName = '';

  const typeEl = document.getElementById('examResultTypeInput');
  const deptEl = document.getElementById('examResultDeptInput');
  const yearEl = document.getElementById('examResultYearInput');
  const subjEl = document.getElementById('examResultSubjectInput');
  const titleEl = document.getElementById('examResultTitleInput');
  const notesEl = document.getElementById('examResultNotesInput');
  const fileEl = document.getElementById('examResultsExcelFileInput');
  const fileNameLabel = document.getElementById('examResultsSelectedFileName');
  const previewSec = document.getElementById('examResultsPreviewSection');
  const feedbackEl = document.getElementById('examResultsUploadFeedback');
  const confirmBtn = document.getElementById('confirmUploadExamResultsBtn');

  if (typeEl) typeEl.value = 'ميدتيرم';
  handleExamResultTypeChange();

  if (yearEl) yearEl.value = '1';
  syncDepartmentSelectByYear('examResultYearInput', 'examResultDeptInput');
  if (state.user.role === 'DOCTOR' && state.user.data) {
    if (deptEl && state.user.data.departmentCode) {
      deptEl.value = coerceDepartmentForYearClient(state.user.data.departmentCode, 1);
    }
    if (subjEl && state.user.data.subjectName) {
      subjEl.value = state.user.data.subjectName;
    }
  } else {
    if (subjEl) subjEl.value = '';
  }
  if (titleEl) titleEl.value = '';
  if (notesEl) notesEl.value = '';
  if (fileEl) fileEl.value = '';
  if (fileNameLabel) fileNameLabel.innerText = 'الأعمدة المدعومة تلقائياً: الرقم القومي أو الاسم + الدرجة (+ كود الطالب / ملاحظات اختيارياً)';
  if (previewSec) previewSec.classList.add('hidden');
  if (feedbackEl) feedbackEl.classList.add('hidden');
  if (confirmBtn) confirmBtn.disabled = true;

  openModal('uploadExamResultsModal');
}

function handleExamResultTypeChange() {
  const typeVal = document.getElementById('examResultTypeInput')?.value || 'ميدتيرم';
  const maxEl = document.getElementById('examResultMaxScoreInput');
  const passEl = document.getElementById('examResultPassScoreInput');
  if (!maxEl || !passEl) return;

  if (typeVal === 'فاينل') {
    maxEl.value = 100;
    passEl.value = 50;
  } else if (typeVal === 'أعمال سنة') {
    maxEl.value = 30;
    passEl.value = 15;
  } else if (typeVal === 'كويز') {
    maxEl.value = 10;
    passEl.value = 5;
  } else {
    maxEl.value = 20;
    passEl.value = 10;
  }
  refreshExamResultsPreviewMatching();
}

function downloadExamResultsExcelTemplate() {
  const sampleRows = [
    { 'الرقم القومي': '30701010100001', 'اسم الطالب': 'الاسم الرباعي للطالب 1', 'كود الطالب': '', 'الدرجة': 19, 'ملاحظات': '' },
    { 'الرقم القومي': '30702020100002', 'اسم الطالب': 'الاسم الرباعي للطالب 2', 'كود الطالب': '', 'الدرجة': 17.5, 'ملاحظات': '' },
    { 'الرقم القومي': '', 'اسم الطالب': 'الاسم الرباعي للطالب 3', 'كود الطالب': '', 'الدرجة': 16, 'ملاحظات': 'ربط بالاسم' },
    { 'الرقم القومي': '30704150100004', 'اسم الطالب': 'الاسم الرباعي للطالب 4', 'كود الطالب': '', 'الدرجة': 'غائب', 'ملاحظات': 'غياب' }
  ];

  if (window.XLSX) {
    const ws = window.XLSX.utils.json_to_sheet(sampleRows);
    ws['!cols'] = [{ wch: 18 }, { wch: 28 }, { wch: 14 }, { wch: 10 }, { wch: 22 }];
    const wb = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(wb, ws, 'نتائج_الاختبار');
    window.XLSX.writeFile(wb, 'نموذج_شيت_نتائج_الاختبار.xlsx');
    showToast('تم تحميل نموذج شيت نتائج الاختبار بنجاح ✓', 'success');
    return;
  }

  const csv = [
    'الرقم القومي,اسم الطالب,كود الطالب,الدرجة,ملاحظات',
    '30701010100001,الاسم الرباعي للطالب 1,,19,',
    ',الاسم الرباعي للطالب 2,,16,ربط بالاسم'
  ].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'نموذج_شيت_نتائج_الاختبار.csv';
  a.click();
  URL.revokeObjectURL(url);
}

// استخراج صفوف الدرجات بذكاء من مصفوفة إكسيل (يدعم صفوف العناوين العلوية والشيتات بدون عناوين)
function parseExamResultsMatrix(matrix) {
  if (!Array.isArray(matrix) || matrix.length === 0) return [];

  const cleanedRows = matrix
    .map((r, idx) => ({
      rowNumber: idx + 1,
      cells: Array.isArray(r) ? r.map(c => String(c ?? '').trim()) : []
    }))
    .filter(r => r.cells.some(c => c !== ''));

  if (cleanedRows.length === 0) return [];

  const headerKeywords = [
    'الاسم', 'اسم', 'الطالب', 'name', 'student',
    'قومي', 'القومي', 'national', 'nid', 'id',
    'كود', 'الكود', 'جلوس', 'code',
    'الدرجة', 'الدرجه', 'درجة', 'درجه', 'نتيجة', 'النتيجة', 'المجموع', 'مجموع', 'ميدتيرم', 'فاينل', 'score', 'grade', 'mark', 'total', 'degree', 'result'
  ];

  // البحث عن صف العناوين في أول 10 صفوف
  let headerIdx = -1;
  let bestScore = 0;
  for (let i = 0; i < Math.min(10, cleanedRows.length); i++) {
    const cells = cleanedRows[i].cells;
    let hits = 0;
    cells.forEach(cell => {
      const low = cell.toLowerCase();
      if (low && headerKeywords.some(k => low.includes(k))) hits++;
    });
    if (hits >= 2 && hits > bestScore) {
      bestScore = hits;
      headerIdx = i;
    }
  }

  const parsedEntries = [];

  if (headerIdx !== -1) {
    const headers = cleanedRows[headerIdx].cells.map(h => h.toLowerCase());
    const findCol = (patterns) => headers.findIndex(h => h && patterns.some(p => h.includes(p)));

    const natCol = findCol(['قومي', 'القومي', 'national', 'nid', 'ssn']);
    const codeCol = findCol(['كود', 'الكود', 'جلوس', 'code', 'seat']);
    const nameCol = findCol(['الاسم', 'اسم الطالب', 'اسم', 'الطالب', 'name', 'student']);
    const scoreCol = findCol(['الدرجة', 'الدرجه', 'درجة', 'درجه', 'النتيجة', 'نتيجة', 'المجموع', 'مجموع', 'ميدتيرم', 'فاينل', 'score', 'mark', 'degree', 'total', 'result', 'grade']);
    const gradeCol = findCol(['التقدير', 'تقدير', 'rating', 'letter']);
    const statusCol = findCol(['الحالة', 'حالة', 'status']);
    const notesCol = findCol(['ملاحظات', 'ملاحظة', 'notes', 'note']);

    for (let i = headerIdx + 1; i < cleanedRows.length; i++) {
      const { rowNumber, cells } = cleanedRows[i];
      const studentName = nameCol >= 0 ? (cells[nameCol] || '') : '';
      const nationalId = natCol >= 0 ? normalizeDigitsClient(cells[natCol] || '').replace(/\D/g, '') : '';
      const studentCode = codeCol >= 0 ? normalizeDigitsClient(cells[codeCol] || '').trim() : '';
      let score = scoreCol >= 0 ? (cells[scoreCol] ?? '') : '';

      // إذا لم يوجد عمود درجة واضح نبحث عن أول خانة رقمية صغيرة في الصف ليست رقماً قومياً ولا مسلسلاً
      if (scoreCol < 0) {
        for (let c = cells.length - 1; c >= 0; c--) {
          if (c === natCol || c === nameCol || c === codeCol) continue;
          const val = normalizeDigitsClient(cells[c] || '').trim();
          if (val && (/^\d{1,3}(?:\.\d+)?$/.test(val) || /^(غائب|غ|absent)$/i.test(val))) {
            score = val;
            break;
          }
        }
      }

      if (!studentName && !nationalId && !studentCode) continue;
      parsedEntries.push({
        rowNumber,
        studentName,
        nationalId,
        studentCode,
        score,
        gradeLetter: (gradeCol >= 0 && gradeCol !== scoreCol) ? (cells[gradeCol] || '') : '',
        status: statusCol >= 0 ? (cells[statusCol] || '') : '',
        notes: notesCol >= 0 ? (cells[notesCol] || '') : ''
      });
    }
  } else {
    // شيت بدون صف عناوين: استنتاج الأعمدة تلقائياً (الرقم القومي 14 رقماً، الاسم العربي، الدرجة)
    cleanedRows.forEach(({ rowNumber, cells }) => {
      let nationalId = '';
      let studentName = '';
      let studentCode = '';
      let score = '';

      cells.forEach((rawCell, idx) => {
        const cleanNum = normalizeDigitsClient(rawCell).replace(/\D/g, '');
        if (!nationalId && cleanNum.length === 14 && (cleanNum.startsWith('2') || cleanNum.startsWith('3'))) {
          nationalId = cleanNum;
        } else if (!studentCode && /^(MIS|CS|BA)-?\d-?\d+/i.test(rawCell)) {
          studentCode = rawCell.toUpperCase();
        } else if (!studentName && /[\u0600-\u06FF]{2,}\s+[\u0600-\u06FF]{2,}/.test(rawCell)) {
          studentName = rawCell;
        } else if (idx > 0 && (/^\d{1,3}(?:\.\d+)?$/.test(normalizeDigitsClient(rawCell)) || /^(غائب|غ|absent)$/i.test(rawCell))) {
          score = rawCell;
        }
      });

      if (studentName || nationalId || studentCode) {
        parsedEntries.push({ rowNumber, studentName, nationalId, studentCode, score, gradeLetter: '', status: '', notes: '' });
      }
    });
  }

  return parsedEntries;
}

function handleExamResultsFileSelect(input) {
  const file = input.files && input.files[0];
  if (!file) return;

  state.examResultsUploadFileName = file.name;
  const label = document.getElementById('examResultsSelectedFileName');
  if (label) label.innerText = `📄 الملف المختار: ${file.name} (${(file.size / 1024).toFixed(1)} KB)`;

  const isCsv = file.name.toLowerCase().endsWith('.csv');
  const reader = new FileReader();

  reader.onload = (e) => {
    try {
      let matrix = [];
      if (isCsv) {
        const text = e.target.result || '';
        const lines = text.split(/\r?\n/).filter(l => l.trim());
        matrix = lines.map(line => line.split(/[,;\t]/).map(c => c.replace(/^"|"$/g, '').trim()));
      } else if (window.XLSX) {
        const data = new Uint8Array(e.target.result);
        const workbook = window.XLSX.read(data, { type: 'array' });
        // قراءة أول ورقة غير فارغة في الملف مع معالجة الصيغة العلمية للأرقام القومية
        for (const sheetName of workbook.SheetNames) {
          const sheet = workbook.Sheets[sheetName];
          const m = sheetToCleanMatrix(sheet);
          if (m && m.some(r => Array.isArray(r) && r.some(c => String(c || '').trim() !== ''))) {
            matrix = m;
            break;
          }
        }
      } else {
        showToast('مكتبة قراءة الإكسيل غير محملة — استخدم ملف CSV أو أعد تحميل الصفحة', 'error');
        return;
      }

      const entries = parseExamResultsMatrix(matrix);
      if (entries.length === 0) {
        showToast('لم يتم العثور على صفوف درجات صالحة! تأكد من وجود عمود الاسم أو الرقم القومي وعمود الدرجة', 'error');
        state.examResultsUploadParsedRows = [];
        const previewSec = document.getElementById('examResultsPreviewSection');
        if (previewSec) previewSec.classList.add('hidden');
        const confirmBtn = document.getElementById('confirmUploadExamResultsBtn');
        if (confirmBtn) confirmBtn.disabled = true;
        return;
      }

      state.examResultsUploadParsedRows = entries;

      // محاولة ذكية لاستنتاج الفرقة والقسم المعتمد من اسم الملف إن أمكن
      const deptEl = document.getElementById('examResultDeptInput');
      const yearEl = document.getElementById('examResultYearInput');
      if (typeof detectAcademicYearFromText === 'function' && yearEl) {
        const guessedYear = detectAcademicYearFromText(file.name);
        if (guessedYear) {
          yearEl.value = String(guessedYear);
          syncDepartmentSelectByYear('examResultYearInput', 'examResultDeptInput');
        }
      }
      if (typeof detectDepartmentFromText === 'function' && deptEl) {
        const curYr = parseInt(yearEl?.value || '1', 10) || 1;
        const guessedDept = detectDepartmentFromText(file.name, curYr);
        if (guessedDept) deptEl.value = guessedDept;
      }

      refreshExamResultsPreviewMatching();
      showToast(`تم تحليل الشيت بنجاح (${entries.length} طالب) — راجع المعاينة ثم اضغط نشر ✓`, 'success');
    } catch (err) {
      console.error('Exam results excel parse error:', err);
      showToast('تعذر قراءة ملف الإكسيل — تأكد أنه ملف .xlsx أو .csv سليم', 'error');
    } finally {
      // تصفير قيمة حقل الملف حتى يُسمح بإعادة اختيار نفس الملف المعدل فوراً
      if (input) input.value = '';
    }
  };
  reader.onerror = () => {
    showToast('تعذر قراءة الملف المختار — تأكد أنه غير مقفل أو تالف', 'error');
    if (input) input.value = '';
  };

  if (isCsv) reader.readAsText(file, 'UTF-8');
  else reader.readAsArrayBuffer(file);
}

function refreshExamResultsPreviewMatching() {
  const rows = state.examResultsUploadParsedRows || [];
  const previewSec = document.getElementById('examResultsPreviewSection');
  const confirmBtn = document.getElementById('confirmUploadExamResultsBtn');
  if (rows.length === 0) {
    if (previewSec) previewSec.classList.add('hidden');
    if (confirmBtn) confirmBtn.disabled = true;
    return;
  }

  const deptCode = document.getElementById('examResultDeptInput')?.value || 'MIS';
  const yearGroup = parseInt(document.getElementById('examResultYearInput')?.value || '2', 10);
  const maxScore = parseFloat(document.getElementById('examResultMaxScoreInput')?.value || '20') || 20;
  const passScore = document.getElementById('examResultPassScoreInput')?.value;

  let matchedCount = 0;
  let passedCount = 0;
  let numericSum = 0;
  let numericCount = 0;

  const previewHtml = rows.slice(0, 50).map((row, idx) => {
    const matchInfo = previewMatchExamRowClient(row, deptCode, yearGroup);
    const sc = computeScorePreviewClient(row.score, maxScore, passScore);
    const displayName = row.studentName || (matchInfo.student ? matchInfo.student.fullName : '—');
    const displayNat = row.nationalId || (matchInfo.student ? matchInfo.student.nationalId : '—');

    return `
      <tr class="hover:bg-slate-50">
        <td class="p-2.5 text-slate-400 font-mono">${idx + 1}</td>
        <td class="p-2.5 font-bold text-slate-800">
          ${escapeHtmlClient(displayName)}
          ${matchInfo.student && row.studentName && normalizeArabicNameClient(row.studentName) !== normalizeArabicNameClient(matchInfo.student.fullName)
            ? `<span class="block text-[10px] text-indigo-600">← رُبط مع: ${escapeHtmlClient(matchInfo.student.fullName)}</span>` : ''}
        </td>
        <td class="p-2.5 font-mono text-slate-600" dir="ltr">${escapeHtmlClient(displayNat)}</td>
        <td class="p-2.5 text-center font-black ${sc.status === 'ناجح' ? 'text-emerald-700' : sc.status === 'غائب' ? 'text-slate-500' : 'text-rose-600'}">
          ${escapeHtmlClient(sc.scoreDisplay)}${sc.scoreNumeric !== null ? ` / ${maxScore}` : ''}
        </td>
        <td class="p-2.5 text-center">
          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${sc.status === 'ناجح' ? 'bg-emerald-100 text-emerald-800' : sc.status === 'غائب' ? 'bg-slate-200 text-slate-700' : 'bg-rose-100 text-rose-800'}">
            ${escapeHtmlClient(sc.gradeLetter)}
          </span>
        </td>
        <td class="p-2.5">${getMatchMethodBadgeHTML(matchInfo.matchedBy)}</td>
      </tr>
    `;
  }).join('');

  // حساب الإحصائيات على كافة الصفوف
  rows.forEach(row => {
    const m = previewMatchExamRowClient(row, deptCode, yearGroup);
    if (m.matchedBy !== 'unmatched') matchedCount++;
    const sc = computeScorePreviewClient(row.score, maxScore, passScore);
    if (sc.status === 'ناجح') passedCount++;
    if (typeof sc.scoreNumeric === 'number' && !isNaN(sc.scoreNumeric)) {
      numericSum += sc.scoreNumeric;
      numericCount++;
    }
  });

  const avg = numericCount > 0 ? (numericSum / numericCount).toFixed(1) : '—';

  const statsEl = document.getElementById('examResultsPreviewStats');
  if (statsEl) {
    statsEl.innerHTML = `
      <div class="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-center">
        <span class="block text-[10px] text-slate-500">إجمالي الصفوف</span>
        <span class="text-base font-black text-pharaoh-navy">${rows.length}</span>
      </div>
      <div class="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 text-center">
        <span class="block text-[10px] text-emerald-700">تم ربطهم بالنظام تلقائياً</span>
        <span class="text-base font-black text-emerald-700">${matchedCount} / ${rows.length}</span>
      </div>
      <div class="bg-indigo-50 border border-indigo-200 rounded-xl p-2.5 text-center">
        <span class="block text-[10px] text-indigo-700">عدد الناجحين</span>
        <span class="text-base font-black text-indigo-700">${passedCount}</span>
      </div>
      <div class="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-center">
        <span class="block text-[10px] text-amber-700">متوسط الدرجات</span>
        <span class="text-base font-black text-amber-800">${avg}</span>
      </div>
    `;
  }

  const badgeEl = document.getElementById('examResultsPreviewBadge');
  if (badgeEl) {
    badgeEl.innerText = `${deptCode} • الفرقة ${yearGroup} (${rows.length} طالب)`;
  }

  const tbody = document.getElementById('examResultsPreviewTableBody');
  if (tbody) tbody.innerHTML = previewHtml;

  if (previewSec) previewSec.classList.remove('hidden');
  if (confirmBtn) confirmBtn.disabled = false;
  if (window.lucide) window.lucide.createIcons();
}

async function confirmUploadExamResults() {
  if (!state.user || (state.user.role !== 'DOCTOR' && state.user.role !== 'ADMIN')) {
    showToast('هذه الصلاحية مخصصة للدكاترة ومسؤول النظام فقط', 'error');
    return;
  }

  const entries = state.examResultsUploadParsedRows || [];
  if (entries.length === 0) {
    showToast('يرجى اختيار شيت إكسيل يحتوي على درجات الطلاب أولاً', 'error');
    return;
  }

  const examType = document.getElementById('examResultTypeInput')?.value || 'ميدتيرم';
  const departmentCode = document.getElementById('examResultDeptInput')?.value || 'MIS';
  const yearGroup = parseInt(document.getElementById('examResultYearInput')?.value || '2', 10);
  const subjectName = (document.getElementById('examResultSubjectInput')?.value || '').trim();
  const maxScore = parseFloat(document.getElementById('examResultMaxScoreInput')?.value || '20') || 20;
  const passingScore = document.getElementById('examResultPassScoreInput')?.value;
  const title = (document.getElementById('examResultTitleInput')?.value || '').trim();
  const notes = (document.getElementById('examResultNotesInput')?.value || '').trim();

  if (!subjectName) {
    showToast('يرجى إدخال اسم المادة الدراسية قبل النشر', 'error');
    document.getElementById('examResultSubjectInput')?.focus();
    return;
  }

  const btn = document.getElementById('confirmUploadExamResultsBtn');
  const feedbackEl = document.getElementById('examResultsUploadFeedback');
  btn.disabled = true;
  btn.innerText = 'جاري تحليل وحفظ النتائج وتوزيعها سحابياً...';

  try {
    const res = await fetch('/api/exam-results/upload', {
      method: 'POST',
      headers: getDoctorOrAdminAuthHeaders(),
      body: JSON.stringify({
        title,
        examType,
        subjectName,
        departmentCode,
        yearGroup,
        maxScore,
        passingScore,
        fileName: state.examResultsUploadFileName || 'نتائج_اختبار.xlsx',
        notes,
        entries
      })
    });

    const data = await safeParseFetchJson(res);
    if (res.ok && data.success) {
      showToast(data.message || 'تم رفع وتوزيع النتائج بنجاح ✓', 'success');
      await fetchExamResultsData(false);
      await fetchHealthAndStats();

      if (feedbackEl) {
        const st = data.result?.stats || {};
        const diff = data.diff || null;
        feedbackEl.className = 'rounded-2xl p-4 border border-emerald-300 bg-emerald-50 text-emerald-950 text-xs space-y-2';
        feedbackEl.innerHTML = `
          <p class="font-black text-sm text-emerald-900">${data.isUpdate ? '🔄 تم تحديث كشف النتائج الأصلي وحفظ التعديلات سحابياً بنجاح!' : '✅ تم نشر وتوزيع النتائج وحفظها سحابياً بنجاح!'}</p>
          ${data.isUpdate && diff ? `<p class="font-bold text-sky-900 bg-sky-50 border border-sky-200 rounded-xl p-2">ملخص التحديث: ${diff.added} طالب جديد • ${diff.updated} درجة تم تعديلها • ${diff.unchanged} درجة مطابقة بدون تغيير</p>` : ''}
          <p>
            تم رصد <strong>${st.totalEntries || entries.length}</strong> درجة لطلاب <strong>${escapeHtmlClient(data.result?.academicYear || '')} • ${escapeHtmlClient(departmentCode)}</strong>
            (تم ربط <strong>${st.matchedCount || 0}</strong> طالب تلقائياً عبر الرقم القومي/الاسم).
            الآن عند دخول أي طالب من هذه الفرقة والقسم ستظهر له <strong>درجته الشخصية فقط</strong>.
          </p>
        `;
        feedbackEl.classList.remove('hidden');
      }

      if (state.currentRoute === 'results') {
        updateUI();
      }
      setTimeout(() => {
        closeModal('uploadExamResultsModal');
        if (state.currentRoute !== 'results') {
          navigateTo('results');
        } else {
          updateUI();
        }
      }, 1200);
    } else {
      showToast(data.error || 'تعذر نشر النتائج', 'error');
      if (feedbackEl) {
        feedbackEl.className = 'rounded-2xl p-4 border border-rose-300 bg-rose-50 text-rose-900 text-xs font-bold';
        feedbackEl.innerText = data.error || 'فشل رفع شيت النتائج';
        feedbackEl.classList.remove('hidden');
      }
    }
  } catch (err) {
    showToast(err.message || 'حدث خطأ في الاتصال بالسيرفر أثناء رفع النتائج', 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i data-lucide="send" class="w-4 h-4"></i><span>نشر وتوزيع الدرجات على الطلاب سحابياً</span>';
    if (window.lucide) window.lucide.createIcons();
  }
}

function openViewExamResultSheetModal(sheetId) {
  state.activeViewExamSheetId = sheetId;
  state.activeViewExamSheetSearch = '';
  renderViewExamResultSheetBody();
  openModal('viewExamResultSheetModal');
}

function renderViewExamResultSheetBody() {
  const sheet = (state.examResults || []).find(s => String(s.id) === String(state.activeViewExamSheetId));
  if (!sheet) return;

  const titleEl = document.getElementById('viewExamSheetTitle');
  const subEl = document.getElementById('viewExamSheetSubtitle');
  const bodyEl = document.getElementById('viewExamSheetBody');
  if (!bodyEl) return;

  if (titleEl) titleEl.innerText = `${sheet.title} (${sheet.examType})`;
  if (subEl) subEl.innerText = `${sheet.subjectName} • ${getDeptName(sheet.departmentCode)} (${sheet.departmentCode}) — ${sheet.academicYear} • النهاية العظمى: ${sheet.maxScore}`;

  const q = normalizeArabicNameClient(state.activeViewExamSheetSearch || '');
  const entries = sheet.entries || [];
  const filteredEntries = q
    ? entries.filter(e =>
        normalizeArabicNameClient(e.studentName || '').includes(q) ||
        normalizeDigitsClient(e.studentNationalId || '').includes(q) ||
        String(e.studentCode || '').toLowerCase().includes(q)
      )
    : entries;

  const st = sheet.stats || {};

  bodyEl.innerHTML = `
    <div class="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
      <div class="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-center">
        <span class="block text-[10px] text-slate-500">إجمالي الطلاب</span>
        <span class="text-base font-black text-pharaoh-navy">${st.totalEntries ?? entries.length}</span>
      </div>
      <div class="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 text-center">
        <span class="block text-[10px] text-emerald-700">ناجح</span>
        <span class="text-base font-black text-emerald-700">${st.passedCount ?? 0}</span>
      </div>
      <div class="bg-rose-50 border border-rose-200 rounded-xl p-2.5 text-center">
        <span class="block text-[10px] text-rose-700">راسب</span>
        <span class="text-base font-black text-rose-700">${st.failedCount ?? 0}</span>
      </div>
      <div class="bg-slate-100 border border-slate-200 rounded-xl p-2.5 text-center">
        <span class="block text-[10px] text-slate-600">غائب</span>
        <span class="text-base font-black text-slate-700">${st.absentCount ?? 0}</span>
      </div>
      <div class="bg-indigo-50 border border-indigo-200 rounded-xl p-2.5 text-center">
        <span class="block text-[10px] text-indigo-700">أعلى درجة</span>
        <span class="text-base font-black text-indigo-800">${st.highestScore !== null && st.highestScore !== undefined ? st.highestScore : '—'}</span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <input
        type="text"
        value="${escapeHtmlClient(state.activeViewExamSheetSearch || '')}"
        oninput="state.activeViewExamSheetSearch=this.value; renderViewExamResultSheetBody();"
        placeholder="ابحث باسم الطالب أو الرقم القومي أو الكود داخل الكشف..."
        class="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold focus:border-pharaoh-gold focus:outline-none"
      >
    </div>

    <div class="overflow-x-auto max-h-96 border border-slate-200 rounded-2xl">
      <table class="w-full text-right text-xs">
        <thead class="bg-pharaoh-navy text-pharaoh-goldLight sticky top-0">
          <tr>
            <th class="p-2.5">#</th>
            <th class="p-2.5">اسم الطالب</th>
            <th class="p-2.5">الرقم القومي</th>
            <th class="p-2.5">الكود</th>
            <th class="p-2.5 text-center">الدرجة</th>
            <th class="p-2.5 text-center">التقدير</th>
            <th class="p-2.5">حالة الربط</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 bg-white">
          ${filteredEntries.map((e, idx) => `
            <tr class="hover:bg-slate-50">
              <td class="p-2.5 text-slate-400 font-mono">${idx + 1}</td>
              <td class="p-2.5 font-bold text-slate-800">${escapeHtmlClient(e.studentName || '')}</td>
              <td class="p-2.5 font-mono text-slate-600" dir="ltr">${escapeHtmlClient(e.studentNationalId || '—')}</td>
              <td class="p-2.5 font-mono text-slate-600">${escapeHtmlClient(e.studentCode || '—')}</td>
              <td class="p-2.5 text-center font-black ${e.status === 'ناجح' ? 'text-emerald-700' : e.status === 'غائب' ? 'text-slate-500' : 'text-rose-600'}">
                ${escapeHtmlClient(e.scoreDisplay)}${e.scoreNumeric !== null ? ` / ${e.maxScore}` : ''}
              </td>
              <td class="p-2.5 text-center">
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${e.status === 'ناجح' ? 'bg-emerald-100 text-emerald-800' : e.status === 'غائب' ? 'bg-slate-200 text-slate-700' : 'bg-rose-100 text-rose-800'}">
                  ${escapeHtmlClient(e.gradeLetter || e.status)}
                </span>
              </td>
              <td class="p-2.5">${getMatchMethodBadgeHTML(e.matchedBy)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
  if (window.lucide) window.lucide.createIcons();
}

async function handleDeleteExamResultSheet(sheetId) {
  const sheet = (state.examResults || []).find(s => String(s.id) === String(sheetId));
  const title = sheet ? sheet.title : 'هذا الكشف';
  if (!confirm(`⚠️ هل أنت متأكد من حذف كشف النتائج (${title}) بالكامل وجميع درجاته؟`)) return;

  try {
    const res = await fetch(`/api/exam-results/${encodeURIComponent(sheetId)}`, {
      method: 'DELETE',
      headers: getDoctorOrAdminAuthHeaders()
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast(data.message || 'تم حذف كشف النتائج بنجاح', 'success');
      await fetchExamResultsData(false);
      await fetchHealthAndStats();
      updateUI();
    } else {
      showToast(data.error || 'تعذر حذف كشف النتائج', 'error');
    }
  } catch (err) {
    showToast('حدث خطأ في الاتصال بالخادم أثناء الحذف', 'error');
  }
}

// ========================================================
// 📚 نظام رفع وربط إكسيل المواد المسجلة للطلبة (Bulk Registered Courses Import)
// ========================================================

function extractCourseRegistrationRowsFromObjects(rawRows, startRowOffset = 2) {
  const parsed = [];
  let lastIdentifier = null;

  (rawRows || []).forEach((rawRow, idx) => {
    const keys = Object.keys(rawRow || {});
    const pick = (patterns, excludeSubstrings = []) => {
      for (const p of patterns) {
        for (const k of keys) {
          const lk = String(k).trim().toLowerCase();
          if (excludeSubstrings.some(ex => lk.includes(ex))) continue;
          if (lk === p || lk.includes(p)) {
            const val = rawRow[k];
            if (val !== undefined && val !== null && String(val).trim() !== '') {
              return String(val).trim();
            }
          }
        }
      }
      return '';
    };

    let studentCode = cleanExcelNumericIdentifierClient(
      pick(
        ['كود الطالب', 'الكود الجامعي', 'رقم الطالب', 'رقم القيد', 'studentcode', 'student_code', 'student_id', 'الكود', 'كود', 'code'],
        ['مادة', 'مقرر', 'course', 'subject', 'national', 'قومي', 'department', 'dept']
      )
    ).replace(/\s+/g, '').toUpperCase();

    let nationalId = cleanExcelNumericIdentifierClient(
      pick(['الرقم القومي', 'رقم قومي', 'nationalid', 'national_id', 'nid', 'قومي'])
    ).replace(/[\s\-_]/g, '');

    let studentName = pick(
      ['اسم الطالب', 'الاسم الرباعي', 'الاسم', 'studentname', 'student_name', 'fullname', 'full_name', 'name'],
      ['مادة', 'مقرر', 'course', 'subject']
    );

    // 1. حالة وجود عمود مادة مفرد (نظام الصفوف المتكررة أو الخلايا المدمجة لأي عدد من المواد لكل طالب)
    const singleCourseName = pick(['اسم المادة', 'المادة المسجلة', 'المادة', 'المقرر', 'coursename', 'course_name', 'subjectname', 'subject_name', 'subject', 'course']);
    const singleCourseCode = normalizeDigitsClient(
      pick(['كود المادة', 'كود المقرر', 'coursecode', 'course_code', 'subjectcode', 'subject_code'])
    ).replace(/\s+/g, '').toUpperCase();
    const hoursRaw = normalizeDigitsClient(pick(['الساعات', 'عدد الساعات', 'الساعات المعتمدة', 'credithours', 'credit_hours', 'hours']));

    // 2. حالة وجود أعمدة مواد متعددة أفقياً (مادة 1، مادة 2، ... أو عمود "المواد")
    const collectedCourses = [];
    keys.forEach(k => {
      const lk = normalizeDigitsClient(String(k)).trim().toLowerCase();
      const val = rawRow[k];
      if (val === undefined || val === null || String(val).trim() === '') return;
      if (
        /^(المواد|المواد المسجلة|المقررات|مقررات الطالب|registered_courses|courses)$/.test(lk) ||
        /^(?:ال)?(?:مادة|ماده|مقرر|course|subject)[\s_\-]*\d+$/i.test(lk)
      ) {
        String(val)
          .split(/[,،;|/\n]+/)
          .map(s => s.trim())
          .filter(Boolean)
          .forEach(cName => {
            collectedCourses.push({ name: cName, code: '', creditHours: Number(hoursRaw) || 3 });
          });
      }
    });

    if (collectedCourses.length === 0 && (singleCourseName || singleCourseCode)) {
      String(singleCourseName || singleCourseCode)
        .split(/[,،;|/\n]+/)
        .map(s => s.trim())
        .filter(Boolean)
        .forEach(cName => {
          collectedCourses.push({
            name: cName,
            code: collectedCourses.length === 0 ? singleCourseCode : '',
            creditHours: Number(hoursRaw) || 3
          });
        });
    }

    // إذا كان الصف يحتوي على مادة مسجلة لكن خلية كود/اسم الطالب فارغة (بسبب دمج الخلايا في الإكسيل)، نكمل تلقائياً بآخر طالب فوقه
    if (studentCode || nationalId || studentName) {
      lastIdentifier = { studentCode, nationalId, studentName };
    } else if (collectedCourses.length > 0 && lastIdentifier) {
      studentCode = lastIdentifier.studentCode;
      nationalId = lastIdentifier.nationalId;
      studentName = lastIdentifier.studentName;
    }

    if ((studentCode || nationalId || studentName) && collectedCourses.length > 0) {
      parsed.push({
        rowNumber: idx + startRowOffset,
        studentCode,
        nationalId,
        studentName,
        courses: collectedCourses
      });
    }
  });
  return parsed;
}

function findLocalStudentMatchForCoursePreview(identifier) {
  const students = state.students || [];
  const rawCode = cleanExcelNumericIdentifierClient(identifier.studentCode || '').replace(/\s+/g, '').toUpperCase();
  const rawNid = cleanExcelNumericIdentifierClient(identifier.nationalId || '').replace(/\D/g, '');
  const rawName = String(identifier.studentName || '').trim();

  if (rawNid && rawNid.length === 14) {
    const byNid = students.find(s => cleanExcelNumericIdentifierClient(s.nationalId) === rawNid);
    if (byNid) return byNid;
  }
  if (rawCode) {
    const exact = students.find(s => cleanExcelNumericIdentifierClient(s.studentCode || '').replace(/\s+/g, '').toUpperCase() === rawCode);
    if (exact) return exact;

    const tailMatches = students.filter(s => {
      const sc = cleanExcelNumericIdentifierClient(s.studentCode || '').replace(/\s+/g, '').toUpperCase();
      if (sc.endsWith(rawCode)) return true;
      const scTail = sc.match(/(\d+)$/);
      const rawTail = rawCode.match(/(\d+)$/);
      return scTail && rawTail && Number(scTail[1]) === Number(rawTail[1]) && rawTail[1].length >= 2;
    });
    if (tailMatches.length === 1) return tailMatches[0];
    if (tailMatches.length > 1 && rawName) {
      const refined = tailMatches.find(s => computeArabicNameMatchScoreClient(rawName, s.fullName) >= 0.85);
      if (refined) return refined;
    }
  }
  if (rawName) {
    let best = null;
    let bestScore = 0;
    students.forEach(s => {
      const score = computeArabicNameMatchScoreClient(rawName, s.fullName);
      if (score > bestScore) { bestScore = score; best = s; }
    });
    if (best && bestScore >= 0.85) return best;
  }
  return null;
}

function openBulkCoursesModal() {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('هذه الصلاحية مخصصة لمسؤول النظام فقط', 'error');
    return;
  }
  resetBulkCoursesModal();
  openModal('adminBulkImportCoursesModal');
}

function resetBulkCoursesModal() {
  state.bulkCoursesImportRows = [];
  state.bulkCoursesGroupedPreview = [];
  state.bulkCoursesFileName = '';
  state.bulkCoursesUploadedCompleted = false;
  const inp = document.getElementById('bulkCoursesFileInput');
  if (inp) inp.value = '';
  const nameEl = document.getElementById('bulkCoursesSelectedFileName');
  if (nameEl) nameEl.innerText = 'الأعمدة المدعومة: الكود / الرقم القومي / الاسم + اسم المادة (أو كود المادة)';
  const prev = document.getElementById('bulkCoursesPreviewSection');
  if (prev) prev.classList.add('hidden');
  const tbody = document.getElementById('bulkCoursesPreviewTableBody');
  if (tbody) tbody.innerHTML = '';
  const resBox = document.getElementById('bulkCoursesResultBox');
  if (resBox) { resBox.classList.add('hidden'); resBox.innerHTML = ''; }
  const btn = document.getElementById('bulkCoursesConfirmBtn');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i data-lucide="check-circle" class="w-4 h-4"></i><span>حفظ واعتماد المواد للطلبة</span>';
  }
}

function downloadCourseRegistrationsTemplate() {
  const rows = [
    { 'كود الطالب': '20260001', 'الرقم القومي': '', 'اسم الطالب': 'اسم الطالب الأول', 'اسم المادة': 'نظم معلومات الأعمال', 'كود المادة': 'MIS-101', 'الساعات': 3 },
    { 'كود الطالب': '20260001', 'الرقم القومي': '', 'اسم الطالب': 'اسم الطالب الأول', 'اسم المادة': 'مبادئ إدارة الأعمال', 'كود المادة': 'BA-102', 'الساعات': 3 },
    { 'كود الطالب': '20260002', 'الرقم القومي': '', 'اسم الطالب': 'اسم الطالب الثاني', 'اسم المادة': 'مقدمة في علوم الحاسب', 'كود المادة': 'CS-101', 'الساعات': 3 }
  ];

  if (window.XLSX) {
    const ws = window.XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [{ wch: 16 }, { wch: 18 }, { wch: 26 }, { wch: 28 }, { wch: 14 }, { wch: 10 }];
    const wb = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(wb, ws, 'المواد المسجلة للطلبة');
    window.XLSX.writeFile(wb, 'نموذج_المواد_المسجلة_للطلبة_معاهد_الفراعنة_العليا.xlsx');
    showToast('تم تحميل نموذج إكسيل المواد المسجلة (.xlsx)', 'success');
  } else {
    const headers = Object.keys(rows[0]);
    const csvLines = [
      headers.join(','),
      ...rows.map(r => headers.map(h => `"${String(r[h] || '').replace(/"/g, '""')}"`).join(','))
    ];
    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'نموذج_المواد_المسجلة_للطلبة.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('تم تحميل نموذج CSV للمواد المسجلة', 'success');
  }
}

function readSingleCourseRegistrationsFile(file) {
  return new Promise((resolve, reject) => {
    const isCsv = file.name.toLowerCase().endsWith('.csv');
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`تعذر قراءة الملف ${file.name}`));
    reader.onload = (e) => {
      try {
        let extractedRows = [];
        if (window.XLSX) {
          const workbook = isCsv
            ? window.XLSX.read(e.target.result, { type: 'string', raw: true })
            : window.XLSX.read(new Uint8Array(e.target.result), { type: 'array' });

          workbook.SheetNames.forEach(sheetName => {
            const sheet = workbook.Sheets[sheetName];
            if (!sheet) return;
            const matrix = sheetToCleanMatrix(sheet);
            const cleanMatrix = (matrix || []).filter(r => Array.isArray(r) && r.some(c => String(c ?? '').trim() !== ''));
            if (cleanMatrix.length === 0) return;

            const { rawRows, startRowOffset } = parseMatrixSheetToObjects(matrix);
            let sheetCourseRows = extractCourseRegistrationRowsFromObjects(rawRows, startRowOffset);

            // دعم حالة شيت مواد مسجلة بدون عناوين أعمدة: عمود الكود/الرقم القومي + عمود اسم المادة
            if (sheetCourseRows.length === 0) {
              const sample = cleanMatrix.slice(0, 25);
              const colCount = Math.max(...sample.map(r => r.length));
              let nidCol = -1, codeCol = -1, courseCol = -1;
              for (let c = 0; c < colCount; c++) {
                let nidHits = 0, codeHits = 0, textHits = 0;
                sample.forEach(r => {
                  const v = String(r[c] ?? '').trim();
                  if (!v) return;
                  const d = cleanExcelNumericIdentifierClient(v).replace(/[\s\-_]/g, '');
                  if (/^[23]\d{13}$/.test(d)) nidHits++;
                  else if (/^(MIS|CS|BA|GEN|THM|TS|HM|TBA|HOT|TG)[\-_]?\d/i.test(v) || /^\d{1,10}$/.test(d)) codeHits++;
                  else if (/[\u0600-\u06FFa-zA-Z]{2,}/.test(v)) textHits++;
                });
                if (nidHits > 0 && nidCol === -1) nidCol = c;
                else if (codeHits > 0 && codeCol === -1) codeCol = c;
                else if (textHits > 0 && courseCol === -1) courseCol = c;
              }
              if ((nidCol >= 0 || codeCol >= 0) && courseCol >= 0) {
                sheetCourseRows = cleanMatrix.map((row, idx) => ({
                  rowNumber: idx + 1,
                  studentCode: codeCol >= 0 ? cleanExcelNumericIdentifierClient(row[codeCol] || '').replace(/\s+/g, '').toUpperCase() : '',
                  nationalId: nidCol >= 0 ? cleanExcelNumericIdentifierClient(row[nidCol] || '').replace(/\D/g, '') : '',
                  studentName: '',
                  courses: String(row[courseCol] || '').trim()
                    ? [{ name: String(row[courseCol]).trim(), code: '', creditHours: 3 }]
                    : []
                })).filter(r => r.courses.length > 0 && (r.studentCode || r.nationalId));
              }
            }

            extractedRows.push(...sheetCourseRows);
          });
        } else if (isCsv) {
          const rawJson = parseSimpleCsvFallback(e.target.result);
          extractedRows = extractCourseRegistrationRowsFromObjects(rawJson, 2);
        }
        resolve(extractedRows);
      } catch (err) {
        reject(err);
      }
    };
    if (isCsv) reader.readAsText(file, 'UTF-8');
    else reader.readAsArrayBuffer(file);
  });
}

async function handleBulkCoursesFileSelect(event) {
  const files = Array.from((event.target && event.target.files) || []);
  if (files.length === 0) return;

  const resBox = document.getElementById('bulkCoursesResultBox');
  if (resBox) resBox.classList.add('hidden');

  try {
    const newExtractedRows = [];
    for (const file of files) {
      const rows = await readSingleCourseRegistrationsFile(file);
      rows.forEach(r => { r._sourceFileName = file.name; });
      newExtractedRows.push(...rows);
    }

    if (newExtractedRows.length === 0) {
      showToast('لم يتم العثور على أعمدة صالحة للمواد المسجلة (الكود/الرقم القومي + اسم المادة)', 'error');
      return;
    }

    const shouldAppend =
      Array.isArray(state.bulkCoursesImportRows) &&
      state.bulkCoursesImportRows.length > 0 &&
      !state.bulkCoursesUploadedCompleted;

    const incomingNamesLower = new Set(files.map(f => String(f.name || '').trim().toLowerCase()));
    let replacedSameCourseFile = false;

    let extractedRows = newExtractedRows;
    if (shouldAppend) {
      const keptRows = state.bulkCoursesImportRows.filter(r => {
        const sf = String(r._sourceFileName || '').trim().toLowerCase();
        if (sf && incomingNamesLower.has(sf)) {
          replacedSameCourseFile = true;
          return false;
        }
        return true;
      });
      extractedRows = [...keptRows, ...newExtractedRows];
      const uniqueNames = Array.from(new Set(extractedRows.map(r => r._sourceFileName).filter(Boolean)));
      state.bulkCoursesFileName = uniqueNames.length > 0 ? uniqueNames.join(' + ') : files.map(f => f.name).join(' + ');
    } else {
      state.bulkCoursesFileName = files.map(f => f.name).join(' + ');
      state.bulkCoursesUploadedCompleted = false;
    }

    const nameEl = document.getElementById('bulkCoursesSelectedFileName');
    if (nameEl) nameEl.innerText = `الملفات المختارة: ${state.bulkCoursesFileName}`;

    // تجميع الصفوف حسب الطالب للعرض الواضح في المعاينة
    const groupedMap = new Map();
    extractedRows.forEach(r => {
      const key = (r.nationalId && r.nationalId.length === 14)
        ? `NID:${r.nationalId}`
        : r.studentCode
          ? `CODE:${r.studentCode}`
          : `NAME:${normalizeArabicNameClient(r.studentName)}`;
      if (!groupedMap.has(key)) {
        const matchedStudent = findLocalStudentMatchForCoursePreview(r);
        groupedMap.set(key, {
          identifierCode: r.studentCode || r.nationalId || r.studentName,
          studentCode: r.studentCode,
          nationalId: r.nationalId,
          studentName: r.studentName,
          matchedStudent,
          courses: []
        });
      }
      const grp = groupedMap.get(key);
      r.courses.forEach(c => {
        if (!grp.courses.some(x => normalizeArabicNameClient(x.name) === normalizeArabicNameClient(c.name) && x.code === c.code)) {
          grp.courses.push(c);
        }
      });
    });

    const grouped = Array.from(groupedMap.values());
    state.bulkCoursesImportRows = extractedRows;
    state.bulkCoursesGroupedPreview = grouped;

    const matchedStudentsCount = grouped.filter(g => g.matchedStudent).length;
    const totalCoursesLinks = grouped.reduce((s, g) => s + g.courses.length, 0);

    const summaryEl = document.getElementById('bulkCoursesSummaryText');
    if (summaryEl) {
      summaryEl.innerText = `إجمالي السطور: ${extractedRows.length} • عدد الطلاب المجمعين: ${grouped.length} (مطابق: ${matchedStudentsCount} / غير مطابق: ${grouped.length - matchedStudentsCount}) • إجمالي ربط المواد: ${totalCoursesLinks}`;
    }

    const tbody = document.getElementById('bulkCoursesPreviewTableBody');
    if (tbody) {
      tbody.innerHTML = grouped.slice(0, 120).map((g, idx) => `
        <tr class="hover:bg-slate-50">
          <td class="p-2.5 font-mono text-slate-400">${idx + 1}</td>
          <td class="p-2.5 font-bold ${g.matchedStudent ? 'text-slate-900' : 'text-amber-700'}">
            ${g.matchedStudent ? escapeHtmlClient(g.matchedStudent.fullName) : escapeHtmlClient(g.studentName || 'طالب غير مطابق محلياً')}
          </td>
          <td class="p-2.5 font-mono text-pharaoh-navy font-bold">
            ${escapeHtmlClient(g.matchedStudent ? g.matchedStudent.studentCode : (g.studentCode || g.nationalId || '—'))}
          </td>
          <td class="p-2.5 text-center font-black text-indigo-700">${g.courses.length}</td>
          <td class="p-2.5">
            <div class="flex flex-wrap gap-1 max-w-md">
              ${g.courses.map(c => `<span class="px-2 py-0.5 bg-indigo-50 text-indigo-900 border border-indigo-200 rounded-md text-[10px] font-bold">${escapeHtmlClient(c.name || c.code)}</span>`).join('')}
            </div>
          </td>
          <td class="p-2.5">
            ${g.matchedStudent
              ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">مطابق ✓</span>`
              : `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]">سيتم التحقق بالسيرفر</span>`}
          </td>
        </tr>
      `).join('');
    }

    const prevSec = document.getElementById('bulkCoursesPreviewSection');
    if (prevSec) prevSec.classList.remove('hidden');
    const btn = document.getElementById('bulkCoursesConfirmBtn');
    if (btn) btn.disabled = false;

    showToast(
      replacedSameCourseFile
        ? `تم تحديث معاينة نفس ملف المواد المسجلة (${totalCoursesLinks} مادة لـ ${grouped.length} طالب) ✓`
        : shouldAppend
          ? `تم دمج الشيت الجديد مع الشيت السابق (${totalCoursesLinks} مادة لـ ${grouped.length} طالب) ✓`
          : `تم تحليل الشيت وتجميع ${totalCoursesLinks} مادة لـ ${grouped.length} طالب بنجاح ✓`,
      'success'
    );
    if (window.lucide) window.lucide.createIcons();
  } catch (err) {
    console.error('Bulk courses parse error:', err);
    showToast('تعذر قراءة ملف المواد المسجلة، تأكد من سلامة الملف', 'error');
  } finally {
    if (event.target) event.target.value = '';
  }
}

async function confirmBulkCoursesUpload() {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('هذه الصلاحية مخصصة لمسؤول النظام فقط', 'error');
    return;
  }
  const rows = state.bulkCoursesImportRows || [];
  if (rows.length === 0) {
    showToast('يرجى اختيار شيت إكسيل المواد المسجلة أولاً', 'error');
    return;
  }

  const mode = document.getElementById('bulkCoursesImportMode')?.value || 'merge';
  const btn = document.getElementById('bulkCoursesConfirmBtn');
  const resBox = document.getElementById('bulkCoursesResultBox');
  if (btn) {
    btn.disabled = true;
    btn.innerText = 'جاري فحص وربط وتحديث المواد للطلبة...';
  }

  const CHUNK_SIZE = 800;
  const agg = { matched: 0, added: 0, updated: 0, unchanged: 0, createdCourses: 0, unmatched: [] };

  try {
    for (let offset = 0; offset < rows.length; offset += CHUNK_SIZE) {
      const chunk = rows.slice(offset, offset + CHUNK_SIZE);
      const processedSoFar = Math.min(rows.length, offset + chunk.length);
      if (btn) btn.innerText = `جاري ربط وتحديث المواد... (${processedSoFar} / ${rows.length})`;

      const res = await fetch('/api/courses/registrations/bulk', {
        method: 'POST',
        headers: getAdminAuthHeaders(),
        body: JSON.stringify({
          rows: chunk,
          mode,
          fileName: state.bulkCoursesFileName || 'المواد_المسجلة_للطلبة.xlsx',
          isLastChunk: offset + CHUNK_SIZE >= rows.length
        })
      });
      const data = await safeParseFetchJson(res);
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'تعذر حفظ المواد المسجلة');
      }

      const s = data.summary || {};
      agg.matched += Number(s.matchedStudents || 0);
      agg.added += Number(s.addedStudents || 0);
      agg.updated += Number(s.updatedStudents || 0);
      agg.unchanged += Number(s.unchangedStudents || 0);
      agg.createdCourses += Number(s.createdCourses || 0);
      if (Array.isArray(data.unmatched)) agg.unmatched.push(...data.unmatched);
    }

    state.bulkCoursesUploadedCompleted = true;
    const summaryMsg = (agg.added === 0 && agg.updated === 0 && agg.unchanged > 0)
      ? `جميع المواد المسجلة في الشيت مطابقة تماماً للبيانات المحفوظة (${agg.unchanged} طالب بدون تغييرات) ✓`
      : `تمت معالجة وتحديث المواد المسجلة بنجاح: ${agg.added} جديد • ${agg.updated} محدث • ${agg.unchanged} مطابق${agg.createdCourses ? ` • ${agg.createdCourses} مادة جديدة` : ''} ✓`;
    showToast(summaryMsg, 'success');
    await fetchAllInitialData();
    updateUI();

    if (resBox) {
      resBox.className = 'rounded-2xl p-4 border border-emerald-300 bg-emerald-50 text-emerald-950 text-xs space-y-2';
      resBox.innerHTML = `
        <p class="font-black text-sm text-emerald-900">✅ ${escapeHtmlClient(summaryMsg)}</p>
        <div class="grid grid-cols-3 gap-2 pt-1">
          <div class="bg-white p-2 rounded-xl border border-emerald-200 text-center">
            <span class="block text-[10px] text-slate-500">جديد</span>
            <span class="text-base font-black text-emerald-600">${agg.added}</span>
          </div>
          <div class="bg-white p-2 rounded-xl border border-sky-200 text-center">
            <span class="block text-[10px] text-slate-500">تم تحديثه</span>
            <span class="text-base font-black text-sky-600">${agg.updated}</span>
          </div>
          <div class="bg-white p-2 rounded-xl border border-slate-200 text-center">
            <span class="block text-[10px] text-slate-500">مطابق بدون تغيير</span>
            <span class="text-base font-black text-slate-600">${agg.unchanged}</span>
          </div>
        </div>
        ${agg.unmatched.length > 0 ? `
          <div class="bg-white rounded-xl p-2.5 border border-amber-200 max-h-28 overflow-y-auto text-[11px] text-amber-800">
            <p class="font-bold mb-1">صفوف لم يُعثر على طالب مطابق لها (${agg.unmatched.length}):</p>
            ${agg.unmatched.slice(0, 15).map(u => `<p>• صف ${u.row} (${escapeHtmlClient(u.identifier)}): ${escapeHtmlClient(u.reason)}</p>`).join('')}
          </div>
        ` : ''}
      `;
      resBox.classList.remove('hidden');
    }
  } catch (err) {
    showToast(err.message || 'حدث خطأ أثناء الاتصال بالسيرفر', 'error');
    if (resBox) {
      resBox.className = 'rounded-2xl p-4 border border-rose-300 bg-rose-50 text-rose-900 text-xs font-bold';
      resBox.innerText = err.message || 'فشل استيراد المواد المسجلة';
      resBox.classList.remove('hidden');
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i data-lucide="check-circle" class="w-4 h-4"></i><span>حفظ واعتماد المواد للطلبة</span>';
      if (window.lucide) window.lucide.createIcons();
    }
  }
}

async function importEmbeddedCoursesFromStudentWorkbook() {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('هذه الصلاحية مخصصة لمسؤول النظام فقط', 'error');
    return;
  }
  const rows = state.bulkEmbeddedCoursesRows || [];
  if (rows.length === 0) {
    showToast('لا توجد مواد مدمجة في هذا الشيت', 'info');
    return;
  }
  try {
    showToast('جاري ربط وتحديث المواد المسجلة المكتشفة بالطلبة...', 'info');
    const CHUNK_SIZE = 800;
    let added = 0, updated = 0, unchanged = 0;
    for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
      const chunk = rows.slice(i, i + CHUNK_SIZE);
      const res = await fetch('/api/courses/registrations/bulk', {
        method: 'POST',
        headers: getAdminAuthHeaders(),
        body: JSON.stringify({
          rows: chunk,
          mode: 'merge',
          fileName: state.bulkImportFileName || 'شيت_طلاب.xlsx',
          isLastChunk: i + CHUNK_SIZE >= rows.length
        })
      });
      const data = await safeParseFetchJson(res);
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'تعذر ربط المواد المسجلة');
      }
      if (data.summary) {
        added += Number(data.summary.addedStudents || 0);
        updated += Number(data.summary.updatedStudents || 0);
        unchanged += Number(data.summary.unchangedStudents || 0);
      }
    }
    showToast(`تمت معالجة المواد المسجلة المدمجة بنجاح (${added} جديد • ${updated} محدث • ${unchanged} مطابق) ✓`, 'success');
    await fetchAllInitialData();
    updateUI();
  } catch (err) {
    showToast(err.message || 'خطأ أثناء ربط المواد المسجلة', 'error');
  }
}

// ========================================================
// 🔒 ملاحظة أمنية: أزيل نظام التحكم عن بُعد في ترخيص وإيقاف الموقع نهائياً بطلب مالك المنظومة.
// الدوال التالية قشرية فقط للحفاظ على توافق النداءات القديمة، ولا تفعل شيئاً.
// ========================================================

function initDevControlTriggers() {
  // لا يوجد أي اختصارات أو مشغلات للوحة المطور — أزيلت اللوحة نهائياً
}

function handleDevSecretTap() {
  // لا شيء — أزيلت لوحة المطور السرية
}

function startLicenseStatusWatchdog() {
  // لا مراقبة لحالة إيقاف — النظام يعمل دائماً
}

function applyLicenseOverlayUI(license) {
  // الحالة دائماً ACTIVE وأي غطاء إيقاف يبقى مخفياً
  state.license = { status: 'ACTIVE', message: '', contactInfo: '', updatedAt: null };
  const overlay = document.getElementById('systemSuspendedOverlay');
  if (overlay) overlay.classList.add('hidden');
  document.body.classList.remove('overflow-hidden');
}

async function fetchSystemLicenseStatus(forceFresh = false, showFeedback = false) {
  applyLicenseOverlayUI(null);
  return state.license;
}

function syncDevControlPanelFields() {
  // لا لوحة مطور
}

function openDevControlModal() {
  // لا لوحة مطور
}

function closeDevControlModal() {
  const modal = document.getElementById('devControlModal');
  if (modal) modal.classList.add('hidden');
}

function logoutDevControl() {
  closeDevControlModal();
}

async function handleDevControlVerify(e) {
  if (e) e.preventDefault();
  closeDevControlModal();
}

async function setSystemLicenseStatus(targetStatus) {
  // لا يمكن تغيير حالة النظام — تعمل دائماً
}


/**
 * الطالب: تأكيد التسجيل بعد اختيار الفصل الدراسي والعام الدراسي
 */
async function handleStudentConfirmRegistration() {
  if (!state.user || state.user.role !== 'STUDENT') return;
  const semester = (document.getElementById('regSemesterSelect') || {}).value || state.regSemester || 'first';
  const academicYear = (document.getElementById('regAcademicYearSelect') || {}).value || state.regAcademicYear || '2026/2027';
  const semLabel = semester === 'second' ? 'الفصل الدراسي الثاني' : 'الفصل الدراسي الأول';
  if (!confirm(`تأكيد تسجيل المواد للـ${semLabel} - العام الدراسي ${academicYear}؟ لا يمكن إزالة مقررات بعد التأكيد.`)) return;
  try {
    const res = await fetch('/api/courses/my-registration/confirm', {
      method: 'POST',
      headers: { ...getCallerAuthHeaders(true) },
      body: JSON.stringify({ semester, academicYear })
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast(data.message || 'تم تأكيد التسجيل بنجاح', 'success');
      state.regSemester = semester;
      state.regAcademicYear = academicYear;
      await fetchCourseRegistrationData();
      updateUI();
    } else {
      showToast(data.error || 'تعذر تأكيد التسجيل', 'error');
    }
  } catch (e) {
    showToast('خطأ أثناء تأكيد التسجيل', 'error');
  }
}

/**
 * الطالب: إزالة مقرر مستورد من كشف المواد (قبل التأكيد)
 */
async function handleStudentRemoveCourse(courseId, courseName) {
  if (!state.user || state.user.role !== 'STUDENT') return;
  if (!confirm(`هل تريد إزالة المقرر (${courseName}) من كشفك؟`)) return;
  try {
    const res = await fetch(`/api/courses/my-registration/course/${encodeURIComponent(courseId)}`, {
      method: 'DELETE',
      headers: { ...getCallerAuthHeaders(true) }
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast(data.message || 'تمت إزالة المقرر', 'info');
      await fetchCourseRegistrationData();
      updateUI();
    } else {
      showToast(data.error || 'تعذر إزالة المقرر', 'error');
    }
  } catch (e) {
    showToast('خطأ أثناء إزالة المقرر', 'error');
  }
}


/**
 * تعديل بيانات الطالب (الأدمن فقط): الاسم، الرقم القومي، الكود، الفرقة، الشعبة، الهاتف، ولي الأمر
 */
function openEditStudentModal(targetId) {
  if (!state.user || state.user.role !== 'ADMIN') {
    showToast('هذه الصلاحية مخصصة لمسؤول النظام فقط', 'error');
    return;
  }
  const std = (state.students || []).find(s => String(s.id) === String(targetId) || s.studentCode === targetId || s.nationalId === targetId);
  if (!std) { showToast('الطالب غير موجود', 'error'); return; }
  const old = document.getElementById('editStudentModal');
  if (old) old.remove();
  const yg = Number(std.yearGroup) || 1;
  const e = escapeHtmlClient;
  const wrap = document.createElement('div');
  wrap.id = 'editStudentModal';
  wrap.className = 'fixed inset-0 z-[120] bg-black/60 flex items-center justify-center p-4';
  wrap.innerHTML = `
    <div class="bg-white rounded-3xl shadow-2xl w-full max-w-xl max-h-[92vh] overflow-y-auto p-6 space-y-4" dir="rtl">
      <div class="flex items-center justify-between">
        <h3 class="text-lg font-black text-pharaoh-navy">تعديل بيانات الطالب</h3>
        <button type="button" onclick="closeEditStudentModal()" class="text-slate-400 hover:text-rose-600 text-2xl leading-none">&times;</button>
      </div>
      <input type="hidden" id="editStdTargetId" value="${e(String(targetId))}">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <label class="sm:col-span-2 space-y-1"><span class="font-bold text-slate-600">الاسم الكامل</span>
          <input id="editStdFullName" value="${e(std.fullName || '')}" class="w-full px-3 py-2.5 rounded-xl border border-slate-300"></label>
        <label class="space-y-1"><span class="font-bold text-slate-600">الرقم القومي</span>
          <input id="editStdNationalId" value="${e(std.nationalId || '')}" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono"></label>
        <label class="space-y-1"><span class="font-bold text-slate-600">كود الطالب</span>
          <input id="editStdCode" value="${e(std.studentCode || '')}" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono"></label>
        <label class="space-y-1"><span class="font-bold text-slate-600">الفرقة</span>
          <select id="editStdYear" onchange="syncDepartmentSelectByYear('editStdYear', 'editStdDept')" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white">
            ${[1,2,3,4].map(n => `<option value="${n}" ${n === yg ? 'selected' : ''}>${YEAR_LABELS_MAP[n]}</option>`).join('')}
          </select></label>
        <label class="space-y-1"><span class="font-bold text-slate-600">الشعبة</span>
          <select id="editStdDept" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white">
            ${getDepartmentsForYear(yg).map(d => `<option value="${d.code}" ${d.code === std.departmentCode ? 'selected' : ''}>${d.name} (${d.code})</option>`).join('')}
          </select></label>
        <label class="space-y-1"><span class="font-bold text-slate-600">الهاتف</span>
          <input id="editStdPhone" value="${e(std.phone || '')}" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono"></label>
        <label class="space-y-1"><span class="font-bold text-slate-600">اسم ولي الأمر</span>
          <input id="editStdParentName" value="${e(std.parentName || '')}" class="w-full px-3 py-2.5 rounded-xl border border-slate-300"></label>
        <label class="space-y-1 sm:col-span-2"><span class="font-bold text-slate-600">هاتف ولي الأمر</span>
          <input id="editStdParentPhone" value="${e(std.parentPhone || '')}" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono"></label>
      </div>
      <div class="flex gap-2 pt-2">
        <button type="button" id="editStdSaveBtn" onclick="submitEditStudent()" class="flex-1 py-2.5 bg-pharaoh-navy text-pharaoh-gold font-black text-sm rounded-xl">حفظ التعديلات</button>
        <button type="button" onclick="closeEditStudentModal()" class="px-5 py-2.5 bg-slate-100 text-slate-700 font-bold text-sm rounded-xl">إلغاء</button>
      </div>
    </div>`;
  document.body.appendChild(wrap);
  if (window.lucide) window.lucide.createIcons();
}

function closeEditStudentModal() {
  const m = document.getElementById('editStudentModal');
  if (m) m.remove();
}

async function submitEditStudent() {
  const id = document.getElementById('editStdTargetId').value;
  const v = (i) => document.getElementById(i).value;
  const btn = document.getElementById('editStdSaveBtn');
  btn.disabled = true;
  try {
    const res = await fetch(`/api/students/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: getAdminAuthHeaders(),
      body: JSON.stringify({
        fullName: v('editStdFullName'),
        nationalId: normalizeDigitsClient(v('editStdNationalId')).replace(/\s+/g, ''),
        studentCode: normalizeDigitsClient(v('editStdCode')).replace(/\s+/g, '').toUpperCase(),
        yearGroup: Number(v('editStdYear')),
        departmentCode: v('editStdDept'),
        phone: normalizeDigitsClient(v('editStdPhone')),
        parentName: v('editStdParentName'),
        parentPhone: normalizeDigitsClient(v('editStdParentPhone'))
      })
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast(data.message || 'تم حفظ التعديلات', 'success');
      closeEditStudentModal();
      await fetchAllInitialData();
      updateUI();
    } else {
      showToast(data.error || 'تعذر حفظ التعديلات', 'error');
    }
  } catch (err) {
    showToast('خطأ في الاتصال بالخادم', 'error');
  } finally {
    btn.disabled = false;
  }
}
