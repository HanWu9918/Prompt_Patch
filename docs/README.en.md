# Prompt Patch

One-click prompt polishing on AI chat sites (local settings; BYO model API).

Demo: `https://youtu.be/EfhiYl2j7LU`

Back to main README: [`README.md`](../README.md)

## Languages

This project’s UI supports: `en`, `zh-Hans`, `zh-Hant`, `es`, `fr`, `ar`, `ru`, `pt`, `de`, `ja` (see [`locales.js`](../locales.js) + [`i18n/`](../i18n) `i18n/*.json`).

## What it is

Prompt Patch is a Chrome Extension (Manifest V3). It injects a floating button + settings panel near the chat input on supported AI chat websites. When you click “Optimize”, it sends your current draft prompt to the provider you configured (DeepSeek / OpenAI-compatible / Gemini / Anthropic / … or Custom), then writes the optimized prompt back into the input box with an Undo option.

> The extension does not provide a model. You must configure an API key (or your own endpoint).

## Supported sites

Defined in [`manifest.json`](../manifest.json) `content_scripts.matches`:

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

## Key features

- **One-click Optimize**: read input → call model → write back to input
- **Undo**: restore the original text after optimization (see `STATE.originalText` in [`content.js`](../content.js))
- **Multiple providers**: DeepSeek / OpenAI / OpenRouter / Aliyun Bailian / Zhipu / Kimi / Doubao / Groq / Together / Gemini / Anthropic / Custom
- **Model list refresh**: some providers can refresh via `/models` (see `FETCH_MODELS` in [`background.js`](../background.js))
- **Style templates**: Formal/Casual/Concise/Technical/Creative/Research/Coding (see [`style_config.json`](../style_config.json), affects system prompt + temperature/top_p)
- **Language policy**: output language selection (including `auto`) + mixed-language handling (see `buildLanguageInstruction` in [`background.js`](../background.js))
- **“Writing habit mirroring”**: summarizes recent drafts (lists/headings/tone, etc.) and uses it as extra instruction (see `summarizeUserVoice` / `buildVoiceInstruction` in [`background.js`](../background.js))
- **UI i18n**: UI strings loaded from [`i18n/`](../i18n) (`i18n/*.json`), includes RTL support (Arabic) (see [`locales.js`](../locales.js))
- **On-demand domain permissions**: `optional_host_permissions` + runtime `chrome.permissions.request()` (see `ensureHostAccessForUrl` in [`background.js`](../background.js))

## Core architecture

- **Content script** ([`content.js`](../content.js)): finds the best input element, injects UI, reads/writes text, sends requests to the background worker.
- **Background service worker** ([`background.js`](../background.js)): builds the system prompt, calls the provider API, parses the response, stores history/config in `chrome.storage.local`.
- **i18n** ([`locales.js`](../locales.js) + [`i18n/`](../i18n) `i18n/*.json`): UI translations, RTL support for Arabic.

## How optimization works (data flow)

1. [`content.js`](../content.js) reads the current input text.
2. It sends `OPTIMIZE_PROMPT` to [`background.js`](../background.js) via `chrome.runtime.sendMessage`.
3. [`background.js`](../background.js):
   - loads style config from [`style_config.json`](../style_config.json) (temperature/top_p + style guidelines),
   - builds a language policy (including mixed-language handling),
   - optionally mirrors the user’s writing habits using recent `promptHistory`,
   - calls the selected provider via `callProvider()`,
   - returns the optimized text and appends to history.
4. [`content.js`](../content.js) writes the result back into the page input and shows Undo.

## Install (Load unpacked)

1. Open `chrome://extensions/` (or `edge://extensions/`)
2. Enable Developer mode
3. Click “Load unpacked”
4. Select the repo root folder (contains [`manifest.json`](../manifest.json))

## First use

1. Open a supported site (e.g. `https://chatgpt.com/`)
2. Click the ✨ floating button near the input to open the settings panel
3. Select a provider, fill in your API key and model (you can click “Refresh models”)
4. Choose output language (`auto` / English / Chinese, etc.) and style (Formal/Concise/...)
5. Draft a prompt in the input box, then click “Optimize”
6. Use Undo in the status bar to restore the original text

## Custom provider (optional)

Select `custom` in the panel:

- `Endpoint URL`: your API endpoint
- `Headers JSON` / `Body JSON`: JSON templates, supports variables like `{{apiKey}}`, `{{systemPrompt}}`, `{{userText}}`, and `{{messages}}`
- `Response Path`: JSON path to extract the response text (e.g. `choices.0.message.content`)

> Note: runtime host permissions can only be requested for domains declared in [`manifest.json`](../manifest.json) `optional_host_permissions`. If your custom domain is not listed, add a rule like `https://example.com/*` and reload the extension.

## Privacy

- Settings (including API keys) are stored in `chrome.storage.local` (local browser only).
- When optimizing, the extension sends your input text + system prompt to the third-party provider you selected.
- The extension does not run its own server.

## License

MIT License. See [`LICENSE`](../LICENSE).
