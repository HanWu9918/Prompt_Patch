<div align="center">
  <h1>Prompt Patch</h1>
  <p>
    Pulido de prompts con un clic en sitios de chat con IA.
  </p>
  <p>
    <a href="https://youtu.be/EfhiYl2j7LU">▶ Demo en YouTube</a>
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
    Español
    <span> · </span>
    <a href="README.fr.md">Français</a>
    <span> · </span>
    <a href="README.de.md">Deutsch</a>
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


## Tabla de contenidos

- [Tabla de contenidos](#tabla-de-contenidos)
- [:star2: Sobre el proyecto](#star2-sobre-el-proyecto)
  - [:globe_with_meridians: Sitios compatibles](#globe_with_meridians-sitios-compatibles)
  - [:dart: Funciones clave](#dart-funciones-clave)
  - [:space_invader: Stack tecnológico](#space_invader-stack-tecnológico)
  - [:gear: Arquitectura principal y flujo de datos](#gear-arquitectura-principal-y-flujo-de-datos)
  - [:file_folder: Estructura del proyecto](#file_folder-estructura-del-proyecto)
- [:toolbox: Primeros pasos](#toolbox-primeros-pasos)
  - [:bangbang: Requisitos previos](#bangbang-requisitos-previos)
  - [:shopping_cart: Instalación (Chrome Web Store)](#shopping_cart-instalación-chrome-web-store)
  - [:gear: Instalación (Load unpacked)](#gear-instalación-load-unpacked)
  - [:eyes: Primer uso](#eyes-primer-uso)
- [:hammer_and_wrench: Desarrollo y depuración](#hammer_and_wrench-desarrollo-y-depuración)
  - [:test_tube: Script de evaluación A/B](#test_tube-script-de-evaluación-ab)
- [:lock: Seguridad y privacidad](#lock-seguridad-y-privacidad)
- [:compass: Hoja de ruta](#compass-hoja-de-ruta)
- [:wave: Contribuir](#wave-contribuir)
- [:warning: Licencia](#warning-licencia)

<!-- About the Project -->
## :star2: Sobre el proyecto

Prompt Patch es una **extensión de Chrome (Manifest V3)**. Inserta un botón flotante y un panel de ajustes cerca del campo de entrada en sitios de chat con IA compatibles. Al hacer clic en “Optimize”, envía el prompt que estás editando a la API del modelo que configuraste (DeepSeek / OpenAI-compatible / Gemini / Anthropic / … o Custom), luego escribe el “prompt optimizado” de vuelta en el cuadro de entrada y admite Undo con un clic para restaurar el texto original.

> La extensión no proporciona un modelo. Debes aportar tu propia API key (o tu propio endpoint) y configurarla en el panel.

### :globe_with_meridians: Sitios compatibles

Definidos por [`manifest.json`](../manifest.json) `content_scripts.matches`:

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

### :dart: Funciones clave

- **Optimize con un clic**: leer la entrada → llamar al modelo → escribir de vuelta en la entrada
- **Undo**: restaurar el texto original tras la optimización (ver `STATE.originalText` en [`content.js`](../content.js))
- **Múltiples providers**: DeepSeek / OpenAI / OpenRouter / Aliyun Bailian / Zhipu / Kimi / Doubao / Groq / Together / Gemini / Anthropic / Custom
- **Plantillas de estilo**: Formal/Casual/Concise/Technical/Creative/Research/Coding (ver [`style_config.json`](../style_config.json), afecta system prompt + temperature/top_p)
- **Política de idioma**: selección del idioma de salida (incluye `auto`) + manejo de idiomas mixtos (ver `buildLanguageInstruction` en [`background.js`](../background.js))

### :space_invader: Stack tecnológico

- **Chrome Extension (MV3)**: [`background.js`](../background.js) (service worker) + [`content.js`](../content.js) (content script)
- **Vanilla JS + CSS**: sin herramientas de build; cargar sin empaquetar directamente
- **Chrome APIs**:
  - `chrome.runtime.sendMessage/onMessage` (content ↔ background)
  - `chrome.storage.local` (configuración/historial locales)
  - `chrome.permissions` (permisos de host en tiempo de ejecución)

### :gear: Arquitectura principal y flujo de datos

A alto nivel, Prompt Patch tiene dos partes:

- **Lado de la página** ([`content.js`](../content.js)): detecta el input activo del chat, inserta el botón flotante y el panel de ajustes, lee/escribe el texto del prompt y admite Undo con un clic.
- **Lado de background** ([`background.js`](../background.js)): recibe `OPTIMIZE_PROMPT`, construye el system prompt (estilo + política de idioma), llama a la API del provider seleccionado y devuelve el prompt optimizado a la página.

### :file_folder: Estructura del proyecto

- [`manifest.json`](../manifest.json): configuración MV3, sitios inyectados, scripts y assets
- [`content.js`](../content.js): detección de input, inyección de UI, lectura/escritura de config, solicitudes de optimización, escritura de vuelta, Undo
- [`background.js`](../background.js): manejo de mensajes, config/profiles, system prompt, llamadas a providers, obtención de modelos, historial
- [`locales.js`](../locales.js): selección de idioma de UI, carga [`i18n/`](../i18n) (`i18n/*.json`), provee `t()` y soporte RTL
- [`i18n/`](../i18n): traducciones de UI (`i18n/*.json`)
- [`style_config.json`](../style_config.json): plantillas de estilo (systemFocus/guidelines/temperature/top_p)
- [`styles.css`](../styles.css): estilos del botón flotante y del panel
- [`ab_eval.js`](../ab_eval.js) / [`ab_cases.json`](../ab_cases.json): script de evaluación A/B (solo desarrollo; no afecta la extensión)

<!-- Getting Started -->
## :toolbox: Primeros pasos

### :bangbang: Requisitos previos

- Chrome / Edge / otros navegadores Chromium que soporten Manifest V3
- Una API key válida de provider (o tu propio endpoint)

### :shopping_cart: Instalación (Chrome Web Store)

1. Abre la ficha en Chrome Web Store:  
   https://chromewebstore.google.com/detail/dfggjoimpbaindcocnacfdbkfhepfklh?utm_source=item-share-cb
2. Haz clic en “Add to Chrome”
3. Alternativamente, busca “Prompt Patch” en Chrome Web Store e instálalo

### :gear: Instalación (Load unpacked)

1. Clona o descarga este repo en tu máquina  
2. Abre la página de gestión de extensiones:
   - Chrome: `chrome://extensions/`
   - Edge: `edge://extensions/`
3. Habilita “Developer mode”
4. Haz clic en “Load unpacked”
5. Selecciona la carpeta raíz del repo (la que contiene [`manifest.json`](../manifest.json))

### :eyes: Primer uso

1. Abre un sitio compatible (por ejemplo `https://chatgpt.com/`)
2. Haz clic en el botón flotante ✨ cerca del input para abrir el panel de ajustes
3. Elige un provider y completa tu API key y modelo (puedes hacer clic en “Refresh models”)
4. Elige el idioma de salida (`auto` / English / Chinese, etc.) y el estilo (Formal/Concise/...)
5. Redacta un prompt en el input y luego haz clic en “Optimize”
6. El prompt optimizado se escribe de vuelta; haz clic en Undo en la barra de estado para restaurar

<!-- Development -->
## :hammer_and_wrench: Desarrollo y depuración

- Logs de [`content.js`](../content.js): abre DevTools en el sitio objetivo (consola de la página)
- Logs de [`background.js`](../background.js): ve al Service Worker de la extensión en la página de extensiones y haz clic en “Inspect”

### :test_tube: Script de evaluación A/B

Este proyecto incluye [`ab_eval.js`](../ab_eval.js) (Node.js) para comparar distintas estrategias de system prompt (solo desarrollo):

```bash
# Ejemplo: requiere Node.js en tu máquina y una API key de DeepSeek
export DEEPSEEK_API_KEY="..."
node ab_eval.js
```

Variables de entorno opcionales:
- `DEEPSEEK_MODEL` (por defecto: `deepseek-chat`)
- `AB_CASES` (por defecto: `./ab_cases.json`)

<!-- Privacy -->
## :lock: Seguridad y privacidad

- Los ajustes (API keys / provider / modelo, etc.) se guardan en `chrome.storage.local` (solo navegador local).
- Al optimizar, la extensión envía tu texto de entrada + system prompt al provider de terceros que seleccionaste.
- La extensión no opera su propio servidor ni sube datos de forma proactiva, pero los providers procesarán tu solicitud según sus políticas.

<!-- Roadmap -->
## :compass: Hoja de ruta

* [x] Añadir `icons` y mejorar los assets de publicación (capturas/enlace de privacidad)
* [x] Publicar en Chrome Web Store
* [ ] Ampliar compatibilidad de sitios (más chats + detección de input más robusta)
* [ ] Controles de salida más finos (preferencias de longitud/estructura/estrategia de preservar original)
* [ ] Publicar en Microsoft Edge Add-ons
* [ ] Explorar compatibilidad con Firefox y Safari

<!-- Contributing -->
## :wave: Contribuir

Se aceptan issues y PRs:

- Soporte de nuevos sitios (actualizar [`manifest.json`](../manifest.json) + `SITE_SELECTORS`)
- Nuevos providers/modelos (mejorar `PROVIDERS`/`callProvider` en [`background.js`](../background.js))
- Mejoras de i18n ([`i18n/`](../i18n) `i18n/*.json`)

<!-- License -->
## :warning: Licencia

MIT License. Ver [`LICENSE`](../LICENSE).
