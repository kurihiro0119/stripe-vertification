import Link from "next/link";

export default function Home() {
  return (
    <main className="container">
      <h1 className="title">Stripe 検証リポジトリ</h1>
      <p className="subtitle">
        本番投入前に Payment Element / Subscriptions / Webhook の挙動を実テストキーで確認する。
      </p>

      <Link className="card" href="/payment">
        <h3>単発決済 (Payment Intents + Payment Element)</h3>
        <p>金額をサーバーで確定し、埋め込み UI で 1 回だけ課金する。</p>
      </Link>

      <Link className="card" href="/subscription">
        <h3>サブスクリプション (Subscriptions)</h3>
        <p>Customer + Subscription を作り、初回支払いを Payment Element で確定する。</p>
      </Link>

      <div className="card">
        <h3>Webhook</h3>
        <p>
          決済の「確定」は <code>/api/webhook</code> で受ける。ローカルは
          <code> npm run stripe:listen</code> で転送。
        </p>
      </div>

      <p className="hint">
        テストカード: <code>4242 4242 4242 4242</code> / 任意の将来日付 / 任意の CVC・郵便番号。
      </p>
    </main>
  );
}
