# Prompt Patch

AI 對話網站一鍵優化提示詞（本機保存設定，自備模型 API）。

示範影片：`https://youtu.be/EfhiYl2j7LU`

返回主 README：[`README.md`](../README.md)

## 專案是什麼

Prompt Patch 是一個 Chrome Extension（Manifest V3）。它會在支援的 AI 對話網站輸入框附近注入「懸浮按鈕 + 設定面板」。你點擊「優化」後，擴充功能會把目前輸入框的提示詞草稿送到你設定的模型服務商（DeepSeek / OpenAI 相容 / Gemini / Anthropic / … 或自訂），並把回傳的「優化版提示詞」寫回輸入框，同時提供一鍵撤銷（Undo）。

> 擴充功能本身不提供模型能力；你需要自行準備 API Key（或自訂端點）。

## 支援網站

由 [`manifest.json`](../manifest.json) 的 `content_scripts.matches` 決定：

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

## 核心架構

- **內容腳本**（[`content.js`](../content.js)）：定位輸入框、注入 UI、讀寫文字、向背景發送請求。
- **背景 Service Worker**（[`background.js`](../background.js)）：組裝 system prompt、呼叫 API、解析回應、把設定/歷史存到 `chrome.storage.local`。
- **i18n**（[`locales.js`](../locales.js) + [`i18n/`](../i18n) `i18n/*.json`）：UI 多語系，阿拉伯語 RTL 支援。

## 核心特性

- **一鍵優化**：讀取輸入框內容 → 呼叫模型 → 寫回輸入框
- **撤銷（Undo）**：優化後可恢復原始文字（見 [`content.js`](../content.js) 的 `STATE.originalText`）
- **多 Provider 支援**：DeepSeek / OpenAI / OpenRouter / 阿里百鍊 / 智譜 / Kimi / 豆包 / Groq / Together / Gemini / Anthropic / Custom
- **模型列表刷新**：部分 Provider 支援從 `/models` 自動刷新（見 [`background.js`](../background.js) 的 `FETCH_MODELS`）
- **風格模板**：Formal/Casual/Concise/Technical/Creative/Research/Coding（見 [`style_config.json`](../style_config.json)，影響 system prompt + temperature/top_p）
- **語言策略**：支援輸出語言（含 `auto`）+ 混合語言處理（見 [`background.js`](../background.js) 的 `buildLanguageInstruction`）
- **「寫作習慣鏡像」**：彙總最近草稿（列表/標題/語氣等）作為附加指令（見 [`background.js`](../background.js) 的 `summarizeUserVoice` / `buildVoiceInstruction`）
- **UI 多語（i18n）**：UI 文案來自 [`i18n/`](../i18n)（`i18n/*.json`），包含 RTL（阿拉伯語）（見 [`locales.js`](../locales.js)）
- **按需網域權限**：`optional_host_permissions` + 執行階段 `chrome.permissions.request()`（見 [`background.js`](../background.js) 的 `ensureHostAccessForUrl`）

## 優化流程（資料流）

1. [`content.js`](../content.js) 讀取輸入框文字。
2. 以 `chrome.runtime.sendMessage` 向 [`background.js`](../background.js) 發送 `OPTIMIZE_PROMPT`。
3. [`background.js`](../background.js)：
   - 讀取 [`style_config.json`](../style_config.json)（temperature/top_p 與風格指引），
   - 建立語言策略（含混合語言處理），
   - 依 `promptHistory` 估計使用者寫作習慣（列表/標題/語氣等）並做「鏡像」，
   - 透過 `callProvider()` 呼叫服務商，
   - 回傳優化後文字並寫入歷史。
4. [`content.js`](../content.js) 寫回頁面輸入框並提供 Undo。

## 安裝（本機載入）

1. 開啟 `chrome://extensions/`（或 `edge://extensions/`）
2. 啟用開發者模式
3. 點選「載入未封裝項目（Load unpacked）」
4. 選取專案根目錄（包含 [`manifest.json`](../manifest.json)）

## 首次使用

1. 開啟任意支援的網站（例如 `https://chatgpt.com/`）
2. 在輸入框附近看到 ✨ 懸浮按鈕後點擊，打開設定面板
3. 選擇 Provider，填寫 API Key 與 Model（可點 “Refresh models”）
4. 選擇輸出語言（`auto` / English / Chinese 等）與風格（Formal/Concise/...）
5. 在輸入框寫提示詞草稿，點擊 “Optimize”
6. 需要還原時，點擊狀態列的 Undo

## 自訂 Provider（可選）

在面板中選 `custom`：

- `Endpoint URL`：你的 API
- `Headers JSON` / `Body JSON`：支援模板變數 `{{apiKey}}`、`{{systemPrompt}}`、`{{userText}}`、`{{messages}}`
- `Response Path`：從 JSON 回應抽取文字（例如 `choices.0.message.content`）

> 注意：執行階段的網域授權只能針對 [`manifest.json`](../manifest.json) 的 `optional_host_permissions` 內已宣告的網域。若你的自訂網域不在列表中，需先加入規則（例如 `https://example.com/*`）並重新載入擴充功能。

## 隱私

- 設定（含 API Key）保存在 `chrome.storage.local`（僅本機瀏覽器）。
- 優化時會把「輸入框文本 + system prompt」傳送到你選擇的第三方服務商。
- 擴充功能不自建伺服器。

## 授權

MIT License. 參見 [`LICENSE`](../LICENSE)。
