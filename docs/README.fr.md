# Prompt Patch

Amélioration de prompts en un clic sur des sites de chat IA (réglages locaux ; API à fournir).

Retour au README principal : [`README.md`](../README.md)

## Présentation

Prompt Patch est une extension Chrome (Manifest V3). Elle injecte un bouton flottant et un panneau de réglages près de la zone de saisie sur les sites compatibles. Quand vous cliquez sur « Optimiser », elle envoie votre brouillon de prompt au fournisseur configuré (DeepSeek / compatible OpenAI / Gemini / Anthropic / … ou Custom) et réécrit le prompt optimisé dans la zone de saisie, avec une option Annuler (Undo).

> L’extension n’intègre pas de modèle : vous devez configurer une clé API (ou votre propre endpoint).

## Sites pris en charge

Définis dans `manifest.json` `content_scripts.matches` :

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

## Architecture

- `content.js` : détecte la zone de saisie, injecte l’UI, lit/écrit le texte et envoie les messages au background.
- `background.js` : construit le system prompt, appelle l’API du fournisseur, parse la réponse et stocke config/historique dans `chrome.storage.local`.
- `locales.js` + `i18n/*.json` : i18n de l’UI (RTL pour l’arabe).

## Installation (Load unpacked)

1. Ouvrez `chrome://extensions/` (ou `edge://extensions/`)
2. Activez le mode développeur
3. Cliquez sur « Load unpacked »
4. Sélectionnez le dossier racine (contient `manifest.json`)

## Fournisseur personnalisé (optionnel)

Sélectionnez `custom` :

- `Endpoint URL` : votre endpoint
- `Headers JSON` / `Body JSON` : modèles JSON avec variables `{{apiKey}}`, `{{systemPrompt}}`, `{{userText}}`, `{{messages}}`
- `Response Path` : chemin pour extraire le texte (ex. `choices.0.message.content`)

> Remarque : les permissions d’hôte à l’exécution ne peuvent être demandées que pour les domaines déclarés dans `manifest.json` `optional_host_permissions`. Si votre domaine n’est pas listé, ajoutez une règle comme `https://example.com/*` puis rechargez l’extension.

## Confidentialité

- Les réglages (dont la clé API) sont stockés localement dans `chrome.storage.local`.
- Votre texte est envoyé au fournisseur choisi au moment de l’optimisation.
- L’extension n’exécute pas de serveur propre.
