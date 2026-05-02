# 基于用户手机已安装豆包 / DeepSeek App 的本机桥接方案

生成日期：2026-05-02

## 目标

不使用豆包 / DeepSeek 官方模型 API，也不新增模型后端。

目标改为：

1. 在用户安卓手机上检测是否安装了豆包或 DeepSeek。
2. 如果已安装，尽量把用户在本 APP 中输入的问题交给手机上的豆包 / DeepSeek App。
3. 用户在目标 App 中获取回答后，把回答回到本 APP 保存和展示。
4. 所有对话历史、统计、标签仍保存在本地 IndexedDB。

## 关键结论

### 可以做到

- 原生 Android 检测指定 package 是否安装。
- 原生 Android 拉起指定 App。
- 用 Android `ACTION_SEND` / Sharesheet 尝试把文本、图片、文件分享给目标 App。
- 把问题复制到剪贴板，然后打开目标 App，用户手动粘贴。
- 本 APP 注册为分享目标，让用户从 DeepSeek / 豆包把回答分享回本 APP。
- 用户复制回答后，回到本 APP 点击“读取剪贴板”保存。

### 不能稳定保证

- 不能在后台直接控制第三方 App 自动点击发送。
- 不能绕过第三方 App 沙箱读取它的聊天回答。
- 不能保证豆包 / DeepSeek 一定支持外部 `ACTION_SEND` 文本并进入聊天输入框。
- 不能保证目标 App 会把回答自动回调给本 APP。

因此，纯本机 App 桥接的可落地体验更像：

> 本 APP 负责检测、复制/分享问题、拉起目标 App、保存 pending 状态；用户在目标 App 中确认发送和复制/分享回答回来。

如果要做到“回答自动回填”，可以在用户明确授权后增加 Accessibility Service 作为增强路径：只在用户发起桥接后的短时间窗口内监听 DeepSeek / 豆包前台 UI，捕获疑似回答后回到本 APP 确认保存。未授权或监听失败时，必须降级到默认的复制/分享回填方案。

## 当前 Web/PWA 方案的限制

当前项目是 Vite + React PWA。仅靠浏览器能力检测任意已安装 App 并不可靠。

- `navigator.getInstalledRelatedApps()` 只能检测与当前 Web App 建立关联关系的 App/PWA，不适合作为检测任意第三方 App 的通用方案。
- Android 11 起有 Package Visibility 限制，查询已安装 App 需要在原生 Android manifest 中声明 `<queries>`。
- 浏览器不能随意调用 Android `PackageManager`、`queryIntentActivities()`、`getLaunchIntentForPackage()` 等原生 API。

所以如果要稳定实现“检测用户手机是否安装豆包 / DeepSeek”，需要把项目封装成 Android 原生 App 或混合 App：

- Capacitor Android。
- 原生 Android + WebView。
- TWA + 原生 companion 能力，但 TWA 对原生桥能力较弱，不是首选。

## 官方 Android 能力依据

- Android Package Visibility：Android 11+ 默认过滤其他已安装 App 的可见性，需要通过 manifest `<queries>` 声明可见 package 或 intent。
  - https://developer.android.com/training/package-visibility
- Android PackageManager：可通过 package 查询、启动 intent 等方式与已安装应用交互。
  - https://developer.android.com/reference/android/content/pm/PackageManager
- Android Intents：Intent 用于启动其他 App activity，携带 action/data/extras。
  - https://developer.android.com/guide/components/intents-filters
- Android 分享数据：`ACTION_SEND` 可向其他 App 发送文本或文件，系统会展示可处理该 MIME type 的应用。
  - https://developer.android.com/training/sharing/send
- Web `getInstalledRelatedApps()` 的适用范围有限，只能检测 related apps。
  - https://developer.mozilla.org/en-US/docs/Web/API/Navigator/getInstalledRelatedApps

## 目标 App 包名

目前可先按以下包名实现，并保留可配置能力：

- DeepSeek：`com.deepseek.chat`
  - Google Play URL 使用该 id：https://play.google.com/store/apps/details?id=com.deepseek.chat
- 豆包：`com.larus.nova`
  - Google Play 数据安全页使用该 id：https://play.google.com/store/apps/datasafety?id=com.larus.nova

注意：

- 当前项目里豆包 package 写的是 `com.lark.bot`，这很可能不适用于 Google Play 版豆包。
- 国内不同应用市场可能存在不同包名或渠道包，需要真机验证。
- 建议把包名做成远端不可用时的本地配置项，至少支持多候选 package：

```ts
const AGENT_PACKAGES = {
  deepseek: ['com.deepseek.chat'],
  doubao: ['com.larus.nova', 'com.lark.bot']
};
```

## Android 原生侧需要新增的能力

### 1. Manifest package visibility

在 Android manifest 中声明可见包名和分享 intent 查询：

```xml
<manifest>
  <queries>
    <package android:name="com.deepseek.chat" />
    <package android:name="com.larus.nova" />
    <package android:name="com.lark.bot" />

    <intent>
      <action android:name="android.intent.action.SEND" />
      <data android:mimeType="text/plain" />
    </intent>
    <intent>
      <action android:name="android.intent.action.SEND" />
      <data android:mimeType="image/*" />
    </intent>
    <intent>
      <action android:name="android.intent.action.SEND_MULTIPLE" />
      <data android:mimeType="*/*" />
    </intent>
  </queries>
</manifest>
```

不建议申请 `QUERY_ALL_PACKAGES`，因为权限敏感且上架审核严格。本项目只需要查询豆包 / DeepSeek 两类目标 App，声明具体 package 更合适。

### 2. JS Bridge / Capacitor Plugin

需要给 React 层暴露一个原生桥：

```ts
interface LocalAgentBridge {
  detectInstalledAgents(): Promise<{
    deepseek: AgentInstallState;
    doubao: AgentInstallState;
  }>;

  canShareToAgent(input: {
    agentId: 'deepseek' | 'doubao';
    mimeType: string;
  }): Promise<{ supported: boolean; reason?: string }>;

  sendQuestionToAgent(input: {
    agentId: 'deepseek' | 'doubao';
    text: string;
    attachments?: NativeAttachment[];
    mode: 'share' | 'clipboard_open';
  }): Promise<BridgeLaunchResult>;

  openAgent(input: {
    agentId: 'deepseek' | 'doubao';
  }): Promise<BridgeLaunchResult>;
}
```

安装状态建议：

```ts
type AgentInstallState =
  | { installed: true; packageName: string; versionName?: string; versionCode?: number }
  | { installed: false; packageNameCandidates: string[] }
  | { installed: null; reason: 'not_supported' | 'permission_limited' | 'unknown' };
```

### 3. App 检测实现

原生 Android 逻辑：

```kotlin
fun isPackageInstalled(packageName: String): Boolean {
    return try {
        packageManager.getPackageInfo(packageName, 0)
        true
    } catch (e: PackageManager.NameNotFoundException) {
        false
    }
}
```

检测流程：

1. 遍历该 Agent 的候选 package。
2. 用 `PackageManager.getPackageInfo()` 判断是否安装。
3. 记录命中的 packageName、版本号。
4. 写入前端状态和 IndexedDB。

### 4. 发送文本到目标 App

优先策略：

1. `ACTION_SEND` + `setPackage(packageName)` 尝试直接把文本分享给目标 App。
2. 如果目标 App 没有匹配 Activity，则走系统 Sharesheet。
3. 如果分享也不可用，则复制到剪贴板并打开目标 App。

示例：

```kotlin
val sendIntent = Intent(Intent.ACTION_SEND).apply {
    type = "text/plain"
    putExtra(Intent.EXTRA_TEXT, questionText)
    setPackage(targetPackageName)
}

if (sendIntent.resolveActivity(packageManager) != null) {
    startActivity(sendIntent)
} else {
    val chooser = Intent.createChooser(
        Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_TEXT, questionText)
        },
        "发送给 AI 助手"
    )
    startActivity(chooser)
}
```

注意：

- 即使目标 App 接收分享，它也可能只打开分享预览，而不是聊天输入框。
- 即使文本进入输入框，也通常需要用户点击发送。
- 不能假设分享成功就等于模型已开始回答。

### 5. 复制并打开 fallback

如果目标 App 不支持 `ACTION_SEND`：

1. 原生侧复制问题到剪贴板。
2. 调用 `getLaunchIntentForPackage(packageName)` 打开目标 App。
3. 前端显示明确指引：“问题已复制，请在目标 App 中粘贴并发送”。

示例：

```kotlin
val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
clipboard.setPrimaryClip(ClipData.newPlainText("AI question", questionText))

val launchIntent = packageManager.getLaunchIntentForPackage(targetPackageName)
if (launchIntent != null) {
    startActivity(launchIntent)
}
```

### 6. 多模态附件桥接

图片 / 文件不能直接用 Web Blob 给第三方 App，需要原生侧提供可分享 URI。

实现要点：

- 把附件写入 app cache。
- 用 `FileProvider` 暴露 `content://` URI。
- 给 intent 添加 `FLAG_GRANT_READ_URI_PERMISSION`。
- 单文件用 `ACTION_SEND` + `EXTRA_STREAM`。
- 多文件用 `ACTION_SEND_MULTIPLE` + `ArrayList<Uri>`。
- MIME type 要按文件真实类型设置。

示例：

```kotlin
val intent = Intent(Intent.ACTION_SEND).apply {
    type = "image/*"
    putExtra(Intent.EXTRA_STREAM, contentUri)
    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    setPackage(targetPackageName)
}
```

限制：

- 豆包 / DeepSeek 是否接受来自外部分享的图片/文件，需要真机验证。
- 语音文件可能只会作为普通文件分享，不等同于目标 App 的语音输入。
- 文件太大可能被目标 App 拒绝或系统限制。

### 7. 回答回传方式

没有官方 API 时，目标 App 不会主动把模型回答回传给本 APP。可行方案有三种。

#### 方案 A：用户复制回答，回到本 APP 粘贴

当前最稳妥。

流程：

1. 本 APP 创建 pending assistant message。
2. 用户在豆包 / DeepSeek 中获取回答。
3. 用户复制回答。
4. 回到本 APP，点击“读取剪贴板”或手动粘贴。
5. 本 APP 保存回答。

优点：

- 实现简单。
- 不依赖目标 App 是否支持分享回答。
- 合规风险低。

缺点：

- 需要用户多一步操作。

#### 方案 B：本 APP 注册 Android Share Target

让本 APP 支持接收系统分享：

```xml
<intent-filter>
  <action android:name="android.intent.action.SEND" />
  <category android:name="android.intent.category.DEFAULT" />
  <data android:mimeType="text/plain" />
</intent-filter>
```

流程：

1. 用户在目标 App 中选择回答文本。
2. 点击分享。
3. 选择本 APP。
4. 本 APP 接收 `Intent.EXTRA_TEXT`，匹配当前 pending message 并保存。

优点：

- 比手动复制更自然。
- 仍然不需要后端或官方 API。

缺点：

- 取决于目标 App 是否支持分享回答文本。
- 用户仍需手动触发分享。

#### 方案 C：Accessibility Service

通过无障碍服务观察目标 App UI、填入问题、点击发送、读取回答。

本项目可将它作为“用户授权后的增强方案”，但不作为唯一方案。

适用边界：

- 用户必须主动开启无障碍权限。
- 只监听 DeepSeek / 豆包包名。
- 只在用户从本 APP 发起一次提问后进入监听窗口，例如 2-5 分钟。
- 只提取目标 App 当前聊天页面的可见文本。
- 捕获到疑似回答后，先在本 APP 弹出确认，不自动静默写入。
- 用户不授权、授权关闭、监听超时、解析失败时，降级到“复制/分享回答回本 APP”。

不建议用它自动点击发送。发送仍优先走 `ACTION_SEND` 或剪贴板 + 打开 App，避免对第三方 UI 做点击自动化。

## 用户授权后的 UI 监听增强方案

### 总体流程

1. 用户在本 APP 输入问题并选择 DeepSeek / 豆包。
2. 本 APP 创建 user message 和 pending assistant message。
3. 本 APP 使用分享 Intent 或剪贴板 + 打开 App 交给目标 App。
4. 如果用户已开启“自动捕获回答”权限：
   - 启动一次短时监听 session。
   - 只监听当前目标 App package。
   - 识别聊天页面新增文本。
   - 捕获疑似回答后保存到本地候选区。
   - 拉回或提示用户回到本 APP。
   - 展示“检测到疑似回答，是否保存？”确认框。
5. 如果用户未授权或监听失败：
   - 显示默认指引：复制回答或分享回答回本 APP。

### 权限入口

设置页新增开关：

```txt
自动捕获回答（实验）
开启后，本 APP 会在你主动跳转到 DeepSeek/豆包提问后的短时间内，通过 Android 无障碍服务识别目标 App 当前屏幕上的回答文本。不会长期监听其他 App。
```

点击开启时：

1. 展示说明弹窗。
2. 用户确认后跳转 Android 无障碍设置页。
3. 用户手动开启服务。
4. 回到本 APP 后检测服务是否启用。

必须提供：

- 关闭入口。
- 权限用途说明。
- “未授权时仍可手动粘贴/分享回答”的说明。

### Accessibility Service 监听范围

Android manifest 需要声明无障碍服务：

```xml
<service
  android:name=".AgentResponseAccessibilityService"
  android:permission="android.permission.BIND_ACCESSIBILITY_SERVICE"
  android:exported="false">
  <intent-filter>
    <action android:name="android.accessibilityservice.AccessibilityService" />
  </intent-filter>
  <meta-data
    android:name="android.accessibilityservice"
    android:resource="@xml/agent_response_accessibility_config" />
</service>
```

配置示例：

```xml
<accessibility-service
  android:accessibilityEventTypes="typeWindowStateChanged|typeWindowContentChanged|typeViewTextChanged"
  android:accessibilityFeedbackType="feedbackGeneric"
  android:canRetrieveWindowContent="true"
  android:notificationTimeout="300"
  android:description="@string/accessibility_service_description" />
```

注意：

- 不应声明或使用手势注入能力作为主路径。
- 不做全局长期采集。
- 运行时根据当前 pending session 判断是否处理事件。

### 监听 session 设计

原生侧维护一次性监听 session：

```kotlin
data class CaptureSession(
    val sessionId: String,
    val agentId: String,
    val packageName: String,
    val conversationId: Long,
    val pendingMessageId: Long,
    val questionText: String,
    val startedAt: Long,
    val expiresAt: Long,
    val baselineTexts: Set<String>
)
```

启动条件：

- 用户刚从本 APP 发起桥接。
- 当前 Agent 已安装。
- 用户已开启无障碍服务。
- 用户同意本次捕获。

结束条件：

- 捕获到回答并用户确认保存。
- 超过超时时间。
- 用户返回本 APP 并取消。
- 目标 App package 不匹配。
- App 进程被杀后 session 过期。

### 回答识别策略

不能依赖单一 UI 结构，建议多层判断：

1. 只处理 `event.packageName` 等于目标 package。
2. 递归读取 `rootInActiveWindow` 的文本节点。
3. 建立 baseline：进入目标 App 后首次读取当前屏幕文本，避免把历史聊天误判为新回答。
4. 后续 content change 时做 diff，找新增的大段文本。
5. 排除：
   - 用户原问题文本。
   - “复制”“分享”“重新生成”“赞”“踩”等操作按钮。
   - 过短文本。
   - 输入框内容。
6. 等待文本稳定，例如 1.5-3 秒没有新增字符后认为回答完成。
7. 捕获后返回候选文本，不直接静默写入。

候选判断：

```txt
候选回答满足：
- 长度 > 20 字
- 与用户问题不完全相同
- 最近 3 秒内持续增长或稳定
- 位于目标 App 前台窗口
- 不属于常见按钮/菜单文案
```

### 前端确认保存

收到候选回答后，本 APP 应展示确认界面：

```txt
检测到来自 DeepSeek 的疑似回答

[回答文本预览]

保存到当前会话 / 重新捕获 / 手动粘贴 / 丢弃
```

只有用户点击“保存到当前会话”后，才更新 pending assistant message。

如果 pending message 已不存在：

- 提示用户选择会话。
- 或创建一条新的 assistant message，但必须标明来源。

### 降级策略

任何情况下都必须可降级：

- 用户未开启无障碍权限：走复制/分享回填。
- 目标 App 未安装：显示下载或网页入口。
- 目标 App 不支持分享：走剪贴板 + 打开 App。
- 监听超时：提示用户复制/分享回答回本 APP。
- 捕获文本置信度低：只填入确认框，不自动保存。
- 用户拒绝保存：保留 pending，可继续手动粘贴。

### 隐私与合规要求

因为无障碍服务可以读取屏幕文本，必须做强约束：

- 首次启用前明确说明读取范围和用途。
- 只在用户主动发起桥接后短时启用捕获逻辑。
- 只处理 DeepSeek / 豆包 package。
- 不上传捕获文本。
- 不记录非目标 App 文本。
- 捕获候选只保存在本地。
- 捕获前后给出明显状态提示。
- 提供关闭入口和权限撤销指引。

建议文案：

```txt
自动捕获回答需要 Android 无障碍权限。
开启后，本 APP 只会在你主动跳转到 DeepSeek/豆包提问后的短时间内，读取目标 App 当前屏幕上的文字，用于识别 AI 回答并保存到本地会话。
本 APP 不会长期监听其他应用，也不会上传捕获内容。
你可以随时关闭该权限；关闭后仍可手动复制或分享回答回来。
```

### 风险

- DeepSeek / 豆包 UI 改版会导致识别失败。
- 目标 App 使用 WebView、Canvas 或自绘控件时，文本可能不可访问。
- 长回答需要滚动，未出现在屏幕上的内容无法捕获。
- 多轮回答、重新生成、联网搜索结果等复杂 UI 容易误判。
- Google Play 对无障碍服务用途审核严格，需要清晰披露并保证功能与用户可见利益直接相关。

### 不做的事情

- 不自动点击第三方 App 的发送按钮。
- 不长期后台监听所有 App。
- 不读取非 DeepSeek / 豆包 package 的文本。
- 不静默保存捕获文本。
- 不上传捕获文本到服务器。
- 不绕过用户授权。


## 前端流程改造

### 发送问题

当前 React 侧应改为：

1. 用户点击发送。
2. 保存 user message。
3. 创建 assistant pending message。
4. 调用 `LocalAgentBridge.sendQuestionToAgent()`。
5. 根据返回结果展示状态：
   - `shared_to_agent`：已分享给目标 App，请确认发送。
   - `opened_with_clipboard`：已复制并打开，请粘贴发送。
   - `not_installed`：显示下载/网页版。
   - `unsupported`：显示手动操作。

示例状态：

```ts
type BridgeStatus =
  | 'pending_user_send'
  | 'shared_to_agent'
  | 'opened_with_clipboard'
  | 'waiting_for_user_response'
  | 'completed'
  | 'failed';
```

### 保存回答

建议保留两个入口：

- “读取剪贴板”
- “粘贴回答”

同时新增：

- “从系统分享接收回答”

如果从 Android share target 收到文本：

1. 检查是否存在 pending message。
2. 如果只有一个 pending，直接填入确认框。
3. 如果多个 pending，让用户选择归属会话。
4. 用户确认后保存。

## 数据结构建议

`Message` 建议增加：

```ts
interface Message {
  bridgeMethod?: 'share_intent' | 'clipboard_open' | 'manual_paste' | 'share_back';
  bridgeStatus?: BridgeStatus;
  externalPackageName?: string;
  pendingQuestionText?: string;
  sentToExternalAt?: Date;
  returnedFromExternalAt?: Date;
}
```

`UserPreferences` 建议增加：

```ts
interface UserPreferences {
  detectedPackages?: {
    deepseek?: {
      installed: boolean | null;
      packageName?: string;
      versionName?: string;
      lastCheckedAt?: Date;
    };
    doubao?: {
      installed: boolean | null;
      packageName?: string;
      versionName?: string;
      lastCheckedAt?: Date;
    };
  };
}
```

## UI 文案建议

不要使用：

- “已发送给 DeepSeek”
- “正在等待 DeepSeek 返回”
- “自动获取回答”

建议使用：

- “已复制问题并打开 DeepSeek，请粘贴后发送”
- “已通过系统分享打开豆包，请在豆包中确认发送”
- “获取回答后复制或分享回本 APP”
- “等待你粘贴回答”

这样更符合系统能力边界，也避免用户误解。

## 测试计划

### 真机矩阵

- Android 10
- Android 11
- Android 12
- Android 13
- Android 14
- Android 15/16 设备如有

### App 矩阵

- 仅安装 DeepSeek。
- 仅安装豆包。
- 两者都安装。
- 两者都未安装。
- 安装国内市场版豆包。
- 安装 Google Play 版豆包。

### 测试用例

1. 检测安装状态是否准确。
2. 卸载 / 安装后重新检测是否更新。
3. DeepSeek 是否支持 `ACTION_SEND text/plain`。
4. 豆包是否支持 `ACTION_SEND text/plain`。
5. 分享文本是否进入聊天输入框。
6. 是否需要用户手动点击发送。
7. 图片分享是否被目标 App 接收。
8. 文件分享是否被目标 App 接收。
9. 用户复制回答后，本 APP 是否能保存到正确 pending message。
10. 用户分享回答回本 APP 时，是否能匹配到正确会话。
11. 切换 Agent 后 pending 状态是否准确。
12. 应用被系统杀掉后，pending 是否可恢复。

## 实现路线

### 阶段 1：Android 壳 + 安装检测

- 引入 Capacitor Android 或原生 Android WebView。
- 实现 `detectInstalledAgents()`。
- 修正豆包包名候选。
- 设置页展示真实安装状态和版本号。

### 阶段 2：文本分享 / 剪贴板打开

- 实现 `sendQuestionToAgent()`。
- 优先 `ACTION_SEND`，失败 fallback 到剪贴板 + 打开 App。
- 前端保存 pending message。
- 明确 UI 指引。

### 阶段 3：回答回传

- 保留手动粘贴。
- 增加读取剪贴板确认。
- 原生 App 注册 `ACTION_SEND text/plain`，支持目标 App 分享回答回本 APP。

### 阶段 4：多模态

- 接入 FileProvider。
- 支持图片分享。
- 支持文件分享。
- 对目标 App 不支持的类型给出明确提示。

### 阶段 5：稳定性和体验

- pending 恢复。
- 多会话 pending 匹配。
- 安装状态缓存和重新检测。
- 错误归因。
- 真机兼容测试。

## 推荐最小可行版本

如果要最快实现一个可靠版本：

1. 做 Android 原生壳。
2. 检测 `com.deepseek.chat` 和 `com.larus.nova`。
3. 用户发送时：
   - 先保存 user message。
   - 创建 pending assistant message。
   - 复制问题到剪贴板。
   - 打开对应 App。
4. 用户从目标 App 复制回答。
5. 回到本 APP 点击“粘贴回答/读取剪贴板”保存。

这个 MVP 不承诺自动发送，也不承诺自动读取回答，但稳定、合规、实现成本低。

随后再尝试加入 `ACTION_SEND`，如果目标 App 真机验证支持，再把它作为优先路径。

## 需要修改的项目模块

- `src/constants/agents.ts`
  - 修正 / 扩展 package candidates。
- `src/hooks/useAppDetection.ts`
  - 从 Web 检测改成调用 Android bridge。
- `src/services/bridge.ts`
  - 从 deep link iframe 改成 Android bridge。
- `src/pages/ChatPage.tsx`
  - 发送后进入 pending user action 状态。
- `src/components/chat/BridgeActionPanel.tsx`
  - 改为本机 App 指引和回答回填。
- `src/hooks/useMessages.ts`
  - pending message 持久化和恢复。
- Android 原生工程
  - Manifest `<queries>`。
  - Bridge plugin。
  - Share target。
  - FileProvider。

## 结论

不使用官方 API / 模型时，最现实的方案是“本机 Android App 桥接”：

- 用原生 Android 检测豆包 / DeepSeek 是否安装。
- 用分享 Intent 或剪贴板 + 打开 App 把问题交给目标 App。
- 用户在目标 App 中确认发送。
- 用户复制或分享回答回本 APP。
- 本 APP 保存和展示回答。

这条路线可以保持无后端、无模型 API、使用用户手机上已安装的 App。但它无法保证完全后台自动发送和自动回收回答；这是 Android 沙箱和第三方 App 能力边界决定的。
