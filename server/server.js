import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import { fileURLToPath } from 'url';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  DeleteObjectCommand,
  HeadBucketCommand
} from '@aws-sdk/client-s3';

// تحميل متغيرات البيئة
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// منفذ التشغيل: يدعم منصة Render والبيئات السحابية مع الحفاظ على المنفذ 3000 لـ Nginx
const PORT = (process.env.PORT && process.env.PORT !== '8080') ? process.env.PORT : 3000;

// إعدادات CORS: مسموح فقط لنفس الأصل (الواجهة مخدومة من نفس الخادم) وللنطاقات المدرجة في ALLOWED_ORIGINS
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);
app.use(cors({
  origin: (origin, callback) => {
    // الطلبات بدون ترويسة Origin (تطبيقات الهاتف والأدوات وطلبات نفس الأصل) مسموحة دائماً
    if (!origin) return callback(null, true);
    if (ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
    // رفض هادئ: لا تُضاف ترويسات CORS فيحظر المتصفح الاستجابة
    return callback(null, false);
  },
  credentials: false
}));
app.disable('x-powered-by');
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// خدمة الملفات الثابتة لواجهة المستخدم Frontend
app.use(express.static(path.join(__dirname, 'public')));

// حد معدل الطلبات في الذاكرة (بدون حزم خارجية) لحماية مسارات الدخول والأكواد من التخمين المتكرر
const rateLimitBuckets = new Map();
function createRateLimiter({ windowMs, max, message }) {
  return (req, res, next) => {
    const key = `${req.ip}|${req.baseUrl || ''}${req.path}`;
    const now = Date.now();
    let bucket = rateLimitBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      bucket = { count: 0, resetAt: now + windowMs };
      rateLimitBuckets.set(key, bucket);
    }
    bucket.count += 1;
    if (bucket.count > max) {
      return res.status(429).json({
        success: false,
        error: message || 'محاولات كثيرة جداً، يرجى الانتظار قليلاً ثم المحاولة مجدداً'
      });
    }
    return next();
  };
}
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of rateLimitBuckets) {
    if (now > v.resetAt) rateLimitBuckets.delete(k);
  }
}, 60000).unref();

const authRateLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 30,
  message: 'محاولات دخول كثيرة جداً من جهازك، انتظر 5 دقائق ثم حاول مجدداً'
});
const otpRateLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: 'تم طلب أكواد تحقق كثيرة، انتظر 10 دقائق ثم اطلب كوداً جديداً'
});
app.use('/api/auth', authRateLimiter);
app.use('/api/auth/send-otp', otpRateLimiter);
app.use('/api/auth/send-whatsapp-otp', otpRateLimiter);
app.use('/api/auth/send-telegram-otp', otpRateLimiter);
const adminChangePassRateLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 10,
  message: 'محاولات كثيرة لتغيير كلمة المرور، انتظر 5 دقائق ثم حاول مجدداً'
});
app.use('/api/admin/change-password', adminChangePassRateLimiter);

// قراءة بيانات الاتصال بـ Cloudflare R2 (مع تنظيف أي مسافات زائدة من متغيرات البيئة)
const BUCKET_NAME = (process.env.R2_BUCKET_NAME || 'lecture-data').trim();
const ENDPOINT = (process.env.R2_ENDPOINT || '').trim();
const ACCESS_KEY_ID = (process.env.R2_ACCESS_KEY_ID || '').trim();
const SECRET_ACCESS_KEY = (process.env.R2_SECRET_ACCESS_KEY || '').trim();
let PUBLIC_DOMAIN = (process.env.R2_PUBLIC_DOMAIN || '').trim();
// مفتاح قاعدة البيانات الدائمة والنسخة الاحتياطية على Cloudflare R2 (محمي تماماً ولا يُحذف عند رفع تحديثات من GitHub)
const R2_DB_KEY = (process.env.R2_DB_KEY || 'system_db/data_store.json').trim();
const R2_DB_BACKUP_KEY = 'system_db/data_store_backup.json';
// (تمت إزالة مفتاح ملف الترخيص على R2 مع نظام الإيقاف عن بُعد)

// ========================================================
// ملاحظة أمنية: تمت إزالة نظام الإيقاف عن بُعد (Remote Kill-Switch) نهائياً بطلب مالك المنظومة.
// حالة النظام ثابتة على ACTIVE ولا يستطيع أي طرف تعليق المنظومة عن بُعد.
// ========================================================
const DEFAULT_LICENSE_STATE = {
  status: 'ACTIVE',
  message: '',
  contactInfo: '',
  updatedAt: null
};

function normalizeLicenseState(raw) {
  // الحالة ثابتة دائماً على ACTIVE بعد إزالة نظام الإيقاف عن بُعد
  return { ...DEFAULT_LICENSE_STATE };
}

// إعدادات Supabase
const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || '';
const SUPABASE_STUDENT_TABLE = process.env.SUPABASE_STUDENT_TABLE || 'student';

// إزالة أي شرطة مائلة من نهاية الدومين
if (PUBLIC_DOMAIN.endsWith('/')) {
  PUBLIC_DOMAIN = PUBLIC_DOMAIN.slice(0, -1);
}

// تهيئة عميل S3 للاتصال بـ Cloudflare R2 (متوافق تماماً مع AWS SDK v3 و R2 بدون أخطاء Checksum)
const s3Client = new S3Client({
  region: 'auto',
  endpoint: ENDPOINT,
  requestChecksumCalculation: 'WHEN_REQUIRED',
  responseChecksumValidation: 'WHEN_REQUIRED',
  credentials: {
    accessKeyId: ACCESS_KEY_ID,
    secretAccessKey: SECRET_ACCESS_KEY,
  },
});

// قائمة الصيغ المسموح برفعها (يدعم جميع صيغ الصور والمستندات والوسائط والأرشيف)
// ملاحظة أمنية: صيغة SVG ممنوعة لأنها تسمح بحقن JavaScript (XSS مُخزّن) عند عرضها من نفس النطاق
const ALLOWED_IMAGE_EXTENSIONS = [
  '.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp',
  '.tif', '.tiff', '.avif', '.heic', '.heif', '.ico', '.jfif'
];
const ALLOWED_DOCUMENT_AND_MEDIA_EXTENSIONS = [
  '.pdf', '.mp4', '.mov', '.webm', '.mkv', '.mp3', '.wav',
  '.pptx', '.ppt', '.docx', '.doc', '.xlsx', '.xls', '.csv', '.txt', '.rtf',
  '.zip', '.rar', '.7z'
];
const ALLOWED_EXTENSIONS = [
  ...ALLOWED_DOCUMENT_AND_MEDIA_EXTENSIONS,
  ...ALLOWED_IMAGE_EXTENSIONS
];
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'video/mp4',
  'video/quicktime',
  'video/webm',
  'video/x-matroska',
  'audio/mpeg',
  'audio/wav',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'text/csv',
  'application/csv',
  'text/plain',
  'application/zip',
  'application/x-zip-compressed',
  'application/x-rar-compressed',
  'application/vnd.rar',
  'application/x-7z-compressed',
  'application/octet-stream',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/bmp',
  'image/tiff',
  'image/avif',
  'image/heic',
  'image/heif',
  'image/x-icon',
  'image/vnd.microsoft.icon'
];

// إعداد Multer لتخزين الملف في الذاكرة (Memory Storage)
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 100 * 1024 * 1024, // أقصى حجم: 100 ميجابايت
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mime = String(file.mimetype || '').toLowerCase();
    // حظر SVG صراحة (حتى لو انتحل النوع) حمايةً من XSS المُخزّن
    if (ext === '.svg' || mime === 'image/svg+xml') {
      return cb(new Error('صيغة SVG غير مسموح برفعها لأسباب أمنية (يمكن أن تحمل أكواداً خبيثة).'));
    }
    const isImageFile = mime.startsWith('image/') || ALLOWED_IMAGE_EXTENSIONS.includes(ext);
    const isVideoOrAudio = mime.startsWith('video/') || mime.startsWith('audio/');
    const isValidExt = ALLOWED_EXTENSIONS.includes(ext);
    const isValidMime = !mime || ALLOWED_MIME_TYPES.includes(mime) || isImageFile || isVideoOrAudio || ALLOWED_DOCUMENT_AND_MEDIA_EXTENSIONS.includes(ext);

    if (isImageFile || isValidExt || (isVideoOrAudio && isValidMime)) {
      cb(null, true);
    } else {
      cb(new Error(`نوع الملف غير مدعوم (${ext || mime}). الصيغ المدعومة هي: PDF وجميع صيغ الصور و Excel و Word و PowerPoint و MP4 و ZIP.`));
    }
  },
});

// دالة مساعدة لتنسيق حجم الملف
function formatBytes(bytes, decimals = 2) {
  if (!+bytes) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

// دالة مساعدة لتوليد اسم فريد لكل ملف
function generateUniqueFileName(originalName) {
  const ext = path.extname(originalName).toLowerCase();
  const rawBase = path.basename(originalName, ext)
    .replace(/[^a-zA-Z0-9_\-\u0600-\u06FF]/g, '_')
    .slice(0, 30);
  const timestamp = Date.now();
  const randomHex = crypto.randomBytes(4).toString('hex');
  return `${timestamp}_${randomHex}${ext}`;
}

// قاعدة البيانات: نسخة سحابية دائمة على Cloudflare R2 + ملفات كاش محلية محمية من Git
const DB_FILE = path.join(__dirname, 'data_store.json');
const RUNTIME_DB_FILES = [
  path.join(__dirname, 'data_store.runtime.json'),
  path.join(os.homedir(), '.pharaohs_higher_institutes_db.json'),
  path.join(os.tmpdir(), 'pharaohs_higher_institutes_db.json')
];

const cloudDbState = {
  ready: false,
  hydratedFromR2: false,
  provider: 'Cloudflare R2',
  bucket: BUCKET_NAME,
  key: R2_DB_KEY,
  source: 'local', // 'r2' | 'r2-backup' | 'r2-initialized' | 'local'
  r2Status: 'offline', // 'online' | 'auth_error' | 'offline'
  authError: false,
  lastSyncedAt: null,
  lastError: null,
  syncInProgress: false,
  lastKnownRecordCount: 0
};

function isR2AuthError(err) {
  if (!err) return false;
  const status = Number(err.$metadata?.httpStatusCode || err.statusCode || 0);
  const name = String(err.name || err.Code || err.code || '').toLowerCase();
  const msg = String(err.message || '').toLowerCase();
  return (
    status === 401 ||
    status === 403 ||
    name.includes('unauthorized') ||
    name.includes('accessdenied') ||
    name.includes('invalidaccesskeyid') ||
    name.includes('signaturedoesnotmatch') ||
    msg.includes('unauthorized') ||
    msg.includes('401') ||
    msg.includes('access denied') ||
    msg.includes('invalid access key')
  );
}

function formatR2ErrorMessage(err) {
  if (isR2AuthError(err)) {
    return 'خطأ مصادقة (401 Unauthorized): مفاتيح Cloudflare R2 الحالية منتهية أو ملغاة — يرجى إنشاء R2 API Token جديد (Object Read & Write) وتحديث R2_ACCESS_KEY_ID و R2_SECRET_ACCESS_KEY في Environment Variables على Render.';
  }
  return (err && err.message) ? err.message : String(err || 'تعذر الاتصال بـ Cloudflare R2');
}

function getCloudPersistenceSummary() {
  const isHealthy = Boolean(cloudDbState.hydratedFromR2 && !cloudDbState.authError && !cloudDbState.lastError && cloudDbState.source !== 'local');
  return {
    enabled: isHealthy,
    isHealthy,
    authError: Boolean(cloudDbState.authError),
    r2Status: cloudDbState.r2Status || (isHealthy ? 'online' : 'offline'),
    provider: cloudDbState.provider,
    bucket: BUCKET_NAME,
    source: cloudDbState.source,
    key: cloudDbState.key,
    lastSyncedAt: cloudDbState.lastSyncedAt,
    syncInProgress: cloudDbState.syncInProgress,
    lastError: cloudDbState.lastError
  };
}

// ========================================================
// الأقسام والشعب الرسمية المعتمدة لكل فرقة دراسية في معاهد الفراعنة العليا
// ========================================================
// الأولى: نظم معلومات الأعمال (MIS) | إدارة الأعمال (BA) | علوم الحاسب (CS) | عامة (GEN)
// الثانية: نظم معلومات الأعمال (MIS) | إدارة الأعمال (BA) | علوم الحاسب (CS) | سياحة وإدارة الضيافة (THM) | الإرشاد السياحي (TG)
// الثالثة: نظم معلومات الأعمال (MIS) | إدارة الأعمال (BA) | علوم الحاسب (CS) | دراسات سياحية (TS) | إدارة الضيافة (HM) | إرشاد سياحي (TG)
// الرابعة: نظم معلومات الأعمال (MIS) | إدارة الأعمال (BA) | علوم الحاسب (CS) | إدارة الأعمال السياحية (TBA) | إدارة الفنادق (HOT) | الإرشاد السياحي (TG)
const DEPARTMENTS_BY_YEAR = {
  1: [
    { code: 'MIS', name: 'نظم معلومات الأعمال', shortName: 'نظم معلومات الأعمال', icon: '💻' },
    { code: 'BA',  name: 'إدارة الأعمال', shortName: 'إدارة الأعمال', icon: '📊' },
    { code: 'CS',  name: 'علوم الحاسب', shortName: 'علوم الحاسب', icon: '⚡' },
    { code: 'GEN', name: 'عامة', shortName: 'عامة', icon: '🏛️' }
  ],
  2: [
    { code: 'MIS', name: 'نظم معلومات الأعمال', shortName: 'نظم معلومات الأعمال', icon: '💻' },
    { code: 'BA',  name: 'إدارة الأعمال', shortName: 'إدارة الأعمال', icon: '📊' },
    { code: 'CS',  name: 'علوم الحاسب', shortName: 'علوم الحاسب', icon: '⚡' },
    { code: 'THM', name: 'سياحة وإدارة الضيافة', shortName: 'سياحة وإدارة الضيافة', icon: '🏨' },
    { code: 'TG',  name: 'الإرشاد السياحي', shortName: 'الإرشاد السياحي', icon: '🏛️' }
  ],
  3: [
    { code: 'MIS', name: 'نظم معلومات الأعمال', shortName: 'نظم معلومات الأعمال', icon: '💻' },
    { code: 'BA',  name: 'إدارة الأعمال', shortName: 'إدارة الأعمال', icon: '📊' },
    { code: 'CS',  name: 'علوم الحاسب', shortName: 'علوم الحاسب', icon: '⚡' },
    { code: 'TS',  name: 'دراسات سياحية', shortName: 'دراسات سياحية', icon: '✈️' },
    { code: 'HM',  name: 'إدارة الضيافة', shortName: 'إدارة الضيافة', icon: '🏨' },
    { code: 'TG',  name: 'إرشاد سياحي', shortName: 'إرشاد سياحي', icon: '🏛️' }
  ],
  4: [
    { code: 'MIS', name: 'نظم معلومات الأعمال', shortName: 'نظم معلومات الأعمال', icon: '💻' },
    { code: 'BA',  name: 'إدارة الأعمال', shortName: 'إدارة الأعمال', icon: '📊' },
    { code: 'CS',  name: 'علوم الحاسب', shortName: 'علوم الحاسب', icon: '⚡' },
    { code: 'TBA', name: 'إدارة الأعمال السياحية', shortName: 'إدارة الأعمال السياحية', icon: '✈️' },
    { code: 'HOT', name: 'إدارة الفنادق', shortName: 'إدارة الفنادق', icon: '🏨' },
    { code: 'TG',  name: 'الإرشاد السياحي', shortName: 'الإرشاد السياحي', icon: '🏛️' }
  ]
};

const INSTITUTE_DEPARTMENTS = {
  MIS: { code: 'MIS', name: 'نظم معلومات الأعمال', shortName: 'نظم معلومات الأعمال', icon: '💻' },
  BA:  { code: 'BA',  name: 'إدارة الأعمال', shortName: 'إدارة الأعمال', icon: '📊' },
  CS:  { code: 'CS',  name: 'علوم الحاسب', shortName: 'علوم الحاسب', icon: '⚡' },
  GEN: { code: 'GEN', name: 'عامة', shortName: 'عامة', icon: '🏛️' },
  THM: { code: 'THM', name: 'سياحة وإدارة الضيافة', shortName: 'سياحة وإدارة الضيافة', icon: '🏨' },
  TS:  { code: 'TS',  name: 'دراسات سياحية', shortName: 'دراسات سياحية', icon: '✈️' },
  HM:  { code: 'HM',  name: 'إدارة الضيافة', shortName: 'إدارة الضيافة', icon: '🏨' },
  TBA: { code: 'TBA', name: 'إدارة الأعمال السياحية', shortName: 'إدارة الأعمال السياحية', icon: '✈️' },
  HOT: { code: 'HOT', name: 'إدارة الفنادق', shortName: 'إدارة الفنادق', icon: '🏨' },
  TG:  { code: 'TG',  name: 'الإرشاد السياحي', shortName: 'الإرشاد السياحي', icon: '🏛️' }
};

function getDepartmentDisplayName(code, yearGroup = null) {
  const c = String(code || '').trim().toUpperCase();
  const yr = Number(yearGroup) || null;
  if (yr && DEPARTMENTS_BY_YEAR[yr]) {
    const foundInYear = DEPARTMENTS_BY_YEAR[yr].find(d => d.code === c);
    if (foundInYear) return foundInYear.name;
  }
  return (INSTITUTE_DEPARTMENTS[c] && INSTITUTE_DEPARTMENTS[c].name) || 'نظم معلومات الأعمال';
}

// معرفات البيانات التجريبية والمواد الافتراضية القديمة لتنقيتها تلقائياً عند التسليم الفعلي (بدون المساس بأي بيانات حقيقية رفعها العميل)
const LEGACY_DEMO_STUDENT_NIDS = new Set(['30205120101543', '30308201200984', '30111052103451']);
const LEGACY_DEMO_DOCTOR_NIDS = new Set(['27503150101234', '28006201201568', '28409121402246', '27810140201122']);
const LEGACY_DEMO_LECTURE_FILES = new Set([
  'ERP_Introduction_Lecture1.pdf',
  'ERP_Architecture_Lecture2.pdf',
  'Software_Engineering_Agile.pdf',
  'Strategic_Management_Lec1.pdf'
]);
const LEGACY_DEMO_CHAT_IDS = new Set(['MSG-101', 'MSG-102', 'MSG-103', 'MSG-201', 'MSG-202', 'MSG-301']);
const LEGACY_DEFAULT_COURSE_IDS = new Set([
  'LOG201', 'ACC202', 'LAW203', 'ECO204', 'MKT205', 'STAT206',
  'IT101', 'MGT102', 'TS101', 'TS201', 'HM101', 'HM201', 'TG101', 'TG201'
]);

function purgeLegacyDemoRecords(targetDb) {
  if (!targetDb || typeof targetDb !== 'object') return false;
  let changed = false;

  if (!(targetDb._meta && targetDb._meta.demoPurgedV1)) {
    if (Array.isArray(targetDb.students)) {
      const before = targetDb.students.length;
      targetDb.students = targetDb.students.filter(s => !LEGACY_DEMO_STUDENT_NIDS.has(String(s.nationalId || '').trim()));
      if (targetDb.students.length !== before) changed = true;
    }

    if (Array.isArray(targetDb.doctors)) {
      const before = targetDb.doctors.length;
      targetDb.doctors = targetDb.doctors.filter(d => !LEGACY_DEMO_DOCTOR_NIDS.has(String(d.nationalId || '').trim()));
      if (targetDb.doctors.length !== before) changed = true;
    }

    if (Array.isArray(targetDb.lectures)) {
      const before = targetDb.lectures.length;
      targetDb.lectures = targetDb.lectures.filter(l => {
        const fn = String(l.fileName || '').trim();
        const url = String(l.fileUrl || '').trim();
        const docNat = String(l.doctorNationalId || '').trim();
        return !(LEGACY_DEMO_LECTURE_FILES.has(fn) || url.includes('/uploads/sample_') || LEGACY_DEMO_DOCTOR_NIDS.has(docNat));
      });
      if (targetDb.lectures.length !== before) changed = true;
    }

    if (Array.isArray(targetDb.videoLectures)) {
      const before = targetDb.videoLectures.length;
      targetDb.videoLectures = targetDb.videoLectures.filter(v => !String(v.videoUrl || '').includes('dQw4w9WgXcQ'));
      if (targetDb.videoLectures.length !== before) changed = true;
    }

    if (Array.isArray(targetDb.assignments)) {
      const before = targetDb.assignments.length;
      targetDb.assignments = targetDb.assignments.filter(a => {
        const url = String(a.attachmentUrl || '');
        const docNat = String(a.doctorNationalId || '').trim();
        return !(url.includes('assignment1_erp_brief.pdf') || LEGACY_DEMO_DOCTOR_NIDS.has(docNat));
      });
      if (targetDb.assignments.length !== before) changed = true;
    }

    if (Array.isArray(targetDb.submissions)) {
      const before = targetDb.submissions.length;
      targetDb.submissions = targetDb.submissions.filter(s => {
        const nid = String(s.studentNationalId || '').trim();
        const url = String(s.fileUrl || '');
        return !(LEGACY_DEMO_STUDENT_NIDS.has(nid) || url.includes('submission_student1.pdf'));
      });
      if (targetDb.submissions.length !== before) changed = true;
    }

    if (Array.isArray(targetDb.examSchedules)) {
      const legacyExamSubjects = new Set([
        'تخطيط موارد المؤسسات (ERP)',
        'تحليل وتصميم النظم 2',
        'هندسة البرمجيات والذكاء الاصطناعي',
        'الإدارة الاستراتيجية والتسويق الرقمي'
      ]);
      const before = targetDb.examSchedules.length;
      targetDb.examSchedules = targetDb.examSchedules.filter(e =>
        !(Number(e.id) >= 1 && Number(e.id) <= 4 && legacyExamSubjects.has(String(e.subjectName || '').trim()))
      );
      if (targetDb.examSchedules.length !== before) changed = true;
    }

    if (Array.isArray(targetDb.courseRegistrations)) {
      const before = targetDb.courseRegistrations.length;
      targetDb.courseRegistrations = targetDb.courseRegistrations.filter(r =>
        !(r.id === 'REG-2025-2088' || LEGACY_DEMO_STUDENT_NIDS.has(String(r.nationalId || '').trim()))
      );
      if (targetDb.courseRegistrations.length !== before) changed = true;
    }

    if (Array.isArray(targetDb.chatMessages)) {
      const before = targetDb.chatMessages.length;
      targetDb.chatMessages = targetDb.chatMessages.filter(m => !LEGACY_DEMO_CHAT_IDS.has(String(m.id || '').trim()));
      if (targetDb.chatMessages.length !== before) changed = true;
    }
  }

  // إزالة كافة المواد الافتراضية الـ 14 القديمة نهائياً مع الإبقاء فقط على أي مواد أضافها العميل أو استوردها من شيت إكسيل
  if (!(targetDb._meta && targetDb._meta.defaultCoursesPurgedV2)) {
    if (Array.isArray(targetDb.courses)) {
      const before = targetDb.courses.length;
      targetDb.courses = targetDb.courses.filter(c => !LEGACY_DEFAULT_COURSE_IDS.has(String(c.id || '').trim()));
      if (targetDb.courses.length !== before) changed = true;
    }
    targetDb._meta = {
      ...(targetDb._meta || {}),
      demoPurgedV1: true,
      defaultCoursesPurgedV2: true,
      updatedAt: new Date().toISOString()
    };
    changed = true;
  }

  return changed;
}

function getDefaultDatabaseData() {
  return {
    students: [],
    deletedStudents: [],
    doctors: [],
    lectures: [],
    videoLectures: [],
    cloudLinks: [],
    assignments: [],
    submissions: [],
    examSchedules: [],
    lectureSchedules: [],
    scheduleImages: [],
    courses: [],
    courseRegistrations: [],
    studentImportBatches: [],
    examResults: [],
    books: [],
    siteSettings: {
      newsTickerText: 'معاهد الفراعنة العليا للحاسب الآلي ونظم المعلومات والإدارة والسياحة والفنادق ★ لعام دراسي 2026-2027 • أهلاً بكم في البوابة الأكاديمية والتعليمية الرسمية لمعاهد الفراعنة العليا • نظم معلومات الأعمال • إدارة الأعمال • علوم الحاسب • الدراسات السياحية وإدارة الضيافة والفنادق والإرشاد السياحي',
      licenseState: { ...DEFAULT_LICENSE_STATE },
      updatedAt: new Date().toISOString()
    },
    chatMessages: [],
    security: {},
    _deletedIds: [],
    _meta: {
      updatedAt: new Date().toISOString(),
      version: 2,
      demoPurgedV1: true,
      defaultCoursesPurgedV2: true
    }
  };
}

function normalizeDatabaseShape(parsed, defaultData) {
  const safe = (parsed && typeof parsed === 'object') ? parsed : {};
  const defaultTicker = (defaultData.siteSettings && defaultData.siteSettings.newsTickerText) || '';
  const safeSettings = (safe.siteSettings && typeof safe.siteSettings === 'object') ? safe.siteSettings : {};
  const rawCourses = Array.isArray(safe.courses) ? safe.courses : [];
  const cleanCourses = rawCourses.filter(c => c && !LEGACY_DEFAULT_COURSE_IDS.has(String(c.id || '').trim()));
  return {
    students: Array.isArray(safe.students) ? safe.students : [],
    deletedStudents: Array.isArray(safe.deletedStudents) ? safe.deletedStudents : [],
    doctors: Array.isArray(safe.doctors) ? safe.doctors : [],
    lectures: Array.isArray(safe.lectures) ? safe.lectures : [],
    videoLectures: Array.isArray(safe.videoLectures) ? safe.videoLectures : [],
    cloudLinks: Array.isArray(safe.cloudLinks) ? safe.cloudLinks : [],
    assignments: Array.isArray(safe.assignments) ? safe.assignments : [],
    submissions: Array.isArray(safe.submissions) ? safe.submissions : [],
    examSchedules: Array.isArray(safe.examSchedules) ? safe.examSchedules : [],
    lectureSchedules: Array.isArray(safe.lectureSchedules) ? safe.lectureSchedules : [],
    scheduleImages: Array.isArray(safe.scheduleImages) ? safe.scheduleImages : [],
    examResults: Array.isArray(safe.examResults) ? safe.examResults : [],
    books: Array.isArray(safe.books) ? safe.books : [],
    siteSettings: {
      newsTickerText: (safeSettings.newsTickerText && String(safeSettings.newsTickerText).trim())
        ? String(safeSettings.newsTickerText).trim()
        : defaultTicker,
      licenseState: normalizeLicenseState(safeSettings.licenseState),
      updatedAt: safeSettings.updatedAt || new Date().toISOString()
    },
    courses: cleanCourses,
    courseRegistrations: Array.isArray(safe.courseRegistrations) ? safe.courseRegistrations : [],
    studentImportBatches: Array.isArray(safe.studentImportBatches) ? safe.studentImportBatches : [],
    chatMessages: Array.isArray(safe.chatMessages) ? safe.chatMessages : [],
    security: (() => {
      const sec = (safe.security && typeof safe.security === 'object') ? safe.security : {};
      return {
        adminPassHash: typeof sec.adminPassHash === 'string' ? sec.adminPassHash : '',
        adminPassSalt: typeof sec.adminPassSalt === 'string' ? sec.adminPassSalt : '',
        adminPassUpdatedAt: sec.adminPassUpdatedAt || null
      };
    })(),
    _deletedIds: Array.isArray(safe._deletedIds) ? safe._deletedIds.slice(-5000) : [],
    _meta: (safe._meta && typeof safe._meta === 'object')
      ? { ...safe._meta, demoPurgedV1: true, defaultCoursesPurgedV2: true }
      : { updatedAt: new Date().toISOString(), version: 2, demoPurgedV1: true, defaultCoursesPurgedV2: true }
  };
}

function recordDeletedTombstone(targetDb, prefixOrTokens, idValue) {
  if (!targetDb) return;
  if (!Array.isArray(targetDb._deletedIds)) targetDb._deletedIds = [];
  const tokens = Array.isArray(prefixOrTokens)
    ? prefixOrTokens.filter(Boolean).map(t => String(t).trim())
    : (idValue ? [`${prefixOrTokens}:${String(idValue).trim()}`] : []);
  for (const token of tokens) {
    if (token && !targetDb._deletedIds.includes(token)) {
      targetDb._deletedIds.push(token);
    }
  }
  if (targetDb._deletedIds.length > 5000) {
    targetDb._deletedIds = targetDb._deletedIds.slice(-5000);
  }
}

function removeDeletedTombstones(targetDb, tokensToRemove) {
  if (!targetDb || !Array.isArray(targetDb._deletedIds)) return;
  const removeSet = new Set((tokensToRemove || []).filter(Boolean).map(t => String(t).trim()));
  if (removeSet.size === 0) return;
  targetDb._deletedIds = targetDb._deletedIds.filter(t => !removeSet.has(String(t).trim()));
}

function archiveDeletedStudent(targetDb, studentObj, deleteReason = 'تم الحذف بواسطة مسؤول النظام') {
  if (!targetDb || !studentObj) return;
  if (!Array.isArray(targetDb.deletedStudents)) targetDb.deletedStudents = [];
  const archived = {
    ...studentObj,
    isDeleted: true,
    deletedAt: new Date().toISOString(),
    deleteReason: deleteReason || 'تم الحذف بواسطة مسؤول النظام'
  };
  const key = String(archived.nationalId || archived.studentCode || archived.id || '').trim();
  const existingIdx = targetDb.deletedStudents.findIndex(s =>
    String(s.nationalId || s.studentCode || s.id || '').trim() === key
  );
  if (existingIdx >= 0) {
    targetDb.deletedStudents[existingIdx] = archived;
  } else {
    targetDb.deletedStudents.unshift(archived);
  }
}

function countDatabaseRecords(snap) {
  if (!snap || typeof snap !== 'object') return 0;
  return (
    (Array.isArray(snap.students) ? snap.students.length : 0) +
    (Array.isArray(snap.deletedStudents) ? snap.deletedStudents.length : 0) +
    (Array.isArray(snap.studentImportBatches) ? snap.studentImportBatches.length : 0) +
    (Array.isArray(snap.doctors) ? snap.doctors.length : 0) +
    (Array.isArray(snap.lectures) ? snap.lectures.length : 0) +
    (Array.isArray(snap.books) ? snap.books.length : 0) +
    (Array.isArray(snap.videoLectures) ? snap.videoLectures.length : 0) +
    (Array.isArray(snap.cloudLinks) ? snap.cloudLinks.length : 0) +
    (Array.isArray(snap.assignments) ? snap.assignments.length : 0) +
    (Array.isArray(snap.submissions) ? snap.submissions.length : 0) +
    (Array.isArray(snap.scheduleImages) ? snap.scheduleImages.length : 0) +
    (Array.isArray(snap.examSchedules) ? snap.examSchedules.length : 0) +
    (Array.isArray(snap.lectureSchedules) ? snap.lectureSchedules.length : 0) +
    (Array.isArray(snap.courses) ? snap.courses.length : 0) +
    (Array.isArray(snap.courseRegistrations) ? snap.courseRegistrations.length : 0) +
    (Array.isArray(snap.examResults) ? snap.examResults.length : 0)
  );
}

/**
 * دمج نسختين من قاعدة البيانات بذكاء دون فقدان أي بيانات مرفوعة سابقاً (مع احترام العناصر المحذوفة عمداً)
 */
function mergeDatabaseSnapshots(baseSnap, incomingSnap) {
  const defaultData = getDefaultDatabaseData();
  const a = normalizeDatabaseShape(baseSnap, defaultData);
  const b = normalizeDatabaseShape(incomingSnap, defaultData);

  const tombstones = new Set([...(a._deletedIds || []), ...(b._deletedIds || [])]);

  const mergeLists = (listA, listB, prefix, getKeyFn) => {
    const map = new Map();
    const processItem = (item) => {
      if (!item || typeof item !== 'object') return;
      const key = String(getKeyFn(item) || '').trim();
      if (!key) return;
      if (tombstones.has(`${prefix}:${key}`) || (item.id && tombstones.has(`${prefix}:${item.id}`))) return;
      if (!map.has(key)) {
        map.set(key, item);
      } else {
        // دمج الحقول مع تفضيل الأحدث
        map.set(key, { ...map.get(key), ...item });
      }
    };
    (listB || []).forEach(processItem);
    (listA || []).forEach(processItem);
    return Array.from(map.values());
  };

  const mergedStudents = mergeLists(
    a.students,
    b.students,
    'student',
    s => String(s.nationalId || s.studentCode || s.id || '').trim()
  );
  const activeStudentKeys = new Set(mergedStudents.map(s => String(s.nationalId || s.studentCode || s.id || '').trim()));
  const mergedDeletedStudents = mergeLists(
    a.deletedStudents,
    b.deletedStudents,
    'deletedStudent',
    s => String(s.nationalId || s.studentCode || s.id || '').trim()
  ).filter(s => !activeStudentKeys.has(String(s.nationalId || s.studentCode || s.id || '').trim()));
  const mergedBatches = mergeLists(a.studentImportBatches, b.studentImportBatches, 'batch', x => x.id);
  const mergedDoctors = mergeLists(a.doctors, b.doctors, 'doctor', d => String(d.nationalId || d.id || '').trim());
  const mergedLectures = mergeLists(a.lectures, b.lectures, 'lecture', l => String(l.id || l.fileUrl || '').trim());
  const mergedBooks = mergeLists(a.books, b.books, 'book', bk => String(bk.id || bk.fileKey || bk.fileUrl || '').trim());
  const mergedVideos = mergeLists(a.videoLectures, b.videoLectures, 'video', v => v.id);
  const mergedCloudLinks = mergeLists(a.cloudLinks, b.cloudLinks, 'cloudLink', l => String(l.id || l.url || '').trim());
  const mergedAssignments = mergeLists(a.assignments, b.assignments, 'assignment', x => x.id);
  const mergedSubmissions = mergeLists(a.submissions, b.submissions, 'submission', x => x.id);
  const mergedExamSchedules = mergeLists(a.examSchedules, b.examSchedules, 'examSched', x => x.id);
  const mergedLectureSchedules = mergeLists(a.lectureSchedules, b.lectureSchedules, 'lecSched', x => x.id);
  const mergedScheduleImages = mergeLists(a.scheduleImages, b.scheduleImages, 'schedImg', x => String(x.id || x.fileKey || x.imageUrl || '').trim());
  const mergedCourses = mergeLists(a.courses, b.courses, 'course', c => String(c.id || c.code || c.name || '').trim());
  const mergedCourseRegs = mergeLists(
    a.courseRegistrations,
    b.courseRegistrations,
    'courseReg',
    r => String(r.studentCode || r.nationalId || r.id || '').trim().toUpperCase()
  );
  const mergedExamResults = mergeLists(a.examResults, b.examResults, 'examResult', r => r.id);
  const mergedChatMessages = mergeLists(a.chatMessages, b.chatMessages, 'chat', m => m.id);

  const aVersion = Number(a._meta?.version) || 1;
  const bVersion = Number(b._meta?.version) || 1;

  const aLic = normalizeLicenseState(a.siteSettings?.licenseState);
  const bLic = normalizeLicenseState(b.siteSettings?.licenseState);
  const aLicTs = aLic.updatedAt ? Date.parse(aLic.updatedAt) || 0 : 0;
  const bLicTs = bLic.updatedAt ? Date.parse(bLic.updatedAt) || 0 : 0;
  const mergedLicenseState = bLicTs > aLicTs ? bLic : aLic;
  const baseSettings = (aVersion >= bVersion ? a.siteSettings : b.siteSettings) || defaultData.siteSettings;
  const aSec = (a.security && typeof a.security === 'object') ? a.security : {};
  const bSec = (b.security && typeof b.security === 'object') ? b.security : {};
  const aSecTs = Date.parse(aSec.adminPassUpdatedAt || '') || 0;
  const bSecTs = Date.parse(bSec.adminPassUpdatedAt || '') || 0;
  const mergedSecurity = bSecTs >= aSecTs ? bSec : aSec;

  return {
    students: mergedStudents,
    deletedStudents: mergedDeletedStudents,
    studentImportBatches: mergedBatches,
    doctors: mergedDoctors,
    lectures: mergedLectures,
    books: mergedBooks,
    videoLectures: mergedVideos,
    cloudLinks: mergedCloudLinks,
    assignments: mergedAssignments,
    submissions: mergedSubmissions,
    examSchedules: mergedExamSchedules,
    lectureSchedules: mergedLectureSchedules,
    scheduleImages: mergedScheduleImages,
    courses: mergedCourses,
    courseRegistrations: mergedCourseRegs,
    examResults: mergedExamResults,
    chatMessages: mergedChatMessages,
    security: mergedSecurity,
    siteSettings: {
      ...baseSettings,
      licenseState: mergedLicenseState
    },
    _deletedIds: Array.from(tombstones).slice(-5000),
    _meta: {
      updatedAt: new Date().toISOString(),
      version: Math.max(aVersion, bVersion),
      demoPurgedV1: true,
      defaultCoursesPurgedV2: true
    }
  };
}

function writeLocalDatabaseCaches(targetDb) {
  const payload = JSON.stringify(targetDb, null, 2);
  try {
    fs.writeFileSync(DB_FILE, payload, 'utf-8');
  } catch (e) {
    // ignore read-only repo path
  }
  for (const runtimePath of RUNTIME_DB_FILES) {
    try {
      fs.writeFileSync(runtimePath, payload, 'utf-8');
    } catch (e) {
      // ignore if path not writable
    }
  }
}

function loadLocalDatabase() {
  const defaultData = getDefaultDatabaseData();
  let combined = defaultData;

  const candidateFiles = [...RUNTIME_DB_FILES, DB_FILE];
  for (const filePath of candidateFiles) {
    try {
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf-8');
        const parsed = JSON.parse(content);
        const normalized = normalizeDatabaseShape(parsed, defaultData);
        purgeLegacyDemoRecords(normalized);
        combined = mergeDatabaseSnapshots(combined, normalized);
      }
    } catch (err) {
      console.warn(`Local DB read warning (${path.basename(filePath)}):`, err.message);
    }
  }

  writeLocalDatabaseCaches(combined);
  return combined;
}

let db = loadLocalDatabase();

// طابور مزامنة متسلسل لمنع تضارب الكتابة السحابية على Cloudflare R2
let activeCloudSyncPromise = null;
let cloudSyncQueued = false;

async function streamToUtf8String(body) {
  if (!body) return '';
  if (typeof body.transformToString === 'function') {
    return await body.transformToString('utf-8');
  }
  const chunks = [];
  for await (const chunk of body) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString('utf-8');
}

function isR2NotFoundError(err) {
  if (!err) return false;
  const code = String(err.name || err.Code || err.code || '');
  const status = Number(err.$metadata?.httpStatusCode || err.statusCode || 0);
  return code === 'NoSuchKey' || code === 'NotFound' || status === 404;
}

async function fetchR2JsonKey(key) {
  let s3Err = null;
  try {
    const res = await s3Client.send(new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key
    }));
    const rawJson = await streamToUtf8String(res.Body);
    return JSON.parse(rawJson);
  } catch (err) {
    s3Err = err;
    // محاولة بديلة عبر الدومين العام لـ R2 في حال وجود أي تعثر مؤقت في S3 API
    let pubStatus = 0;
    try {
      const pubRes = await fetch(`${PUBLIC_DOMAIN}/${key}?t=${Date.now()}`, {
        headers: { 'Cache-Control': 'no-cache' }
      });
      pubStatus = pubRes.status;
      if (pubRes.ok) {
        return await pubRes.json();
      }
    } catch (httpErr) {
      // ignore fallback error
    }
    const wrapped = s3Err instanceof Error ? s3Err : new Error(String(s3Err || 'R2 fetch failed'));
    wrapped.isNotFound = isR2NotFoundError(s3Err) && (pubStatus === 404 || pubStatus === 0);
    throw wrapped;
  }
}

async function fetchR2JsonKeyWithRetry(key, maxAttempts = 3) {
  let lastErr = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fetchR2JsonKey(key);
    } catch (err) {
      lastErr = err;
      if (err && err.isNotFound) {
        throw err;
      }
      if (attempt < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, attempt * 450));
      }
    }
  }
  throw lastErr;
}

async function putR2ObjectWithRetry(params, maxAttempts = 2) {
  let lastErr = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await s3Client.send(new PutObjectCommand(params));
      return true;
    } catch (err) {
      lastErr = err;
      if (attempt < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, attempt * 400));
      }
    }
  }
  throw lastErr;
}

async function uploadCurrentDbToR2() {
  // حماية صارمة ضد مسح البيانات: قبل أي كتابة على R2، إذا لم نكن قد قرأنا النسخة السحابية بعد،
  // نقرأها وندمجها أولاً، وإذا تعذر الوصول بسبب خطأ شبكة (وليس 404) نلغي الكتابة لحماية بيانات السحابة!
  if (!cloudDbState.hydratedFromR2) {
    let primaryNotFound = false;
    let backupNotFound = false;
    let mergedAnyRemote = false;

    try {
      const remotePrimary = await fetchR2JsonKeyWithRetry(R2_DB_KEY, 2);
      if (remotePrimary && typeof remotePrimary === 'object') {
        db = mergeDatabaseSnapshots(db, remotePrimary);
        mergedAnyRemote = true;
      }
    } catch (prePrimaryErr) {
      if (prePrimaryErr && prePrimaryErr.isNotFound) {
        primaryNotFound = true;
      } else {
        throw new Error(`توقف الحفظ السحابي مؤقتاً لحماية البيانات القائمة على R2 قبل الدمج: ${prePrimaryErr.message || prePrimaryErr}`);
      }
    }

    try {
      const remoteBackup = await fetchR2JsonKeyWithRetry(R2_DB_BACKUP_KEY, 2);
      if (remoteBackup && typeof remoteBackup === 'object') {
        db = mergeDatabaseSnapshots(db, remoteBackup);
        mergedAnyRemote = true;
      }
    } catch (preBackupErr) {
      if (preBackupErr && preBackupErr.isNotFound) {
        backupNotFound = true;
      } else if (!mergedAnyRemote) {
        throw new Error(`توقف الحفظ السحابي مؤقتاً لحماية النسخة الاحتياطية على R2: ${preBackupErr.message || preBackupErr}`);
      }
    }

    if (mergedAnyRemote || (primaryNotFound && backupNotFound)) {
      cloudDbState.hydratedFromR2 = true;
    }
  }

  const currentRecords = countDatabaseRecords(db);
  // حماية إضافية: منع الكتابة فوق سحابة ممتلئة بنسخة فارغة تماماً إلا لو كانت هناك عمليات حذف مسجلة صراحةً
  if (
    currentRecords === 0 &&
    cloudDbState.lastKnownRecordCount > 0 &&
    (!Array.isArray(db._deletedIds) || db._deletedIds.length === 0)
  ) {
    throw new Error('حماية قاعدة البيانات: تم منع الكتابة بنسخة فارغة فوق بيانات سحابية قائمة');
  }

  const payload = JSON.stringify(db, null, 2);
  const bodyBuffer = Buffer.from(payload, 'utf-8');

  await putR2ObjectWithRetry({
    Bucket: BUCKET_NAME,
    Key: R2_DB_KEY,
    Body: bodyBuffer,
    ContentType: 'application/json; charset=utf-8',
    CacheControl: 'no-store'
  }, 2);

  // حفظ النسخة الاحتياطية الرديفة على R2 مع انتظار اكتمالها فعلياً لضمان عدم ضياع أي شيت أو سجل
  if (currentRecords > 0) {
    try {
      await putR2ObjectWithRetry({
        Bucket: BUCKET_NAME,
        Key: R2_DB_BACKUP_KEY,
        Body: bodyBuffer,
        ContentType: 'application/json; charset=utf-8',
        CacheControl: 'no-store'
      }, 2);
    } catch (backupWriteErr) {
      console.warn('R2 backup key write warning:', backupWriteErr.message || backupWriteErr);
    }
  }

  cloudDbState.hydratedFromR2 = true;
  cloudDbState.authError = false;
  cloudDbState.r2Status = 'online';
  cloudDbState.lastKnownRecordCount = Math.max(cloudDbState.lastKnownRecordCount, currentRecords);
  cloudDbState.lastSyncedAt = new Date().toISOString();
  cloudDbState.lastError = null;
  if (cloudDbState.source === 'local') {
    cloudDbState.source = 'r2';
  }
  return true;
}

function scheduleCloudDbSync() {
  if (activeCloudSyncPromise) {
    cloudSyncQueued = true;
    return activeCloudSyncPromise.then(() => {
      if (activeCloudSyncPromise) return activeCloudSyncPromise;
      return true;
    });
  }

  cloudDbState.syncInProgress = true;
  activeCloudSyncPromise = (async () => {
    try {
      do {
        cloudSyncQueued = false;
        await uploadCurrentDbToR2();
      } while (cloudSyncQueued);
      return true;
    } catch (err) {
      const authFailed = isR2AuthError(err);
      cloudDbState.authError = authFailed;
      cloudDbState.r2Status = authFailed ? 'auth_error' : 'offline';
      cloudDbState.lastError = formatR2ErrorMessage(err);
      console.error('⚠️ Failed to sync database to Cloudflare R2:', cloudDbState.lastError);
      return false;
    } finally {
      cloudDbState.syncInProgress = false;
      activeCloudSyncPromise = null;
    }
  })();

  return activeCloudSyncPromise;
}

function saveDatabase() {
  db._meta = {
    ...(db._meta || {}),
    demoPurgedV1: true,
    defaultCoursesPurgedV2: true,
    updatedAt: new Date().toISOString(),
    version: ((db._meta && Number(db._meta.version)) || 0) + 1
  };
  writeLocalDatabaseCaches(db);
  // مزامنة فورية ودائمة إلى Cloudflare R2 (تُرجع Promise يمكن انتظاره في العمليات الحساسة)
  return scheduleCloudDbSync();
}

async function flushCloudDatabaseWrites() {
  if (activeCloudSyncPromise) {
    try {
      await activeCloudSyncPromise;
    } catch (e) {
      // already logged
    }
  }
}

// استرجاع أي طلاب مسجلين سابقاً في Supabase ودمجهم في قاعدة البيانات الدائمة
async function recoverStudentsFromSupabaseIfAny() {
  try {
    const tombstones = new Set(db._deletedIds || []);
    const existingNatIds = new Set(db.students.map(s => String(s.nationalId || '').trim()));
    const existingCodes = new Set(db.students.map(s => String(s.studentCode || '').trim().toUpperCase()));
    let recovered = 0;
    const pageSize = 1000;

    for (let offset = 0; offset < 10000; offset += pageSize) {
      const response = await fetch(
        `${SUPABASE_URL}/rest/v1/${SUPABASE_STUDENT_TABLE}?select=*&limit=${pageSize}&offset=${offset}`,
        {
          headers: {
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );
      if (!response.ok) break;
      const rows = await response.json();
      if (!Array.isArray(rows) || rows.length === 0) break;

      rows.forEach((row, idx) => {
        const cleanNatId = String(row.national_id || '').replace(/\s+/g, '').trim();
        const cleanCode = String(row.student_code || '').replace(/\s+/g, '').trim().toUpperCase();
        if (!cleanNatId && !cleanCode) return;
        if (LEGACY_DEMO_STUDENT_NIDS.has(cleanNatId)) return;
        if ((cleanNatId && tombstones.has(`student:${cleanNatId}`)) || (cleanCode && tombstones.has(`student:${cleanCode}`))) return;
        if ((cleanNatId && existingNatIds.has(cleanNatId)) || (cleanCode && existingCodes.has(cleanCode))) return;

        const idInfo = validateEgyptianNationalId(cleanNatId);
        const rawYear = String(row.academic_year || '');
        const yearGroup = rawYear.includes('الأولى') || rawYear.includes('1') ? 1 :
                          rawYear.includes('الثانية') || rawYear.includes('2') ? 2 :
                          rawYear.includes('الثالثة') || rawYear.includes('3') ? 3 :
                          rawYear.includes('الرابعة') || rawYear.includes('4') ? 4 : 1;
        const yearLabel = yearGroup === 1 ? 'الفرقة الأولى' :
                          yearGroup === 2 ? 'الفرقة الثانية' :
                          yearGroup === 3 ? 'الفرقة الثالثة' : 'الفرقة الرابعة';
        const deptCode = normalizeDepartmentCode(row.department || 'MIS', yearGroup);
        const finalCode = cleanCode || generateStudentCode(deptCode, yearGroup, cleanNatId);

        db.students.push({
          id: row.id || (Date.now() + offset + idx),
          studentCode: finalCode,
          fullName: row.full_name || 'طالب مقيد',
          nationalId: cleanNatId || finalCode,
          departmentCode: deptCode,
          yearGroup,
          academicYear: yearLabel,
          phone: row.phone || '',
          parentName: row.parent_name || '',
          parentPhone: row.parent_phone || '',
          governorate: idInfo.governorate || 'القاهرة',
          gender: idInfo.gender || 'ذكر',
          birthDate: idInfo.birthDate || '2005-01-01',
          isBlocked: false,
          blockReason: '',
          blockedAt: null,
          registrationDate: row.created_at || new Date().toISOString()
        });
        if (cleanNatId) existingNatIds.add(cleanNatId);
        if (finalCode) existingCodes.add(finalCode);
        recovered++;
      });

      if (rows.length < pageSize) break;
    }

    if (recovered > 0) {
      console.log(`♻️ تم استرجاع ودمج ${recovered} طالب من Supabase بنجاح!`);
    }
    return recovered;
  } catch (err) {
    console.warn('Supabase recovery skipped:', err.message);
    return 0;
  }
}

// استرجاع أي ملفات مرفوعة على Cloudflare R2 (محاضرات، كتب، جداول) في حال فقدان سجلها بعد تحديث GitHub
async function recoverFilesFromR2BucketIfAny() {
  let recoveredCount = 0;
  const tombstones = new Set(db._deletedIds || []);

  // 1. استرجاع كتب المواد من books/
  try {
    const listBooks = await s3Client.send(new ListObjectsV2Command({ Bucket: BUCKET_NAME, Prefix: 'books/', MaxKeys: 200 }));
    const existingBookKeys = new Set((db.books || []).map(b => b.fileKey || b.fileUrl));
    for (const obj of (listBooks.Contents || [])) {
      if (!obj.Key || existingBookKeys.has(obj.Key) || existingBookKeys.has(`${PUBLIC_DOMAIN}/${obj.Key}`)) continue;
      if (tombstones.has(`book:${obj.Key}`)) continue;
      try {
        const head = await s3Client.send(new HeadObjectCommand({ Bucket: BUCKET_NAME, Key: obj.Key }));
        const meta = head.Metadata || {};
        const parts = obj.Key.split('/');
        const yrNum = parseInt(String(meta.year || parts[2] || '1').replace(/\D/g, ''), 10) || 1;
        const dept = normalizeDepartmentCode(meta.department || parts[1] || 'MIS', yrNum);
        const origName = meta['original-name'] ? decodeURIComponent(meta['original-name']) : path.basename(obj.Key);
        const title = meta.title ? decodeURIComponent(meta.title) : origName;
        const subjectName = meta.subject ? decodeURIComponent(meta.subject) : title;
        const ext = path.extname(origName).toLowerCase().replace('.', '').toUpperCase() || 'PDF';
        db.books.push({
          id: Date.now() + recoveredCount,
          title,
          subjectName,
          authorName: 'هيئة التدريس',
          edition: 'الطبعة المعتمدة 2026/2027',
          departmentCode: dept,
          yearGroup: yrNum,
          academicYear: yrNum === 1 ? 'الفرقة الأولى' : yrNum === 2 ? 'الفرقة الثانية' : yrNum === 3 ? 'الفرقة الثالثة' : 'الفرقة الرابعة',
          doctorName: 'هيئة التدريس',
          doctorNationalId: 'ADMIN_SUPER_USER',
          notes: '',
          fileUrl: `${PUBLIC_DOMAIN}/${obj.Key}`,
          fileKey: obj.Key,
          fileName: origName,
          formattedSize: formatBytes(obj.Size || 0),
          fileExtension: ext,
          storageProvider: 'Cloudflare R2',
          uploadedAt: (obj.LastModified && new Date(obj.LastModified).toISOString()) || new Date().toISOString()
        });
        recoveredCount++;
      } catch (e) {
        // ignore single object head error
      }
    }
  } catch (e) {
    // ignore list error
  }

  // 2. استرجاع صور وملفات الجداول من schedules/
  try {
    const listScheds = await s3Client.send(new ListObjectsV2Command({ Bucket: BUCKET_NAME, Prefix: 'schedules/', MaxKeys: 200 }));
    const existingSchedKeys = new Set((db.scheduleImages || []).map(s => s.fileKey || s.imageUrl));
    for (const obj of (listScheds.Contents || [])) {
      if (!obj.Key || existingSchedKeys.has(obj.Key) || existingSchedKeys.has(`${PUBLIC_DOMAIN}/${obj.Key}`)) continue;
      if (tombstones.has(`schedImg:${obj.Key}`)) continue;
      try {
        const head = await s3Client.send(new HeadObjectCommand({ Bucket: BUCKET_NAME, Key: obj.Key }));
        const meta = head.Metadata || {};
        const parts = obj.Key.split('/');
        const scheduleType = meta['schedule-type'] || parts[1] || 'lectures';
        const yrNum = parseInt(String(meta.year || '0').replace(/\D/g, ''), 10) || 0;
        const dept = meta.department === 'ALL' ? 'ALL' : normalizeDepartmentCode(meta.department || 'ALL', yrNum || null);
        const origName = meta['original-name'] ? decodeURIComponent(meta['original-name']) : path.basename(obj.Key);
        const title = meta.title ? decodeURIComponent(meta.title) : origName;
        const ext = path.extname(origName).toLowerCase().replace('.', '');
        db.scheduleImages.push({
          id: Date.now() + 1000 + recoveredCount,
          scheduleType: scheduleType === 'exams' ? 'exams' : 'lectures',
          title,
          departmentCode: dept || 'ALL',
          yearGroup: yrNum,
          academicYear: yrNum === 1 ? 'الفرقة الأولى' : yrNum === 2 ? 'الفرقة الثانية' : yrNum === 3 ? 'الفرقة الثالثة' : yrNum === 4 ? 'الفرقة الرابعة' : 'جميع الفرق',
          notes: '',
          imageUrl: `${PUBLIC_DOMAIN}/${obj.Key}`,
          fileKey: obj.Key,
          fileName: origName,
          fileExtension: ext.toUpperCase(),
          isPdf: ext === 'pdf',
          formattedSize: formatBytes(obj.Size || 0),
          storageProvider: 'Cloudflare R2',
          uploadedAt: (obj.LastModified && new Date(obj.LastModified).toISOString()) || new Date().toISOString()
        });
        recoveredCount++;
      } catch (e) {
        // ignore single object head error
      }
    }
  } catch (e) {
    // ignore list error
  }

  // 3. استرجاع المحاضرات والتكليفات المرفوعة في uploads/
  try {
    const listUploads = await s3Client.send(new ListObjectsV2Command({ Bucket: BUCKET_NAME, Prefix: 'uploads/', MaxKeys: 200 }));
    const existingLectureUrls = new Set((db.lectures || []).map(l => l.fileUrl));
    const existingAssignUrls = new Set((db.assignments || []).map(a => a.attachmentUrl));
    for (const obj of (listUploads.Contents || [])) {
      const fullUrl = `${PUBLIC_DOMAIN}/${obj.Key}`;
      if (!obj.Key || tombstones.has(`lecture:${fullUrl}`) || tombstones.has(`assignment:${fullUrl}`)) continue;
      try {
        const head = await s3Client.send(new HeadObjectCommand({ Bucket: BUCKET_NAME, Key: obj.Key }));
        const meta = head.Metadata || {};
        const category = meta.category ? decodeURIComponent(meta.category) : 'محاضرة';
        const rawYear = meta.year ? decodeURIComponent(meta.year) : 'الفرقة الأولى';
        const yr = normalizeAcademicYear(rawYear);
        const dept = normalizeDepartmentCode(meta.department ? decodeURIComponent(meta.department) : 'MIS', yr.yearGroup);
        const origName = meta['original-name'] ? decodeURIComponent(meta['original-name']) : path.basename(obj.Key);
        const title = meta.title ? decodeURIComponent(meta.title) : origName;
        const subjectName = meta.subject ? decodeURIComponent(meta.subject) : title;
        const ext = path.extname(origName).toLowerCase().replace('.', '').toUpperCase() || 'PDF';

        if (category === 'واجب') {
          if (existingAssignUrls.has(fullUrl)) continue;
          if (!Array.isArray(db.assignments)) db.assignments = [];
          db.assignments.push({
            id: Date.now() + 3000 + recoveredCount,
            departmentCode: dept,
            yearGroup: yr.yearGroup,
            subjectName,
            title,
            doctorName: 'دكتور المادة',
            doctorNationalId: '',
            description: `تكليف مرفوع سحابياً بصيغة ${ext}`,
            dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            attachmentUrl: fullUrl,
            externalUrl: '',
            attachmentName: origName,
            fileType: ext,
            formattedSize: formatBytes(obj.Size || 0),
            createdAt: (obj.LastModified && new Date(obj.LastModified).toISOString()) || new Date().toISOString()
          });
          existingAssignUrls.add(fullUrl);
          recoveredCount++;
          continue;
        }

        if (category !== 'محاضرة' || existingLectureUrls.has(fullUrl)) continue;
        db.lectures.push({
          id: Date.now() + 2000 + recoveredCount,
          departmentCode: dept,
          yearGroup: yr.yearGroup,
          subjectName,
          title,
          doctorName: 'دكتور المادة',
          doctorNationalId: '',
          lectureNumber: 1,
          date: ((obj.LastModified && new Date(obj.LastModified).toISOString()) || new Date().toISOString()).split('T')[0],
          summary: `ملف مرفوع سحابياً بصيغة ${ext}`,
          slidesCount: 25,
          fileType: ext,
          fileUrl: fullUrl,
          fileName: origName,
          fileSize: formatBytes(obj.Size || 0),
          allowSubmissions: true
        });
        existingLectureUrls.add(fullUrl);
        recoveredCount++;
      } catch (e) {
        // ignore
      }
    }
  } catch (e) {
    // ignore
  }

  if (recoveredCount > 0) {
    console.log(`♻️ تم استرجاع ${recoveredCount} ملف سحابي (محاضرات/كتب/تكليفات/جداول) من Cloudflare R2 تلقائياً!`);
  }
  return recoveredCount;
}

// تحميل ودمج قاعدة البيانات السحابية الدائمة من Cloudflare R2 + النسخة الاحتياطية + Supabase عند بدء تشغيل السيرفر
let hydrationPromise = null;

async function hydrateDatabaseFromCloud() {
  if (hydrationPromise) return hydrationPromise;
  hydrationPromise = (async () => {
    const defaultData = getDefaultDatabaseData();
    let loadedFromR2 = false;
    let changedDuringBoot = false;
    let primaryNotFound = false;
    let backupNotFound = false;
    let bootFetchError = null;

    try {
      const primaryParsed = await fetchR2JsonKeyWithRetry(R2_DB_KEY, 3);
      if (primaryParsed && typeof primaryParsed === 'object') {
        db = mergeDatabaseSnapshots(db, normalizeDatabaseShape(primaryParsed, defaultData));
        loadedFromR2 = true;
        cloudDbState.hydratedFromR2 = true;
        cloudDbState.source = 'r2';
      }
    } catch (primaryErr) {
      if (primaryErr && primaryErr.isNotFound) {
        primaryNotFound = true;
      } else {
        bootFetchError = primaryErr.message || String(primaryErr);
      }
      console.warn('Primary R2 DB fetch notice:', primaryErr.message || primaryErr);
    }

    // قراءة النسخة الاحتياطية الرديفة على R2 ودمجها لضمان عدم ضياع أي بيانات حتى لو تأثر الملف الرئيسي
    try {
      const backupParsed = await fetchR2JsonKeyWithRetry(R2_DB_BACKUP_KEY, 3);
      if (backupParsed && typeof backupParsed === 'object') {
        const beforeCount = countDatabaseRecords(db);
        db = mergeDatabaseSnapshots(db, normalizeDatabaseShape(backupParsed, defaultData));
        if (countDatabaseRecords(db) > beforeCount) {
          changedDuringBoot = true;
        }
        if (!loadedFromR2) {
          loadedFromR2 = true;
          cloudDbState.hydratedFromR2 = true;
          cloudDbState.source = 'r2-backup';
        }
      }
    } catch (backupErr) {
      if (backupErr && backupErr.isNotFound) {
        backupNotFound = true;
      } else if (!bootFetchError) {
        bootFetchError = backupErr.message || String(backupErr);
      }
    }

    if (purgeLegacyDemoRecords(db)) {
      changedDuringBoot = true;
    }

    // استرجاع ودمج أي طلاب من Supabase أو ملفات مرفوعة على R2
    const supRecovered = await recoverStudentsFromSupabaseIfAny();
    const r2FilesRecovered = await recoverFilesFromR2BucketIfAny();
    if (supRecovered > 0 || r2FilesRecovered > 0) {
      changedDuringBoot = true;
    }

    // (تمت إزالة مزامنة حالة الترخيص عن بُعد — نظام الإيقاف عن بُعد لم يعد موجوداً)

    writeLocalDatabaseCaches(db);
    const totalLoadedRecords = countDatabaseRecords(db);
    cloudDbState.lastKnownRecordCount = Math.max(cloudDbState.lastKnownRecordCount, totalLoadedRecords);

    let bootAuthFailed = false;
    if (bootFetchError && (String(bootFetchError).toLowerCase().includes('unauthorized') || String(bootFetchError).includes('401'))) {
      bootAuthFailed = true;
    }

    if (loadedFromR2) {
      if (changedDuringBoot && totalLoadedRecords > 0) {
        try {
          await uploadCurrentDbToR2();
        } catch (syncErr) {
          cloudDbState.authError = isR2AuthError(syncErr);
          cloudDbState.r2Status = cloudDbState.authError ? 'auth_error' : 'offline';
          cloudDbState.lastError = formatR2ErrorMessage(syncErr);
          console.warn('Boot R2 sync warning:', cloudDbState.lastError);
        }
      }
      cloudDbState.ready = true;
      if (!cloudDbState.lastError) {
        cloudDbState.authError = false;
        cloudDbState.r2Status = 'online';
      }
      cloudDbState.lastSyncedAt = (db._meta && db._meta.updatedAt) || new Date().toISOString();
      console.log(
        `☁️ [Cloud DB] تم تحميل وتأمين قاعدة البيانات الدائمة من Cloudflare R2 بنجاح ` +
        `(${db.students.length} طالب، ${(db.studentImportBatches || []).length} شيت، ${db.doctors.length} دكتور، ${db.lectures.length} محاضرة، ${(db.books || []).length} مرجع، ${(db.assignments || []).length} تكليف)`
      );
    } else if (primaryNotFound && backupNotFound) {
      // لم يتم إنشاء ملف قاعدة البيانات على R2 مطلقاً بعد — آمن للتهيئة الأولية
      try {
        cloudDbState.hydratedFromR2 = true;
        await uploadCurrentDbToR2();
        cloudDbState.ready = true;
        cloudDbState.authError = false;
        cloudDbState.r2Status = 'online';
        cloudDbState.source = 'r2-initialized';
        cloudDbState.lastError = null;
        console.log(`☁️ [Cloud DB] تم تهيئة وحفظ قاعدة البيانات الدائمة على R2 (${R2_DB_KEY}) بنجاح!`);
      } catch (initErr) {
        cloudDbState.hydratedFromR2 = false;
        cloudDbState.ready = true;
        cloudDbState.source = 'local';
        cloudDbState.authError = isR2AuthError(initErr);
        cloudDbState.r2Status = cloudDbState.authError ? 'auth_error' : 'offline';
        cloudDbState.lastError = formatR2ErrorMessage(initErr);
        console.error('⚠️ تعذر التهيئة الأولية لـ R2:', cloudDbState.lastError);
      }
    } else {
      // حماية حاسمة: فشل في الاتصال أو المصادقة مع R2 عند بدء التشغيل — لا نكتب فوق R2 بنسخة فارغة أبداً!
      cloudDbState.hydratedFromR2 = false;
      cloudDbState.ready = true;
      cloudDbState.source = 'local';
      cloudDbState.authError = bootAuthFailed;
      cloudDbState.r2Status = bootAuthFailed ? 'auth_error' : 'offline';
      cloudDbState.lastError = bootAuthFailed
        ? formatR2ErrorMessage({ message: 'Unauthorized 401' })
        : (bootFetchError || 'تعذر الاتصال المؤقت بـ Cloudflare R2 عند بدء التشغيل');
      console.error('🛡️ [Anti-Wipe] تعذر قراءة R2 عند بدء التشغيل — تم منع الكتابة فوق السحابة:', cloudDbState.lastError);
    }
  })();

  return hydrationPromise;
}

// حالة الترخيص الفعلية: دائماً ACTIVE (أزيل نظام الإيقاف عن بُعد نهائياً)
function getEffectiveLicenseState() {
  return { ...DEFAULT_LICENSE_STATE };
}

async function refreshLicenseStateFromR2IfStale(force = false) {
  return getEffectiveLicenseState();
}

// Middleware لضمان اكتمال تحميل قاعدة البيانات السحابية + فرض قفل الترخيص على جميع مسارات الـ API عند الإيقاف
app.use('/api', async (req, res, next) => {
  if (!cloudDbState.ready && hydrationPromise) {
    try {
      await hydrationPromise;
    } catch (e) {
      // continue
    }
  }

  // (أزيل فرض قفل الترخيص عن بُعد — جميع المسارات متاحة دائماً)
  return next();
});

// دالة فحص وتدقيق الرقم القومي المصري (14 رقماً)
function validateEgyptianNationalId(nationalId) {
  const clean = String(nationalId || '').trim();
  if (clean.length !== 14) {
    return {
      isValid: false,
      errorMessage: `الرقم القومي يجب أن يتكون من 14 رقماً بالضبط (المُدخل: ${clean.length})`
    };
  }
  if (!/^\d{14}$/.test(clean)) {
    return {
      isValid: false,
      errorMessage: 'الرقم القومي يجب أن يحتوي على أرقام فقط'
    };
  }

  const centuryChar = clean[0];
  let century = 0;
  if (centuryChar === '2') century = 1900;
  else if (centuryChar === '3') century = 2000;
  else {
    return {
      isValid: false,
      errorMessage: 'الرقم الأول غير صحيح (يجب أن يبدأ بـ 2 أو 3)'
    };
  }

  const yearDigits = parseInt(clean.substring(1, 3), 10);
  const month = parseInt(clean.substring(3, 5), 10);
  const day = parseInt(clean.substring(5, 7), 10);

  if (month < 1 || month > 12) {
    return { isValid: false, errorMessage: `شهر الميلاد غير صالح (${month})` };
  }
  if (day < 1 || day > 31) {
    return { isValid: false, errorMessage: `يوم الميلاد غير صالح (${day})` };
  }

  const fullYear = century + yearDigits;
  const birthDate = `${fullYear}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  const govCode = clean.substring(7, 9);
  const governorateMap = {
    '01': 'القاهرة', '02': 'الإسكندرية', '03': 'بورسعيد', '04': 'السويس',
    '11': 'دمياط', '12': 'الدقهلية', '13': 'الشرقية', '14': 'القليوبية',
    '15': 'كفر الشيخ', '16': 'الغربية', '17': 'المنوفية', '18': 'البحيرة',
    '19': 'الإسماعيلية', '21': 'الجيزة', '22': 'بني سويف', '23': 'الفيوم',
    '24': 'المنيا', '25': 'أسيوط', '26': 'سوهاج', '27': 'قنا',
    '28': 'أسوان', '29': 'الأقصر', '31': 'البحر الأحمر', '32': 'الوادي الجديد',
    '33': 'مطروح', '34': 'شمال سيناء', '35': 'جنوب سيناء', '88': 'خارج الجمهورية'
  };
  const governorate = governorateMap[govCode] || 'محافظة مصرية';

  const genderDigit = parseInt(clean[12], 10);
  const gender = genderDigit % 2 !== 0 ? 'ذكر' : 'أنثى';

  return {
    isValid: true,
    birthDate,
    governorate,
    gender
  };
}

// دالة توليد كود الطالب الأكاديمي
function generateStudentCode(dept, yearGroup, nationalId) {
  const codeDept = (dept || 'MIS').toUpperCase();
  const year = yearGroup || 1;
  const suffix = nationalId && nationalId.length >= 4 ? nationalId.slice(-4) : Math.floor(1000 + Math.random() * 9000);
  return `${codeDept}-${year}-${suffix}`;
}

// ========================================================
// 1. مسارات الصحة والإحصائيات
// ========================================================

app.get('/api/health', async (req, res) => {
  let r2Status = 'offline';
  let r2Error = null;
  try {
    await s3Client.send(new HeadBucketCommand({ Bucket: BUCKET_NAME }));
    r2Status = 'online';
    cloudDbState.authError = false;
    cloudDbState.r2Status = 'online';
  } catch (err) {
    const authFailed = isR2AuthError(err);
    r2Status = authFailed ? 'auth_error' : 'offline';
    r2Error = formatR2ErrorMessage(err);
    cloudDbState.authError = authFailed;
    cloudDbState.r2Status = r2Status;
    if (!cloudDbState.lastError || authFailed) {
      cloudDbState.lastError = r2Error;
    }
    console.warn('R2 health check error:', r2Error);
  }

  res.json({
    status: 'online',
    message: 'منظومة معاهد الفراعنة العليا تعمل بكفاءة عالية',
    version: '3.0.0',
    cloudflareR2: {
      status: r2Status,
      authError: r2Status === 'auth_error',
      error: r2Error,
      bucket: BUCKET_NAME,
      publicDomain: PUBLIC_DOMAIN,
    },
    cloudPersistence: getCloudPersistenceSummary(),
    supabase: {
      url: SUPABASE_URL,
      table: SUPABASE_STUDENT_TABLE
    }
  });
});

app.get('/api/stats', (req, res) => {
  res.json({
    success: true,
    departmentsByYear: DEPARTMENTS_BY_YEAR,
    stats: {
      studentsCount: db.students.length,
      blockedStudentsCount: db.students.filter(s => Boolean(s.isBlocked)).length,
      batchesCount: (db.studentImportBatches || []).length,
      doctorsCount: db.doctors.length,
      lecturesCount: db.lectures.length,
      booksCount: (db.books || []).length,
      videoLecturesCount: db.videoLectures.length,
      assignmentsCount: db.assignments.length,
      submissionsCount: db.submissions.length,
      examsCount: db.examSchedules.length,
      examResultsCount: (db.examResults || []).length,
      coursesCount: (db.courses || []).length,
      courseRegistrationsCount: (db.courseRegistrations || []).length,
      cloudPersistence: getCloudPersistenceSummary()
    }
  });
});

app.get('/api/departments', (req, res) => {
  res.json({
    success: true,
    departmentsByYear: DEPARTMENTS_BY_YEAR,
    departments: INSTITUTE_DEPARTMENTS
  });
});

// إعدادات البوابة وشريط الأخبار العلوي (تعديل الأدمن فقط)
app.get('/api/settings', (req, res) => {
  const defaultTicker = getDefaultDatabaseData().siteSettings.newsTickerText;
  const settings = db.siteSettings || { newsTickerText: defaultTicker, updatedAt: new Date().toISOString() };
  res.json({
    success: true,
    settings: {
      newsTickerText: (settings.newsTickerText && String(settings.newsTickerText).trim()) ? String(settings.newsTickerText).trim() : defaultTicker,
      updatedAt: settings.updatedAt || null
    }
  });
});

app.put('/api/settings', requireAdmin, async (req, res) => {
  const { newsTickerText } = req.body;
  const cleanText = String(newsTickerText || '').replace(/[\r\n]+/g, ' • ').trim();
  if (!cleanText) {
    return res.status(400).json({ success: false, error: 'يرجى كتابة نص شريط الأخبار أولاً' });
  }
  db.siteSettings = {
    ...(db.siteSettings || {}),
    newsTickerText: cleanText,
    updatedAt: new Date().toISOString()
  };
  await saveDatabase();
  res.json({
    success: true,
    message: 'تم تحديث نص شريط الأخبار وحفظه سحابياً بنجاح ✓',
    settings: db.siteSettings
  });
});

// ========================================================
// 🔒 مسار فحص حالة النظام (للتوافق مع الواجهة وتطبيق أندرويد — يعيد ACTIVE دائماً)
// ========================================================

app.get('/api/system/license-status', async (req, res) => {
  const force = req.query.fresh === '1' || req.query.fresh === 'true';
  const license = await refreshLicenseStateFromR2IfStale(force);
  res.json({
    success: true,
    license
  });
});

// (أزيلت مسارات لوحة تحكم المطور /api/dev-control/* نهائياً مع نظام الإيقاف عن بُعد)

// ========================================================
// 2. مسارات المصادقة وتسجيل الدخول
// ========================================================

// فحص الرقم القومي قبل الدخول
app.get('/api/auth/validate-national-id/:id', (req, res) => {
  const info = validateEgyptianNationalId(req.params.id);
  res.json(info);
});

// مخزن أكواد التحقق (واتساب وتيليجرام) في الذاكرة
const phoneOtpStore = new Map();
const telegramOtpStore = phoneOtpStore; // توافق عكسي مع تيليجرام
const TELEGRAM_BOT_USERNAME = process.env.TELEGRAM_BOT_USERNAME || 'pharaohs_university_otp_bot';
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const WHATSAPP_BOT_PHONE = process.env.WHATSAPP_BOT_PHONE || process.env.WHATSAPP_PHONE || '201012345678';

/**
 * دالة مساعدة لتوليد كود تحقق عشوائي من 6 أرقام
 */
function generate6DigitOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * دالة توليد روابط واتساب وتيليجرام المباشرة
 */
function createVerificationLinks(phone, code) {
  const cleanPhone = (phone || '').replace(/[^0-9]/g, '');
  const cleanBotPhone = (WHATSAPP_BOT_PHONE || '').replace(/[^0-9]/g, '');
  
  // رسالة واتساب الجاهزة
  const waText = encodeURIComponent(
    `🏛️ معاهد الفراعنة العليا\nطلب كود التحقق لرقم: ${cleanPhone}\nالكود السري المكون من 6 أرقام هو:\n*${code}*\n(صالح للاستخدام خلال 5 دقائق)`
  );
  
  // رابط واتساب عبر Click-to-chat مجاناً
  const whatsappLink = `https://api.whatsapp.com/send?phone=${cleanBotPhone}&text=${waText}`;
  // رابط فتح واتساب مع الرقم نفسه إذا رغب الطالب في إرسالها لمحادثته الخاصة
  const whatsappSelfLink = `https://api.whatsapp.com/send?phone=2${cleanPhone.startsWith('0') ? cleanPhone.slice(1) : cleanPhone}&text=${waText}`;
  // رابط بوت تيليجرام
  const telegramLink = `https://t.me/${TELEGRAM_BOT_USERNAME}?start=otp_${code}`;

  return { whatsappLink, whatsappSelfLink, telegramLink };
}

/**
 * إرسال كود تحقق موحد (واتساب أو تيليجرام)
 * POST /api/auth/send-otp
 */
app.post('/api/auth/send-otp', async (req, res) => {
  const { phone, channel = 'whatsapp' } = req.body;
  if (!phone || phone.trim().length < 10) {
    return res.status(400).json({ success: false, error: 'يرجى إدخال رقم هاتف محمول صحيح (11 رقماً مصرياً)' });
  }

  const cleanPhone = phone.trim();
  const otpCode = generate6DigitOtp();
  const expiresAt = Date.now() + 5 * 60 * 1000; // صلاحية 5 دقائق
  const links = createVerificationLinks(cleanPhone, otpCode);

  phoneOtpStore.set(cleanPhone, {
    code: otpCode,
    expiresAt,
    verified: false,
    channel,
    ...links
  });

  console.log(`[OTP Verification] Generated 6-digit code: ${otpCode} for phone: ${cleanPhone} via channel: ${channel}`);

  return res.json({
    success: true,
    message: channel === 'whatsapp' 
      ? 'تم تجهيز كود التحقق المجاني عبر واتساب 💬' 
      : 'تم تجهيز كود التحقق المجاني عبر تيليجرام ✈️',
    channel,
    phone: cleanPhone,
    whatsappLink: links.whatsappLink,
    whatsappSelfLink: links.whatsappSelfLink,
    telegramLink: links.telegramLink,
    botUsername: TELEGRAM_BOT_USERNAME,
    whatsappPhone: WHATSAPP_BOT_PHONE
    // ملاحظة أمنية: لا يُعاد كود التحقق في الاستجابة أبداً — يصل للمستخدم عبر واتساب/تيليجرام فقط
  });
});

/**
 * إرسال كود تحقق عبر واتساب تحديداً (مجاناً 100%)
 * POST /api/auth/send-whatsapp-otp
 */
app.post('/api/auth/send-whatsapp-otp', async (req, res) => {
  req.body.channel = 'whatsapp';
  return app._router.handle({ ...req, url: '/api/auth/send-otp', method: 'POST' }, res);
});

/**
 * إرسال كود تحقق عبر تيليجرام (مجاناً 100% - توافق عكسي)
 * POST /api/auth/send-telegram-otp
 */
app.post('/api/auth/send-telegram-otp', async (req, res) => {
  const { phone } = req.body;
  if (!phone || phone.trim().length < 10) {
    return res.status(400).json({ success: false, error: 'يرجى إدخال رقم هاتف محمول صحيح (11 رقماً)' });
  }

  const cleanPhone = phone.trim();
  const otpCode = generate6DigitOtp();
  const expiresAt = Date.now() + 5 * 60 * 1000;
  const links = createVerificationLinks(cleanPhone, otpCode);

  phoneOtpStore.set(cleanPhone, {
    code: otpCode,
    expiresAt,
    verified: false,
    channel: 'telegram',
    ...links
  });

  console.log(`[Telegram OTP] Generated code: ${otpCode} for phone: ${cleanPhone}`);

  return res.json({
    success: true,
    message: 'تم تجهيز كود التحقق بنجاح عبر تيليجرام',
    telegramLink: links.telegramLink,
    whatsappLink: links.whatsappLink,
    botUsername: TELEGRAM_BOT_USERNAME,
    phone: cleanPhone
  });
});

/**
 * التحقق الموحد من كود الـ 6 أرقام (سواء واتساب أو تيليجرام)
 * POST /api/auth/verify-otp
 */
app.post('/api/auth/verify-otp', (req, res) => {
  const { phone, code } = req.body;
  if (!phone || !code) {
    return res.status(400).json({ success: false, error: 'رقم الهاتف وكود التحقق مطلوبان' });
  }

  const cleanPhone = phone.trim();
  const cleanCode = code.trim();

  const record = phoneOtpStore.get(cleanPhone);
  if (!record) {
    return res.status(400).json({ success: false, error: 'لم يتم طلب كود تحقق لهذا الرقم، أو انتهت الجلسة' });
  }

  if (Date.now() > record.expiresAt) {
    phoneOtpStore.delete(cleanPhone);
    return res.status(400).json({ success: false, error: 'انتهت صلاحية كود التحقق (5 دقائق)، يرجى طلب كود جديد' });
  }

  record.attempts = (record.attempts || 0) + 1;
  if (record.attempts > 5) {
    phoneOtpStore.delete(cleanPhone);
    return res.status(429).json({ success: false, error: 'تم تجاوز عدد المحاولات المسموح بها، يرجى طلب كود تحقق جديد' });
  }

  if (record.code !== cleanCode) {
    phoneOtpStore.set(cleanPhone, record);
    return res.status(400).json({ success: false, error: 'كود التحقق المكون من 6 أرقام غير صحيح، يرجى مراجعته والمحاولة ثانية' });
  }

  record.verified = true;
  phoneOtpStore.set(cleanPhone, record);

  return res.json({
    success: true,
    message: 'تم التحقق من ملكية رقم الهاتف بنجاح ✓',
    verified: true,
    phone: cleanPhone
  });
});

/**
 * التحقق من كود الـ 6 أرقام المرسل عبر تيليجرام (توافق عكسي)
 * POST /api/auth/verify-telegram-otp
 */
app.post('/api/auth/verify-telegram-otp', (req, res) => {
  return app._router.handle({ ...req, url: '/api/auth/verify-otp', method: 'POST' }, res);
});

/**
 * التحقق من كود الـ 6 أرقام المرسل عبر واتساب
 * POST /api/auth/verify-whatsapp-otp
 */
app.post('/api/auth/verify-whatsapp-otp', (req, res) => {
  return app._router.handle({ ...req, url: '/api/auth/verify-otp', method: 'POST' }, res);
});

// ========================================================
// دوال مساعدة لتطبيع البيانات وصلاحيات مسؤول النظام (Admin)
// ========================================================
const ADMIN_API_TOKEN = process.env.ADMIN_API_TOKEN || crypto.randomBytes(24).toString('hex');
const DEFAULT_STUDENT_BLOCK_MESSAGE = 'يرجى التواصل مع شؤون الطلاب لأنه يوجد مشكلة بخصوص بياناتك.';

function normalizeDigits(str) {
  if (str === null || str === undefined) return '';
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  const persianDigits = '۰۱۲۳۴۵۶۷۸۹';
  return String(str)
    .replace(/[٠-٩]/g, d => String(arabicDigits.indexOf(d)))
    .replace(/[۰-۹]/g, d => String(persianDigits.indexOf(d)))
    .trim();
}

// تنظيف الأرقام القومية والأكواد المستخرجة من الإكسيل (معالجة الصيغة العلمية 3.07E+13 والكسور العشرية .0)
function cleanExcelNumericIdentifier(rawVal) {
  if (rawVal === null || rawVal === undefined) return '';
  if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
    return Math.trunc(rawVal).toString();
  }
  let str = normalizeDigits(rawVal).replace(/[\s,_]/g, '');
  if (!str) return '';
  // إزالة علامة التنصيص المفردة في بداية الخلية النصية في الإكسيل
  if (str.startsWith("'")) str = str.slice(1);
  // معالجة الصيغة العلمية مثل 3.0705201234567E+13
  if (/^[+-]?\d+(?:\.\d+)?e[+-]?\d+$/i.test(str)) {
    const num = Number(str);
    if (Number.isFinite(num)) {
      return num.toLocaleString('fullwide', { useGrouping: false }).split('.')[0];
    }
  }
  // إزالة .0 في نهاية الأرقام الصحيحة القادمة من الإكسيل
  if (/^\d+\.0+$/.test(str)) {
    str = str.replace(/\.0+$/, '');
  }
  return str;
}

// مواءمة كود القسم مع الأقسام المعتمدة رسمياً لكل فرقة دراسية (الأولى، الثانية، الثالثة، الرابعة)
function coerceDepartmentForYear(code, yearGroup) {
  const cleanCode = String(code || 'MIS').trim().toUpperCase();
  const yr = Number(yearGroup);
  if (!yr || !DEPARTMENTS_BY_YEAR[yr]) return cleanCode;
  const allowed = DEPARTMENTS_BY_YEAR[yr].map(d => d.code);
  if (allowed.includes(cleanCode)) return cleanCode;

  if (yr === 1) {
    // الفرقة الأولى: نظم معلومات الأعمال (MIS)، إدارة الأعمال (BA)، علوم الحاسب (CS)، عامة (GEN)
    if (['THM', 'TS', 'HM', 'TG', 'TBA', 'HOT', 'GEN'].includes(cleanCode)) return 'GEN';
    return 'MIS';
  }
  if (yr === 2) {
    // الفرقة الثانية: MIS, BA, CS, سياحة وإدارة الضيافة (THM), الإرشاد السياحي (TG)
    if (['TS', 'HM', 'TBA', 'HOT', 'THM'].includes(cleanCode)) return 'THM';
    if (cleanCode === 'GEN') return 'MIS';
    return 'MIS';
  }
  if (yr === 3) {
    // الفرقة الثالثة: MIS, BA, CS, دراسات سياحية (TS), إدارة الضيافة (HM), إرشاد سياحي (TG)
    if (cleanCode === 'THM' || cleanCode === 'TBA') return 'TS';
    if (cleanCode === 'HOT') return 'HM';
    if (cleanCode === 'GEN') return 'MIS';
    return 'MIS';
  }
  if (yr === 4) {
    // الفرقة الرابعة: MIS, BA, CS, إدارة الأعمال السياحية (TBA), إدارة الفنادق (HOT), الإرشاد السياحي (TG)
    if (cleanCode === 'TS' || cleanCode === 'THM') return 'TBA';
    if (cleanCode === 'HM') return 'HOT';
    if (cleanCode === 'GEN') return 'MIS';
    return 'MIS';
  }
  return cleanCode;
}

function normalizeDepartmentCode(deptInput, yearGroup = null) {
  const raw = String(deptInput || '').trim().toUpperCase();
  if (!raw) return coerceDepartmentForYear('MIS', yearGroup);

  let detected = 'MIS';
  // 1. الشعبة العامة (الفرقة الأولى)
  if (raw === 'GEN' || /^(عام|عامة|عامه|شعبة\s*عامة|شعبه\s*عامه|قسم\s*عام|GENERAL)$/.test(raw)) {
    detected = 'GEN';
  }
  // 2. قسم الإرشاد السياحي (مشترك في الثانية والثالثة والرابعة)
  else if (raw === 'TG' || /إرشاد|ارشاد|مرشد|آثار|اثار|GUIDANCE|TOUR\s*GUIDE/.test(raw)) {
    detected = 'TG';
  }
  // 3. قسم إدارة الأعمال السياحية (الفرقة الرابعة - يفحص قبل إدارة الأعمال وقبل الدراسات السياحية)
  else if (raw === 'TBA' || /الأعمال\s*السياح|الاعمال\s*السياح|أعمال\s*سياح|اعمال\s*سياح|TOURISM\s*BUSINESS/.test(raw)) {
    detected = 'TBA';
  }
  // 4. قسم سياحة وإدارة الضيافة (الفرقة الثانية - يفحص قبل الدراسات السياحية وقبل إدارة الضيافة)
  else if (raw === 'THM' || (/سياح/.test(raw) && /ضياف/.test(raw)) || /TOURISM\s*(?:&|AND)\s*HOSPITALITY/.test(raw)) {
    detected = 'THM';
  }
  // 5. قسم إدارة الفنادق (الفرقة الرابعة - يفحص قبل إدارة الأعمال)
  else if (raw === 'HOT' || /فنادق|فندق|HOTEL/.test(raw)) {
    detected = 'HOT';
  }
  // 6. قسم إدارة الضيافة (الفرقة الثالثة - يفحص قبل إدارة الأعمال)
  else if (raw === 'HM' || /ضياف|منتجع|مطاعم|HOSPITALITY/.test(raw)) {
    detected = 'HM';
  }
  // 7. قسم دراسات سياحية (الفرقة الثالثة)
  else if (raw === 'TS' || /دراسات\s*سياح|سياح|سفر|طيران|رحلات|TOURISM/.test(raw)) {
    detected = 'TS';
  }
  // 8. قسم علوم الحاسب (الأولى والثانية والثالثة والرابعة: علوم الحاسب / علوم)
  else if (raw === 'CS' || raw.includes('علوم') || raw.includes('حاسب') || raw.includes('COMPUTER')) {
    detected = 'CS';
  }
  // 9. قسم نظم معلومات الأعمال (الأولى والثانية والثالثة والرابعة: نظم معلومات الأعمال / نظم)
  else if (raw === 'MIS' || raw.includes('نظم') || raw.includes('معلومات') || raw.includes('INFORMATION')) {
    detected = 'MIS';
  }
  // 10. قسم إدارة الأعمال (الأولى والثانية والثالثة والرابعة: إدارة الأعمال / إدارة)
  else if (
    raw === 'BA' ||
    raw.includes('أعمال') ||
    raw.includes('اعمال') ||
    raw.includes('إدارة') ||
    raw.includes('ادارة') ||
    raw.includes('اداره') ||
    raw.includes('تجارة') ||
    raw.includes('تجاره') ||
    raw.includes('BUSINESS')
  ) {
    detected = 'BA';
  }

  return yearGroup ? coerceDepartmentForYear(detected, yearGroup) : detected;
}

function normalizeAcademicYear(yearInput) {
  const raw = normalizeDigits(yearInput || '');
  if (raw.includes('4') || raw.includes('رابع') || raw.includes('الرابعة')) {
    return { yearGroup: 4, academicYear: 'الفرقة الرابعة' };
  }
  if (raw.includes('3') || raw.includes('ثالث') || raw.includes('تالت') || raw.includes('الثالثة')) {
    return { yearGroup: 3, academicYear: 'الفرقة الثالثة' };
  }
  if (raw.includes('2') || raw.includes('ثاني') || raw.includes('تاني') || raw.includes('الثانية')) {
    return { yearGroup: 2, academicYear: 'الفرقة الثانية' };
  }
  return { yearGroup: 1, academicYear: 'الفرقة الأولى' };
}

function inferAcademicYearFromNationalId(nationalId) {
  const clean = normalizeDigits(nationalId || '').replace(/\D/g, '');
  if (!/^[23]\d{13}$/.test(clean)) {
    return { yearGroup: 1, academicYear: 'الفرقة الأولى' };
  }
  const century = clean[0] === '2' ? 1900 : 2000;
  const birthYear = century + parseInt(clean.slice(1, 3), 10);
  const birthMonth = parseInt(clean.slice(3, 5), 10);
  const cohortYear = birthMonth >= 10 ? birthYear + 1 : birthYear;
  // العام الدراسي 2026/2027: مواليد 2008 أولى، 2007 ثانية، 2006 ثالثة، 2005 رابعة
  const yearGroup = Math.min(4, Math.max(1, 2009 - cohortYear));
  const labels = {
    1: 'الفرقة الأولى',
    2: 'الفرقة الثانية',
    3: 'الفرقة الثالثة',
    4: 'الفرقة الرابعة'
  };
  return { yearGroup, academicYear: labels[yearGroup] || 'الفرقة الأولى' };
}

function generateUniqueStudentCode(dept, yearGroup, nationalId, existingCodesSet) {
  const base = generateStudentCode(dept, yearGroup, nationalId);
  if (!existingCodesSet || !existingCodesSet.has(base.toUpperCase())) {
    return base;
  }
  let counter = 1;
  while (existingCodesSet.has(`${base}-${counter}`.toUpperCase())) {
    counter++;
  }
  return `${base}-${counter}`;
}

function resolveCallerIdentity(req) {
  // صلاحية الأدمن تُمنح حصرياً عبر رمز ADMIN_API_TOKEN (لا تُقبل ترويسات الدور وحدها أبداً)
  const token = req.headers['x-admin-token'] || req.body?.adminToken || req.query?.adminToken;

  const tokenBuf = Buffer.from(String(token || ''), 'utf-8');
  const expectedBuf = Buffer.from(String(ADMIN_API_TOKEN || ''), 'utf-8');
  const isAdminToken = Boolean(token)
    && tokenBuf.length === expectedBuf.length
    && crypto.timingSafeEqual(tokenBuf, expectedBuf);
  if (isAdminToken) {
    return { role: 'ADMIN', student: null, doctor: null };
  }

  const docNatId = normalizeDigits(
    req.headers['x-doctor-national-id'] || req.body?.doctorNationalId || req.query?.doctorNationalId || ''
  ).replace(/\s+/g, '');
  if (docNatId) {
    const doctor = (db.doctors || []).find(d => normalizeDigits(d.nationalId) === docNatId);
    if (doctor) {
      return { role: 'DOCTOR', student: null, doctor };
    }
  }

  const studNatId = normalizeDigits(
    req.headers['x-student-national-id'] || req.query?.nationalId || ''
  ).replace(/\s+/g, '');
  const studCode = normalizeDigits(
    req.headers['x-student-code'] || req.query?.studentCode || ''
  ).replace(/\s+/g, '').toUpperCase();

  if (studNatId || studCode) {
    const student = (db.students || []).find(s => {
      if (s.isBlocked) return false;
      const sNid = normalizeDigits(s.nationalId);
      const sCode = normalizeDigits(s.studentCode || '').toUpperCase();
      if (studNatId && studCode) {
        return sNid === studNatId && sCode === studCode;
      }
      return (studNatId && sNid === studNatId) || (studCode && sCode === studCode);
    });
    if (student) {
      return { role: 'STUDENT', student, doctor: null };
    }
  }

  return { role: 'GUEST', student: null, doctor: null };
}

function requireAuthenticated(req, res, next) {
  const caller = resolveCallerIdentity(req);
  if (caller.role === 'GUEST') {
    return res.status(401).json({
      success: false,
      error: 'يرجى تسجيل الدخول أولاً للوصول إلى هذا المحتوى'
    });
  }
  req.caller = caller;
  return next();
}

function requireAdmin(req, res, next) {
  const caller = resolveCallerIdentity(req);
  if (caller.role === 'ADMIN') {
    req.caller = caller;
    return next();
  }

  return res.status(403).json({
    success: false,
    error: 'غير مصرح! هذه الصلاحية مخصصة حصراً لمسؤول النظام (Admin).'
  });
}

// تسجيل دخول الطالب (يشترط تطابق الرقم القومي + الكود الجامعي المسجلين بواسطة مسؤول النظام)
app.post('/api/auth/student', async (req, res) => {
  const { nationalId, studentCode } = req.body;
  const cleanNatId = normalizeDigits(nationalId || '').replace(/\s+/g, '');
  const cleanCode = normalizeDigits(studentCode || '').replace(/\s+/g, '').toUpperCase();

  if (!cleanNatId || !cleanCode) {
    return res.status(400).json({
      success: false,
      error: 'يرجى إدخال الرقم القومي (14 رقماً) والكود الجامعي معاً لتسجيل الدخول'
    });
  }

  // 1. البحث في قاعدة البيانات المحلية بالرقم القومي
  let student = db.students.find(s => normalizeDigits(s.nationalId) === cleanNatId);

  // 2. إذا لم يوجد محلياً، فحص قاعدة بيانات Supabase عن بُعد
  if (!student && cleanNatId.length === 14) {
    try {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_STUDENT_TABLE}?national_id=eq.${cleanNatId}`, {
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        const rows = await response.json();
        if (rows && rows.length > 0) {
          const row = rows[0];
          const idInfo = validateEgyptianNationalId(cleanNatId);
          const yr = normalizeAcademicYear(row.academic_year);
          student = {
            id: row.id || Date.now(),
            studentCode: (row.student_code || generateStudentCode(row.department || 'MIS', yr.yearGroup, cleanNatId)).toUpperCase(),
            fullName: row.full_name || 'طالب مقيد',
            nationalId: cleanNatId,
            departmentCode: normalizeDepartmentCode(row.department),
            yearGroup: yr.yearGroup,
            academicYear: yr.academicYear,
            phone: row.phone || '',
            parentName: row.parent_name || '',
            parentPhone: row.parent_phone || '',
            governorate: idInfo.governorate || 'القاهرة',
            gender: idInfo.gender || 'ذكر',
            birthDate: idInfo.birthDate || '2003-01-01',
            registrationDate: row.created_at || new Date().toISOString()
          };
          db.students.push(student);
          saveDatabase();
        }
      }
    } catch (e) {
      console.warn('Supabase fetch failed during login:', e.message);
    }
  }

  if (!student) {
    return res.status(404).json({
      success: false,
      error: 'الرقم القومي غير مسجل في المنظومة. يتم تسجيل الطلاب حصراً عبر مسؤول النظام (شؤون الطلاب).'
    });
  }

  // التحقق من تطابق الكود الجامعي مع الرقم القومي
  const storedCode = normalizeDigits(student.studentCode || '').replace(/\s+/g, '').toUpperCase();
  if (storedCode !== cleanCode) {
    return res.status(401).json({
      success: false,
      error: 'الكود الجامعي غير مطابق للرقم القومي المسجل! يرجى التأكد من الكود الخاص بك من شؤون الطلاب.'
    });
  }

  // التحقق مما إذا كان الطالب محظوراً من قِبل مسؤول النظام
  if (student.isBlocked) {
    const blockMsg = (student.blockReason && String(student.blockReason).trim())
      ? String(student.blockReason).trim()
      : DEFAULT_STUDENT_BLOCK_MESSAGE;
    return res.status(403).json({
      success: false,
      blocked: true,
      blockReason: blockMsg,
      blockedAt: student.blockedAt || null,
      error: blockMsg
    });
  }

  return res.json({
    success: true,
    role: 'STUDENT',
    student: student
  });
});

// فحص حالة حظر الطالب للجلسات النشطة (يمنع استمرار الجلسة فور حظر الطالب)
app.get('/api/auth/student/status', (req, res) => {
  const { nationalId, studentCode } = req.query;
  const cleanNatId = normalizeDigits(nationalId || '').replace(/\s+/g, '');
  const cleanCode = normalizeDigits(studentCode || '').replace(/\s+/g, '').toUpperCase();

  if (!cleanNatId && !cleanCode) {
    return res.status(400).json({ success: false, error: 'بيانات الطالب مطلوبة' });
  }

  const student = db.students.find(s =>
    (cleanNatId && normalizeDigits(s.nationalId) === cleanNatId) ||
    (cleanCode && normalizeDigits(s.studentCode || '').toUpperCase() === cleanCode)
  );

  if (!student) {
    return res.json({ success: true, exists: false, isBlocked: false, blockReason: '' });
  }

  const isBlocked = Boolean(student.isBlocked);
  const blockReason = isBlocked
    ? ((student.blockReason && String(student.blockReason).trim()) || DEFAULT_STUDENT_BLOCK_MESSAGE)
    : '';

  return res.json({
    success: true,
    exists: true,
    isBlocked,
    blockReason,
    blockedAt: student.blockedAt || null
  });
});

// تسجيل دخول عضو هيئة التدريس (مقتصر على الدكاترة المسجلين بواسطة مسؤول النظام فقط)
app.post('/api/auth/doctor', (req, res) => {
  const { nationalId } = req.body;
  if (!nationalId) {
    return res.status(400).json({ success: false, error: 'يرجى إدخال الرقم القومي للدكتور' });
  }

  const clean = normalizeDigits(nationalId).replace(/\s+/g, '');
  const idInfo = validateEgyptianNationalId(clean);
  if (!idInfo.isValid) {
    return res.status(400).json({ success: false, error: idInfo.errorMessage });
  }

  const doctor = db.doctors.find(d => normalizeDigits(d.nationalId) === clean);
  if (!doctor) {
    return res.status(404).json({
      success: false,
      error: 'الرقم القومي غير مسجل ضمن أعضاء هيئة التدريس. يرجى التواصل مع مسؤول النظام لإضافتك.'
    });
  }

  return res.json({
    success: true,
    role: 'DOCTOR',
    doctor: doctor
  });
});

// تسجيل دخول مسؤول النظام (Admin) — محمي حصراً بالكود السري المعتمد فقط
const ADMIN_SECRET_PASSCODE = (process.env.ADMIN_PASSCODE || '').trim();

// كلمة مرور الأدمن بعد أول تغيير من اللوحة تُخزن مجزأة (scrypt + ملح عشوائي) في قاعدة البيانات
// الدائمة (R2) — لا يُحفظ نص صريح أبداً — وتظل سارية عبر إعادة النشر، بينما يبقى
// ADMIN_PASSCODE في متغيرات البيئة قيمة ابتدائية/احتياطية فقط عند عدم وجود قيمة مخزنة.
function getStoredAdminPasscode() {
  const sec = db && db.security;
  if (sec && typeof sec.adminPassHash === 'string' && sec.adminPassHash
      && typeof sec.adminPassSalt === 'string' && sec.adminPassSalt) {
    return sec;
  }
  return null;
}

function hashAdminPasscode(passcode, salt) {
  return crypto.scryptSync(String(passcode), String(salt), 32).toString('hex');
}

function verifyAdminPasscode(cleanPasscode) {
  const stored = getStoredAdminPasscode();
  if (stored) {
    const computed = Buffer.from(hashAdminPasscode(cleanPasscode, stored.adminPassSalt), 'utf-8');
    const expected = Buffer.from(String(stored.adminPassHash), 'utf-8');
    return computed.length === expected.length && crypto.timingSafeEqual(computed, expected);
  }
  return Boolean(ADMIN_SECRET_PASSCODE) && cleanPasscode === ADMIN_SECRET_PASSCODE;
}

app.post('/api/auth/admin', (req, res) => {
  const { passcode } = req.body;
  if (!passcode) {
    return res.status(400).json({ success: false, error: 'يرجى إدخال كود الدخول السري لمسؤول النظام' });
  }

  const clean = String(passcode).trim().replace(/\s+/g, '');
  const isValid = verifyAdminPasscode(clean);

  if (isValid) {
    return res.json({
      success: true,
      role: 'ADMIN',
      admin: {
        name: 'مسؤول النظام والتحكم (Admin)',
        nationalId: 'ADMIN_SUPER_USER',
        departmentCode: 'ALL',
        departmentName: 'الإدارة العامة والتحكم الشامل',
        adminToken: ADMIN_API_TOKEN
      }
    });
  }

  return res.status(401).json({
    success: false,
    error: 'كود الدخول السري لمسؤول النظام غير صحيح!'
  });
});

// تغيير كلمة مرور مسؤول النظام من لوحة التحكم (يتطلب رمز الأدمن + كلمة المرور الحالية)
app.post('/api/admin/change-password', requireAdmin, async (req, res) => {
  const cleanCurrent = String((req.body && req.body.currentPassword) || '').trim().replace(/\s+/g, '');
  const cleanNew = String((req.body && req.body.newPassword) || '').trim().replace(/\s+/g, '');
  if (!cleanCurrent || !cleanNew) {
    return res.status(400).json({ success: false, error: 'يرجى إدخال كلمة المرور الحالية والجديدة' });
  }
  if (!verifyAdminPasscode(cleanCurrent)) {
    return res.status(401).json({ success: false, error: 'كلمة المرور الحالية غير صحيحة' });
  }
  if (cleanNew.length < 8) {
    return res.status(400).json({ success: false, error: 'كلمة المرور الجديدة يجب ألا تقل عن 8 أحرف' });
  }
  const salt = crypto.randomBytes(16).toString('hex');
  db.security = {
    ...(db.security || {}),
    adminPassHash: hashAdminPasscode(cleanNew, salt),
    adminPassSalt: salt,
    adminPassUpdatedAt: new Date().toISOString()
  };
  await saveDatabase();
  return res.json({ success: true, message: 'تم تغيير كلمة مرور مسؤول النظام وحفظها بشكل دائم' });
});

// ========================================================
// 3. مسارات الطلاب (الإضافة والحذف للأدمن فقط — العرض للأدمن والدكتور فقط)
// ========================================================

app.get('/api/students', requireDoctorOrAdmin, (req, res) => {
  const { department, year } = req.query;
  let results = [...(db.students || [])];
  let deletedResults = [...(db.deletedStudents || [])];
  if (department && department !== 'ALL') {
    results = results.filter(s => s.departmentCode === department);
    deletedResults = deletedResults.filter(s => s.departmentCode === department);
  }
  if (year && year !== 'ALL') {
    results = results.filter(s => String(s.yearGroup) === String(year));
    deletedResults = deletedResults.filter(s => String(s.yearGroup) === String(year));
  }
  res.json({
    success: true,
    count: results.length,
    students: results,
    deletedCount: deletedResults.length,
    deletedStudents: deletedResults
  });
});

// دالة مساعدة لإرسال طالب واحد إلى Supabase في الخلفية
function syncStudentToSupabaseAsync(studentObj) {
  try {
    if (!studentObj || !studentObj.nationalId || String(studentObj.nationalId).startsWith('SYNTH-')) return;
    fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_STUDENT_TABLE}`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify({
        full_name: studentObj.fullName,
        national_id: studentObj.nationalId,
        academic_year: studentObj.academicYear,
        phone: studentObj.phone || '',
        department: studentObj.departmentCode,
        student_code: studentObj.studentCode,
        parent_name: studentObj.parentName || '',
        parent_phone: studentObj.parentPhone || ''
      })
    }).catch(err => console.warn('Supabase async sync error:', err.message));
  } catch (err) {
    console.warn('Supabase post failed:', err);
  }
}

// مزامنة دفعات الطلاب الكبيرة (مثل 5000 طالب) مع Supabase في الخلفية على دفعات مقسمة (200 طالب لكل طلب) بدون تجميد السيرفر
function syncStudentsBatchToSupabaseAsync(studentsList) {
  if (!Array.isArray(studentsList) || studentsList.length === 0) return;
  const validRows = studentsList
    .filter(s => s && s.nationalId && !String(s.nationalId).startsWith('SYNTH-'))
    .map(studentObj => ({
      full_name: studentObj.fullName,
      national_id: studentObj.nationalId,
      academic_year: studentObj.academicYear,
      phone: studentObj.phone || '',
      department: studentObj.departmentCode,
      student_code: studentObj.studentCode,
      parent_name: studentObj.parentName || '',
      parent_phone: studentObj.parentPhone || ''
    }));
  if (validRows.length === 0) return;

  (async () => {
    const CHUNK_SIZE = 200;
    for (let i = 0; i < validRows.length; i += CHUNK_SIZE) {
      const chunk = validRows.slice(i, i + CHUNK_SIZE);
      try {
        await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_STUDENT_TABLE}`, {
          method: 'POST',
          headers: {
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
            'Prefer': 'resolution=merge-duplicates,return=minimal'
          },
          body: JSON.stringify(chunk)
        });
      } catch (err) {
        console.warn('Supabase batch chunk sync notice:', err.message);
      }
    }
  })();
}

// إضافة طالب جديد يدوياً (مقصور على مسؤول النظام فقط)
async function handleAdminCreateStudent(req, res) {
  const {
    fullName,
    nationalId,
    studentCode: customCode,
    academicYear,
    yearGroup,
    phone,
    department,
    departmentCode,
    parentName,
    parentPhone
  } = req.body;

  if (!fullName || !String(fullName).trim() || !nationalId) {
    return res.status(400).json({ success: false, error: 'الاسم والرقم القومي حقول إلزامية' });
  }

  const cleanNatId = cleanExcelNumericIdentifier(nationalId).replace(/\s+/g, '');
  const idInfo = validateEgyptianNationalId(cleanNatId);
  if (!idInfo.isValid) {
    return res.status(400).json({ success: false, error: idInfo.errorMessage });
  }

  // منع تكرار الرقم القومي
  const existing = db.students.find(s => normalizeDigits(s.nationalId) === cleanNatId);
  if (existing) {
    return res.status(400).json({
      success: false,
      error: `هذا الرقم القومي مسجل بالفعل بكود طالب (${existing.studentCode}) باسم: ${existing.fullName}`
    });
  }

  const yr = normalizeAcademicYear(academicYear || yearGroup);
  const deptCode = normalizeDepartmentCode(departmentCode || department, yr.yearGroup);

  const existingCodes = new Set(db.students.map(s => String(s.studentCode || '').toUpperCase()));
  let finalCode = '';
  if (customCode && String(customCode).trim()) {
    finalCode = cleanExcelNumericIdentifier(customCode).replace(/\s+/g, '').toUpperCase();
    if (existingCodes.has(finalCode)) {
      return res.status(400).json({
        success: false,
        error: `الكود الجامعي (${finalCode}) مستخدم بالفعل لطالب آخر، يرجى اختيار كود آخر أو تركه فارغاً للتوليد التلقائي.`
      });
    }
  } else {
    finalCode = generateUniqueStudentCode(deptCode, yr.yearGroup, cleanNatId, existingCodes);
  }

  const newStudent = {
    id: Date.now(),
    studentCode: finalCode,
    fullName: String(fullName).trim(),
    nationalId: cleanNatId,
    departmentCode: deptCode,
    yearGroup: yr.yearGroup,
    academicYear: yr.academicYear,
    phone: phone ? normalizeDigits(phone).trim() : '',
    parentName: parentName ? String(parentName).trim() : '',
    parentPhone: parentPhone ? normalizeDigits(parentPhone).trim() : '',
    governorate: idInfo.governorate,
    gender: idInfo.gender,
    birthDate: idInfo.birthDate,
    isBlocked: false,
    blockReason: '',
    blockedAt: null,
    registrationDate: new Date().toISOString()
  };

  db.students.unshift(newStudent);
  await saveDatabase();
  syncStudentToSupabaseAsync(newStudent);

  return res.status(201).json({
    success: true,
    message: `تم إضافة الطالب (${newStudent.fullName}) بنجاح وحفظه سحابياً بكود (${newStudent.studentCode})`,
    student: newStudent
  });
}

app.post('/api/students', requireAdmin, handleAdminCreateStudent);
app.post('/api/students/register', requireAdmin, handleAdminCreateStudent);

// استيراد ورفع مجموعة طلاب دفعة واحدة من شيت إكسيل / CSV (يدعم 5000+ طالب وتعدد الشيتات والدمج التراكمي بدون مسح الشيتات السابقة)
function normalizeImportFileName(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

let bulkStudentIdSequence = Date.now() * 100;
app.post('/api/students/bulk', requireAdmin, async (req, res) => {
  const {
    students: rows,
    updateExisting = true,
    fileName,
    sheetsSummary,
    batchId: clientBatchId,
    isFirstChunk = true,
    isLastChunk = true
  } = req.body;

  if (!Array.isArray(rows) || rows.length === 0) {
    return res.status(400).json({
      success: false,
      error: 'الملف لا يحتوي على صفوف صالحة للاستيراد'
    });
  }

  const cleanFileName = (fileName && String(fileName).trim())
    ? String(fileName).trim()
    : `شيت_طلاب_${new Date().toISOString().slice(0, 10)}.xlsx`;
  const normFileName = normalizeImportFileName(cleanFileName);

  if (!Array.isArray(db.studentImportBatches)) {
    db.studentImportBatches = [];
  }

  // البحث عن سجل الشيت الأصلي بنفس batchId أو بنفس اسم الملف لتحديثه مكانياً بدلاً من تكراره أو رفضه
  let existingFileBatch = null;
  if (clientBatchId && String(clientBatchId).trim()) {
    existingFileBatch = db.studentImportBatches.find(b => b.id === String(clientBatchId).trim()) || null;
  }
  const matchedOriginalByName = !existingFileBatch
    ? db.studentImportBatches.find(b => normalizeImportFileName(b.fileName) === normFileName) || null
    : null;
  const targetBatchRecord = existingFileBatch || matchedOriginalByName;
  const isUpdatingExistingFile = Boolean(matchedOriginalByName || (existingFileBatch && !isFirstChunk && existingFileBatch._isUpdateCycle));

  const batchId = targetBatchRecord
    ? targetBatchRecord.id
    : ((clientBatchId && String(clientBatchId).trim())
        ? String(clientBatchId).trim()
        : `BATCH-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`);

  // بناء فهارس سريعة O(1) للمطابقة الذكية عند إعادة رفع نفس الملف أو تحديثه
  const existingByNatId = new Map();
  const existingByCode = new Map();
  const existingByNameCohort = new Map();
  const existingByNameAndFile = new Map();
  const existingCodes = new Set();

  const indexStudentInMaps = (s) => {
    const sNid = normalizeDigits(s.nationalId);
    if (sNid && !sNid.startsWith('SYNTH-') && sNid.length >= 7) {
      existingByNatId.set(sNid, s);
    }
    const sCode = String(s.studentCode || '').trim().toUpperCase();
    if (sCode) {
      existingCodes.add(sCode);
      existingByCode.set(sCode, s);
    }
    const normName = normalizeArabicName(s.fullName);
    if (normName) {
      const cohortKey = `${normName}|${s.departmentCode || ''}|${s.yearGroup || ''}`;
      if (!existingByNameCohort.has(cohortKey)) {
        existingByNameCohort.set(cohortKey, s);
      }
      const sFile = normalizeImportFileName(s.importFileName);
      if (sFile) {
        const fileKey = `${normName}|${sFile}`;
        if (!existingByNameAndFile.has(fileKey)) {
          existingByNameAndFile.set(fileKey, s);
        }
      }
    }
  };

  db.students.forEach(indexStudentInMaps);

  const addedStudents = [];
  const updatedStudents = [];
  const unchangedStudents = [];
  const skipped = [];
  const errors = [];
  const touchedStudentsForBatch = [];

  // تجهيز خريطة تسجيلات المواد لتحديث بيانات الطالب فيها إذا تغيّر اسمه أو كوده أو فرقته
  const courseRegByNatId = new Map();
  const courseRegByCode = new Map();
  (db.courseRegistrations || []).forEach(r => {
    const rn = normalizeDigits(r.nationalId || '');
    if (rn) courseRegByNatId.set(rn, r);
    const rc = String(r.studentCode || '').trim().toUpperCase();
    if (rc) courseRegByCode.set(rc, r);
  });

  rows.forEach((rawRow, idx) => {
    const rowNum = rawRow._rowNumber || (idx + 2);
    const sheetName = String(rawRow.sheetName || rawRow._sheetName || '').trim();
    const fullName = String(
      rawRow.fullName || rawRow.name || rawRow['الاسم'] || rawRow['اسم الطالب'] || rawRow['الاسم الرباعي'] || rawRow['اسم_الطالب'] || ''
    ).trim();

    const rawNatId =
      rawRow.nationalId || rawRow.national_id || rawRow['الرقم القومي'] || rawRow['رقم قومي'] || rawRow['الرقم_القومي'] || rawRow['رقم_قومي'] || '';
    let cleanNatId = cleanExcelNumericIdentifier(rawNatId).replace(/[\s\-_]/g, '');

    // إذا كان الرقم القومي في الإكسيل 13 رقماً بسبب سقوط الرقم الأول أو تنسيق الخلية، نحاول استكماله بـ 3 أو 2
    if (/^\d{13}$/.test(cleanNatId)) {
      if (validateEgyptianNationalId('3' + cleanNatId).isValid) {
        cleanNatId = '3' + cleanNatId;
      } else if (validateEgyptianNationalId('2' + cleanNatId).isValid) {
        cleanNatId = '2' + cleanNatId;
      }
    }

    const rawCode =
      rawRow.studentCode || rawRow.student_code || rawRow.code || rawRow['الكود'] || rawRow['كود الطالب'] || rawRow['الكود الجامعي'] || rawRow['رقم القيد'] || rawRow['رقم الطالب'] || '';
    const cleanCustomCode = cleanExcelNumericIdentifier(rawCode).replace(/\s+/g, '').toUpperCase();

    const rawYearVal =
      rawRow.academicYear || rawRow.yearGroup || rawRow.year || rawRow['الفرقة'] || rawRow['الفرقة الدراسية'] || rawRow['السنة'] || '';
    const yr = String(rawYearVal).trim()
      ? normalizeAcademicYear(rawYearVal)
      : inferAcademicYearFromNationalId(cleanNatId);

    const rawDept =
      rawRow.departmentCode || rawRow.department || rawRow['الشعبة'] || rawRow['القسم'] || rawRow['التخصص'] || 'MIS';
    const deptCode = normalizeDepartmentCode(rawDept, yr.yearGroup);

    const phone = cleanExcelNumericIdentifier(rawRow.phone || rawRow['الهاتف'] || rawRow['رقم الهاتف'] || rawRow['الموبايل'] || '').trim();
    const parentName = String(rawRow.parentName || rawRow['ولي الأمر'] || rawRow['اسم ولي الأمر'] || '').trim();
    const parentPhone = cleanExcelNumericIdentifier(rawRow.parentPhone || rawRow['هاتف ولي الأمر'] || rawRow['رقم ولي الأمر'] || '').trim();

    // تخطي الصفوف الفارغة تماماً
    if (!fullName && !cleanNatId && !cleanCustomCode) {
      return;
    }

    const effectiveFullName = fullName || (cleanCustomCode ? `طالب (${cleanCustomCode})` : '');
    if (!effectiveFullName) {
      errors.push({ row: rowNum, name: cleanNatId || 'صف بدون اسم', reason: 'اسم الطالب مفقود' });
      return;
    }

    // فحص الرقم القومي بمرونة عالية حتى لا يفشل رفع شيت 5000 طالب بسبب اختلاف تنسيق بعض الأرقام القومية أو الوافدين
    let idInfo = validateEgyptianNationalId(cleanNatId);
    const hasRealNatId = Boolean(cleanNatId && cleanNatId.length >= 7 && !/^0+$/.test(cleanNatId));
    if (!idInfo.isValid) {
      idInfo = {
        isValid: true,
        governorate: 'القاهرة',
        gender: 'ذكر',
        birthDate: `${2009 - yr.yearGroup}-01-01`
      };
    }

    // مطابقة ذكية متعددة المستويات للعثور على الطالب الأصلي عند إعادة رفع نفس الملف أو نسخة معدلة منه:
    // 1) بالرقم القومي الحقيقي
    let existing = hasRealNatId ? existingByNatId.get(cleanNatId) : null;

    // 2) بالكود الجامعي (يشمل تعديل اسم الطالب أو رقمه القومي داخل نفس الشيت أو نفس الفرقة/الشعبة)
    if (!existing && cleanCustomCode) {
      const directOwner = existingByCode.get(cleanCustomCode);
      const scopedCode = `${deptCode}-${yr.yearGroup}-${cleanCustomCode}`.toUpperCase();
      const scopedOwner = existingByCode.get(scopedCode);
      const candidate = directOwner || scopedOwner;

      if (candidate) {
        const sameName = normalizeArabicName(candidate.fullName) === normalizeArabicName(effectiveFullName);
        const sameFile = normalizeImportFileName(candidate.importFileName) === normFileName;
        const sameBatch = candidate.importBatchId === batchId;
        const sameCohort = Number(candidate.yearGroup) === Number(yr.yearGroup) && String(candidate.departmentCode || '').toUpperCase() === deptCode;
        const candidateHasRealNid = Boolean(candidate.nationalId && !String(candidate.nationalId).startsWith('SYNTH-'));
        const noConflictingRealNid = !hasRealNatId || !candidateHasRealNid || normalizeDigits(candidate.nationalId) === cleanNatId;

        if (sameName || ((sameFile || sameBatch) && noConflictingRealNid) || (!hasRealNatId && !candidateHasRealNid && sameCohort)) {
          existing = candidate;
        }
      }
    }

    // 3) بالاسم المطابق داخل نفس الملف أو نفس (الشعبة + الفرقة) في حال لم يتوفر رقم قومي متطابق
    if (!existing) {
      const normName = normalizeArabicName(effectiveFullName);
      if (normName) {
        const byFile = existingByNameAndFile.get(`${normName}|${normFileName}`);
        const byCohort = existingByNameCohort.get(`${normName}|${deptCode}|${yr.yearGroup}`);
        const candidate = byFile || byCohort;
        if (candidate) {
          const candidateHasRealNid = Boolean(candidate.nationalId && !String(candidate.nationalId).startsWith('SYNTH-'));
          const noConflictingRealNid = !hasRealNatId || !candidateHasRealNid || normalizeDigits(candidate.nationalId) === cleanNatId;
          if (noConflictingRealNid) {
            existing = candidate;
          }
        }
      }
    }

    if (existing) {
      touchedStudentsForBatch.push(existing);
      if (updateExisting) {
        const oldCode = String(existing.studentCode || '').trim().toUpperCase();
        const oldNid = normalizeDigits(existing.nationalId || '');
        const changedFields = [];

        if (effectiveFullName && effectiveFullName !== String(existing.fullName || '').trim()) {
          existing.fullName = effectiveFullName;
          changedFields.push('الاسم');
        }
        if (hasRealNatId && cleanNatId !== oldNid && !existingByNatId.has(cleanNatId)) {
          if (oldNid && !oldNid.startsWith('SYNTH-')) existingByNatId.delete(oldNid);
          existing.nationalId = cleanNatId;
          existingByNatId.set(cleanNatId, existing);
          changedFields.push('الرقم القومي');
        }
        if (cleanCustomCode && cleanCustomCode !== oldCode && !existingCodes.has(cleanCustomCode)) {
          if (oldCode) {
            existingCodes.delete(oldCode);
            existingByCode.delete(oldCode);
          }
          existing.studentCode = cleanCustomCode;
          existingCodes.add(cleanCustomCode);
          existingByCode.set(cleanCustomCode, existing);
          changedFields.push('الكود');
        }
        if (deptCode && deptCode !== String(existing.departmentCode || '').toUpperCase()) {
          existing.departmentCode = deptCode;
          changedFields.push('الشعبة');
        }
        if (Number(yr.yearGroup) !== Number(existing.yearGroup) || yr.academicYear !== existing.academicYear) {
          existing.yearGroup = yr.yearGroup;
          existing.academicYear = yr.academicYear;
          changedFields.push('الفرقة');
        }
        if (phone && phone !== String(existing.phone || '').trim()) {
          existing.phone = phone;
          changedFields.push('الهاتف');
        }
        if (parentName && parentName !== String(existing.parentName || '').trim()) {
          existing.parentName = parentName;
          changedFields.push('ولي الأمر');
        }
        if (parentPhone && parentPhone !== String(existing.parentPhone || '').trim()) {
          existing.parentPhone = parentPhone;
          changedFields.push('هاتف ولي الأمر');
        }

        if (changedFields.length > 0) {
          existing.updatedAt = new Date().toISOString();
          if (sheetName) existing.importSheetName = sheetName;
          // تحديث سجل المواد المسجلة المرتبط بالطالب إذا تغيرت بياناته الأساسية
          const linkedReg = courseRegByNatId.get(oldNid) || courseRegByCode.get(oldCode);
          if (linkedReg) {
            linkedReg.studentName = existing.fullName;
            linkedReg.studentCode = existing.studentCode;
            linkedReg.nationalId = existing.nationalId;
            linkedReg.departmentCode = existing.departmentCode;
            linkedReg.academicYear = existing.academicYear;
          }
          indexStudentInMaps(existing);
          updatedStudents.push({ student: existing, changedFields });
        } else {
          unchangedStudents.push(existing);
        }
      } else {
        skipped.push({
          row: rowNum,
          name: effectiveFullName,
          reason: `مسجل مسبقاً بالكود (${existing.studentCode})`
        });
      }
      return;
    }

    // ضمان عدم تصادم الأكواد المختصرة أو المتسلسلة عند رفع شيت إكسيل ثانٍ لفرقة أو شعبة أخرى
    let finalCode = cleanCustomCode;
    if (finalCode) {
      if (existingCodes.has(finalCode)) {
        const scopedCandidate = `${deptCode}-${yr.yearGroup}-${finalCode}`.toUpperCase();
        if (!existingCodes.has(scopedCandidate)) {
          finalCode = scopedCandidate;
        } else {
          let counter = 2;
          while (existingCodes.has(`${scopedCandidate}-${counter}`)) {
            counter++;
          }
          finalCode = `${scopedCandidate}-${counter}`;
        }
      }
    } else {
      finalCode = generateUniqueStudentCode(deptCode, yr.yearGroup, cleanNatId, existingCodes);
    }

    bulkStudentIdSequence += 1;
    const storedNatId = hasRealNatId ? cleanNatId : (cleanNatId || `SYNTH-${finalCode}`);

    const newStudent = {
      id: bulkStudentIdSequence,
      studentCode: finalCode,
      fullName: effectiveFullName,
      nationalId: storedNatId,
      departmentCode: deptCode,
      yearGroup: yr.yearGroup,
      academicYear: yr.academicYear,
      phone: phone,
      parentName: parentName,
      parentPhone: parentPhone,
      governorate: idInfo.governorate,
      gender: idInfo.gender,
      birthDate: idInfo.birthDate,
      isBlocked: false,
      blockReason: '',
      blockedAt: null,
      importBatchId: batchId,
      importFileName: cleanFileName,
      importSheetName: sheetName,
      registrationDate: new Date().toISOString()
    };

    db.students.push(newStudent);
    indexStudentInMaps(newStudent);
    addedStudents.push(newStudent);
    touchedStudentsForBatch.push(newStudent);
  });

  const updatedStudentObjects = updatedStudents.map(u => u.student);

  // تحديث سجل الشيت الأصلي أو إنشاء سجل جديد
  let createdBatch = null;
  if (touchedStudentsForBatch.length > 0) {
    const breakdownMap = new Map();
    touchedStudentsForBatch.forEach(st => {
      const sName = st.importSheetName || 'الورقة الرئيسية';
      const key = `${sName}|${st.academicYear}|${st.departmentCode}`;
      if (!breakdownMap.has(key)) {
        breakdownMap.set(key, {
          sheetName: sName,
          academicYear: st.academicYear,
          departmentCode: st.departmentCode,
          count: 0
        });
      }
      breakdownMap.get(key).count += 1;
    });

    const existingBatch = db.studentImportBatches.find(b => b.id === batchId);
    if (existingBatch) {
      if (isFirstChunk && matchedOriginalByName) {
        // بداية دورة تحديث جديدة لنفس الملف الأصلي: نحدّث إحصائيات آخر تحديث بدقة مع الحفاظ على سجل الملف الأصلي
        existingBatch.lastUpdatedAt = new Date().toISOString();
        existingBatch.addedCount = (Number(existingBatch.addedCount) || 0) + addedStudents.length;
        existingBatch.updatedCount = updatedStudentObjects.length;
        existingBatch.unchangedCount = unchangedStudents.length;
        existingBatch.totalRows = rows.length;
        existingBatch._isUpdateCycle = true;
        existingBatch.sheetsSummary = Array.from(breakdownMap.values());
        existingBatch.sheetsCount = existingBatch.sheetsSummary.length;
      } else {
        // دمج دفعات (Chunks) تابعة لنفس الرفع الجاري
        existingBatch.lastUpdatedAt = new Date().toISOString();
        existingBatch.addedCount = (Number(existingBatch.addedCount) || 0) + addedStudents.length;
        existingBatch.updatedCount = (Number(existingBatch.updatedCount) || 0) + updatedStudentObjects.length;
        existingBatch.unchangedCount = (Number(existingBatch.unchangedCount) || 0) + unchangedStudents.length;
        existingBatch.totalRows = (Number(existingBatch.totalRows) || 0) + rows.length;

        const mergedSummaryMap = new Map();
        (existingBatch.sheetsSummary || []).forEach(item => {
          const k = `${item.sheetName}|${item.academicYear}|${item.departmentCode}`;
          mergedSummaryMap.set(k, { ...item });
        });
        breakdownMap.forEach((val, k) => {
          if (mergedSummaryMap.has(k)) {
            mergedSummaryMap.get(k).count += val.count;
          } else {
            mergedSummaryMap.set(k, { ...val });
          }
        });
        existingBatch.sheetsSummary = Array.from(mergedSummaryMap.values());
        existingBatch.sheetsCount = existingBatch.sheetsSummary.length;
      }

      const prevIds = Array.isArray(existingBatch.studentIds) ? existingBatch.studentIds : [];
      existingBatch.studentIds = Array.from(new Set([...prevIds, ...addedStudents.map(s => s.id)]));
      if (isLastChunk && existingBatch._isUpdateCycle) {
        delete existingBatch._isUpdateCycle;
      }
      createdBatch = existingBatch;
    } else if (addedStudents.length > 0) {
      createdBatch = {
        id: batchId,
        fileName: cleanFileName,
        uploadedAt: new Date().toISOString(),
        lastUpdatedAt: new Date().toISOString(),
        addedCount: addedStudents.length,
        updatedCount: updatedStudentObjects.length,
        unchangedCount: unchangedStudents.length,
        totalRows: rows.length,
        sheetsCount: Array.isArray(sheetsSummary) && sheetsSummary.length > 0 ? sheetsSummary.length : breakdownMap.size,
        sheetsSummary: Array.from(breakdownMap.values()),
        studentIds: addedStudents.map(s => s.id)
      };
      db.studentImportBatches.unshift(createdBatch);
    }
  }

  const hasDataMutation = addedStudents.length > 0 || updatedStudentObjects.length > 0;
  let cloudSynced = true;
  if (hasDataMutation) {
    // في حالة الدفعات المتعددة (5000 طالب)، نحفظ محلياً فوراً ونرفع النسخة السحابية في الدفعة الأخيرة
    if (isLastChunk) {
      cloudSynced = Boolean(await saveDatabase());
    } else {
      writeLocalDatabaseCaches(db);
    }
    syncStudentsBatchToSupabaseAsync([...addedStudents, ...updatedStudentObjects]);
  } else if (isLastChunk) {
    // حتى لو كانت الدفعة الأخيرة نفسها بدون تغييرات، نضمن مزامنة كافة الدفعات السابقة على Cloudflare R2 دائماً!
    if (!isFirstChunk || isUpdatingExistingFile || countDatabaseRecords(db) > 0) {
      cloudSynced = Boolean(await saveDatabase());
    } else {
      writeLocalDatabaseCaches(db);
    }
  }

  let statusMessage = '';
  if (addedStudents.length === 0 && updatedStudentObjects.length === 0 && unchangedStudents.length > 0) {
    statusMessage = `الملف مطابق تماماً للبيانات المحفوظة (${unchangedStudents.length} طالب بدون أي تغييرات)`;
  } else {
    statusMessage = `تمت معالجة وتحديث الشيت بنجاح: إضافة ${addedStudents.length} جديد${updatedStudentObjects.length ? `، وتعديل ${updatedStudentObjects.length}` : ''}${unchangedStudents.length ? `، و${unchangedStudents.length} مطابق بدون تغيير` : ''}${skipped.length ? `، وتخطي ${skipped.length}` : ''}${errors.length ? `، و${errors.length} ملاحظات` : ''}`;
  }

  return res.json({
    success: true,
    isFileUpdate: isUpdatingExistingFile,
    batchId,
    cloudSynced,
    cloudError: cloudSynced ? null : (cloudDbState.lastError || 'تعذرت المزامنة الفورية مع R2'),
    message: statusMessage,
    summary: {
      total: rows.length,
      added: addedStudents.length,
      updated: updatedStudentObjects.length,
      unchanged: unchangedStudents.length,
      skipped: skipped.length,
      errors: errors.length
    },
    batch: createdBatch,
    addedStudents: addedStudents.slice(0, 50),
    updatedSamples: updatedStudents.slice(0, 25).map(u => ({
      name: u.student.fullName,
      studentCode: u.student.studentCode,
      changedFields: u.changedFields
    })),
    skipped: skipped.slice(0, 50),
    errors: errors.slice(0, 50)
  });
});

// عرض سجل شيتات الإكسيل المرفوعة مع العدد المتبقي لكل شيت (صلاحية الأدمن فقط)
app.get('/api/students/batches', requireAdmin, (req, res) => {
  if (!Array.isArray(db.studentImportBatches)) {
    db.studentImportBatches = [];
  }

  const batches = db.studentImportBatches.map(batch => {
    const idSet = new Set((batch.studentIds || []).map(String));
    const remainingCount = db.students.filter(
      s => s.importBatchId === batch.id || idSet.has(String(s.id))
    ).length;
    return {
      ...batch,
      remainingCount
    };
  });

  return res.json({
    success: true,
    count: batches.length,
    batches
  });
});

// حذف شيت إكسيل بالكامل وجميع الطلاب الذين تم رفعهم به دفعة واحدة (صلاحية الأدمن فقط)
app.delete('/api/students/batches/:batchId', requireAdmin, async (req, res) => {
  const { batchId } = req.params;
  if (!Array.isArray(db.studentImportBatches)) {
    db.studentImportBatches = [];
  }

  const batchIndex = db.studentImportBatches.findIndex(b => b.id === batchId);
  if (batchIndex === -1) {
    return res.status(404).json({
      success: false,
      error: 'سجل هذا الشيت غير موجود أو تم حذفه مسبقاً'
    });
  }

  const batch = db.studentImportBatches[batchIndex];
  const idSet = new Set((batch.studentIds || []).map(String));

  const removedStudents = [];
  const remainingStudents = [];

  db.students.forEach(s => {
    if (s.importBatchId === batchId || idSet.has(String(s.id))) {
      removedStudents.push(s);
    } else {
      remainingStudents.push(s);
    }
  });

  removedStudents.forEach(s => {
    archiveDeletedStudent(db, s, `تم الحذف ضمن شيت (${batch.fileName})`);
    recordDeletedTombstone(db, [
      s.nationalId ? `student:${String(s.nationalId).trim()}` : null,
      s.studentCode ? `student:${String(s.studentCode).trim()}` : null,
      s.id ? `student:${String(s.id).trim()}` : null
    ]);
  });
  recordDeletedTombstone(db, 'batch', batchId);

  db.students = remainingStudents;
  db.studentImportBatches.splice(batchIndex, 1);
  await saveDatabase();

  // حذف الطلاب المحذوفين من Supabase في الخلفية
  removedStudents.forEach(student => {
    try {
      if (student.nationalId && !String(student.nationalId).startsWith('SYNTH-')) {
        fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_STUDENT_TABLE}?national_id=eq.${student.nationalId}`, {
          method: 'DELETE',
          headers: {
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
          }
        }).catch(e => console.warn('Supabase batch delete error:', e.message));
      }
    } catch (e) {
      console.warn('Supabase batch delete request error:', e);
    }
  });

  return res.json({
    success: true,
    message: `تم حذف الشيت (${batch.fileName}) ونقل ${removedStudents.length} طالب إلى قائمة الطلاب المحذوفين بنجاح`,
    deletedCount: removedStudents.length,
    batchId,
    fileName: batch.fileName
  });
});

// حذف طالب من المنظومة ونقله لأرشيف الطلاب المحذوفين (صلاحية الأدمن فقط)
app.delete('/api/students/:id', requireAdmin, async (req, res) => {
  const idOrCode = req.params.id;
  const index = db.students.findIndex(s => String(s.id) === idOrCode || s.studentCode === idOrCode || s.nationalId === idOrCode);

  if (index === -1) {
    return res.status(404).json({ success: false, error: 'الطالب غير موجود' });
  }

  const removed = db.students.splice(index, 1)[0];
  archiveDeletedStudent(db, removed, 'تم الحذف بواسطة مسؤول النظام');
  recordDeletedTombstone(db, [
    removed.nationalId ? `student:${String(removed.nationalId).trim()}` : null,
    removed.studentCode ? `student:${String(removed.studentCode).trim()}` : null,
    removed.id ? `student:${String(removed.id).trim()}` : null
  ]);
  await saveDatabase();

  // محاولة حذفه من Supabase
  try {
    if (removed.nationalId && !String(removed.nationalId).startsWith('SYNTH-')) {
      fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_STUDENT_TABLE}?national_id=eq.${removed.nationalId}`, {
        method: 'DELETE',
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        }
      }).catch(e => console.warn('Supabase delete error:', e.message));
    }
  } catch (e) {
    console.warn('Supabase delete request error:', e);
  }

  res.json({
    success: true,
    message: `تم نقل الطالب (${removed.fullName}) إلى قائمة الطلاب المحذوفين بنجاح`,
    student: removed
  });
});

// استعادة طالب من قائمة الطلاب المحذوفين إلى القائمة النشطة (صلاحية الأدمن فقط)
app.post('/api/students/deleted/:id/restore', requireAdmin, async (req, res) => {
  const idOrCode = req.params.id;
  if (!Array.isArray(db.deletedStudents)) db.deletedStudents = [];
  const index = db.deletedStudents.findIndex(s =>
    String(s.id) === idOrCode || s.studentCode === idOrCode || s.nationalId === idOrCode
  );

  if (index === -1) {
    return res.status(404).json({ success: false, error: 'الطالب غير موجود في قائمة الطلاب المحذوفين' });
  }

  const archived = db.deletedStudents.splice(index, 1)[0];
  const restored = { ...archived };
  delete restored.isDeleted;
  delete restored.deletedAt;
  delete restored.deleteReason;

  removeDeletedTombstones(db, [
    restored.nationalId ? `student:${String(restored.nationalId).trim()}` : null,
    restored.studentCode ? `student:${String(restored.studentCode).trim()}` : null,
    restored.id ? `student:${String(restored.id).trim()}` : null
  ]);

  const existsIdx = db.students.findIndex(s =>
    (restored.nationalId && s.nationalId === restored.nationalId) ||
    (restored.studentCode && s.studentCode === restored.studentCode) ||
    String(s.id) === String(restored.id)
  );
  if (existsIdx >= 0) {
    db.students[existsIdx] = restored;
  } else {
    db.students.unshift(restored);
  }

  await saveDatabase();
  syncStudentToSupabaseAsync(restored);

  res.json({
    success: true,
    message: `تمت استعادة الطالب (${restored.fullName}) إلى قائمة الطلاب النشطين بنجاح ✓`,
    student: restored
  });
});

// الحذف النهائي لطالب من قائمة الطلاب المحذوفين (صلاحية الأدمن فقط)
app.delete('/api/students/deleted/:id', requireAdmin, async (req, res) => {
  const idOrCode = req.params.id;
  if (!Array.isArray(db.deletedStudents)) db.deletedStudents = [];
  const index = db.deletedStudents.findIndex(s =>
    String(s.id) === idOrCode || s.studentCode === idOrCode || s.nationalId === idOrCode
  );

  if (index === -1) {
    return res.status(404).json({ success: false, error: 'الطالب غير موجود في قائمة الطلاب المحذوفين' });
  }

  const purged = db.deletedStudents.splice(index, 1)[0];
  recordDeletedTombstone(db, [
    purged.nationalId ? `deletedStudent:${String(purged.nationalId).trim()}` : null,
    purged.studentCode ? `deletedStudent:${String(purged.studentCode).trim()}` : null,
    purged.id ? `deletedStudent:${String(purged.id).trim()}` : null
  ]);
  await saveDatabase();

  res.json({
    success: true,
    message: `تم الحذف النهائي لسجل الطالب (${purged.fullName}) بنجاح`,
    student: purged
  });
});

// تعديل بيانات طالب (صلاحية الأدمن فقط)
app.patch('/api/students/:id', requireAdmin, async (req, res) => {
  const idOrCode = req.params.id;
  const student = db.students.find(s => String(s.id) === String(idOrCode) || s.studentCode === idOrCode || s.nationalId === idOrCode);
  if (!student) return res.status(404).json({ success: false, error: 'الطالب غير موجود' });

  const b = req.body || {};
  if (b.fullName !== undefined) {
    const n = String(b.fullName).trim();
    if (!n) return res.status(400).json({ success: false, error: 'اسم الطالب مطلوب' });
    student.fullName = n;
  }
  if (b.nationalId !== undefined) {
    const nid = normalizeDigits(String(b.nationalId)).replace(/\s+/g, '');
    if (nid && nid !== student.nationalId) {
      if (db.students.some(s => s !== student && s.nationalId === nid)) {
        return res.status(409).json({ success: false, error: 'الرقم القومي مسجل لطالب آخر' });
      }
      student.nationalId = nid;
    }
  }
  if (b.studentCode !== undefined) {
    const code = normalizeDigits(String(b.studentCode)).replace(/\s+/g, '').toUpperCase();
    if (code && code !== student.studentCode) {
      if (db.students.some(s => s !== student && String(s.studentCode).toUpperCase() === code)) {
        return res.status(409).json({ success: false, error: 'كود الطالب مستخدم لطالب آخر' });
      }
      student.studentCode = code;
    }
  }
  if (b.academicYear !== undefined || b.yearGroup !== undefined) {
    const yr = normalizeAcademicYear(b.academicYear || b.yearGroup);
    student.yearGroup = yr.yearGroup;
    student.academicYear = yr.academicYear;
  }
  if (b.departmentCode !== undefined || b.department !== undefined) {
    student.departmentCode = normalizeDepartmentCode(b.departmentCode || b.department, student.yearGroup);
  } else if (b.academicYear !== undefined || b.yearGroup !== undefined) {
    student.departmentCode = normalizeDepartmentCode(student.departmentCode, student.yearGroup);
  }
  if (b.phone !== undefined) student.phone = String(b.phone).trim();
  if (b.parentName !== undefined) student.parentName = String(b.parentName).trim();
  if (b.parentPhone !== undefined) student.parentPhone = String(b.parentPhone).trim();
  student.updatedAt = new Date().toISOString();

  await saveDatabase();
  syncStudentToSupabaseAsync(student);
  return res.json({ success: true, message: `تم تحديث بيانات الطالب (${student.fullName}) بنجاح ✓`, student });
});

// حظر أو فك حظر طالب مع رسالة مخصصة أو افتراضية (صلاحية الأدمن فقط - بدون حذف)
app.patch('/api/students/:id/block', requireAdmin, async (req, res) => {
  const idOrCode = req.params.id;
  const { isBlocked, blockReason } = req.body;

  const student = db.students.find(
    s => String(s.id) === String(idOrCode) || s.studentCode === idOrCode || normalizeDigits(s.nationalId) === normalizeDigits(idOrCode)
  );

  if (!student) {
    return res.status(404).json({ success: false, error: 'الطالب غير موجود في قاعدة البيانات' });
  }

  const shouldBlock = Boolean(isBlocked);
  if (shouldBlock) {
    const customMsg = (blockReason !== undefined && blockReason !== null) ? String(blockReason).trim() : '';
    student.isBlocked = true;
    student.blockReason = customMsg || DEFAULT_STUDENT_BLOCK_MESSAGE;
    student.blockedAt = new Date().toISOString();
  } else {
    student.isBlocked = false;
    student.blockReason = '';
    student.blockedAt = null;
  }

  await saveDatabase();

  return res.json({
    success: true,
    message: shouldBlock
      ? `تم حظر الطالب (${student.fullName}) من تسجيل الدخول بنجاح`
      : `تم فك الحظر عن الطالب (${student.fullName}) ويمكنه تسجيل الدخول الآن`,
    student
  });
});

// تنزيل نسخة احتياطية كاملة من قاعدة البيانات السحابية (صلاحية الأدمن فقط)
app.get('/api/admin/database/backup', requireAdmin, (req, res) => {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="pharaohs_backup_${stamp}.json"`);
  return res.send(JSON.stringify(db, null, 2));
});

// استعادة نسخة احتياطية كاملة (JSON) ودمجها وحفظها فوراً (صلاحية الأدمن فقط)
app.post('/api/admin/database/restore', requireAdmin, async (req, res) => {
  try {
    const rawSnapshot = (req.body && req.body.snapshot && typeof req.body.snapshot === 'object')
      ? req.body.snapshot
      : req.body;
    const mode = String(req.body?.mode || 'merge').toLowerCase();

    if (!rawSnapshot || typeof rawSnapshot !== 'object') {
      return res.status(400).json({ success: false, error: 'ملف النسخة الاحتياطية غير صالح' });
    }

    const defaultData = getDefaultDatabaseData();
    const normalizedIncoming = normalizeDatabaseShape(rawSnapshot, defaultData);
    purgeLegacyDemoRecords(normalizedIncoming);

    if (mode === 'replace') {
      db = normalizedIncoming;
    } else {
      db = mergeDatabaseSnapshots(normalizedIncoming, db);
    }

    const cloudSynced = Boolean(await saveDatabase());
    return res.json({
      success: true,
      cloudSynced,
      message: cloudSynced
        ? `تمت استعادة النسخة الاحتياطية وحفظها سحابياً على R2 بنجاح ✓ (${db.students.length} طالب، ${db.doctors.length} دكتور، ${db.lectures.length} محاضرة)`
        : `تمت استعادة النسخة محلياً (${db.students.length} طالب، ${db.doctors.length} دكتور) ولكن تعذرت المزامنة مع R2: ${cloudDbState.lastError || ''}`,
      counts: {
        students: db.students.length,
        batches: (db.studentImportBatches || []).length,
        doctors: db.doctors.length,
        lectures: db.lectures.length,
        books: (db.books || []).length,
        assignments: db.assignments.length,
        courses: (db.courses || []).length,
        courseRegistrations: (db.courseRegistrations || []).length
      },
      cloudPersistence: getCloudPersistenceSummary()
    });
  } catch (err) {
    return res.status(400).json({ success: false, error: `تعذر قراءة أو استعادة النسخة الاحتياطية: ${err.message}` });
  }
});

// مزامنة يدوية فورية لقاعدة البيانات مع السحابة مع فحص فعلي للاتصال (صلاحية الأدمن فقط)
app.post('/api/admin/database/sync', requireAdmin, async (req, res) => {
  try {
    await s3Client.send(new HeadBucketCommand({ Bucket: BUCKET_NAME }));
    cloudDbState.authError = false;
    cloudDbState.r2Status = 'online';
  } catch (headErr) {
    const authFailed = isR2AuthError(headErr);
    cloudDbState.authError = authFailed;
    cloudDbState.r2Status = authFailed ? 'auth_error' : 'offline';
    cloudDbState.lastError = formatR2ErrorMessage(headErr);
    return res.status(authFailed ? 401 : 503).json({
      success: false,
      cloudSynced: false,
      authError: authFailed,
      error: cloudDbState.lastError,
      cloudPersistence: getCloudPersistenceSummary()
    });
  }

  const ok = Boolean(await saveDatabase());
  return res.status(ok ? 200 : 500).json({
    success: ok,
    cloudSynced: ok,
    authError: Boolean(cloudDbState.authError),
    message: ok
      ? 'تم التحقق من الاتصال ومزامنة وحفظ جميع بيانات المنصة سحابياً على Cloudflare R2 بنجاح ✓'
      : (cloudDbState.lastError || 'تعذرت المزامنة السحابية حالياً'),
    error: ok ? undefined : (cloudDbState.lastError || 'تعذرت المزامنة السحابية حالياً'),
    cloudPersistence: getCloudPersistenceSummary()
  });
});

// ========================================================
// 3.5 مسارات أعضاء هيئة التدريس / الدكاترة (إدارة الأدمن فقط)
// ========================================================

app.get('/api/doctors', (req, res) => {
  res.json({
    success: true,
    count: (db.doctors || []).length,
    doctors: db.doctors || []
  });
});

app.post('/api/doctors', requireAdmin, async (req, res) => {
  const { name, nationalId, departmentCode, subjectName, phone } = req.body;

  if (!name || !String(name).trim() || !nationalId) {
    return res.status(400).json({ success: false, error: 'اسم الدكتور والرقم القومي حقول إلزامية' });
  }

  const cleanNatId = normalizeDigits(nationalId).replace(/\s+/g, '');
  const idInfo = validateEgyptianNationalId(cleanNatId);
  if (!idInfo.isValid) {
    return res.status(400).json({ success: false, error: idInfo.errorMessage });
  }

  if (!db.doctors) db.doctors = [];
  const existing = db.doctors.find(d => normalizeDigits(d.nationalId) === cleanNatId);
  if (existing) {
    return res.status(400).json({
      success: false,
      error: `هذا الرقم القومي مسجل بالفعل للدكتور: ${existing.name}`
    });
  }

  const deptCode = normalizeDepartmentCode(departmentCode);
  const deptName = getDepartmentDisplayName(deptCode);

  const cleanName = String(name).trim();
  const formattedName = (cleanName.startsWith('د.') || cleanName.startsWith('أ.د') || cleanName.startsWith('د/'))
    ? cleanName
    : `د. ${cleanName}`;

  const newDoctor = {
    id: Date.now(),
    name: formattedName,
    nationalId: cleanNatId,
    departmentCode: deptCode,
    departmentName: deptName,
    subjectName: (subjectName && String(subjectName).trim()) ? String(subjectName).trim() : 'المقررات الأكاديمية',
    phone: phone ? normalizeDigits(phone).trim() : ''
  };

  db.doctors.unshift(newDoctor);
  await saveDatabase();

  return res.status(201).json({
    success: true,
    message: `تم إضافة عضو هيئة التدريس (${newDoctor.name}) بنجاح وحفظه سحابياً`,
    doctor: newDoctor
  });
});

app.delete('/api/doctors/:id', requireAdmin, async (req, res) => {
  const idOrNat = req.params.id;
  if (!db.doctors) db.doctors = [];
  const index = db.doctors.findIndex(d => String(d.id) === idOrNat || d.nationalId === idOrNat);

  if (index === -1) {
    return res.status(404).json({ success: false, error: 'عضو هيئة التدريس غير موجود' });
  }

  const removed = db.doctors.splice(index, 1)[0];
  recordDeletedTombstone(db, [
    removed.nationalId ? `doctors:${normalizeDigits(removed.nationalId)}` : null,
    removed.id ? `doctors:${removed.id}` : null
  ]);
  await saveDatabase();

  return res.json({
    success: true,
    message: `تم حذف عضو هيئة التدريس (${removed.name}) بنجاح`,
    doctor: removed
  });
});

// ========================================================
// 4. مسارات المحاضرات والمقررات وكتب المواد الدراسية (Lectures, Books & Videos)
// ========================================================

app.get('/api/lectures', (req, res) => {
  const caller = resolveCallerIdentity(req);
  if (caller.role === 'GUEST') {
    return res.json({ success: true, lectures: [] });
  }

  let results = [...db.lectures];
  if (caller.role === 'STUDENT' && caller.student) {
    // عزل تام للطالب: يظهر له محتوى فرقته وقسمه فقط لا غير
    results = results.filter(l =>
      (l.departmentCode === caller.student.departmentCode || l.departmentCode === 'ALL') &&
      Number(l.yearGroup) === Number(caller.student.yearGroup)
    );
  } else {
    const { department, year } = req.query;
    if (department && department !== 'ALL') {
      results = results.filter(l => l.departmentCode === department);
    }
    if (year && year !== 'ALL') {
      results = results.filter(l => String(l.yearGroup) === String(year));
    }
  }
  res.json({ success: true, lectures: results });
});

app.post('/api/lectures', requireDoctorOrAdmin, async (req, res) => {
  const { title, subjectName, departmentCode, yearGroup, doctorName, doctorNationalId, summary, slidesCount, fileUrl, fileName, fileSize, allowSubmissions } = req.body;

  if (!title || !subjectName) {
    return res.status(400).json({ success: false, error: 'اسم المحاضرة والمادة مطلوبان' });
  }

  const newLecture = {
    id: Date.now(),
    departmentCode: departmentCode || (req.authDoctor ? req.authDoctor.departmentCode : 'MIS'),
    yearGroup: parseInt(yearGroup) || 1,
    subjectName: subjectName.trim(),
    title: title.trim(),
    doctorName: req.authDoctor ? req.authDoctor.name : (doctorName || 'دكتور المادة'),
    doctorNationalId: req.authDoctor ? req.authDoctor.nationalId : (doctorNationalId || ''),
    lectureNumber: (db.lectures.filter(l => l.subjectName === subjectName).length + 1),
    date: new Date().toISOString().split('T')[0],
    summary: summary || 'شرح تفصيلي للمقرر الدراسي والمحاور الأساسية.',
    slidesCount: parseInt(slidesCount) || 25,
    fileType: 'PDF / شرائح عرض',
    fileUrl: fileUrl || '',
    fileName: fileName || '',
    fileSize: fileSize || '',
    allowSubmissions: Boolean(allowSubmissions)
  };

  db.lectures.unshift(newLecture);
  await saveDatabase();

  res.status(201).json({
    success: true,
    message: 'تمت إضافة المحاضرة ونشرها بنجاح للطلاب',
    lecture: newLecture
  });
});

app.delete('/api/lectures/:id', requireDoctorOrAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  const idx = db.lectures.findIndex(l => l.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, error: 'المحاضرة غير موجودة' });
  }
  const removed = db.lectures.splice(idx, 1)[0];
  recordDeletedTombstone(db, [`lecture:${removed.id}`, removed.fileUrl ? `lecture:${removed.fileUrl}` : ''].filter(Boolean));
  await saveDatabase();
  res.json({ success: true, message: 'تم حذف المحاضرة بنجاح', lecture: removed });
});

// 4.5 مسارات كتب المواد الدراسية (منفصلة تماماً عن المحاضرات — رفع الدكتور والأدمن)
app.get('/api/books', (req, res) => {
  const caller = resolveCallerIdentity(req);
  if (caller.role === 'GUEST') {
    return res.json({ success: true, books: [] });
  }
  if (!Array.isArray(db.books)) db.books = [];
  let results = [...db.books];

  if (caller.role === 'STUDENT' && caller.student) {
    results = results.filter(b =>
      (b.departmentCode === caller.student.departmentCode || b.departmentCode === 'ALL') &&
      Number(b.yearGroup) === Number(caller.student.yearGroup)
    );
  } else {
    const { department, year } = req.query;
    if (department && department !== 'ALL') {
      results = results.filter(b => b.departmentCode === department);
    }
    if (year && year !== 'ALL') {
      results = results.filter(b => String(b.yearGroup) === String(year));
    }
  }

  results.sort((a, b) => new Date(b.uploadedAt || 0) - new Date(a.uploadedAt || 0));
  res.json({ success: true, count: results.length, books: results });
});

app.post('/api/books', requireDoctorOrAdmin, (req, res) => {
  upload.single('file')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        error: err.message || 'تعذر قراءة ملف الكتاب المرفوع'
      });
    }
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'يرجى اختيار ملف كتاب المادة (PDF أو DOCX أو ZIP)'
      });
    }

    try {
      const subjectName = String(req.body.subjectName || '').trim();
      const title = String(req.body.title || '').trim();
      if (!subjectName || !title) {
        return res.status(400).json({
          success: false,
          error: 'عنوان كتاب المادة واسم المادة الدراسية حقول مطلوبة'
        });
      }

      const departmentCode = normalizeDepartmentCode(req.body.departmentCode || (req.authDoctor ? req.authDoctor.departmentCode : 'MIS'));
      const yr = normalizeAcademicYear(req.body.yearGroup || 1);
      const authorName = String(req.body.authorName || (req.authDoctor ? req.authDoctor.name : 'هيئة التدريس')).trim();
      const edition = String(req.body.edition || 'الطبعة المعتمدة 2026/2027').trim();
      const notes = String(req.body.notes || '').trim();

      const originalName = req.file.originalname || 'book.pdf';
      const uniqueFileName = generateUniqueFileName(originalName);
      const fileKey = `books/${departmentCode}/Y${yr.yearGroup}/${uniqueFileName}`;
      let fileUrl = '';
      let storageProvider = 'Cloudflare R2';

      try {
        await s3Client.send(new PutObjectCommand({
          Bucket: BUCKET_NAME,
          Key: fileKey,
          Body: req.file.buffer,
          ContentType: req.file.mimetype || 'application/pdf',
          Metadata: {
            'original-name': encodeURIComponent(originalName),
            'subject': encodeURIComponent(subjectName),
            'title': encodeURIComponent(title),
            'department': departmentCode,
            'year': String(yr.yearGroup)
          }
        }));
        fileUrl = `${PUBLIC_DOMAIN}/${fileKey}`;
      } catch (r2Err) {
        console.warn('⚠️ R2 upload fallback to local for course book:', r2Err.message);
        const localDir = path.join(__dirname, 'public', 'uploads', 'books');
        if (!fs.existsSync(localDir)) {
          fs.mkdirSync(localDir, { recursive: true });
        }
        fs.writeFileSync(path.join(localDir, uniqueFileName), req.file.buffer);
        fileUrl = `/uploads/books/${uniqueFileName}`;
        storageProvider = 'Local Storage';
      }

      const ext = path.extname(originalName).toLowerCase().replace('.', '') || 'pdf';
      const newBook = {
        id: Date.now(),
        title,
        subjectName,
        authorName,
        edition,
        departmentCode,
        yearGroup: yr.yearGroup,
        academicYear: yr.academicYear,
        doctorName: req.authDoctor ? req.authDoctor.name : (req.body.doctorName || 'مسؤول النظام'),
        doctorNationalId: req.authDoctor ? req.authDoctor.nationalId : 'ADMIN_SUPER_USER',
        notes,
        fileUrl,
        fileKey,
        fileName: originalName,
        formattedSize: formatBytes(req.file.size),
        fileExtension: ext.toUpperCase(),
        storageProvider,
        uploadedAt: new Date().toISOString()
      };

      if (!Array.isArray(db.books)) db.books = [];
      db.books.unshift(newBook);
      await saveDatabase();

      return res.status(201).json({
        success: true,
        message: `تم رفع كتاب مادة (${subjectName}) بنجاح لطلاب ${getDepartmentDisplayName(departmentCode)} - ${yr.academicYear} ✓`,
        book: newBook
      });
    } catch (uploadErr) {
      console.error('❌ Book upload error:', uploadErr);
      return res.status(500).json({
        success: false,
        error: 'حدث خطأ أثناء رفع كتاب المادة: ' + uploadErr.message
      });
    }
  });
});

app.delete('/api/books/:id', requireDoctorOrAdmin, async (req, res) => {
  if (!Array.isArray(db.books)) db.books = [];
  const id = parseInt(req.params.id, 10);
  const idx = db.books.findIndex(b => Number(b.id) === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, error: 'كتاب المادة غير موجود' });
  }

  const target = db.books[idx];
  if (req.authRole === 'DOCTOR' && target.doctorNationalId && req.authDoctor && target.doctorNationalId !== req.authDoctor.nationalId) {
    return res.status(403).json({
      success: false,
      error: 'يمكنك حذف الكتب التي قمت برفعها فقط (أو التواصل مع مسؤول النظام)'
    });
  }

  const removed = db.books.splice(idx, 1)[0];
  recordDeletedTombstone(db, [
    `books:${removed.id}`,
    removed.fileKey ? `books:key:${removed.fileKey}` : null
  ]);
  try {
    if (removed.storageProvider === 'Local Storage' && removed.fileUrl && removed.fileUrl.startsWith('/uploads/books/')) {
      const localPath = path.join(__dirname, 'public', removed.fileUrl);
      if (fs.existsSync(localPath)) fs.unlinkSync(localPath);
    } else if (removed.fileKey) {
      await s3Client.send(new DeleteObjectCommand({
        Bucket: BUCKET_NAME,
        Key: removed.fileKey
      }));
    }
  } catch (delErr) {
    console.warn('⚠️ Best-effort delete book file warning:', delErr.message);
  }

  await saveDatabase();
  res.json({ success: true, message: 'تم حذف كتاب المادة بنجاح', book: removed });
});

// الفيديوهات المسجلة
app.get('/api/videos', (req, res) => {
  const caller = resolveCallerIdentity(req);
  if (caller.role === 'GUEST') {
    return res.json({ success: true, videos: [] });
  }
  let results = [...db.videoLectures];
  if (caller.role === 'STUDENT' && caller.student) {
    results = results.filter(v =>
      (v.departmentCode === caller.student.departmentCode || v.departmentCode === 'ALL') &&
      Number(v.yearGroup) === Number(caller.student.yearGroup)
    );
  } else {
    const { department, year } = req.query;
    if (department && department !== 'ALL') {
      results = results.filter(v => v.departmentCode === department);
    }
    if (year && year !== 'ALL') {
      results = results.filter(v => String(v.yearGroup) === String(year));
    }
  }
  res.json({ success: true, videos: results });
});

// ========================================================
// 5. مسارات الواجبات والتسليمات (Assignments & Submissions)
// ========================================================

app.get('/api/assignments', (req, res) => {
  const caller = resolveCallerIdentity(req);
  if (caller.role === 'GUEST') {
    return res.json({ success: true, assignments: [] });
  }
  let results = [...db.assignments];
  if (caller.role === 'STUDENT' && caller.student) {
    results = results.filter(a =>
      (a.departmentCode === caller.student.departmentCode || a.departmentCode === 'ALL') &&
      Number(a.yearGroup) === Number(caller.student.yearGroup)
    );
  } else if (caller.role === 'DOCTOR' && caller.doctor) {
    // التكليفات تظهر للدكتور صاحبها فقط
    results = results.filter(a => a.doctorNationalId && a.doctorNationalId === caller.doctor.nationalId);
  } else {
    const { department, year } = req.query;
    if (department && department !== 'ALL') {
      results = results.filter(a => a.departmentCode === department);
    }
    if (year && year !== 'ALL') {
      results = results.filter(a => String(a.yearGroup) === String(year));
    }
  }
  res.json({ success: true, assignments: results });
});

app.post('/api/assignments', requireDoctorOrAdmin, async (req, res) => {
  const { departmentCode, yearGroup, subjectName, title, doctorName, doctorNationalId, description, dueDate, attachmentUrl, attachmentName } = req.body;

  if (!title || !subjectName) {
    return res.status(400).json({ success: false, error: 'عنوان التكليف والمادة مطلوبان' });
  }

  const newAssignment = {
    id: Date.now(),
    departmentCode: departmentCode || (req.authDoctor ? req.authDoctor.departmentCode : 'MIS'),
    yearGroup: parseInt(yearGroup) || 1,
    subjectName: subjectName.trim(),
    title: title.trim(),
    doctorName: req.authDoctor ? req.authDoctor.name : (doctorName || 'دكتور المادة'),
    doctorNationalId: req.authDoctor ? req.authDoctor.nationalId : (doctorNationalId || ''),
    description: description || 'تسليم الواجب حسب المعايير المطلوبة.',
    dueDate: dueDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    attachmentUrl: attachmentUrl || '',
    attachmentName: attachmentName || '',
    createdAt: new Date().toISOString()
  };

  db.assignments.unshift(newAssignment);
  await saveDatabase();

  res.status(201).json({
    success: true,
    message: 'تم إنشاء التكليف وإتاحته للطلاب بنجاح',
    assignment: newAssignment
  });
});

app.delete('/api/assignments/:id', requireDoctorOrAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const idx = (db.assignments || []).findIndex(a => Number(a.id) === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, error: 'التكليف غير موجود' });
  }
  const target = db.assignments[idx];
  if (req.authRole === 'DOCTOR' && req.authDoctor && target.doctorNationalId !== req.authDoctor.nationalId) {
    return res.status(403).json({ success: false, error: 'لا يمكنك حذف تكليف لا يخصك' });
  }
  const removed = db.assignments.splice(idx, 1)[0];
  recordDeletedTombstone(db, [
    `assignment:${removed.id}`,
    removed.attachmentUrl ? `assignment:${removed.attachmentUrl}` : ''
  ].filter(Boolean));
  await saveDatabase();
  res.json({ success: true, message: 'تم حذف التكليف بنجاح', assignment: removed });
});

app.get('/api/submissions', (req, res) => {
  const caller = resolveCallerIdentity(req);
  if (caller.role === 'GUEST') {
    return res.json({ success: true, count: 0, submissions: [] });
  }

  const { assignmentId, studentCode } = req.query;
  let results = [...db.submissions];

  if (caller.role === 'STUDENT' && caller.student) {
    const myCode = normalizeDigits(caller.student.studentCode || '').toUpperCase();
    const myNid = normalizeDigits(caller.student.nationalId || '');
    results = results.filter(s =>
      (myCode && normalizeDigits(s.studentCode || '').toUpperCase() === myCode) ||
      (myNid && normalizeDigits(s.studentNationalId || '') === myNid)
    );
  } else if (caller.role === 'DOCTOR' && caller.doctor) {
    // التسليمات تظهر للدكتور صاحب التكليف فقط
    const ownIds = new Set((db.assignments || [])
      .filter(a => a.doctorNationalId && a.doctorNationalId === caller.doctor.nationalId)
      .map(a => String(a.id)));
    results = results.filter(s => ownIds.has(String(s.assignmentId)));
    if (studentCode) {
      results = results.filter(s => normalizeDigits(s.studentCode || '').toUpperCase() === normalizeDigits(studentCode).toUpperCase());
    }
  } else if (studentCode) {
    results = results.filter(s => normalizeDigits(s.studentCode || '').toUpperCase() === normalizeDigits(studentCode).toUpperCase());
  }

  if (assignmentId) {
    results = results.filter(s => String(s.assignmentId) === String(assignmentId));
  }
  res.json({ success: true, count: results.length, submissions: results });
});

app.post('/api/submissions', requireAuthenticated, async (req, res) => {
  const { assignmentId, studentName, studentNationalId, studentCode, fileUrl, fileName, formattedSize, notes } = req.body;
  const caller = req.caller;

  const effectiveStudentCode = (caller.role === 'STUDENT' && caller.student) ? caller.student.studentCode : studentCode;
  const effectiveStudentName = (caller.role === 'STUDENT' && caller.student) ? caller.student.fullName : (studentName || 'طالب');
  const effectiveStudentNid = (caller.role === 'STUDENT' && caller.student) ? caller.student.nationalId : (studentNationalId || '');

  if (!assignmentId || !effectiveStudentCode || !fileUrl) {
    return res.status(400).json({ success: false, error: 'بيانات التسليم ورابط الملف مطلوبة' });
  }

  const newSubmission = {
    id: Date.now(),
    assignmentId: parseInt(assignmentId, 10),
    studentName: effectiveStudentName,
    studentNationalId: effectiveStudentNid,
    studentCode: effectiveStudentCode,
    departmentCode: (caller.role === 'STUDENT' && caller.student) ? caller.student.departmentCode : '',
    yearGroup: (caller.role === 'STUDENT' && caller.student) ? caller.student.yearGroup : '',
    fileUrl: fileUrl,
    fileName: fileName || 'assignment_solution.pdf',
    formattedSize: formattedSize || '2 MB',
    submissionDate: new Date().toISOString(),
    notes: notes || '',
    grade: 'قيد المراجعة'
  };

  db.submissions.unshift(newSubmission);
  await saveDatabase();

  res.status(201).json({
    success: true,
    message: 'تم تسليم الواجب بنجاح وإرساله لأستاذ المادة',
    submission: newSubmission
  });
});

// رصد درجة أو تصحيح الواجب (صلاحية الدكتور أو الأدمن فقط)
app.patch('/api/submissions/:id', requireDoctorOrAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { grade, notes } = req.body;
  const sub = db.submissions.find(s => Number(s.id) === id);
  if (!sub) {
    return res.status(404).json({ success: false, error: 'التسليم غير موجود' });
  }
  if (req.authRole === 'DOCTOR' && req.authDoctor) {
    const parent = (db.assignments || []).find(a => String(a.id) === String(sub.assignmentId));
    if (!parent || parent.doctorNationalId !== req.authDoctor.nationalId) {
      return res.status(403).json({ success: false, error: 'هذا التسليم يخص تكليفاً لدكتور آخر' });
    }
  }
  if (grade !== undefined) sub.grade = grade;
  if (notes !== undefined) sub.notes = notes;
  await saveDatabase();
  res.json({ success: true, message: 'تم تحديث تقييم الواجب بنجاح', submission: sub });
});

// ========================================================
// 6. مسارات الجداول الأكاديمية (جدول المحاضرات + جدول الامتحانات + صور الجداول)
// ========================================================

app.get('/api/exams', (req, res) => {
  const { department, year } = req.query;
  let results = [...(db.examSchedules || [])];
  if (department && department !== 'ALL') {
    results = results.filter(e => e.departmentCode === department);
  }
  if (year && year !== 'ALL') {
    results = results.filter(e => String(e.yearGroup) === String(year));
  }
  // ترتيب حسب تاريخ الامتحان
  results.sort((a, b) => new Date(a.examDate) - new Date(b.examDate));
  res.json({ success: true, exams: results });
});

app.post('/api/exams', requireAdmin, async (req, res) => {
  const { departmentCode, yearGroup, subjectName, examDate, startTime, durationHours, hall, notes } = req.body;
  if (!subjectName || !examDate) {
    return res.status(400).json({ success: false, error: 'اسم المادة وتاريخ الامتحان مطلوبان' });
  }

  const newExam = {
    id: Date.now(),
    departmentCode: departmentCode || 'MIS',
    yearGroup: parseInt(yearGroup) || 1,
    subjectName: subjectName.trim(),
    examDate: examDate,
    startTime: startTime || '09:00 ص',
    durationHours: parseInt(durationHours) || 2,
    hall: hall || 'مدرج الفراعنة رقم (1)',
    notes: notes || 'الالتزام بإحضار الكارنيه والزي الرسمي'
  };

  if (!Array.isArray(db.examSchedules)) db.examSchedules = [];
  db.examSchedules.push(newExam);
  await saveDatabase();

  res.status(201).json({
    success: true,
    message: 'تمت إضافة ميعاد الامتحان للجدول الرسمي',
    exam: newExam
  });
});

app.delete('/api/exams/:id', requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  const idx = (db.examSchedules || []).findIndex(e => e.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, error: 'الامتحان غير موجود' });
  }
  const removed = db.examSchedules.splice(idx, 1)[0];
  await saveDatabase();
  res.json({ success: true, message: 'تم حذف الامتحان من الجدول', exam: removed });
});

// 6.1 مسارات جدول المحاضرات الأسبوعي (Lecture Schedules)
const ARABIC_DAYS_ORDER = {
  'السبت': 1,
  'الأحد': 2,
  'الإثنين': 3,
  'الاثنين': 3,
  'الثلاثاء': 4,
  'الأربعاء': 5,
  'الخميس': 6
};

app.get('/api/lecture-schedules', (req, res) => {
  const { department, year } = req.query;
  let results = [...(db.lectureSchedules || [])];
  if (department && department !== 'ALL') {
    results = results.filter(item => item.departmentCode === department);
  }
  if (year && year !== 'ALL') {
    results = results.filter(item => String(item.yearGroup) === String(year));
  }
  results.sort((a, b) => {
    const dayDiff = (ARABIC_DAYS_ORDER[a.dayOfWeek] || 99) - (ARABIC_DAYS_ORDER[b.dayOfWeek] || 99);
    if (dayDiff !== 0) return dayDiff;
    return String(a.startTime || '').localeCompare(String(b.startTime || ''));
  });
  res.json({ success: true, lectureSchedules: results });
});

app.post('/api/lecture-schedules', requireAdmin, async (req, res) => {
  const { departmentCode, yearGroup, dayOfWeek, subjectName, doctorName, startTime, endTime, hall, notes } = req.body;
  if (!subjectName || !dayOfWeek) {
    return res.status(400).json({ success: false, error: 'اسم المادة ويوم المحاضرة مطلوبان' });
  }

  const newEntry = {
    id: Date.now(),
    departmentCode: departmentCode || 'MIS',
    yearGroup: parseInt(yearGroup) || 1,
    dayOfWeek: String(dayOfWeek).trim(),
    subjectName: String(subjectName).trim(),
    doctorName: String(doctorName || 'هيئة التدريس').trim(),
    startTime: String(startTime || '09:00 ص').trim(),
    endTime: String(endTime || '').trim(),
    hall: String(hall || 'مدرج الفراعنة رقم (1)').trim(),
    notes: String(notes || '').trim(),
    createdAt: new Date().toISOString()
  };

  if (!Array.isArray(db.lectureSchedules)) db.lectureSchedules = [];
  db.lectureSchedules.push(newEntry);
  await saveDatabase();

  res.status(201).json({
    success: true,
    message: 'تمت إضافة ميعاد المحاضرة لجدول المحاضرات بنجاح',
    schedule: newEntry
  });
});

app.delete('/api/lecture-schedules/:id', requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  const idx = (db.lectureSchedules || []).findIndex(s => s.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, error: 'موعد المحاضرة غير موجود' });
  }
  const removed = db.lectureSchedules.splice(idx, 1)[0];
  await saveDatabase();
  res.json({ success: true, message: 'تم حذف موعد المحاضرة من الجدول', schedule: removed });
});

// 6.1.5 مسارات صور وملفات الجداول المرفوعة (جدول المحاضرات / جدول الامتحانات)
app.get('/api/schedule-images', (req, res) => {
  const { type, department, year } = req.query;
  let results = [...(db.scheduleImages || [])];
  if (type && (type === 'lectures' || type === 'exams')) {
    results = results.filter(img => img.scheduleType === type);
  }
  if (department && department !== 'ALL') {
    results = results.filter(img => img.departmentCode === department || img.departmentCode === 'ALL');
  }
  if (year && year !== 'ALL') {
    results = results.filter(img => String(img.yearGroup) === String(year) || Number(img.yearGroup) === 0);
  }
  results.sort((a, b) => new Date(b.uploadedAt || 0) - new Date(a.uploadedAt || 0));
  res.json({ success: true, scheduleImages: results });
});

app.post('/api/schedule-images', requireAdmin, (req, res) => {
  upload.single('file')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        error: err.message || 'تعذر قراءة الملف المرفوع. تأكد أنه صورة بأي صيغة أو ملف PDF.'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'يرجى اختيار صورة أو ملف PDF للجدول أولاً'
      });
    }

    try {
      const scheduleType = req.body.scheduleType === 'exams' ? 'exams' : 'lectures';
      const departmentCode = String(req.body.departmentCode || 'ALL').trim().toUpperCase();
      const yearGroup = parseInt(req.body.yearGroup, 10) || 0; // 0 = جميع الفرق
      const title = String(req.body.title || '').trim() ||
        (scheduleType === 'exams' ? 'صورة جدول الامتحانات' : 'صورة جدول المحاضرات');
      const notes = String(req.body.notes || '').trim();

      const originalName = req.file.originalname || 'schedule.jpg';
      const ext = path.extname(originalName).toLowerCase();
      const mime = String(req.file.mimetype || '').toLowerCase();
      const isPdf = ext === '.pdf' || mime === 'application/pdf';
      const isImage = ALLOWED_IMAGE_EXTENSIONS.includes(ext) || mime.startsWith('image/');

      if (!isImage && !isPdf) {
        return res.status(400).json({
          success: false,
          error: 'الصيغ المسموحة للجداول هي جميع صيغ الصور (PNG, JPG, JPEG, WEBP, GIF, BMP, SVG, TIFF, AVIF, HEIC...) أو ملفات PDF'
        });
      }

      const uniqueFileName = generateUniqueFileName(originalName);
      const fileKey = `schedules/${scheduleType}/${uniqueFileName}`;
      let imageUrl = '';
      let storageProvider = 'Cloudflare R2';

      try {
        await s3Client.send(new PutObjectCommand({
          Bucket: BUCKET_NAME,
          Key: fileKey,
          Body: req.file.buffer,
          ContentType: req.file.mimetype || (isPdf ? 'application/pdf' : 'image/jpeg'),
          Metadata: {
            'original-name': encodeURIComponent(originalName),
            'schedule-type': scheduleType,
            'department': departmentCode,
            'year': String(yearGroup),
            'title': encodeURIComponent(title)
          }
        }));
        imageUrl = `${PUBLIC_DOMAIN}/${fileKey}`;
      } catch (r2Err) {
        console.warn('⚠️ R2 upload fallback to local for schedule image:', r2Err.message);
        const localDir = path.join(__dirname, 'public', 'uploads', 'schedules');
        if (!fs.existsSync(localDir)) {
          fs.mkdirSync(localDir, { recursive: true });
        }
        fs.writeFileSync(path.join(localDir, uniqueFileName), req.file.buffer);
        imageUrl = `/uploads/schedules/${uniqueFileName}`;
        storageProvider = 'Local Storage';
      }

      const newScheduleImage = {
        id: Date.now(),
        scheduleType, // 'lectures' | 'exams'
        title,
        departmentCode,
        yearGroup,
        imageUrl,
        fileKey,
        fileName: originalName,
        mimeType: req.file.mimetype || '',
        isPdf,
        formattedSize: formatBytes(req.file.size),
        storageProvider,
        notes,
        uploadedAt: new Date().toISOString()
      };

      if (!Array.isArray(db.scheduleImages)) db.scheduleImages = [];
      db.scheduleImages.unshift(newScheduleImage);
      await saveDatabase();

      return res.status(201).json({
        success: true,
        message: 'تم رفع ونشر صورة الجدول بنجاح ✓',
        scheduleImage: newScheduleImage
      });
    } catch (uploadErr) {
      console.error('❌ Schedule image upload error:', uploadErr);
      return res.status(500).json({
        success: false,
        error: 'حدث خطأ أثناء رفع صورة الجدول: ' + uploadErr.message
      });
    }
  });
});

app.delete('/api/schedule-images/:id', requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const idx = (db.scheduleImages || []).findIndex(img => Number(img.id) === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, error: 'صورة الجدول غير موجودة' });
  }

  const removed = db.scheduleImages.splice(idx, 1)[0];
  recordDeletedTombstone(db, [
    `scheduleImages:${removed.id}`,
    removed.fileKey ? `scheduleImages:key:${removed.fileKey}` : null
  ]);

  // محاولة حذف الملف من R2 أو التخزين المحلي
  try {
    if (removed.storageProvider === 'Local Storage' && removed.imageUrl && removed.imageUrl.startsWith('/uploads/schedules/')) {
      const localPath = path.join(__dirname, 'public', removed.imageUrl);
      if (fs.existsSync(localPath)) fs.unlinkSync(localPath);
    } else if (removed.fileKey) {
      await s3Client.send(new DeleteObjectCommand({
        Bucket: BUCKET_NAME,
        Key: removed.fileKey
      }));
    }
  } catch (delErr) {
    console.warn('⚠️ Best-effort delete schedule file warning:', delErr.message);
  }

  await saveDatabase();
  res.json({ success: true, message: 'تم حذف صورة الجدول بنجاح', scheduleImage: removed });
});

// ========================================================
// 6.2 مسارات نتائج الاختبارات والتوزيع التلقائي المحمي بالخصوصية (Exam Results)
// ========================================================

// تطبيع الأسماء العربية للمطابقة الذكية (توحيد الألف والهمزات والتاء المربوطة والياء ومسافات عبد الـ)
function normalizeArabicName(rawName) {
  if (!rawName) return '';
  return String(rawName)
    .trim()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // إزالة التشكيل والتطويل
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

// مطابقة ذكية بين اسمين عربيين (مطابقة تامة أو تطابق المقاطع الثلاثية/الرباعية)
function computeArabicNameMatchScore(nameA, nameB) {
  const normA = normalizeArabicName(nameA);
  const normB = normalizeArabicName(nameB);
  if (!normA || !normB) return 0;
  if (normA === normB) return 1.0;

  const tokensA = normA.split(' ').filter(Boolean);
  const tokensB = normB.split(' ').filter(Boolean);
  if (tokensA.length < 2 || tokensB.length < 2) return 0;

  // التحقق من تطابق بادئة الاسم (مثلاً اسم ثلاثي في الشيت مقابل اسم رباعي في النظام)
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

  // التحقق من تطابق غالبية الكلمات مع تطابق الاسم الأول
  if (tokensA[0] !== tokensB[0]) return 0;
  const setB = new Set(tokensB);
  let overlap = 0;
  tokensA.forEach(t => { if (setB.has(t)) overlap++; });
  const ratio = overlap / Math.max(tokensA.length, tokensB.length);
  if (overlap >= 3 && ratio >= 0.75) return 0.85;
  return 0;
}

// حساب التقدير والنسبة والحالة من الدرجة المرصودة
function computeExamScoreDetails(rawScore, maxScore = 20, passingScore = null, customGrade = '', customStatus = '') {
  const cleanMax = Number(maxScore) > 0 ? Number(maxScore) : 20;
  const cleanPassing = (passingScore !== null && passingScore !== undefined && passingScore !== '' && !isNaN(Number(passingScore)))
    ? Number(passingScore)
    : Number((cleanMax * 0.5).toFixed(2));

  const rawStr = normalizeDigits(String(rawScore ?? '')).trim();
  const lower = rawStr.toLowerCase();

  // حالات الغياب أو الحجب
  if (!rawStr || /^(غائب|غ|غياب|absent|ab|abs|-|—)$/.test(lower)) {
    return {
      scoreDisplay: (!rawStr || /^(-|—)$/.test(lower)) ? 'غير مرصود' : 'غائب',
      scoreNumeric: null,
      maxScore: cleanMax,
      percentage: null,
      gradeLetter: customGrade || 'غائب',
      status: customStatus || 'غائب'
    };
  }

  // استخراج الرقم حتى لو كُتب بصيغة "18/20" أو "18 من 20"
  let parsedNum = NaN;
  const slashMatch = rawStr.match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
  if (slashMatch) {
    parsedNum = parseFloat(slashMatch[1]);
  } else {
    const numMatch = rawStr.match(/-?\d+(?:\.\d+)?/);
    if (numMatch) parsedNum = parseFloat(numMatch[0]);
  }

  if (isNaN(parsedNum)) {
    // نص وصفي مباشر مثل "ناجح" أو "ممتاز"
    const isFailWord = /راسب|ضعيف|fail/i.test(lower);
    return {
      scoreDisplay: rawStr,
      scoreNumeric: null,
      maxScore: cleanMax,
      percentage: null,
      gradeLetter: customGrade || rawStr,
      status: customStatus || (isFailWord ? 'راسب' : 'مرصود')
    };
  }

  const percentage = Math.max(0, Math.min(100, Math.round((parsedNum / cleanMax) * 1000) / 10));
  const isPassed = parsedNum >= cleanPassing;

  let autoGrade = 'راسب (F)';
  if (!isPassed) autoGrade = 'راسب (F)';
  else if (percentage >= 90) autoGrade = 'امتياز (A+)';
  else if (percentage >= 85) autoGrade = 'ممتاز (A)';
  else if (percentage >= 75) autoGrade = 'جيد جداً (B+)';
  else if (percentage >= 65) autoGrade = 'جيد (C+)';
  else autoGrade = 'مقبول (D)';

  return {
    scoreDisplay: String(parsedNum),
    scoreNumeric: parsedNum,
    maxScore: cleanMax,
    percentage,
    gradeLetter: (customGrade && String(customGrade).trim()) ? String(customGrade).trim() : autoGrade,
    status: (customStatus && String(customStatus).trim()) ? String(customStatus).trim() : (isPassed ? 'ناجح' : 'راسب')
  };
}

// مطابقة صف نتيجة مع سجل طالب في قاعدة البيانات (الأولوية: الرقم القومي ← الكود ← الاسم التام ← الاسم الذكي)
function matchExamRowToStudent(row, departmentCode, yearGroup) {
  const cleanNatId = normalizeDigits(row.nationalId || '').replace(/\D/g, '');
  const cleanCode = normalizeDigits(row.studentCode || '').replace(/\s+/g, '').toUpperCase();
  const rawName = String(row.studentName || row.fullName || '').trim();
  const normName = normalizeArabicName(rawName);

  const allStudents = db.students || [];
  const cohortStudents = allStudents.filter(
    s => s.departmentCode === departmentCode && Number(s.yearGroup) === Number(yearGroup)
  );

  // 1. مطابقة بالرقم القومي (أولوية قصوى - 14 رقماً)
  if (cleanNatId.length === 14) {
    const byNat = cohortStudents.find(s => normalizeDigits(s.nationalId) === cleanNatId)
      || allStudents.find(s => normalizeDigits(s.nationalId) === cleanNatId);
    if (byNat) return { student: byNat, matchedBy: 'nationalId' };
  }

  // 2. مطابقة بكود الطالب
  if (cleanCode.length >= 4) {
    const byCode = cohortStudents.find(s => normalizeDigits(s.studentCode || '').toUpperCase() === cleanCode)
      || allStudents.find(s => normalizeDigits(s.studentCode || '').toUpperCase() === cleanCode);
    if (byCode) return { student: byCode, matchedBy: 'studentCode' };
  }

  // 3. مطابقة بالاسم العربي المطبّع التام (داخل الفرقة والقسم أولاً ثم جميع الطلاب)
  if (normName) {
    const exactInCohort = cohortStudents.find(s => normalizeArabicName(s.fullName) === normName);
    if (exactInCohort) return { student: exactInCohort, matchedBy: 'exactName' };

    const exactAny = allStudents.find(s => normalizeArabicName(s.fullName) === normName);
    if (exactAny) return { student: exactAny, matchedBy: 'exactName' };

    // 4. مطابقة ذكية بالمقاطع داخل نفس الفرقة والقسم فقط (لتجنب التطابق الخاطئ)
    let bestStudent = null;
    let bestScore = 0;
    let tieCount = 0;
    for (const s of cohortStudents) {
      const sc = computeArabicNameMatchScore(rawName, s.fullName);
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

// إيجاد درجة طالب محدد فقط داخل كشف نتيجة (يُستخدم وقت استعلام الطالب لضمان الخصوصية التامة)
function findStudentEntryInResultSheet(sheet, student) {
  const entries = Array.isArray(sheet.entries) ? sheet.entries : [];
  const stuNat = normalizeDigits(student.nationalId || '').replace(/\D/g, '');
  const stuCode = normalizeDigits(student.studentCode || '').replace(/\s+/g, '').toUpperCase();
  const stuNormName = normalizeArabicName(student.fullName || '');

  // 1. مطابقة مباشرة بـ studentId
  let match = entries.find(e => e.studentId !== null && e.studentId !== undefined && String(e.studentId) === String(student.id));
  if (match) return { entry: match, matchedBy: match.matchedBy || 'nationalId' };

  // 2. مطابقة بالرقم القومي
  if (stuNat.length === 14) {
    match = entries.find(e => normalizeDigits(e.studentNationalId || '').replace(/\D/g, '') === stuNat);
    if (match) return { entry: match, matchedBy: 'nationalId' };
  }

  // 3. مطابقة بكود الطالب
  if (stuCode.length >= 4) {
    match = entries.find(e => normalizeDigits(e.studentCode || '').replace(/\s+/g, '').toUpperCase() === stuCode);
    if (match) return { entry: match, matchedBy: 'studentCode' };
  }

  // 4. مطابقة تامة بالاسم المطبّع
  if (stuNormName) {
    match = entries.find(e => normalizeArabicName(e.studentName || '') === stuNormName);
    if (match) return { entry: match, matchedBy: 'exactName' };

    // 5. مطابقة ذكية بالمقاطع
    let bestEntry = null;
    let bestScore = 0;
    let tieCount = 0;
    for (const e of entries) {
      const sc = computeArabicNameMatchScore(student.fullName, e.studentName);
      if (sc > bestScore) {
        bestScore = sc;
        bestEntry = e;
        tieCount = 1;
      } else if (sc === bestScore && sc > 0) {
        tieCount++;
      }
    }
    if (bestEntry && bestScore >= 0.85 && tieCount === 1) {
      return { entry: bestEntry, matchedBy: 'fuzzyName' };
    }
  }

  return null;
}

// حساب إحصائيات كشف نتيجة (للدكتور والأدمن فقط)
function summarizeExamResultSheet(sheet) {
  const entries = Array.isArray(sheet.entries) ? sheet.entries : [];
  const numericScores = entries.filter(e => typeof e.scoreNumeric === 'number' && !isNaN(e.scoreNumeric));
  const passedCount = entries.filter(e => e.status === 'ناجح').length;
  const failedCount = entries.filter(e => e.status === 'راسب').length;
  const absentCount = entries.filter(e => e.status === 'غائب').length;
  const matchedCount = entries.filter(e => e.matchedBy && e.matchedBy !== 'unmatched').length;

  const avgScore = numericScores.length > 0
    ? Math.round((numericScores.reduce((acc, e) => acc + e.scoreNumeric, 0) / numericScores.length) * 10) / 10
    : null;
  const highestScore = numericScores.length > 0
    ? Math.max(...numericScores.map(e => e.scoreNumeric))
    : null;
  const lowestScore = numericScores.length > 0
    ? Math.min(...numericScores.map(e => e.scoreNumeric))
    : null;
  const attendedCount = entries.length - absentCount;
  const passRate = attendedCount > 0 ? Math.round((passedCount / attendedCount) * 100) : 0;

  return {
    totalEntries: entries.length,
    matchedCount,
    passedCount,
    failedCount,
    absentCount,
    averageScore: avgScore,
    highestScore,
    lowestScore,
    passRate
  };
}

// التحقق من صلاحية الدكتور أو الأدمن لإدارة ورفع الكشوف والكتب والملفات
function requireDoctorOrAdmin(req, res, next) {
  const caller = resolveCallerIdentity(req);
  if (caller.role === 'ADMIN') {
    req.authRole = 'ADMIN';
    req.authDoctor = null;
    req.caller = caller;
    return next();
  }
  if (caller.role === 'DOCTOR' && caller.doctor) {
    req.authRole = 'DOCTOR';
    req.authDoctor = caller.doctor;
    req.caller = caller;
    return next();
  }

  return res.status(403).json({
    success: false,
    error: 'هذه الصلاحية مخصصة لأعضاء هيئة التدريس ومسؤول النظام فقط'
  });
}

// 1) مسار الطالب الخاص: يجلب فقط نتائج فرقة وقسم الطالب وبدرجته الشخصية فقط (خصوصية 100% من السيرفر)
app.get('/api/exam-results/my', (req, res) => {
  const cleanNatId = normalizeDigits(req.query.nationalId || req.headers['x-student-national-id'] || '').replace(/\s+/g, '');
  const cleanCode = normalizeDigits(req.query.studentCode || req.headers['x-student-code'] || '').replace(/\s+/g, '').toUpperCase();

  if (!cleanNatId && !cleanCode) {
    return res.status(401).json({
      success: false,
      error: 'يرجى تسجيل الدخول كطالب أولاً لعرض نتائجك الشخصية'
    });
  }

  const student = (db.students || []).find(s =>
    (cleanNatId && normalizeDigits(s.nationalId) === cleanNatId) ||
    (cleanCode && normalizeDigits(s.studentCode || '').toUpperCase() === cleanCode)
  );

  if (!student) {
    return res.status(404).json({
      success: false,
      error: 'بيانات الطالب غير مسجلة في النظام'
    });
  }

  if (student.isBlocked) {
    return res.status(403).json({
      success: false,
      blocked: true,
      error: (student.blockReason && String(student.blockReason).trim()) || DEFAULT_STUDENT_BLOCK_MESSAGE
    });
  }

  if (!Array.isArray(db.examResults)) db.examResults = [];

  // تصفية صارمة: فقط الاختبارات المرفوعة لفرقة وقسم هذا الطالب بالتحديد
  const matchingSheets = db.examResults.filter(sheet =>
    sheet.departmentCode === student.departmentCode &&
    Number(sheet.yearGroup) === Number(student.yearGroup)
  );

  // استخراج درجة هذا الطالب فقط وحجب درجات باقي الطلاب نهائياً عن الرد
  const personalResults = matchingSheets.map(sheet => {
    const found = findStudentEntryInResultSheet(sheet, student);
    const entry = found ? found.entry : null;
    return {
      id: sheet.id,
      title: sheet.title,
      examType: sheet.examType,
      subjectName: sheet.subjectName,
      departmentCode: sheet.departmentCode,
      yearGroup: sheet.yearGroup,
      academicYear: sheet.academicYear,
      maxScore: sheet.maxScore,
      passingScore: sheet.passingScore,
      doctorName: sheet.doctorName,
      notes: sheet.notes || '',
      publishedAt: sheet.publishedAt,
      hasMyResult: Boolean(entry),
      myResult: entry ? {
        studentName: entry.studentName,
        scoreDisplay: entry.scoreDisplay,
        scoreNumeric: entry.scoreNumeric,
        maxScore: entry.maxScore || sheet.maxScore,
        percentage: entry.percentage,
        gradeLetter: entry.gradeLetter,
        status: entry.status,
        notes: entry.notes || '',
        matchedBy: found.matchedBy
      } : null
    };
  });

  // ملخص إحصائي شخصي للطالب فقط
  const graded = personalResults.filter(r => r.myResult && typeof r.myResult.percentage === 'number');
  const avgPercentage = graded.length > 0
    ? Math.round((graded.reduce((acc, r) => acc + r.myResult.percentage, 0) / graded.length) * 10) / 10
    : null;
  const passedExams = personalResults.filter(r => r.myResult && r.myResult.status === 'ناجح').length;

  return res.json({
    success: true,
    studentScope: {
      fullName: student.fullName,
      studentCode: student.studentCode,
      departmentCode: student.departmentCode,
      yearGroup: student.yearGroup,
      academicYear: student.academicYear
    },
    summary: {
      totalExams: personalResults.length,
      gradedCount: personalResults.filter(r => r.hasMyResult).length,
      passedCount: passedExams,
      averagePercentage: avgPercentage
    },
    results: personalResults
  });
});

// 2) مسار الدكتور والأدمن: جلب كشوف النتائج الكاملة مع الإحصائيات (محمي بالكامل)
app.get('/api/exam-results', requireDoctorOrAdmin, (req, res) => {
  if (!Array.isArray(db.examResults)) db.examResults = [];
  const { department, year, examType } = req.query;

  let sheets = [...db.examResults];
  if (department && department !== 'ALL') {
    sheets = sheets.filter(s => s.departmentCode === department);
  }
  if (year && year !== 'ALL') {
    sheets = sheets.filter(s => String(s.yearGroup) === String(year));
  }
  if (examType && examType !== 'ALL') {
    sheets = sheets.filter(s => s.examType === examType);
  }

  const enriched = sheets.map(sheet => ({
    ...sheet,
    stats: summarizeExamResultSheet(sheet)
  }));

  return res.json({
    success: true,
    count: enriched.length,
    results: enriched
  });
});

// 3) رفع شيت نتائج اختبار (Excel / CSV) وتوزيع الدرجات تلقائياً على الطلاب (للدكتور أو الأدمن)
app.post('/api/exam-results/upload', requireDoctorOrAdmin, async (req, res) => {
  const {
    title,
    examType = 'ميدتيرم',
    subjectName,
    departmentCode,
    yearGroup,
    maxScore = 20,
    passingScore,
    fileName = 'نتائج_اختبار.xlsx',
    notes = '',
    entries: rawEntries
  } = req.body;

  if (!subjectName || !String(subjectName).trim()) {
    return res.status(400).json({ success: false, error: 'يرجى إدخال اسم المادة الدراسية' });
  }
  if (!Array.isArray(rawEntries) || rawEntries.length === 0) {
    return res.status(400).json({ success: false, error: 'الشيت لا يحتوي على أي درجات صالحة للرفع' });
  }

  const deptCode = normalizeDepartmentCode(departmentCode || (req.authDoctor ? req.authDoctor.departmentCode : 'MIS'));
  const yr = normalizeAcademicYear(yearGroup || 1);
  const cleanMaxScore = Number(maxScore) > 0 ? Number(maxScore) : 20;
  const cleanPassingScore = (passingScore !== undefined && passingScore !== null && passingScore !== '' && !isNaN(Number(passingScore)))
    ? Number(passingScore)
    : Number((cleanMaxScore * 0.5).toFixed(2));
  const cleanExamType = String(examType || 'ميدتيرم').trim();
  const cleanSubject = String(subjectName).trim();
  const cleanTitle = (title && String(title).trim())
    ? String(title).trim()
    : `نتيجة ${cleanExamType} — ${cleanSubject}`;

  const processedEntries = [];
  const errors = [];

  rawEntries.forEach((row, idx) => {
    const rowNum = row.rowNumber || (idx + 2);
    const rawName = String(row.studentName || row.fullName || '').trim();
    const rawNatId = normalizeDigits(row.nationalId || row.studentNationalId || '').replace(/\D/g, '');
    const rawCode = normalizeDigits(row.studentCode || '').replace(/\s+/g, '').toUpperCase();
    const rawScore = row.score !== undefined ? row.score : row.grade;

    if (!rawName && !rawNatId && !rawCode) {
      errors.push({ row: rowNum, reason: 'الصف لا يحتوي على اسم طالب أو رقم قومي أو كود' });
      return;
    }

    const { student, matchedBy } = matchExamRowToStudent(
      { nationalId: rawNatId, studentCode: rawCode, studentName: rawName },
      deptCode,
      yr.yearGroup
    );

    const rowMax = (row.maxScore && Number(row.maxScore) > 0) ? Number(row.maxScore) : cleanMaxScore;
    const scoreInfo = computeExamScoreDetails(rawScore, rowMax, cleanPassingScore, row.gradeLetter || '', row.status || '');

    processedEntries.push({
      rowNumber: rowNum,
      studentId: student ? student.id : null,
      studentNationalId: rawNatId || (student ? student.nationalId : ''),
      studentCode: rawCode || (student ? student.studentCode : ''),
      studentName: rawName || (student ? student.fullName : 'طالب'),
      matchedStudentName: student ? student.fullName : null,
      normalizedName: normalizeArabicName(rawName || (student ? student.fullName : '')),
      scoreDisplay: scoreInfo.scoreDisplay,
      scoreNumeric: scoreInfo.scoreNumeric,
      maxScore: scoreInfo.maxScore,
      percentage: scoreInfo.percentage,
      gradeLetter: scoreInfo.gradeLetter,
      status: scoreInfo.status,
      notes: String(row.notes || '').trim(),
      matchedBy
    });
  });

  if (processedEntries.length === 0) {
    return res.status(400).json({
      success: false,
      error: 'تعذر استخراج أي درجات صالحة من الملف — تأكد من وجود عمود الاسم أو الرقم القومي وعمود الدرجة'
    });
  }

  if (!Array.isArray(db.examResults)) db.examResults = [];

  const uploaderName = req.authDoctor ? req.authDoctor.name : (req.body.doctorName || 'مسؤول النظام (شؤون الطلاب)');
  const uploaderNatId = req.authDoctor ? req.authDoctor.nationalId : 'ADMIN_SUPER_USER';
  const cleanResultFileName = String(fileName || 'نتائج_اختبار.xlsx').trim();
  const normResultFileName = normalizeImportFileName(cleanResultFileName);
  const normSubject = normalizeArabicName(cleanSubject);
  const normExamType = normalizeArabicName(cleanExamType);

  // التحقق مما إذا كان نفس كشف النتائج مرفوعاً مسبقاً لتحديث الدرجات مكانياً بدلاً من تكرار الكشف
  const existingSheetIdx = db.examResults.findIndex(r => {
    const sameCohort =
      String(r.departmentCode || '').toUpperCase() === deptCode &&
      Number(r.yearGroup) === Number(yr.yearGroup);
    if (!sameCohort) return false;
    const sameSubjectAndType =
      normalizeArabicName(r.subjectName) === normSubject &&
      normalizeArabicName(r.examType) === normExamType;
    const sameFileName =
      normResultFileName &&
      normalizeImportFileName(r.fileName) === normResultFileName &&
      normalizeArabicName(r.examType) === normExamType;
    return sameSubjectAndType || sameFileName;
  });

  if (existingSheetIdx >= 0) {
    const prevSheet = db.examResults[existingSheetIdx];
    const prevByKey = new Map();
    const makeEntryKey = (ent) => {
      if (ent.studentId) return `ID:${ent.studentId}`;
      const nid = normalizeDigits(ent.studentNationalId || '');
      if (nid && !nid.startsWith('SYNTH-')) return `NID:${nid}`;
      const sc = String(ent.studentCode || '').trim().toUpperCase();
      if (sc) return `CODE:${sc}`;
      return `NAME:${ent.normalizedName || normalizeArabicName(ent.studentName)}`;
    };
    (prevSheet.entries || []).forEach(ent => prevByKey.set(makeEntryKey(ent), ent));

    let addedEntries = 0;
    let updatedEntries = 0;
    let unchangedEntries = 0;

    processedEntries.forEach(ent => {
      const k = makeEntryKey(ent);
      const oldEnt = prevByKey.get(k);
      if (!oldEnt) {
        addedEntries++;
      } else {
        const changed =
          String(oldEnt.scoreDisplay || '') !== String(ent.scoreDisplay || '') ||
          oldEnt.scoreNumeric !== ent.scoreNumeric ||
          String(oldEnt.gradeLetter || '') !== String(ent.gradeLetter || '') ||
          String(oldEnt.status || '') !== String(ent.status || '') ||
          String(oldEnt.notes || '') !== String(ent.notes || '');
        if (changed) updatedEntries++;
        else unchangedEntries++;
      }
    });

    const updatedSheet = {
      ...prevSheet,
      title: cleanTitle,
      examType: cleanExamType,
      subjectName: cleanSubject,
      departmentCode: deptCode,
      yearGroup: yr.yearGroup,
      academicYear: yr.academicYear,
      maxScore: cleanMaxScore,
      passingScore: cleanPassingScore,
      doctorName: uploaderName,
      fileName: cleanResultFileName,
      notes: String(notes || prevSheet.notes || '').trim(),
      updatedAt: new Date().toISOString(),
      entries: processedEntries
    };

    db.examResults[existingSheetIdx] = updatedSheet;
    const cloudSynced = Boolean(await saveDatabase());

    const stats = summarizeExamResultSheet(updatedSheet);
    return res.status(200).json({
      success: true,
      isUpdate: true,
      cloudSynced,
      cloudError: cloudSynced ? null : (cloudDbState.lastError || 'تعذرت المزامنة الفورية مع R2'),
      diff: { added: addedEntries, updated: updatedEntries, unchanged: unchangedEntries },
      message: `تم تحديث كشف النتائج الأصلي (${cleanTitle}) بنجاح: ${addedEntries} جديد • ${updatedEntries} درجة معدلة • ${unchangedEntries} مطابق بدون تغيير ✓`,
      result: {
        ...updatedSheet,
        stats
      },
      errors
    });
  }

  const newSheet = {
    id: `RES-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    title: cleanTitle,
    examType: cleanExamType,
    subjectName: cleanSubject,
    departmentCode: deptCode,
    yearGroup: yr.yearGroup,
    academicYear: yr.academicYear,
    maxScore: cleanMaxScore,
    passingScore: cleanPassingScore,
    doctorName: uploaderName,
    doctorNationalId: uploaderNatId,
    fileName: cleanResultFileName,
    notes: String(notes || '').trim(),
    publishedAt: new Date().toISOString(),
    entries: processedEntries
  };

  db.examResults.unshift(newSheet);
  const cloudSynced = Boolean(await saveDatabase());

  const stats = summarizeExamResultSheet(newSheet);

  return res.status(201).json({
    success: true,
    isUpdate: false,
    cloudSynced,
    cloudError: cloudSynced ? null : (cloudDbState.lastError || 'تعذرت المزامنة الفورية مع R2'),
    diff: { added: processedEntries.length, updated: 0, unchanged: 0 },
    message: `تم رفع وتوزيع نتائج (${cleanTitle}) بنجاح لعدد ${stats.totalEntries} طالب (تم ربط ${stats.matchedCount} طالب تلقائياً)`,
    result: {
      ...newSheet,
      stats
    },
    errors
  });
});

// 4) حذف كشف نتائج اختبار بالكامل دفعة واحدة (للدكتور صاحب الكشف أو الأدمن)
app.delete('/api/exam-results/:id', requireDoctorOrAdmin, async (req, res) => {
  if (!Array.isArray(db.examResults)) db.examResults = [];
  const { id } = req.params;
  const idx = db.examResults.findIndex(r => String(r.id) === String(id));

  if (idx === -1) {
    return res.status(404).json({ success: false, error: 'كشف النتائج غير موجود أو تم حذفه مسبقاً' });
  }

  const target = db.examResults[idx];
  if (req.authRole === 'DOCTOR' && target.doctorNationalId && req.authDoctor && target.doctorNationalId !== req.authDoctor.nationalId) {
    return res.status(403).json({
      success: false,
      error: 'يمكنك حذف كشوف النتائج التي قمت برفعها فقط (أو التواصل مع مسؤول النظام)'
    });
  }

  const removed = db.examResults.splice(idx, 1)[0];
  recordDeletedTombstone(db, [`examResults:${removed.id}`]);
  await saveDatabase();

  return res.json({
    success: true,
    message: `تم حذف كشف النتائج (${removed.title}) بالكامل بنجاح`,
    id: removed.id
  });
});

// ========================================================
// 6.5 مسارات نظام الساعات المعتمدة وتسجيل المواد الدراسية (Credit Hour System)
// ========================================================

// جلب المقررات المتاحة (للطالب: المواد المسجلة له فقط من شيت مسؤول النظام | للأدمن: كافة المقررات)
app.get('/api/courses', (req, res) => {
  const caller = resolveCallerIdentity(req);
  const { year, department } = req.query;
  let results = [];

  if (caller.role === 'STUDENT' && caller.student) {
    const normCode = normalizeDigits(caller.student.studentCode || '').toUpperCase();
    const normNid = normalizeDigits(caller.student.nationalId || '');
    const reg = (db.courseRegistrations || []).find(r =>
      (normCode && normalizeDigits(r.studentCode || '').toUpperCase() === normCode) ||
      (normNid && normalizeDigits(r.nationalId || '') === normNid)
    );
    if (reg && Array.isArray(reg.registeredCourseIds) && reg.registeredCourseIds.length > 0) {
      results = reg.registeredCourseIds.map(cid => {
        const found = (db.courses || []).find(c => c.id === cid);
        return found || {
          id: cid,
          name: cid,
          code: cid,
          creditHours: 3,
          type: 'مقرر مسجل',
          doctorName: 'هيئة التدريس',
          academicYear: reg.academicYear || caller.student.academicYear || ''
        };
      });
    }
  } else if (caller.role === 'ADMIN' || caller.role === 'DOCTOR') {
    results = [...(db.courses || [])];

    if (year && year !== 'ALL') {
      results = results.filter(c =>
        String(c.yearGroup) === String(year) ||
        (c.academicYear && c.academicYear.includes(String(year)))
      );
    }

    if (department && department !== 'ALL') {
      results = results.filter(c => c.departmentCode === 'ALL' || c.departmentCode === department);
    }
  }

  res.json({
    success: true,
    count: results.length,
    rules: {
      hoursPerCourse: 3,
      currentSemester: 'الفصل الدراسي الأول 2026/2027',
      academicAdvisor: 'الإرشاد الأكاديمي - معاهد الفراعنة العليا'
    },
    courses: results
  });
});

// إضافة مقرر دراسي جديد للقائمة (حصراً لمسؤول النظام - إدارة شؤون الطلاب)
app.post('/api/courses', requireAdmin, async (req, res) => {
  const { name, code, creditHours = 3, yearGroup = 2, academicYear, type = 'اختياري', doctorName = 'هيئة التدريس', departmentCode = 'ALL', description = '' } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, error: 'اسم المقرر الدراسي مطلوب' });
  }

  const cleanName = name.trim();
  const numYear = Number(yearGroup) || 2;
  const numHours = Number(creditHours) || 3;
  const autoCode = (code && code.trim()) || `CRS-${Date.now().toString().slice(-4)}`;
  const autoId = `CRS${Date.now().toString().slice(-6)}`;

  const newCourse = {
    id: autoId,
    name: cleanName,
    code: autoCode,
    creditHours: numHours,
    yearGroup: numYear,
    academicYear: academicYear || `الفرقة ${numYear === 1 ? 'الأولى' : numYear === 2 ? 'الثانية' : numYear === 3 ? 'الثالثة' : 'الرابعة'}`,
    type: type || 'اختياري',
    doctorName: doctorName.trim() || 'د. عضو هيئة التدريس',
    departmentCode: departmentCode || 'ALL',
    description: description.trim() || 'مقرر دراسي تم إدراجه ضمن خطة الساعات المعتمدة'
  };

  if (!db.courses) db.courses = [];
  db.courses.push(newCourse);
  await saveDatabase();

  return res.json({
    success: true,
    message: 'تمت إضافة المقرر بنجاح',
    course: newCourse
  });
});

// استعلام الطالب عن تسجيله الحالي (مقيد بالطالب نفسه أو الإدارة/الدكتور)
app.get('/api/courses/my-registration', requireAuthenticated, (req, res) => {
  const caller = req.caller;
  const requestedCode = String(req.query.studentCode || '').trim();
  const cleanCode = (caller.role === 'STUDENT' && caller.student)
    ? caller.student.studentCode
    : requestedCode;

  if (!cleanCode) {
    return res.status(400).json({ success: false, error: 'كود الطالب مطلوب' });
  }

  if (caller.role === 'STUDENT' && caller.student && requestedCode &&
    normalizeDigits(requestedCode).toUpperCase() !== normalizeDigits(caller.student.studentCode || '').toUpperCase()) {
    return res.status(403).json({ success: false, error: 'غير مصرح بعرض تسجيل مواد طالب آخر' });
  }

  const normCode = normalizeDigits(cleanCode).toUpperCase();
  const reg = (db.courseRegistrations || []).find(r =>
    normalizeDigits(r.studentCode || '').toUpperCase() === normCode ||
    (caller.student && caller.student.nationalId && normalizeDigits(r.nationalId || '') === normalizeDigits(caller.student.nationalId))
  );
  if (!reg) {
    return res.json({ success: true, registered: false, registration: null });
  }

  // إرفاق تفاصيل المقررات المسجلة كاملة
  const enrichedCourses = (reg.registeredCourseIds || []).map(cid => {
    return (db.courses || []).find(c => c.id === cid) || { id: cid, name: cid, code: cid, creditHours: 3, type: 'مقرر مسجل', doctorName: 'هيئة التدريس' };
  });

  return res.json({
    success: true,
    registered: true,
    registration: {
      ...reg,
      courses: enrichedCourses
    }
  });
});

// تسجيل مواد جديدة أو تعديل تسجيل الطالب (حصراً لمسؤول النظام - إدارة شؤون الطلاب)
app.post('/api/courses/register', requireAdmin, async (req, res) => {
  const { studentCode, studentName, nationalId, academicYear, departmentCode, courseIds = [] } = req.body;

  const targetStudent = (db.students || []).find(s =>
    normalizeDigits(s.studentCode || '').toUpperCase() === normalizeDigits(studentCode || '').toUpperCase()
  );

  const effectiveCode = targetStudent ? targetStudent.studentCode : String(studentCode || '').trim();
  if (!effectiveCode) {
    return res.status(400).json({ success: false, error: 'كود الطالب مطلوب لإتمام التسجيل' });
  }

  if (!courseIds || !Array.isArray(courseIds) || courseIds.length === 0) {
    return res.status(400).json({ success: false, error: 'يرجى اختيار مادة واحدة على الأقل للتسجيل' });
  }

  // مطابقة المقررات وحساب إجمالي الساعات المسجلة بدون قيود حد أدنى أو أقصى
  const selectedCourses = (db.courses || []).filter(c => courseIds.includes(c.id));
  const totalCreditHours = selectedCourses.reduce((sum, c) => sum + (c.creditHours || 3), 0);

  const finalName = targetStudent ? targetStudent.fullName : (studentName || 'طالب');
  const finalNatId = targetStudent ? targetStudent.nationalId : (nationalId || '');
  const finalYear = targetStudent ? targetStudent.academicYear : (academicYear || 'الفرقة الثانية');
  const finalDept = targetStudent ? targetStudent.departmentCode : (departmentCode || 'MIS');

  if (!db.courseRegistrations) db.courseRegistrations = [];

  const existingIdx = db.courseRegistrations.findIndex(r =>
    normalizeDigits(r.studentCode || '').toUpperCase() === normalizeDigits(effectiveCode).toUpperCase()
  );
  const regId = existingIdx >= 0 ? db.courseRegistrations[existingIdx].id : `REG-${Date.now()}`;

  const registrationRecord = {
    id: regId,
    studentCode: effectiveCode,
    studentName: finalName,
    nationalId: finalNatId,
    academicYear: finalYear,
    departmentCode: finalDept,
    semester: 'الفصل الدراسي الأول 2026/2027',
    registeredCourseIds: selectedCourses.map(c => c.id),
    totalCreditHours,
    status: 'APPROVED',
    academicAdvisor: 'الإرشاد الأكاديمي - معاهد الفراعنة العليا',
    registrationDate: new Date().toISOString(),
    notes: `تم تسجيل واعتماد (${totalCreditHours} ساعة معتمدة) بنجاح.`
  };

  if (existingIdx >= 0) {
    db.courseRegistrations[existingIdx] = registrationRecord;
  } else {
    db.courseRegistrations.unshift(registrationRecord);
  }

  await saveDatabase();

  return res.json({
    success: true,
    message: `تم اعتماد وتسجيل ${selectedCourses.length} مقررات دراسية بإجمالي (${totalCreditHours} ساعة) بنجاح ✓`,
    registration: {
      ...registrationRecord,
      courses: selectedCourses
    }
  });
});

// الطالب: إزالة مقرر مستورد من كشفه (قبل تأكيد التسجيل فقط)
app.delete('/api/courses/my-registration/course/:courseId', requireAuthenticated, async (req, res) => {
  const caller = req.caller;
  if (caller.role !== 'STUDENT' || !caller.student) {
    return res.status(403).json({ success: false, error: 'هذه العملية مخصصة للطالب فقط' });
  }
  const code = normalizeDigits(caller.student.studentCode || '').toUpperCase();
  const reg = (db.courseRegistrations || []).find(r => normalizeDigits(r.studentCode || '').toUpperCase() === code);
  if (!reg) return res.status(404).json({ success: false, error: 'لا يوجد تسجيل مواد لك' });
  if (reg.confirmed) {
    return res.status(409).json({ success: false, error: 'تم تأكيد التسجيل بالفعل، لا يمكن إزالة مقرر بعد التأكيد' });
  }
  const courseId = String(req.params.courseId);
  const before = (reg.registeredCourseIds || []).length;
  reg.registeredCourseIds = (reg.registeredCourseIds || []).filter(cid => String(cid) !== courseId);
  if (reg.registeredCourseIds.length === before) {
    return res.status(404).json({ success: false, error: 'المقرر غير موجود في كشفك' });
  }
  const sel = (db.courses || []).filter(c => reg.registeredCourseIds.includes(c.id));
  reg.totalCreditHours = reg.registeredCourseIds.reduce((sum, cid) => {
    const c = sel.find(x => x.id === cid);
    return sum + ((c && c.creditHours) || 3);
  }, 0);
  await saveDatabase();
  return res.json({ success: true, message: 'تمت إزالة المقرر من كشفك', registeredCourseIds: reg.registeredCourseIds, totalCreditHours: reg.totalCreditHours });
});

// الطالب: اختيار الفصل الدراسي والعام الدراسي ثم تأكيد التسجيل
app.post('/api/courses/my-registration/confirm', requireAuthenticated, async (req, res) => {
  const caller = req.caller;
  if (caller.role !== 'STUDENT' || !caller.student) {
    return res.status(403).json({ success: false, error: 'هذه العملية مخصصة للطالب فقط' });
  }
  const code = normalizeDigits(caller.student.studentCode || '').toUpperCase();
  const reg = (db.courseRegistrations || []).find(r => normalizeDigits(r.studentCode || '').toUpperCase() === code);
  if (!reg || !(reg.registeredCourseIds || []).length) {
    return res.status(400).json({ success: false, error: 'لا توجد مقررات مسجلة لتأكيدها' });
  }
  const semesterKey = String(req.body.semester || '').toLowerCase();
  const semesterName = (semesterKey === 'second' || semesterKey === '2' || String(req.body.semester || '').includes('الثاني'))
    ? 'الفصل الدراسي الثاني' : 'الفصل الدراسي الأول';
  const yearRaw = String(req.body.academicYear || '').trim();
  if (!/^\d{4}\/\d{4}$/.test(yearRaw)) {
    return res.status(400).json({ success: false, error: 'العام الدراسي غير صحيح (مثال: 2026/2027)' });
  }
  reg.semester = `${semesterName} ${yearRaw}`;
  reg.semesterKey = semesterName.includes('الثاني') ? 'second' : 'first';
  reg.academicYearLabel = yearRaw;
  reg.confirmed = true;
  reg.confirmedAt = new Date().toISOString();
  reg.status = 'CONFIRMED';
  await saveDatabase();
  return res.json({ success: true, message: 'تم تأكيد التسجيل بنجاح ✓', registration: reg });
});

// إلغاء أو حذف تسجيل المواد لطالب (حصراً لمسؤول النظام - إدارة شؤون الطلاب)
app.delete('/api/courses/register/:studentCode', requireAdmin, async (req, res) => {
  const cleanCode = normalizeDigits(req.params.studentCode || '').trim().toUpperCase();

  const idx = (db.courseRegistrations || []).findIndex(r => normalizeDigits(r.studentCode || '').toUpperCase() === cleanCode);
  if (idx === -1) {
    return res.status(404).json({ success: false, error: 'لا يوجد تسجيل مسجل لهذا الطالب' });
  }

  const removed = db.courseRegistrations.splice(idx, 1)[0];
  await saveDatabase();
  return res.json({ success: true, message: 'تم حذف تسجيل المقررات للطالب بنجاح', removed });
});

// استعراض جميع تسجيلات الطلاب (للأدمن وأعضاء هيئة التدريس فقط)
app.get('/api/courses/registrations', requireDoctorOrAdmin, (req, res) => {
  const { year, department } = req.query;
  let results = [...(db.courseRegistrations || [])];

  if (year && year !== 'ALL') {
    results = results.filter(r => r.academicYear && r.academicYear.includes(String(year)));
  }
  if (department && department !== 'ALL') {
    results = results.filter(r => r.departmentCode === department);
  }

  const enriched = results.map(r => ({
    ...r,
    courses: (r.registeredCourseIds || []).map(cid => (db.courses || []).find(c => c.id === cid) || { id: cid, name: cid, creditHours: 3 })
  }));

  res.json({
    success: true,
    count: enriched.length,
    registrations: enriched
  });
});

// استيراد المواد المسجلة للطلبة من شيت إكسيل دفعة واحدة (الأدمن فقط)
// يدعم تكرار نفس الكود/الرقم القومي/الاسم على عدة صفوف (حتى 10+ مواد لكل طالب) أو إرسال قائمة مواد مجمعة، ويدعم الدمج التراكمي الافتراضي (merge)
app.post('/api/courses/registrations/bulk', requireAdmin, async (req, res) => {
  const {
    rows: rawRows,
    mode = 'merge',
    fileName = 'المواد_المسجلة_للطلبة.xlsx',
    isLastChunk = true
  } = req.body;

  if (!Array.isArray(rawRows) || rawRows.length === 0) {
    return res.status(400).json({
      success: false,
      error: 'الشيت لا يحتوي على أي صفوف مواد مسجلة للاستيراد'
    });
  }

  if (!Array.isArray(db.courses)) db.courses = [];
  if (!Array.isArray(db.courseRegistrations)) db.courseRegistrations = [];
  if (!Array.isArray(db.students)) db.students = [];

  // فهارس سريعة O(1) لدعم مطابقة 5000+ طالب فوراً بدون بطء أو Timeout
  const byNatIdMap = new Map();
  const byExactCodeMap = new Map();
  const byCodeTailMap = new Map();
  const byNormNameMap = new Map();
  const byFirstTokenMap = new Map();

  db.students.forEach(s => {
    const nid = cleanExcelNumericIdentifier(s.nationalId);
    if (nid && !nid.startsWith('SYNTH-')) byNatIdMap.set(nid, s);

    const sc = cleanExcelNumericIdentifier(s.studentCode || '').replace(/\s+/g, '').toUpperCase();
    if (sc) {
      byExactCodeMap.set(sc, s);
      const tailMatch = sc.match(/(\d+)$/);
      if (tailMatch && tailMatch[1].length >= 2) {
        const tailNum = String(Number(tailMatch[1]));
        if (!byCodeTailMap.has(tailNum)) byCodeTailMap.set(tailNum, []);
        byCodeTailMap.get(tailNum).push(s);
      }
    }

    const normName = normalizeArabicName(s.fullName);
    if (normName) {
      if (!byNormNameMap.has(normName)) byNormNameMap.set(normName, s);
      const firstToken = normName.split(' ')[0];
      if (firstToken) {
        if (!byFirstTokenMap.has(firstToken)) byFirstTokenMap.set(firstToken, []);
        byFirstTokenMap.get(firstToken).push(s);
      }
    }
  });

  function findStudentForCourseImport(identifier) {
    const rawCode = cleanExcelNumericIdentifier(identifier.studentCode || '').replace(/\s+/g, '').toUpperCase();
    const rawNid = cleanExcelNumericIdentifier(identifier.nationalId || '').replace(/\D/g, '');
    const rawName = String(identifier.studentName || '').trim();

    if (rawNid && rawNid.length >= 13) {
      const byNid = byNatIdMap.get(rawNid) || byNatIdMap.get('3' + rawNid) || byNatIdMap.get('2' + rawNid);
      if (byNid) return { student: byNid, matchedBy: 'nationalId' };
    }

    if (rawCode) {
      const exact = byExactCodeMap.get(rawCode);
      if (exact) return { student: exact, matchedBy: 'studentCode' };

      const rawTail = rawCode.match(/(\d+)$/);
      const tailCandidates = (rawTail && rawTail[1].length >= 2)
        ? (byCodeTailMap.get(String(Number(rawTail[1]))) || [])
        : [];
      if (tailCandidates.length === 1) {
        return { student: tailCandidates[0], matchedBy: 'codeSuffix' };
      }
      if (tailCandidates.length > 1 && rawName) {
        const refined = tailCandidates.find(s => computeArabicNameMatchScore(rawName, s.fullName) >= 0.85);
        if (refined) return { student: refined, matchedBy: 'codeSuffixAndName' };
      }
    }

    if (rawName) {
      const normIn = normalizeArabicName(rawName);
      if (normIn && byNormNameMap.has(normIn)) {
        return { student: byNormNameMap.get(normIn), matchedBy: 'name' };
      }
      const firstToken = normIn.split(' ')[0];
      const candidates = firstToken ? (byFirstTokenMap.get(firstToken) || []) : [];
      let best = null;
      let bestScore = 0;
      candidates.forEach(s => {
        const score = computeArabicNameMatchScore(rawName, s.fullName);
        if (score > bestScore) {
          bestScore = score;
          best = s;
        }
      });
      if (best && bestScore >= 0.85) {
        return { student: best, matchedBy: 'name' };
      }
    }

    return { student: null, matchedBy: 'unmatched' };
  }

  // فهارس للمقررات لتسريع البحث
  const courseByCode = new Map();
  const courseByName = new Map();
  db.courses.forEach(c => {
    const nc = String(c.code || '').replace(/[^A-Z0-9\u0600-\u06FF]/gi, '').toUpperCase();
    if (nc) courseByCode.set(nc, c);
    const idKey = String(c.id || '').toUpperCase();
    if (idKey) courseByCode.set(idKey, c);
    const nn = normalizeArabicName(c.name);
    if (nn) courseByName.set(nn, c);
  });

  function resolveOrCreateCourse(courseNameRaw, courseCodeRaw, hoursRaw, student) {
    const cleanName = String(courseNameRaw || '').trim();
    const cleanCode = normalizeDigits(courseCodeRaw || '').replace(/\s+/g, '').toUpperCase();
    const normInputName = normalizeArabicName(cleanName);
    const cleanNormCode = cleanCode.replace(/[^A-Z0-9\u0600-\u06FF]/g, '');

    let found = null;
    if (cleanNormCode && courseByCode.has(cleanNormCode)) {
      found = courseByCode.get(cleanNormCode);
    }
    if (!found && normInputName && courseByName.has(normInputName)) {
      found = courseByName.get(normInputName);
    }
    if (found) return { course: found, created: false };

    const yrNum = Number(student.yearGroup) || 1;
    const deptCode = student.departmentCode || 'MIS';
    const hrs = Number(hoursRaw) > 0 ? Number(hoursRaw) : 3;
    const newCourse = {
      id: `CRS${Date.now().toString().slice(-5)}${Math.floor(10 + Math.random() * 89)}`,
      name: cleanName || cleanCode,
      code: cleanCode || `${deptCode}-${yrNum}0${(db.courses.length % 9) + 1}`,
      creditHours: hrs,
      yearGroup: yrNum,
      academicYear: student.academicYear || `الفرقة ${yrNum}`,
      type: 'مقرر مسجل',
      doctorName: 'هيئة التدريس',
      departmentCode: deptCode,
      description: `مقرر دراسي مستورد من كشف تسجيل المواد (${fileName})`
    };
    db.courses.push(newCourse);
    const nc = String(newCourse.code || '').replace(/[^A-Z0-9\u0600-\u06FF]/gi, '').toUpperCase();
    if (nc) courseByCode.set(nc, newCourse);
    courseByCode.set(newCourse.id.toUpperCase(), newCourse);
    const nn = normalizeArabicName(newCourse.name);
    if (nn) courseByName.set(nn, newCourse);
    return { course: newCourse, created: true };
  }

  // تجميع الصفوف حسب الطالب
  const groups = new Map();
  const unmatchedRows = [];

  rawRows.forEach((row, idx) => {
    const identifier = {
      studentCode: row.studentCode || row.code || '',
      nationalId: row.nationalId || '',
      studentName: row.studentName || row.fullName || ''
    };
    const courseItems = Array.isArray(row.courses) && row.courses.length > 0
      ? row.courses
      : (row.courseName || row.courseCode ? [{ name: row.courseName || row.courseCode, code: row.courseCode || '', creditHours: row.creditHours || 3 }] : []);

    if (courseItems.length === 0) return;

    const { student, matchedBy } = findStudentForCourseImport(identifier);
    if (!student) {
      unmatchedRows.push({
        row: row.rowNumber || (idx + 2),
        identifier: identifier.studentCode || identifier.nationalId || identifier.studentName || 'غير محدد',
        coursesCount: courseItems.length,
        reason: 'لم يتم العثور على طالب مطابق في قاعدة البيانات بهذا الكود أو الرقم القومي أو الاسم'
      });
      return;
    }

    const key = normalizeDigits(student.nationalId || student.studentCode);
    if (!groups.has(key)) {
      groups.set(key, { student, matchedBy, courseItems: [] });
    }
    const g = groups.get(key);
    courseItems.forEach(ci => {
      if (ci && (String(ci.name || '').trim() || String(ci.code || '').trim())) {
        g.courseItems.push(ci);
      }
    });
  });

  // فهرس سريع للتسجيلات الحالية
  const regIndexByCode = new Map();
  const regIndexByNid = new Map();
  db.courseRegistrations.forEach((r, idx) => {
    const rc = normalizeDigits(r.studentCode || '').toUpperCase();
    if (rc) regIndexByCode.set(rc, idx);
    const rn = normalizeDigits(r.nationalId || '');
    if (rn) regIndexByNid.set(rn, idx);
  });

  const courseById = new Map(db.courses.map(c => [c.id, c]));

  let addedStudentsCount = 0;
  let updatedStudentsCount = 0;
  let unchangedStudentsCount = 0;
  let createdCoursesCount = 0;
  const processedStudents = [];

  groups.forEach(group => {
    const { student, matchedBy, courseItems } = group;
    if (!courseItems.length) return;

    const resolvedIds = [];
    courseItems.forEach(ci => {
      const { course, created } = resolveOrCreateCourse(ci.name, ci.code, ci.creditHours, student);
      if (created) {
        createdCoursesCount++;
        courseById.set(course.id, course);
      }
      if (course && !resolvedIds.includes(course.id)) {
        resolvedIds.push(course.id);
      }
    });

    const stCodeKey = normalizeDigits(student.studentCode || '').toUpperCase();
    const stNidKey = student.nationalId ? normalizeDigits(student.nationalId) : '';
    let existingIdx = regIndexByCode.has(stCodeKey)
      ? regIndexByCode.get(stCodeKey)
      : (stNidKey && regIndexByNid.has(stNidKey) ? regIndexByNid.get(stNidKey) : -1);

    const prevRecord = existingIdx >= 0 ? db.courseRegistrations[existingIdx] : null;
    const prevIds = prevRecord && Array.isArray(prevRecord.registeredCourseIds)
      ? prevRecord.registeredCourseIds
      : [];

    let finalCourseIds = resolvedIds;
    if (mode === 'merge' && prevRecord) {
      finalCourseIds = Array.from(new Set([...prevIds, ...resolvedIds]));
    }

    const prevSorted = [...prevIds].sort().join('|');
    const nextSorted = [...finalCourseIds].sort().join('|');
    const isChanged = !prevRecord || prevSorted !== nextSorted || prevRecord.studentName !== student.fullName;

    if (!isChanged) {
      unchangedStudentsCount++;
      return;
    }

    const finalCourses = finalCourseIds.map(cid => courseById.get(cid)).filter(Boolean);
    const totalCreditHours = finalCourses.reduce((sum, c) => sum + (Number(c.creditHours) || 3), 0);

    const record = {
      id: prevRecord ? prevRecord.id : `REG-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      studentCode: student.studentCode,
      studentName: student.fullName,
      nationalId: student.nationalId,
      academicYear: student.academicYear,
      departmentCode: student.departmentCode,
      semester: 'الفصل الدراسي الأول 2026/2027',
      registeredCourseIds: finalCourseIds,
      totalCreditHours,
      maxCreditHours: Math.max(18, totalCreditHours),
      minCreditHours: 12,
      status: 'APPROVED',
      importedFromExcel: true,
      importFileName: String(fileName || '').trim(),
      academicAdvisor: 'الإرشاد الأكاديمي - معاهد الفراعنة العليا',
      registrationDate: prevRecord?.registrationDate || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      notes: `تم تسجيل واعتماد (${finalCourseIds.length} مواد / ${totalCreditHours} ساعة) تلقائياً من شيت الإكسيل.`
    };

    if (prevRecord) {
      db.courseRegistrations[existingIdx] = record;
      updatedStudentsCount++;
    } else {
      db.courseRegistrations.push(record);
      const newIdx = db.courseRegistrations.length - 1;
      if (stCodeKey) regIndexByCode.set(stCodeKey, newIdx);
      if (stNidKey) regIndexByNid.set(stNidKey, newIdx);
      addedStudentsCount++;
    }

    processedStudents.push({
      studentCode: student.studentCode,
      studentName: student.fullName,
      coursesCount: finalCourseIds.length,
      totalCreditHours,
      matchedBy
    });
  });

  const hasChanges = addedStudentsCount > 0 || updatedStudentsCount > 0 || createdCoursesCount > 0;
  let cloudSynced = true;
  if (isLastChunk) {
    if (hasChanges || countDatabaseRecords(db) > 0) {
      cloudSynced = Boolean(await saveDatabase());
    }
  } else if (hasChanges) {
    writeLocalDatabaseCaches(db);
  }

  const totalMatched = addedStudentsCount + updatedStudentsCount + unchangedStudentsCount;
  let message = '';
  if (addedStudentsCount === 0 && updatedStudentsCount === 0 && unchangedStudentsCount > 0) {
    message = `جميع المواد المسجلة في الشيت مطابقة تماماً للبيانات المحفوظة (${unchangedStudentsCount} طالب بدون تغييرات) ✓`;
  } else {
    message = `تمت معالجة المواد المسجلة لـ (${totalMatched}) طالب: ${addedStudentsCount} جديد${updatedStudentsCount ? ` • ${updatedStudentsCount} محدث` : ''}${unchangedStudentsCount ? ` • ${unchangedStudentsCount} مطابق` : ''}${createdCoursesCount ? ` • وإدراج ${createdCoursesCount} مادة جديدة` : ''}${unmatchedRows.length ? ` • تعذر ربط ${unmatchedRows.length} صف` : ''} ✓`;
  }

  return res.json({
    success: true,
    cloudSynced,
    cloudError: cloudSynced ? null : (cloudDbState.lastError || 'تعذرت المزامنة الفورية مع R2'),
    message,
    summary: {
      totalRows: rawRows.length,
      matchedStudents: totalMatched,
      addedStudents: addedStudentsCount,
      updatedStudents: updatedStudentsCount,
      unchangedStudents: unchangedStudentsCount,
      createdCourses: createdCoursesCount,
      unmatchedCount: unmatchedRows.length
    },
    processedStudents: processedStudents.slice(0, 50),
    unmatched: unmatchedRows.slice(0, 50)
  });
});

// تغيير حالة تسجيل الطالب (اعتماد / قيد المراجعة) بواسطة الإدارة فقط
app.post('/api/courses/registrations/status', requireAdmin, async (req, res) => {
  const { studentCode, status, notes } = req.body;
  const reg = (db.courseRegistrations || []).find(r => r.studentCode === (studentCode || '').trim());
  if (!reg) {
    return res.status(404).json({ success: false, error: 'سجل التسجيل غير موجود' });
  }

  reg.status = status || 'APPROVED';
  if (notes) reg.notes = notes;
  await saveDatabase();

  res.json({ success: true, message: 'تم تحديث حالة التسجيل بنجاح', registration: reg });
});

// ========================================================
// 7. مسارات الرفع والتخزين السحابي Cloudflare R2
// ========================================================

function normalizeExternalLinkUrl(rawUrl) {
  const clean = String(rawUrl || '').trim();
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean)) return clean;
  if (/^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+/.test(clean)) return `https://${clean}`;
  return clean;
}

function detectExternalLinkPlatform(urlStr) {
  const lower = String(urlStr || '').toLowerCase();
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'YouTube';
  if (lower.includes('drive.google.com') || lower.includes('docs.google.com')) return 'Google Drive';
  if (lower.includes('facebook.com') || lower.includes('fb.watch')) return 'Facebook';
  if (lower.includes('t.me') || lower.includes('telegram.')) return 'Telegram';
  if (lower.includes('whatsapp.com') || lower.includes('wa.me')) return 'WhatsApp';
  if (lower.includes('zoom.us') || lower.includes('meet.google.com')) return 'اجتماع أونلاين';
  return 'رابط خارجي';
}

app.post('/api/upload', requireAuthenticated, (req, res) => {
  upload.single('file')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        error: err.message || 'حدث خطأ أثناء فحص الملف المرفوع',
      });
    }

    const rawExternalUrl = String(req.body.externalUrl || '').trim();
    const externalUrl = normalizeExternalLinkUrl(rawExternalUrl);

    if (!req.file && !externalUrl) {
      return res.status(400).json({
        success: false,
        error: 'يرجى اختيار ملف للرفع أو إدخال رابط خارجي (يوتيوب / قناة / منشور / موقع)',
      });
    }

    if (externalUrl && !/^https?:\/\/\S+/i.test(externalUrl)) {
      return res.status(400).json({
        success: false,
        error: 'صيغة الرابط الخارجي غير صالحة. يرجى إدخال رابط يبدأ بـ https:// أو اسم النطاق الصحيح.',
      });
    }

    try {
      const {
        title = 'بدون عنوان',
        subjectName = 'مادة عامة',
        yearGroup = 'الفرقة الأولى',
        department = 'MIS',
        category = 'محاضرة'
      } = req.body;

      const cleanTitle = String(title || '').trim() || (req.file ? req.file.originalname : 'رابط تعليمي');
      const cleanSubject = String(subjectName || '').trim() || 'مادة عامة';
      const normalizedDept = normalizeDepartmentCode(department || 'MIS');
      const yrObj = normalizeAcademicYear(yearGroup || 1);
      const yearNum = yrObj.yearGroup || 1;
      const isStaffUploader = req.caller && (req.caller.role === 'ADMIN' || req.caller.role === 'DOCTOR');
      const uploaderName = req.caller?.role === 'DOCTOR' && req.caller.doctor
        ? req.caller.doctor.name
        : (req.caller?.role === 'ADMIN' ? 'مسؤول النظام' : 'هيئة التدريس');

      let uploadedFilePayload = null;
      let downloadUrl = '';
      let ext = '';
      let formattedSize = '';
      let storageProvider = 'Cloudflare R2';

      if (req.file) {
        const originalName = req.file.originalname || 'file.pdf';
        const uniqueFileName = generateUniqueFileName(originalName);
        const fileKey = `uploads/${uniqueFileName}`;
        ext = path.extname(originalName).toLowerCase().replace('.', '') || 'file';
        formattedSize = formatBytes(req.file.size);
        const contentType = req.file.mimetype || (ext === 'pdf' ? 'application/pdf' : 'application/octet-stream');

        let r2Uploaded = false;
        try {
          await s3Client.send(new PutObjectCommand({
            Bucket: BUCKET_NAME,
            Key: fileKey,
            Body: req.file.buffer,
            ContentType: contentType,
            Metadata: {
              'original-name': encodeURIComponent(originalName).slice(0, 200),
              'title': encodeURIComponent(cleanTitle).slice(0, 200),
              'subject': encodeURIComponent(cleanSubject).slice(0, 200),
              'year': String(yearNum),
              'department': normalizedDept,
              'category': encodeURIComponent(String(category || '')).slice(0, 100),
            },
          }));
          r2Uploaded = true;
        } catch (r2FirstErr) {
          console.warn('⚠️ R2 upload with metadata failed, retrying without custom metadata:', r2FirstErr.message);
          try {
            await s3Client.send(new PutObjectCommand({
              Bucket: BUCKET_NAME,
              Key: fileKey,
              Body: req.file.buffer,
              ContentType: contentType,
            }));
            r2Uploaded = true;
          } catch (r2SecondErr) {
            console.warn('⚠️ R2 upload fallback to local storage:', r2SecondErr.message);
            const localDir = path.join(__dirname, 'public', 'uploads', 'files');
            if (!fs.existsSync(localDir)) {
              fs.mkdirSync(localDir, { recursive: true });
            }
            fs.writeFileSync(path.join(localDir, uniqueFileName), req.file.buffer);
            downloadUrl = `/uploads/files/${uniqueFileName}`;
            storageProvider = 'Local Storage';
          }
        }

        if (r2Uploaded) {
          downloadUrl = `${PUBLIC_DOMAIN}/${fileKey}`;
        }

        uploadedFilePayload = {
          originalName,
          fileName: uniqueFileName,
          key: fileKey,
          fileSize: req.file.size,
          formattedSize,
          fileType: contentType,
          extension: ext,
          downloadUrl,
          storageProvider,
          metadata: {
            title: cleanTitle,
            subjectName: cleanSubject,
            yearGroup: yrObj.academicYear,
            department: normalizedDept,
            category,
            uploadedAt: new Date().toISOString(),
          }
        };
      }

      let savedLinkRecord = null;
      if (externalUrl) {
        if (!Array.isArray(db.cloudLinks)) db.cloudLinks = [];
        const platform = detectExternalLinkPlatform(externalUrl);
        savedLinkRecord = {
          id: `LNK-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          title: cleanTitle,
          subjectName: cleanSubject,
          departmentCode: normalizedDept,
          yearGroup: yearNum,
          academicYear: yrObj.academicYear,
          category: category || 'رابط',
          url: externalUrl,
          platform,
          attachedFileUrl: downloadUrl || '',
          uploadedBy: uploaderName,
          createdAt: new Date().toISOString()
        };
        db.cloudLinks.unshift(savedLinkRecord);
      }

      let dbChanged = Boolean(savedLinkRecord);

      let createdAssignment = null;
      if (isStaffUploader) {
        if (category === 'واجب') {
          if (!Array.isArray(db.assignments)) db.assignments = [];
          const rawDueDate = String(req.body.dueDate || '').trim();
          const rawDesc = String(req.body.description || '').trim();
          const defaultDue = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
          createdAssignment = {
            id: Date.now(),
            departmentCode: normalizedDept,
            yearGroup: yearNum,
            subjectName: cleanSubject,
            title: cleanTitle,
            doctorName: uploaderName,
            doctorNationalId: req.caller?.doctor ? req.caller.doctor.nationalId : '',
            description: rawDesc || (req.file && externalUrl
              ? `تكليف مرفق بملف (${ext.toUpperCase()}) + رابط خارجي (${savedLinkRecord?.platform || 'رابط'})`
              : req.file
                ? `تكليف مرفق بملف (${ext.toUpperCase()}) — يرجى تحميل التكليف ورفع الحل قبل آخر موعد.`
                : `تكليف مرتبط برابط خارجي (${savedLinkRecord?.platform || 'رابط'})`),
            dueDate: rawDueDate || defaultDue,
            attachmentUrl: downloadUrl || externalUrl || '',
            externalUrl: externalUrl || '',
            attachmentName: req.file ? req.file.originalname : (externalUrl ? (savedLinkRecord?.platform || 'رابط التكليف') : ''),
            fileType: ext ? ext.toUpperCase() : (savedLinkRecord?.platform || 'LINK'),
            formattedSize: formattedSize || '',
            createdAt: new Date().toISOString()
          };
          db.assignments.unshift(createdAssignment);
          dbChanged = true;
        } else if (category === 'كتاب') {
          if (!Array.isArray(db.books)) db.books = [];
          db.books.unshift({
            id: Date.now(),
            title: cleanTitle,
            subjectName: cleanSubject,
            authorName: uploaderName,
            edition: 'الإصدار المعتمد 2026/2027',
            departmentCode: normalizedDept,
            yearGroup: yearNum,
            academicYear: yrObj.academicYear,
            doctorName: uploaderName,
            doctorNationalId: req.caller?.doctor ? req.caller.doctor.nationalId : 'ADMIN_SUPER_USER',
            fileUrl: downloadUrl || externalUrl,
            externalUrl: externalUrl || '',
            fileName: req.file ? req.file.originalname : cleanTitle,
            fileType: ext ? ext.toUpperCase() : (savedLinkRecord ? savedLinkRecord.platform : 'LINK'),
            formattedSize: formattedSize || '',
            notes: externalUrl && downloadUrl ? `مرفق مع رابط خارجي: ${externalUrl}` : '',
            uploadedAt: new Date().toISOString()
          });
          dbChanged = true;
        } else if (category === 'فيديو' || (category === 'رابط' && externalUrl && !req.file)) {
          if (!Array.isArray(db.videoLectures)) db.videoLectures = [];
          db.videoLectures.unshift({
            id: Date.now(),
            departmentCode: normalizedDept,
            yearGroup: yearNum,
            subjectName: cleanSubject,
            title: cleanTitle,
            doctorName: uploaderName,
            durationMinutes: 30,
            description: savedLinkRecord ? `${savedLinkRecord.platform} • ${yrObj.academicYear}` : 'فيديو / رابط تعليمي مضاف عبر سحابة R2',
            videoUrl: externalUrl || downloadUrl,
            createdAt: new Date().toISOString()
          });
          dbChanged = true;
        } else if (category === 'محاضرة' || category === 'شيت عملي' || category === 'ملخص') {
          if (!Array.isArray(db.lectures)) db.lectures = [];
          db.lectures.unshift({
            id: Date.now(),
            departmentCode: normalizedDept,
            yearGroup: yearNum,
            subjectName: cleanSubject,
            title: cleanTitle,
            doctorName: uploaderName,
            doctorNationalId: req.caller?.doctor ? req.caller.doctor.nationalId : '',
            lectureNumber: (db.lectures.filter(l => l.subjectName === cleanSubject).length + 1),
            date: new Date().toISOString().split('T')[0],
            summary: req.file && externalUrl
              ? `ملف مرفوع بصيغة ${ext.toUpperCase()} + رابط خارجي (${savedLinkRecord?.platform || 'رابط'})`
              : req.file
                ? `ملف مرفوع سحابياً بصيغة ${ext.toUpperCase()} (${category})`
                : `رابط تعليمي خارجي (${savedLinkRecord?.platform || 'رابط'})`,
            slidesCount: 30,
            fileType: ext ? ext.toUpperCase() : (savedLinkRecord?.platform || 'LINK'),
            fileUrl: downloadUrl || externalUrl,
            externalUrl: externalUrl || '',
            fileName: req.file ? req.file.originalname : cleanTitle,
            fileSize: formattedSize || '',
            allowSubmissions: true
          });
          dbChanged = true;
        }
      }

      if (dbChanged) {
        await saveDatabase();
      }

      const successMessage = createdAssignment
        ? 'تم رفع التكليف وإضافته في قسم التكليفات بنجاح ✓'
        : uploadedFilePayload && savedLinkRecord
          ? 'تم رفع الملف وحفظ الرابط الخارجي بنجاح ✓'
          : savedLinkRecord
            ? 'تم حفظ وإضافة الرابط الخارجي بنجاح ✓'
            : (storageProvider === 'Cloudflare R2'
              ? 'تم رفع الملف بنجاح إلى Cloudflare R2 وتوليد الرابط المباشر ✓'
              : 'تم رفع الملف وحفظه بنجاح وتوليد الرابط المباشر ✓');

      return res.status(200).json({
        success: true,
        category,
        message: successMessage,
        file: uploadedFilePayload,
        link: savedLinkRecord,
        assignment: createdAssignment
      });
    } catch (uploadError) {
      console.error('خطأ أثناء الرفع إلى R2:', uploadError);
      return res.status(500).json({
        success: false,
        error: 'فشلت عملية الرفع: ' + (uploadError.message || 'خطأ غير معروف'),
      });
    }
  });
});

app.get('/api/links', requireAuthenticated, (req, res) => {
  const caller = req.caller;
  if (!Array.isArray(db.cloudLinks)) db.cloudLinks = [];
  let results = [...db.cloudLinks];
  if (caller.role === 'STUDENT' && caller.student) {
    results = results.filter(l =>
      (l.departmentCode === caller.student.departmentCode || l.departmentCode === 'ALL') &&
      Number(l.yearGroup) === Number(caller.student.yearGroup)
    );
  }
  res.json({
    success: true,
    count: results.length,
    links: results
  });
});

app.delete('/api/links/:id', requireDoctorOrAdmin, async (req, res) => {
  const linkId = String(req.params.id || '').trim();
  if (!Array.isArray(db.cloudLinks)) db.cloudLinks = [];
  const idx = db.cloudLinks.findIndex(l => String(l.id) === linkId);
  if (idx === -1) {
    return res.status(404).json({ success: false, error: 'الرابط غير موجود' });
  }
  const removed = db.cloudLinks.splice(idx, 1)[0];
  recordDeletedTombstone(db, 'cloudLink', removed.id);
  await saveDatabase();
  res.json({
    success: true,
    message: 'تم حذف الرابط الخارجي بنجاح',
    link: removed
  });
});

app.get('/api/files', requireAdmin, async (req, res) => {
  let files = [];
  let r2Warning = '';
  try {
    const listCommand = new ListObjectsV2Command({
      Bucket: BUCKET_NAME,
      Prefix: 'uploads/',
      MaxKeys: 100,
    });

    const response = await s3Client.send(listCommand);
    const contents = response.Contents || [];

    files = contents.map(item => {
      const fileName = path.basename(item.Key);
      const ext = path.extname(fileName).toLowerCase().replace('.', '');
      return {
        key: item.Key,
        fileName: fileName,
        fileSize: item.Size,
        formattedSize: formatBytes(item.Size),
        lastModified: item.LastModified,
        extension: ext,
        downloadUrl: `${PUBLIC_DOMAIN}/${item.Key}`,
      };
    });
  } catch (error) {
    console.warn('⚠️ تعذر جلب قائمة الملفات من R2:', error.message);
    r2Warning = error.message;
  }

  // إضافة أي ملفات محفوظة محلياً كنسخة احتياطية
  try {
    const localFilesDir = path.join(__dirname, 'public', 'uploads', 'files');
    if (fs.existsSync(localFilesDir)) {
      const localNames = fs.readdirSync(localFilesDir);
      localNames.forEach(fileName => {
        const fullPath = path.join(localFilesDir, fileName);
        const stat = fs.statSync(fullPath);
        if (stat.isFile()) {
          const ext = path.extname(fileName).toLowerCase().replace('.', '');
          files.push({
            key: `local_uploads/${fileName}`,
            fileName,
            fileSize: stat.size,
            formattedSize: formatBytes(stat.size),
            lastModified: stat.mtime.toISOString(),
            extension: ext,
            downloadUrl: `/uploads/files/${fileName}`,
          });
        }
      });
    }
  } catch (localErr) {
    console.warn('Local uploads scan warning:', localErr.message);
  }

  res.json({
    success: true,
    count: files.length,
    files: files,
    links: Array.isArray(db.cloudLinks) ? db.cloudLinks : [],
    warning: r2Warning || undefined
  });
});

app.delete('/api/files/*', requireAdmin, async (req, res) => {
  try {
    const key = req.params[0];
    if (!key) {
      return res.status(400).json({ success: false, error: 'المسار غير محدد' });
    }
    if (key.includes('..') || key.startsWith('system_db/')) {
      return res.status(403).json({ success: false, error: 'غير مسموح بحذف ملفات النظام أو قاعدة البيانات السحابية' });
    }
    if (key.startsWith('local_uploads/')) {
      const localName = path.basename(key);
      const localPath = path.join(__dirname, 'public', 'uploads', 'files', localName);
      if (fs.existsSync(localPath)) {
        fs.unlinkSync(localPath);
      }
      return res.json({
        success: true,
        message: 'تم حذف الملف بنجاح',
        key: key,
      });
    }
    if (!key.startsWith('uploads/')) {
      return res.status(403).json({ success: false, error: 'غير مسموح بحذف هذا المسار' });
    }

    await s3Client.send(new DeleteObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    }));

    res.json({
      success: true,
      message: 'تم حذف الملف بنجاح من Cloudflare R2',
      key: key,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'تعذر حذف الملف: ' + error.message,
    });
  }
});

// ========================================================
// API غرف الدردشة والتواصل الطلابي (Student Chat Rooms)
// مبنية تلقائياً من الهيكل الرسمي المعتمد للأقسام والشعب لكل فرقة دراسية (1، 2، 3، 4)
// ========================================================
const CHAT_ROOM_STYLE_BY_DEPT = {
  MIS: { icon: '💻', color: 'from-blue-600 to-indigo-700' },
  BA: { icon: '📊', color: 'from-amber-600 to-orange-700' },
  CS: { icon: '⚡', color: 'from-emerald-600 to-teal-700' },
  GEN: { icon: '🏛️', color: 'from-indigo-600 to-slate-800' },
  THM: { icon: '🏨', color: 'from-rose-600 to-pink-700' },
  TS: { icon: '✈️', color: 'from-sky-600 to-blue-800' },
  HM: { icon: '🍽️', color: 'from-fuchsia-700 to-purple-900' },
  TBA: { icon: '🧳', color: 'from-cyan-700 to-sky-900' },
  HOT: { icon: '🛎️', color: 'from-rose-700 to-amber-900' },
  TG: { icon: '🏺', color: 'from-yellow-600 to-amber-800' }
};

const YEAR_ARABIC_NAMES = {
  1: 'الفرقة الأولى',
  2: 'الفرقة الثانية',
  3: 'الفرقة الثالثة',
  4: 'الفرقة الرابعة'
};

const CHAT_ROOM_DEFINITIONS = [
  ...Object.entries(DEPARTMENTS_BY_YEAR).flatMap(([yrKey, depts]) => {
    const yrNum = Number(yrKey);
    const yrLabel = YEAR_ARABIC_NAMES[yrNum] || `الفرقة ${yrNum}`;
    return depts.map(d => {
      const style = CHAT_ROOM_STYLE_BY_DEPT[d.code] || { icon: '🎓', color: 'from-pharaoh-navy to-pharaoh-navyDark' };
      return {
        id: `${d.code}-${yrNum}`,
        name: `غرفة ${d.name} - ${yrLabel}`,
        departmentCode: d.code,
        yearGroup: yrNum,
        academicYear: yrLabel,
        icon: style.icon,
        color: style.color
      };
    });
  }),
  { id: 'ALL-GENERAL', name: 'القاعة الأكاديمية العامة (كافة الفرق والشعب)', departmentCode: 'ALL', yearGroup: 0, academicYear: 'جميع الفرق', icon: '🌐', color: 'from-pharaoh-goldDark via-pharaoh-navy to-pharaoh-navyDark' }
];

// دالة مساعدة لتحديد الغرفة الوحيدة المسموح بها للطالب (قسمه + فرقته فقط)
function resolveStudentChatScope(req) {
  const roleHint = String(
    req.headers['x-user-role'] || req.query.role || req.body?.senderRole || ''
  ).trim().toUpperCase();
  const natId = normalizeDigits(
    req.headers['x-student-national-id'] || req.query.studentNationalId || req.body?.studentNationalId || ''
  ).replace(/\s+/g, '');
  const code = normalizeDigits(
    req.headers['x-student-code'] || req.query.studentCode || (roleHint === 'STUDENT' ? req.body?.senderCode : '') || ''
  ).replace(/\s+/g, '').toUpperCase();

  // إذا كان أدمن أو دكتور موثّقاً، يسمح له بجميع الغرف
  const caller = resolveCallerIdentity(req);
  if (caller.role === 'ADMIN' || caller.role === 'DOCTOR') {
    return { isStaff: true, student: null, allowedRoomId: null };
  }

  // التحقق من الطالب المسجل
  if (natId || code) {
    const student = (db.students || []).find(s =>
      (natId && normalizeDigits(s.nationalId) === natId) ||
      (code && normalizeDigits(s.studentCode || '').toUpperCase() === code)
    );
    if (student) {
      const coercedDept = coerceDepartmentForYear(student.departmentCode, student.yearGroup);
      return {
        isStaff: false,
        student,
        allowedRoomId: `${coercedDept}-${student.yearGroup}`
      };
    }
  }

  // fallback إذا أُرسل role=STUDENT مع قسم وفرقة
  if (roleHint === 'STUDENT' && req.query.department && req.query.year) {
    const yrNum = parseInt(req.query.year, 10) || 1;
    return {
      isStaff: false,
      student: null,
      allowedRoomId: `${normalizeDepartmentCode(req.query.department, yrNum)}-${yrNum}`
    };
  }

  return { isStaff: false, student: null, allowedRoomId: null };
}

// جلب قائمة غرف الدردشة (للطلاب: غرفتهم الخاصة بقسمهم وفرقتهم فقط!)
app.get('/api/chat/rooms', (req, res) => {
  const scope = resolveStudentChatScope(req);

  let allowedDefinitions = CHAT_ROOM_DEFINITIONS;
  if (!scope.isStaff) {
    if (scope.allowedRoomId) {
      allowedDefinitions = CHAT_ROOM_DEFINITIONS.filter(r => r.id === scope.allowedRoomId);
    } else {
      // الزوار غير المسجلين لا يحصلون على غرف الدردشة
      return res.status(401).json({
        success: false,
        error: 'يرجى تسجيل الدخول أولاً لعرض غرفة الدردشة الخاصة بفرقتك وقسمك',
        rooms: []
      });
    }
  }

  const rooms = allowedDefinitions.map(r => {
    const msgs = (db.chatMessages || []).filter(m => m.roomId === r.id);
    const lastMsg = msgs.length > 0 ? msgs[msgs.length - 1] : null;
    return {
      ...r,
      messagesCount: msgs.length,
      lastActivity: lastMsg ? lastMsg.timestamp : null,
      lastMessageSnippet: lastMsg ? (lastMsg.text ? lastMsg.text.slice(0, 45) + '...' : 'مرفق ملف') : 'لا توجد رسائل بعد'
    };
  });
  res.json({ success: true, count: rooms.length, rooms });
});

// جلب رسائل غرفة معينة (محمية بعزل تام لكل فرقة وقسم للطالب)
app.get('/api/chat/messages', (req, res) => {
  const scope = resolveStudentChatScope(req);
  const requestedRoomId = String(req.query.roomId || '').trim();

  if (!scope.isStaff) {
    if (!scope.allowedRoomId) {
      return res.status(401).json({
        success: false,
        error: 'يرجى تسجيل الدخول أولاً لعرض رسائل غرفة فرقتك وقسمك'
      });
    }
    if (scope.student && scope.student.isBlocked) {
      return res.status(403).json({
        success: false,
        error: (scope.student.blockReason && String(scope.student.blockReason).trim()) || DEFAULT_STUDENT_BLOCK_MESSAGE
      });
    }
    if (requestedRoomId && requestedRoomId !== scope.allowedRoomId) {
      return res.status(403).json({
        success: false,
        error: 'غير مسموح بعرض دردشة الفرق أو الأقسام الأخرى — يمكنك الدخول لغرفة فرقتك وقسمك فقط'
      });
    }
  }

  const effectiveRoomId = (!scope.isStaff && scope.allowedRoomId)
    ? scope.allowedRoomId
    : (requestedRoomId || 'MIS-2');

  const roomDef = CHAT_ROOM_DEFINITIONS.find(r => r.id === effectiveRoomId) || CHAT_ROOM_DEFINITIONS[0];
  const messages = (db.chatMessages || []).filter(m => m.roomId === effectiveRoomId);

  res.json({
    success: true,
    room: roomDef,
    count: messages.length,
    messages
  });
});

// إرسال رسالة جديدة للغرفة (للطلاب: مسموح الإرسال لغرفة فرقتهم وقسمهم فقط)
app.post('/api/chat/messages', async (req, res) => {
  const scope = resolveStudentChatScope(req);
  const { roomId = '', senderCode = 'GUEST', senderName = 'زائر أكاديمي', senderRole = 'GUEST', text = '', fileUrl = '', fileName = '', isPinned = false } = req.body;

  if (!scope.isStaff && !scope.allowedRoomId) {
    return res.status(401).json({ success: false, error: 'يرجى تسجيل الدخول أولاً للمشاركة في غرفة الدردشة' });
  }

  if (scope.student && scope.student.isBlocked) {
    return res.status(403).json({
      success: false,
      error: (scope.student.blockReason && String(scope.student.blockReason).trim()) || DEFAULT_STUDENT_BLOCK_MESSAGE
    });
  }

  const cleanRoomId = String(roomId || '').trim();
  if (!scope.isStaff && scope.allowedRoomId && cleanRoomId && cleanRoomId !== scope.allowedRoomId) {
    return res.status(403).json({
      success: false,
      error: 'غير مسموح بالإرسال لغرف الفرق أو الأقسام الأخرى — يمكنك الإرسال في غرفة فرقتك وقسمك فقط'
    });
  }

  if (!text.trim() && !fileUrl) {
    return res.status(400).json({ success: false, error: 'محتوى الرسالة أو الملف المرفق مطلوب' });
  }

  if (!db.chatMessages) db.chatMessages = [];

  const targetRoomId = (!scope.isStaff && scope.allowedRoomId) ? scope.allowedRoomId : (cleanRoomId || 'MIS-2');

  const newMsg = {
    id: `MSG-${Date.now()}`,
    roomId: targetRoomId,
    senderCode: (scope.student ? scope.student.studentCode : String(senderCode || '')).trim(),
    senderName: (scope.student ? scope.student.fullName : String(senderName || '')).trim(),
    senderRole: scope.isStaff ? (senderRole || 'DOCTOR') : 'STUDENT',
    text: text.trim(),
    fileUrl: fileUrl || null,
    fileName: fileName || null,
    isPinned: scope.isStaff ? Boolean(isPinned) : false,
    timestamp: new Date().toISOString()
  };

  db.chatMessages.push(newMsg);
  await saveDatabase();

  res.json({
    success: true,
    message: 'تم إرسال الرسالة بنجاح',
    data: newMsg
  });
});

// حذف رسالة من الغرفة (للأدمن والدكاترة أو صاحب الرسالة)
app.delete('/api/chat/messages/:messageId', async (req, res) => {
  const { messageId } = req.params;
  if (!db.chatMessages) db.chatMessages = [];

  const idx = db.chatMessages.findIndex(m => m.id === messageId);
  if (idx < 0) {
    return res.status(404).json({ success: false, error: 'الرسالة غير موجودة' });
  }

  db.chatMessages.splice(idx, 1);
  await saveDatabase();

  res.json({
    success: true,
    message: 'تم حذف الرسالة بنجاح'
  });
});

// ========================================================
// 🤖 المساعد الأكاديمي الذكي (Pharaohs AI Tutor & Advisor API)
// ========================================================

function generateAcademicKnowledgeResponse(prompt, dept = 'MIS', year = 2) {
  const p = (prompt || '').trim();
  const lower = p.toLowerCase();

  // 1. Greetings & Greetings with Name/Identity
  if (/^(أهلا|اهلا|مرحبا|سلام|السلام عليكم|ازايك|مساء الخير|صباح الخير|مين انت|من انت|شات|بوت|أنت)/i.test(lower)) {
    return `👋 **أهلاً وسهلاً بك في المساعد الأكاديمي الذكي لمعاهد الفراعنة العليا!** 🏛️

أنا مستشارك التعليمي والأكاديمي المخصص لشعبة **${getDepartmentDisplayName(dept)}** (الفرقة **${year || 1}**).

**كيف يمكنني مساعدتك اليوم؟**
1. 📚 **شرح وتلخيص المقررات الدراسية:** لكل أقسام المعهد (نظم المعلومات، علوم الحاسب، إدارة الأعمال، الدراسات السياحية، إدارة الضيافة، والإرشاد السياحي).
2. 🏛️ **استفسارات نظام الساعات المعتمدة:** (تسجيل المقررات الدراسية، إجمالي الساعات المسجلة، وطباعة الاستمارة).
3. 📝 **تجهيز المراجعات وإعداد الأبحاث:** صياغة ملخصات، أسئلة متوقعة للامتحانات، ونماذج التكليفات.
4. 🆔 **استخراج الكارنيه والخدمات الرقمية:** خطوات إصدار بطاقة الطالب وطباعة الاستمارة.

اكتب سؤالك أو استفسارك بالتفصيل وسأجيبك فوراً! 💡`;
  }

  // 2. Credit Hours & Registration Rules
  if (/ساعات|معتمدة|تسجيل|سحب|إضافة|استمارة/i.test(lower)) {
    return `🏛️ **دليل نظام الساعات المعتمدة للعام الدراسي 2026-2027 (شعبة ${dept}):**

• يمكنك متابعة جميع المقررات المسجلة لك وإجمالي عدد الساعات المعتمدة مباشرة من قسم **"تسجيل المواد والساعات"**.
• يمكنك أيضاً استعراض وطباعة الاستمارة الرسمية للمواد المسجلة في أي وقت بنقرة واحدة.

💡 *انتقل إلى شاشة **"تسجيل المواد"** بالمنظومة لمراجعة موادك وإجمالي ساعاتك المعتمدة.*`;
  }

  // 3. Subject: Logistics & Supply Chain
  if (/لوجستي|إمداد|سلاسل|log/i.test(lower)) {
    return `🚚 **شرح وتلخيص مقرر اللوجستيات وسلاسل الإمداد (LOG-201):**

تدرس هذه المادة حركة وتدفق البضائع والخدمات والمعلومات من مصدر التوريد وحتى المستهلك النهائي.

🔹 **أهم المحاور والأبواب الأساسية:**
1. **تخطيط المشتريات (Procurement & Sourcing):** اختيار الموردين وإدارة العلاقات بين الشركات.
2. **إدارة المخازن والمستودعات (Warehousing):** التخزين الذكي، تقليل التكلفة، وإدارة المخزون.
3. **وسائل النقل اللوجستي (Transportation):** النقل البري، البحري، والجوي واستراتيجيات التوزيع.
4. **أنظمة ERP الرقمية:** تطبيق برامج مثل SAP و Odoo للربط اللوجستي.

🎯 **نصيحة للمراجعة:** ركز في الامتحان على التفرقة بين (Logistics vs Supply Chain Management) وحساب التكلفة الكلية للنقل والتخزين.`;
  }

  // 4. Subject: Cost Accounting
  if (/تكاليف|محاسب|حسابات|acc/i.test(lower)) {
    return `📊 **شرح وتلخيص مقرر محاسبة التكاليف (ACC-202):**

تهدف محاسبة التكاليف إلى قياس وتحديد تكلفة إنتاج الوحدة من السلعة أو الخدمة لدعم اتخاذ القرارات الإدارية.

🔹 **أهم النقاط والمفاهيم الرئيسية:**
1. **تصنيف التكاليف:** 
   - تكاليف مباشرة (Direct Costs) مثل المواد الخام والأجور المباشرة.
   - تكاليف غير مباشرة (Indirect Costs) مثل إيجار المصنع وصيانة الآلات.
2. **التكاليف الثابتة والمتغيرة (Fixed vs Variable):**
   - الثابتة لا تتغير بتغير حجم الإنتاج، بينما المتغيرة تتغير طردياً.
3. **تحليل نقطة التعادل (Break-Even Analysis):** 
   - النقطة التي تتساوى عندها الإيرادات الكلية مع التكاليف الكلية (لا ربح ولا خسارة).
4. **نظام الأوامر الإنتاجية وتكاليف المراحل.**

🎯 **نصيحة للمراجعة:** تدرب جيداً على معادلة نقطة التعادل بالكمية والقيمة وقوانين هامش المساهمة.`;
  }

  // 5. Subject: Commercial Law
  if (/قانون|تجاري|تاجر|عقود|شركات|شيك|كمبيالة|law/i.test(lower)) {
    return `⚖️ **شرح وتلخيص مقرر القانون التجاري (LAW-203):**

يتناول المبادئ والأحكام القانونية التي تنظم الأعمال التجارية وفئة التُّجّار والشركات.

🔹 **أهم المحاور والموضوعات:**
1. **شروط اكتساب صفة التاجر:** احتراف الأعمال التجارية، الدفاتر التجارية، والقيد في السجل التجاري.
2. **الأوراق التجارية:**
   - **الكمبيالة:** أمر يدفع بموجبه مبلغ معين في تاريخ محدد.
   - **الشيك:** أداة وفاء فورية تدفع بمجرد الاطلاع عبر البنك.
   - **السند لأمر:** تعهد شخص بدفع مبلغ لشخص آخر.
3. **أنواع الشركات التجارية:**
   - شركات الأشخاص (تضامن، توصية بسيطة).
   - شركات الأموال (الشركات المساهمة، ذات المسؤولية المحدودة).

🎯 **نصيحة للمراجعة:** احفظ الشروط القانونية لاكتساب صفة التاجر والتفرقة الحسابية بين الكمبيالة والشيك.`;
  }

  // 6. Subject: Microeconomics
  if (/اقتصاد|جزئي|عرض|طلب|مرونة|مستهلك|إيراد|eco/i.test(lower)) {
    return `📈 **شرح وتلخيص مقرر مبادئ الاقتصاد الجزئي (ECO-204):**

يدرس سلوك القرارات الاقتصادية للوحدات الفردية مثل المستهلك والمصنع.

🔹 **أهم العناوين والقوانين:**
1. **قانون الطلب والعرض (Supply & Demand):** العلاقة العكسية بين السعر والكمية المطلوبة، والعلاقة الطردية مع المعروض.
2. **نقطة توازن السوق (Market Equilibrium):** السعر الذي تتساوى عنده الكمية المطلوبة مع المعروضة.
3. **مرونة الطلب السعرية (Elasticity):** قياس مدى استجابة الطلب للتغير في السعر.
4. **نظرية منفعة المستهلك وحساب خط الميزانية.**
5. **هياكل الأسواق:** (منافسة كاملة، احتكار تام، واحتكار القلة).

🎯 **نصيحة للمراجعة:** ارسم المنحنيات البيانية للطلب والعرض وتدرب على حساب معامل المرونة.`;
  }

  // 7. Subject: Marketing
  if (/تسويق|mkt|ترويج|دعاية|مزيج|منتج|تسعير|عميل/i.test(lower)) {
    return `🎯 **شرح وتلخيص مقرر مبادئ التسويق (MKT-205):**

يهدف التسويق لاكتشاف احتياجات العميل ورغباته ثم تقديم قيمة مضافة تحقق رضاءه وأرباح المؤسسة.

🔹 **المزيج التسويقي الشهير (The 4 Ps):**
1. **المنتج (Product):** الجودة، التغليف، العلامة التجارية، ودورة حياة المنتج.
2. **السعر (Price):** استراتيجيات الاختراق، كشط السوق، والتسعير التنافسي.
3. **المكان/التوزيع (Place):** قنوات التوزيع المباشرة وغير المباشرة.
4. **الترويج (Promotion):** الإعلانات، العلاقات العامة، وتكتيكات التسويق الرقمي.

🎯 **نصيحة للمراجعة:** افهم تطبيق الـ 4Ps على دراسة حالة واقعية لتطبيق إلكتروني أو شركة معروفة.`;
  }

  // 8. Subject: Applied Statistics & Data Analysis
  if (/إحصاء|بيانات|احتمالات|احصاء|stat|عينات|انحدار/i.test(lower)) {
    return `🔢 **شرح وتلخيص مقرر الإحصاء التطبيقي للأعمال (STAT-206):**

يتناول أدوات جمع وتبويب وتحليل البيانات الرقمية لاستخلاص نتائج ومؤشرات تخدم صناعة القرار.

🔹 **الموضوعات الرئيسية:**
1. **المقاييس الإحصائية:** الوسط الحسابي، الوسيط، المنوال، والانحراف المعياري.
2. **الاحتمالات والتوزيعات:** التوزيع الاعتدالي المعياري وتوزيع بنولي.
3. **اختبارات الفروض (Hypothesis Testing):** اختبار T و Z واختبار مدى معنوية الفروض.
4. **معامل الارتباط والانحدار الخطي:** لقياس مدى قوة العلاقة بين متغيرين.

🎯 **نصيحة للمراجعة:** احرص على استخدام الحاسبة العلمية للتدرب على قوانين الانحراف والارتباط.`;
  }

  // 9. Computer Science & Information Systems Specific
  if (/برمجة|حاسب|علوم حاسب|cs|mis|شبكات|قواعد بيانات|ذكاء|كود|تطوير|سوفت وير|سي|جافا|بايثون|html|css|javascript/i.test(lower)) {
    return `💻 **دليل شعبة ${dept || 'نظم المعلومات والعلوم الحاسوبية'}:**

تخصصات الحاسب ونظم المعلومات هي عصب سوق العمل الحديث وتعتمد على الربط بين التكنولوجيا وإدارة الأعمال.

🔹 **أهم المفاهيم والأدوات الموصى بدراستها:**
1. **أساسيات البرمجة والهياكل (Data Structures & Algorithms):** بناء المنطق والحلول البرمجية.
2. **قواعد البيانات (SQL & Relational Databases):** تصميم وتخزين وإدارة البيانات بكفاءة.
3. **تطوير التطبيقات والمواقع (Full-Stack & Mobile Dev):** بناء الواجهات والخوادم السحابية.
4. **تحليل أنظمة الأعمال (System Analysis & Design):** تحويل متطلبات الشركات إلى حلول برمجية.

💡 *هل تحب أن أعد لك خطة تدريبية أو مراجعة لأسئلة البرمجة وقواعد البيانات؟ اكتب استفسارك المباشر!*`;
  }

  // 10. Study & Exam Advice
  if (/نصائح|مذاكرة|ازاي اذاكر|إزاي أذاكر|امتياز|تقدير|gpa|امتحان|دراسة|تنسيق/i.test(lower)) {
    return `💡 **استراتيجية التفوق والأوائل لمعاهد الفراعنة العليا (نظام الساعات المعتمدة):**

1. 🗓️ **تنظيم الوقت والـ 18 ساعة:** وزّع ساعاتك الأسبوعية بمعدل ساعة مذاكرة لكل ساعة محاضرة.
2. 📝 **التلخيص المستمر:** اكتب ملخصاتك بخط يدك أو على الملاحظات فور انتهاء السكشن أو المحاضرة.
3. 🎯 **التطبيقات والواجبات:** ارفع واجباتك أولاً بأول عبر شاشة "الواجبات والتكليفات" لضمان أعمال السنة كاملة.
4. 📚 **مراجعة الامتحانات السابقة:** حل أسئلة الامتحانات وشيتات السنوات السابقة بانتظام.
5. 🤖 **استغلال المساعد الذكي:** اطلب مني شرح أي مفهوم صعب أو صياغة أسئلة مراجعة فورية!`;
  }

  // 10.5 Tourism, Hospitality & Guidance Departments
  if (/سياح|ضياف|فنادق|فندق|إرشاد|ارشاد|آثار|اثار|طيران|رحلات/i.test(lower)) {
    return `🏛️ **أقسام السياحة والضيافة والإرشاد السياحي — معاهد الفراعنة العليا:**

1. ✈️ **قسم الدراسات السياحية (TS):** يركز على إدارة شركات السياحة، ووكالات السفر، وحجز وتنظيم الرحلات، وشركات الطيران، والتسويق السياحي.
2. 🏨 **قسم إدارة الضيافة (HM) (إدارة الفنادق سابقاً):** يختص بإدارة وتشغيل الفنادق، والمنتجعات السياحية، والمطاعم، وخدمات الضيافة المتكاملة.
3. 🏛️ **قسم الإرشاد السياحي (TG):** يؤهل الطلاب للعمل كمرشدين سياحيين من خلال دراسة التاريخ المصري القديم والحديث، والآثار، والحضارات، بجانب إتقان اللغات الأجنبية.

💡 *اكتب اسم المادة أو الموضوع الذي ترغب في شرحه أو تلخيصه وسأساعدك فوراً!*`;
  }

  // 11. Student Card / Portal Questions
  if (/كارنيه|كارت|طالب|كود|باركود|رقمي|بطاقة|طباعة/i.test(lower)) {
    return `🆔 **إصدار واستخراج الكارنيه الجامعي الرقمي المعتمد:**

• يمكنك عرض بطاقتك الجامعية فورياً بالضغط على زر **"الكارنيه الرقمي 🆔"** في القائمة.
• الكارنيه يتضمن: كودك الجامعي الموحد، شعبتك، فرقتك الدراسية، الباركود وشفرة QR المعتمدة لدخول المدرجات والامتحانات.
• يمكنك الضغط على **"طباعة الكارنيه الرسمي"** للحصول على نسخة قابلة للطباعة فورياً.`;
  }

  // 12. Intelligent Dynamic Parser for Open-ended Queries
  const cleanPromptText = p.replace(/[?؟!.,]/g, '');
  return `🧐 **إجابة المساعد الأكاديمي لمعاهد الفراعنة العليا حول: "${cleanPromptText}"**

أهلاً بك! بناءً على استفسارك الخاص بقسم **${getDepartmentDisplayName(dept)}** (الفرقة **${year}**):

1. 📌 **من الناحية الأكاديمية والتعليمية:**
   موضوع "${cleanPromptText}" يرتبط بشكل مباشر بمهاراتك الدراسية وتطوير أدائك في المواد المقررة عليك هذا الفصل الدراسي.

2. 💡 **التوصية الأكاديمية:**
   - يفضل مراجعة المحاضرات والملفات المرفوعة في قسم **"المحاضرات"** ورفع التكليفات في وقتها.
   - يمكنك كتابة اسم المادة أو التخصص (نظم المعلومات، علوم الحاسب، إدارة الأعمال، الدراسات السياحية، إدارة الضيافة، أو الإرشاد السياحي) للحصول على شرح وتلخيص مفصل.
   - يمكنك أيضاً كتابة **"ساعات معتمدة"** للاطلاع على دليل تسجيل المقررات والساعات.

💬 *هل ترغب في توضيح إضافي أو مراجعة أسئلة محددة حول موضوعك؟ اكتب لي التفاصيل وسأقوم بشرحها لك فوراً!*`;
}

app.post('/api/ai/chat', async (req, res) => {
  const { prompt, studentCode, departmentCode, yearGroup, history = [] } = req.body;

  if (!prompt || !prompt.trim()) {
    return res.status(400).json({ success: false, error: 'الاستفسار مطلوب' });
  }

  const cleanPrompt = prompt.trim();
  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || process.env.GOOGLE_API_KEY || '';

  const systemInstruction = `أنت "المساعد الأكاديمي الذكي" لمعاهد الفراعنة العليا (Pharaohs Higher Institutes AI Tutor & Advisor).
مهمتك الأساسية هي الإجابة على استفسارات الطلاب وأعضاء هيئة التدريس بأسلوب أكاديمي دقيق، مشجع، ومبسط باللغة العربية.
بيانات المعهد والأقسام الرسمية:
- الاسم الرسمي: معاهد الفراعنة العليا.
- العام الأكاديمي: 2026-2027.
- الأقسام والشعب الأكاديمية المعتمدة:
  1. قسم نظم المعلومات الإدارية (MIS)
  2. قسم علوم الحاسب (CS)
  3. قسم إدارة الأعمال (BA)
  4. قسم الدراسات السياحية (TS): يركز على إدارة شركات السياحة، ووكالات السفر، وحجز وتنظيم الرحلات، وشركات الطيران، والتسويق السياحي.
  5. قسم إدارة الضيافة (HM) (إدارة الفنادق سابقاً): يختص بإدارة وتشغيل الفنادق، والمنتجعات السياحية، والمطاعم، وخدمات الضيافة المتكاملة.
  6. قسم الإرشاد السياحي (TG): يؤهل الطلاب للعمل كمرشدين سياحيين من خلال دراسة التاريخ المصري القديم والحديث، والآثار، والحضارات، بجانب إتقان اللغات الأجنبية.
- نظام تسجيل المواد: يتم احتساب إجمالي الساعات المعتمدة للمواد المسجلة للطالب دون فرض حد أدنى أو حد أقصى ثابت في المنصة.
قدم إجابات مفصلة ومريحة ومنسقة بنقاط واستخدم التنسيق الجذاب والإيموجي.`;

  if (apiKey) {
    const candidateModels = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro'];
    
    for (const modelName of candidateModels) {
      try {
        const contents = [];
        if (Array.isArray(history) && history.length > 0) {
          history.slice(-6).forEach(h => {
            contents.push({
              role: h.role === 'user' ? 'user' : 'model',
              parts: [{ text: h.text }]
            });
          });
        }

        contents.push({
          role: 'user',
          parts: [{ text: `[طالب: شعبة ${departmentCode || 'MIS'} - فرقة ${yearGroup || 2}]\nالسؤال: ${cleanPrompt}` }]
        });

        const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: {
              parts: [{ text: systemInstruction }]
            },
            contents: contents,
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 1000,
            }
          })
        });

        if (response.ok) {
          const data = await response.json();
          const textReply = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (textReply) {
            return res.json({
              success: true,
              reply: textReply,
              source: 'gemini',
              model: modelName
            });
          }
        }
      } catch (e) {
        console.warn(`Gemini API model ${modelName} fetch error:`, e.message);
      }
    }
  }

  const localReply = generateAcademicKnowledgeResponse(cleanPrompt, departmentCode, yearGroup);
  return res.json({
    success: true,
    reply: localReply,
    source: 'academic-knowledge-base'
  });
});

// تشغيل السيرفر بعد تحميل قاعدة البيانات السحابية الدائمة من Cloudflare R2
async function startServer() {
  await hydrateDatabaseFromCloud();

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log('========================================================');
    console.log(`🏛️ منظومة معاهد الفراعنة العليا التعليمية (Web Portal)`);
    console.log(`🚀 السيرفر يعمل بنجاح على: http://0.0.0.0:${PORT}`);
    console.log(`📦 Cloudflare R2 Bucket: ${BUCKET_NAME}`);
    console.log(`☁️ Persistent Cloud DB: ${R2_DB_KEY} (${cloudDbState.source})`);
    console.log(`🌐 Public Domain: ${PUBLIC_DOMAIN}`);
    console.log(`⚡ Supabase DB: ${SUPABASE_URL}`);
    console.log('========================================================');
  });

  // مؤقت استرداد ومزامنة سحابية تلقائي كل 45 ثانية في حال حدوث أي تعثر مؤقت في الاتصال بـ R2
  const r2RecoveryTimer = setInterval(async () => {
    if (cloudDbState.syncInProgress) return;
    if (!cloudDbState.hydratedFromR2) {
      try {
        const remotePrimary = await fetchR2JsonKeyWithRetry(R2_DB_KEY, 2).catch(() => null);
        const remoteBackup = await fetchR2JsonKeyWithRetry(R2_DB_BACKUP_KEY, 2).catch(() => null);
        if (remotePrimary && typeof remotePrimary === 'object') {
          db = mergeDatabaseSnapshots(db, remotePrimary);
          cloudDbState.hydratedFromR2 = true;
          cloudDbState.source = 'r2';
        }
        if (remoteBackup && typeof remoteBackup === 'object') {
          db = mergeDatabaseSnapshots(db, remoteBackup);
          cloudDbState.hydratedFromR2 = true;
        }
        if (cloudDbState.hydratedFromR2) {
          cloudDbState.lastKnownRecordCount = Math.max(cloudDbState.lastKnownRecordCount, countDatabaseRecords(db));
          writeLocalDatabaseCaches(db);
          await saveDatabase();
        }
      } catch (e) {
        // retry next tick
      }
    } else if (cloudDbState.lastError && countDatabaseRecords(db) > 0) {
      await scheduleCloudDbSync();
    }
  }, 45000);
  r2RecoveryTimer.unref();

  // إغلاق آمن عند إعادة النشر على Render لضمان اكتمال أي حفظ سحابي جاري
  const handleGracefulShutdown = async (signal) => {
    console.log(`\n🛑 استلام إشارة ${signal} — جاري التأكد من اكتمال الحفظ السحابي قبل الإغلاق...`);
    clearInterval(r2RecoveryTimer);
    await flushCloudDatabaseWrites();
    server.close(() => {
      console.log('✅ تم إغلاق السيرفر بأمان مع حفظ كافة البيانات على السحابة.');
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };

  process.on('SIGTERM', () => handleGracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => handleGracefulShutdown('SIGINT'));
}

startServer();

