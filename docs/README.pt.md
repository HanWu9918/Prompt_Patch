# Prompt Patch

Otimização de prompts com um clique em sites de chat de IA (configurações locais; traga sua própria API).

Voltar ao README principal: [`README.md`](../README.md)

## O que é

Prompt Patch é uma extensão do Chrome (Manifest V3). Ela injeta um botão flutuante e um painel de configurações perto do campo de entrada em sites de chat de IA compatíveis. Ao clicar em “Optimize”, ela envia seu rascunho de prompt ao provedor configurado (DeepSeek / compatível com OpenAI / Gemini / Anthropic / … ou Custom) e escreve o prompt otimizado de volta no campo de entrada, com opção de desfazer (Undo).

> A extensão não inclui modelo: você precisa configurar uma API key (ou seu próprio endpoint).

## Sites suportados

Definidos em `manifest.json` `content_scripts.matches`:

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

## Arquitetura

- `content.js`: encontra o input, injeta UI, lê/escreve texto e envia mensagens ao background.
- `background.js`: monta o system prompt, chama a API do provedor, faz parse da resposta e salva config/histórico em `chrome.storage.local`.
- `locales.js` + `i18n/*.json`: i18n da UI (RTL para árabe).

## Instalação (Load unpacked)

1. Abra `chrome://extensions/` (ou `edge://extensions/`)
2. Ative o modo desenvolvedor
3. Clique em “Load unpacked”
4. Selecione a pasta raiz do repositório (contém `manifest.json`)

## Provedor customizado (opcional)

Selecione `custom`:

- `Endpoint URL`: seu endpoint
- `Headers JSON` / `Body JSON`: templates JSON com variáveis `{{apiKey}}`, `{{systemPrompt}}`, `{{userText}}`, `{{messages}}`
- `Response Path`: caminho para extrair o texto (ex.: `choices.0.message.content`)

> Nota: permissões de host em tempo de execução só podem ser solicitadas para domínios declarados em `manifest.json` `optional_host_permissions`. Se o seu domínio não estiver na lista, adicione uma regra como `https://example.com/*` e recarregue a extensão.

## Privacidade

- As configurações (incluindo API key) ficam em `chrome.storage.local` (somente no navegador local).
- Seu texto é enviado ao provedor escolhido quando você otimiza.
- A extensão não usa servidor próprio.
