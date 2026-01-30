<!--
本 README 以 README_template.md 为结构模板改写而来（表情符号/目录结构等），并针对本项目内容做了重排与补全。
-->

<div align="center">
  <h1>Prompt Patch</h1>
  <p>
    AI 对话网站一键优化提示词（本地保存设置，自备模型 API）。
  </p>
  <p>
    <a href="https://youtu.be/EfhiYl2j7LU">▶ YouTube 演示</a>
  </p>

  <p>
    <a href="../README.md">English</a>
    <span> · </span>
    简体中文
    <span> · </span>
    <a href="README.zh-Hant.md">繁體中文</a>
    <span> · </span>
    <a href="README.es.md">Español</a>
    <span> · </span>
    <a href="README.fr.md">Français</a>
    <span> · </span>
    <a href="README.de.md">Deutsch</a>
    <span> · </span>
    <a href="README.pt.md">Português</a>
    <span> · </span>
    <a href="README.ru.md">Русский</a>
    <span> · </span>
    <a href="README.ja.md">日本語</a>
    <span> · </span>
    <a href="README.ar.md">العربية</a>
  </p>
</div>

<br />

<!-- Table of Contents -->
# :notebook_with_decorative_cover: 目录

- [关于项目](#star2-关于项目)
  * [适用网站](#globe_with_meridians-适用网站)
  * [核心特性](#dart-核心特性)
  * [技术栈](#space_invader-技术栈)
  * [核心实现与数据流](#gear-核心实现与数据流)
  * [目录结构](#file_folder-目录结构)
- [快速开始](#toolbox-快速开始)
  * [前置条件](#bangbang-前置条件)
  * [安装（本地加载）](#gear-安装本地加载)
  * [首次使用](#eyes-首次使用)
  * [可选：自定义 Provider](#wrench-可选自定义-provider)
- [开发与调试](#hammer_and_wrench-开发与调试)
  * [A/B 评测脚本](#test_tube-ab-评测脚本)
- [FAQ](#grey_question-faq)
- [安全与隐私](#lock-安全与隐私)
- [Roadmap](#compass-roadmap)
- [Contributing](#wave-contributing)
- [License](#warning-license)

<!-- About the Project -->
## :star2: 关于项目

这是一个基于 **Chrome Extension Manifest V3** 的浏览器扩展：在 AI 对话网站的输入框附近注入「悬浮按钮 + 设置面板」，把你正在编辑的提示词（prompt）发送到你选择的模型 API（DeepSeek / OpenAI 兼容 / Gemini / Anthropic / … 或自定义），并将返回的“优化版提示词”写回输入框，同时支持一键撤销恢复原文。

> 扩展本身不提供模型能力；你需要自行准备 API Key，并在面板内配置。

### :globe_with_meridians: 适用网站

由 [`manifest.json`](../manifest.json) 的 `content_scripts.matches` 决定，当前包含：

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

### :dart: 核心特性

- **一键优化**：读取输入框内容 → 调用模型 → 写回输入框
- **撤销（Undo）**：优化后可恢复为原始文本（见 [`content.js`](../content.js) 的 `STATE.originalText`）
- **多 Provider 支持**：DeepSeek / OpenAI / OpenRouter / 阿里百炼 / 智谱 / Kimi / 豆包 / Groq / Together / Gemini / Anthropic / Custom
- **模型列表拉取**：部分 Provider 支持从 `/models` 自动刷新（见 [`background.js`](../background.js) 的 `FETCH_MODELS`）
- **风格模板**：Formal/Casual/Concise/Technical/Creative/Research/Coding（见 [`style_config.json`](../style_config.json)，影响 system prompt + temperature/top_p）
- **语言策略**：支持输出语言选择（含 `auto`）+ 混合语言处理（见 [`background.js`](../background.js) 的 `buildLanguageInstruction`）
- **“写作习惯镜像”**：基于最近历史输入总结用户偏好（markdown/列表/语气等），并作为附加指令（见 [`background.js`](../background.js) 的 `summarizeUserVoice`/`buildVoiceInstruction`）
- **UI 多语言（i18n）**：UI 文案从 [`i18n/`](../i18n) 加载（`i18n/*.json`），可切换 UI 语言，包含 RTL（阿拉伯语）（见 [`locales.js`](../locales.js)）
- **按需域名权限**：通过 `optional_host_permissions` + 运行时 `chrome.permissions.request()` 申请访问 API 域名（见 [`background.js`](../background.js) 的 `ensureHostAccessForUrl`）

### :space_invader: 技术栈

- **Chrome Extension (MV3)**：[`background.js`](../background.js)（service worker）+ [`content.js`](../content.js)（content script）
- **Vanilla JS + CSS**：不依赖构建工具，直接 Load unpacked
- **Chrome APIs**：
  - `chrome.runtime.sendMessage/onMessage`（前后端通信）
  - `chrome.storage.local`（本地配置/历史记录）
  - `chrome.permissions`（按需授权 host permissions）

### :gear: 核心实现与数据流

#### 1) 页面侧：输入框定位 + UI 注入（[`content.js`](../content.js)）

- 通过 `MutationObserver` 监听页面 DOM 变化，并用 `SITE_SELECTORS` + `scoreCandidate()` 找到“最可能是对话输入框”的元素
- 在该元素附近注入：
  - 悬浮按钮（可拖拽；拖拽后关闭自动定位）
  - 设置面板（Provider / API Key / Base URL / Model / 输出语言 / 风格等）
- 点击“优化”后：
  - 读取输入框原文
  - 通过 `chrome.runtime.sendMessage({ type: 'OPTIMIZE_PROMPT', ... })` 请求后台优化
  - 收到结果后用 `setText()` 写回，并触发 `beforeinput/input/change` 等事件，兼容 textarea 与 contenteditable

#### 2) 后台侧：构造 system prompt + 统一调用模型（[`background.js`](../background.js)）

后台的核心入口是 `chrome.runtime.onMessage`，收到 `OPTIMIZE_PROMPT` 后：

1. 解析/补全 profile（支持多 profile；兼容从旧版 `apiKey+model` 迁移）
2. 读取 [`style_config.json`](../style_config.json) 得到风格参数与提示模板
3. 根据“输出语言”与“混合语言情况”生成 Language Policy
4. 从 `promptHistory` 推断用户写作习惯（是否爱用列表、标题、语气等）
5. 组装 system prompt（要求：只输出优化后的 prompt，不要解释）
6. 通过 `callProvider()` 调用不同 Provider：
   - OpenAI 兼容：`/chat/completions` + `Authorization: Bearer ...`
   - Gemini：`models/{model}:generateContent?key=...`
   - Anthropic：`/v1/messages` + `x-api-key` + `anthropic-version`
   - Custom：用“模板 JSON”生成 headers/body，并通过 `responsePath` 抽取结果
7. 返回优化后的文本给 content script，同时把本次输入写入 `promptHistory`（最多保留 20 条）

你可以把整体理解为：

```
网页输入框  <-setText-  content.js  <-response-  background.js  <-fetch-  Provider API
    |                |               |                          |
    +----读原文-------+----sendMessage+----------system prompt---+
```

### :file_folder: 目录结构

- [`manifest.json`](../manifest.json)：MV3 声明、注入站点、脚本与资源声明
- [`content.js`](../content.js)：输入框识别、UI 注入、配置读写、优化请求、写回输入框、撤销
- [`background.js`](../background.js)：消息处理、配置/Profiles、system prompt 生成、Provider 调用、模型列表拉取、历史记录
- [`locales.js`](../locales.js)：UI 语言选择、加载 [`i18n/`](../i18n)（`i18n/*.json`）、提供 `t()` 翻译函数与 RTL 支持
- [`i18n/`](../i18n)：UI 文案字典（`i18n/*.json`，项目支持的 UI 语言集合）
- [`style_config.json`](../style_config.json)：风格模板（systemFocus/guidelines/temperature/top_p）
- [`styles.css`](../styles.css)：悬浮按钮与面板样式
- [`ab_eval.js`](../ab_eval.js) / [`ab_cases.json`](../ab_cases.json)：A/B 评测脚本（仅开发用途，不影响扩展运行）

<!-- Getting Started -->
## :toolbox: 快速开始

### :bangbang: 前置条件

- Chrome / Edge（Chromium 内核）
- 一个可用的模型服务商 API Key（或你自己的自定义接口）

### :gear: 安装（本地加载）

1. 打开扩展管理页：
   - Chrome：`chrome://extensions/`
   - Edge：`edge://extensions/`
2. 打开“开发者模式”
3. 点击“加载已解压的扩展程序（Load unpacked）”
4. 选择本项目根目录（包含 [`manifest.json`](../manifest.json) 的文件夹）

### :eyes: 首次使用

1. 打开任意支持的网站（例如 `https://chatgpt.com/`）
2. 在输入框附近看到 ✨ 悬浮按钮后点击，打开设置面板
3. 选择 Provider，填写 API Key、Model（可点“刷新模型列表”）
4. 选择输出语言（`auto`/英语/中文等）与风格（Formal/Concise/...）
5. 在输入框写提示词草稿，点击“优化”
6. 结果会直接写回输入框；如需恢复，点击状态栏里的 Undo

### :wrench: 可选：自定义 Provider

当 Provider 选择 `custom` 时，可以将本扩展当作“任意 HTTP 文本改写器”的前端：

- `Endpoint URL`：你的 API 地址
- `Headers JSON`：可写模板变量（例如 `{"Authorization":"Bearer {{apiKey}}"}`）
- `Body JSON`：支持 `{{messages}}`（数组）或字符串模板（例如 `{{userText}}`、`{{systemPrompt}}`、`{{temperature}}`）
- `Response Path`：从返回 JSON 中抽取文本的路径（例如 `choices.0.message.content`）

> 注意：运行时域名授权只能针对 [`manifest.json`](../manifest.json) 的 `optional_host_permissions` 中声明过的域名。如果你的自定义域名不在列表里，需要先把对应规则（例如 `https://example.com/*`）加入 `optional_host_permissions`，然后重新加载扩展。

<!-- Development -->
## :hammer_and_wrench: 开发与调试

- [`content.js`](../content.js) 的日志：在目标网站打开 DevTools（网页控制台）
- [`background.js`](../background.js) 的日志：在扩展管理页找到本扩展的 Service Worker，点击 “Inspect”

### :test_tube: A/B 评测脚本

项目自带 [`ab_eval.js`](../ab_eval.js)（Node.js）用于对比不同 system prompt 策略（开发用）：

```bash
# 仅示例：需要你本机有 node，并准备好 DeepSeek Key
export DEEPSEEK_API_KEY="..."
node ab_eval.js
```

可选环境变量：
- `DEEPSEEK_MODEL`（默认 `deepseek-chat`）
- `AB_CASES`（默认 `./ab_cases.json`）

<!-- FAQ -->
## :grey_question: FAQ

- **按钮没出现？**
  + 刷新页面；若目标站点 DOM 大改，可能需要更新 `SITE_SELECTORS`（见 [`content.js`](../content.js)）。

- **提示 “API 域名权限未授权”？**
  + 这是按需 host permissions；请在浏览器弹窗中点“允许”，或到扩展设置里手动授权对应域名。

- **为什么扩展要后台（service worker）而不是直接在页面里请求 API？**
  + MV3 下跨域请求与权限管理更适合放在后台；同时避免把 API Key 暴露给页面脚本。

<!-- Privacy -->
## :lock: 安全与隐私

- 配置（API Key / Provider / Model 等）保存在 `chrome.storage.local`（仅本机浏览器）
- 优化时会把“输入框文本 + system prompt”发送到你选择的第三方模型服务商
- 扩展不自建服务器、不主动上传到项目方服务；但第三方 Provider 会按其政策处理你的请求

<!-- Roadmap -->
## :compass: Roadmap

* [ ] 增加 `icons` 并完善上架素材（截图/隐私政策链接）
* [ ] 站点适配扩展（更多 AI 对话网站 + 更稳健的输入框识别）
* [ ] 更细的输出控制（长度/结构偏好/保留原文片段策略）

<!-- Contributing -->
## :wave: Contributing

欢迎提交 Issue / PR：

- 新站点适配（补充 [`manifest.json`](../manifest.json) + `SITE_SELECTORS`）
- 新 Provider/模型兼容（完善 [`background.js`](../background.js) 的 `PROVIDERS`/`callProvider`）
- i18n 文案优化（[`i18n/`](../i18n) `i18n/*.json`）

<!-- License -->
## :warning: License

MIT License. See [`LICENSE`](../LICENSE).
