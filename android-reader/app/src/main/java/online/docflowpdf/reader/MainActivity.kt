package online.docflowpdf.reader

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.print.PrintManager
import android.provider.OpenableColumns
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.view.ViewGroup
import android.widget.FrameLayout
import android.webkit.MimeTypeMap
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.FileProvider
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.InputStream
import java.util.Locale
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.Executors

class MainActivity : AppCompatActivity() {

    private data class StagedPdf(
        val token: String,
        val fileName: String,
        val uriString: String,
        val cacheFile: File,
    )

    companion object {
        private const val ASSET_HOST = "appassets.androidplatform.net"
        private const val NATIVE_PDF_PREFIX = "/__docflow_native__/pdf/"
    }

    private lateinit var webView: WebView
    private lateinit var jsBridge: DocFlowJsBridge
    private val mainHandler = Handler(Looper.getMainLooper())
    private val ioExecutor = Executors.newCachedThreadPool()

    // Binary PDF files staged in app cache & streamed via WebViewAssetLoader-style interception
    private val stagedPdfMap = ConcurrentHashMap<String, StagedPdf>()
    private val pendingOpenQueue = CopyOnWriteArrayList<StagedPdf>()
    private var pageReady = false

    // Pending ActivityResult callback state
    private var pendingPickerCallbackId: String? = null
    private var pendingSaveAsCallbackId: String? = null
    private var pendingSaveAsTempFile: File? = null
    private var fileChooserCallback: ValueCallback<Array<Uri>>? = null

    // Native Android Text-to-Speech (supports offline Google Telugu/Hindi/Tamil/English voices)
    private var tts: TextToSpeech? = null
    @Volatile
    private var ttsReady = false
    private val ttsCallbacks = ConcurrentHashMap<String, String>()
    private var activeUtteranceId: String? = null

    private lateinit var pdfPickerLauncher: ActivityResultLauncher<Intent>
    private lateinit var saveAsLauncher: ActivityResultLauncher<Intent>
    private lateinit var webFileChooserLauncher: ActivityResultLauncher<Intent>

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, true)

        registerLaunchers()
        initTextToSpeech()
        setupWebView()
        setupBackNavigation()

        handleIncomingIntent(intent, notifyLive = false)
        webView.loadUrl("https://$ASSET_HOST/index.html")
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIncomingIntent(intent, notifyLive = true)
    }

    override fun onDestroy() {
        stopNativeSpeech()
        try {
            tts?.shutdown()
        } catch (_: Exception) {
            // ignore
        }
        try {
            if (this::webView.isInitialized) {
                webView.destroy()
            }
        } catch (_: Exception) {
            // ignore
        }
        ioExecutor.shutdownNow()
        super.onDestroy()
    }

    fun getInstalledVersionName(): String {
        return try {
            val info = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                packageManager.getPackageInfo(
                    packageName,
                    android.content.pm.PackageManager.PackageInfoFlags.of(0),
                )
            } else {
                @Suppress("DEPRECATION")
                packageManager.getPackageInfo(packageName, 0)
            }
            info.versionName ?: "1.2.1"
        } catch (_: Exception) {
            "1.2.1"
        }
    }

    private fun registerLaunchers() {
        pdfPickerLauncher = registerForActivityResult(
            ActivityResultContracts.StartActivityForResult(),
        ) { result ->
            val cbId = pendingPickerCallbackId
            pendingPickerCallbackId = null
            if (cbId == null) return@registerForActivityResult

            if (result.resultCode != Activity.RESULT_OK || result.data == null) {
                resolveJsCallback(cbId, "[]")
                return@registerForActivityResult
            }

            val uris = mutableListOf<Uri>()
            val data = result.data!!
            data.clipData?.let { clip ->
                for (i in 0 until clip.itemCount) {
                    clip.getItemAt(i)?.uri?.let { uris.add(it) }
                }
            }
            if (uris.isEmpty()) {
                data.data?.let { uris.add(it) }
            }

            ioExecutor.execute {
                val arr = JSONArray()
                for (uri in uris) {
                    takePersistableReadWrite(uri)
                    stagePdfFromUri(uri)?.let { staged ->
                        arr.put(
                            JSONObject()
                                .put("token", staged.token)
                                .put("fileName", staged.fileName)
                                .put("filePath", staged.uriString),
                        )
                    }
                }
                resolveJsCallback(cbId, arr.toString())
            }
        }

        saveAsLauncher = registerForActivityResult(
            ActivityResultContracts.StartActivityForResult(),
        ) { result ->
            val cbId = pendingSaveAsCallbackId
            val tempFile = pendingSaveAsTempFile
            pendingSaveAsCallbackId = null
            pendingSaveAsTempFile = null
            if (cbId == null) {
                tempFile?.delete()
                return@registerForActivityResult
            }
            val destUri = if (result.resultCode == Activity.RESULT_OK) result.data?.data else null
            if (destUri == null || tempFile == null || !tempFile.exists()) {
                tempFile?.delete()
                resolveJsCallback(cbId, JSONObject().put("saved", false).toString())
                return@registerForActivityResult
            }

            ioExecutor.execute {
                try {
                    takePersistableReadWrite(destUri)
                    contentResolver.openOutputStream(destUri, "wt")?.use { out ->
                        FileInputStream(tempFile).use { input ->
                            input.copyTo(out)
                        }
                        out.flush()
                    } ?: throw IllegalStateException("Unable to open destination file.")

                    val outJson = JSONObject()
                        .put("saved", true)
                        .put("filePath", destUri.toString())
                    resolveJsCallback(cbId, outJson.toString())
                } catch (e: Exception) {
                    val outJson = JSONObject()
                        .put("saved", false)
                        .put("error", e.message ?: "Failed to save PDF.")
                    resolveJsCallback(cbId, outJson.toString())
                } finally {
                    try {
                        tempFile.delete()
                    } catch (_: Exception) {
                        // ignore
                    }
                }
            }
        }

        webFileChooserLauncher = registerForActivityResult(
            ActivityResultContracts.StartActivityForResult(),
        ) { result ->
            val callback = fileChooserCallback
            fileChooserCallback = null
            if (callback == null) return@registerForActivityResult

            if (result.resultCode != Activity.RESULT_OK || result.data == null) {
                callback.onReceiveValue(null)
                return@registerForActivityResult
            }

            val uris = mutableListOf<Uri>()
            val data = result.data!!
            data.clipData?.let { clip ->
                for (i in 0 until clip.itemCount) {
                    clip.getItemAt(i)?.uri?.let { uris.add(it) }
                }
            }
            if (uris.isEmpty()) {
                data.data?.let { uris.add(it) }
            }
            callback.onReceiveValue(if (uris.isEmpty()) null else uris.toTypedArray())
        }
    }

    private fun initTextToSpeech() {
        tts = TextToSpeech(applicationContext) { status ->
            ttsReady = (status == TextToSpeech.SUCCESS)
            if (ttsReady) {
                tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                    override fun onStart(utteranceId: String?) {}

                    override fun onDone(utteranceId: String?) {
                        val cbId = utteranceId?.let { ttsCallbacks.remove(it) } ?: return
                        if (activeUtteranceId == utteranceId) activeUtteranceId = null
                        resolveJsCallback(cbId, JSONObject().put("ok", true).toString())
                    }

                    @Deprecated("Deprecated in API 21")
                    override fun onError(utteranceId: String?) {
                        val cbId = utteranceId?.let { ttsCallbacks.remove(it) } ?: return
                        if (activeUtteranceId == utteranceId) activeUtteranceId = null
                        resolveJsCallback(
                            cbId,
                            JSONObject().put("ok", false).put("error", "TTS_ERROR").toString(),
                        )
                    }

                    override fun onError(utteranceId: String?, errorCode: Int) {
                        val cbId = utteranceId?.let { ttsCallbacks.remove(it) } ?: return
                        if (activeUtteranceId == utteranceId) activeUtteranceId = null
                        resolveJsCallback(
                            cbId,
                            JSONObject().put("ok", false).put("error", "TTS_ERROR_$errorCode").toString(),
                        )
                    }

                    override fun onStop(utteranceId: String?, interrupted: Boolean) {
                        val cbId = utteranceId?.let { ttsCallbacks.remove(it) } ?: return
                        if (activeUtteranceId == utteranceId) activeUtteranceId = null
                        resolveJsCallback(
                            cbId,
                            JSONObject().put("ok", false).put("error", "STOPPED").toString(),
                        )
                    }
                })
            }
        }
    }

    private fun resolveMimeType(path: String): String {
        val lower = path.lowercase(Locale.ROOT)
        return when {
            lower.endsWith(".html") || lower.endsWith(".htm") -> "text/html"
            lower.endsWith(".js") || lower.endsWith(".mjs") -> "application/javascript"
            lower.endsWith(".css") -> "text/css"
            lower.endsWith(".wasm") -> "application/wasm"
            lower.endsWith(".gz") -> "application/gzip"
            lower.endsWith(".json") -> "application/json"
            lower.endsWith(".svg") -> "image/svg+xml"
            lower.endsWith(".png") -> "image/png"
            lower.endsWith(".jpg") || lower.endsWith(".jpeg") -> "image/jpeg"
            lower.endsWith(".ico") -> "image/x-icon"
            lower.endsWith(".woff2") -> "font/woff2"
            lower.endsWith(".woff") -> "font/woff"
            lower.endsWith(".pdf") -> "application/pdf"
            else -> {
                val ext = MimeTypeMap.getFileExtensionFromUrl(lower)
                MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext) ?: "application/octet-stream"
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupWebView() {
        val container = FrameLayout(this).apply {
            setBackgroundColor(android.graphics.Color.WHITE)
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT,
            )
        }
        webView = WebView(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT,
            )
            isLongClickable = true
            isHapticFeedbackEnabled = true
        }
        container.addView(webView)
        setContentView(container)

        // Respect system status & navigation bar insets cleanly across all Android phones
        ViewCompat.setOnApplyWindowInsetsListener(container) { v, insets ->
            val sysBars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            v.setPadding(sysBars.left, sysBars.top, sysBars.right, sysBars.bottom)
            insets
        }

        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.allowFileAccess = false
        settings.allowContentAccess = true
        settings.mediaPlaybackRequiresUserGesture = false
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        settings.cacheMode = WebSettings.LOAD_DEFAULT
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true
        settings.setSupportZoom(false)
        settings.builtInZoomControls = false
        settings.displayZoomControls = false

        jsBridge = DocFlowJsBridge(this)
        webView.addJavascriptInterface(jsBridge, "__docflowAndroid")

        val assetLoader = WebViewAssetLoader.Builder()
            .setDomain(ASSET_HOST)
            .addPathHandler("/") { relPath ->
                val clean = relPath.trimStart('/').ifEmpty { "index.html" }
                if (clean.contains("..")) return@addPathHandler null
                try {
                    val assetPath = "reader/$clean"
                    val stream: InputStream = assets.open(assetPath)
                    val mime = resolveMimeType(clean)
                    val encoding = if (mime.startsWith("text/") || mime == "application/javascript" || mime == "application/json") {
                        "utf-8"
                    } else {
                        null
                    }
                    val resp = WebResourceResponse(mime, encoding, stream)
                    resp.responseHeaders = mapOf(
                        "Cross-Origin-Resource-Policy" to "same-origin",
                        "Cache-Control" to "public, max-age=31536000",
                    )
                    resp
                } catch (_: Exception) {
                    null
                }
            }
            .build()

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView?,
                request: WebResourceRequest?,
            ): WebResourceResponse? {
                val uri = request?.url ?: return null
                if (uri.host == ASSET_HOST) {
                    val path = uri.path ?: ""
                    if (path.startsWith(NATIVE_PDF_PREFIX)) {
                        val token = path.removePrefix(NATIVE_PDF_PREFIX)
                        val staged = stagedPdfMap[token]
                        if (staged != null && staged.cacheFile.exists()) {
                            return try {
                                val resp = WebResourceResponse(
                                    "application/pdf",
                                    null,
                                    FileInputStream(staged.cacheFile),
                                )
                                resp.responseHeaders = mapOf(
                                    "Cache-Control" to "no-store",
                                    "Access-Control-Allow-Origin" to "https://$ASSET_HOST",
                                )
                                resp
                            } catch (_: Exception) {
                                null
                            }
                        }
                    }
                    return assetLoader.shouldInterceptRequest(uri)
                }
                return super.shouldInterceptRequest(view, request)
            }

            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?,
            ): Boolean {
                val url = request?.url?.toString() ?: return false
                if (url.startsWith("https://$ASSET_HOST/")) {
                    return false
                }
                if (
                    url.startsWith("https://") ||
                    url.startsWith("http://") ||
                    url.startsWith("mailto:") ||
                    url.startsWith("tel:")
                ) {
                    openExternalUrl(url)
                    return true
                }
                return false
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                pageReady = true
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?,
            ): Boolean {
                fileChooserCallback?.onReceiveValue(null)
                fileChooserCallback = filePathCallback
                return try {
                    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = "*/*"
                        val acceptTypes = fileChooserParams?.acceptTypes?.filter { it.isNotBlank() }
                        if (!acceptTypes.isNullOrEmpty()) {
                            val mimeList = acceptTypes.map { ext ->
                                when {
                                    ext.contains("/") -> ext
                                    ext.equals(".pdf", ignoreCase = true) -> "application/pdf"
                                    ext.equals(".p12", ignoreCase = true) || ext.equals(".pfx", ignoreCase = true) -> "application/x-pkcs12"
                                    ext.equals(".png", ignoreCase = true) -> "image/png"
                                    ext.equals(".jpg", ignoreCase = true) || ext.equals(".jpeg", ignoreCase = true) -> "image/jpeg"
                                    else -> "*/*"
                                }
                            }.distinct()
                            if (mimeList.size == 1 && mimeList[0] != "*/*") {
                                type = mimeList[0]
                            } else if (!mimeList.contains("*/*")) {
                                putExtra(Intent.EXTRA_MIME_TYPES, mimeList.toTypedArray())
                            }
                        }
                        if (fileChooserParams?.mode == FileChooserParams.MODE_OPEN_MULTIPLE) {
                            putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                        }
                    }
                    webFileChooserLauncher.launch(intent)
                    true
                } catch (_: Exception) {
                    fileChooserCallback = null
                    false
                }
            }
        }
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    moveTaskToBack(true)
                }
            }
        })
    }

    private fun takePersistableReadWrite(uri: Uri) {
        try {
            val flags = Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
            contentResolver.takePersistableUriPermission(uri, flags)
        } catch (_: Exception) {
            try {
                contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)
            } catch (_: Exception) {
                // Non-persistable URI (e.g. WhatsApp/Gmail attachment) — fine for reading
            }
        }
    }

    private fun queryDisplayName(uri: Uri): String {
        try {
            contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
                if (cursor.moveToFirst()) {
                    val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    if (idx >= 0) {
                        val name = cursor.getString(idx)
                        if (!name.isNullOrBlank()) return name
                    }
                }
            }
        } catch (_: Exception) {
            // fallback below
        }
        val lastSeg = uri.lastPathSegment?.substringAfterLast('/')?.trim()
        return if (!lastSeg.isNullOrBlank()) {
            if (lastSeg.endsWith(".pdf", ignoreCase = true)) lastSeg else "$lastSeg.pdf"
        } else {
            "Document.pdf"
        }
    }

    private fun stagePdfFromUri(uri: Uri): StagedPdf? {
        return try {
            val token = UUID.randomUUID().toString()
            val dir = File(cacheDir, "docflow_staged_pdfs").apply { mkdirs() }
            val outFile = File(dir, "$token.pdf")
            contentResolver.openInputStream(uri)?.use { input ->
                FileOutputStream(outFile).use { output ->
                    input.copyTo(output)
                }
            } ?: return null
            if (!outFile.exists() || outFile.length() == 0L) {
                outFile.delete()
                return null
            }
            val fileName = queryDisplayName(uri)
            val staged = StagedPdf(token, fileName, uri.toString(), outFile)
            stagedPdfMap[token] = staged
            staged
        } catch (_: Exception) {
            null
        }
    }

    private fun handleIncomingIntent(intent: Intent?, notifyLive: Boolean) {
        if (intent == null) return
        val uris = mutableListOf<Uri>()
        when (intent.action) {
            Intent.ACTION_VIEW -> {
                intent.data?.let { uris.add(it) }
            }
            Intent.ACTION_SEND -> {
                val streamUri = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java)
                } else {
                    @Suppress("DEPRECATION")
                    intent.getParcelableExtra(Intent.EXTRA_STREAM)
                }
                streamUri?.let { uris.add(it) }
            }
            Intent.ACTION_SEND_MULTIPLE -> {
                val list = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM, Uri::class.java)
                } else {
                    @Suppress("DEPRECATION")
                    intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM)
                }
                if (list != null) uris.addAll(list)
            }
        }
        if (uris.isEmpty()) return

        ioExecutor.execute {
            for (uri in uris) {
                takePersistableReadWrite(uri)
                val staged = stagePdfFromUri(uri) ?: continue
                if (notifyLive && pageReady) {
                    val payload = JSONObject()
                        .put("token", staged.token)
                        .put("fileName", staged.fileName)
                        .put("filePath", staged.uriString)
                        .toString()
                    dispatchJsEvent("__docflowOnAndroidOpenPdf", payload)
                } else {
                    pendingOpenQueue.add(staged)
                }
            }
        }
    }

    fun consumePendingPdfsJson(): String {
        val items = ArrayList<StagedPdf>(pendingOpenQueue)
        pendingOpenQueue.clear()
        val arr = JSONArray()
        for (staged in items) {
            arr.put(
                JSONObject()
                    .put("token", staged.token)
                    .put("fileName", staged.fileName)
                    .put("filePath", staged.uriString),
            )
        }
        return arr.toString()
    }

    fun launchNativePdfPicker(callbackId: String) {
        mainHandler.post {
            pendingPickerCallbackId = callbackId
            try {
                val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "application/pdf"
                    putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                    addFlags(
                        Intent.FLAG_GRANT_READ_URI_PERMISSION or
                            Intent.FLAG_GRANT_WRITE_URI_PERMISSION or
                            Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION,
                    )
                }
                pdfPickerLauncher.launch(intent)
            } catch (_: Exception) {
                pendingPickerCallbackId = null
                resolveJsCallback(callbackId, "[]")
            }
        }
    }

    fun saveFileDirectToUri(callbackId: String, tempFile: File, uriString: String) {
        ioExecutor.execute {
            try {
                val uri = Uri.parse(uriString)
                contentResolver.openOutputStream(uri, "wt")?.use { out ->
                    FileInputStream(tempFile).use { input ->
                        input.copyTo(out)
                    }
                    out.flush()
                } ?: throw IllegalStateException("File URI is read-only.")
                resolveJsCallback(
                    callbackId,
                    JSONObject().put("saved", true).put("filePath", uriString).toString(),
                )
            } catch (e: Exception) {
                resolveJsCallback(
                    callbackId,
                    JSONObject()
                        .put("saved", false)
                        .put("error", e.message ?: "Direct save unavailable; use Save As.")
                        .toString(),
                )
            } finally {
                try {
                    tempFile.delete()
                } catch (_: Exception) {
                    // ignore
                }
            }
        }
    }

    fun launchNativeSaveAs(callbackId: String, tempFile: File, suggestedFileName: String) {
        mainHandler.post {
            pendingSaveAsCallbackId = callbackId
            pendingSaveAsTempFile = tempFile
            try {
                val safeName = if (suggestedFileName.endsWith(".pdf", ignoreCase = true)) {
                    suggestedFileName
                } else {
                    "$suggestedFileName.pdf"
                }
                val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "application/pdf"
                    putExtra(Intent.EXTRA_TITLE, safeName)
                }
                saveAsLauncher.launch(intent)
            } catch (e: Exception) {
                pendingSaveAsCallbackId = null
                pendingSaveAsTempFile = null
                tempFile.delete()
                resolveJsCallback(
                    callbackId,
                    JSONObject().put("saved", false).put("error", e.message ?: "Unable to open Save dialog.").toString(),
                )
            }
        }
    }

    fun printPdfFile(callbackId: String, pdfFile: File, title: String) {
        mainHandler.post {
            try {
                val printManager = getSystemService(Context.PRINT_SERVICE) as? PrintManager
                if (printManager == null) {
                    pdfFile.delete()
                    resolveJsCallback(callbackId, "false")
                    return@post
                }
                val jobName = title.ifBlank { "123PDFWORLD PDF Document" }
                printManager.print(jobName, LocalPdfPrintAdapter(pdfFile, jobName), null)
                resolveJsCallback(callbackId, "true")
            } catch (_: Exception) {
                pdfFile.delete()
                resolveJsCallback(callbackId, "false")
            }
        }
    }

    fun printHtmlDocument(callbackId: String, html: String, title: String) {
        mainHandler.post {
            try {
                val printWebView = WebView(this)
                printWebView.webViewClient = object : WebViewClient() {
                    override fun onPageFinished(view: WebView?, url: String?) {
                        val printManager = getSystemService(Context.PRINT_SERVICE) as? PrintManager
                        if (printManager != null && view != null) {
                            val jobName = title.ifBlank { "123PDFWORLD PDF Document" }
                            val adapter = view.createPrintDocumentAdapter(jobName)
                            printManager.print(jobName, adapter, null)
                            resolveJsCallback(callbackId, "true")
                        } else {
                            resolveJsCallback(callbackId, "false")
                        }
                    }
                }
                printWebView.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null)
            } catch (_: Exception) {
                resolveJsCallback(callbackId, "false")
            }
        }
    }

    fun openExternalUrl(url: String): Boolean {
        return try {
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            startActivity(intent)
            true
        } catch (_: Exception) {
            false
        }
    }

    fun shareText(title: String, text: String): Boolean {
        return try {
            val shareIntent = Intent(Intent.ACTION_SEND).apply {
                type = "text/plain"
                putExtra(Intent.EXTRA_SUBJECT, title.ifBlank { "123PDFWORLD Reader" })
                putExtra(Intent.EXTRA_TEXT, text)
            }
            mainHandler.post {
                try {
                    startActivity(Intent.createChooser(shareIntent, title.ifBlank { "Share" }))
                } catch (_: Exception) {
                    // ignore
                }
            }
            true
        } catch (_: Exception) {
            false
        }
    }

    fun sharePdfFile(callbackId: String, tempFile: File, fileName: String) {
        ioExecutor.execute {
            try {
                val safeBase = fileName
                    .replace(Regex("[<>:\"/\\\\|?*\\x00-\\x1F]+"), "_")
                    .trim()
                    .ifBlank { "Document.pdf" }
                val safeName = if (safeBase.endsWith(".pdf", ignoreCase = true)) safeBase else "$safeBase.pdf"

                val shareDir = File(cacheDir, "docflow_shared_pdfs").apply { mkdirs() }
                // Clean up older cached share files (>1 hour old)
                val cutoff = System.currentTimeMillis() - 60 * 60 * 1000L
                shareDir.listFiles()?.forEach { old ->
                    if (old.lastModified() < cutoff) {
                        try {
                            old.delete()
                        } catch (_: Exception) {
                            // ignore
                        }
                    }
                }

                val targetFile = File(shareDir, safeName)
                FileInputStream(tempFile).use { input ->
                    FileOutputStream(targetFile).use { output ->
                        input.copyTo(output)
                        output.flush()
                    }
                }
                try {
                    tempFile.delete()
                } catch (_: Exception) {
                    // ignore
                }

                val contentUri = FileProvider.getUriForFile(
                    this,
                    "$packageName.fileprovider",
                    targetFile,
                )
                val shareIntent = Intent(Intent.ACTION_SEND).apply {
                    type = "application/pdf"
                    putExtra(Intent.EXTRA_STREAM, contentUri)
                    putExtra(Intent.EXTRA_SUBJECT, safeName)
                    putExtra(Intent.EXTRA_TITLE, safeName)
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }

                mainHandler.post {
                    try {
                        startActivity(Intent.createChooser(shareIntent, "Share $safeName"))
                        resolveJsCallback(callbackId, JSONObject().put("shared", true).toString())
                    } catch (e: Exception) {
                        resolveJsCallback(
                            callbackId,
                            JSONObject()
                                .put("shared", false)
                                .put("error", e.message ?: "Unable to open Android share sheet.")
                                .toString(),
                        )
                    }
                }
            } catch (e: Exception) {
                try {
                    tempFile.delete()
                } catch (_: Exception) {
                    // ignore
                }
                resolveJsCallback(
                    callbackId,
                    JSONObject()
                        .put("shared", false)
                        .put("error", e.message ?: "Failed to prepare PDF for sharing.")
                        .toString(),
                )
            }
        }
    }

    fun speakNativeText(callbackId: String, text: String, lang: String, rate: Float) {
        val clean = text.trim()
        if (clean.isEmpty()) {
            resolveJsCallback(callbackId, JSONObject().put("ok", true).toString())
            return
        }
        val engine = tts
        if (!ttsReady || engine == null) {
            resolveJsCallback(
                callbackId,
                JSONObject().put("ok", false).put("error", "NO_OS_VOICE").toString(),
            )
            return
        }

        mainHandler.post {
            try {
                val normalizedTag = lang.replace('_', '-')
                val primaryLocale = Locale.forLanguageTag(normalizedTag)
                val fallbackTag = when (normalizedTag.lowercase(Locale.ROOT).substringBefore('-')) {
                    "sa", "mai", "doi", "brx", "sat", "kok" -> "hi-IN"
                    "ks", "sd" -> "ur-IN"
                    "mni", "as" -> "bn-IN"
                    else -> null
                }
                val chosenLocale = when {
                    engine.isLanguageAvailable(primaryLocale) >= TextToSpeech.LANG_AVAILABLE -> primaryLocale
                    fallbackTag != null && engine.isLanguageAvailable(Locale.forLanguageTag(fallbackTag)) >= TextToSpeech.LANG_AVAILABLE ->
                        Locale.forLanguageTag(fallbackTag)
                    else -> null
                }
                if (chosenLocale == null) {
                    resolveJsCallback(
                        callbackId,
                        JSONObject().put("ok", false).put("error", "NO_OS_VOICE").toString(),
                    )
                    return@post
                }
                engine.language = chosenLocale
                val clampedRate = rate.coerceIn(0.5f, 2.0f)
                engine.setSpeechRate(clampedRate)
                engine.setPitch(1.0f)

                val uttId = UUID.randomUUID().toString()
                activeUtteranceId = uttId
                ttsCallbacks[uttId] = callbackId

                val params = Bundle()
                val res = engine.speak(clean, TextToSpeech.QUEUE_FLUSH, params, uttId)
                if (res != TextToSpeech.SUCCESS) {
                    ttsCallbacks.remove(uttId)
                    activeUtteranceId = null
                    resolveJsCallback(
                        callbackId,
                        JSONObject().put("ok", false).put("error", "NO_OS_VOICE").toString(),
                    )
                }
            } catch (_: Exception) {
                resolveJsCallback(
                    callbackId,
                    JSONObject().put("ok", false).put("error", "NO_OS_VOICE").toString(),
                )
            }
        }
    }

    fun stopNativeSpeech() {
        mainHandler.post {
            try {
                tts?.stop()
            } catch (_: Exception) {
                // ignore
            }
            val pending = ArrayList(ttsCallbacks.entries)
            ttsCallbacks.clear()
            activeUtteranceId = null
            for ((_, cbId) in pending) {
                resolveJsCallback(
                    cbId,
                    JSONObject().put("ok", false).put("error", "STOPPED").toString(),
                )
            }
        }
    }

    fun resolveJsCallback(callbackId: String, jsonLiteral: String) {
        val escapedId = JSONObject.quote(callbackId)
        val script = "window.__docflowAndroidResolve && window.__docflowAndroidResolve($escapedId, $jsonLiteral);"
        mainHandler.post {
            webView.evaluateJavascript(script, null)
        }
    }

    private fun dispatchJsEvent(fnName: String, jsonLiteral: String) {
        val script = "window.$fnName && window.$fnName($jsonLiteral);"
        mainHandler.post {
            webView.evaluateJavascript(script, null)
        }
    }
}
