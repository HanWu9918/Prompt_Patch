# Prompt Patch

Optimización de prompts con un clic en sitios de chat de IA (configuración local; trae tu propia API).

Volver al README principal: [`README.md`](../README.md)

## Qué es

Prompt Patch es una extensión de Chrome (Manifest V3). Inserta un botón flotante y un panel de configuración cerca del cuadro de entrada en sitios de chat de IA compatibles. Al pulsar “Optimizar”, envía tu borrador de prompt al proveedor configurado (DeepSeek / compatible con OpenAI / Gemini / Anthropic / … o Custom) y escribe el prompt optimizado de vuelta en el cuadro de entrada, con opción de deshacer (Undo).

> La extensión no incluye un modelo: debes configurar una clave API (o tu propio endpoint).

## Sitios compatibles

Definidos en `manifest.json` `content_scripts.matches`:

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

## Arquitectura

- `content.js`: detecta el input, inserta UI, lee/escribe texto y envía mensajes al background.
- `background.js`: construye el system prompt, llama a la API del proveedor, parsea la respuesta y guarda configuración/historial en `chrome.storage.local`.
- `locales.js` + `i18n/*.json`: traducciones de UI (incluye RTL para árabe).

## Instalación (Load unpacked)

1. Abre `chrome://extensions/` (o `edge://extensions/`)
2. Activa “Developer mode”
3. Pulsa “Load unpacked”
4. Selecciona la carpeta raíz del repositorio (contiene `manifest.json`)

## Proveedor personalizado (opcional)

Selecciona `custom`:

- `Endpoint URL`: tu endpoint
- `Headers JSON` / `Body JSON`: plantillas JSON con variables como `{{apiKey}}`, `{{systemPrompt}}`, `{{userText}}`, `{{messages}}`
- `Response Path`: ruta para extraer el texto (p. ej. `choices.0.message.content`)

> Nota: los permisos de host en tiempo de ejecución solo se pueden solicitar para dominios declarados en `manifest.json` `optional_host_permissions`. Si tu dominio no está en la lista, añade una regla como `https://example.com/*` y recarga la extensión.

## Privacidad

- La configuración (incluida la API key) se guarda localmente en `chrome.storage.local`.
- Tu texto se envía al proveedor seleccionado cuando optimizas.
- La extensión no utiliza servidor propio.
