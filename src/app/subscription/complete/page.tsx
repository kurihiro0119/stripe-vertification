import Link from "next/link";
import PaymentStatus from "@/components/PaymentStatus";

export default function SubscriptionCompletePage() {
  return (
    <main className="container">
      <Link className="back" href="/">
        ← トップへ
      </Link>
      <h1 className="title">サブスク結果</h1>
      <PaymentStatus />
    </main>
  );
}
