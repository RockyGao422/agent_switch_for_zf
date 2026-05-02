# DeepSeek / 豆包官方 SDK 与本机 App 集成能力调研

生成日期：2026-05-02

## 调研问题

不使用官方模型 API、不做 UI 监听、不用无障碍服务的前提下，是否可以通过 DeepSeek / 豆包官方 SDK 或官方说明，实现：

1. 检测用户手机已安装 DeepSeek / 豆包 App。
2. 在后台把用户问题发送给已安装的 DeepSeek / 豆包 App。
3. 监听或接收该 App 返回的回答。
4. 在本 APP 中透传展示回答。

## 结论

截至本次调研，未发现 DeepSeek 或豆包公开官方文档提供“面向第三方 Android App 调用已安装消费端 App 对话能力”的 SDK、Intent 协议、deep link 参数规范或回调协议。

换句话说：

- DeepSeek 官方公开文档支持的是模型 API / OpenAI 或 Anthropic 兼容 SDK 调用，不是控制用户手机上已安装的 DeepSeek App。
- 豆包公开文档主要对应火山方舟模型 API、火山引擎相关 SDK、豆包语音等能力，不是控制用户手机上已安装的豆包 App。
- Android 系统通用能力可以检测 package、打开 App、发送 `ACTION_SEND` 分享 Intent，但这不是 DeepSeek / 豆包专门承诺的聊天协议，不能保证自动发送，也不能监听模型回答。

因此，在“不使用官方 API、不做 UI 监听”的约束下，无法可靠实现“后台自动发给已安装 App 并监听返回消息”。

## DeepSeek 调研结果

### 找到的官方能力

DeepSeek 官方 API 文档说明：

- DeepSeek API 使用 OpenAI / Anthropic 兼容格式。
- OpenAI base URL 是 `https://api.deepseek.com`。
- 需要 API Key。
- 调用方式是 `/chat/completions`。
- 官方也提供 Agent 工具集成说明，例如 Claude Code、GitHub Copilot、OpenCode 等，但这些集成同样基于 DeepSeek API。

相关来源：

- DeepSeek API Quick Start：https://api-docs.deepseek.com/
- DeepSeek Agent Integrations 示例：https://api-docs.deepseek.com/quick_start/agent_integrations/claude_code
- DeepSeek App 介绍：https://api-docs.deepseek.com/news/news250115

### 没有找到的官方能力

未在 DeepSeek 官方公开文档中发现：

- Android SDK：允许第三方 App 调用用户已安装 DeepSeek App 发起聊天。
- 官方 deep link 文档：例如带 prompt 参数打开指定对话。
- 官方 intent action：例如 `com.deepseek.chat.SEND_PROMPT`。
- 官方 Activity Result / Broadcast 回调：返回模型回答给调用方。
- 官方 ContentProvider / bound service：供第三方 App 与 DeepSeek App 通信。

### 判断

DeepSeek 的公开集成路径是“调用 DeepSeek API”，不是“操控已安装 DeepSeek App”。如果坚持使用用户手机上的 DeepSeek App，只能走 Android 通用能力：

- 检测 package。
- 打开 App。
- 分享文本。
- 复制到剪贴板。

这些通用能力不能保证自动发送和回答回传。

## 豆包调研结果

### 找到的官方能力

公开官方资料显示，豆包相关开发能力主要在火山引擎体系中：

- 火山方舟提供豆包及其他大模型能力。
- 火山方舟 API 参考包含“安装及升级 SDK”“对话(Chat) API”“Responses API”“应用(Bot) API”“兼容 OpenAI SDK”等。
- 火山方舟对话 API 用于通过模型生成回答。
- 豆包语音有端到端 Android SDK 文档，面向语音对话引擎，需要 APPID、TOKEN、RESOURCE ID 等配置。
- 豆包用户协议提到软件服务可能包括 API、SDK 等形态，但这不是已安装消费端 App 的本机调用协议。

相关来源：

- 火山方舟产品文档：https://www.volcengine.com/docs/82379/66619f91f281250274ef5000
- 火山方舟对话 Chat API：https://www.volcengine.com/docs/82379/1494384
- 火山方舟产品简介：https://www.volcengine.com/docs/82379/1099455
- 豆包语音 Android SDK：https://www.volcengine.com/docs/6561/1597643
- 豆包用户协议：https://www.doubao.com/legal/terms

### 没有找到的官方能力

未在豆包 / 火山引擎公开文档中发现：

- 第三方 Android App 调用用户已安装豆包 App 的聊天 SDK。
- 官方 deep link 参数规范：传入问题并自动进入豆包聊天。
- 官方 intent action：定向把 prompt 发送给豆包并触发回答。
- 官方回调机制：豆包 App 把回答返回给调用方 App。
- 官方说明：豆包消费端 App 支持作为“本地模型代理”被其他 App 调用。

### 容易混淆的点

火山方舟 / 豆包语音 SDK 确实是官方 SDK，但它们不是“控制用户已安装豆包 App”的 SDK。

- 火山方舟 Chat API：调用云端模型，需要 API Key / endpoint / 计费。
- 豆包语音 Android SDK：构建语音对话能力，需要火山引擎资源和 token。
- Mobile Use SDK：面向云手机自动化和 Agent，不是本机用户手机里的豆包 App 控制协议。

这些都无法满足“不使用官方 API 或模型，只使用用户手机上已安装豆包 App”的要求。

## Android 系统能力能提供什么

Android 官方文档支持以下通用能力：

### 1. 检测 App 安装

Android 11+ 有 Package Visibility 限制。应用要查询其他已安装 App，需要通过 manifest `<queries>` 声明可见 package 或 intent。

来源：

- Android Package Visibility：https://developer.android.com/training/package-visibility

### 2. 打开或分享给其他 App

Android Intent 是组件间请求动作的 messaging object。`ACTION_SEND` 可以把文本或二进制内容分享给其他 App。

来源：

- Android Intents and intent filters：https://developer.android.com/guide/components/intents-filters
- Android Send simple data to other apps：https://developer.android.com/training/sharing/send

### 3. 这些能力的限制

Android 通用 Intent 只能表达“请求另一个 App 处理某个动作”。目标 App 是否：

- 接收该 Intent；
- 把文本放进聊天输入框；
- 自动点击发送；
- 把回答回传；

都取决于目标 App 自己是否声明了相应 intent filter、是否实现了该行为、是否公开了回调协议。

目前没有 DeepSeek / 豆包官方文档证明它们为第三方 App 提供了这些聊天专用协议。

## 是否能通过分享 Intent 尝试

可以尝试，但只能作为“最佳努力”方案，不能作为可靠能力承诺。

可验证路径：

1. 原生 Android 查询 DeepSeek / 豆包是否安装。
2. 构造 `ACTION_SEND text/plain`。
3. `setPackage("com.deepseek.chat")` 或 `setPackage("com.larus.nova")`。
4. 用 `resolveActivity()` 判断是否有接收方。
5. 真机测试目标 App 行为。

可能结果：

- 目标 App 不接收该分享。
- 目标 App 接收但只进入分享中转页。
- 目标 App 接收并填入输入框，但仍需用户点击发送。
- 目标 App 完全不提供回答回传。

即使某版本测试可用，也可能因目标 App 更新而变化，因为这不是公开承诺的 API。

## 如果坚持不使用 API，推荐产品边界

可以承诺：

- 检测是否安装 DeepSeek / 豆包。
- 一键复制问题并打开 App。
- 尝试通过系统分享把问题交给 App。
- 用户在目标 App 中确认发送。
- 用户复制回答或分享回答回本 APP。
- 本 APP 保存对话历史和统计。

不应承诺：

- 后台自动发送。
- 后台监听回答。
- 自动读取第三方 App 聊天内容。
- 目标 App 回答自动同步回本 APP。

## 需要进一步确认的事项

如果业务上必须实现“自动发送 + 回传”，需要向 DeepSeek / 豆包官方商务或开发者支持确认是否存在未公开合作接口，例如：

- App-to-App SDK。
- OAuth 授权后的本机聊天调用协议。
- Deep link scheme 参数文档。
- Intent action / extra key 文档。
- Activity result callback。
- Broadcast receiver 回调。
- 分享回答到第三方 App 的官方规范。

在没有这些官方合作文档之前，不建议把自动发送和自动监听作为可实现需求。

## 最终判断

基于公开官方资料：

| 能力 | DeepSeek | 豆包 |
|---|---|---|
| 官方模型 API / SDK | 支持 | 支持，主要通过火山方舟 |
| 检测本机 App 是否安装 | 需用 Android 系统能力 | 需用 Android 系统能力 |
| 官方本机 App 聊天 SDK | 未发现 | 未发现 |
| 官方 prompt deep link | 未发现 | 未发现 |
| 官方自动发送协议 | 未发现 | 未发现 |
| 官方回答回调协议 | 未发现 | 未发现 |
| 可用 Android 分享 Intent 尝试 | 可以尝试，但不保证 | 可以尝试，但不保证 |

结论：如果不使用官方模型 API，也不做 UI 监听，目前公开官方能力不支持“后台自动发给用户已安装 App 并监听返回消息”。可落地方案仍应是“检测安装 + 复制/分享 + 用户确认发送 + 用户复制/分享回答回本 APP”。

