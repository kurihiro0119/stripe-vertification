# stripe-verification

Stripe を本番プロダクトへ入れる前の検証用リポジトリ。
**Payment Element（単発決済）/ Subscriptions（サブスク）/ Webhook** を実テストキーで動かして挙動を理解する。

- Next.js 16 (App Router) + TypeScript
- `stripe`（サーバー Node SDK）+ `@stripe/stripe-js` + `@stripe/react-stripe-js`（フロント）

---

## ディレクトリ構成

```
src/
  lib/
    env.ts            環境変数の集約・検証（公開/秘密の境界を明示）
    stripe.ts         サーバー専用 Stripe クライアント（server-only でガード）
    stripe-client.ts  ブラウザ用 loadStripe シングルトン
  app/
    page.tsx                      トップ（リンク集）
    payment/page.tsx              単発決済 UI
    payment/complete/page.tsx     3DS リダイレクト戻り先
    subscription/page.tsx         サブスク UI
    subscription/complete/page.tsx
    api/
      payment-intent/route.ts     PaymentIntent 作成 → client_secret 返却
      create-subscription/route.ts Customer+Subscription 作成 → client_secret 返却
      webhook/route.ts            Webhook 受信（署名検証 + イベント分岐）
  components/
    CheckoutForm.tsx  clientSecret 取得 → Elements → confirmPayment
    PaymentStatus.tsx 戻り先での結果表示
```

---

## セットアップ

### 1. Stripe テストキーを用意

[ダッシュボード](https://dashboard.stripe.com/test/apikeys)（テストモード）から:

- 公開可能キー `pk_test_...`
- シークレットキー `sk_test_...`

### 2. サブスク用の Price を作成

ダッシュボード → 商品 → 商品を追加 → **継続（recurring）** の価格を作成し、`price_...` をコピー。

### 3. 環境変数

```bash
cp .env.local.example .env.local
```

`.env.local` を埋める:

```
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...        # ↓の stripe listen で取得
NEXT_PUBLIC_SUBSCRIPTION_PRICE_ID=price_...
```

### 4. 依存インストール & 起動

```bash
npm install
npm run dev          # http://localhost:3000
```

### 5. Webhook をローカルへ転送（別ターミナル）

[Stripe CLI](https://docs.stripe.com/stripe-cli) をインストールして:

```bash
stripe login
npm run stripe:listen   # = stripe listen --forward-to localhost:3000/api/webhook
```

実行時に表示される `whsec_...` を `.env.local` の `STRIPE_WEBHOOK_SECRET` に貼って dev を再起動する。

---

## 動作確認

| 確認 | 手順 |
| --- | --- |
| 単発決済 | `/payment` でカード `4242 4242 4242 4242` を入力して支払う |
| 3DS 認証 | `/payment` でカード `4000 0025 0000 3155` を使う |
| 決済失敗 | カード `4000 0000 0000 9995`（残高不足）など |
| サブスク | `/subscription` で開始 → ダッシュボードの Subscriptions に出る |
| Webhook | 上記決済後、`stripe listen` のターミナルに `payment_intent.succeeded` / `invoice.paid` が流れる |

テストカード一覧: https://docs.stripe.com/testing

---

## 本番投入で必ず効いてくるポイント（このコードに埋め込み済み）

1. **金額はサーバーで決める** — `api/payment-intent` はクライアントから金額を受け取らない。受け取ると改ざんで「1円購入」が可能。実運用は cartId/productId を受けて DB から価格を引く。
2. **秘密鍵をクライアントに出さない** — `lib/stripe.ts` は `server-only` を import。誤って client から読むとビルドエラー。公開してよいのは `pk_...`（`NEXT_PUBLIC_`）だけ。
3. **確定は Webhook で受ける** — フロントの成功画面は信用しない（ユーザーが閉じる/通信が切れる）。利用権付与・在庫引当は `api/webhook` 側で行う。
4. **Webhook は署名検証必須 & 生ボディ** — `constructEvent` を通す。App Router では `req.text()` で raw body を取る（`req.json()` で先にパースすると壊れる）。
5. **冪等性** — Stripe は同一イベントを複数回送る。`event.id` を保存して二重処理を防ぐ（`api/webhook` に TODO で明示）。重い処理は即実行せず 2xx を返してからキューで。
6. **Customer の使い回し** — サブスクは自社ユーザーと `stripe_customer_id` を 1:1 で保存。毎回 `customers.create` すると顧客が無限増殖する。
7. **状態の真実は Stripe 側** — `subscription.status` / invoice イベントを DB に同期する。

---

## 本番へ移すときの差分（このリポジトリでは未実装）

- `sk_test_` / `pk_test_` → 本番キーへ。Webhook も本番 Endpoint をダッシュボードで登録して `whsec_` を取得。
- イベントの永続化（処理済み `event.id` テーブル）と冪等チェックの実装。
- Customer / Subscription / 注文を保存する DB レイヤ。
- リトライ前提の非同期処理（キュー）と監視・アラート。
- 通貨/税/請求書/解約フロー（Billing Portal）など要件次第。
