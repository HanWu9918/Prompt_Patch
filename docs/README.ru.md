# Prompt Patch

Оптимизация промптов в один клик на сайтах AI‑чата (локальные настройки; свой API модели).

Демо: `https://youtu.be/EfhiYl2j7LU`

Назад к главному README: [`README.md`](../README.md)

## Что это

Prompt Patch — расширение Chrome (Manifest V3). Оно вставляет плавающую кнопку и панель настроек рядом с полем ввода на поддерживаемых сайтах AI‑чата. При нажатии «Optimize» расширение отправляет ваш черновик промпта выбранному провайдеру (DeepSeek / OpenAI‑совместимый / Gemini / Anthropic / … или Custom) и записывает оптимизированный промпт обратно в поле ввода, с возможностью Undo.

> Расширение не предоставляет модель: требуется API‑ключ (или свой endpoint).

## Поддерживаемые сайты

Определены в [`manifest.json`](../manifest.json) `content_scripts.matches`:

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

## Архитектура

- [`content.js`](../content.js): находит поле ввода, вставляет UI, читает/пишет текст и отправляет сообщения в background.
- [`background.js`](../background.js): формирует system prompt, вызывает API провайдера, парсит ответ и сохраняет конфиг/историю в `chrome.storage.local`.
- [`locales.js`](../locales.js) + [`i18n/`](../i18n) (`i18n/*.json`): локализация UI (RTL для арабского).

## Ключевые возможности

- **Оптимизация в один клик**: прочитать input → вызвать модель → записать обратно
- **Undo**: восстановление исходного текста после оптимизации (см. `STATE.originalText` в [`content.js`](../content.js))
- **Несколько провайдеров**: DeepSeek / OpenAI / OpenRouter / Aliyun Bailian / Zhipu / Kimi / Doubao / Groq / Together / Gemini / Anthropic / Custom
- **Обновление списка моделей**: некоторые провайдеры поддерживают `/models` (см. `FETCH_MODELS` в [`background.js`](../background.js))
- **Шаблоны стиля**: Formal/Casual/Concise/Technical/Creative/Research/Coding (см. [`style_config.json`](../style_config.json), влияет на system prompt + temperature/top_p)
- **Политика языка**: язык вывода (включая `auto`) + обработка смешанных языков (см. `buildLanguageInstruction` в [`background.js`](../background.js))
- **«Зеркалирование стиля письма»**: суммирует недавние черновики (списки/заголовки/тон) и добавляет это как инструкцию (см. `summarizeUserVoice` / `buildVoiceInstruction` в [`background.js`](../background.js))
- **UI i18n**: строки из [`i18n/`](../i18n) (`i18n/*.json`), включая RTL (арабский) (см. [`locales.js`](../locales.js))
- **Права на домены по запросу**: `optional_host_permissions` + `chrome.permissions.request()` во время работы (см. `ensureHostAccessForUrl` в [`background.js`](../background.js))

## Установка (Load unpacked)

1. Откройте `chrome://extensions/` (или `edge://extensions/`)
2. Включите режим разработчика
3. Нажмите «Load unpacked»
4. Выберите корневую папку репозитория (с [`manifest.json`](../manifest.json))

## Первое использование

1. Откройте поддерживаемый сайт (например `https://chatgpt.com/`)
2. Нажмите на плавающую кнопку ✨ рядом с полем ввода, чтобы открыть панель настроек
3. Выберите провайдера, укажите API‑ключ и модель (можно нажать “Refresh models”)
4. Выберите язык вывода (`auto` / English / Chinese, etc.) и стиль (Formal/Concise/...)
5. Напишите промпт и нажмите “Optimize”
6. Используйте Undo в строке статуса, чтобы вернуть исходный текст

## Custom provider (опционально)

Выберите `custom`:

- `Endpoint URL`: ваш endpoint
- `Headers JSON` / `Body JSON`: JSON‑шаблоны с переменными `{{apiKey}}`, `{{systemPrompt}}`, `{{userText}}`, `{{messages}}`
- `Response Path`: путь для извлечения текста (например, `choices.0.message.content`)

> Примечание: runtime host permissions можно запросить только для доменов, объявленных в [`manifest.json`](../manifest.json) `optional_host_permissions`. Если вашего домена нет в списке, добавьте правило вроде `https://example.com/*` и перезагрузите расширение.

## Конфиденциальность

- Настройки (включая API‑ключ) хранятся локально в `chrome.storage.local`.
- При оптимизации в сторонний сервис отправляются введённый текст + system prompt.
- Расширение не использует собственный сервер.

## Лицензия

MIT License. См. [`LICENSE`](../LICENSE).
