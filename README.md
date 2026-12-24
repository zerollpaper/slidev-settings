# slidev-settings

研究発表用の Slidev テーマとひな形。白地に紺の見出しを置き、表紙、ページ番号付きの本文、2カラム、グラフ、出典の配置をそろえる。日本語の見出しには禁則と文節を考慮した折り返しを適用する。テーマは `layouts/` と `styles/index.css` にある。

## ひな形を開く

Node.js 22.12 以上で、次を実行する。

```sh
npm ci
npm run present
```

Macでは `npm run present` でSlidevを起動し、Chromeで聴衆用と発表者用を別ウィンドウに開ける。同じデッキが起動済みなら、そのサーバーを使う。既定のポートは3030で、変更する場合は `npm run present -- --port 3031` のように指定する。ブラウザを開かずに起動する場合は `npm run dev`。

発表者画面の操作バーと原稿欄はダーク配色で表示される。プレビュー内のスライドと聴衆画面はテーマの白背景を使う。

発表者の設定で **Cursor Style → Laser** を選び、ポインタをオンにすると、現在のプレビューから聴衆側を指せる。各スライド末尾の HTML コメントは発表者ノートになる。

PDFは `npm run export:pdf` で書き出す。PDF用の Chromium が未導入なら先に `npx playwright install chromium` を実行する。

## 研究プロジェクトで使う

発表を置きたい研究プロジェクトや作業フォルダで実行する。作成先は指定したフォルダの `slides/<発表名>/`。

```sh
node ~/Projects/tools/slidev-settings/scripts/new-project.mjs convergence-202612 --workspace .
cd slides/convergence-202612
npm install
npm run present
```

作成スクリプトは `slides.md`、`figure/README.md`、`package.json`、現在の版のテーマを含む `theme/*.tgz` を用意する。既存の発表フォルダは上書きしない。最初の `npm install` が依存関係とロックファイルを用意する。原稿と一緒に `theme/`、`package.json`、`package-lock.json` を保管すると、`npm ci` で同じ版を復元できる。

## 原稿の書き方

- 表紙の frontmatter に `layout: cover` を指定し、発表者と日付を `cover-meta` に置く。本文は既定のレイアウトを使う。表紙は無番号で、次のスライドが表示番号1になる。表紙なしの発表は先頭に `layout: default` を指定すると1から始まる。
- 2カラムは `two-col-block` の直下に左右の `div` を置く。グラフを中央に置くときは `research-plot` で囲む。
- 強調は `accent`、出典は `source` を使う。英語の発表では先頭の frontmatter に `lang: en` と `defaults: { lang: en }` を置く。1枚だけ言語を変えるときは、そのページの frontmatter に `lang` を指定する。
- 数式は KaTeX で表示する。MathJax の原稿を移すときは、コマンドの対応と長い式の収まりをPDFでも確認する。
