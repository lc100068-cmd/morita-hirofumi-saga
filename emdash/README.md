# 森田浩文 活動サイト（Cloudflare・EmDash 版）

いまのサイトと**同じ見た目・同じ動き**のまま、内容を**ブラウザの管理画面**で直せるようにしたものです。
Cloudflare の [EmDash](https://github.com/emdash-cms/emdash)（Astro でできた CMS）の上で動きます。

- プログラム（このフォルダ）は GitHub に置きます。`main` に変更が入るたびに、Cloudflare が自動で作り直して公開します。
- 内容（文章・写真）は Cloudflare に保存されます。管理画面（`/_emdash/admin`）で直して「変更を公開」を押すと、すぐサイトに出ます。GitHub を触る必要はありません。
- 公職選挙法まわりの注意は、これまでどおり [../docs/ELECTION_LAW_NOTES.md](../docs/ELECTION_LAW_NOTES.md) を確認してください。

## しくみ

| もの | 置き場所 | 直し方 |
|---|---|---|
| デザイン・動き（`index.html`・`assets/`） | リポジトリの一番上（いまのサイトと共通） | 一番上のファイルを直す。公開のときに `scripts/sync-theme.mjs` が自動で取り込む |
| 文章・政策・実績・歩み・活動報告・SNS | Cloudflare D1（データベース） | 管理画面 |
| 写真 | Cloudflare R2（ファイル置き場） | 管理画面の「メディア」 |
| 最初に入れる内容（`seed/seed.json`） | このフォルダ | `pnpm run seed` で `../data/site.json` から作る。使われるのは初回のセットアップのときだけ |

ページは、開かれるたびにサーバーで完成した HTML に組み立てます（組み立て方は一番上の `tools/site-render.mjs` と共通）。そのため、JavaScript を動かさない検索エンジンや AI の巡回ロボットにも、文章がそのまま読めます。

## 管理画面で直せるもの

| 管理画面の名前 | 中身 |
|---|---|
| サイトの基本情報 | 名前・肩書き・キャッチコピー・写真・ごあいさつ・「県政パンチ！」の見出し・流れる文字・数字・プロフィールの表・SNS・農園とお店・後援会事務所の連絡先・選挙の日程 |
| 目指すこと | 県政パンチ6項目（見出しの1文字目が丸で囲まれます）。「並び順」の小さい順に並びます |
| 3期12年の実績 | 実績の項目。「並び順」の小さい順 |
| これまでの歩み | 年表。「並び順」の小さい順 |
| 活動報告 | 日付の新しい順。下書き・予約公開・変更履歴あり |

直したあとは、右上の**「変更を公開」**を押すまでサイトには出ません（「保存」だけでは下書きのままです）。

## Cloudflare で公開する（初回だけ）

### 1. Cloudflare の準備
1. Cloudflare のアカウントを作る
2. 管理画面の「R2」を開き、R2 を使えるようにする（写真の置き場所。月 10GB までは無料。始めるときに支払い方法の登録を求められることがあります）

### 2. このリポジトリをつなぐ
1. 「Workers & Pages」→「作成」→「リポジトリをインポート（Import a repository）」→ GitHub と連携して、このリポジトリを選ぶ
2. 次のように入れる

| 項目 | 入れる値 |
|---|---|
| プロジェクト名（Project name） | `morita-hirofumi`（`cloudflare.config.ts` の `name` と同じにする） |
| ビルドコマンド（Build command） | `pnpm run build` |
| デプロイコマンド（Deploy command） | `pnpm exec cf deploy --prebuilt` |
| ルートディレクトリ（Root directory。「詳細設定」の中にあることがあります） | `emdash` |
| 本番ブランチ（Git branch） | `main` |
| API トークン（API token） | 「新しいトークンを作成（Create new token）」のままでよい |

3. 「保存してデプロイ」。初回は、データベース（D1）・写真置き場（R2）などが自動で作られます
4. **初回の公開が D1（データベース）の権限で失敗したとき**：Cloudflare が自動で作るトークンには、D1 を作る権限が入っていません。右上のアイコン →「マイプロフィール（My Profile）」→「API トークン」で、さきほどできたトークンを編集し、「アカウント（Account）」→「D1」→「編集（Edit）」を足して保存してから、Worker の「デプロイ」画面でビルドをやり直す（Retry build）

公開アドレスは `https://morita-hirofumi.<アカウントのサブドメイン>.workers.dev/` です。

### 3. 管理画面のセットアップ
1. `https://（公開アドレス）/_emdash/admin` を開く
2. サイト名と、管理する人のメールアドレスを入れて、**パスキー**（スマートフォンの指紋・顔認証、またはパソコンのロック解除）を登録する。パスワードはありません
3. このとき `seed/seed.json` の内容（いまのサイトの内容）が自動で入ります
4. 「設定」→「一般」で
   - **サイトURL** に公開アドレスを入れる（検索エンジンむけの情報・サイトマップに使われます）
   - 内容を確かめたら **「サイトを公開」** を押す。押すまでは「準備中」で、検索エンジンに載らないようにしてあります
5. ほかの人にも管理画面を使ってもらうときは、「ユーザー」から招待する

## 公開アドレス（リンク名）を変えたいとき

- **workers.dev のまま名前だけ変える**：`cloudflare.config.ts` の `name`（2か所）と、Cloudflare のプロジェクト名を同じ名前に変える。`https://<名前>.<アカウントのサブドメイン>.workers.dev/` になります
- **独自ドメインを使う**（例：`morita-hirofumi.com`）：ドメインを用意して、Cloudflare の Worker の「設定」→「ドメインとルート」で追加する。そのあと管理画面の「サイトURL」も新しいアドレスに直す
  - ドメインは Cloudflare でも買えます（`.com` など）。`.jp` はほかの会社で買い、ネームサーバーを Cloudflare に向けます

## 検索エンジン・AI検索への対応

自動で次のものを出しています。管理画面で内容を直せば、どれも自動で新しくなります。

| アドレス | 中身 |
|---|---|
| `/` | 文章を最初から書き込んだ HTML。人物・後援会事務所・よくある質問の構造化データ（JSON-LD）入り |
| `/llms.txt` | AI むけの要約 |
| `/sitemap.xml` | サイトマップ |
| `/robots.txt` | EmDash が出します。管理画面の「設定」→「SEO」で書き換えられます |
| `/data/site.json` | サイトの内容（機械が読む形） |

- 「設定」→「SEO」の **「AI の学習を断る」は、オフのままにしてください**。オンにすると、AI の巡回ロボットの一部がサイトを読まなくなります
- 独自ドメインを付けたら、Cloudflare のドメインの設定にある AI クローラーの項目で、検索用の巡回ロボットを止めていないか確かめてください

## 料金のめやす

- Workers の無料プランで動かせます。ただし無料プランは1回の処理に使える計算時間が短く（10ミリ秒）、管理画面で大きな写真を扱うときなどに止まることがあります。運用中に困ったら **Workers Paid（月5ドル〜）** にしてください
- D1（データベース）・R2（写真）は、このサイトの規模なら無料の範囲に収まるはずです

## 手元で動かす

```bash
pnpm install
```

```bash
pnpm dev
```

- サイト：http://localhost:4321/
- 管理画面：http://localhost:4321/_emdash/admin （初回はセットアップ画面が出ます）

## 最初に入れる内容を作り直す

`../data/site.json` を直したあと、公開前にもう一度最初から入れ直したいときに使います。

```bash
pnpm run seed
```

- `seed/seed.json` が作り直されます。使われるのは**セットアップのときだけ**です。公開後の変更は管理画面で行ってください
- 内容のバックアップは、管理画面の「設定」→「バックアップ」から取れます

## ファイル

```
cloudflare.config.ts     Cloudflare の設定（名前・データベース・写真置き場）
astro.config.mjs         EmDash の設定
seed/seed.json           最初に入れる内容と、管理画面の項目（scripts/make-seed.mjs が作る）
scripts/make-seed.mjs    ../data/site.json から seed/seed.json を作る
scripts/sync-theme.mjs   一番上のデザイン（index.html・assets・config.js・tools/site-render.mjs）を取り込む
src/lib/site-data.ts     管理画面の内容を、いまのサイトのデータと同じ形に直す
src/pages/               トップページ・data/site.json・llms.txt・sitemap.xml・404
```

`public/assets/`・`public/config.js`・`src/theme/` は `scripts/sync-theme.mjs` が毎回作るので、直接直さないでください（GitHub にも入れていません）。
