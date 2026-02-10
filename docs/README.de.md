<div align="center">
  <h1>Prompt Patch</h1>
  <p>
    Prompt-Politur mit einem Klick auf KI-Chat-Seiten.
  </p>
  <p>
    <a href="https://youtu.be/EfhiYl2j7LU">▶ YouTube-Demo</a>
  </p>
  <p>
    <a href="https://chromewebstore.google.com/detail/dfggjoimpbaindcocnacfdbkfhepfklh?utm_source=item-share-cb">Chrome Web Store</a>
  </p>

  <p>
    <a href="../README.md">English</a>
    <span> · </span>
    <a href="README.zh-Hans.md">简体中文</a>
    <span> · </span>
    <a href="README.zh-Hant.md">繁體中文</a>
    <span> · </span>
    <a href="README.es.md">Español</a>
    <span> · </span>
    <a href="README.fr.md">Français</a>
    <span> · </span>
    Deutsch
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


## Inhaltsverzeichnis

- [Inhaltsverzeichnis](#inhaltsverzeichnis)
- [:star2: Über das Projekt](#star2-über-das-projekt)
  - [:globe_with_meridians: Unterstützte Seiten](#globe_with_meridians-unterstützte-seiten)
  - [:dart: Hauptfunktionen](#dart-hauptfunktionen)
  - [:space_invader: Technik-Stack](#space_invader-technik-stack)
  - [:gear: Kernarchitektur & Datenfluss](#gear-kernarchitektur--datenfluss)
  - [:file_folder: Projektstruktur](#file_folder-projektstruktur)
- [:toolbox: Erste Schritte](#toolbox-erste-schritte)
  - [:bangbang: Voraussetzungen](#bangbang-voraussetzungen)
  - [:shopping_cart: Installation (Chrome Web Store)](#shopping_cart-installation-chrome-web-store)
  - [:gear: Installation (Load unpacked)](#gear-installation-load-unpacked)
  - [:eyes: Erste Nutzung](#eyes-erste-nutzung)
- [:hammer_and_wrench: Entwicklung & Debugging](#hammer_and_wrench-entwicklung--debugging)
  - [:test_tube: A/B-Evaluationsskript](#test_tube-ab-evaluationsskript)
- [:lock: Sicherheit & Datenschutz](#lock-sicherheit--datenschutz)
- [:compass: Roadmap](#compass-roadmap)
- [:wave: Beitragen](#wave-beitragen)
- [:warning: Lizenz](#warning-lizenz)

<!-- About the Project -->
## :star2: Über das Projekt

Prompt Patch ist eine **Chrome Extension (Manifest V3)**. Sie injiziert einen schwebenden Button und ein Einstellungs-Panel in der Nähe des Eingabefelds auf unterstützten KI-Chat-Websites. Wenn du auf „Optimize“ klickst, wird der von dir bearbeitete Prompt an die konfigurierte Modell-API gesendet (DeepSeek / OpenAI-compatible / Gemini / Anthropic / … oder Custom), anschließend wird der „optimierte Prompt“ in das Eingabefeld zurückgeschrieben und ein Undo mit einem Klick unterstützt, um den Originaltext wiederherzustellen.

> Die Erweiterung stellt kein Modell bereit. Du musst deinen eigenen API-Key (oder eigenen Endpoint) mitbringen und im Panel konfigurieren.

### :globe_with_meridians: Unterstützte Seiten

Definiert durch [`manifest.json`](../manifest.json) `content_scripts.matches`:

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

### :dart: Hauptfunktionen

- **Optimize mit einem Klick**: Eingabe lesen → Modell aufrufen → zurück in die Eingabe schreiben
- **Undo**: Originaltext nach der Optimierung wiederherstellen (siehe `STATE.originalText` in [`content.js`](../content.js))
- **Mehrere Provider**: DeepSeek / OpenAI / OpenRouter / Aliyun Bailian / Zhipu / Kimi / Doubao / Groq / Together / Gemini / Anthropic / Custom
- **Stilvorlagen**: Formal/Casual/Concise/Technical/Creative/Research/Coding (siehe [`style_config.json`](../style_config.json), beeinflusst system prompt + temperature/top_p)
- **Sprachrichtlinie**: Auswahl der Ausgabesprache (inkl. `auto`) + Handling von gemischten Sprachen (siehe `buildLanguageInstruction` in [`background.js`](../background.js))

### :space_invader: Technik-Stack

- **Chrome Extension (MV3)**: [`background.js`](../background.js) (service worker) + [`content.js`](../content.js) (content script)
- **Vanilla JS + CSS**: kein Build-Tooling; direkt als Load unpacked laden
- **Chrome APIs**:
  - `chrome.runtime.sendMessage/onMessage` (content ↔ background)
  - `chrome.storage.local` (lokale Konfig/History-Speicherung)
  - `chrome.permissions` (Host-Berechtigungen zur Laufzeit)

### :gear: Kernarchitektur & Datenfluss

Auf hoher Ebene hat Prompt Patch zwei Teile:

- **Seitenseite** ([`content.js`](../content.js)): erkennt das aktive Chat-Inputfeld, injiziert den schwebenden Button und das Einstellungs-Panel, liest/schreibt Prompt-Text und unterstützt Undo mit einem Klick.
- **Background-Seite** ([`background.js`](../background.js)): empfängt `OPTIMIZE_PROMPT`, baut den system prompt (Stil + Sprachrichtlinie), ruft die ausgewählte Provider-API auf und gibt den optimierten Prompt an die Seite zurück.

### :file_folder: Projektstruktur

- [`manifest.json`](../manifest.json): MV3-Konfig, injizierte Sites, Skripte und Assets
- [`content.js`](../content.js): Input-Erkennung, UI-Injektion, Konfig lesen/schreiben, Optimierungs-Requests, Rückschreiben, Undo
- [`background.js`](../background.js): Nachrichtenhandling, Konfig/Profiles, system prompt, Provider-Aufrufe, Modellabruf, Verlauf
- [`locales.js`](../locales.js): UI-Sprachauswahl, lädt [`i18n/`](../i18n) (`i18n/*.json`), stellt `t()` und RTL-Support bereit
- [`i18n/`](../i18n): UI-Übersetzungen (`i18n/*.json`)
- [`style_config.json`](../style_config.json): Stilvorlagen (systemFocus/guidelines/temperature/top_p)
- [`styles.css`](../styles.css): Styles für Button und Panel
- [`ab_eval.js`](../ab_eval.js) / [`ab_cases.json`](../ab_cases.json): A/B-Evaluationsskript (nur Dev; beeinflusst die Erweiterung nicht)

<!-- Getting Started -->
## :toolbox: Erste Schritte

### :bangbang: Voraussetzungen

- Chrome / Edge / andere Chromium-basierte Browser mit Manifest V3
- Ein gültiger Provider-API-Key (oder eigener Endpoint)

### :shopping_cart: Installation (Chrome Web Store)

1. Öffne die Chrome Web Store-Seite:  
   https://chromewebstore.google.com/detail/dfggjoimpbaindcocnacfdbkfhepfklh?utm_source=item-share-cb
2. Klicke auf „Add to Chrome“
3. Alternativ im Chrome Web Store nach „Prompt Patch“ suchen und installieren

### :gear: Installation (Load unpacked)

1. Klone oder lade dieses Repo auf deinen Rechner  
2. Öffne die Erweiterungsverwaltung:
   - Chrome: `chrome://extensions/`
   - Edge: `edge://extensions/`
3. Aktiviere „Developer mode“
4. Klicke auf „Load unpacked“
5. Wähle den Repo-Root-Ordner (der [`manifest.json`](../manifest.json) enthält)

### :eyes: Erste Nutzung

1. Öffne eine unterstützte Seite (z. B. `https://chatgpt.com/`)
2. Klicke auf den ✨ schwebenden Button neben dem Eingabefeld, um das Einstellungs-Panel zu öffnen
3. Wähle einen Provider, trage deinen API-Key und das Modell ein (du kannst auf „Refresh models“ klicken)
4. Wähle Ausgabesprache (`auto` / English / Chinese, etc.) und Stil (Formal/Concise/...)
5. Schreibe einen Prompt ins Eingabefeld und klicke auf „Optimize“
6. Der optimierte Prompt wird zurückgeschrieben; klicke in der Statusleiste auf Undo, um zu restaurieren

<!-- Development -->
## :hammer_and_wrench: Entwicklung & Debugging

- Logs von [`content.js`](../content.js): DevTools auf der Zielseite öffnen (Seitenkonsole)
- Logs von [`background.js`](../background.js): zum Service Worker der Erweiterung in der Extensions-Seite gehen und „Inspect“ klicken

### :test_tube: A/B-Evaluationsskript

Dieses Projekt enthält [`ab_eval.js`](../ab_eval.js) (Node.js), um verschiedene system prompt Strategien zu vergleichen (nur Dev):

```bash
# Beispiel: erfordert Node.js auf deinem Rechner und einen DeepSeek API-Key
export DEEPSEEK_API_KEY="..."
node ab_eval.js
```

Optionale Umgebungsvariablen:
- `DEEPSEEK_MODEL` (Standard: `deepseek-chat`)
- `AB_CASES` (Standard: `./ab_cases.json`)

<!-- Privacy -->
## :lock: Sicherheit & Datenschutz

- Einstellungen (API keys / Provider / Modell usw.) werden in `chrome.storage.local` gespeichert (nur lokaler Browser).
- Beim Optimieren sendet die Erweiterung deinen Eingabetext + system prompt an den ausgewählten Drittanbieter.
- Die Erweiterung betreibt keinen eigenen Server und lädt keine Daten proaktiv hoch, aber Provider verarbeiten deine Anfrage gemäß ihren Richtlinien.

<!-- Roadmap -->
## :compass: Roadmap

* [x] `icons` hinzufügen und Release-Assets verbessern (Screenshots/Datenschutz-Link)
* [x] Veröffentlichung im Chrome Web Store
* [ ] Site-Support erweitern (mehr Chats + robustere Input-Erkennung)
* [ ] Feinere Output-Kontrollen (Längen-/Strukturpräferenzen/Original-Erhalt-Strategie)
* [ ] Veröffentlichung in Microsoft Edge Add-ons
* [ ] Firefox- und Safari-Support prüfen

<!-- Contributing -->
## :wave: Beitragen

Issues und PRs sind willkommen:

- Neue Sites unterstützen (update [`manifest.json`](../manifest.json) + `SITE_SELECTORS`)
- Neue Provider/Modelle (verbessere `PROVIDERS`/`callProvider` in [`background.js`](../background.js))
- i18n-Verbesserungen ([`i18n/`](../i18n) `i18n/*.json`)

<!-- License -->
## :warning: Lizenz

MIT License. Siehe [`LICENSE`](../LICENSE).
