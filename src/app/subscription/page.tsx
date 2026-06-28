import Link from "next/link";
import CheckoutForm from "@/components/CheckoutForm";

export default function SubscriptionPage() {
  return (
    <main className="container">
      <Link className="back" href="/">
        ← 戻る
      </Link>
      <h1 className="title">サブスクリプション</h1>
      <p className="subtitle">
        Customer と Subscription を作成し、初回支払いを Payment Element で確定する。
        以降の更新は Stripe が自動で請求し、結果は Webhook に届く。
      </p>

      <CheckoutForm
        createEndpoint="/api/create-subscription"
        returnPath="/subscription/complete"
        submitLabel="サブスクを開始する"
      />

      <p className="hint">
        事前に Stripe ダッシュボードで継続価格(Price)を作成し、その ID を
        <code> NEXT_PUBLIC_SUBSCRIPTION_PRICE_ID</code> に設定しておく。
      </p>
    </main>
  );
}
