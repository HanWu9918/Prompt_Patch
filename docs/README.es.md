# Prompt Patch

Optimización de prompts con un clic en sitios de chat de IA (configuración local; trae tu propia API).

Demo: `https://youtu.be/EfhiYl2j7LU`

Volver al README principal: [`README.md`](../README.md)

## Qué es

Prompt Patch es una extensión de Chrome (Manifest V3). Inserta un botón flotante y un panel de configuración cerca del cuadro de entrada en sitios de chat de IA compatibles. Al pulsar “Optimizar”, envía tu borrador de prompt al proveedor configurado (DeepSeek / compatible con OpenAI / Gemini / Anthropic / … o Custom) y escribe el prompt optimizado de vuelta en el cuadro de entrada, con opción de deshacer (Undo).

> La extensión no incluye un modelo: debes configurar una clave API (o tu propio endpoint).

## Sitios compatibles

Definidos en [`manifest.json`](../manifest.json) `content_scripts.matches`:

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

## Arquitectura

- [`content.js`](../content.js): detecta el input, inserta UI, lee/escribe texto y envía mensajes al background.
- [`background.js`](../background.js): construye el system prompt, llama a la API del proveedor, parsea la respuesta y guarda configuración/historial en `chrome.storage.local`.
- [`locales.js`](../locales.js) + [`i18n/`](../i18n) (`i18n/*.json`): traducciones de UI (incluye RTL para árabe).

## Funciones clave

- **Optimización con un clic**: leer input → llamar al modelo → escribir de vuelta
- **Deshacer (Undo)**: restaurar el texto original tras optimizar (ver `STATE.originalText` en [`content.js`](../content.js))
- **Múltiples proveedores**: DeepSeek / OpenAI / OpenRouter / Aliyun Bailian / Zhipu / Kimi / Doubao / Groq / Together / Gemini / Anthropic / Custom
- **Actualizar lista de modelos**: algunos proveedores pueden listar `/models` (ver `FETCH_MODELS` en [`background.js`](../background.js))
- **Plantillas de estilo**: Formal/Casual/Concise/Technical/Creative/Research/Coding (ver [`style_config.json`](../style_config.json), afecta system prompt + temperature/top_p)
- **Política de idioma**: idioma de salida (incluye `auto`) + manejo de idiomas mixtos (ver `buildLanguageInstruction` en [`background.js`](../background.js))
- **“Espejo de hábitos de escritura”**: resume borradores recientes (listas/títulos/tono) como instrucción extra (ver `summarizeUserVoice` / `buildVoiceInstruction` en [`background.js`](../background.js))
- **UI multilenguaje (i18n)**: textos desde [`i18n/`](../i18n) (`i18n/*.json`), incluye RTL (árabe) (ver [`locales.js`](../locales.js))
- **Permisos de dominio bajo demanda**: `optional_host_permissions` + `chrome.permissions.request()` en tiempo de ejecución (ver `ensureHostAccessForUrl` en [`background.js`](../background.js))

## Instalación (Load unpacked)

1. Abre `chrome://extensions/` (o `edge://extensions/`)
2. Activa “Developer mode”
3. Pulsa “Load unpacked”
4. Selecciona la carpeta raíz del repositorio (contiene [`manifest.json`](../manifest.json))

## Primer uso

1. Abre un sitio compatible (por ejemplo `https://chatgpt.com/`)
2. Haz clic en el botón flotante ✨ cerca del input para abrir el panel
3. Elige un proveedor y completa tu API key y modelo (puedes pulsar “Refresh models”)
4. Selecciona idioma de salida (`auto` / English / Chinese, etc.) y estilo (Formal/Concise/...)
5. Escribe tu prompt en el input y pulsa “Optimize”
6. Usa Undo en la barra de estado para restaurar el texto original

## Proveedor personalizado (opcional)

Selecciona `custom`:

- `Endpoint URL`: tu endpoint
- `Headers JSON` / `Body JSON`: plantillas JSON con variables como `{{apiKey}}`, `{{systemPrompt}}`, `{{userText}}`, `{{messages}}`
- `Response Path`: ruta para extraer el texto (p. ej. `choices.0.message.content`)

> Nota: los permisos de host en tiempo de ejecución solo se pueden solicitar para dominios declarados en [`manifest.json`](../manifest.json) `optional_host_permissions`. Si tu dominio no está en la lista, añade una regla como `https://example.com/*` y recarga la extensión.

## Privacidad

- La configuración (incluida la API key) se guarda localmente en `chrome.storage.local`.
- Al optimizar, el texto del input + system prompt se envían al proveedor de terceros que elijas.
- La extensión no utiliza servidor propio.

## Licencia

Licencia MIT. Ver [`LICENSE`](../LICENSE).
