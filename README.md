# 森田浩文 活動サイト

佐賀県議会議員選挙（2027年4月2日告示／4月11日投票）に向けた、森田浩文さんの活動報告・政策・SNS をまとめたサイトです。

メールマガジンは行わないことになったため、サイトからは外しました（`gas/` の中のメール配信の仕組みは使いません）。

## 公開のしかたは2とおり

| | 内容の直し方 | 置き場所 | 説明 |
|---|---|---|---|
| **EmDash 版**（これから使うもの） | ブラウザの管理画面（パスキーでログイン） | Cloudflare | [emdash/README.md](emdash/README.md) |
| いまの版 | `data/site.json` を直す／Apps Script の管理画面 | GitHub Pages | このファイル |

見た目と動き（`index.html`・`assets/`・`tools/site-render.mjs`）は2つで共通です。デザインを直すときは、このフォルダの一番上のファイルを直せば、EmDash 版にも次の公開から反映されます。

---

以下は「いまの版」の説明です。

## 画面は2つ

| 画面 | 使う人 | 置き場所 |
|---|---|---|
| **公開サイト**（`index.html`） | 一般の方 | GitHub Pages（無料） |
| **管理画面**（`gas/Admin.html`） | 運営チーム | Google Apps Script（無料） |

```
 一般の方 ──▶ 公開サイト ──(内容を取得)──▶ Apps Script ──▶ スプレッドシート
                                                   ▲              （記事・設定）
 運営チーム ──▶ 管理画面（Googleログイン必須）─────┘
                     └─ 活動報告を書く → サイト掲載
```

### 公開サイトの内容
- トップ（キャッチコピー・写真・選挙区）
- プロフィール
- 目指すこと（政策）
- これまでの活動（年表）
- 活動報告（管理画面から投稿したものが新しい順に並ぶ）
- SNS（各SNSへのリンク＋Instagram 投稿の埋め込み）

### 管理画面でできること
- 活動報告の作成・編集・公開／下書き、写真アップロード
- サイトの文章・政策・年表・SNS・Instagram 埋め込みの編集
- 選挙日程に合わせた注意表示（告示前の投票依頼表現の警告、投票日当日の更新停止）
- ※ メール配信・読者管理の機能も入っていますが、メールマガジンは行わないので使いません

## はじめかた
1. [docs/SETUP.md](docs/SETUP.md) の手順で、スプレッドシート・Apps Script・GitHub Pages を設定
2. [docs/ELECTION_LAW_NOTES.md](docs/ELECTION_LAW_NOTES.md) を運営メンバー全員で確認

## ローカルでの見た目確認
```bash
python3 -m http.server 8000
```
- 公開サイト：http://localhost:8000/
- 管理画面（デモデータで動作）：http://localhost:8000/gas/Admin.html

## ファイル構成
```
index.html              公開サイト
config.js               Apps Script の URL を設定する
assets/css/style.css    デザイン（色は先頭の :root で変更可）
assets/js/main.js       表示と動きの処理
assets/img/             画像
data/site.json          予備データ（API 未設定時に表示）
gas/Code.gs             Apps Script 本体（API・メール配信）
gas/Admin.html          管理画面
gas/appsscript.json     Apps Script の設定
docs/                   手順書・注意事項
tools/build-static.mjs  検索エンジン・AI検索むけのファイルを作る
tools/site-render.mjs   ページを組み立てる処理（EmDash 版と共通）
wrangler.jsonc          予備：いまの版をそのまま Cloudflare に置く設定（.assetsignore・_headers・404.html も）
emdash/                 EmDash 版（Cloudflare・管理画面つき）
llms.txt / robots.txt / sitemap.xml   tools/build-static.mjs が作る
```

## サイトだけにある追加の項目（管理画面にはありません）
次の項目は `data/site.json` に直接書いてあります。管理画面（API）を使うようになっても、この部分は `data/site.json` から読み込まれます。なくてもサイトは動きます。

| 項目 | 内容 |
|---|---|
| `settings.candidate_title` | 名前の下に出る肩書き |
| `settings.office_fax` | フッターの FAX 番号 |
| `policy_heading` | 「目指すこと」の見出し（県政パンチ！）と、その下のひと言 |
| `achievements` | 「3期12年の政治実績」の項目（見出しの1文字目が丸で囲まれます） |
| `message` | ごあいさつの見出しと本文 |
| `slogans` | 流れる文字の帯に出す合言葉 |
| `highlights` | 「数字で見る、これまで。」の数字 |
| `farm` | 「農園とお店」の欄 |

## Cloudflare で公開する
Cloudflare では **EmDash 版** を使います。手順は [emdash/README.md](emdash/README.md) を見てください（Cloudflare で「リポジトリをインポート」するときに、ルートディレクトリを `emdash` にします）。

予備として、管理画面なしで「いまの版」をそのまま Cloudflare に置くこともできます。そのときはルートディレクトリを空のままにし、プロジェクト名を `morita-hirofumi-static`（`wrangler.jsonc` の `name` と同じ）にします。公開されるのはサイト本体だけで、`docs/`・`gas/`・`tools/`・`emdash/` などは `.assetsignore` で外しています。

**いまはこの「いまの版」を Cloudflare Pages に置いています**（2026-12-21 から）。

- 公開アドレス：https://morita-hirofumi.pages.dev/
- Cloudflare Pages の設定：プロジェクト名 `morita-hirofumi`、本番ブランチ `main`、ビルドコマンド `node tools/build-pages.mjs`、出力ディレクトリ `dist`
- `tools/build-pages.mjs` が `.assetsignore` に書いたもの以外を `dist/` に集めます（Cloudflare Pages は `.assetsignore` を読まないため）
- `main` に変更が入るたびに、Cloudflare が自動で公開し直します
- GitHub Pages の版もそのまま公開しています

## 検索エンジン・AI検索への対応
`data/site.json` を書き換えたら、次を1回実行してください（Node.js だけで動きます）。

```bash
node tools/build-static.mjs
```

次のものが、`data/site.json` の内容から作り直されます。

- `index.html` の中身：多くの AI の巡回ロボットは JavaScript を動かさないため、文章を HTML に最初から書き込んでおきます。ブラウザで開いたときは、これまでどおり `main.js` が描き直します。
- `index.html` の構造化データ（JSON-LD）：人物・後援会事務所の連絡先・よくある質問を、機械が読める形で入れます。
- `llms.txt`：AI むけの要約。
- `robots.txt`：AI の巡回ロボットもサイト本体を読んでよいこと、`docs/`・`gas/`・`tools/` は読まないことを示します。
- `sitemap.xml`

サイトの住所（URL）を変えたときは、`data/site.json` の `settings.site_url` を直してから実行してください。`canonical`・`og:url`・`og:image` も書き換わります。

`robots.txt` と `llms.txt` は、サイトが独自の住所（ドメインの一番上）にあるときに読まれます。正式な住所（`settings.site_url`）は 2026-12-21 から Cloudflare Pages の https://morita-hirofumi.pages.dev/ にしており、そこでは読まれます。GitHub Pages の住所（`/morita-hirofumi-saga/` の下）では読まれません。

- SNS で共有したときの画像は `assets/img/ogp.jpg` です。

## メモ
- 現在の文章は **【サンプル】** です。ご本人の確認を経た原稿に差し替えてから公開してください。
- ふりがな（もりた ひろふみ）は仮入力です。正しい読みを確認してください。
