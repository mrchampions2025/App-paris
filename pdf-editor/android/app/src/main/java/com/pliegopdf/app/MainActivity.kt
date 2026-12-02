package com.pliegopdf.app

import android.annotation.SuppressLint
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.provider.MediaStore
import android.provider.OpenableColumns
import android.security.KeyChain
import android.util.Base64
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.FileProvider
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.updatePadding
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.io.OutputStream
import java.security.Signature
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors

/**
 * Carcasa nativa de Pliego PDF.
 *
 * Toda la interfaz y la lógica de edición viven en la app web empaquetada en
 * assets (ver ../web). Esta actividad solo aporta lo que un WebView no puede
 * hacer por sí mismo:
 *  - servir los assets desde un origen https seguro, sin red;
 *  - selector de archivos y cámara para los <input type="file">;
 *  - recibir PDF/imágenes de otras apps ("Abrir con", "Compartir");
 *  - guardar, compartir e imprimir el PDF resultante;
 *  - firmar con un certificado instalado en el sistema (almacén KeyChain).
 */
class MainActivity : ComponentActivity() {

    companion object {
        /** Dominio reservado por Google para contenido local de apps: nunca resuelve a un servidor real. */
        const val HOST = "appassets.androidplatform.net"
        const val START_URL = "https://$HOST/index.html"
        private const val INCOMING_PREFIX = "/__incoming/"

        private val MIME_TYPES = mapOf(
            "html" to "text/html", "js" to "text/javascript", "mjs" to "text/javascript",
            "css" to "text/css", "json" to "application/json", "wasm" to "application/wasm",
            "svg" to "image/svg+xml", "png" to "image/png", "jpg" to "image/jpeg",
            "jpeg" to "image/jpeg", "webp" to "image/webp", "ico" to "image/x-icon",
            "ttf" to "font/ttf", "otf" to "font/otf", "woff" to "font/woff", "woff2" to "font/woff2",
            "pdf" to "application/pdf", "txt" to "text/plain", "map" to "application/json",
            "icc" to "application/vnd.iccprofile",
        )
        private val TEXT_TYPES = setOf("html", "js", "mjs", "css", "json", "svg", "txt", "map")
    }

    private class IncomingFile(val uri: Uri, val name: String, val mime: String)
    private class ExportSession(val file: File, val mime: String, val stream: OutputStream)

    private lateinit var root: FrameLayout
    private lateinit var webView: WebView
    private val io = Executors.newSingleThreadExecutor()

    private val incoming = ConcurrentHashMap<String, IncomingFile>()
    private val exports = ConcurrentHashMap<String, ExportSession>()

    /** Archivos recibidos por intent que la página todavía no ha recogido. */
    private val pendingOpen = ArrayList<JSONObject>()
    private var pageReady = false

    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var cameraUri: Uri? = null
    private var pendingSave: ExportSession? = null

    private val chooserLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            val callback = fileCallback
            fileCallback = null
            val uris = ArrayList<Uri>()
            if (result.resultCode == Activity.RESULT_OK) {
                val data = result.data
                val clip = data?.clipData
                if (clip != null) {
                    for (i in 0 until clip.itemCount) clip.getItemAt(i).uri?.let { uris.add(it) }
                } else {
                    data?.data?.let { uris.add(it) }
                }
            }
            callback?.onReceiveValue(if (uris.isEmpty()) null else uris.toTypedArray())
        }

    private val cameraLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            val callback = fileCallback
            val uri = cameraUri
            fileCallback = null
            cameraUri = null
            callback?.onReceiveValue(
                if (result.resultCode == Activity.RESULT_OK && uri != null) arrayOf(uri) else null
            )
        }

    private val saveLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            val session = pendingSave
            pendingSave = null
            val target = result.data?.data
            if (session == null) return@registerForActivityResult
            if (result.resultCode != Activity.RESULT_OK || target == null) {
                emit(JSONObject().put("type", "exportDone").put("action", "save").put("ok", false).put("cancelled", true))
                return@registerForActivityResult
            }
            io.execute {
                val event = JSONObject().put("type", "exportDone").put("action", "save")
                try {
                    contentResolver.openOutputStream(target, "wt").use { out ->
                        requireNotNull(out) { "No se pudo abrir el destino" }
                        session.file.inputStream().use { it.copyTo(out) }
                    }
                    event.put("ok", true).put("name", displayName(target) ?: session.file.name)
                } catch (e: Exception) {
                    event.put("ok", false).put("error", e.message ?: e.javaClass.simpleName)
                }
                emit(event)
            }
        }

    // ---------------------------------------------------------------- ciclo de vida

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.auto(Color.TRANSPARENT, Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.auto(Color.TRANSPARENT, Color.TRANSPARENT),
        )
        super.onCreate(savedInstanceState)

        File(cacheDir, "exports").deleteRecursively()
        File(cacheDir, "camera").deleteRecursively()

        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        webView = WebView(this)
        root = FrameLayout(this)
        root.setBackgroundColor(getColor(R.color.window_bg))
        root.addView(webView, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        setContentView(root)

        // Pantalla de borde a borde: la web recibe como padding las barras del
        // sistema y el teclado, así nada queda tapado.
        ViewCompat.setOnApplyWindowInsetsListener(root) { view, insets ->
            val bars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            val ime = insets.getInsets(WindowInsetsCompat.Type.ime())
            view.updatePadding(bars.left, bars.top, bars.right, maxOf(bars.bottom, ime.bottom))
            WindowInsetsCompat.CONSUMED
        }

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
            textZoom = 100
            mediaPlaybackRequiresUserGesture = true
            setSupportMultipleWindows(false)
        }
        webView.overScrollMode = WebView.OVER_SCROLL_NEVER
        webView.isVerticalScrollBarEnabled = false
        webView.isHorizontalScrollBarEnabled = false
        webView.setBackgroundColor(getColor(R.color.window_bg))
        webView.addJavascriptInterface(Bridge(), "PliegoNative")
        webView.webViewClient = AppWebViewClient()
        webView.webChromeClient = AppChromeClient()

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                // La web decide: cierra un panel, sale del editor… o devuelve false.
                webView.evaluateJavascript(
                    "(function(){try{return !!(window.__pliegoBack&&window.__pliegoBack())}catch(e){return false}})()"
                ) { handled ->
                    if (handled != "true") moveTaskToBack(true)
                }
            }
        })

        // Tras una recreación por falta de memoria no se reabre el intent original.
        if (savedInstanceState == null) handleIntent(intent)
        webView.loadUrl(START_URL)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIntent(intent)
    }

    override fun onDestroy() {
        io.shutdown()
        exports.values.forEach { runCatching { it.stream.close() } }
        root.removeView(webView)
        webView.destroy()
        super.onDestroy()
    }

    // ---------------------------------------------------------------- intents entrantes

    private fun handleIntent(intent: Intent?) {
        if (intent == null) return
        val uris = ArrayList<Uri>()
        when (intent.action) {
            Intent.ACTION_VIEW -> intent.data?.let { uris.add(it) }
            Intent.ACTION_SEND -> streamExtra(intent)?.let { uris.add(it) }
            Intent.ACTION_SEND_MULTIPLE -> streamExtras(intent)?.let { uris.addAll(it) }
        }
        if (uris.isEmpty()) return
        val files = uris.map { uri ->
            val token = UUID.randomUUID().toString()
            val mime = contentResolver.getType(uri) ?: intent.type ?: "application/octet-stream"
            val name = displayName(uri) ?: uri.lastPathSegment ?: "documento.pdf"
            incoming[token] = IncomingFile(uri, name, mime)
            JSONObject()
                .put("url", "https://$HOST$INCOMING_PREFIX$token")
                .put("name", name)
                .put("mime", mime)
        }
        synchronized(pendingOpen) { pendingOpen.addAll(files) }
        if (pageReady) emit(JSONObject().put("type", "open"))
    }

    @Suppress("DEPRECATION")
    private fun streamExtra(intent: Intent): Uri? = intent.getParcelableExtra(Intent.EXTRA_STREAM)

    @Suppress("DEPRECATION")
    private fun streamExtras(intent: Intent): List<Uri>? =
        intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM)

    private fun displayName(uri: Uri): String? = try {
        contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c ->
            if (c.moveToFirst() && !c.isNull(0)) c.getString(0) else null
        }
    } catch (e: Exception) {
        null
    }

    // ---------------------------------------------------------------- WebView

    private inner class AppWebViewClient : WebViewClient() {
        override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
            val url = request.url
            // data: y similares los resuelve el propio WebView; solo se atiende http(s).
            if (url.scheme != "https" && url.scheme != "http") return null
            if (url.host != HOST) return errorResponse(403, "Forbidden")
            val path = url.path ?: "/"
            return if (path.startsWith(INCOMING_PREFIX)) serveIncoming(path.removePrefix(INCOMING_PREFIX))
            else serveAsset(if (path == "/") "index.html" else path.trimStart('/'))
        }

        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            // La app es de una sola página: cualquier otra navegación se ignora.
            return request.url.host != HOST
        }
    }

    private fun serveAsset(assetPath: String): WebResourceResponse {
        if (assetPath.split('/').any { it == ".." }) return errorResponse(400, "Bad Request")
        val ext = assetPath.substringAfterLast('.', "").lowercase()
        return try {
            val stream = assets.open(assetPath)
            WebResourceResponse(
                MIME_TYPES[ext] ?: "application/octet-stream",
                if (ext in TEXT_TYPES) "utf-8" else null,
                200, "OK",
                mapOf("Cache-Control" to "no-cache", "Access-Control-Allow-Origin" to "https://$HOST"),
                stream,
            )
        } catch (e: IOException) {
            errorResponse(404, "Not Found")
        }
    }

    private fun serveIncoming(token: String): WebResourceResponse {
        val file = incoming[token] ?: return errorResponse(404, "Not Found")
        return try {
            val stream = contentResolver.openInputStream(file.uri) ?: return errorResponse(404, "Not Found")
            WebResourceResponse(file.mime, null, 200, "OK", mapOf("Cache-Control" to "no-store"), stream)
        } catch (e: Exception) {
            errorResponse(500, "Read Error")
        }
    }

    private fun errorResponse(code: Int, reason: String) = WebResourceResponse(
        "text/plain", "utf-8", code, reason, emptyMap(), ByteArrayInputStream(ByteArray(0))
    )

    private inner class AppChromeClient : WebChromeClient() {
        override fun onShowFileChooser(
            view: WebView,
            callback: ValueCallback<Array<Uri>>,
            params: FileChooserParams,
        ): Boolean {
            fileCallback?.onReceiveValue(null)
            fileCallback = callback
            val types = params.acceptTypes.filter { it.contains('/') }
            val wantsCamera = params.isCaptureEnabled && types.any { it.startsWith("image/") }
            try {
                if (wantsCamera) launchCamera() else launchChooser(types, params.mode == FileChooserParams.MODE_OPEN_MULTIPLE)
            } catch (e: Exception) {
                fileCallback = null
                callback.onReceiveValue(null)
                Toast.makeText(this@MainActivity, "No hay ninguna app disponible para esta acción", Toast.LENGTH_LONG).show()
            }
            return true
        }
    }

    private fun launchChooser(types: List<String>, multiple: Boolean) {
        val intent = Intent(Intent.ACTION_GET_CONTENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = if (types.size == 1) types[0] else "*/*"
            if (types.size > 1) putExtra(Intent.EXTRA_MIME_TYPES, types.toTypedArray())
            putExtra(Intent.EXTRA_ALLOW_MULTIPLE, multiple)
        }
        chooserLauncher.launch(intent)
    }

    private fun launchCamera() {
        val dir = File(cacheDir, "camera").apply { mkdirs() }
        val photo = File(dir, "foto-${System.currentTimeMillis()}.jpg")
        val uri = FileProvider.getUriForFile(this, "$packageName.files", photo)
        cameraUri = uri
        val intent = Intent(MediaStore.ACTION_IMAGE_CAPTURE).apply {
            putExtra(MediaStore.EXTRA_OUTPUT, uri)
            addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
            clipData = ClipData.newRawUri("foto", uri)
        }
        cameraLauncher.launch(intent)
    }

    /** Envía un evento a la web (window.__pliegoNative). Seguro desde cualquier hilo. */
    private fun emit(event: JSONObject) {
        val script = "window.__pliegoNative&&window.__pliegoNative(${JSONObject.quote(event.toString())})"
        runOnUiThread { if (!isDestroyed) webView.evaluateJavascript(script, null) }
    }

    // ---------------------------------------------------------------- puente JS

    /** Métodos invocables desde la web como `PliegoNative.metodo(...)`. Se ejecutan fuera del hilo principal. */
    private inner class Bridge {

        /** La página avisa de que ya puede recibir eventos y recoge lo pendiente. */
        @JavascriptInterface
        fun takePendingOpen(): String {
            pageReady = true
            val array = JSONArray()
            synchronized(pendingOpen) {
                pendingOpen.forEach { array.put(it) }
                pendingOpen.clear()
            }
            return array.toString()
        }

        /** Los archivos grandes se transfieren por trozos en base64 para no saturar el puente. */
        @JavascriptInterface
        fun beginExport(name: String, mime: String): String {
            val id = UUID.randomUUID().toString()
            val dir = File(cacheDir, "exports/$id").apply { mkdirs() }
            val safeName = name.replace(Regex("[\\\\/:*?\"<>|\\u0000-\\u001f]"), "_").take(120).ifBlank { "documento.pdf" }
            val file = File(dir, safeName)
            exports[id] = ExportSession(file, mime, FileOutputStream(file).buffered())
            return id
        }

        @JavascriptInterface
        fun appendExport(id: String, base64: String): Boolean {
            val session = exports[id] ?: return false
            return try {
                session.stream.write(Base64.decode(base64, Base64.DEFAULT))
                true
            } catch (e: Exception) {
                false
            }
        }

        /** action: "save" (elegir destino), "share" (hoja de compartir) o "print". */
        @JavascriptInterface
        fun finishExport(id: String, action: String): Boolean {
            val session = exports.remove(id) ?: return false
            try {
                session.stream.close()
            } catch (e: Exception) {
                return false
            }
            runOnUiThread {
                try {
                    when (action) {
                        "save" -> startSave(session)
                        "share" -> startShare(session)
                        "print" -> startPrint(session)
                    }
                } catch (e: Exception) {
                    emit(
                        JSONObject().put("type", "exportDone").put("action", action)
                            .put("ok", false).put("error", e.message ?: e.javaClass.simpleName)
                    )
                }
            }
            return true
        }

        @JavascriptInterface
        fun copyText(text: String) {
            runOnUiThread {
                val clipboard = getSystemService(CLIPBOARD_SERVICE) as ClipboardManager
                clipboard.setPrimaryClip(ClipData.newPlainText("Pliego PDF", text))
            }
        }

        @JavascriptInterface
        fun shareText(text: String, title: String) {
            runOnUiThread {
                val send = Intent(Intent.ACTION_SEND).apply {
                    type = "text/plain"
                    putExtra(Intent.EXTRA_TEXT, text)
                    putExtra(Intent.EXTRA_SUBJECT, title)
                }
                try {
                    startActivity(Intent.createChooser(send, title))
                } catch (_: ActivityNotFoundException) {
                }
            }
        }

        /** Sincroniza el color de los iconos de las barras del sistema con el tema de la web. */
        @JavascriptInterface
        fun setTheme(dark: Boolean, background: String) {
            runOnUiThread {
                runCatching { root.setBackgroundColor(Color.parseColor(background)) }
                WindowCompat.getInsetsController(window, root).apply {
                    isAppearanceLightStatusBars = !dark
                    isAppearanceLightNavigationBars = !dark
                }
            }
        }

        @JavascriptInterface
        fun appVersion(): String = BuildConfig.VERSION_NAME

        /**
         * Abre el selector de certificados de Android (donde queda instalado el
         * certificado de la FNMT). Responde con el evento "certChosen" y la
         * cadena de certificados; la clave privada nunca sale del sistema.
         */
        @JavascriptInterface
        fun chooseCertificate() {
            runOnUiThread {
                try {
                    KeyChain.choosePrivateKeyAlias(
                        this@MainActivity,
                        { alias -> onCertificateChosen(alias) },
                        arrayOf("RSA", "EC"), null, null, -1, null,
                    )
                } catch (e: Exception) {
                    emit(certEvent().put("ok", false).put("error", e.message ?: e.javaClass.simpleName))
                }
            }
        }

        /** Firma `dataBase64` (SHA-256) con la clave del alias. Responde con el evento "signed". */
        @JavascriptInterface
        fun signWithCertificate(requestId: String, alias: String, dataBase64: String) {
            io.execute {
                val event = JSONObject().put("type", "signed").put("id", requestId)
                try {
                    val key = KeyChain.getPrivateKey(applicationContext, alias)
                        ?: throw IllegalStateException("Sin acceso a la clave del certificado")
                    val algorithm = if (key.algorithm.equals("EC", ignoreCase = true)) "SHA256withECDSA" else "SHA256withRSA"
                    val signature = Signature.getInstance(algorithm)
                    signature.initSign(key)
                    signature.update(Base64.decode(dataBase64, Base64.DEFAULT))
                    event.put("ok", true).put("signature", Base64.encodeToString(signature.sign(), Base64.NO_WRAP))
                } catch (e: Exception) {
                    event.put("ok", false).put("error", e.message ?: e.javaClass.simpleName)
                }
                emit(event)
            }
        }
    }

    private fun certEvent() = JSONObject().put("type", "certChosen")

    /** Llamado por el sistema (fuera del hilo principal) cuando el usuario elige o cancela. */
    private fun onCertificateChosen(alias: String?) {
        if (alias == null) {
            emit(certEvent().put("ok", false).put("cancelled", true))
            return
        }
        io.execute {
            try {
                val chain = KeyChain.getCertificateChain(applicationContext, alias)
                if (chain.isNullOrEmpty()) throw IllegalStateException("Certificado sin cadena")
                val encoded = JSONArray()
                chain.forEach { encoded.put(Base64.encodeToString(it.encoded, Base64.NO_WRAP)) }
                emit(certEvent().put("ok", true).put("alias", alias).put("chain", encoded))
            } catch (e: Exception) {
                emit(certEvent().put("ok", false).put("error", e.message ?: e.javaClass.simpleName))
            }
        }
    }

    private fun startSave(session: ExportSession) {
        pendingSave = session
        val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = session.mime
            putExtra(Intent.EXTRA_TITLE, session.file.name)
        }
        saveLauncher.launch(intent)
    }

    private fun startShare(session: ExportSession) {
        val uri = FileProvider.getUriForFile(this, "$packageName.files", session.file)
        val send = Intent(Intent.ACTION_SEND).apply {
            type = session.mime
            putExtra(Intent.EXTRA_STREAM, uri)
            putExtra(Intent.EXTRA_SUBJECT, session.file.name)
            clipData = ClipData.newRawUri(session.file.name, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        startActivity(Intent.createChooser(send, session.file.name))
        emit(JSONObject().put("type", "exportDone").put("action", "share").put("ok", true))
    }

    private fun startPrint(session: ExportSession) {
        PdfPrinter.print(this, session.file)
        emit(JSONObject().put("type", "exportDone").put("action", "print").put("ok", true))
    }
}
