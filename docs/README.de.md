# Prompt Patch

Ein-Klick Prompt-Optimierung auf AI-Chat-Websites (lokale Einstellungen; eigenes Model-API).

Demo: `https://youtu.be/EfhiYl2j7LU`

Zurück zum Haupt-README: [`README.md`](../README.md)

## Überblick

Prompt Patch ist eine Chrome-Erweiterung (Manifest V3). Sie injiziert einen schwebenden Button und ein Einstellungs-Panel in der Nähe des Eingabefelds auf unterstützten AI-Chat-Seiten. Beim Klick auf „Optimize“ wird dein Prompt-Entwurf an den konfigurierten Provider (DeepSeek / OpenAI-kompatibel / Gemini / Anthropic / … oder Custom) gesendet und der optimierte Prompt wieder ins Eingabefeld geschrieben – inklusive Undo.

> Die Erweiterung enthält kein Modell: du musst einen API-Key (oder einen eigenen Endpoint) konfigurieren.

## Unterstützte Websites

Definiert in [`manifest.json`](../manifest.json) `content_scripts.matches`:

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

## Architektur

- [`content.js`](../content.js): erkennt das Eingabefeld, injiziert UI, liest/schreibt Text und sendet Nachrichten an den Background.
- [`background.js`](../background.js): baut den System-Prompt, ruft Provider-APIs auf, parst Antworten und speichert Konfiguration/History in `chrome.storage.local`.
- [`locales.js`](../locales.js) + [`i18n/`](../i18n) (`i18n/*.json`): UI-Übersetzungen (RTL für Arabisch).

## Key Features

- **One-click Optimize**: Input lesen → Modell aufrufen → zurück ins Eingabefeld schreiben
- **Undo**: Originaltext nach der Optimierung wiederherstellen (siehe `STATE.originalText` in [`content.js`](../content.js))
- **Mehrere Provider**: DeepSeek / OpenAI / OpenRouter / Aliyun Bailian / Zhipu / Kimi / Doubao / Groq / Together / Gemini / Anthropic / Custom
- **Model-Liste aktualisieren**: einige Provider unterstützen `/models` (siehe `FETCH_MODELS` in [`background.js`](../background.js))
- **Stilvorlagen**: Formal/Casual/Concise/Technical/Creative/Research/Coding (siehe [`style_config.json`](../style_config.json), beeinflusst system prompt + temperature/top_p)
- **Sprachrichtlinie**: Ausgabesprache (inkl. `auto`) + Mixed-Language Handling (siehe `buildLanguageInstruction` in [`background.js`](../background.js))
- **„Schreibstil-Spiegelung“**: fasst jüngste Entwürfe zusammen (Listen/Überschriften/Ton) und nutzt das als Zusatzanweisung (siehe `summarizeUserVoice` / `buildVoiceInstruction` in [`background.js`](../background.js))
- **UI i18n**: Texte aus [`i18n/`](../i18n) (`i18n/*.json`), inkl. RTL (Arabisch) (siehe [`locales.js`](../locales.js))
- **On-demand Domain-Permissions**: `optional_host_permissions` + `chrome.permissions.request()` zur Laufzeit (siehe `ensureHostAccessForUrl` in [`background.js`](../background.js))

## Installation (Load unpacked)

1. Öffne `chrome://extensions/` (oder `edge://extensions/`)
2. Developer Mode aktivieren
3. „Load unpacked“ klicken
4. Repo-Root auswählen (enthält [`manifest.json`](../manifest.json))

## Erste Schritte

1. Eine unterstützte Seite öffnen (z. B. `https://chatgpt.com/`)
2. Auf den ✨ Floating-Button neben dem Eingabefeld klicken, um das Panel zu öffnen
3. Provider auswählen, API-Key und Modell eintragen (optional “Refresh models”)
4. Ausgabesprache (`auto` / English / Chinese, etc.) und Stil (Formal/Concise/...) wählen
5. Prompt im Eingabefeld schreiben und “Optimize” klicken
6. Undo in der Statusleiste nutzen, um den Originaltext wiederherzustellen

## Custom Provider (optional)

Wähle `custom`:

- `Endpoint URL`: dein Endpoint
- `Headers JSON` / `Body JSON`: JSON-Templates mit Variablen wie `{{apiKey}}`, `{{systemPrompt}}`, `{{userText}}`, `{{messages}}`
- `Response Path`: JSON-Pfad zum Extrahieren des Texts (z. B. `choices.0.message.content`)

> Hinweis: Host-Permissions zur Laufzeit können nur für Domains angefordert werden, die in [`manifest.json`](../manifest.json) unter `optional_host_permissions` deklariert sind. Wenn deine Domain fehlt, füge z. B. `https://example.com/*` hinzu und lade die Erweiterung neu.

## Datenschutz

- Einstellungen (inkl. API-Key) werden lokal in `chrome.storage.local` gespeichert.
- Bei der Optimierung werden Eingabetext + system prompt an den gewählten Drittanbieter gesendet.
- Die Erweiterung betreibt keinen eigenen Server.

## Lizenz

MIT License. Siehe [`LICENSE`](../LICENSE).
