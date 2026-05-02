# Android 本机桥接方案实现审查报告

生成日期：2026-05-03

## 审查目标

对照 `ANDROID_LOCAL_APP_BRIDGE_PLAN.md`，确认当前项目是否已经按方案完成：

- Android 原生壳 / Capacitor 工程。
- DeepSeek / 豆包安装检测。
- Intent 分享和剪贴板打开。
- 回答回传：分享回本 APP / 剪贴板回填。
- 用户授权后的 Accessibility UI 监听增强方案。
- 多模态附件分享、FileProvider、pending 会话状态。

本次只审查并新增本报告，未修改业务代码。

## 验证结果

- `npm run typecheck`：通过。
- `npm run build`：通过。
- `cd android && ./gradlew assembleDebug`：未能执行，当前仓库缺少 `android/gradlew`，命令报错 `no such file or directory: ./gradlew`。

## 总体结论

项目已经开始按方案改造，并完成了部分关键骨架：

- 已加入 Capacitor 依赖和 `capacitor.config.ts`。
- 已新增 Android 工程目录。
- 已新增 `LocalAgentBridgePlugin.kt`。
- 已新增 `AgentResponseAccessibilityService.kt`。
- `AndroidManifest.xml` 已包含 package visibility queries、share target、FileProvider、AccessibilityService。
- 前端 `bridge.ts` 已接入 native bridge，Web 端仍保留 fallback。
- 设置页已有“自动捕获回答（实验）”入口。

但当前实现还没有完整达到方案要求。最主要差距是：

1. Android 工程可能无法直接构建 APK。
2. Accessibility 捕获目前基本是 stub，无法真正启动 session、判断授权状态、把候选回答回传给 React。
3. 分享回本 APP 的回答没有在 `MainActivity` 或插件中处理。
4. 多模态附件尚未真正通过 FileProvider 分享出去。
5. 前端发送流程没有启动 Accessibility capture，也没有监听 capturedResponse。

因此当前状态可以认为是“本机桥接方案的初步骨架”，不是完整落地版本。

## 已实现 / 部分实现

### 1. Android 原生壳

- 位置：`capacitor.config.ts`、`package.json`、`android/`
- 状态：部分实现。
- 说明：项目已加入 `@capacitor/android`、`@capacitor/core`、`@capacitor/cli`，并新增 Android 工程文件。
- 风险：Android 工程结构还不完整，见后文“高优先级问题 1”。

### 2. Package visibility

- 位置：`android/app/src/main/AndroidManifest.xml:5-22`
- 状态：已实现。
- 说明：已声明 `com.deepseek.chat`、`com.larus.nova`、`com.lark.bot`，也声明了 `ACTION_SEND` / `ACTION_SEND_MULTIPLE` 查询。

### 3. 安装检测

- 位置：`android/app/src/main/java/com/agentswitch/app/LocalAgentBridgePlugin.kt:34-90`、`src/hooks/useAppDetection.ts`
- 状态：基本实现。
- 说明：原生插件通过 `PackageManager.getPackageInfo()` 遍历候选包名；前端 `useAppDetection` 会在 Capacitor 环境调用 `detectInstalledAgents()`。

### 4. 文本发送到目标 App

- 位置：`LocalAgentBridgePlugin.kt:97-189`、`src/services/bridge.ts`
- 状态：部分实现。
- 说明：支持 `ACTION_SEND text/plain` + `setPackage(packageName)`，失败后 fallback 到系统 chooser；也支持剪贴板 + 打开目标 App。
- 限制：前端没有传递附件；插件也没有处理附件数组。

### 5. Manifest 中注册分享回本 APP

- 位置：`AndroidManifest.xml:45-55`
- 状态：仅 Manifest 层实现。
- 说明：`MainActivity` 注册了 `ACTION_SEND text/plain` 和 `image/*`。
- 缺口：未看到 `MainActivity.onNewIntent()` 或插件处理分享 Intent 的实现，收到的回答文本不会自动写入本 APP。

### 6. FileProvider

- 位置：`AndroidManifest.xml:58-67`、`android/app/src/main/res/xml/file_paths.xml`
- 状态：骨架已实现。
- 缺口：插件中 `getAttachmentUri()` 未被调用，也未把 Web Blob/附件写入 native cache，因此实际不能分享附件。

### 7. Accessibility Service

- 位置：`AgentResponseAccessibilityService.kt`、`agent_response_accessibility_config.xml`、`AndroidManifest.xml:69-80`
- 状态：服务文件和配置已存在，但功能未接通。
- 说明：服务内有文本采集、baseline、candidate store 的初步逻辑。
- 缺口：没有从插件启动 session，没有授权状态检测，没有事件回传前端。

## 高优先级问题

### 1. Android 工程当前可能无法构建

- 位置：`android/settings.gradle`、`android/app/build.gradle`
- 严重度：高
- 问题：
  - 当前仓库没有 `android/gradlew`，`cd android && ./gradlew assembleDebug` 无法执行。
  - `android/settings.gradle` 只包含 `include ':app'`。
  - `android/app/build.gradle` 依赖 `implementation project(':capacitor-android')`，但 settings 中未 include `:capacitor-android`，也没有看到标准 Capacitor 生成的 `capacitor.settings.gradle` 引入。
- 影响：即使 Web 构建通过，Android APK 很可能无法直接构建。
- 建议：
  - 使用 `npx cap add android` / `npx cap sync android` 生成标准 Capacitor Android 工程。
  - 提交 Gradle wrapper，或在文档中明确要求系统 Gradle。
  - 确保 `settings.gradle` 正确 include Capacitor Android 模块。

### 2. Accessibility 捕获功能是 stub，未按方案闭环

- 位置：`LocalAgentBridgePlugin.kt:224-260`
- 严重度：高
- 问题：
  - `startCaptureSession()` 固定返回 `started=false` 和 `AccessibilityService not configured or not running`。
  - `getAccessibilityStatus()` 固定返回 `enabled=false`、`serviceRunning=false`。
  - `requestAccessibilityPermission()` 只打开设置页，返回 `granted=false`。
- 影响：设置页即使跳转授权，也无法检测授权成功；聊天流程也无法启动监听。
- 建议：
  - 实现 `Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES` 检测服务是否启用。
  - 用静态 service instance、broadcast、bound service 或 shared store 将 plugin 与 `AgentResponseAccessibilityService` 接通。
  - `startCaptureSession()` 应传入 session 数据并调用 service 的 `startSession()`。
  - `stopCaptureSession()` 应停止对应 session。

### 3. Accessibility 结果没有回传给前端

- 位置：`AgentResponseAccessibilityService.kt:100-108`、`src/native/LocalAgentBridge.ts:86-90`
- 严重度：高
- 问题：
  - TypeScript 接口声明了 `addListener('capturedResponse')`。
  - 原生插件没有调用 `notifyListeners("capturedResponse", ...)`。
  - `CapturedResponseStore.latestCandidate` 只是内存变量，也没有插件方法轮询它。
- 影响：即使 AccessibilityService 捕获到文字，React 端也收不到候选回答。
- 建议：
  - 插件增加 `pollCapturedResponse()` 或主动 `notifyListeners`。
  - 前端在桥接面板中监听 `capturedResponse`，弹出确认保存。

### 4. Chat 流程没有启动 Accessibility capture

- 位置：`src/pages/ChatPage.tsx`、`src/components/chat/BridgeActionPanel.tsx`
- 严重度：高
- 问题：前端发送问题后只调用 `sendQuestionToAgent()`，没有读取 `accessibilityCaptureEnabled`，没有调用 `startCaptureSession()`，没有订阅 `capturedResponse`。
- 影响：用户即使在设置页打开“自动捕获回答”，聊天流程也不会使用它。
- 建议：
  - 创建 pending assistant message 后拿到 `pendingMessageId`。
  - 若 native + accessibility enabled，则调用 `startCaptureSession({ conversationId, pendingMessageId, agentId, packageName, questionText, expiresAt })`。
  - 监听 capturedResponse 后展示确认框，确认后调用 `completeAssistantMessage()`。

### 5. 分享回答回本 APP 未处理

- 位置：`AndroidManifest.xml:45-55`、`MainActivity.kt`
- 严重度：高
- 问题：Manifest 注册了接收分享，但 `MainActivity` 没有处理 `intent.action == ACTION_SEND` 和 `Intent.EXTRA_TEXT`，也没有把分享内容传给 WebView。
- 影响：用户从 DeepSeek / 豆包分享回答到本 APP 时，APP 可能被打开，但回答文本不会进入会话。
- 建议：
  - 在 `MainActivity.onCreate()` / `onNewIntent()` 中处理 `ACTION_SEND`。
  - 将文本通过 Capacitor plugin event 或 URL route/state 传给 React。
  - 前端匹配当前 pending 会话并弹确认保存。

## 中优先级问题

### 6. 多模态附件没有真正桥接

- 位置：`src/services/bridge.ts:25-55`、`LocalAgentBridgePlugin.kt:129-189`、`LocalAgentBridgePlugin.kt:281-287`
- 问题：
  - `sendQuestionToAgent()` 前端支持 `attachments?: NativeAttachment[]`，但 `ChatPage` 调用 `BridgeActionPanel` 时未传 pending attachments。
  - 原生插件完全没有读取 `attachments` 参数。
  - `getAttachmentUri()` 未被使用，且没有实现从 Web Blob 写入 cache。
- 影响：图片、文件、语音仍只是本地消息附件，不会分享给目标 App。
- 建议：
  - 先明确 MVP 是否只支持文本。
  - 若支持附件，需要前端把 Blob 写入 native 可访问文件，或用 Capacitor Filesystem 保存后传 URI。
  - 原生插件根据附件数量选择 `ACTION_SEND` / `ACTION_SEND_MULTIPLE`，添加 `EXTRA_STREAM` 和 `FLAG_GRANT_READ_URI_PERMISSION`。

### 7. `canShareToAgent()` 检测可能低估分享能力

- 位置：`LocalAgentBridgePlugin.kt:111-122`
- 问题：检测用 `ACTION_SEND` + `type` + `setPackage`，但没有放 `EXTRA_TEXT` 或 `EXTRA_STREAM`。部分 App 的 intent filter 可能依赖 MIME/extra 组合行为，检测结果与实际发送不完全一致。
- 建议：检测逻辑尽量与实际发送 intent 保持一致，文本至少带 `EXTRA_TEXT`。

### 8. `openAgent()` 返回状态不准确

- 位置：`LocalAgentBridgePlugin.kt:195-220`
- 问题：只是打开 App，却返回 `status=shared_to_agent`、`method=clipboard_open`。
- 影响：前端可能误判为已分享/已复制。
- 建议：新增 `status='opened_agent'` 或使用更准确的 `method='open_only'`。

### 9. Accessibility 设置页状态无法保存开启

- 位置：`src/pages/SettingsPage.tsx:45-72`
- 问题：关闭时写入 `accessibilityCaptureEnabled=false`，但开启成功时没有写入 true；同时 native `getAccessibilityStatus()` 固定 false。
- 影响：开关无法反映真实授权状态，也无法作为聊天流程判断依据。
- 建议：授权返回后若 status.enabled 为 true，同步写入 `userPreferences.accessibilityCaptureEnabled=true`。

### 10. Clipboard 自动读取仍存在误读风险

- 位置：`src/components/chat/BridgeActionPanel.tsx:24-47`
- 问题：返回页面时自动读取剪贴板并填入 `pasteText`，未先提示用户确认读取来源。
- 影响：可能把用户其他剪贴板内容预填为回答。
- 建议：可以预填但必须保持“确认保存”流程；更稳妥是显示“检测到剪贴板文本，是否填入回答框？”。

## 已符合方案的部分

- 包名候选已更新：`com.deepseek.chat`、`com.larus.nova`、`com.lark.bot`。
- Android manifest 已声明 package visibility。
- 原生安装检测已实现。
- 原生文本 `ACTION_SEND` 和剪贴板打开已实现。
- 前端 Web fallback 仍保留。
- Settings 页已有无障碍权限入口文案。
- `ConversationContext` ready 竞态、sessionCount 接入、pending question 保存等二次 review 中的问题已有改善。

## 方案符合度汇总

| 方案项 | 当前状态 | 备注 |
|---|---|---|
| Capacitor Android 壳 | 部分完成 | 工程结构/Gradle wrapper 仍有问题 |
| Package visibility queries | 已完成 | Manifest 已声明目标包 |
| 安装检测 | 基本完成 | 原生 PackageManager 已接入 |
| 文本 Intent 分享 | 基本完成 | 可分享文本，仍需真机验证目标 App 行为 |
| 剪贴板 + 打开 App | 基本完成 | 已实现 |
| Share Target 接收回答 | 未完成 | Manifest 有，代码未处理 |
| FileProvider | 部分完成 | 配置有，附件分享逻辑未接入 |
| 多模态分享 | 未完成 | 前端和原生都未闭环 |
| Accessibility Service 声明 | 已完成 | Manifest/service/config 存在 |
| Accessibility 授权状态检测 | 未完成 | 固定 false |
| Accessibility session 启动 | 未完成 | startCaptureSession 是 stub |
| 捕获结果回传 React | 未完成 | 没有 notifyListeners/轮询 |
| 前端确认保存捕获回答 | 未完成 | 无 capturedResponse 处理 |
| 未授权降级默认方案 | 部分完成 | 默认手动粘贴可用 |

## 建议修复顺序

1. 先修 Android 工程构建：补 Gradle wrapper、标准 Capacitor settings、确保 `assembleDebug` 可跑。
2. 完成 Share Target 回答回传：处理 `ACTION_SEND` 的 `EXTRA_TEXT` 并传给 React。
3. 完成 Accessibility 授权状态检测和 session 启停。
4. 打通 capturedResponse 回传和前端确认保存。
5. 明确 MVP 是否支持附件；若支持，再实现 FileProvider 附件写入和 `EXTRA_STREAM` 分享。
6. 真机验证 DeepSeek / 豆包对 `ACTION_SEND text/plain` 的实际接收行为。

