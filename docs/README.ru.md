# Prompt Patch

Оптимизация промптов в один клик на сайтах AI‑чата (локальные настройки; свой API модели).

Назад к главному README: [`README.md`](../README.md)

## Что это

Prompt Patch — расширение Chrome (Manifest V3). Оно вставляет плавающую кнопку и панель настроек рядом с полем ввода на поддерживаемых сайтах AI‑чата. При нажатии «Optimize» расширение отправляет ваш черновик промпта выбранному провайдеру (DeepSeek / OpenAI‑совместимый / Gemini / Anthropic / … или Custom) и записывает оптимизированный промпт обратно в поле ввода, с возможностью Undo.

> Расширение не предоставляет модель: требуется API‑ключ (или свой endpoint).

## Поддерживаемые сайты

Определены в `manifest.json` `content_scripts.matches`:

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

## Архитектура

- `content.js`: находит поле ввода, вставляет UI, читает/пишет текст и отправляет сообщения в background.
- `background.js`: формирует system prompt, вызывает API провайдера, парсит ответ и сохраняет конфиг/историю в `chrome.storage.local`.
- `locales.js` + `i18n/*.json`: локализация UI (RTL для арабского).

## Установка (Load unpacked)

1. Откройте `chrome://extensions/` (или `edge://extensions/`)
2. Включите режим разработчика
3. Нажмите «Load unpacked»
4. Выберите корневую папку репозитория (с `manifest.json`)

## Custom provider (опционально)

Выберите `custom`:

- `Endpoint URL`: ваш endpoint
- `Headers JSON` / `Body JSON`: JSON‑шаблоны с переменными `{{apiKey}}`, `{{systemPrompt}}`, `{{userText}}`, `{{messages}}`
- `Response Path`: путь для извлечения текста (например, `choices.0.message.content`)

> Примечание: runtime host permissions можно запросить только для доменов, объявленных в `manifest.json` `optional_host_permissions`. Если вашего домена нет в списке, добавьте правило вроде `https://example.com/*` и перезагрузите расширение.

## Конфиденциальность

- Настройки (включая API‑ключ) хранятся локально в `chrome.storage.local`.
- Ваш текст отправляется выбранному провайдеру при оптимизации.
- Расширение не использует собственный сервер.
