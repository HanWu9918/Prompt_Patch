<div align="center">
  <h1>Prompt Patch</h1>
  <p>
    Aprimoramento de prompts com um clique em sites de chat de IA.
  </p>
  <p>
    <a href="https://youtu.be/EfhiYl2j7LU">▶ Demo no YouTube</a>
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
    Português
    <span> · </span>
    <a href="README.ru.md">Русский</a>
    <span> · </span>
    <a href="README.ja.md">日本語</a>
    <span> · </span>
    <a href="README.ar.md">العربية</a>
  </p>
</div>

<br />


## Sumário

- [Sumário](#sumário)
- [:star2: Sobre o projeto](#star2-sobre-o-projeto)
  - [:globe_with_meridians: Sites suportados](#globe_with_meridians-sites-suportados)
  - [:dart: Principais recursos](#dart-principais-recursos)
  - [:space_invader: Stack de tecnologia](#space_invader-stack-de-tecnologia)
  - [:gear: Arquitetura principal e fluxo de dados](#gear-arquitetura-principal-e-fluxo-de-dados)
  - [:file_folder: Estrutura do projeto](#file_folder-estrutura-do-projeto)
- [:toolbox: Primeiros passos](#toolbox-primeiros-passos)
  - [:bangbang: Pré-requisitos](#bangbang-pré-requisitos)
  - [:shopping_cart: Instalação (Chrome Web Store)](#shopping_cart-instalação-chrome-web-store)
  - [:gear: Instalação (Load unpacked)](#gear-instalação-load-unpacked)
  - [:eyes: Primeiro uso](#eyes-primeiro-uso)
- [:hammer_and_wrench: Desenvolvimento e depuração](#hammer_and_wrench-desenvolvimento-e-depuração)
  - [:test_tube: Script de avaliação A/B](#test_tube-script-de-avaliação-ab)
- [:lock: Segurança e privacidade](#lock-segurança-e-privacidade)
- [:compass: Roteiro](#compass-roteiro)
- [:wave: Contribuir](#wave-contribuir)
- [:warning: Licença](#warning-licença)

<!-- About the Project -->
## :star2: Sobre o projeto

Prompt Patch é uma **extensão do Chrome (Manifest V3)**. Ela injeta um botão flutuante e um painel de configurações perto do campo de entrada nos sites de chat de IA compatíveis. Ao clicar em “Optimize”, envia o prompt que você está editando para a API do modelo configurado (DeepSeek / OpenAI-compatible / Gemini / Anthropic / … ou Custom), depois grava o “prompt otimizado” de volta no campo de entrada e oferece Undo com um clique para restaurar o texto original.

> A extensão não fornece um modelo. Você precisa trazer sua própria API key (ou seu próprio endpoint) e configurá-la no painel.

### :globe_with_meridians: Sites suportados

Definidos por [`manifest.json`](../manifest.json) `content_scripts.matches`:

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

### :dart: Principais recursos

- **Optimize em um clique**: ler a entrada → chamar o modelo → escrever de volta na entrada
- **Undo**: restaurar o texto original após a otimização (veja `STATE.originalText` em [`content.js`](../content.js))
- **Múltiplos providers**: DeepSeek / OpenAI / OpenRouter / Aliyun Bailian / Zhipu / Kimi / Doubao / Groq / Together / Gemini / Anthropic / Custom
- **Modelos de estilo**: Formal/Casual/Concise/Technical/Creative/Research/Coding (veja [`style_config.json`](../style_config.json), afeta system prompt + temperature/top_p)
- **Política de idioma**: seleção do idioma de saída (inclui `auto`) + tratamento de idiomas mistos (veja `buildLanguageInstruction` em [`background.js`](../background.js))

### :space_invader: Stack de tecnologia

- **Chrome Extension (MV3)**: [`background.js`](../background.js) (service worker) + [`content.js`](../content.js) (content script)
- **Vanilla JS + CSS**: sem ferramentas de build; carregar como Load unpacked
- **Chrome APIs**:
  - `chrome.runtime.sendMessage/onMessage` (content ↔ background)
  - `chrome.storage.local` (armazenamento local de config/histórico)
  - `chrome.permissions` (permissões de host em tempo de execução)

### :gear: Arquitetura principal e fluxo de dados

Em alto nível, Prompt Patch tem duas partes:

- **Lado da página** ([`content.js`](../content.js)): detecta o input ativo do chat, injeta o botão flutuante e o painel de configurações, lê/escreve o texto do prompt e oferece Undo com um clique.
- **Lado do background** ([`background.js`](../background.js)): recebe `OPTIMIZE_PROMPT`, constrói o system prompt (estilo + política de idioma), chama a API do provider selecionado e devolve o prompt otimizado para a página.

### :file_folder: Estrutura do projeto

- [`manifest.json`](../manifest.json): config MV3, sites injetados, scripts e assets
- [`content.js`](../content.js): detecção de input, injeção de UI, leitura/escrita de config, solicitações de otimização, escrita de volta, Undo
- [`background.js`](../background.js): tratamento de mensagens, config/profiles, system prompt, chamadas de provider, busca de modelos, histórico
- [`locales.js`](../locales.js): seleção de idioma da UI, carrega [`i18n/`](../i18n) (`i18n/*.json`), fornece `t()` e suporte RTL
- [`i18n/`](../i18n): traduções de UI (`i18n/*.json`)
- [`style_config.json`](../style_config.json): modelos de estilo (systemFocus/guidelines/temperature/top_p)
- [`styles.css`](../styles.css): estilos do botão flutuante e do painel
- [`ab_eval.js`](../ab_eval.js) / [`ab_cases.json`](../ab_cases.json): script de avaliação A/B (apenas dev; não afeta a extensão)

<!-- Getting Started -->
## :toolbox: Primeiros passos

### :bangbang: Pré-requisitos

- Chrome / Edge / outros navegadores Chromium que suportem Manifest V3
- Uma API key válida do provider (ou seu próprio endpoint)

### :shopping_cart: Instalação (Chrome Web Store)

1. Abra a listagem no Chrome Web Store:  
   https://chromewebstore.google.com/detail/dfggjoimpbaindcocnacfdbkfhepfklh?utm_source=item-share-cb
2. Clique em “Add to Chrome”
3. Alternativamente, procure “Prompt Patch” no Chrome Web Store e instale

### :gear: Instalação (Load unpacked)

1. Clone ou baixe este repo para sua máquina  
2. Abra a página de gerenciamento de extensões:
   - Chrome: `chrome://extensions/`
   - Edge: `edge://extensions/`
3. Ative o “Developer mode”
4. Clique em “Load unpacked”
5. Selecione a pasta raiz do repo (a que contém [`manifest.json`](../manifest.json))

### :eyes: Primeiro uso

1. Abra um site compatível (por exemplo `https://chatgpt.com/`)
2. Clique no botão flutuante ✨ perto do input para abrir o painel de configurações
3. Escolha um provider, preencha sua API key e o modelo (você pode clicar em “Refresh models”)
4. Escolha o idioma de saída (`auto` / English / Chinese, etc.) e o estilo (Formal/Concise/...)
5. Escreva um prompt no input e clique em “Optimize”
6. O prompt otimizado é escrito de volta; clique em Undo na barra de status para restaurar

<!-- Development -->
## :hammer_and_wrench: Desenvolvimento e depuração

- Logs do [`content.js`](../content.js): abra o DevTools no site alvo (console da página)
- Logs do [`background.js`](../background.js): vá ao Service Worker da extensão na página de extensões e clique em “Inspect”

### :test_tube: Script de avaliação A/B

Este projeto inclui [`ab_eval.js`](../ab_eval.js) (Node.js) para comparar diferentes estratégias de system prompt (apenas dev):

```bash
# Exemplo: requer Node.js na sua máquina e uma API key do DeepSeek
export DEEPSEEK_API_KEY="..."
node ab_eval.js
```

Variáveis de ambiente opcionais:
- `DEEPSEEK_MODEL` (padrão: `deepseek-chat`)
- `AB_CASES` (padrão: `./ab_cases.json`)

<!-- Privacy -->
## :lock: Segurança e privacidade

- Configurações (API keys / provider / modelo, etc.) são armazenadas em `chrome.storage.local` (apenas no navegador local).
- Ao otimizar, a extensão envia seu texto de entrada + system prompt ao provider terceirizado selecionado.
- A extensão não executa seu próprio servidor nem envia dados proativamente, mas os providers processarão sua solicitação conforme suas políticas.

<!-- Roadmap -->
## :compass: Roteiro

* [x] Adicionar `icons` e melhorar os assets de publicação (capturas/link de política de privacidade)
* [x] Publicar no Chrome Web Store
* [ ] Expandir o suporte a sites (mais chats + detecção de input mais robusta)
* [ ] Controles de saída mais finos (preferências de comprimento/estrutura/estratégia de preservar o original)
* [ ] Publicar no Microsoft Edge Add-ons
* [ ] Explorar suporte a Firefox e Safari

<!-- Contributing -->
## :wave: Contribuir

Issues e PRs são bem-vindos:

- Suporte a novos sites (atualize [`manifest.json`](../manifest.json) + `SITE_SELECTORS`)
- Novos providers/modelos (melhore `PROVIDERS`/`callProvider` em [`background.js`](../background.js))
- Melhorias de i18n ([`i18n/`](../i18n) `i18n/*.json`)

<!-- License -->
## :warning: Licença

MIT License. Veja [`LICENSE`](../LICENSE).
