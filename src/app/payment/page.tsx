import Link from "next/link";
import CheckoutForm from "@/components/CheckoutForm";

export default function PaymentPage() {
  return (
    <main className="container">
      <Link className="back" href="/">
        ← 戻る
      </Link>
      <h1 className="title">単発決済</h1>
      <p className="subtitle">
        サーバーが金額（1000円）を確定し、Payment Element で 1 回だけ課金する。
      </p>

      <CheckoutForm
        createEndpoint="/api/payment-intent"
        returnPath="/payment/complete"
        submitLabel="1000円を支払う"
      />

      <p className="hint">
        テストカード <code>4242 4242 4242 4242</code> で成功。
        <code>4000 0025 0000 3155</code> で 3DS 認証フローを確認できる。
      </p>
    </main>
  );
}
