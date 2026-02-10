<div align="center">
  <h1>Prompt Patch</h1>
  <p>
    Polissage de prompts en un clic sur les sites de chat IA.
  </p>
  <p>
    <a href="https://youtu.be/EfhiYl2j7LU">▶ Démo YouTube</a>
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
    Français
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


## Table des matières

- [Table des matières](#table-des-matières)
- [:star2: À propos du projet](#star2-à-propos-du-projet)
  - [:globe_with_meridians: Sites pris en charge](#globe_with_meridians-sites-pris-en-charge)
  - [:dart: Fonctionnalités clés](#dart-fonctionnalités-clés)
  - [:space_invader: Pile technologique](#space_invader-pile-technologique)
  - [:gear: Architecture principale et flux de données](#gear-architecture-principale-et-flux-de-données)
  - [:file_folder: Structure du projet](#file_folder-structure-du-projet)
- [:toolbox: Bien démarrer](#toolbox-bien-démarrer)
  - [:bangbang: Prérequis](#bangbang-prérequis)
  - [:shopping_cart: Installation (Chrome Web Store)](#shopping_cart-installation-chrome-web-store)
  - [:gear: Installation (Load unpacked)](#gear-installation-load-unpacked)
  - [:eyes: Première utilisation](#eyes-première-utilisation)
- [:hammer_and_wrench: Développement et débogage](#hammer_and_wrench-développement-et-débogage)
  - [:test_tube: Script d’évaluation A/B](#test_tube-script-dévaluation-ab)
- [:lock: Sécurité et confidentialité](#lock-sécurité-et-confidentialité)
- [:compass: Feuille de route](#compass-feuille-de-route)
- [:wave: Contribuer](#wave-contribuer)
- [:warning: Licence](#warning-licence)

<!-- About the Project -->
## :star2: À propos du projet

Prompt Patch est une **extension Chrome (Manifest V3)**. Elle injecte un bouton flottant et un panneau de paramètres près du champ de saisie sur les sites de chat IA pris en charge. Lorsque vous cliquez sur « Optimize », elle envoie le prompt que vous éditez à l’API du modèle que vous avez configurée (DeepSeek / OpenAI-compatible / Gemini / Anthropic / … ou Custom), puis réécrit le « prompt optimisé » dans le champ de saisie et propose un Undo en un clic pour restaurer le texte d’origine.

> L’extension ne fournit pas de modèle. Vous devez apporter votre propre clé API (ou votre propre endpoint) et la configurer dans le panneau.

### :globe_with_meridians: Sites pris en charge

Définis par [`manifest.json`](../manifest.json) `content_scripts.matches` :

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

### :dart: Fonctionnalités clés

- **Optimize en un clic** : lire la saisie → appeler le modèle → réécrire dans la saisie
- **Undo** : restaurer le texte original après l’optimisation (voir `STATE.originalText` dans [`content.js`](../content.js))
- **Plusieurs providers** : DeepSeek / OpenAI / OpenRouter / Aliyun Bailian / Zhipu / Kimi / Doubao / Groq / Together / Gemini / Anthropic / Custom
- **Modèles de style** : Formal/Casual/Concise/Technical/Creative/Research/Coding (voir [`style_config.json`](../style_config.json), affecte system prompt + temperature/top_p)
- **Politique de langue** : sélection de la langue de sortie (y compris `auto`) + gestion des langues mixtes (voir `buildLanguageInstruction` dans [`background.js`](../background.js))

### :space_invader: Pile technologique

- **Chrome Extension (MV3)** : [`background.js`](../background.js) (service worker) + [`content.js`](../content.js) (content script)
- **Vanilla JS + CSS** : pas d’outils de build ; charger en non empaqueté
- **Chrome APIs** :
  - `chrome.runtime.sendMessage/onMessage` (content ↔ background)
  - `chrome.storage.local` (stockage local config/historique)
  - `chrome.permissions` (permissions d’hôte à l’exécution)

### :gear: Architecture principale et flux de données

À haut niveau, Prompt Patch comprend deux parties :

- **Côté page** ([`content.js`](../content.js)) : détecte le champ de saisie actif, injecte le bouton flottant et le panneau de paramètres, lit/écrit le texte du prompt, et prend en charge Undo en un clic.
- **Côté background** ([`background.js`](../background.js)) : reçoit `OPTIMIZE_PROMPT`, construit le system prompt (style + politique de langue), appelle l’API du provider sélectionné et renvoie le prompt optimisé à la page.

### :file_folder: Structure du projet

- [`manifest.json`](../manifest.json) : config MV3, sites injectés, scripts et assets
- [`content.js`](../content.js) : détection d’entrée, injection UI, lecture/écriture de config, requêtes d’optimisation, réécriture, Undo
- [`background.js`](../background.js) : gestion des messages, config/profiles, system prompt, appels provider, récupération des modèles, historique
- [`locales.js`](../locales.js) : sélection de la langue UI, charge [`i18n/`](../i18n) (`i18n/*.json`), fournit `t()` et support RTL
- [`i18n/`](../i18n) : traductions UI (`i18n/*.json`)
- [`style_config.json`](../style_config.json) : modèles de style (systemFocus/guidelines/temperature/top_p)
- [`styles.css`](../styles.css) : styles du bouton flottant et du panneau
- [`ab_eval.js`](../ab_eval.js) / [`ab_cases.json`](../ab_cases.json) : script d’évaluation A/B (dev-only ; n’affecte pas l’extension)

<!-- Getting Started -->
## :toolbox: Bien démarrer

### :bangbang: Prérequis

- Chrome / Edge / autres navigateurs Chromium supportant Manifest V3
- Une clé API de provider valide (ou votre propre endpoint)

### :shopping_cart: Installation (Chrome Web Store)

1. Ouvrez la page Chrome Web Store :  
   https://chromewebstore.google.com/detail/dfggjoimpbaindcocnacfdbkfhepfklh?utm_source=item-share-cb
2. Cliquez sur « Add to Chrome »
3. Sinon, recherchez « Prompt Patch » dans le Chrome Web Store et installez

### :gear: Installation (Load unpacked)

1. Clonez ou téléchargez ce dépôt sur votre machine  
2. Ouvrez la page de gestion des extensions :
   - Chrome : `chrome://extensions/`
   - Edge : `edge://extensions/`
3. Activez le « Developer mode »
4. Cliquez sur « Load unpacked »
5. Sélectionnez le dossier racine du dépôt (celui qui contient [`manifest.json`](../manifest.json))

### :eyes: Première utilisation

1. Ouvrez un site pris en charge (par ex. `https://chatgpt.com/`)
2. Cliquez sur le bouton flottant ✨ près du champ pour ouvrir le panneau de paramètres
3. Choisissez un provider, renseignez votre clé API et le modèle (vous pouvez cliquer sur « Refresh models »)
4. Choisissez la langue de sortie (`auto` / English / Chinese, etc.) et le style (Formal/Concise/...)
5. Rédigez un prompt dans le champ, puis cliquez sur « Optimize »
6. Le prompt optimisé est réécrit ; cliquez sur Undo dans la barre d’état pour restaurer

<!-- Development -->
## :hammer_and_wrench: Développement et débogage

- Logs de [`content.js`](../content.js) : ouvrez DevTools sur le site cible (console de la page)
- Logs de [`background.js`](../background.js) : allez au Service Worker de l’extension dans la page des extensions et cliquez sur « Inspect »

### :test_tube: Script d’évaluation A/B

Ce projet inclut [`ab_eval.js`](../ab_eval.js) (Node.js) pour comparer différentes stratégies de system prompt (dev-only) :

```bash
# Exemple : nécessite Node.js sur votre machine, plus une clé API DeepSeek
export DEEPSEEK_API_KEY="..."
node ab_eval.js
```

Variables d’environnement optionnelles :
- `DEEPSEEK_MODEL` (par défaut : `deepseek-chat`)
- `AB_CASES` (par défaut : `./ab_cases.json`)

<!-- Privacy -->
## :lock: Sécurité et confidentialité

- Les réglages (API keys / provider / modèle, etc.) sont stockés dans `chrome.storage.local` (uniquement dans le navigateur local).
- Lors de l’optimisation, l’extension envoie votre texte d’entrée + system prompt au provider tiers sélectionné.
- L’extension n’exécute pas son propre serveur et n’upload pas de données proactivement, mais les providers traiteront votre demande selon leurs politiques.

<!-- Roadmap -->
## :compass: Feuille de route

* [x] Ajouter `icons` et améliorer les assets de publication (captures/lien de politique de confidentialité)
* [x] Publier sur Chrome Web Store
* [ ] Étendre le support des sites (plus de chats + détection d’entrée plus robuste)
* [ ] Contrôles de sortie plus fins (préférences de longueur/structure/stratégie de préservation)
* [ ] Publier sur Microsoft Edge Add-ons
* [ ] Explorer le support Firefox et Safari

<!-- Contributing -->
## :wave: Contribuer

Issues et PR bienvenus :

- Support de nouveaux sites (mettre à jour [`manifest.json`](../manifest.json) + `SITE_SELECTORS`)
- Nouveaux providers/modèles (améliorer `PROVIDERS`/`callProvider` dans [`background.js`](../background.js))
- Améliorations i18n ([`i18n/`](../i18n) `i18n/*.json`)

<!-- License -->
## :warning: Licence

MIT License. Voir [`LICENSE`](../LICENSE).
