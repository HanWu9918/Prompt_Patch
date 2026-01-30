# Prompt Patch

Amélioration de prompts en un clic sur des sites de chat IA (réglages locaux ; API à fournir).

Démo : `https://youtu.be/EfhiYl2j7LU`

Retour au README principal : [`README.md`](../README.md)

## Présentation

Prompt Patch est une extension Chrome (Manifest V3). Elle injecte un bouton flottant et un panneau de réglages près de la zone de saisie sur les sites compatibles. Quand vous cliquez sur « Optimiser », elle envoie votre brouillon de prompt au fournisseur configuré (DeepSeek / compatible OpenAI / Gemini / Anthropic / … ou Custom) et réécrit le prompt optimisé dans la zone de saisie, avec une option Annuler (Undo).

> L’extension n’intègre pas de modèle : vous devez configurer une clé API (ou votre propre endpoint).

## Sites pris en charge

Définis dans [`manifest.json`](../manifest.json) `content_scripts.matches` :

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

## Architecture

- [`content.js`](../content.js) : détecte la zone de saisie, injecte l’UI, lit/écrit le texte et envoie les messages au background.
- [`background.js`](../background.js) : construit le system prompt, appelle l’API du fournisseur, parse la réponse et stocke config/historique dans `chrome.storage.local`.
- [`locales.js`](../locales.js) + [`i18n/`](../i18n) (`i18n/*.json`) : i18n de l’UI (RTL pour l’arabe).

## Fonctions clés

- **Optimisation en un clic** : lecture → appel du modèle → écriture dans l’input
- **Annuler (Undo)** : restaurer le texte original après optimisation (voir `STATE.originalText` dans [`content.js`](../content.js))
- **Multiples fournisseurs** : DeepSeek / OpenAI / OpenRouter / Aliyun Bailian / Zhipu / Kimi / Doubao / Groq / Together / Gemini / Anthropic / Custom
- **Rafraîchissement des modèles** : certains fournisseurs peuvent lister `/models` (voir `FETCH_MODELS` dans [`background.js`](../background.js))
- **Styles** : Formal/Casual/Concise/Technical/Creative/Research/Coding (voir [`style_config.json`](../style_config.json), influence system prompt + temperature/top_p)
- **Politique de langue** : langue de sortie (incl. `auto`) + gestion du texte mixte (voir `buildLanguageInstruction` dans [`background.js`](../background.js))
- **“Miroir du style d’écriture”** : résume les brouillons récents (listes/titres/ton) comme instruction additionnelle (voir `summarizeUserVoice` / `buildVoiceInstruction` dans [`background.js`](../background.js))
- **UI multilingue (i18n)** : textes via [`i18n/`](../i18n) (`i18n/*.json`), inclut RTL (arabe) (voir [`locales.js`](../locales.js))
- **Permissions de domaine à la demande** : `optional_host_permissions` + `chrome.permissions.request()` (voir `ensureHostAccessForUrl` dans [`background.js`](../background.js))

## Installation (Load unpacked)

1. Ouvrez `chrome://extensions/` (ou `edge://extensions/`)
2. Activez le mode développeur
3. Cliquez sur « Load unpacked »
4. Sélectionnez le dossier racine (contient [`manifest.json`](../manifest.json))

## Première utilisation

1. Ouvrez un site pris en charge (par ex. `https://chatgpt.com/`)
2. Cliquez sur le bouton flottant ✨ près de l’input pour ouvrir le panneau
3. Choisissez un fournisseur, saisissez votre clé API et le modèle (vous pouvez cliquer sur “Refresh models”)
4. Choisissez la langue de sortie (`auto` / English / Chinese, etc.) et le style (Formal/Concise/...)
5. Rédigez un prompt dans l’input puis cliquez sur “Optimize”
6. Utilisez Undo dans la barre d’état pour restaurer le texte original

## Fournisseur personnalisé (optionnel)

Sélectionnez `custom` :

- `Endpoint URL` : votre endpoint
- `Headers JSON` / `Body JSON` : modèles JSON avec variables `{{apiKey}}`, `{{systemPrompt}}`, `{{userText}}`, `{{messages}}`
- `Response Path` : chemin pour extraire le texte (ex. `choices.0.message.content`)

> Remarque : les permissions d’hôte à l’exécution ne peuvent être demandées que pour les domaines déclarés dans [`manifest.json`](../manifest.json) `optional_host_permissions`. Si votre domaine n’est pas listé, ajoutez une règle comme `https://example.com/*` puis rechargez l’extension.

## Confidentialité

- Les réglages (dont la clé API) sont stockés localement dans `chrome.storage.local`.
- Lors de l’optimisation, le texte saisi + le system prompt sont envoyés au fournisseur tiers sélectionné.
- L’extension n’exécute pas de serveur propre.

## Licence

Licence MIT. Voir [`LICENSE`](../LICENSE).
