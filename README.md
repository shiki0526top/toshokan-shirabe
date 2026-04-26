# 図書館調べ

全国の図書館を都道府県・市区町村から検索し、選んだ図書館で ISBN を指定して蔵書の貸出状況を確認できる Web アプリです。

- **検索**: 47 都道府県 ＋ 市区町村による図書館検索
- **蔵書確認**: 選択した図書館システム複数を対象に、ISBN（10 / 13 桁）で貸出状況を一括取得
- **ポーリング対応**: カーリル API の `continue` 仕様に準拠し、2.5 秒間隔・最大 30 回でクライアント側ポーリング
- **API キー保護**: アプリケーションキーはサーバー側 (`process.env.CALIL_APP_KEY`) のみ参照、ブラウザには露出しません

蔵書・図書館データは [カーリル](https://calil.jp/) の API から取得しています。

## 技術スタック

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS
- Vercel ホスティング

## セットアップ

```bash
npm install
cp .env.example .env.local
# .env.local の CALIL_APP_KEY に取得済みの API キーを記入
npm run dev
```

http://localhost:3000 にアクセス。

## 環境変数

| 変数 | 説明 |
| --- | --- |
| `CALIL_APP_KEY` | カーリル API のアプリケーションキー。[申請ページ](https://calil.jp/api/dashboard/) で取得 |

## API ルート

| パス | 説明 |
| --- | --- |
| `GET /api/library?pref=東京都&city=世田谷区` | 都道府県・市区町村で図書館を検索 |
| `GET /api/check?isbn=...&systemid=...` | 初回の蔵書状況問い合わせ |
| `GET /api/check?session=...` | ポーリング（`continue=1` の間） |

## レート制限と利用上の注意

- カーリル API は IP あたり `/check` で 1000 書籍リクエスト/時、`/library` で 1000 リクエスト/時の制限があります。
- 蔵書情報を表示する画面ではカーリルへのリンクを必須としており、本アプリでもフッター・各書籍リンクで明示しています。

## デプロイ

GitHub と Vercel に接続済みなら、以下でデプロイできます。

```bash
vercel --prod
```

環境変数 `CALIL_APP_KEY` を Vercel のプロジェクト設定に登録してください。

## ライセンス

MIT
