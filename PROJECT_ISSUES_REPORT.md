# Agent Switch 项目问题审查报告

生成日期：2026-05-02

## 审查范围

- 阅读了 `README.md`、`project_desc.md`、`package.json`、`vite.config.ts`、`public/manifest.json` 以及 `src/` 下主要业务代码。
- 执行验证：`npm run typecheck` 通过，`npm run build` 通过。
- 本次只生成本报告，未直接修改业务代码。

## 总体结论

当前项目是一个 Vite + React + Dexie 的 PWA/网页实现，能完成基础 UI、对话本地存储、统计页和调试页雏形，但距离项目说明中的“安卓 APP、自动桥接 DeepSeek/豆包问答、多模态提问、安装状态判断、每日统计与人格标签”还有明显差距。

补充前提：项目明确要求纯客户端实现，不允许调用额外后端接口。因此下面所有建议都按“本地 IndexedDB、浏览器/PWA 能力、剪贴板、Web Share、Android Intent/原生壳能力”来收敛，不建议新增服务器、代理服务或第三方模型 API。

最大风险集中在四类：

1. 会话索引和清理逻辑可能导致会话列表为空、孤儿消息、错误活跃会话。
2. 桥接能力目前主要是“复制文本 + 打开 App/网页”；在纯客户端和第三方 App 沙箱限制下，不能承诺自动提交问题或自动读取 AI 回复，需要把能力边界设计清楚。
3. Agent 与消息/会话的数据模型不匹配，切换 Agent 后历史消息、统计和头像容易错乱。
4. 统计与标签生成存在口径错误，不能可靠表达“每天每个 Agent 的会话数量”和“基于当天主题生成标签”。

## 高优先级 Bug

### 1. 会话列表查询可能失效

- 位置：`src/db/index.ts:15`、`src/context/ConversationContext.tsx:28-33`、`src/context/ConversationContext.tsx:56`
- 问题：`conversations` 使用 `isArchived` 建索引，但写入值是 boolean；查询时使用 `.equals(0)`。IndexedDB 索引键对 boolean 兼容性不好，且 `false` 与 `0` 不应混用。
- 影响：新建会话后可能无法被 `.where('isArchived').equals(0)` 查出来，导致侧边栏会话列表为空或归档过滤异常。
- 建议：把 `isArchived` 改为数字 `0/1`，或不对 boolean 建索引并用 `.filter(c => !c.isArchived)`；同时升级 Dexie schema 版本做迁移。

### 2. 直接访问 `/chat/:conversationId` 会额外创建新会话

- 位置：`src/pages/ChatPage.tsx:40-55`
- 问题：路由切换 effect 和“确保会话存在” effect 同一轮渲染都看到 `activeConversationId` 为空；访问 `/chat/123` 时可能先 `switchConversation(123)`，同时又 `createConversation(currentAgentId)`。
- 影响：用户打开历史链接会产生多余空会话，`lastActiveConversationId` 也可能被覆盖。
- 建议：在存在 `conversationId` 路由参数时先校验并加载目标会话，确认无效后再创建新会话。

### 3. 清除、删除、归档会话后偏好状态未同步

- 位置：`src/pages/SettingsPage.tsx:72-81`、`src/context/ConversationContext.tsx:75-95`
- 问题：清除全部数据没有清理 `userPreferences.lastActiveConversationId`；删除或归档当前会话也没有把该字段置空。
- 影响：刷新后可能保留一个已经不存在的 active conversation id；继续发送消息时会写入没有对应 conversation 的孤儿 message。
- 建议：清除/删除/归档当前会话时同步更新 `lastActiveConversationId: null`，并在启动时校验该会话是否存在。

### 4. Agent 切换与消息模型不匹配

- 位置：`src/types/index.ts:24-34`、`src/hooks/useMessages.ts:29-57`、`src/components/chat/MessageBubble.tsx:12-15`
- 问题：`Message` 没有 `agentId` 字段；发送时统计使用 `currentAgentId`，但会话本身只有一个 `conversation.agentId`；渲染助手消息时又使用当前全局 Agent。
- 影响：同一会话中切换 DeepSeek/豆包后，历史助手头像、颜色、统计口径都会跟着当前选择变化，无法判断每条消息实际来自哪个 Agent。
- 建议：给消息或问答回合增加 `agentId`，渲染、统计、桥接完成都以消息自己的 Agent 为准；如果产品不允许混合会话，则切换 Agent 时自动创建/切换到对应会话。

### 5. Pending 回复只能存在内存中

- 位置：`src/hooks/useMessages.ts:9`、`src/hooks/useMessages.ts:64-103`
- 问题：待完成助手消息 id 只存在 `pendingBridgeRef`，页面刷新、路由切换、组件卸载后丢失。
- 影响：用户从 DeepSeek/豆包回来后，即使手动粘贴回答，也可能无法更新原 pending 消息，形成永久“等待回复”。
- 建议：把 pending message id、pending question、agent id 写入 DB 或 URL 状态；恢复页面时查找未完成 pending 消息。

## 桥接与安卓能力问题

### 6. 当前桥接没有真正传递问题内容给目标 App

- 位置：`src/services/bridge.ts:17-35`、`src/services/bridge.ts:55-61`
- 问题：逻辑是先复制剪贴板，再尝试 deep link；deep link/intent URL 本身没有携带问题文本。
- 影响：打开 App 后用户仍需手动粘贴；在不接入额外后端接口的前提下，网页/PWA 无法绕过第三方 App 沙箱直接代替用户完成提问。
- 建议：把当前能力定义为“复制问题并打开目标 App/网页”。如果后续做安卓原生壳，也应只使用客户端能力，例如 Android share intent、文件 URI 授权、剪贴板和用户确认式跳转；不要引入服务器转发或模型 API。

### 7. 多模态附件只保存在本地，未桥接给 Agent

- 位置：`src/pages/ChatPage.tsx:81-115`、`src/services/bridge.ts:11-35`
- 问题：图片、文件、语音附件会被存入消息，但 `launchAgent` 只接收 `questionText`，完全不处理 media。
- 影响：用户以为已向 DeepSeek/豆包发送多模态内容，实际目标 App 只可能收到文本剪贴板。
- 建议：短期 UI 应清楚标注“附件仅本地记录，发送到目标 App 需手动上传”。正式安卓客户端可用纯客户端方式实现文件 URI、MIME type、临时读权限和分享 Intent，但仍需要用户在目标 App 中确认发送。

### 8. 自动读取回答依赖剪贴板，不稳定且权限敏感

- 位置：`src/pages/ChatPage.tsx:57-79`、`src/services/clipboardService.ts:24-43`
- 问题：返回页面后读取剪贴板，并把与原问题不同且长度大于 10 的文本当作 AI 回复。
- 影响：可能误读用户剪贴板上的其他内容；在移动端浏览器/PWA 中也可能被权限限制。纯客户端无法安全读取第三方 App 内部回答，只能依赖用户复制。
- 建议：改为用户显式点击“粘贴回答/从剪贴板读取”，读取后进入确认态再保存；不要把剪贴板自动读取包装成稳定的“自动获取回答”。

### 9. App 安装检测结果多数情况下不会给出 false

- 位置：`src/hooks/useAppDetection.ts:7-39`、`src/pages/ChatPage.tsx:127-128`
- 问题：`detectApps` 初始为 `{ deepseek: null, doubao: null }`，未检测到相关应用时仍保持 `null`；下载提示只在 `false` 时出现。
- 影响：大多数不支持 `getInstalledRelatedApps` 的环境里，用户不会看到“未安装/下载”提示。
- 建议：把状态拆成 `unknown/installed/not_installed`，在 unknown 场景展示“未确认安装，可打开网页或手动标记”的提示。

### 10. 默认 Agent 没有按安装状态回退

- 位置：`src/db/index.ts:31`、`src/context/AgentContext.tsx:38-42`
- 问题：默认始终是 DeepSeek，没有实现“如果用户没有安装 DeepSeek 则默认豆包”。
- 影响：用户只装豆包时，首次体验仍会进入 DeepSeek。
- 建议：首次检测或用户手动标记安装状态后，根据可用 Agent 自动选择默认值并持久化。

## 统计与标签问题

### 11. 等级活跃天数统计口径错误

- 位置：`src/services/statsCalculator.ts:35-43`
- 问题：`activeDays = allStats.length`，而 `dailyStats` 是按 `[date+agentId]` 存的。同一天使用两个 Agent 会算作 2 个活跃天。
- 影响：日均提问、等级进度和活跃天数都可能被低估或高估。
- 建议：按自然日去重计算活跃天数，例如 `new Set(allStats.map(s => s.date)).size`。

### 12. “会话数量”没有真正统计

- 位置：`src/services/statsCalculator.ts:6-32`
- 问题：`sessionCount` 新建当天记录时写为 1，后续只递增 `questionCount`，从未在新会话时累加。
- 影响：项目说明要求“按日期查看每天与豆包、DeepSeek 的会话数量”，当前实际展示的是提问次数。
- 建议：明确区分 `questionCount` 与 `sessionCount`，在创建会话时统计 session，在发送问题时统计 question。

### 13. 每日人格标签没有按 Agent/会话准确取问题

- 位置：`src/components/stats/DailyTag.tsx:31-80`
- 问题：根据当前 Agent 查到统计后，实际取的是当天所有 user messages，没有按 Agent 过滤；消息表也没有 `agentId`，无法正确过滤。
- 影响：DeepSeek 和豆包的标签可能使用同一批问题文本生成，标签主题不准。
- 建议：先修复消息 `agentId`，再按日期 + agentId 查询问题；或产品层改为“当天总体人格标签”。

### 14. 标签缓存不会随当天新问题更新

- 位置：`src/components/stats/DailyTag.tsx:19-29`
- 问题：当天标签一旦生成并缓存，再继续提问也直接读取旧标签。
- 影响：用户当天后续主题变化不会反映在标签上。
- 建议：缓存记录增加 `questionCount`/最后消息时间校验；统计变化后重新生成或提供刷新按钮。

### 15. 热力图月份标签计算错误

- 位置：`src/components/stats/CalendarHeatmap.tsx:59-79`
- 问题：`monthLabels.indexOf({col, label})` 用新对象查找，永远找不到当前对象；同时 `colIndex` 在日期维度递增，不是按周列递增。
- 影响：月份标签间距会错乱，宽屏/横向滚动下尤其明显。
- 建议：计算 label 时保留前一个 label 的列位置；列索引用 week index，而不是每个日期都递增。

### 16. 日期范围存在 UTC/本地时区混用

- 位置：`src/services/statsCalculator.ts:78-80`、`src/utils/date.ts:1-20`
- 问题：统计日期使用 `date-fns format(new Date(), 'yyyy-MM-dd')` 的本地日期，但热力图起点用 `toISOString()` 截取 UTC 日期。
- 影响：中国时区凌晨/深夜可能出现日期偏移，热力图和统计筛选不一致。
- 建议：统一使用本地日期格式化函数，不要在业务日期上用 `toISOString().split('T')[0]`。

## 数据备份与存储问题

### 17. 导出/导入无法可靠恢复媒体和日期类型

- 位置：`src/pages/SettingsPage.tsx:31-67`
- 问题：`Blob` 经 JSON 序列化会丢失内容；`Date` 会变成字符串。
- 影响：导入后附件不可用，`createdAt/updatedAt` 的索引查询、排序、`formatTime` 等可能异常或不一致。
- 建议：导出时把媒体转成 base64 或单独打包；导入时显式把日期字段恢复为 `Date`。

### 18. 导出缺少用户偏好

- 位置：`src/pages/SettingsPage.tsx:31-38`
- 问题：导出包含 conversations/messages/dailyStats/personalityTags，但不包含 `userPreferences`。
- 影响：默认 Agent、安装状态、主题等设置无法恢复。
- 建议：把偏好纳入备份，并在导入时做 schema/version 校验。

### 19. 图片/音频 Object URL 未释放

- 位置：`src/hooks/useMediaUpload.ts:43`、`src/components/chat/MessageMedia.tsx:48`、`src/components/chat/MessageMedia.tsx:63`
- 问题：多处 `URL.createObjectURL` 没有 `URL.revokeObjectURL`。
- 影响：长时间使用、频繁上传/预览媒体会造成内存泄漏。
- 建议：为预览 URL 建立生命周期，在图片加载后或组件卸载时释放。

### 20. 图片压缩缺少错误处理

- 位置：`src/hooks/useMediaUpload.ts:10-44`
- 问题：`compressImage` 只处理 `onload`，没有 `onerror`；canvas context 使用非空断言。
- 影响：损坏图片或浏览器解码失败时 Promise 会一直 pending，上传流程无反馈。
- 建议：增加 `img.onerror`、canvas context 判空、上传失败 toast。

## 设置与偏好问题

### 21. 主题和默认 Agent 没有持久化

- 位置：`src/context/AppContext.tsx:52-65`、`src/pages/SettingsPage.tsx:121-124`
- 问题：主题只存在 React state 和 html class；默认 Agent 按钮只调用 `setCurrentAgentId`，没有更新 `userPreferences.defaultAgentId`。
- 影响：刷新后设置丢失。
- 建议：初始化时读取 DB 偏好；切换主题/默认 Agent 时同步写入 DB。

### 22. 手动切换安装状态后 UI 不刷新

- 位置：`src/hooks/useAppDetection.ts:42-49`、`src/pages/SettingsPage.tsx:156-167`
- 问题：`setAppInstalled` 只写 DB，不更新 `AgentContext` 状态，也没有在点击后调用 `refreshAppStatus`。
- 影响：用户点“未知/已安装/未安装”后界面可能保持旧状态，直到重新检测或刷新。
- 建议：`setAppInstalled` 返回更新结果，Settings 点击后同步刷新 context，或在 context 暴露 setter。

### 23. Toast 自动移除逻辑重复且 id 可能错

- 位置：`src/context/AppContext.tsx:67-73`、`src/components/common/Toast.tsx:22-25`
- 问题：Context 中添加 toast 时用全局 `toastId` 延迟移除“当前最新 id”，Toast 组件内部又有自己的 3 秒定时器。
- 影响：短时间连续 toast 时，旧 toast 的定时器可能移除最新 toast；同时重复 timer 增加不可预测行为。
- 建议：只保留 Toast 组件内部 timer，或在创建时捕获新 id 再定时移除。

## UI/交互优化点

### A. 会话列表位置与说明不一致

- 项目说明写“右侧提供会话列表”，当前实现为左侧 sidebar。
- 建议：桌面端改为右侧常驻/可折叠历史栏，移动端保留抽屉；或更新说明与产品设计保持一致。

### B. 桌面端会话列表默认隐藏，历史检索发现成本高

- 位置：`src/components/sidebar/Sidebar.tsx:19-24`
- 建议：桌面宽屏下默认展示会话列表，或提供明显的“历史”入口和快捷键；搜索框可固定在列表顶部。

### C. 附件删除按钮依赖 hover，移动端不好用

- 位置：`src/components/chat/AttachmentPreview.tsx:25-73`
- 建议：移动端始终显示删除按钮，或使用长按/更多菜单；同时增加上传失败、录音失败、文件过大反馈。

### D. Agent 切换控件在小屏可能挤压标题

- 位置：`src/components/chat/ChatHeader.tsx:13-34`、`src/components/chat/AgentToggle.tsx:8-32`
- 建议：标题区域设置 `min-w-0` 和 `truncate`，小屏可把 AgentToggle 独立到第二行或改为 segmented control 全宽显示。

### E. 统计页卡片过多且视觉层级接近

- 位置：`src/pages/StatsPage.tsx:55-83`
- 建议：把“等级 + 近 90 天摘要”合并为首屏核心区域；热力图、Agent 对比、标签历史用明确分组标题；减少大圆角卡片堆叠。

### F. 热力图移动端可读性不足

- 位置：`src/components/stats/CalendarHeatmap.tsx:81-157`
- 建议：移动端增加选中日期详情面板，而不是仅靠 `title`；增加“今天/近7天/近30天”快速筛选。

### G. 桥接面板需要更清楚地区分自动与手动

- 位置：`src/components/chat/BridgeActionPanel.tsx`
- 建议：主按钮文案从“向 Agent 提问”改成更准确的“复制问题并打开 Agent”；如果无法自动提交，避免让用户误以为已经发送。

### H. 录音失败没有任何反馈

- 位置：`src/hooks/useMediaUpload.ts:103-143`
- 建议：麦克风拒绝授权、浏览器不支持 MediaRecorder、录音为空时给出 toast/inline 状态。

### I. 设置页“安装状态”按钮语义不清

- 位置：`src/pages/SettingsPage.tsx:136-168`
- 建议：把当前状态展示和操作拆开，例如三态 segmented control：未知 / 已安装 / 未安装；避免点击“未知”却直接变“已安装”的隐式行为。

### J. PWA 安装信息未完整启用

- 位置：`vite.config.ts:9-16`、`index.html:1-17`、`public/manifest.json:1-36`
- 问题：`VitePWA` 设置 `manifest: false`，`index.html` 也没有 `<link rel="manifest" href="/manifest.json">`。
- 建议：如果要作为 PWA/安卓安装入口，需要启用并链接 manifest；如果要原生安卓 APP，则补充 Capacitor/Android 工程和权限/intent 配置。两种路线都可以保持纯客户端，不需要新增后端。

## 建议修复顺序

1. 先修会话数据一致性：`isArchived` 查询、lastActiveConversationId 校验、删除/清除同步偏好。
2. 明确 Agent/消息模型：给每条消息或回合记录 `agentId`，确定是否允许同一会话混用 Agent。
3. 重新定义纯客户端桥接能力边界：短期文案改为“复制并打开”，长期做安卓原生分享/Intent/文件授权方案，但不新增后端接口。
4. 修统计口径：自然日去重、区分会话数和提问数、标签按 Agent 取文本。
5. 做设置持久化和备份恢复：主题、默认 Agent、安装状态、日期和媒体序列化。
6. 最后集中 UI 优化：桌面会话栏、小屏标题布局、热力图详情、移动端附件操作、桥接面板文案。
