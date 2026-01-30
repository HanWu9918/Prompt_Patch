# Prompt Patch

AI チャットサイト向けのワンクリック・プロンプト最適化（設定はローカル保存／モデル API は自前）。

デモ: `https://youtu.be/EfhiYl2j7LU`

メイン README に戻る: [`README.md`](../README.md)

## 概要

Prompt Patch は Chrome 拡張（Manifest V3）です。対応する AI チャットサイトの入力欄付近に「フローティングボタン + 設定パネル」を注入します。「Optimize」を押すと、現在の下書きプロンプトを設定したプロバイダ（DeepSeek / OpenAI 互換 / Gemini / Anthropic / … または Custom）に送信し、最適化されたプロンプトを入力欄へ書き戻します（Undo 付き）。

> 拡張自体にモデルは含まれません。API Key（または自分の endpoint）を設定してください。

## 対応サイト

[`manifest.json`](../manifest.json) の `content_scripts.matches` に基づきます：

- `chatgpt.com`
- `perplexity.ai`
- `gemini.google.com`
- `chat.qwen.ai` / `qianwen.com`
- `chat.deepseek.com`

## アーキテクチャ

- [`content.js`](../content.js): 入力欄検出、UI 注入、テキスト読書き、background へのメッセージ送信。
- [`background.js`](../background.js): system prompt 生成、API 呼び出し、レスポンス解析、`chrome.storage.local` に設定/履歴保存。
- [`locales.js`](../locales.js) + [`i18n/`](../i18n)（`i18n/*.json`）: UI の多言語化（アラビア語の RTL 対応）。

## 主な機能

- **ワンクリック最適化**: 入力を読む → モデル呼び出し → 入力欄へ書き戻し
- **Undo**: 最適化後に元のテキストへ戻す（[`content.js`](../content.js) の `STATE.originalText`）
- **複数プロバイダ対応**: DeepSeek / OpenAI / OpenRouter / Aliyun Bailian / Zhipu / Kimi / Doubao / Groq / Together / Gemini / Anthropic / Custom
- **モデル一覧の更新**: 一部プロバイダは `/models` を取得可能（[`background.js`](../background.js) の `FETCH_MODELS`）
- **スタイルテンプレート**: Formal/Casual/Concise/Technical/Creative/Research/Coding（[`style_config.json`](../style_config.json)、system prompt + temperature/top_p に影響）
- **言語ポリシー**: 出力言語（`auto` 含む）+ 混在言語の扱い（[`background.js`](../background.js) の `buildLanguageInstruction`）
- **「書き方のミラーリング」**: 直近の下書きから傾向（見出し/箇条書き/トーン等）を推定して追加指示に利用（[`background.js`](../background.js) の `summarizeUserVoice` / `buildVoiceInstruction`）
- **UI i18n**: [`i18n/`](../i18n)（`i18n/*.json`）から文言を読み込み、RTL（アラビア語）にも対応（[`locales.js`](../locales.js)）
- **必要時のみドメイン権限**: `optional_host_permissions` + 実行時 `chrome.permissions.request()`（[`background.js`](../background.js) の `ensureHostAccessForUrl`）

## インストール（Load unpacked）

1. `chrome://extensions/`（または `edge://extensions/`）を開く
2. Developer mode を有効化
3. 「Load unpacked」をクリック
4. リポジトリのルートフォルダ（[`manifest.json`](../manifest.json) がある）を選択

## 初回利用

1. 対応サイトを開く（例: `https://chatgpt.com/`）
2. 入力欄付近の ✨ ボタンをクリックして設定パネルを開く
3. プロバイダ、API Key、モデルを設定（必要なら “Refresh models”）
4. 出力言語（`auto` / English / Chinese, etc.）とスタイル（Formal/Concise/...）を選択
5. 入力欄にプロンプトを書いて “Optimize”
6. ステータスバーの Undo で元に戻す

## Custom provider（任意）

`custom` を選択：

- `Endpoint URL`: あなたの API
- `Headers JSON` / `Body JSON`: `{{apiKey}}`、`{{systemPrompt}}`、`{{userText}}`、`{{messages}}` などのテンプレート変数をサポート
- `Response Path`: JSON からテキスト抽出（例: `choices.0.message.content`）

> 注意: 実行時の host permissions は [`manifest.json`](../manifest.json) の `optional_host_permissions` に宣言されたドメインに対してのみ要求できます。独自ドメインが未登録の場合は `https://example.com/*` のようなルールを追加し、拡張を再読み込みしてください。

## プライバシー

- 設定（API Key を含む）は `chrome.storage.local` にローカル保存されます。
- 最適化時に、入力テキスト + system prompt が選択した第三者プロバイダへ送信されます。
- 拡張は独自サーバーを運用しません。

## ライセンス

MIT License. [`LICENSE`](../LICENSE) を参照してください。
