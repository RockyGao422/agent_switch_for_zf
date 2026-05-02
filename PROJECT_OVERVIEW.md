# Agent Switch — 项目总览与构建指南

## 项目简介

Agent Switch 是一个安卓 App，允许用户在 DeepSeek 和豆包之间自由切换进行 AI 对话，并保存对话历史。

**核心约束**：纯客户端实现，无后端服务，所有数据存储在用户本地 IndexedDB。

---

## 功能列表

| 功能 | 说明 |
|------|------|
| **Agent 切换** | 默认 DeepSeek（可按安装状态回退豆包），一键切换 |
| **原生桥接** | 检测手机是否安装 DeepSeek/豆包，通过系统分享 Intent 或剪贴板 + 打开 App 传递问题 |
| **会话管理** | 侧边栏会话列表，支持搜索、归档、删除 |
| **多模态输入** | 文本、图片（压缩上传）、文件、语音录制 |
| **回答回传** | 剪贴板读取 / 手动粘贴 / 系统分享回本 App |
| **自动捕获回答**（实验） | 无障碍服务监听目标 App 屏幕文本，识别回答后用户确认保存 |
| **使用统计** | 90 天日历热力图（5 级配色）、Agent 使用对比图 |
| **人格等级** | 8 级（路人甲 → 伪人），按日均提问数计算，带动画进度条 |
| **人格画像标签** | 纯本地关键词提取 + 主题匹配，每日生成可爱略带调侃的人格标签 |
| **设置** | 主题切换、安装状态标记、数据导出/导入（支持合并/覆盖）、清除数据 |
| **PWA** | 可安装到安卓主屏幕，离线可用 |
| **暗色模式** | 全局支持 |

---

## 技术栈

| 层 | 选择 |
|---|------|
| 框架 | React 18 + TypeScript |
| 构建 | Vite 5 |
| 样式 | Tailwind CSS 3 |
| 本地数据库 | Dexie.js 3（IndexedDB 封装） |
| 路由 | React Router 6 |
| 日期 | date-fns |
| 图标 | lucide-react |
| 移动端壳 | Capacitor 8（Android） |
| PWA | vite-plugin-pwa |

---

## 项目结构

```
agent_switch_for_zf/
├── index.html                  # 入口 HTML（含 PWA manifest 链接）
├── package.json                # 依赖与脚本
├── vite.config.ts              # Vite + PWA 配置
├── tailwind.config.js          # Tailwind 主题（含品牌色、动画）
├── capacitor.config.ts         # Capacitor 配置
│
├── public/
│   ├── manifest.json           # PWA Manifest
│   ├── local-web-debug.html    # 调试控制台页面
│   └── icons/                  # PWA 图标
│
├── src/
│   ├── main.tsx                # 入口（PWA Service Worker 注册）
│   ├── App.tsx                 # 路由 + Provider 嵌套
│   ├── index.css               # 全局样式（glass 效果、动画）
│   │
│   ├── types/index.ts          # 所有 TypeScript 类型
│   ├── db/index.ts             # Dexie 数据库 Schema + 初始化
│   │
│   ├── constants/
│   │   ├── agents.ts           # DeepSeek/豆包 配置（包名、候选包名）
│   │   ├── levels.ts           # 人格等级定义
│   │   └── tags.ts             # 主题关键词 + 标签模板
│   │
│   ├── context/
│   │   ├── AppContext.tsx       # 全局状态（侧边栏、主题、Toast）
│   │   ├── AgentContext.tsx     # 当前 Agent + 安装检测状态
│   │   └── ConversationContext.tsx  # 会话列表 + 活跃会话
│   │
│   ├── hooks/
│   │   ├── useMessages.ts      # 消息 CRUD + pending 持久化
│   │   ├── useMediaUpload.ts   # 图片/文件/语音上传
│   │   ├── useAppDetection.ts  # 原生/Web 双通道安装检测
│   │   └── ...
│   │
│   ├── services/
│   │   ├── bridge.ts           # 原生桥接 / Web 降级
│   │   ├── statsCalculator.ts  # 统计聚合 + 等级计算
│   │   ├── tagGenerator.ts     # 人格标签生成
│   │   ├── themeExtractor.ts   # 中文关键词提取
│   │   └── clipboardService.ts # 剪贴板读写
│   │
│   ├── native/
│   │   └── LocalAgentBridge.ts # Capacitor 原生桥 TypeScript 接口
│   │
│   ├── pages/
│   │   ├── ChatPage.tsx        # 主对话页
│   │   ├── StatsPage.tsx       # 统计面板
│   │   └── SettingsPage.tsx    # 设置页
│   │
│   └── components/
│       ├── layout/             # AppShell、Header、BottomNav
│       ├── sidebar/            # 侧边栏 + 会话列表 + 搜索
│       ├── chat/               # 聊天界面组件
│       │   ├── ChatInput.tsx        # 输入框
│       │   ├── MediaInputBar.tsx    # 多媒体按钮
│       │   ├── AttachmentPreview.tsx # 附件预览
│       │   ├── MessageList.tsx      # 消息列表
│       │   ├── MessageBubble.tsx    # 消息气泡
│       │   ├── AgentToggle.tsx      # Agent 切换
│       │   └── BridgeActionPanel.tsx # 桥接面板
│       ├── stats/              # 统计组件
│       └── common/             # Toast、Badge、EmptyState 等
│
├── android/                    # Android 原生工程
│   ├── build.gradle
│   ├── settings.gradle
│   ├── gradle.properties
│   ├── variables.gradle
│   └── app/
│       ├── build.gradle
│       └── src/main/
│           ├── AndroidManifest.xml     # queries + Share Target + 无障碍服务
│           ├── java/com/agentswitch/app/
│           │   ├── MainActivity.kt
│           │   ├── LocalAgentBridgePlugin.kt
│           │   └── AgentResponseAccessibilityService.kt
│           └── res/
│               ├── xml/file_paths.xml
│               ├── xml/agent_response_accessibility_config.xml
│               └── values/strings.xml
│
├── android-custom/             # 自定义原生文件（覆盖到 Capacitor 生成的项目上）
├── scripts/
│   └── android-overlay.sh      # 覆盖脚本
│
├── project_desc.md             # 原始需求文档
├── ANDROID_LOCAL_APP_BRIDGE_PLAN.md  # 原生桥接方案
├── PROJECT_ISSUES_REPORT.md    # 首次问题审查
├── SECOND_REVIEW_REPORT.md     # 二次问题审查
└── BUILD_APK.md                # APK 构建详细指南
```

---

## 开发命令

```bash
npm run dev           # 启动开发服务器 → http://localhost:5173
npm run build         # 生产构建
npm run preview       # 预览构建产物
npm run typecheck     # TypeScript 类型检查
```

---

## 打出 Android APK

### 前置环境
- Android Studio + Java 17
- 配置 `ANDROID_HOME` 和 `JAVA_HOME` 环境变量

### 首次构建
```bash
npm run android:init           # 1. 生成 Capacitor Android 工程
bash scripts/android-overlay.sh # 2. 覆盖自定义原生文件
npm run android:build          # 3. 构建 Web + 同步 + 打出 Debug APK
```

输出：`android/app/build/outputs/apk/debug/app-debug.apk`

### 传到手机
```bash
# USB 安装
adb install android/app/build/outputs/apk/debug/app-debug.apk

# 或 HTTP 下载（手机电脑同 Wi-Fi）
cd android/app/build/outputs/apk/debug/
python3 -m http.server 8888
# 手机浏览器打开 http://<电脑IP>:8888 下载安装
```

### 日常修改后重新打包
```bash
npm run android:build
```

> 手机需开启「允许安装未知来源应用」。详细签名、Release APK 构建见 `BUILD_APK.md`。

---

## 桥接机制

```
用户输入问题 → 点击发送
  │
  ├── 原生 Android（Capacitor）:
  │   ├─ 优先：ACTION_SEND Intent 分享文本/附件到目标 App
  │   ├─ 降级：复制剪贴板 + getLaunchIntentForPackage 打开 App
  │   └─ 不可用：显示下载/网页版
  │
  └── Web/PWA 降级:
      ├─ 桌面：直接 window.open 打开网页版（URL 参数预填）
      └─ 移动端：快速尝试 deep link → 降级网页版

用户获取回答后:
  ├─ 粘贴回答 → 保存
  ├─ 剪贴板读取 → 保存
  ├─ 系统分享回本 App（注册了 SEND intent-filter）
  └─ 无障碍自动捕获（实验，需用户授权）
```

---

## 数据库表

| 表 | 说明 | 索引 |
|----|------|------|
| `conversations` | 会话 | `id`, `agentId`, `updatedAt`, `isArchived` |
| `messages` | 消息（含 agentId、bridge 状态） | `id`, `conversationId`, `agentId`, `createdAt` |
| `dailyStats` | 每日统计 | `date`, `agentId`, `[date+agentId]` |
| `personalityTags` | 人格标签 | `date`, `agentId` |
| `userPreferences` | 用户偏好（单例） | `id=1` |

---

## 调试

- **Web 调试页**：`http://localhost:5173/local-web-debug.html`
- **Android 真机**：`chrome://inspect` 远程调试 WebView
- **Android Logcat**：`adb logcat | grep AgentSwitch`
