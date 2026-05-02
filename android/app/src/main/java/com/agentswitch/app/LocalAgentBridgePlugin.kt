package com.agentswitch.app

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import androidx.core.content.FileProvider
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.File

@CapacitorPlugin(name = "LocalAgentBridge")
class LocalAgentBridgePlugin : Plugin() {

    companion object {
        // Agent package name candidates (configurable)
        val AGENT_PACKAGES = mapOf(
            "deepseek" to listOf("com.deepseek.chat"),
            "doubao" to listOf("com.larus.nova", "com.lark.bot")
        )

        const val ATTACHMENTS_DIR = "attachments"
    }

    // ============================================================
    // 1. Agent Detection
    // ============================================================

    @PluginMethod
    fun detectInstalledAgents(call: PluginCall) {
        val result = JSObject()
        val deepseekResult = detectPackage(AGENT_PACKAGES["deepseek"] ?: emptyList())
        val doubaoResult = detectPackage(AGENT_PACKAGES["doubao"] ?: emptyList())

        result.put("deepseek", agentStateToJson(deepseekResult))
        result.put("doubao", agentStateToJson(doubaoResult))
        call.resolve(result)
    }

    private fun detectPackage(candidates: List<String>): AgentInstallStateResult {
        if (candidates.isEmpty()) {
            return AgentInstallStateResult(
                installed = false,
                reason = "not_supported",
                candidates = candidates
            )
        }

        for (pkg in candidates) {
            try {
                val info = packageManager.getPackageInfo(pkg, 0)
                return AgentInstallStateResult(
                    installed = true,
                    packageName = pkg,
                    versionName = info.versionName,
                    versionCode = if (android.os.Build.VERSION.SDK_INT >= 28)
                        info.longVersionCode.toInt() else info.versionCode
                )
            } catch (e: PackageManager.NameNotFoundException) {
                continue
            }
        }

        return AgentInstallStateResult(
            installed = false,
            reason = null,
            candidates = candidates
        )
    }

    private fun agentStateToJson(state: AgentInstallStateResult): JSObject {
        val json = JSObject()
        if (state.installed) {
            json.put("installed", true)
            json.put("packageName", state.packageName)
            state.versionName?.let { json.put("versionName", it) }
            state.versionCode?.let { json.put("versionCode", it) }
        } else {
            json.put("installed", false)
            state.reason?.let { json.put("reason", it) }
            val candidatesArray = org.json.JSONArray()
            state.candidates.forEach { candidatesArray.put(it) }
            json.put("packageNameCandidates", candidatesArray)
        }
        return json
    }

    // ============================================================
    // 2. Share Capability Check
    // ============================================================

    @PluginMethod
    fun canShareToAgent(call: PluginCall) {
        val agentId = call.getString("agentId") ?: ""
        val mimeType = call.getString("mimeType") ?: "text/plain"
        val packageName = findInstalledPackage(agentId)

        if (packageName == null) {
            val result = JSObject()
            result.put("supported", false)
            result.put("reason", "Agent not installed: $agentId")
            call.resolve(result)
            return
        }

        val intent = Intent(Intent.ACTION_SEND).apply {
            type = mimeType
            setPackage(packageName)
        }

        val resolved = intent.resolveActivity(packageManager)
        val result = JSObject()
        result.put("supported", resolved != null)
        if (resolved == null) {
            result.put("reason", "No activity found for $mimeType in $packageName")
        }
        call.resolve(result)
    }

    // ============================================================
    // 3. Send Question to Agent
    // ============================================================

    @PluginMethod
    fun sendQuestionToAgent(call: PluginCall) {
        val agentId = call.getString("agentId") ?: ""
        val text = call.getString("text") ?: ""
        val mode = call.getString("mode") ?: "share"
        val packageName = findInstalledPackage(agentId)

        if (packageName == null) {
            val result = JSObject()
            result.put("status", "not_installed")
            result.put("message", "Agent $agentId is not installed")
            call.resolve(result)
            return
        }

        if (mode == "share") {
            val sendIntent = Intent(Intent.ACTION_SEND).apply {
                type = "text/plain"
                putExtra(Intent.EXTRA_TEXT, text)
                setPackage(packageName)
            }

            if (sendIntent.resolveActivity(packageManager) != null) {
                startActivity(sendIntent)
                val result = JSObject()
                result.put("status", "shared_to_agent")
                result.put("method", "share_intent")
                call.resolve(result)
                return
            }

            // Fallback to system chooser
            val chooser = Intent.createChooser(
                Intent(Intent.ACTION_SEND).apply {
                    type = "text/plain"
                    putExtra(Intent.EXTRA_TEXT, text)
                },
                "发送给 AI 助手"
            )
            startActivity(chooser)
            val result = JSObject()
            result.put("status", "shared_to_agent")
            result.put("method", "share_intent")
            call.resolve(result)
            return
        }

        // Clipboard + open mode
        val clipboard = activity.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        clipboard.setPrimaryClip(ClipData.newPlainText("AI question", text))

        val launchIntent = packageManager.getLaunchIntentForPackage(packageName)
        if (launchIntent != null) {
            startActivity(launchIntent)
        }

        val result = JSObject()
        result.put("status", "opened_with_clipboard")
        result.put("method", "clipboard_open")
        call.resolve(result)
    }

    // ============================================================
    // 4. Open Agent
    // ============================================================

    @PluginMethod
    fun openAgent(call: PluginCall) {
        val agentId = call.getString("agentId") ?: ""
        val packageName = findInstalledPackage(agentId)

        if (packageName == null) {
            val result = JSObject()
            result.put("status", "not_installed")
            result.put("message", "Agent $agentId is not installed")
            call.resolve(result)
            return
        }

        val launchIntent = packageManager.getLaunchIntentForPackage(packageName)
        if (launchIntent != null) {
            startActivity(launchIntent)
            val result = JSObject()
            result.put("status", "shared_to_agent")
            result.put("method", "clipboard_open")
            call.resolve(result)
        } else {
            val result = JSObject()
            result.put("status", "error")
            result.put("message", "Cannot launch $packageName")
            call.resolve(result)
        }
    }

    // ============================================================
    // 5. Accessibility Capture (stub - requires service setup)
    // ============================================================

    @PluginMethod
    fun startCaptureSession(call: PluginCall) {
        // Stub: actual implementation requires AccessibilityService running
        val result = JSObject()
        result.put("started", false)
        result.put("error", "AccessibilityService not configured or not running")
        call.resolve(result)
    }

    @PluginMethod
    fun stopCaptureSession(call: PluginCall) {
        val result = JSObject()
        result.put("stopped", true)
        call.resolve(result)
    }

    @PluginMethod
    fun getAccessibilityStatus(call: PluginCall) {
        val result = JSObject()
        result.put("enabled", false)
        result.put("serviceRunning", false)
        result.put("canRequest", true)
        call.resolve(result)
    }

    @PluginMethod
    fun requestAccessibilityPermission(call: PluginCall) {
        // Opens system accessibility settings
        val intent = Intent(android.provider.Settings.ACTION_ACCESSIBILITY_SETTINGS)
        startActivity(intent)
        val result = JSObject()
        result.put("granted", false) // User must manually enable
        call.resolve(result)
    }

    // ============================================================
    // Helpers
    // ============================================================

    private fun findInstalledPackage(agentId: String): String? {
        val candidates = AGENT_PACKAGES[agentId] ?: return null
        for (pkg in candidates) {
            try {
                packageManager.getPackageInfo(pkg, 0)
                return pkg
            } catch (e: PackageManager.NameNotFoundException) {
                continue
            }
        }
        return null
    }

    private fun getAttachmentUri(fileName: String): Uri {
        val file = File(activity.cacheDir, "$ATTACHMENTS_DIR/$fileName")
        return FileProvider.getUriForFile(
            activity,
            "${activity.packageName}.fileprovider",
            file
        )
    }

    data class AgentInstallStateResult(
        val installed: Boolean,
        val packageName: String? = null,
        val versionName: String? = null,
        val versionCode: Int? = null,
        val reason: String? = null,
        val candidates: List<String> = emptyList()
    )
}
