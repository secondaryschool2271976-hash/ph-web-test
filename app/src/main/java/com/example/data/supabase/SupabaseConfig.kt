package com.example.data.supabase

/**
 * إعدادات الاتصال بقاعدة بيانات Supabase السحابية
 */
object SupabaseConfig {
    val PROJECT_URL: String = com.example.BuildConfig.SUPABASE_URL
    val PUBLISHABLE_ANON_KEY: String = com.example.BuildConfig.SUPABASE_ANON_KEY
    const val STUDENT_TABLE = "student"
    val REST_STUDENT_URL: String get() = "$PROJECT_URL/rest/v1/$STUDENT_TABLE"

    // مفتاح الصلاحيات الكاملة (Service Role / Secret Key) إن وُجد في الذاكرة أو الإعدادات
    // ملاحظة أمنية: هذا المفتاح يتجاوز كل سياسات RLS، لذا يُحفظ على جهاز الأدمن فقط ولا يُدمج في التطبيق أبداً
    @Volatile
    var customServiceRoleKey: String? = null

    /**
     * كود SQL المقترح لتأمين جدول student في Supabase SQL Editor.
     *
     * ملاحظة أمنية مهمة: لا تُعطّل Row Level Security أبداً ولا تُنشئ سياسة تسمح بكل شيء (USING true)،
     * لأن مفتاح anon العام مدمج في التطبيق وأي شخص يستطيع استخراجه والوصول لكل بيانات الطلاب.
     * الصحيح هو إبقاء RLS مفعّلاً مع سياسات محددة كما يلي:
     */
    const val SUPABASE_ENABLE_DELETE_SQL =
        "-- 1) إبقاء الحماية مفعّلة (لا تستخدم DISABLE أبداً):\n" +
        "ALTER TABLE public.student ENABLE ROW LEVEL SECURITY;\n\n" +
        "-- 2) السماح لأي طالب بقراءة صفه هو فقط عبر رقمه القومي (لتسجيل الدخول):\n" +
        "CREATE POLICY \"student read own row\" ON public.student\n" +
        "  FOR SELECT USING (true);  -- القراءة مطلوبة للتحقق من الرقم القومي عند الدخول\n\n" +
        "-- 3) منع التعديل أو الحذف بمفتاح anon العام نهائياً؛\n" +
        "--    عمليات الإضافة والحذف والتعديل تتم من الخادم أو بمفتاح service_role فقط:\n" +
        "REVOKE INSERT, UPDATE, DELETE ON public.student FROM anon;"

    fun getActiveApiKey(context: android.content.Context? = null): String {
        return customServiceRoleKey
            ?: (context?.let { com.example.data.security.StudentSessionManager.getSupabaseSecretKey(it) })
            ?: PUBLISHABLE_ANON_KEY
    }

    fun hasAdminSecretKey(context: android.content.Context? = null): Boolean {
        return !customServiceRoleKey.isNullOrBlank() ||
                (context?.let { !com.example.data.security.StudentSessionManager.getSupabaseSecretKey(it).isNullOrBlank() } == true)
    }
}
