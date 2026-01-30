# Prompt Patch

Otimização de prompts com um clique em sites de chat de IA (configurações locais; traga sua própria API).

Demo: `https://youtu.be/EfhiYl2j7LU`

Voltar ao README principal: [`README.md`](../README.md)

## O que é

Prompt Patch é uma extensão do Chrome (Manifest V3). Ela injeta um botão flutuante e um painel de configurações perto do campo de entrada em sites de chat de IA compatíveis. Ao clicar em “Optimize”, ela envia seu rascunho de prompt ao provedor configurado (DeepSeek / compatível com OpenAI / Gemini / Anthropic / … ou Custom) e escreve o prompt otimizado de volta no campo de entrada, com opção de desfazer (Undo).

> A extensão não inclui modelo: você precisa configurar uma API key (ou seu próprio endpoint).

## Sites suportados

Definidos em [`manifest.json`](../manifest.json) `content_scripts.matches`:

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

## Arquitetura

- [`content.js`](../content.js): encontra o input, injeta UI, lê/escreve texto e envia mensagens ao background.
- [`background.js`](../background.js): monta o system prompt, chama a API do provedor, faz parse da resposta e salva config/histórico em `chrome.storage.local`.
- [`locales.js`](../locales.js) + [`i18n/`](../i18n) (`i18n/*.json`): i18n da UI (RTL para árabe).

## Principais recursos

- **Otimização com um clique**: ler input → chamar o modelo → escrever de volta
- **Desfazer (Undo)**: restaurar o texto original após otimização (ver `STATE.originalText` em [`content.js`](../content.js))
- **Vários provedores**: DeepSeek / OpenAI / OpenRouter / Aliyun Bailian / Zhipu / Kimi / Doubao / Groq / Together / Gemini / Anthropic / Custom
- **Atualizar lista de modelos**: alguns provedores suportam `/models` (ver `FETCH_MODELS` em [`background.js`](../background.js))
- **Modelos de estilo**: Formal/Casual/Concise/Technical/Creative/Research/Coding (ver [`style_config.json`](../style_config.json), afeta system prompt + temperature/top_p)
- **Política de idioma**: idioma de saída (inclui `auto`) + tratamento de idiomas mistos (ver `buildLanguageInstruction` em [`background.js`](../background.js))
- **“Espelhamento de hábitos de escrita”**: resume rascunhos recentes (listas/títulos/tom) como instrução extra (ver `summarizeUserVoice` / `buildVoiceInstruction` em [`background.js`](../background.js))
- **UI multilíngue (i18n)**: textos via [`i18n/`](../i18n) (`i18n/*.json`), inclui RTL (árabe) (ver [`locales.js`](../locales.js))
- **Permissões de domínio sob demanda**: `optional_host_permissions` + `chrome.permissions.request()` em runtime (ver `ensureHostAccessForUrl` em [`background.js`](../background.js))

## Instalação (Load unpacked)

1. Abra `chrome://extensions/` (ou `edge://extensions/`)
2. Ative o modo desenvolvedor
3. Clique em “Load unpacked”
4. Selecione a pasta raiz do repositório (contém [`manifest.json`](../manifest.json))

## Primeiro uso

1. Abra um site suportado (ex.: `https://chatgpt.com/`)
2. Clique no botão flutuante ✨ perto do input para abrir o painel
3. Escolha um provedor e informe sua API key e modelo (você pode clicar em “Refresh models”)
4. Selecione idioma de saída (`auto` / English / Chinese, etc.) e estilo (Formal/Concise/...)
5. Escreva seu prompt no input e clique em “Optimize”
6. Use Undo na barra de status para restaurar o texto original

## Provedor customizado (opcional)

Selecione `custom`:

- `Endpoint URL`: seu endpoint
- `Headers JSON` / `Body JSON`: templates JSON com variáveis `{{apiKey}}`, `{{systemPrompt}}`, `{{userText}}`, `{{messages}}`
- `Response Path`: caminho para extrair o texto (ex.: `choices.0.message.content`)

> Nota: permissões de host em tempo de execução só podem ser solicitadas para domínios declarados em [`manifest.json`](../manifest.json) `optional_host_permissions`. Se o seu domínio não estiver na lista, adicione uma regra como `https://example.com/*` e recarregue a extensão.

## Privacidade

- As configurações (incluindo API key) ficam em `chrome.storage.local` (somente no navegador local).
- Ao otimizar, o texto do input + o system prompt são enviados ao provedor terceirizado selecionado.
- A extensão não usa servidor próprio.

## Licença

Licença MIT. Veja [`LICENSE`](../LICENSE).
