# Agent Switch 二次 Review 报告

生成日期：2026-05-02

## 审查范围

- 对照 `PROJECT_ISSUES_REPORT.md` 复查了本轮修改后的核心代码。
- 重点覆盖：会话初始化、消息/Agent 数据模型、纯客户端桥接、统计口径、标签生成、备份导入导出、PWA 配置、移动端 UI。
- 执行验证：`npm run typecheck` 通过，`npm run build` 通过。
- 本次只新增本报告，未修改业务代码。

## 已明显改善的点

- `Conversation.isArchived` 已从 boolean 改为 `0/1`，新写入会话与 `.equals(0)` 查询口径一致。
- `Message` 已增加 `agentId`，消息气泡开始按消息自己的 Agent 渲染头像和颜色。
- 桥接面板文案已改为“复制问题并打开”，比上一版更符合纯客户端能力边界。
- 自动读取剪贴板回答已移除，改为用户显式点击读取/粘贴回答。
- 主题、默认 Agent、手动安装状态开始持久化。
- 统计中活跃天数已改为自然日去重，日期筛选也改为本地日期字符串。
- 每日标签已按 `agentId` 查询当天用户问题，并提供刷新入口。
- 导出/导入开始处理媒体 Blob、日期字段和 `userPreferences`。
- PWA manifest 已在 `index.html` 中链接。
- 附件删除按钮、图片压缩失败、录音权限失败等移动端反馈有改善。

## 仍需优先处理的问题

### 1. 启动时仍可能误创建空会话

- 位置：`src/context/ConversationContext.tsx:39-52`、`src/pages/ChatPage.tsx:41-67`
- 严重度：高
- 问题：`ConversationProvider` 在 `initPreferences()` 后立即 `setIsReady(true)`，但如果存在 `lastActiveConversationId`，真正的 `db.conversations.get(...)` 校验仍在另一个异步 `.then()` 中执行。此时 `ChatPage` 看到 `isConversationReady=true` 且 `activeConversationId=null`，会执行 `createConversation(currentAgentId)`。
- 影响：用户刷新应用时，即使原本有上次活跃会话，也可能被创建一个新的空会话，并覆盖 `lastActiveConversationId`。
- 建议：把会话存在性校验 `await` 完成后再 `setIsReady(true)`；或把 `initPreferences` 返回的有效会话 id 一次性设置好。避免在 ready 之前让 `ChatPage` 兜底创建会话。

### 2. `/chat/:conversationId` 没有校验目标会话是否存在

- 位置：`src/pages/ChatPage.tsx:45-50`、`src/hooks/useMessages.ts:49-75`
- 严重度：高
- 问题：只要 URL 参数能 parse 成数字，就直接 `switchConversation(id)`，没有检查 DB 中是否存在这个 conversation。
- 影响：访问 `/chat/999999` 这类不存在的路径后，`activeConversationId` 会变成不存在的 id；用户发送消息会写入没有父会话的孤儿 message，统计也会被计入。
- 建议：路由参数应先 `db.conversations.get(id)` 校验存在且未归档；无效时清空 `lastActiveConversationId` 并创建新会话或跳转 `/chat`。

### 3. 旧数据迁移没有把历史 `isArchived: false` 转成 `0`

- 位置：`src/db/index.ts:14-28`
- 严重度：高
- 问题：Dexie v2 migration 只给历史 messages 补 `agentId`，没有迁移历史 conversations 的 `isArchived`。如果用户已有 v1 数据，旧会话仍可能是 boolean `false`。
- 影响：`refreshConversations()` 查询 `.where('isArchived').equals(0)` 时，历史 `false` 会话可能查不出来，用户升级后会话列表“消失”。
- 建议：在 v2 upgrade 中同时遍历 `conversations`，把 `isArchived === true` 转成 `1`，其余转成 `0`。

### 4. Pending 桥接恢复仍未闭环

- 位置：`src/hooks/useMessages.ts:35-43`、`src/hooks/useMessages.ts:83-111`、`src/pages/ChatPage.tsx:28-39`
- 严重度：中高
- 问题：`useMessages` 读取了 `savedPending`，也暴露了 `getPendingBridge`，但 `ChatPage` 没有使用它们恢复 `showBridge` 和 `pendingQuestion`。同时创建 pending 时写入的 `questionText` 是空字符串。
- 影响：用户复制问题并跳到 DeepSeek/豆包后，如果页面刷新，回到本应用看不到桥接面板，也无法自然粘贴回答完成 pending 消息。
- 建议：创建 pending 时保存真实 `questionText`；`ChatPage` 初始化时，如果 pending 属于当前会话且仍存在，恢复 `pendingQuestion`、`showBridge` 和对应 agent。

### 5. Pending 回答可能写到错误会话的统计/消息数

- 位置：`src/hooks/useMessages.ts:119-150`
- 严重度：中高
- 问题：`completeAssistantMessage` 优先使用 sessionStorage 中的 `messageId`，但没有校验 pending 的 `conversationId` 是否等于当前 hook 的 `conversationId`。随后更新的是该 `msgId`，但递增的是当前 `conversationId` 的 `messageCount`。
- 影响：如果 sessionStorage 中残留了其他会话的 pending，用户在当前会话保存回答时，回答内容可能写到旧 pending 消息，而当前会话 messageCount 被错误 +1。
- 建议：读取 pending 后必须校验 `pending.conversationId === conversationId`；不匹配时忽略或切回原会话处理。

### 6. `sessionCount` 仍没有接入会话创建流程

- 位置：`src/services/statsCalculator.ts:35-60`、`src/context/ConversationContext.tsx:56-71`
- 严重度：中
- 问题：新增了 `incrementSessionCount()`，但项目中没有任何调用点。`createConversation()` 只创建 conversation，不更新 dailyStats。
- 影响：项目说明要求“按日期查看每天与豆包、DeepSeek 的会话数量”，当前 UI 和数据仍主要统计提问次数；`sessionCount` 数据不会随新会话可靠增长。
- 建议：在 `createConversation(agentId)` 成功后调用 `incrementSessionCount(agentId)`；同时避免 `incrementDailyStats()` 在当天第一条问题时把 `sessionCount` 初始化为 1 造成重复口径，最好把 session 和 question 的初始化逻辑拆开。

## 中低优先级问题

### 7. 重新检测应用会覆盖用户手动标记

- 位置：`src/hooks/useAppDetection.ts:7-37`、`src/pages/SettingsPage.tsx:44-48`
- 问题：不支持 `getInstalledRelatedApps` 或检测不到时，`detectApps()` 会写入 `{ deepseek: null, doubao: null }`，覆盖用户手动设置的已安装/未安装。
- 影响：用户刚在设置页标记安装状态，点击“重新检测应用”后可能又回到未知。
- 建议：检测只覆盖明确检测到 `true` 的项；无法检测时保留旧值，并更新 `lastDetectionAt`。

### 8. Toast 关闭按钮可能不可点击

- 位置：`src/components/common/Toast.tsx:44-47`
- 问题：`ToastContainer` 设置了 `pointer-events-none`，子元素没有显式 `pointer-events-auto`。
- 影响：Toast 上的关闭按钮可能无法响应点击，只能等自动消失。
- 建议：给 Toast 根节点或 ToastContainer 内部 children 包一层 `pointer-events-auto`。

### 9. 备份导入没有清理被移除的数据

- 位置：`src/pages/SettingsPage.tsx:122-140`
- 问题：导入使用 `bulkPut`/`put` 直接合并，不会删除当前库中备份文件不存在的旧 conversations/messages/stats。
- 影响：用户以为“恢复备份”，实际会把备份和当前本地数据混合，可能产生重复或幽灵数据。
- 建议：导入前提供“合并导入 / 覆盖恢复”选择；覆盖恢复需要先清空相关表，再 bulkPut。

### 10. 热力图月份标签仍有轻微布局风险

- 位置：`src/components/stats/CalendarHeatmap.tsx:82-112`
- 问题：月份标签 offset 用固定 `15px` 估算，但格子宽度、gap、weekday label 和不同字体都可能让标签错位。
- 影响：功能可用，但视觉标签和列对齐仍可能偏差。
- 建议：用 CSS grid 共享列宽，或直接让月份 label 渲染成和 week column 同宽的网格单元。

## 验证结果

- `npm run typecheck`：通过。
- `npm run build`：通过。

## 建议修复顺序

1. 先修启动 ready 竞态和路由 conversation id 校验，避免继续产生空会话/孤儿消息。
2. 补 Dexie v2 conversations 迁移，确保老用户升级后历史会话可见。
3. 闭环 pending bridge：保存真实问题、恢复桥接面板、校验 pending conversation id。
4. 接入 `incrementSessionCount()`，并明确统计页展示的是“提问数”还是“会话数”。
5. 处理重新检测覆盖手动安装状态、Toast 点击和导入覆盖/合并语义。

