package com.pdfworld.reader

import android.util.Base64
import android.webkit.JavascriptInterface
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

/**
 * JavascriptInterface exposed as `window.__docflowAndroid` inside the Android WebView.
 * Uses chunked file streaming for large PDF writes and token-based binary streaming for reads,
 * avoiding Android's 1 MB Binder transaction limit even on large multi-page PDFs.
 */
class DocFlowJsBridge(private val activity: MainActivity) {

    private val activeUploads = ConcurrentHashMap<String, File>()

    @JavascriptInterface
    fun getAppVersion(): String = activity.getInstalledVersionName()

    @JavascriptInterface
    fun consumePendingPdfsJson(): String = activity.consumePendingPdfsJson()

    @JavascriptInterface
    fun pickPdfFiles(callbackId: String) {
        activity.launchNativePdfPicker(callbackId)
    }

    @JavascriptInterface
    fun beginWrite(): String {
        val uploadId = UUID.randomUUID().toString()
        val dir = File(activity.cacheDir, "docflow_uploads").apply { mkdirs() }
        val tempFile = File(dir, "$uploadId.bin")
        if (tempFile.exists()) tempFile.delete()
        tempFile.createNewFile()
        activeUploads[uploadId] = tempFile
        return uploadId
    }

    @JavascriptInterface
    fun appendWriteChunk(uploadId: String, base64Chunk: String): Boolean {
        val file = activeUploads[uploadId] ?: return false
        return try {
            val decoded = Base64.decode(base64Chunk, Base64.DEFAULT)
            FileOutputStream(file, true).use { fos ->
                fos.write(decoded)
            }
            true
        } catch (_: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun cancelWrite(uploadId: String) {
        val file = activeUploads.remove(uploadId)
        try {
            file?.delete()
        } catch (_: Exception) {
            // ignore
        }
    }

    @JavascriptInterface
    fun commitSaveDirect(callbackId: String, uploadId: String, uriString: String) {
        val file = activeUploads.remove(uploadId)
        if (file == null || !file.exists()) {
            activity.resolveJsCallback(
                callbackId,
                JSONObject().put("saved", false).put("error", "Upload buffer expired.").toString(),
            )
            return
        }
        activity.saveFileDirectToUri(callbackId, file, uriString)
    }

    @JavascriptInterface
    fun commitSaveAs(callbackId: String, uploadId: String, suggestedFileName: String) {
        val file = activeUploads.remove(uploadId)
        if (file == null || !file.exists()) {
            activity.resolveJsCallback(
                callbackId,
                JSONObject().put("saved", false).put("error", "Upload buffer expired.").toString(),
            )
            return
        }
        activity.launchNativeSaveAs(callbackId, file, suggestedFileName)
    }

    @JavascriptInterface
    fun commitPrintPdf(callbackId: String, uploadId: String, title: String) {
        val file = activeUploads.remove(uploadId)
        if (file == null || !file.exists()) {
            activity.resolveJsCallback(callbackId, "false")
            return
        }
        activity.printPdfFile(callbackId, file, title)
    }

    @JavascriptInterface
    fun printHtml(callbackId: String, html: String, title: String) {
        activity.printHtmlDocument(callbackId, html, title)
    }

    @JavascriptInterface
    fun openExternal(url: String): Boolean {
        return activity.openExternalUrl(url)
    }

    @JavascriptInterface
    fun shareText(title: String, text: String): Boolean {
        return activity.shareText(title, text)
    }

    @JavascriptInterface
    fun commitSharePdf(callbackId: String, uploadId: String, fileName: String) {
        val file = activeUploads.remove(uploadId)
        if (file == null || !file.exists()) {
            activity.resolveJsCallback(
                callbackId,
                JSONObject().put("shared", false).put("error", "Upload buffer expired.").toString(),
            )
            return
        }
        activity.sharePdfFile(callbackId, file, fileName)
    }

    @JavascriptInterface
    fun speakText(callbackId: String, text: String, lang: String, rate: Double) {
        activity.speakNativeText(callbackId, text, lang, rate.toFloat(), 1.0f)
    }

    @JavascriptInterface
    fun speakTextWithPitch(callbackId: String, text: String, lang: String, rate: Double, pitch: Double) {
        activity.speakNativeText(callbackId, text, lang, rate.toFloat(), pitch.toFloat())
    }

    @JavascriptInterface
    fun stopSpeak() {
        activity.stopNativeSpeech()
    }

    @JavascriptInterface
    fun listTtsLanguages(): String {
        return activity.getAvailableTtsLangsJson()
    }

    @JavascriptInterface
    fun openTtsSettings(): Boolean {
        return activity.openAndroidTtsSettings()
    }

    @JavascriptInterface
    fun setKeepScreenOn(enabled: Boolean) {
        activity.setKeepScreenOnFlag(enabled)
    }

    @JavascriptInterface
    fun listAndroidCertificates(callbackId: String) {
        // Non-blocking: Android users can import .p12/.pfx directly in-app 100% offline.
        val payload = JSONObject()
            .put("ok", true)
            .put("certificates", JSONArray())
            .put("usbReaders", JSONArray())
        activity.resolveJsCallback(callbackId, payload.toString())
    }

    @JavascriptInterface
    fun signAndroidCertAttrs(callbackId: String) {
        val payload = JSONObject()
            .put("ok", false)
            .put(
                "error",
                "Import your .p12 / .pfx digital certificate file in Certificate Sign to sign offline on Android.",
            )
        activity.resolveJsCallback(callbackId, payload.toString())
    }
}
