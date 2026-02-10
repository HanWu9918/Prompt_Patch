<div align="center">
  <h1>Prompt Patch</h1>
  <p>
    Полировка промптов в один клик на сайтах AI‑чата.
  </p>
  <p>
    <a href="https://youtu.be/EfhiYl2j7LU">▶ Демо на YouTube</a>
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
    <a href="README.de.md">Deutsch</a>
    <span> · </span>
    <a href="README.pt.md">Português</a>
    <span> · </span>
    Русский
    <span> · </span>
    <a href="README.ja.md">日本語</a>
    <span> · </span>
    <a href="README.ar.md">العربية</a>
  </p>
</div>

<br />


## Содержание

- [Содержание](#содержание)
- [:star2: О проекте](#star2-о-проекте)
  - [:globe_with_meridians: Поддерживаемые сайты](#globe_with_meridians-поддерживаемые-сайты)
  - [:dart: Ключевые возможности](#dart-ключевые-возможности)
  - [:space_invader: Технологический стек](#space_invader-технологический-стек)
  - [:gear: Ключевая архитектура и поток данных](#gear-ключевая-архитектура-и-поток-данных)
  - [:file_folder: Структура проекта](#file_folder-структура-проекта)
- [:toolbox: Начало работы](#toolbox-начало-работы)
  - [:bangbang: Требования](#bangbang-требования)
  - [:shopping_cart: Установка (Chrome Web Store)](#shopping_cart-установка-chrome-web-store)
  - [:gear: Установка (Load unpacked)](#gear-установка-load-unpacked)
  - [:eyes: Первое использование](#eyes-первое-использование)
- [:hammer_and_wrench: Разработка и отладка](#hammer_and_wrench-разработка-и-отладка)
  - [:test_tube: Скрипт A/B-оценки](#test_tube-скрипт-ab-оценки)
- [:lock: Безопасность и конфиденциальность](#lock-безопасность-и-конфиденциальность)
- [:compass: Дорожная карта](#compass-дорожная-карта)
- [:wave: Участие](#wave-участие)
- [:warning: Лицензия](#warning-лицензия)

<!-- About the Project -->
## :star2: О проекте

Prompt Patch — это **расширение Chrome (Manifest V3)**. Оно внедряет плавающую кнопку и панель настроек рядом с полем ввода на поддерживаемых AI‑чат‑сайтах. При нажатии «Optimize» оно отправляет редактируемый промпт в настроенный вами API модели (DeepSeek / OpenAI-compatible / Gemini / Anthropic / … или Custom), затем записывает «оптимизированный промпт» обратно в поле ввода и поддерживает Undo в один клик для восстановления исходного текста.

> Расширение не предоставляет модель. Вам нужно использовать свой API key (или собственный endpoint) и настроить его в панели.

### :globe_with_meridians: Поддерживаемые сайты

Определяются в [`manifest.json`](../manifest.json) `content_scripts.matches`:

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

### :dart: Ключевые возможности

- **Optimize в один клик**: прочитать ввод → вызвать модель → записать обратно во ввод
- **Undo**: восстановить исходный текст после оптимизации (см. `STATE.originalText` в [`content.js`](../content.js))
- **Несколько providers**: DeepSeek / OpenAI / OpenRouter / Aliyun Bailian / Zhipu / Kimi / Doubao / Groq / Together / Gemini / Anthropic / Custom
- **Шаблоны стиля**: Formal/Casual/Concise/Technical/Creative/Research/Coding (см. [`style_config.json`](../style_config.json), влияет на system prompt + temperature/top_p)
- **Политика языка**: выбор языка вывода (включая `auto`) + обработка смешанных языков (см. `buildLanguageInstruction` в [`background.js`](../background.js))

### :space_invader: Технологический стек

- **Chrome Extension (MV3)**: [`background.js`](../background.js) (service worker) + [`content.js`](../content.js) (content script)
- **Vanilla JS + CSS**: без сборки; загрузка как Load unpacked
- **Chrome APIs**:
  - `chrome.runtime.sendMessage/onMessage` (content ↔ background)
  - `chrome.storage.local` (локальное хранение конфигов/истории)
  - `chrome.permissions` (host‑права во время выполнения)

### :gear: Ключевая архитектура и поток данных

На высоком уровне Prompt Patch состоит из двух частей:

- **Сторона страницы** ([`content.js`](../content.js)): определяет активный ввод чата, внедряет плавающую кнопку и панель настроек, читает/записывает текст промпта и поддерживает Undo в один клик.
- **Сторона background** ([`background.js`](../background.js)): получает `OPTIMIZE_PROMPT`, строит system prompt (стиль + языковая политика), вызывает API выбранного provider и возвращает оптимизированный промпт на страницу.

### :file_folder: Структура проекта

- [`manifest.json`](../manifest.json): конфиг MV3, сайты для инъекции, скрипты и ассеты
- [`content.js`](../content.js): обнаружение ввода, инъекция UI, чтение/запись конфигов, запросы оптимизации, запись назад, Undo
- [`background.js`](../background.js): обработка сообщений, конфиг/profiles, system prompt, вызовы providers, получение моделей, история
- [`locales.js`](../locales.js): выбор языка UI, загрузка [`i18n/`](../i18n) (`i18n/*.json`), предоставляет `t()` и поддержку RTL
- [`i18n/`](../i18n): переводы UI (`i18n/*.json`)
- [`style_config.json`](../style_config.json): шаблоны стиля (systemFocus/guidelines/temperature/top_p)
- [`styles.css`](../styles.css): стили плавающей кнопки и панели
- [`ab_eval.js`](../ab_eval.js) / [`ab_cases.json`](../ab_cases.json): скрипт A/B‑оценки (только dev; не влияет на расширение)

<!-- Getting Started -->
## :toolbox: Начало работы

### :bangbang: Требования

- Chrome / Edge / другие Chromium‑браузеры с поддержкой Manifest V3
- Действующий API key провайдера (или собственный endpoint)

### :shopping_cart: Установка (Chrome Web Store)

1. Откройте страницу в Chrome Web Store:  
   https://chromewebstore.google.com/detail/dfggjoimpbaindcocnacfdbkfhepfklh?utm_source=item-share-cb
2. Нажмите «Add to Chrome»
3. Либо найдите «Prompt Patch» в Chrome Web Store и установите

### :gear: Установка (Load unpacked)

1. Склонируйте или скачайте этот репозиторий на свой компьютер  
2. Откройте страницу управления расширениями:
   - Chrome: `chrome://extensions/`
   - Edge: `edge://extensions/`
3. Включите «Developer mode»
4. Нажмите «Load unpacked»
5. Выберите корневую папку репозитория (ту, где находится [`manifest.json`](../manifest.json))

### :eyes: Первое использование

1. Откройте поддерживаемый сайт (например, `https://chatgpt.com/`)
2. Нажмите на ✨ плавающую кнопку рядом с полем ввода, чтобы открыть панель настроек
3. Выберите provider, введите API key и модель (можно нажать «Refresh models»)
4. Выберите язык вывода (`auto` / English / Chinese, etc.) и стиль (Formal/Concise/...)
5. Наберите промпт в поле ввода и нажмите «Optimize»
6. Оптимизированный промпт будет записан обратно; нажмите Undo в статус‑баре, чтобы восстановить

<!-- Development -->
## :hammer_and_wrench: Разработка и отладка

- Логи [`content.js`](../content.js): откройте DevTools на целевом сайте (консоль страницы)
- Логи [`background.js`](../background.js): перейдите к Service Worker расширения на странице расширений и нажмите «Inspect»

### :test_tube: Скрипт A/B-оценки

Проект включает [`ab_eval.js`](../ab_eval.js) (Node.js) для сравнения разных стратегий system prompt (только dev):

```bash
# Пример: требуется Node.js на машине и API key DeepSeek
export DEEPSEEK_API_KEY="..."
node ab_eval.js
```

Необязательные переменные окружения:
- `DEEPSEEK_MODEL` (по умолчанию: `deepseek-chat`)
- `AB_CASES` (по умолчанию: `./ab_cases.json`)

<!-- Privacy -->
## :lock: Безопасность и конфиденциальность

- Настройки (API keys / provider / модель и т. д.) хранятся в `chrome.storage.local` (только локальный браузер).
- При оптимизации расширение отправляет ваш текст ввода + system prompt выбранному стороннему provider.
- Расширение не запускает собственный сервер и не загружает данные проактивно, но providers обрабатывают запрос по своим политикам.

<!-- Roadmap -->
## :compass: Дорожная карта

* [x] Добавить `icons` и улучшить релизные материалы (скриншоты/ссылка на политику конфиденциальности)
* [x] Опубликовать в Chrome Web Store
* [ ] Расширить поддержку сайтов (больше чатов + более надежное определение ввода)
* [ ] Более тонкие настройки вывода (предпочтения длины/структуры/стратегии сохранения оригинала)
* [ ] Опубликовать в Microsoft Edge Add-ons
* [ ] Изучить поддержку Firefox и Safari

<!-- Contributing -->
## :wave: Участие

Issues и PR приветствуются:

- Поддержка новых сайтов (обновить [`manifest.json`](../manifest.json) + `SITE_SELECTORS`)
- Новые providers/модели (улучшить `PROVIDERS`/`callProvider` в [`background.js`](../background.js))
- Улучшения i18n ([`i18n/`](../i18n) `i18n/*.json`)

<!-- License -->
## :warning: Лицензия

MIT License. См. [`LICENSE`](../LICENSE).
