<div align="center">
  <h1>Prompt Patch</h1>
  <p>
    AI 对话网站一键优化提示词。
  </p>
  <p>
    <a href="https://youtu.be/EfhiYl2j7LU">▶ YouTube 演示</a>
  </p>
  <p>
    <a href="https://chromewebstore.google.com/detail/dfggjoimpbaindcocnacfdbkfhepfklh?utm_source=item-share-cb">Chrome Web Store</a>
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


## 目录

- [目录](#目录)
- [:star2: 关于项目](#star2-关于项目)
  - [:globe_with_meridians: 支持网站](#globe_with_meridians-支持网站)
  - [:dart: 关键特性](#dart-关键特性)
  - [:space_invader: 技术栈](#space_invader-技术栈)
  - [:gear: 核心架构与数据流](#gear-核心架构与数据流)
  - [:file_folder: 项目结构](#file_folder-项目结构)
- [:toolbox: 快速开始](#toolbox-快速开始)
  - [:bangbang: 前置条件](#bangbang-前置条件)
  - [:shopping_cart: 安装（Chrome Web Store）](#shopping_cart-安装chrome-web-store)
  - [:gear: 安装（本地加载）](#gear-安装本地加载)
  - [:eyes: 首次使用](#eyes-首次使用)
- [:hammer_and_wrench: 开发与调试](#hammer_and_wrench-开发与调试)
  - [:test_tube: A/B 评测脚本](#test_tube-ab-评测脚本)
- [:lock: 安全与隐私](#lock-安全与隐私)
- [:compass: 路线图](#compass-路线图)
- [:wave: 参与贡献](#wave-参与贡献)
- [:warning: 许可证](#warning-许可证)

<!-- About the Project -->
## :star2: 关于项目

Prompt Patch 是一个 **Chrome Extension (Manifest V3)**。它会在支持的 AI 对话网站的输入框附近注入悬浮按钮和设置面板。点击 “Optimize” 后，会把你正在编辑的提示词发送到你配置的模型 API（DeepSeek / OpenAI 兼容 / Gemini / Anthropic / … 或自定义），再把“优化后的提示词”写回输入框，并支持一键 Undo 恢复原文。

> 扩展本身不提供模型。你需要自备 API Key（或自定义 endpoint），并在面板中配置。

### :globe_with_meridians: 支持网站

由 [`manifest.json`](../manifest.json) 的 `content_scripts.matches` 定义：

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

### :dart: 关键特性

- **一键 Optimize**：读取输入 → 调用模型 → 写回输入
- **Undo**：优化后恢复原文（见 [`content.js`](../content.js) 的 `STATE.originalText`）
- **多 Provider**：DeepSeek / OpenAI / OpenRouter / 阿里百炼 / 智谱 / Kimi / 豆包 / Groq / Together / Gemini / Anthropic / Custom
- **风格模板**：Formal/Casual/Concise/Technical/Creative/Research/Coding（见 [`style_config.json`](../style_config.json)，影响 system prompt + temperature/top_p）
- **语言策略**：输出语言选择（含 `auto`）+ 混合语言处理（见 [`background.js`](../background.js) 的 `buildLanguageInstruction`）

### :space_invader: 技术栈

- **Chrome Extension (MV3)**：[`background.js`](../background.js)（service worker）+ [`content.js`](../content.js)（content script）
- **Vanilla JS + CSS**：无构建工具；直接 Load unpacked
- **Chrome APIs**：
  - `chrome.runtime.sendMessage/onMessage`（content ↔ background）
  - `chrome.storage.local`（本地配置/历史记录存储）
  - `chrome.permissions`（运行时 host 权限）

### :gear: 核心架构与数据流

整体上，Prompt Patch 有两个部分：

- **页面侧**（[`content.js`](../content.js)）：检测当前对话输入框，注入悬浮按钮与设置面板，读取/写回提示词文本，并支持一键 Undo。
- **后台侧**（[`background.js`](../background.js)）：接收 `OPTIMIZE_PROMPT`，构建 system prompt（风格 + 语言策略），调用所选 provider API，并把优化后的提示词返回页面。

### :file_folder: 项目结构

- [`manifest.json`](../manifest.json)：MV3 配置、注入站点、脚本与资源
- [`content.js`](../content.js)：输入检测、UI 注入、配置读写、优化请求、写回、Undo
- [`background.js`](../background.js)：消息处理、配置/profiles、system prompt、provider 调用、模型获取、历史记录
- [`locales.js`](../locales.js)：UI 语言选择，加载 [`i18n/`](../i18n)（`i18n/*.json`），提供 `t()` 与 RTL 支持
- [`i18n/`](../i18n)：UI 翻译（`i18n/*.json`）
- [`style_config.json`](../style_config.json)：风格模板（systemFocus/guidelines/temperature/top_p）
- [`styles.css`](../styles.css)：悬浮按钮与面板样式
- [`ab_eval.js`](../ab_eval.js) / [`ab_cases.json`](../ab_cases.json)：A/B 评测脚本（仅开发用途，不影响扩展运行）

<!-- Getting Started -->
## :toolbox: 快速开始

### :bangbang: 前置条件

- 支持 Manifest V3 的 Chrome / Edge / 其他 Chromium 浏览器
- 可用的模型服务商 API Key（或你的自定义 endpoint）

### :shopping_cart: 安装（Chrome Web Store）

1. 打开 Chrome Web Store 页面：  
   https://chromewebstore.google.com/detail/dfggjoimpbaindcocnacfdbkfhepfklh?utm_source=item-share-cb
2. 点击 “Add to Chrome”
3. 或者在 Chrome Web Store 搜索 “Prompt Patch” 并安装

### :gear: 安装（本地加载）

1. 克隆或下载此仓库到本地  
2. 打开扩展管理页：
   - Chrome：`chrome://extensions/`
   - Edge：`edge://extensions/`
3. 启用“开发者模式”
4. 点击 “Load unpacked”
5. 选择仓库根目录（包含 [`manifest.json`](../manifest.json) 的文件夹）

### :eyes: 首次使用

1. 打开支持的网站（例如 `https://chatgpt.com/`）
2. 点击输入框附近的 ✨ 悬浮按钮，打开设置面板
3. 选择 provider，填写 API key 和模型（可点击 “Refresh models”）
4. 选择输出语言（`auto` / English / 中文等）与风格（Formal/Concise/...）
5. 在输入框中写提示词，点击 “Optimize”
6. 优化后的提示词会写回输入框；点击状态栏里的 Undo 可恢复原文

<!-- Development -->
## :hammer_and_wrench: 开发与调试

- [`content.js`](../content.js) 日志：在目标网站打开 DevTools（页面控制台）
- [`background.js`](../background.js) 日志：在扩展管理页找到本扩展的 Service Worker，点击 “Inspect”

### :test_tube: A/B 评测脚本

本项目包含 [`ab_eval.js`](../ab_eval.js)（Node.js），用于对比不同 system prompt 策略（仅开发用途）：

```bash
# 示例：需要本机有 Node.js，并准备好 DeepSeek API Key
export DEEPSEEK_API_KEY="..."
node ab_eval.js
```

可选环境变量：
- `DEEPSEEK_MODEL`（默认：`deepseek-chat`）
- `AB_CASES`（默认：`./ab_cases.json`）

<!-- Privacy -->
## :lock: 安全与隐私

- 设置（API key / provider / model 等）保存在 `chrome.storage.local`（仅本地浏览器）。
- 优化时，扩展会把输入文本 + system prompt 发送给你选择的第三方 provider。
- 扩展不运行自有服务器、也不会主动上传数据，但 providers 会按其政策处理请求。

<!-- Roadmap -->
## :compass: 路线图

* [x] 添加 `icons` 并完善发布素材（截图/隐私政策链接）
* [x] 发布到 Chrome Web Store
* [ ] 扩展站点支持（更多聊天网站 + 更稳健的输入框识别）
* [ ] 更细的输出控制（长度/结构偏好/保留原文策略）
* [ ] 发布到 Microsoft Edge Add-ons
* [ ] 探索 Firefox 与 Safari 支持

<!-- Contributing -->
## :wave: 参与贡献

欢迎提交 Issue 和 PR：

- 新站点支持（更新 [`manifest.json`](../manifest.json) + `SITE_SELECTORS`）
- 新 provider/模型（完善 [`background.js`](../background.js) 的 `PROVIDERS`/`callProvider`）
- i18n 改进（[`i18n/`](../i18n) `i18n/*.json`）

<!-- License -->
## :warning: 许可证

MIT License。详见 [`LICENSE`](../LICENSE)。
