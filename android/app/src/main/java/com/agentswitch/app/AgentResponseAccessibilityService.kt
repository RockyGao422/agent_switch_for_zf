package com.agentswitch.app

import android.accessibilityservice.AccessibilityService
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo

/**
 * Accessibility service for optional answer auto-capture.
 *
 * Constraints (as defined in the bridge plan):
 * - Only active within a CaptureSession window (user-initiated, short-lived).
 * - Only processes events from DeepSeek/Doubao packages.
 * - Does not auto-click or modify target app UI.
 * - Captured candidates are shown to user for confirmation before saving.
 * - Falls back to clipboard/share-back if service is disabled.
 */
class AgentResponseAccessibilityService : AccessibilityService() {

    companion object {
        private val TARGET_PACKAGES = setOf(
            "com.deepseek.chat",
            "com.larus.nova",
            "com.lark.bot"
        )

        // Avoid flagging UI chrome as answer text
        private val IGNORED_TEXTS = setOf(
            "复制", "分享", "重新生成", "赞", "踩", "删除",
            "发送", "停止生成", "DeepSeek", "豆包",
            "Copy", "Share", "Regenerate", "Like", "Dislike"
        )

        const val MIN_ANSWER_LENGTH = 20
    }

    private var activeSession: CaptureSessionData? = null
    private var baselineTexts: MutableSet<String> = mutableSetOf()

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event == null) return
        if (activeSession == null) return

        val pkg = event.packageName?.toString() ?: return
        if (pkg !in TARGET_PACKAGES) return

        when (event.eventType) {
            AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED,
            AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED,
            AccessibilityEvent.TYPE_VIEW_TEXT_CHANGED -> {
                processContentChange(event)
            }
        }
    }

    private fun processContentChange(event: AccessibilityEvent) {
        val root = rootInActiveWindow ?: return
        val allTexts = collectTextNodes(root)

        if (baselineTexts.isEmpty()) {
            // First read: establish baseline (existing content before answer)
            baselineTexts.addAll(allTexts)
            return
        }

        // Find new text that wasn't in baseline
        val newTexts = allTexts.filter { t ->
            t.length >= MIN_ANSWER_LENGTH &&
            t !in baselineTexts &&
            IGNORED_TEXTS.none { ignored -> t.trim() == ignored }
        }

        if (newTexts.isNotEmpty()) {
            val candidate = newTexts.maxByOrNull { it.length } ?: return
            notifyCandidateFound(candidate)
        }

        // Update baseline progressively
        baselineTexts.addAll(newTexts)
    }

    private fun collectTextNodes(node: AccessibilityNodeInfo): List<String> {
        val texts = mutableListOf<String>()
        collectTextsRecursive(node, texts)
        return texts
    }

    private fun collectTextsRecursive(node: AccessibilityNodeInfo, texts: MutableList<String>) {
        val text = node.text?.toString()?.trim()
        if (!text.isNullOrEmpty() && text !in texts) {
            texts.add(text)
        }

        for (i in 0 until node.childCount) {
            val child = node.getChild(i) ?: continue
            collectTextsRecursive(child, texts)
            child.recycle()
        }
    }

    private fun notifyCandidateFound(text: String) {
        // In production, this would send an event back to the Capacitor WebView
        // via a broadcast, local notification, or bridge callback.
        // For now, we store it for the plugin to poll.
        CapturedResponseStore.latestCandidate = CapturedCandidate(
            sessionId = activeSession?.sessionId ?: "",
            text = text,
            capturedAt = System.currentTimeMillis()
        )
    }

    fun startSession(data: CaptureSessionData) {
        activeSession = data
        baselineTexts.clear()
    }

    fun stopSession() {
        activeSession = null
        baselineTexts.clear()
    }

    override fun onInterrupt() {
        stopSession()
    }

    data class CaptureSessionData(
        val sessionId: String,
        val agentId: String,
        val packageName: String,
        val conversationId: Long,
        val pendingMessageId: Long,
        val questionText: String,
        val startedAt: Long,
        val expiresAt: Long
    )
}

/**
 * Simple in-memory store for captured response candidates.
 * The Capacitor plugin polls this to get results.
 */
object CapturedResponseStore {
    var latestCandidate: CapturedCandidate? = null
}

data class CapturedCandidate(
    val sessionId: String,
    val text: String,
    val capturedAt: Long
)
