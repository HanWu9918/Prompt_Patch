<div align="center">
  <h1>Prompt Patch</h1>
  <p>
    One-click prompt polishing on AI chat sites (local settings; BYO model API).
  </p>
  <p>
    <a href="https://youtu.be/EfhiYl2j7LU">▶ YouTube Demo</a>
  </p>

  <p>
    English
    <span> · </span>
    <a href="docs/README.zh-Hans.md">简体中文</a>
    <span> · </span>
    <a href="docs/README.zh-Hant.md">繁體中文</a>
    <span> · </span>
    <a href="docs/README.es.md">Español</a>
    <span> · </span>
    <a href="docs/README.fr.md">Français</a>
    <span> · </span>
    <a href="docs/README.de.md">Deutsch</a>
    <span> · </span>
    <a href="docs/README.pt.md">Português</a>
    <span> · </span>
    <a href="docs/README.ru.md">Русский</a>
    <span> · </span>
    <a href="docs/README.ja.md">日本語</a>
    <span> · </span>
    <a href="docs/README.ar.md">العربية</a>
  </p>
</div>

<br />

<!-- Table of Contents -->
# :notebook_with_decorative_cover: Table of Contents

- [About the project](#star2-about-the-project)
  * [Supported sites](#globe_with_meridians-supported-sites)
  * [Key features](#dart-key-features)
  * [Tech stack](#space_invader-tech-stack)
  * [Core architecture & data flow](#gear-core-architecture--data-flow)
  * [Project structure](#file_folder-project-structure)
- [Getting started](#toolbox-getting-started)
  * [Prerequisites](#bangbang-prerequisites)
  * [Install (Load unpacked)](#gear-install-load-unpacked)
  * [First use](#eyes-first-use)
  * [Optional: custom provider](#wrench-optional-custom-provider)
- [Development & debugging](#hammer_and_wrench-development--debugging)
  * [A/B evaluation script](#test_tube-ab-evaluation-script)
- [FAQ](#grey_question-faq)
- [Security & privacy](#lock-security--privacy)
- [Roadmap](#compass-roadmap)
- [Contributing](#wave-contributing)
- [License](#warning-license)

<!-- About the Project -->
## :star2: About the project

Prompt Patch is a **Chrome Extension (Manifest V3)**. It injects a floating button + settings panel near the chat input on supported AI chat websites. When you click “Optimize”, it sends the prompt you’re editing to the model API you configured (DeepSeek / OpenAI-compatible / Gemini / Anthropic / … or Custom), then writes the “optimized prompt” back into the input box and supports one-click Undo to restore the original text.

> The extension itself does not provide a model. You must bring your own API key (or your own custom endpoint) and configure it in the panel.

### :globe_with_meridians: Supported sites

Defined by [`manifest.json`](manifest.json) `content_scripts.matches`:

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

### :dart: Key features

- **One-click Optimize**: read input → call model → write back to input
- **Undo**: restore the original text after optimization (see `STATE.originalText` in [`content.js`](content.js))
- **Multiple providers**: DeepSeek / OpenAI / OpenRouter / Aliyun Bailian / Zhipu / Kimi / Doubao / Groq / Together / Gemini / Anthropic / Custom
- **Model list refresh**: some providers can refresh via `/models` (see `FETCH_MODELS` in [`background.js`](background.js))
- **Style templates**: Formal/Casual/Concise/Technical/Creative/Research/Coding (see [`style_config.json`](style_config.json), affects system prompt + temperature/top_p)
- **Language policy**: output language selection (including `auto`) + mixed-language handling (see `buildLanguageInstruction` in [`background.js`](background.js))
- **“Writing habit mirroring”**: summarize recent drafts (markdown/list/tone, etc.) and use it as extra instruction (see `summarizeUserVoice`/`buildVoiceInstruction` in [`background.js`](background.js))
- **UI i18n**: UI strings loaded from [`i18n/`](i18n) (`i18n/*.json`), supports RTL (Arabic) (see [`locales.js`](locales.js))
- **On-demand domain permissions**: `optional_host_permissions` + runtime `chrome.permissions.request()` (see `ensureHostAccessForUrl` in [`background.js`](background.js))

### :space_invader: Tech stack

- **Chrome Extension (MV3)**: [`background.js`](background.js) (service worker) + [`content.js`](content.js) (content script)
- **Vanilla JS + CSS**: no build tooling; load unpacked directly
- **Chrome APIs**:
  - `chrome.runtime.sendMessage/onMessage` (content ↔ background)
  - `chrome.storage.local` (local config/history storage)
  - `chrome.permissions` (runtime host permissions)

### :gear: Core architecture & data flow

#### 1) Page side: input detection + UI injection ([`content.js`](content.js))

- Watches DOM changes via `MutationObserver`, then uses `SITE_SELECTORS` + `scoreCandidate()` to find the “most likely chat input” element
- Injects near that element:
  - Floating button (draggable; dragging disables auto-positioning)
  - Settings panel (Provider / API key / Base URL / Model / output language / style, etc.)
- When you click “Optimize”:
  - reads the original input text
  - asks the background worker to optimize via `chrome.runtime.sendMessage({ type: 'OPTIMIZE_PROMPT', ... })`
  - writes the response back via `setText()` and dispatches `beforeinput/input/change` events for both textarea and contenteditable

#### 2) Background side: build system prompt + call providers ([`background.js`](background.js))

The main entry is `chrome.runtime.onMessage`. When it receives `OPTIMIZE_PROMPT`:

1. parse/fill the profile (supports multiple profiles; migrates from legacy `apiKey+model`)
2. load [`style_config.json`](style_config.json) for style parameters and templates
3. build a language policy (including mixed-language handling)
4. infer the user’s writing habits from `promptHistory` (lists/headings/tone, etc.)
5. assemble the system prompt (strict: only output the optimized prompt, no explanation)
6. call different providers via `callProvider()`:
   - OpenAI-compatible: `/chat/completions` + `Authorization: Bearer ...`
   - Gemini: `models/{model}:generateContent?key=...`
   - Anthropic: `/v1/messages` + `x-api-key` + `anthropic-version`
   - Custom: build headers/body from “JSON templates” and extract via `responsePath`
7. return the optimized text to [`content.js`](content.js), and append the draft to `promptHistory` (keeps up to 20 items)

You can read the overall flow as:

```
Page input  <-setText-  content.js  <-response-  background.js  <-fetch-  Provider API
    |                |               |                          |
    +----read draft---+---sendMessage+----------system prompt----+
```

### :file_folder: Project structure

- [`manifest.json`](manifest.json): MV3 config, injected sites, scripts and assets
- [`content.js`](content.js): input detection, UI injection, config read/write, optimize requests, write-back, Undo
- [`background.js`](background.js): message handling, config/profiles, system prompt, provider calls, model fetching, history
- [`locales.js`](locales.js): UI language selection, loads [`i18n/`](i18n) (`i18n/*.json`), provides `t()` and RTL support
- [`i18n/`](i18n): UI translations (`i18n/*.json`)
- [`style_config.json`](style_config.json): style templates (systemFocus/guidelines/temperature/top_p)
- [`styles.css`](styles.css): floating button and panel styles
- [`ab_eval.js`](ab_eval.js) / [`ab_cases.json`](ab_cases.json): A/B evaluation script (dev-only; does not affect the extension)

<!-- Getting Started -->
## :toolbox: Getting started

### :bangbang: Prerequisites

- Chrome / Edge (Chromium-based)
- A working model provider API key (or your own custom endpoint)

### :gear: Install (Load unpacked)

1. Open the extension management page:
   - Chrome: `chrome://extensions/`
   - Edge: `edge://extensions/`
2. Enable “Developer mode”
3. Click “Load unpacked”
4. Select the repo root folder (the folder that contains [`manifest.json`](manifest.json))

### :eyes: First use

1. Open a supported site (e.g. `https://chatgpt.com/`)
2. Click the ✨ floating button near the input to open the settings panel
3. Pick a provider, fill in your API key and model (you can click “Refresh models”)
4. Choose output language (`auto` / English / Chinese, etc.) and style (Formal/Concise/...)
5. Draft a prompt in the input box, then click “Optimize”
6. The optimized prompt is written back into the input; click Undo in the status bar to restore

### :wrench: Optional: custom provider

When the provider is set to `custom`, you can use this extension as a front-end for any “HTTP text rewriter”:

- `Endpoint URL`: your API endpoint
- `Headers JSON`: supports template variables (e.g. `{"Authorization":"Bearer {{apiKey}}"}`)
- `Body JSON`: supports `{{messages}}` (array) or string templates (e.g. `{{userText}}`, `{{systemPrompt}}`, `{{temperature}}`)
- `Response Path`: path to extract text from the JSON response (e.g. `choices.0.message.content`)

> Note: runtime host permissions can only be requested for domains declared in [`manifest.json`](manifest.json) `optional_host_permissions`. If your domain is not listed, add a rule like `https://example.com/*` and reload the extension.

<!-- Development -->
## :hammer_and_wrench: Development & debugging

- [`content.js`](content.js) logs: open DevTools on the target website (page console)
- [`background.js`](background.js) logs: go to the extension’s Service Worker in the extensions page and click “Inspect”

### :test_tube: A/B evaluation script

This project includes [`ab_eval.js`](ab_eval.js) (Node.js) to compare different system prompt strategies (dev-only):

```bash
# Example only: requires Node.js on your machine, plus a DeepSeek API key
export DEEPSEEK_API_KEY="..."
node ab_eval.js
```

Optional environment variables:
- `DEEPSEEK_MODEL` (default: `deepseek-chat`)
- `AB_CASES` (default: `./ab_cases.json`)

<!-- FAQ -->
## :grey_question: FAQ

- **The button doesn’t show up**
  + Refresh the page. If the site’s DOM changed significantly, `SITE_SELECTORS` may need updates (see [`content.js`](content.js)).

- **It says “API domain permission not granted”**
  + This extension requests host permissions on demand. Click “Allow” in the browser prompt, or grant the domain manually in extension settings.

- **Why use a background service worker instead of calling APIs directly from the page?**
  + Under MV3, CORS and permission management fits better in the background, and it avoids exposing API keys to page scripts.

<!-- Privacy -->
## :lock: Security & privacy

- Settings (API keys / provider / model, etc.) are stored in `chrome.storage.local` (local browser only).
- When optimizing, the extension sends your input text + system prompt to the third-party provider you selected.
- The extension does not run its own server or proactively upload data, but providers will process your request per their policies.

<!-- Roadmap -->
## :compass: Roadmap

* [ ] Add `icons` and improve release assets (screenshots/privacy policy link)
* [ ] Expand site support (more chat sites + more robust input detection)
* [ ] Finer output controls (length/structure preferences/preserve-original strategy)

<!-- Contributing -->
## :wave: Contributing

Issues and PRs are welcome:

- New site support (update [`manifest.json`](manifest.json) + `SITE_SELECTORS`)
- New providers/models (improve `PROVIDERS`/`callProvider` in [`background.js`](background.js))
- i18n improvements ([`i18n/`](i18n) `i18n/*.json`)

<!-- License -->
## :warning: License

MIT License. See [`LICENSE`](LICENSE).
