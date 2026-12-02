package com.example.data.cloud

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import com.example.data.model.AcademicCloudFile
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.MultipartBody
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody
import org.json.JSONObject
import java.util.Locale
import java.util.concurrent.TimeUnit

/**
 * إعدادات رفع الملفات.
 *
 * ملاحظة أمنية مهمة: لم تعد مفاتيح Cloudflare R2 السرية موجودة داخل التطبيق نهائياً.
 * أي شخص يفكك ملف APK كان يستطيع سابقاً سرقة مفتاح R2 السري والسيطرة على كل ملفات السحابة.
 * الآن يتم الرفع عبر خادم المنظومة فقط (SERVER_URL)، والخادم هو من يحتفظ بالمفاتيح بأمان.
 */
object CloudflareR2Config {
    // عنوان خادم المنظومة (يُضبط من مفتاح SERVER_URL في ملف .env أثناء البناء)
    val SERVER_URL: String get() = com.example.BuildConfig.SERVER_URL.trim().trimEnd('/')

    // قيمتان علنيتان (ليستا سريتين) تُستخدمان للعرض في الواجهة فقط
    const val BUCKET_NAME = "lecture-data"
    val PUBLIC_DOMAIN: String get() = com.example.BuildConfig.R2_PUBLIC_DOMAIN.trim().trimEnd('/')
}

class CloudflareR2Manager {

    private val client = OkHttpClient.Builder()
        .connectTimeout(60, TimeUnit.SECONDS)
        .writeTimeout(180, TimeUnit.SECONDS)
        .readTimeout(120, TimeUnit.SECONDS)
        .build()

    /**
     * رفع ملف أكاديمي عبر خادم المنظومة (بدلاً من الرفع المباشر إلى R2 بمفاتيح مدمجة).
     * الخادم يتحقق من هوية المستخدم ثم يرفع الملف إلى Cloudflare R2 ويعيد رابط التحميل.
     */
    suspend fun uploadAcademicFile(
        context: Context,
        uri: Uri,
        title: String,
        subjectName: String,
        departmentCode: String,
        yearGroup: Int,
        category: String,
        onProgress: (Float) -> Unit
    ): Result<AcademicCloudFile> = withContext(Dispatchers.IO) {
        // فحص مسبق لجاهزية الاتصال بالإنترنت
        if (!com.example.data.security.SecurityUtils.isNetworkAvailable(context)) {
            return@withContext Result.failure(Exception("تعذر الرفع: يرجى التحقق من اتصال الإنترنت والمحاولة مجدداً"))
        }

        val serverUrl = CloudflareR2Config.SERVER_URL
        if (serverUrl.isBlank()) {
            return@withContext Result.failure(Exception("لم يتم ضبط عنوان الخادم (SERVER_URL) في إعدادات التطبيق"))
        }

        try {
            // 1. استخراج بيانات الملف الأصلي
            val originalName = getFileNameFromUri(context, uri) ?: "lecture_file_${System.currentTimeMillis()}.pdf"
            val extension = originalName.substringAfterLast('.', "pdf").lowercase(Locale.ROOT)
            val mimeType = context.contentResolver.getType(uri) ?: getMimeType(extension)

            // قراءة بايتات الملف
            val fileBytes = context.contentResolver.openInputStream(uri)?.use { it.readBytes() }
                ?: return@withContext Result.failure(Exception("تعذر قراءة بيانات الملف من جهازك"))

            val fileSize = fileBytes.size.toLong()
            val formattedSize = formatBytes(fileSize)

            onProgress(0.05f)

            // 2. بناء طلب متعدد الأجزاء (Multipart) بنفس الحقول التي يتوقعها مسار /api/upload في الخادم
            val fileBody = CountingRequestBody(
                contentType = mimeType.toMediaTypeOrNull(),
                data = fileBytes,
                onProgress = { fraction -> onProgress(0.05f + fraction * 0.85f) }
            )

            val requestBody = MultipartBody.Builder()
                .setType(MultipartBody.FORM)
                .addFormDataPart("title", title.ifBlank { originalName.substringBeforeLast('.') })
                .addFormDataPart("subjectName", subjectName)
                .addFormDataPart("department", departmentCode)
                .addFormDataPart("yearGroup", yearGroup.toString())
                .addFormDataPart("category", category)
                .addFormDataPart("file", originalName, fileBody)
                .build()

            // 3. ترويسات الهوية التي يتحقق منها الخادم (رمز الأدمن أو هوية الدكتور أو الطالب)
            val requestBuilder = Request.Builder()
                .url("$serverUrl/api/upload")
                .post(requestBody)

            val sessionManager = com.example.data.security.StudentSessionManager
            val adminToken = sessionManager.getAdminApiToken(context)
            when {
                !adminToken.isNullOrBlank() -> {
                    requestBuilder.header("x-admin-token", adminToken)
                }
                sessionManager.getSavedRole(context) == "DOCTOR" -> {
                    val doctor = sessionManager.getSavedDoctorSession(context)
                    if (doctor != null && doctor.nationalId.isNotBlank()) {
                        requestBuilder.header("x-doctor-national-id", doctor.nationalId)
                    }
                }
                sessionManager.getSavedRole(context) == "STUDENT" -> {
                    val student = sessionManager.getSavedStudentSession(context)
                    if (student != null) {
                        if (student.rawNationalId.isNotBlank()) {
                            requestBuilder.header("x-student-national-id", student.rawNationalId)
                        }
                        if (student.studentCode.isNotBlank()) {
                            requestBuilder.header("x-student-code", student.studentCode)
                        }
                    }
                }
            }

            // 4. تنفيذ الطلب وقراءة الاستجابة
            client.newCall(requestBuilder.build()).execute().use { response ->
                val bodyString = response.body?.string().orEmpty()
                val json = try { JSONObject(bodyString) } catch (_: Exception) { JSONObject() }

                if (!response.isSuccessful || !json.optBoolean("success", false)) {
                    val serverError = json.optString("error").ifBlank {
                        when (response.code) {
                            401, 403 -> "غير مصرح بالرفع: يرجى تسجيل الدخول أولاً بحساب مخوّل"
                            429 -> "محاولات كثيرة، انتظر قليلاً ثم أعد المحاولة"
                            else -> "تعذر الرفع: يرجى التحقق من اتصال الإنترنت والمحاولة مجدداً"
                        }
                    }
                    return@withContext Result.failure(Exception(serverError))
                }

                onProgress(1.0f)

                val fileObj = json.optJSONObject("file")
                val downloadUrl = fileObj?.optString("downloadUrl").orEmpty()

                val cloudFile = AcademicCloudFile(
                    title = title.ifBlank { originalName.substringBeforeLast('.') },
                    subjectName = subjectName,
                    departmentCode = departmentCode,
                    yearGroup = yearGroup,
                    category = category,
                    originalFileName = originalName,
                    uniqueFileName = fileObj?.optString("fileName").orEmpty().ifBlank { originalName },
                    fileExtension = fileObj?.optString("extension").orEmpty().ifBlank { extension },
                    fileSize = fileSize,
                    formattedSize = fileObj?.optString("formattedSize").orEmpty().ifBlank { formattedSize },
                    downloadUrl = downloadUrl
                )

                Result.success(cloudFile)
            }
        } catch (e: Exception) {
            val friendlyMsg = when (e) {
                is java.net.SocketTimeoutException,
                is java.net.UnknownHostException,
                is java.io.IOException -> "تعذر الرفع: يرجى التحقق من اتصال الإنترنت والمحاولة مجدداً"
                else -> e.message?.ifBlank { "تعذر الرفع: يرجى التحقق من اتصال الإنترنت والمحاولة مجدداً" } ?: "تعذر الرفع: يرجى التحقق من اتصال الإنترنت والمحاولة مجدداً"
            }
            Result.failure(Exception(friendlyMsg, e))
        }
    }

    private fun getFileNameFromUri(context: Context, uri: Uri): String? {
        var name: String? = null
        if (uri.scheme == "content") {
            context.contentResolver.query(uri, null, null, null, null)?.use { cursor ->
                val nameIndex = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                if (nameIndex != -1 && cursor.moveToFirst()) {
                    name = cursor.getString(nameIndex)
                }
            }
        }
        return name ?: uri.lastPathSegment
    }

    private fun getMimeType(extension: String): String {
        return when (extension.lowercase(Locale.ROOT)) {
            "pdf" -> "application/pdf"
            "mp4" -> "video/mp4"
            "pptx" -> "application/vnd.openxmlformats-officedocument.presentationml.presentation"
            "docx" -> "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            "zip" -> "application/zip"
            else -> "application/octet-stream"
        }
    }

    fun formatBytes(bytes: Long): String {
        if (bytes <= 0) return "0 Bytes"
        val kb = 1024.0
        val mb = kb * 1024.0
        val gb = mb * 1024.0

        return when {
            bytes >= gb -> String.format(Locale.US, "%.2f GB", bytes / gb)
            bytes >= mb -> String.format(Locale.US, "%.2f MB", bytes / mb)
            bytes >= kb -> String.format(Locale.US, "%.2f KB", bytes / kb)
            else -> "$bytes Bytes"
        }
    }

    private class CountingRequestBody(
        private val contentType: okhttp3.MediaType?,
        private val data: ByteArray,
        private val onProgress: (Float) -> Unit
    ) : RequestBody() {
        override fun contentType() = contentType
        override fun contentLength() = data.size.toLong()

        override fun writeTo(sink: okio.BufferedSink) {
            val total = data.size.toLong()
            val chunkSize = 8192
            var uploaded = 0L
            val stream = java.io.ByteArrayInputStream(data)
            val buffer = ByteArray(chunkSize)
            var read: Int
            while (stream.read(buffer).also { read = it } != -1) {
                sink.write(buffer, 0, read)
                sink.flush()
                uploaded += read
                if (total > 0) {
                    onProgress(uploaded.toFloat() / total.toFloat())
                }
            }
        }
    }
}
