package com.pdfworld.reader

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.print.PrintManager
import android.provider.OpenableColumns
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.speech.tts.Voice
import android.view.ViewGroup
import android.view.WindowManager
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
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewAssetLoader
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream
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
        private const val GOOGLE_TTS_PACKAGE = "com.google.android.tts"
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

    // Native Android Text-to-Speech: prefers Google Speech Services (full Indian & World voice coverage)
    // with automatic fallback to the device's default OEM TTS engine if needed.
    private var tts: TextToSpeech? = null
    private var fallbackTts: TextToSpeech? = null
    private var primaryTtsPackage: String = ""
    @Volatile
    private var ttsReady = false
    @Volatile
    private var fallbackTtsReady = false
    @Volatile
    private var ttsInitFailed = false
    private val ttsReadyWaiters = CopyOnWriteArrayList<() -> Unit>()
    private val ttsCallbacks = ConcurrentHashMap<String, String>()
    private val ttsWatchdogs = ConcurrentHashMap<String, Runnable>()
    private var activeUtteranceId: String? = null
    private var audioFocusRequest: AudioFocusRequest? = null

    private lateinit var pdfPickerLauncher: ActivityResultLauncher<Intent>
    private lateinit var saveAsLauncher: ActivityResultLauncher<Intent>
    private lateinit var webFileChooserLauncher: ActivityResultLauncher<Intent>

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Android 15/16 (API 35-36) enforces edge-to-edge; apply explicit system-bar, cutout, and IME insets below.
        WindowCompat.setDecorFitsSystemWindows(window, false)
        WindowInsetsControllerCompat(window, window.decorView).apply {
            isAppearanceLightStatusBars = true
            isAppearanceLightNavigationBars = true
        }

        cleanupStaleCacheFiles()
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
        abandonTtsAudioFocus()
        setKeepScreenOnFlag(false)
        try {
            tts?.shutdown()
        } catch (_: Exception) {
            // ignore
        }
        try {
            fallbackTts?.shutdown()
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

    private fun cleanupStaleCacheFiles() {
        ioExecutor.execute {
            val cutoffMs = System.currentTimeMillis() - 12L * 60L * 60L * 1000L
            for (folderName in listOf("staged_pdfs", "share_pdfs", "docflow_uploads", "print_pdfs")) {
                try {
                    val dir = File(cacheDir, folderName)
                    if (!dir.exists() || !dir.isDirectory) continue
                    dir.listFiles()?.forEach { f ->
                        if (f.isFile && f.lastModified() < cutoffMs) {
                            f.delete()
                        }
                    }
                } catch (_: Exception) {
                    // ignore cleanup errors
                }
            }
        }
    }

    private fun isDeviceOnline(): Boolean {
        return try {
            val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager ?: return false
            val net = cm.activeNetwork ?: return false
            val caps = cm.getNetworkCapabilities(net) ?: return false
            caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) &&
                caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
        } catch (_: Exception) {
            false
        }
    }

    private fun isPackageInstalled(pkg: String): Boolean {
        return try {
            packageManager.getPackageInfo(pkg, 0)
            true
        } catch (_: Exception) {
            false
        }
    }

    private fun requestTtsAudioFocus() {
        try {
            val am = getSystemService(Context.AUDIO_SERVICE) as? AudioManager ?: return
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val attrs = AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build()
                val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                    .setAudioAttributes(attrs)
                    .setAcceptsDelayedFocusGain(false)
                    .build()
                audioFocusRequest = req
                am.requestAudioFocus(req)
            } else {
                @Suppress("DEPRECATION")
                am.requestAudioFocus(
                    null,
                    AudioManager.STREAM_MUSIC,
                    AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK,
                )
            }
        } catch (_: Exception) {
            // ignore audio focus errors
        }
    }

    private fun abandonTtsAudioFocus() {
        try {
            val am = getSystemService(Context.AUDIO_SERVICE) as? AudioManager ?: return
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                audioFocusRequest?.let { am.abandonAudioFocusRequest(it) }
                audioFocusRequest = null
            } else {
                @Suppress("DEPRECATION")
                am.abandonAudioFocus(null)
            }
        } catch (_: Exception) {
            // ignore
        }
    }

    fun setKeepScreenOnFlag(enabled: Boolean) {
        mainHandler.post {
            try {
                if (enabled) {
                    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                } else {
                    window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                }
            } catch (_: Exception) {
                // ignore
            }
        }
    }

    fun openAndroidTtsSettings(): Boolean {
        return try {
            val installIntent = Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            if (installIntent.resolveActivity(packageManager) != null) {
                startActivity(installIntent)
                return true
            }
            val settingsIntent = Intent("com.android.settings.TTS_SETTINGS").apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            startActivity(settingsIntent)
            true
        } catch (_: Exception) {
            try {
                val fallback = Intent(android.provider.Settings.ACTION_ACCESSIBILITY_SETTINGS).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                startActivity(fallback)
                true
            } catch (_: Exception) {
                false
            }
        }
    }

    fun getAvailableTtsLangsJson(): String {
        val langs = LinkedHashSet<String>()
        for (engine in listOfNotNull(tts.takeIf { ttsReady }, fallbackTts.takeIf { fallbackTtsReady })) {
            try {
                engine.voices?.forEach { v ->
                    val features = v.features ?: emptySet()
                    val notInstalled = features.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)
                    if (!notInstalled && (!v.isNetworkConnectionRequired || isDeviceOnline())) {
                        val tag = v.locale?.toLanguageTag()
                        if (!tag.isNullOrBlank()) langs.add(tag)
                    }
                }
            } catch (_: Exception) {
                // ignore
            }
        }
        val arr = JSONArray()
        langs.forEach { arr.put(it) }
        return JSONObject()
            .put("engine", primaryTtsPackage.ifEmpty { "system" })
            .put("languages", arr)
            .toString()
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
            info.versionName ?: "1.2.7"
        } catch (_: Exception) {
            "1.2.7"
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

    private fun finishTtsUtterance(utteranceId: String?, jsonResult: String) {
        if (utteranceId == null) return
        ttsWatchdogs.remove(utteranceId)?.let { mainHandler.removeCallbacks(it) }
        val cbId = ttsCallbacks.remove(utteranceId) ?: return
        if (activeUtteranceId == utteranceId) activeUtteranceId = null
        resolveJsCallback(cbId, jsonResult)
    }

    private fun flushAllPendingTtsCallbacks(errorCode: String) {
        val pendingWatchdogs = ArrayList(ttsWatchdogs.values)
        ttsWatchdogs.clear()
        for (r in pendingWatchdogs) {
            mainHandler.removeCallbacks(r)
        }
        val pending = ArrayList(ttsCallbacks.entries)
        ttsCallbacks.clear()
        activeUtteranceId = null
        for ((_, cbId) in pending) {
            resolveJsCallback(
                cbId,
                JSONObject().put("ok", false).put("error", errorCode).toString(),
            )
        }
    }

    private fun configureTtsEngine(engine: TextToSpeech) {
        try {
            val attrs = AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build()
            engine.setAudioAttributes(attrs)
        } catch (_: Exception) {
            // ignore on older OEM engines
        }
        engine.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(utteranceId: String?) {}

            override fun onDone(utteranceId: String?) {
                finishTtsUtterance(utteranceId, JSONObject().put("ok", true).toString())
            }

            @Deprecated("Deprecated in API 21")
            override fun onError(utteranceId: String?) {
                finishTtsUtterance(
                    utteranceId,
                    JSONObject().put("ok", false).put("error", "TTS_ERROR").toString(),
                )
            }

            override fun onError(utteranceId: String?, errorCode: Int) {
                finishTtsUtterance(
                    utteranceId,
                    JSONObject().put("ok", false).put("error", "TTS_ERROR_$errorCode").toString(),
                )
            }

            override fun onStop(utteranceId: String?, interrupted: Boolean) {
                finishTtsUtterance(
                    utteranceId,
                    JSONObject().put("ok", false).put("error", "STOPPED").toString(),
                )
            }
        })
    }

    private fun initTextToSpeech() {
        ttsReady = false
        fallbackTtsReady = false
        ttsInitFailed = false
        try {
            tts?.shutdown()
        } catch (_: Exception) {
            // ignore
        }
        try {
            fallbackTts?.shutdown()
        } catch (_: Exception) {
            // ignore
        }

        val hasGoogleTts = isPackageInstalled(GOOGLE_TTS_PACKAGE)
        val onPrimaryInit = TextToSpeech.OnInitListener { status ->
            val ok = (status == TextToSpeech.SUCCESS)
            if (ok) {
                tts?.let { configureTtsEngine(it) }
                ttsReady = true
                ttsInitFailed = false
            } else if (hasGoogleTts && primaryTtsPackage == GOOGLE_TTS_PACKAGE) {
                // Google TTS failed to bind — fall back immediately to system default engine
                primaryTtsPackage = ""
                tts = TextToSpeech(applicationContext) { fallbackStatus ->
                    ttsReady = (fallbackStatus == TextToSpeech.SUCCESS)
                    ttsInitFailed = !ttsReady
                    if (ttsReady) tts?.let { configureTtsEngine(it) }
                    val waiters = ArrayList(ttsReadyWaiters)
                    ttsReadyWaiters.clear()
                    for (w in waiters) mainHandler.post(w)
                }
                return@OnInitListener
            } else {
                ttsReady = false
                ttsInitFailed = true
            }
            val waiters = ArrayList(ttsReadyWaiters)
            ttsReadyWaiters.clear()
            for (w in waiters) {
                mainHandler.post(w)
            }
        }

        if (hasGoogleTts) {
            primaryTtsPackage = GOOGLE_TTS_PACKAGE
            tts = TextToSpeech(applicationContext, onPrimaryInit, GOOGLE_TTS_PACKAGE)
            // Also keep system default TTS ready as secondary fallback (e.g., if user installed a custom OEM Indian voice)
            fallbackTts = TextToSpeech(applicationContext) { fbStatus ->
                fallbackTtsReady = (fbStatus == TextToSpeech.SUCCESS)
                if (fallbackTtsReady) {
                    fallbackTts?.let { configureTtsEngine(it) }
                }
            }
        } else {
            primaryTtsPackage = ""
            tts = TextToSpeech(applicationContext, onPrimaryInit)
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
            lower.endsWith(".ttf") -> "font/ttf"
            lower.endsWith(".otf") -> "font/otf"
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
            isFocusable = true
            isFocusableInTouchMode = true
            isLongClickable = true
            isHapticFeedbackEnabled = true
        }
        container.addView(webView)
        setContentView(container)
        webView.requestFocus()

        // Respect system status/navigation bars, display cutouts, AND soft keyboard (IME) insets
        // on Android 11-16 (API 30-36) so toolbars and fillable PDF text boxes never clip.
        ViewCompat.setOnApplyWindowInsetsListener(container) { v, insets ->
            val sysBars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout(),
            )
            val ime = insets.getInsets(WindowInsetsCompat.Type.ime())
            val bottomInset = maxOf(sysBars.bottom, ime.bottom)
            v.setPadding(sysBars.left, sysBars.top, sysBars.right, bottomInset)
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
                        "Access-Control-Allow-Origin" to "https://$ASSET_HOST",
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
                        ?: WebResourceResponse(
                            "text/plain",
                            "utf-8",
                            404,
                            "Not Found",
                            mapOf(
                                "Access-Control-Allow-Origin" to "https://$ASSET_HOST",
                                "Cache-Control" to "no-store",
                            ),
                            ByteArrayInputStream(ByteArray(0)),
                        )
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
                    url.startsWith("tel:") ||
                    url.startsWith("upi://") ||
                    url.startsWith("tez://") ||
                    url.startsWith("phonepe://") ||
                    url.startsWith("paytmmp://") ||
                    url.startsWith("bhim://")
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
                if (this@MainActivity::webView.isInitialized && pageReady) {
                    webView.evaluateJavascript(
                        "(function(){ try { return (typeof window.__docflowHandleAndroidBack === 'function' && window.__docflowHandleAndroidBack()) ? 'handled' : 'exit'; } catch(e) { return 'exit'; } })();",
                    ) { result ->
                        val cleaned = (result ?: "").trim().trim('"')
                        if (cleaned != "handled") {
                            if (webView.canGoBack()) {
                                webView.goBack()
                            } else {
                                moveTaskToBack(true)
                            }
                        }
                    }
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

    private fun resolveBestTtsTarget(engine: TextToSpeech, lang: String): Pair<Locale?, Voice?> {
        val normalizedTag = lang.replace('_', '-').trim()
        val shortCode = normalizedTag.lowercase(Locale.ROOT).substringBefore('-')
        val scriptFallback = when (shortCode) {
            "sa", "mai", "doi", "brx", "sat", "kok" -> "hi-IN"
            "ks", "sd" -> "ur-IN"
            "mni", "as" -> "bn-IN"
            else -> null
        }

        // Build matching language codes (including ISO-639-2 / regional aliases used by OEM engines)
        val matchLangCodes = LinkedHashSet<String>()
        if (shortCode.isNotEmpty()) matchLangCodes.add(shortCode)
        when (shortCode) {
            "or" -> matchLangCodes.add("ori")
            "pa" -> matchLangCodes.add("pan")
            "zh" -> matchLangCodes.add("cmn")
            "nb" -> matchLangCodes.add("no")
            "he" -> matchLangCodes.add("iw")
            "id" -> matchLangCodes.add("in")
        }
        if (scriptFallback != null) {
            matchLangCodes.add(scriptFallback.substringBefore('-').lowercase(Locale.ROOT))
        }

        // 1. Inspect explicit Voice objects first (unlocks Google Speech Services local & network neural voices
        //    for Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Urdu, World languages
        //    even when isLanguageAvailable() returns LANG_MISSING_DATA for an undownloaded offline variant!)
        val online = isDeviceOnline()
        val desiredRegion = normalizedTag.substringAfter('-', "").uppercase(Locale.ROOT)
        try {
            val allVoices = engine.voices
            if (!allVoices.isNullOrEmpty()) {
                var bestVoice: Voice? = null
                var bestScore = Int.MIN_VALUE
                for (v in allVoices) {
                    val vLocale = v.locale ?: continue
                    val vLang = vLocale.language.lowercase(Locale.ROOT)
                    if (!matchLangCodes.contains(vLang)) continue
                    val features = v.features ?: emptySet()
                    val notInstalled = features.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)
                    if (notInstalled) continue
                    if (v.isNetworkConnectionRequired && !online) continue

                    var score = 0
                    if (vLang == shortCode) score += 80 else score += 20
                    if (!v.isNetworkConnectionRequired) score += 160 else score += 110
                    if (desiredRegion.isNotEmpty() && vLocale.country.equals(desiredRegion, ignoreCase = true)) {
                        score += 40
                    } else if (vLocale.country.equals("IN", ignoreCase = true)) {
                        score += 20
                    }
                    if (v.quality >= Voice.QUALITY_HIGH) score += 30
                    else if (v.quality >= Voice.QUALITY_NORMAL) score += 15
                    if (v.name.contains("local", ignoreCase = true)) score += 10
                    if (score > bestScore) {
                        bestScore = score
                        bestVoice = v
                    }
                }
                if (bestVoice != null) {
                    return Pair(bestVoice.locale, bestVoice)
                }
            }
        } catch (_: Exception) {
            // fall through to isLanguageAvailable check
        }

        // 2. Fallback to standard Locale availability check
        val candidates = mutableListOf<Locale>()
        if (normalizedTag.isNotEmpty()) {
            candidates.add(Locale.forLanguageTag(normalizedTag))
        }
        if (shortCode.isNotEmpty()) {
            candidates.add(Locale.forLanguageTag(shortCode))
            candidates.add(Locale(shortCode))
        }
        if (scriptFallback != null) {
            candidates.add(Locale.forLanguageTag(scriptFallback))
            candidates.add(Locale(scriptFallback.substringBefore('-')))
        }
        if (shortCode == "en" || shortCode.isEmpty()) {
            candidates.add(Locale("en", "IN"))
            candidates.add(Locale.US)
            candidates.add(Locale.UK)
            candidates.add(Locale.ENGLISH)
            candidates.add(Locale.getDefault())
        }
        for (loc in candidates) {
            try {
                if (engine.isLanguageAvailable(loc) >= TextToSpeech.LANG_AVAILABLE) {
                    return Pair(loc, null)
                }
            } catch (_: Exception) {
                // try next candidate
            }
        }
        return Pair(null, null)
    }

    fun speakNativeText(callbackId: String, text: String, lang: String, rate: Float, pitch: Float = 1.0f) {
        val clean = text.trim()
        if (clean.isEmpty()) {
            resolveJsCallback(callbackId, JSONObject().put("ok", true).toString())
            return
        }

        mainHandler.post {
            if (!ttsReady && !ttsInitFailed) {
                if (tts == null) initTextToSpeech()
                var resumed = false
                val runAfterInit = {
                    if (!resumed) {
                        resumed = true
                        executeSpeakOnMain(callbackId, clean, lang, rate, pitch)
                    }
                }
                ttsReadyWaiters.add(runAfterInit)
                mainHandler.postDelayed({
                    if (!resumed) {
                        ttsReadyWaiters.remove(runAfterInit)
                        resumed = true
                        executeSpeakOnMain(callbackId, clean, lang, rate, pitch)
                    }
                }, 2500L)
                return@post
            }
            executeSpeakOnMain(callbackId, clean, lang, rate, pitch)
        }
    }

    private fun executeSpeakOnMain(callbackId: String, clean: String, lang: String, rate: Float, pitch: Float) {
        val primaryEngine = tts.takeIf { ttsReady }
        val secondaryEngine = fallbackTts.takeIf { fallbackTtsReady }
        if (primaryEngine == null && secondaryEngine == null) {
            resolveJsCallback(
                callbackId,
                JSONObject().put("ok", false).put("error", "TTS_NOT_READY").toString(),
            )
            return
        }

        try {
            // Cleanly flush any earlier uncompleted utterance callbacks so switching modes never hangs
            flushAllPendingTtsCallbacks("STOPPED")

            var chosenEngine: TextToSpeech? = null
            var chosenLocale: Locale? = null
            var chosenVoice: Voice? = null

            if (primaryEngine != null) {
                val (loc, voice) = resolveBestTtsTarget(primaryEngine, lang)
                if (loc != null || voice != null) {
                    chosenEngine = primaryEngine
                    chosenLocale = loc
                    chosenVoice = voice
                }
            }
            if (chosenEngine == null && secondaryEngine != null) {
                val (loc, voice) = resolveBestTtsTarget(secondaryEngine, lang)
                if (loc != null || voice != null) {
                    chosenEngine = secondaryEngine
                    chosenLocale = loc
                    chosenVoice = voice
                }
            }

            val engine = chosenEngine
            if (engine == null) {
                resolveJsCallback(
                    callbackId,
                    JSONObject().put("ok", false).put("error", "NO_OS_VOICE").toString(),
                )
                return
            }

            // Stop the other engine if it was speaking previously
            if (engine === primaryEngine) {
                try { secondaryEngine?.stop() } catch (_: Exception) {}
            } else {
                try { primaryEngine?.stop() } catch (_: Exception) {}
            }

            if (chosenLocale != null) {
                engine.language = chosenLocale
            }
            if (chosenVoice != null) {
                try {
                    engine.voice = chosenVoice
                } catch (_: Exception) {
                    // keep engine.language fallback
                }
            }
            val clampedRate = rate.coerceIn(0.5f, 2.0f)
            val clampedPitch = pitch.coerceIn(0.65f, 1.5f)
            engine.setSpeechRate(clampedRate)
            engine.setPitch(clampedPitch)

            requestTtsAudioFocus()

            val uttId = UUID.randomUUID().toString()
            activeUtteranceId = uttId
            ttsCallbacks[uttId] = callbackId

            // Safety watchdog: if an OEM TTS engine silently drops onDone/onError, auto-advance instead of sticking forever
            val maxWaitMs = (clean.length * 145.0 / clampedRate.toDouble()).toLong().coerceIn(14_000L, 60_000L)
            val watchdog = Runnable {
                if (ttsCallbacks.containsKey(uttId)) {
                    try {
                        engine.stop()
                    } catch (_: Exception) {
                        // ignore
                    }
                    finishTtsUtterance(uttId, JSONObject().put("ok", true).toString())
                }
            }
            ttsWatchdogs[uttId] = watchdog
            mainHandler.postDelayed(watchdog, maxWaitMs)

            val params = Bundle().apply {
                putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, 1.0f)
                putInt(TextToSpeech.Engine.KEY_PARAM_STREAM, AudioManager.STREAM_MUSIC)
            }
            val res = engine.speak(clean, TextToSpeech.QUEUE_FLUSH, params, uttId)
            if (res != TextToSpeech.SUCCESS) {
                finishTtsUtterance(
                    uttId,
                    JSONObject().put("ok", false).put("error", "TTS_SPEAK_FAILED").toString(),
                )
            }
        } catch (_: Exception) {
            resolveJsCallback(
                callbackId,
                JSONObject().put("ok", false).put("error", "TTS_EXCEPTION").toString(),
            )
        }
    }

    fun stopNativeSpeech() {
        mainHandler.post {
            try {
                tts?.stop()
            } catch (_: Exception) {
                // ignore
            }
            try {
                fallbackTts?.stop()
            } catch (_: Exception) {
                // ignore
            }
            abandonTtsAudioFocus()
            flushAllPendingTtsCallbacks("STOPPED")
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
