# Prompt Patch

One-click prompt polishing on AI chat sites (local settings; BYO model API).

Back to main README: [`README.md`](../README.md)

## Languages

This project’s UI supports: `en`, `zh-Hans`, `zh-Hant`, `es`, `fr`, `ar`, `ru`, `pt`, `de`, `ja` (see `locales.js` + `i18n/*.json`).

## What it is

Prompt Patch is a Chrome Extension (Manifest V3). It injects a floating button + settings panel near the chat input on supported AI chat websites. When you click “Optimize”, it sends your current draft prompt to the provider you configured (DeepSeek / OpenAI-compatible / Gemini / Anthropic / … or Custom), then writes the optimized prompt back into the input box with an Undo option.

> The extension does not provide a model. You must configure an API key (or your own endpoint).

## Supported sites

Defined in `manifest.json` `content_scripts.matches`:

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

## Core architecture

- **Content script** (`content.js`): finds the best input element, injects UI, reads/writes text, sends requests to the background worker.
- **Background service worker** (`background.js`): builds the system prompt, calls the provider API, parses the response, stores history/config in `chrome.storage.local`.
- **i18n** (`locales.js` + `i18n/*.json`): UI translations, RTL support for Arabic.

## How optimization works (data flow)

1. `content.js` reads the current input text.
2. It sends `OPTIMIZE_PROMPT` to `background.js` via `chrome.runtime.sendMessage`.
3. `background.js`:
   - loads style config from `style_config.json` (temperature/top_p + style guidelines),
   - builds a language policy (including mixed-language handling),
   - optionally mirrors the user’s writing habits using recent `promptHistory`,
   - calls the selected provider via `callProvider()`,
   - returns the optimized text and appends to history.
4. `content.js` writes the result back into the page input and shows Undo.

## Install (Load unpacked)

1. Open `chrome://extensions/` (or `edge://extensions/`)
2. Enable Developer mode
3. Click “Load unpacked”
4. Select the repo root folder (contains `manifest.json`)

## Custom provider (optional)

Select `custom` in the panel:

- `Endpoint URL`: your API endpoint
- `Headers JSON` / `Body JSON`: JSON templates, supports variables like `{{apiKey}}`, `{{systemPrompt}}`, `{{userText}}`, and `{{messages}}`
- `Response Path`: JSON path to extract the response text (e.g. `choices.0.message.content`)

> Note: runtime host permissions can only be requested for domains declared in `manifest.json` `optional_host_permissions`. If your custom domain is not listed, add a rule like `https://example.com/*` and reload the extension.

## Privacy

- Settings (including API keys) are stored in `chrome.storage.local` (local browser only).
- Your prompt text is sent to the provider you choose when you click Optimize.
- The extension does not run its own server.
