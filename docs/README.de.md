# Prompt Patch

Ein-Klick Prompt-Optimierung auf AI-Chat-Websites (lokale Einstellungen; eigenes Model-API).

Zurück zum Haupt-README: [`README.md`](../README.md)

## Überblick

Prompt Patch ist eine Chrome-Erweiterung (Manifest V3). Sie injiziert einen schwebenden Button und ein Einstellungs-Panel in der Nähe des Eingabefelds auf unterstützten AI-Chat-Seiten. Beim Klick auf „Optimize“ wird dein Prompt-Entwurf an den konfigurierten Provider (DeepSeek / OpenAI-kompatibel / Gemini / Anthropic / … oder Custom) gesendet und der optimierte Prompt wieder ins Eingabefeld geschrieben – inklusive Undo.

> Die Erweiterung enthält kein Modell: du musst einen API-Key (oder einen eigenen Endpoint) konfigurieren.

## Unterstützte Websites

Definiert in `manifest.json` `content_scripts.matches`:

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

## Architektur

- `content.js`: erkennt das Eingabefeld, injiziert UI, liest/schreibt Text und sendet Nachrichten an den Background.
- `background.js`: baut den System-Prompt, ruft Provider-APIs auf, parst Antworten und speichert Konfiguration/History in `chrome.storage.local`.
- `locales.js` + `i18n/*.json`: UI-Übersetzungen (RTL für Arabisch).

## Installation (Load unpacked)

1. Öffne `chrome://extensions/` (oder `edge://extensions/`)
2. Developer Mode aktivieren
3. „Load unpacked“ klicken
4. Repo-Root auswählen (enthält `manifest.json`)

## Custom Provider (optional)

Wähle `custom`:

- `Endpoint URL`: dein Endpoint
- `Headers JSON` / `Body JSON`: JSON-Templates mit Variablen wie `{{apiKey}}`, `{{systemPrompt}}`, `{{userText}}`, `{{messages}}`
- `Response Path`: JSON-Pfad zum Extrahieren des Texts (z. B. `choices.0.message.content`)

> Hinweis: Host-Permissions zur Laufzeit können nur für Domains angefordert werden, die in `manifest.json` unter `optional_host_permissions` deklariert sind. Wenn deine Domain fehlt, füge z. B. `https://example.com/*` hinzu und lade die Erweiterung neu.

## Datenschutz

- Einstellungen (inkl. API-Key) werden lokal in `chrome.storage.local` gespeichert.
- Dein Text wird beim Optimieren an den gewählten Provider gesendet.
- Die Erweiterung betreibt keinen eigenen Server.
