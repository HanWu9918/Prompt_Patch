<div align="center">
  <h1>Prompt Patch</h1>
  <p>
    AI 對話網站一鍵優化提示詞。
  </p>
  <p>
    <a href="https://youtu.be/EfhiYl2j7LU">▶ YouTube 示範</a>
  </p>
  <p>
    <a href="https://chromewebstore.google.com/detail/dfggjoimpbaindcocnacfdbkfhepfklh?utm_source=item-share-cb">Chrome Web Store</a>
  </p>

  <p>
    <a href="../README.md">English</a>
    <span> · </span>
    <a href="README.zh-Hans.md">简体中文</a>
    <span> · </span>
    繁體中文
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


## 目錄

- [目錄](#目錄)
- [:star2: 關於專案](#star2-關於專案)
  - [:globe_with_meridians: 支援網站](#globe_with_meridians-支援網站)
  - [:dart: 核心特色](#dart-核心特色)
  - [:space_invader: 技術棧](#space_invader-技術棧)
  - [:gear: 核心架構與資料流](#gear-核心架構與資料流)
  - [:file_folder: 專案結構](#file_folder-專案結構)
- [:toolbox: 快速開始](#toolbox-快速開始)
  - [:bangbang: 先決條件](#bangbang-先決條件)
  - [:shopping_cart: 安裝（Chrome Web Store）](#shopping_cart-安裝chrome-web-store)
  - [:gear: 安裝（Load unpacked）](#gear-安裝load-unpacked)
  - [:eyes: 首次使用](#eyes-首次使用)
- [:hammer_and_wrench: 開發與除錯](#hammer_and_wrench-開發與除錯)
  - [:test_tube: A/B 評測腳本](#test_tube-ab-評測腳本)
- [:lock: 安全與隱私](#lock-安全與隱私)
- [:compass: 路線圖](#compass-路線圖)
- [:wave: 參與貢獻](#wave-參與貢獻)
- [:warning: 授權條款](#warning-授權條款)

<!-- About the Project -->
## :star2: 關於專案

Prompt Patch 是一個 **Chrome Extension (Manifest V3)**。它會在支援的 AI 對話網站輸入框附近注入浮動按鈕與設定面板。點擊「Optimize」後，會把你正在編輯的提示詞送到你設定的模型 API（DeepSeek / OpenAI 相容 / Gemini / Anthropic / … 或自訂），再把「優化後的提示詞」寫回輸入框，並支援一鍵 Undo 還原原文。

> 擴充本身不提供模型。你需要自備 API Key（或自訂 endpoint），並在面板中設定。

### :globe_with_meridians: 支援網站

由 [`manifest.json`](../manifest.json) 的 `content_scripts.matches` 定義：

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

### :dart: 核心特色

- **一鍵 Optimize**：讀取輸入 → 呼叫模型 → 寫回輸入
- **Undo**：優化後還原原文（見 [`content.js`](../content.js) 的 `STATE.originalText`）
- **多 Provider**：DeepSeek / OpenAI / OpenRouter / Aliyun Bailian / Zhipu / Kimi / Doubao / Groq / Together / Gemini / Anthropic / Custom
- **風格模板**：Formal/Casual/Concise/Technical/Creative/Research/Coding（見 [`style_config.json`](../style_config.json)，影響 system prompt + temperature/top_p）
- **語言策略**：輸出語言選擇（含 `auto`）+ 混合語言處理（見 [`background.js`](../background.js) 的 `buildLanguageInstruction`）

### :space_invader: 技術棧

- **Chrome Extension (MV3)**：[`background.js`](../background.js)（service worker）+ [`content.js`](../content.js)（content script）
- **Vanilla JS + CSS**：無建置工具；直接 Load unpacked
- **Chrome APIs**：
  - `chrome.runtime.sendMessage/onMessage`（content ↔ background）
  - `chrome.storage.local`（本機設定/歷史紀錄儲存）
  - `chrome.permissions`（執行時 host 權限）

### :gear: 核心架構與資料流

整體上，Prompt Patch 有兩個部分：

- **頁面側**（[`content.js`](../content.js)）：偵測當前對話輸入框，注入浮動按鈕與設定面板，讀寫提示詞文字，並支援一鍵 Undo。
- **背景側**（[`background.js`](../background.js)）：接收 `OPTIMIZE_PROMPT`，建立 system prompt（風格 + 語言策略），呼叫所選 provider API，並把優化後的提示詞回傳頁面。

### :file_folder: 專案結構

- [`manifest.json`](../manifest.json)：MV3 設定、注入網站、腳本與資源
- [`content.js`](../content.js)：輸入偵測、UI 注入、設定讀寫、優化請求、寫回、Undo
- [`background.js`](../background.js)：訊息處理、設定/profiles、system prompt、provider 呼叫、模型取得、歷史紀錄
- [`locales.js`](../locales.js)：UI 語言選擇，載入 [`i18n/`](../i18n)（`i18n/*.json`），提供 `t()` 與 RTL 支援
- [`i18n/`](../i18n)：UI 翻譯（`i18n/*.json`）
- [`style_config.json`](../style_config.json)：風格模板（systemFocus/guidelines/temperature/top_p）
- [`styles.css`](../styles.css)：浮動按鈕與面板樣式
- [`ab_eval.js`](../ab_eval.js) / [`ab_cases.json`](../ab_cases.json)：A/B 評測腳本（僅開發用途，不影響擴充運作）

<!-- Getting Started -->
## :toolbox: 快速開始

### :bangbang: 先決條件

- 支援 Manifest V3 的 Chrome / Edge / 其他 Chromium 瀏覽器
- 可用的模型服務商 API Key（或你自己的自訂 endpoint）

### :shopping_cart: 安裝（Chrome Web Store）

1. 開啟 Chrome Web Store 頁面：  
   https://chromewebstore.google.com/detail/dfggjoimpbaindcocnacfdbkfhepfklh?utm_source=item-share-cb
2. 點擊「Add to Chrome」
3. 或在 Chrome Web Store 搜尋「Prompt Patch」並安裝

### :gear: 安裝（Load unpacked）

1. 將此 repo 下載或複製到本機  
2. 開啟擴充功能管理頁面：
   - Chrome：`chrome://extensions/`
   - Edge：`edge://extensions/`
3. 啟用「開發人員模式」
4. 點擊「Load unpacked」
5. 選擇 repo 根目錄（包含 [`manifest.json`](../manifest.json) 的資料夾）

### :eyes: 首次使用

1. 開啟支援的網站（例如 `https://chatgpt.com/`）
2. 點擊輸入框附近的 ✨ 浮動按鈕，開啟設定面板
3. 選擇 provider，填入 API key 與模型（可點擊「Refresh models」）
4. 選擇輸出語言（`auto` / English / 中文等）與風格（Formal/Concise/...）
5. 在輸入框中撰寫提示詞，點擊「Optimize」
6. 優化後的提示詞會寫回輸入框；點擊狀態列中的 Undo 可還原原文

<!-- Development -->
## :hammer_and_wrench: 開發與除錯

- [`content.js`](../content.js) 日誌：在目標網站開啟 DevTools（頁面主控台）
- [`background.js`](../background.js) 日誌：在擴充管理頁找到本擴充的 Service Worker，點擊「Inspect」

### :test_tube: A/B 評測腳本

本專案包含 [`ab_eval.js`](../ab_eval.js)（Node.js），用於比較不同 system prompt 策略（僅開發用途）：

```bash
# 範例：需要本機有 Node.js，並準備好 DeepSeek API Key
export DEEPSEEK_API_KEY="..."
node ab_eval.js
```

可選環境變數：
- `DEEPSEEK_MODEL`（預設：`deepseek-chat`）
- `AB_CASES`（預設：`./ab_cases.json`）

<!-- Privacy -->
## :lock: 安全與隱私

- 設定（API keys / provider / model 等）儲存在 `chrome.storage.local`（僅本機瀏覽器）。
- 優化時，擴充會將輸入文字 + system prompt 傳送到你選擇的第三方 provider。
- 擴充不會運行自有伺服器或主動上傳資料，但 providers 會依其政策處理你的請求。

<!-- Roadmap -->
## :compass: 路線圖

* [x] 新增 `icons` 並改善發布素材（截圖/隱私政策連結）
* [x] 發布到 Chrome Web Store
* [ ] 擴充網站支援（更多聊天網站 + 更穩健的輸入框偵測）
* [ ] 更細緻的輸出控制（長度/結構偏好/保留原文策略）
* [ ] 發布到 Microsoft Edge Add-ons
* [ ] 探索 Firefox 與 Safari 支援

<!-- Contributing -->
## :wave: 參與貢獻

歡迎提交 Issue 與 PR：

- 新增網站支援（更新 [`manifest.json`](../manifest.json) + `SITE_SELECTORS`）
- 新增 provider/模型（改進 [`background.js`](../background.js) 的 `PROVIDERS`/`callProvider`）
- i18n 改進（[`i18n/`](../i18n) `i18n/*.json`）

<!-- License -->
## :warning: 授權條款

MIT License。詳見 [`LICENSE`](../LICENSE)。
