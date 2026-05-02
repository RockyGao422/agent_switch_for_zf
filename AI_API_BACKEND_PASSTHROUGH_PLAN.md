# 豆包 / DeepSeek 后台透传调用实现方案

生成日期：2026-05-02

## 目标

把当前“复制问题并打开豆包/DeepSeek App”的桥接模式，升级为：

1. 用户在本 APP 输入问题。
2. APP 后台把用户问题和历史上下文发送到豆包或 DeepSeek 的官方模型 API。
3. APP 接收模型返回，并直接展示、保存到本地对话历史。

这会改变当前项目的关键前提：原项目是纯客户端、本地存储、无额外后端；而“隐藏密钥并后台调用模型 API”通常必须新增服务端或 Serverless 代理，否则 API Key 会暴露在前端包里。

## 核心判断

### 不能直接后台操作用户手机里的豆包/DeepSeek App

Android / 浏览器 / PWA 无法在后台控制第三方 App 完成发送和读取回答。第三方 App 的聊天窗口、登录态、回答内容都在各自沙箱内，除非对方提供公开 API 或 Android intent 协议支持，否则不能可靠、合规地直接操控。

因此要实现后台透传，正确路径是接入官方模型 API：

- DeepSeek：使用 DeepSeek API 的 `/chat/completions`。
- 豆包：使用火山引擎火山方舟的对话 Chat API / OpenAI 兼容调用能力。

### 推荐方案：新增轻量后端代理

如果使用项目方统一的 API Key，必须新增后端代理。

原因：

- 前端环境变量会被打包进 JS，无法保密。
- 直接在前端调用模型 API 会暴露 API Key、成本账户和限流资源。
- 需要做鉴权、限流、审计、错误归一化、成本控制、内容脱敏和超时重试。

可选形态：

- Node.js / Express / Fastify 服务。
- Next.js / Remix API Route。
- Cloudflare Workers / Vercel Functions / Netlify Functions。
- Android 原生端直连仅适合“用户自带 API Key”模式，不适合项目方统一 Key。

## 官方 API 依据

- DeepSeek 官方文档说明其 API 使用 OpenAI/Anthropic 兼容格式，OpenAI base URL 为 `https://api.deepseek.com`，示例调用 `/chat/completions`，并需要 API Key。
  - https://api-docs.deepseek.com/
- 火山方舟官方文档包含“对话(Chat) API”“Base URL及鉴权”“兼容 OpenAI SDK”等 API 参考入口。
  - https://www.volcengine.com/docs/82379/1494384
  - https://www.volcengine.com/docs/82379/1298459
  - https://www.volcengine.com/docs/82379/1330626

具体模型名、endpoint id、计费和多模态参数需要以控制台和最新官方文档为准。

## 需要新增的实现

### 1. 供应商账号和密钥

需要准备：

- DeepSeek Platform 账号和 API Key。
- 火山引擎账号，开通火山方舟。
- 豆包模型推理接入点或可调用模型 ID。
- API Key / AKSK / endpoint id 等配置。
- 计费预算、限流配额、失败告警。

建议环境变量：

```bash
DEEPSEEK_API_KEY=...
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-v4-pro

ARK_API_KEY=...
ARK_BASE_URL=https://ark.cn-beijing.volces.com/api/v3
ARK_DOUBAO_MODEL=...
```

注意：DeepSeek 文档显示旧 `deepseek-chat` / `deepseek-reasoner` 将废弃，应使用官方当前推荐模型名。豆包模型名或推理接入点需从火山方舟控制台确认。

### 2. 新增后端代理接口

建议接口：

```http
POST /api/chat
Content-Type: application/json
Authorization: Bearer <app-user-token>
```

请求体：

```json
{
  "provider": "deepseek",
  "conversationId": 123,
  "messages": [
    { "role": "system", "content": "你是一个有帮助的助手。" },
    { "role": "user", "content": "你好" }
  ],
  "stream": true,
  "attachments": []
}
```

响应：

- 非流式：返回统一结构。
- 流式：推荐 Server-Sent Events，前端边接收边渲染。

统一响应结构：

```json
{
  "provider": "deepseek",
  "model": "deepseek-v4-pro",
  "content": "模型回答",
  "reasoningContent": "",
  "usage": {
    "promptTokens": 100,
    "completionTokens": 200,
    "totalTokens": 300
  },
  "rawRequestId": "provider-request-id"
}
```

后端职责：

- 校验用户权限和请求大小。
- 根据 `provider` 选择 DeepSeek 或豆包。
- 注入对应 API Key。
- 转换 provider-specific 参数。
- 把 provider 错误归一化。
- 支持超时、取消、重试和流式转发。
- 禁止把 API Key 下发给前端。

### 3. Provider Adapter 层

后端建议抽象：

```ts
interface ChatProvider {
  id: 'deepseek' | 'doubao';
  createChatCompletion(input: NormalizedChatInput): Promise<NormalizedChatResult>;
  streamChatCompletion(input: NormalizedChatInput): AsyncIterable<ChatDelta>;
}
```

DeepSeek adapter：

- OpenAI-compatible `/chat/completions`。
- base URL：`https://api.deepseek.com`。
- Header：`Authorization: Bearer ${DEEPSEEK_API_KEY}`。

Doubao adapter：

- 火山方舟 Chat API 或 OpenAI-compatible SDK。
- base URL 和 model / endpoint id 以火山方舟控制台为准。
- Header：按火山方舟 API Key 鉴权要求设置。

归一化的好处：

- 前端无需关心不同供应商字段。
- 后续可以加模型切换、失败 fallback、统一统计。

### 4. 前端调用链改造

当前关键流程需要改：

- `BridgeActionPanel` 不再作为主流程，变为 fallback。
- `ChatInput` 发送后直接调用 `/api/chat`。
- `useMessages` 增加发送状态：`sending`、`streaming`、`completed`、`failed`。
- `Message.bridgeStatus` 建议改为更通用的 `deliveryStatus` 或增加 `providerStatus`。
- 流式响应时先创建 assistant message，再持续 append delta。
- 错误时允许重试同一问题。

建议新增 service：

```txt
src/services/modelApiClient.ts
```

职责：

- 调用 `/api/chat`。
- 处理 SSE 流。
- 把 delta 回调给 hook。
- 统一错误提示。

### 5. 数据结构调整

建议扩展 `Message`：

```ts
interface Message {
  id?: number;
  conversationId: number;
  agentId: AgentId;
  provider: 'deepseek' | 'doubao';
  model?: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  reasoningContent?: string;
  media?: MediaAttachment[];
  status?: 'local' | 'sending' | 'streaming' | 'completed' | 'failed';
  errorMessage?: string;
  requestId?: string;
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  };
  createdAt: Date;
  updatedAt?: Date;
}
```

建议扩展 `Conversation`：

```ts
interface Conversation {
  provider: 'deepseek' | 'doubao';
  model?: string;
  lastRequestAt?: Date;
}
```

需要 Dexie schema 迁移。

### 6. 上下文组装

模型 API 通常需要传入历史 messages，而不是只传当前问题。

需要实现：

- 从 IndexedDB 读取当前会话最近 N 条消息。
- 过滤空 pending 消息和失败消息。
- 控制上下文长度。
- 按 provider 能力选择模型上下文窗口。
- 超长时裁剪、摘要或只保留最近轮次。

最小可行方案：

- 只发送最近 20 条 user/assistant 文本消息。
- 附件先不传，只在本地展示。
- 超过长度时从最早消息开始裁剪。

增强方案：

- 本地记录每条消息 token 估算。
- 增加“会话摘要”消息。
- 不同模型配置不同上下文上限。

### 7. 多模态支持

当前项目已有图片、文件、语音附件，但直接接入模型 API 后，多模态要重新设计。

建议分阶段：

#### 第一阶段：文本透传

- 后端只转发文本。
- UI 明确提示附件暂不发送给模型。
- 附件仍保存本地历史。

#### 第二阶段：图片理解

- 选择支持视觉的豆包/DeepSeek 模型。
- 前端将图片压缩后上传给后端。
- 后端转成 provider 所需的 image URL / base64 / file id 格式。
- 限制大小和数量。

#### 第三阶段：文件和语音

- 文件：需要 Files API、文档解析，或本地提取文本后发送。
- 语音：需要 ASR，把音频转文字后再发模型。
- 这些会引入更多供应商 API、费用和隐私提示。

### 8. 用户身份、鉴权和限流

如果后端使用项目方统一 API Key，则必须知道“谁在调用”。

至少需要：

- 匿名设备 ID 或用户登录。
- API 请求签名或 session token。
- 每设备/每用户限流。
- 每日 token 预算。
- 防刷和异常请求拦截。

如果不做账号体系，可以先用：

- 本地生成 deviceId。
- 后端按 deviceId + IP 限流。
- 风险：容易被伪造，只适合内测。

生产建议：

- 登录体系。
- 服务端用户表。
- 额度表。
- 调用日志和账单统计。

### 9. 隐私和合规提示

一旦后台调用官方模型 API，用户输入会发送到第三方模型服务商。

需要新增：

- 首次使用提示：问题内容会发送给 DeepSeek / 火山方舟处理。
- 隐私政策更新。
- 数据删除和导出说明。
- 是否记录服务端日志的说明。
- 敏感信息提示。
- 对未成年人、医疗、法律、金融等高风险内容的免责声明。

后端日志建议：

- 默认不记录完整 prompt 和回答。
- 只记录 requestId、provider、model、token usage、latency、error code。
- 如需排障采样，必须脱敏并设置保留期限。

### 10. 错误处理和降级

需要统一错误：

- API Key 无效。
- 余额不足。
- 限流。
- 上下文过长。
- 模型不可用。
- 网络超时。
- 内容安全拦截。
- 流式中断。

前端行为：

- assistant message 标记 failed。
- 允许“重试”。
- 允许切换另一个 Agent 重试。
- 保留用户原问题。
- 在 API 不可用时 fallback 到当前“复制并打开 App/网页”模式。

### 11. 成本控制

需要新增：

- token usage 解析和入库。
- 每用户每日额度。
- 单次 max_tokens 限制。
- 上下文裁剪。
- 大附件限制。
- 管理端或日志查看。

没有成本控制时，公开后端接口很容易被刷爆额度。

## 两种实现路线

### 路线 A：项目方统一 API Key + 后端代理（推荐）

优点：

- 用户无需懂 API Key。
- 体验最好。
- 可做统一模型配置、限流、账单和安全控制。

缺点：

- 需要新增后端或 Serverless。
- 项目从纯客户端变成前后端架构。
- 需要承担 API 成本和用户数据处理责任。

适合：

- 正式产品。
- 多用户使用。
- 需要后台自动透传。

### 路线 B：BYOK 用户自带 API Key + 纯客户端直连

优点：

- 不需要项目方后端。
- 仍可基本保持纯客户端。
- 成本由用户自己的 DeepSeek/火山方舟账号承担。

缺点：

- 用户必须自己申请 API Key。
- Key 存在本地设备上，有泄露风险。
- 浏览器直连可能遇到 CORS、跨域、移动端兼容问题。
- 无法统一限流、计费、审计。

适合：

- 极客用户。
- 内测工具。
- 不想维护后端的个人项目。

如果目标是“普通安卓用户自由切换豆包和 DeepSeek 对话”，路线 A 更合理。

## 最小可行版本（MVP）

### 后端

- 新增 `/api/chat`。
- 支持 `provider=deepseek|doubao`。
- 只支持文本。
- 只支持非流式返回。
- API Key 放服务端环境变量。
- 简单限流。
- 不记录完整 prompt。

### 前端

- `ChatInput` 发送后直接创建 user message。
- 创建 assistant placeholder。
- 调用 `/api/chat`。
- 成功后写 assistant content。
- 失败后标记 failed，并展示“复制并打开 App”fallback。

### 数据

- message 记录 provider/model/status/usage/error。
- stats 继续本地统计。
- conversation 记录默认 provider。

## 推荐迭代顺序

1. 确认产品前提：是否允许从纯客户端升级为“前端 + Serverless/后端代理”。
2. 注册并开通 DeepSeek API、火山方舟豆包模型。
3. 实现后端 `/api/chat` 非流式文本调用。
4. 前端替换当前桥接主流程，保留桥接作为 fallback。
5. 增加流式 SSE。
6. 增加 token usage、限流、错误归一化。
7. 增加多模态图片支持。
8. 完善隐私提示、成本控制和运维告警。

## 结论

要实现“用户问题直接后台发送给豆包/DeepSeek，并把回答透传给用户”，额外实现的核心是：

- 官方模型 API 接入。
- 服务端或 Serverless 代理。
- API Key 安全托管。
- Provider adapter。
- 前端发送/流式接收流程。
- 消息数据结构升级。
- 上下文裁剪。
- 限流、成本、隐私和合规处理。

如果坚持完全纯客户端，只能做 BYOK 用户自带 Key 的直连版本，体验和安全性都会差很多，不建议作为普通用户产品形态。

