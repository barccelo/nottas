package com.nottas.app

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsAnimation
import android.view.WindowManager
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.widget.FrameLayout
import android.widget.Toast
import android.window.OnBackInvokedCallback
import android.window.OnBackInvokedDispatcher

class MainActivity : Activity() {
    companion object {
        const val EXTRA_OPEN_IMPORT = "open_import"
        const val EXTRA_OPEN_DIRECTOR_INBOX = "open_director_inbox"
        const val EXTRA_ASSISTANT_REFERENCE_WORKSPACE = "assistant_reference_workspace"
        const val EXTRA_ASSISTANT_REFERENCE_KIND = "assistant_reference_kind"
        const val EXTRA_ASSISTANT_REFERENCE_ID = "assistant_reference_id"
        const val EXTRA_ASSISTANT_REFERENCE_NOTICE = "assistant_reference_notice"
        private const val REQ_OVERLAY = 4101
        private const val REQ_FILE = 4102
    }

    private lateinit var webView: WebView
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var overlayPromptShown = false
    private var backInFlight = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        rememberDirectorInboxIntent(intent)
        rememberAssistantReferenceIntent(intent)

        configureSystemBars()

        webView = WebView(this)
        val bridge = NottasWeb.NativeBridge(this, onImportRequested = { openImportPicker() })
        NottasWeb.configure(webView, bridge)
        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                fileCallback?.onReceiveValue(null)
                fileCallback = filePathCallback
                openImportPicker()
                return true
            }
        }

        val root = FrameLayout(this)
        root.addView(
            webView,
            FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        )
        applySystemBarInsets(root)
        setContentView(root)
        webView.loadUrl(NottasWeb.ASSET_URL)

        if (Build.VERSION.SDK_INT >= 33) {
            onBackInvokedDispatcher.registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                OnBackInvokedCallback { handleSystemBack() }
            )
        }

    }

    override fun onNewIntent(intent: Intent?) {
        super.onNewIntent(intent)
        setIntent(intent)
        rememberDirectorInboxIntent(intent)
        rememberAssistantReferenceIntent(intent)
        if (::webView.isInitialized) {
            webView.evaluateJavascript("window.NottasAssistantResume && window.NottasAssistantResume()", null)
        }
    }

    private fun rememberAssistantReferenceIntent(opening: Intent?) {
        val workspace = opening?.getStringExtra(EXTRA_ASSISTANT_REFERENCE_WORKSPACE).orEmpty()
        if (workspace.isBlank()) return
        val kind = opening?.getStringExtra(EXTRA_ASSISTANT_REFERENCE_KIND).orEmpty()
        val itemId = opening?.getStringExtra(EXTRA_ASSISTANT_REFERENCE_ID).orEmpty()
        val noticeId = opening?.getStringExtra(EXTRA_ASSISTANT_REFERENCE_NOTICE).orEmpty()
        val validId = Regex("^[A-Za-z0-9._-]{1,120}$")
        if (!validId.matches(workspace) ||
            !(((kind == "task" || kind == "note") && validId.matches(itemId)) ||
              (kind.isEmpty() && itemId.isEmpty() && validId.matches(noticeId)))) return
        getSharedPreferences("nottas_assistant", MODE_PRIVATE).edit()
            .putString(EXTRA_ASSISTANT_REFERENCE_WORKSPACE, workspace)
            .putString(EXTRA_ASSISTANT_REFERENCE_KIND, kind)
            .putString(EXTRA_ASSISTANT_REFERENCE_ID, itemId)
            .putString(EXTRA_ASSISTANT_REFERENCE_NOTICE, noticeId)
            .apply()
        opening?.removeExtra(EXTRA_ASSISTANT_REFERENCE_WORKSPACE)
        opening?.removeExtra(EXTRA_ASSISTANT_REFERENCE_KIND)
        opening?.removeExtra(EXTRA_ASSISTANT_REFERENCE_ID)
        opening?.removeExtra(EXTRA_ASSISTANT_REFERENCE_NOTICE)
    }

    private fun rememberDirectorInboxIntent(opening: Intent?) {
        if (opening?.getBooleanExtra(EXTRA_OPEN_DIRECTOR_INBOX, false) != true) return
        getSharedPreferences("nottas_assistant", MODE_PRIVATE).edit()
            .putBoolean("open_director_inbox", true).apply()
        opening.removeExtra(EXTRA_OPEN_DIRECTOR_INBOX)
    }

    override fun onResume() {
        super.onResume()
        rememberDirectorInboxIntent(intent)
        AssistantForegroundBridge.attach(this)
        if (::webView.isInitialized) {
            webView.evaluateJavascript(
                "window.NottasAssistantResume && window.NottasAssistantResume()",
                null
            )
        }
        if (Settings.canDrawOverlays(this)) {
            startOverlayService()
        } else if (!overlayPromptShown) {
            overlayPromptShown = true
            showOverlayPermissionDialog()
        }

        if (intent?.getBooleanExtra(EXTRA_OPEN_IMPORT, false) == true) {
            intent.removeExtra(EXTRA_OPEN_IMPORT)
            openImportPicker()
        }
    }

    override fun onPause() {
        AssistantForegroundBridge.detach(this)
        super.onPause()
    }

    fun onAssistantNativeEvent() {
        if (::webView.isInitialized) {
            webView.evaluateJavascript(
                "window.NottasAssistantPushArrived && window.NottasAssistantPushArrived()",
                null
            )
        }
    }

    private fun configureSystemBars() {
        window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_NOTHING)
        val dark = getSharedPreferences(NottasWeb.PREFS, MODE_PRIVATE)
            .getBoolean(NottasWeb.PREF_DARK_MODE, false)
        NottasWeb.applySystemBars(this, dark)
    }

    private fun applySystemBarInsets(root: View) {
        root.setOnApplyWindowInsetsListener { view, insets ->
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                val bars = insets.getInsets(WindowInsets.Type.systemBars())
                val ime = insets.getInsets(WindowInsets.Type.ime())
                val imeOffset = (ime.bottom - bars.bottom).coerceAtLeast(0)
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
                if (::webView.isInitialized) {
                    webView.evaluateJavascript(
                        "window.NottasSetImeOffset && window.NottasSetImeOffset(" + imeOffset + ")",
                        null
                    )
                }
            } else {
                @Suppress("DEPRECATION")
                view.setPadding(
                    insets.systemWindowInsetLeft,
                    insets.systemWindowInsetTop,
                    insets.systemWindowInsetRight,
                    insets.systemWindowInsetBottom
                )
            }
            insets
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            root.setWindowInsetsAnimationCallback(
                object : WindowInsetsAnimation.Callback(
                    WindowInsetsAnimation.Callback.DISPATCH_MODE_CONTINUE_ON_SUBTREE
                ) {
                    override fun onProgress(
                        insets: WindowInsets,
                        runningAnimations: MutableList<WindowInsetsAnimation>
                    ): WindowInsets {
                        val bars = insets.getInsets(WindowInsets.Type.systemBars())
                        val ime = insets.getInsets(WindowInsets.Type.ime())
                        val imeOffset = (ime.bottom - bars.bottom).coerceAtLeast(0)
                        if (::webView.isInitialized) {
                            webView.evaluateJavascript(
                                "window.NottasSetImeOffset && window.NottasSetImeOffset(" + imeOffset + ")",
                                null
                            )
                        }
                        return insets
                    }
                }
            )
        }
        root.requestApplyInsets()
    }

    private fun handleSystemBack() {
        if (backInFlight) return

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            val insets = window.decorView.rootWindowInsets
            if (insets?.isVisible(WindowInsets.Type.ime()) == true) {
                // Keep DOM and Android keyboard focus in sync to avoid a phantom Back.
                webView.evaluateJavascript(
                    "window.NottasKeyboardHiddenByBack && window.NottasKeyboardHiddenByBack()",
                    null
                )
                currentFocus?.clearFocus()
                window.insetsController?.hide(WindowInsets.Type.ime())
                return
            }
        }

        backInFlight = true
        webView.evaluateJavascript(
            "(window.NottasHandleBack && window.NottasHandleBack()) === true"
        ) { handled ->
            backInFlight = false
            if (handled != "true") {
                finish()
            }
        }
    }

    @Deprecated("Handled through OnBackInvokedDispatcher on Android 13+")
    override fun onBackPressed() {
        if (Build.VERSION.SDK_INT >= 33) return
        handleSystemBack()
    }

    private fun showOverlayPermissionDialog() {
        AlertDialog.Builder(this)
            .setTitle("Mostrar Nottas al desbloquear")
            .setMessage(
                "Para que Nottas aparezca automáticamente al encender o desbloquear la pantalla, " +
                    "Android necesita permitir que se muestre sobre otras aplicaciones."
            )
            .setPositiveButton("Conceder permiso") { _, _ ->
                val intent = Intent(
                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:$packageName")
                )
                startActivityForResult(intent, REQ_OVERLAY)
            }
            .setNegativeButton("Ahora no", null)
            .show()
    }

    private fun startOverlayService() {
        val serviceIntent = Intent(this, UnlockOverlayService::class.java)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForegroundService(serviceIntent)
        } else {
            startService(serviceIntent)
        }
    }

    private fun openImportPicker() {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "application/json"
        }
        try {
            startActivityForResult(intent, REQ_FILE)
        } catch (_: Throwable) {
            Toast.makeText(this, "No pude abrir el selector de archivos", Toast.LENGTH_SHORT).show()
            fileCallback?.onReceiveValue(null)
            fileCallback = null
        }
    }

    @Deprecated("Deprecated in Android SDK, retained for broad WebView compatibility")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == REQ_FILE) {
            val uri = if (resultCode == RESULT_OK) data?.data else null
            val callback = fileCallback
            if (callback != null) {
                callback.onReceiveValue(uri?.let { arrayOf(it) })
                fileCallback = null
            } else if (uri != null) {
                importJson(uri)
            }
        }
    }

    private fun importJson(uri: Uri) {
        try {
            val json = contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() }
                ?: error("Archivo vacío")

            // Check the exported Nottas structure before handing it to the WebView.
            // A Promise returned by NottasImportData cannot be checked synchronously
            // via evaluateJavascript: its callback receives the Promise, not its result.
            val parsed = org.json.JSONObject(json)
            if (
                parsed.optJSONArray("tasks") == null ||
                parsed.optJSONArray("notes") == null ||
                parsed.optJSONArray("categories") == null
            ) {
                error("El archivo no contiene una copia de Nottas")
            }

            val quoted = org.json.JSONObject.quote(json)
            // NottasImportData displays the definitive success/error message after
            // its asynchronous save finishes. Do not show a premature error toast.
            webView.evaluateJavascript("window.NottasImportData($quoted);", null)
        } catch (_: Throwable) {
            Toast.makeText(this, "El archivo no es válido", Toast.LENGTH_SHORT).show()
        }
    }

    override fun onDestroy() {
        AssistantForegroundBridge.detach(this)
        webView.removeJavascriptInterface("NottasNative")
        webView.destroy()
        super.onDestroy()
    }
}
