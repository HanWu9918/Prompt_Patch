<div align="center">
  <h1>Prompt Patch</h1>
  <p>
    AIチャットサイト向けのワンクリックプロンプト改善。
  </p>
  <p>
    <a href="https://youtu.be/EfhiYl2j7LU">▶ YouTube デモ</a>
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
    <a href="README.pt.md">Português</a>
    <span> · </span>
    <a href="README.ru.md">Русский</a>
    <span> · </span>
    日本語
    <span> · </span>
    <a href="README.ar.md">العربية</a>
  </p>
</div>

<br />


## 目次

- [目次](#目次)
- [:star2: プロジェクトについて](#star2-プロジェクトについて)
  - [:globe_with_meridians: 対応サイト](#globe_with_meridians-対応サイト)
  - [:dart: 主な機能](#dart-主な機能)
  - [:space_invader: 技術スタック](#space_invader-技術スタック)
  - [:gear: コアアーキテクチャとデータフロー](#gear-コアアーキテクチャとデータフロー)
  - [:file_folder: プロジェクト構成](#file_folder-プロジェクト構成)
- [:toolbox: はじめに](#toolbox-はじめに)
  - [:bangbang: 前提条件](#bangbang-前提条件)
  - [:shopping_cart: インストール（Chrome Web Store）](#shopping_cart-インストールchrome-web-store)
  - [:gear: インストール（Load unpacked）](#gear-インストールload-unpacked)
  - [:eyes: 初回利用](#eyes-初回利用)
- [:hammer_and_wrench: 開発とデバッグ](#hammer_and_wrench-開発とデバッグ)
  - [:test_tube: A/B 評価スクリプト](#test_tube-ab-評価スクリプト)
- [:lock: セキュリティとプライバシー](#lock-セキュリティとプライバシー)
- [:compass: ロードマップ](#compass-ロードマップ)
- [:wave: コントリビュート](#wave-コントリビュート)
- [:warning: ライセンス](#warning-ライセンス)

<!-- About the Project -->
## :star2: プロジェクトについて

Prompt Patch は **Chrome Extension (Manifest V3)** です。対応する AI チャットサイトの入力欄近くにフローティングボタンと設定パネルを注入します。「Optimize」をクリックすると、編集中のプロンプトを設定したモデル API（DeepSeek / OpenAI-compatible / Gemini / Anthropic / … または Custom）に送信し、「最適化されたプロンプト」を入力欄に書き戻します。さらにワンクリックの Undo で元のテキストに戻せます。

> 拡張機能自体はモデルを提供しません。API キー（または独自 endpoint）を用意し、パネルで設定してください。

### :globe_with_meridians: 対応サイト

[`manifest.json`](../manifest.json) の `content_scripts.matches` で定義されています：

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

### :dart: 主な機能

- **ワンクリック Optimize**：入力を読み取る → モデルを呼び出す → 入力欄へ書き戻す
- **Undo**：最適化後に元のテキストへ戻す（[`content.js`](../content.js) の `STATE.originalText` を参照）
- **複数 providers**：DeepSeek / OpenAI / OpenRouter / Aliyun Bailian / Zhipu / Kimi / Doubao / Groq / Together / Gemini / Anthropic / Custom
- **スタイルテンプレート**：Formal/Casual/Concise/Technical/Creative/Research/Coding（[`style_config.json`](../style_config.json) を参照、system prompt + temperature/top_p に影響）
- **言語ポリシー**：出力言語の選択（`auto` を含む）+ 混在言語の扱い（[`background.js`](../background.js) の `buildLanguageInstruction` を参照）

### :space_invader: 技術スタック

- **Chrome Extension (MV3)**：[`background.js`](../background.js)（service worker）+ [`content.js`](../content.js)（content script）
- **Vanilla JS + CSS**：ビルドツールなし、Load unpacked で直接読み込み
- **Chrome APIs**：
  - `chrome.runtime.sendMessage/onMessage`（content ↔ background）
  - `chrome.storage.local`（ローカル設定/履歴の保存）
  - `chrome.permissions`（実行時ホスト権限）

### :gear: コアアーキテクチャとデータフロー

全体として、Prompt Patch は2つのパートで構成されています：

- **ページ側**（[`content.js`](../content.js)）：アクティブなチャット入力欄を検出し、フローティングボタンと設定パネルを注入。プロンプトの読み書きを行い、ワンクリック Undo をサポート。
- **バックグラウンド側**（[`background.js`](../background.js)）：`OPTIMIZE_PROMPT` を受信し、system prompt（スタイル + 言語ポリシー）を構築、選択した provider API を呼び出して最適化済みプロンプトをページへ返す。

### :file_folder: プロジェクト構成

- [`manifest.json`](../manifest.json)：MV3 設定、注入サイト、スクリプトとアセット
- [`content.js`](../content.js)：入力検出、UI 注入、設定の読み書き、最適化リクエスト、書き戻し、Undo
- [`background.js`](../background.js)：メッセージ処理、設定/profiles、system prompt、provider 呼び出し、モデル取得、履歴
- [`locales.js`](../locales.js)：UI 言語の選択、[`i18n/`](../i18n)（`i18n/*.json`）の読み込み、`t()` と RTL サポート
- [`i18n/`](../i18n)：UI 翻訳（`i18n/*.json`）
- [`style_config.json`](../style_config.json)：スタイルテンプレート（systemFocus/guidelines/temperature/top_p）
- [`styles.css`](../styles.css)：フローティングボタンとパネルのスタイル
- [`ab_eval.js`](../ab_eval.js) / [`ab_cases.json`](../ab_cases.json)：A/B 評価スクリプト（開発用。拡張の動作には影響しません）

<!-- Getting Started -->
## :toolbox: はじめに

### :bangbang: 前提条件

- Manifest V3 をサポートする Chrome / Edge / その他 Chromium 系ブラウザ
- 利用可能な provider の API key（または独自 endpoint）

### :shopping_cart: インストール（Chrome Web Store）

1. Chrome Web Store の掲載ページを開く：  
   https://chromewebstore.google.com/detail/dfggjoimpbaindcocnacfdbkfhepfklh?utm_source=item-share-cb
2. 「Add to Chrome」をクリック
3. もしくは Chrome Web Store で「Prompt Patch」を検索してインストール

### :gear: インストール（Load unpacked）

1. このリポジトリをローカルにクローンまたはダウンロード  
2. 拡張機能の管理ページを開く：
   - Chrome：`chrome://extensions/`
   - Edge：`edge://extensions/`
3. 「Developer mode」を有効化
4. 「Load unpacked」をクリック
5. リポジトリのルートフォルダ（[`manifest.json`](../manifest.json) を含むフォルダ）を選択

### :eyes: 初回利用

1. 対応サイトを開く（例：`https://chatgpt.com/`）
2. 入力欄近くの ✨ フローティングボタンをクリックして設定パネルを開く
3. provider を選択し、API key とモデルを入力（「Refresh models」をクリック可）
4. 出力言語（`auto` / English / Chinese など）とスタイル（Formal/Concise/...）を選択
5. 入力欄にプロンプトを作成し、「Optimize」をクリック
6. 最適化されたプロンプトが書き戻される。ステータスバーの Undo をクリックすると元に戻せる

<!-- Development -->
## :hammer_and_wrench: 開発とデバッグ

- [`content.js`](../content.js) のログ：対象サイトで DevTools を開く（ページコンソール）
- [`background.js`](../background.js) のログ：拡張機能ページで Service Worker を開き「Inspect」をクリック

### :test_tube: A/B 評価スクリプト

このプロジェクトには、異なる system prompt 戦略を比較するための [`ab_eval.js`](../ab_eval.js)（Node.js）が含まれています（開発用のみ）：

```bash
# 例：Node.js と DeepSeek API key が必要
export DEEPSEEK_API_KEY="..."
node ab_eval.js
```

任意の環境変数：
- `DEEPSEEK_MODEL`（既定：`deepseek-chat`）
- `AB_CASES`（既定：`./ab_cases.json`）

<!-- Privacy -->
## :lock: セキュリティとプライバシー

- 設定（API keys / provider / モデルなど）は `chrome.storage.local` に保存されます（ローカルブラウザのみ）。
- 最適化時に、拡張機能は入力テキスト + system prompt を選択したサードパーティ provider に送信します。
- 拡張機能は独自サーバーを運用せず、データを積極的にアップロードしませんが、providers は各自のポリシーに従って処理します。

<!-- Roadmap -->
## :compass: ロードマップ

* [x] `icons` の追加とリリース素材の改善（スクリーンショット/プライバシーポリシーリンク）
* [x] Chrome Web Store で公開
* [ ] サイト対応の拡張（より多くのチャットサイト + より堅牢な入力検出）
* [ ] さらに細かな出力制御（長さ/構造の好み/原文保持の戦略）
* [ ] Microsoft Edge Add-ons で公開
* [ ] Firefox と Safari の対応を検討

<!-- Contributing -->
## :wave: コントリビュート

Issue と PR は歓迎です：

- 新しいサイト対応（[`manifest.json`](../manifest.json) + `SITE_SELECTORS` を更新）
- 新しい providers/モデル（[`background.js`](../background.js) の `PROVIDERS`/`callProvider` を改善）
- i18n 改善（[`i18n/`](../i18n) `i18n/*.json`）

<!-- License -->
## :warning: ライセンス

MIT License. [`LICENSE`](../LICENSE) を参照。
