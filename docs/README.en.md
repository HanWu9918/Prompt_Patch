<div align="center">
  <h1>Prompt Patch</h1>
  <p>
    One-click prompt polishing on AI chat sites .
  </p>
  <p>
    <a href="https://youtu.be/EfhiYl2j7LU">▶ YouTube Demo</a>
  </p>
  <p>
    <a href="https://chromewebstore.google.com/detail/dfggjoimpbaindcocnacfdbkfhepfklh?utm_source=item-share-cb">Chrome Web Store</a>
  </p>

  <p>
    English
    <span> · </span>
    <a href="README.zh-Hans.md">简体中文</a>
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


## Table of Contents

- [Table of Contents](#table-of-contents)
- [:star2: About the project](#star2-about-the-project)
  - [:globe_with_meridians: Supported sites](#globe_with_meridians-supported-sites)
  - [:dart: Key features](#dart-key-features)
  - [:space_invader: Tech stack](#space_invader-tech-stack)
  - [:gear: Core architecture \& data flow](#gear-core-architecture--data-flow)
  - [:file_folder: Project structure](#file_folder-project-structure)
- [:toolbox: Getting started](#toolbox-getting-started)
  - [:bangbang: Prerequisites](#bangbang-prerequisites)
  - [:shopping_cart: Install (Chrome Web Store)](#shopping_cart-install-chrome-web-store)
  - [:gear: Install (Load unpacked)](#gear-install-load-unpacked)
  - [:eyes: First use](#eyes-first-use)
- [:hammer_and_wrench: Development \& debugging](#hammer_and_wrench-development--debugging)
  - [:test_tube: A/B evaluation script](#test_tube-ab-evaluation-script)
- [:lock: Security \& privacy](#lock-security--privacy)
- [:compass: Roadmap](#compass-roadmap)
- [:wave: Contributing](#wave-contributing)
- [:warning: License](#warning-license)

<!-- About the Project -->
## :star2: About the project

Prompt Patch is a **Chrome Extension (Manifest V3)**. It injects a floating button + settings panel near the chat input on supported AI chat websites. When you click “Optimize”, it sends the prompt you’re editing to the model API you configured (DeepSeek / OpenAI-compatible / Gemini / Anthropic / … or Custom), then writes the “optimized prompt” back into the input box and supports one-click Undo to restore the original text.

> The extension itself does not provide a model. You must bring your own API key (or your own custom endpoint) and configure it in the panel.

### :globe_with_meridians: Supported sites

Defined by [`manifest.json`](../manifest.json) `content_scripts.matches`:

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

### :dart: Key features

- **One-click Optimize**: read input → call model → write back to input
- **Undo**: restore the original text after optimization (see `STATE.originalText` in [`content.js`](../content.js))
- **Multiple providers**: DeepSeek / OpenAI / OpenRouter / Aliyun Bailian / Zhipu / Kimi / Doubao / Groq / Together / Gemini / Anthropic / Custom
- **Style templates**: Formal/Casual/Concise/Technical/Creative/Research/Coding (see [`style_config.json`](../style_config.json), affects system prompt + temperature/top_p)
- **Language policy**: output language selection (including `auto`) + mixed-language handling (see `buildLanguageInstruction` in [`background.js`](../background.js))

### :space_invader: Tech stack

- **Chrome Extension (MV3)**: [`background.js`](../background.js) (service worker) + [`content.js`](../content.js) (content script)
- **Vanilla JS + CSS**: no build tooling; load unpacked directly
- **Chrome APIs**:
  - `chrome.runtime.sendMessage/onMessage` (content ↔ background)
  - `chrome.storage.local` (local config/history storage)
  - `chrome.permissions` (runtime host permissions)

### :gear: Core architecture & data flow

At a high level, Prompt Patch has two parts:

- **Page side** ([`content.js`](../content.js)): detects the active chat input, injects the floating button + settings panel, reads/writes prompt text, and supports one-click Undo.
- **Background side** ([`background.js`](../background.js)): receives `OPTIMIZE_PROMPT`, builds the system prompt (style + language policy), calls the selected provider API, and returns the optimized prompt back to the page.

### :file_folder: Project structure

- [`manifest.json`](../manifest.json): MV3 config, injected sites, scripts and assets
- [`content.js`](../content.js): input detection, UI injection, config read/write, optimize requests, write-back, Undo
- [`background.js`](../background.js): message handling, config/profiles, system prompt, provider calls, model fetching, history
- [`locales.js`](../locales.js): UI language selection, loads [`i18n/`](../i18n) (`i18n/*.json`), provides `t()` and RTL support
- [`i18n/`](../i18n): UI translations (`i18n/*.json`)
- [`style_config.json`](../style_config.json): style templates (systemFocus/guidelines/temperature/top_p)
- [`styles.css`](../styles.css): floating button and panel styles
- [`ab_eval.js`](../ab_eval.js) / [`ab_cases.json`](../ab_cases.json): A/B evaluation script (dev-only; does not affect the extension)

<!-- Getting Started -->
## :toolbox: Getting started

### :bangbang: Prerequisites

- Chrome / Edge / other Chromium-based browsers that support Manifest V3
- A working model provider API key (or your own custom endpoint)

### :shopping_cart: Install (Chrome Web Store)

1. Open the Chrome Web Store listing:  
   https://chromewebstore.google.com/detail/dfggjoimpbaindcocnacfdbkfhepfklh?utm_source=item-share-cb
2. Click “Add to Chrome”
3. Alternatively, search “Prompt Patch” in Chrome Web Store and install

### :gear: Install (Load unpacked)

1. Clone or download this repo to your local machine  
2. Open the extension management page:
   - Chrome: `chrome://extensions/`
   - Edge: `edge://extensions/`
3. Enable “Developer mode”
4. Click “Load unpacked”
5. Select the repo root folder (the folder that contains [`manifest.json`](../manifest.json))

### :eyes: First use

1. Open a supported site (e.g. `https://chatgpt.com/`)
2. Click the ✨ floating button near the input to open the settings panel
3. Pick a provider, fill in your API key and model (you can click “Refresh models”)
4. Choose output language (`auto` / English / Chinese, etc.) and style (Formal/Concise/...)
5. Draft a prompt in the input box, then click “Optimize”
6. The optimized prompt is written back into the input; click Undo in the status bar to restore

<!-- Development -->
## :hammer_and_wrench: Development & debugging

- [`content.js`](../content.js) logs: open DevTools on the target website (page console)
- [`background.js`](../background.js) logs: go to the extension’s Service Worker in the extensions page and click “Inspect”

### :test_tube: A/B evaluation script

This project includes [`ab_eval.js`](../ab_eval.js) (Node.js) to compare different system prompt strategies (dev-only):

```bash
# Example only: requires Node.js on your machine, plus a DeepSeek API key
export DEEPSEEK_API_KEY="..."
node ab_eval.js
```

Optional environment variables:
- `DEEPSEEK_MODEL` (default: `deepseek-chat`)
- `AB_CASES` (default: `./ab_cases.json`)

<!-- Privacy -->
## :lock: Security & privacy

- Settings (API keys / provider / model, etc.) are stored in `chrome.storage.local` (local browser only).
- When optimizing, the extension sends your input text + system prompt to the third-party provider you selected.
- The extension does not run its own server or proactively upload data, but providers will process your request per their policies.

<!-- Roadmap -->
## :compass: Roadmap

* [x] Add `icons` and improve release assets (screenshots/privacy policy link)
* [x] Publish on Chrome Web Store
* [ ] Expand site support (more chat sites + more robust input detection)
* [ ] Finer output controls (length/structure preferences/preserve-original strategy)
* [ ] Publish on Microsoft Edge Add-ons
* [ ] Explore Firefox & Safari support

<!-- Contributing -->
## :wave: Contributing

Issues and PRs are welcome:

- New site support (update [`manifest.json`](../manifest.json) + `SITE_SELECTORS`)
- New providers/models (improve `PROVIDERS`/`callProvider` in [`background.js`](../background.js))
- i18n improvements ([`i18n/`](../i18n) `i18n/*.json`)

<!-- License -->
## :warning: License

MIT License. See [`LICENSE`](../LICENSE).
