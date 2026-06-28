import Link from "next/link";
import PaymentStatus from "@/components/PaymentStatus";

export default function PaymentCompletePage() {
  return (
    <main className="container">
      <Link className="back" href="/">
        ← トップへ
      </Link>
      <h1 className="title">決済結果</h1>
      <PaymentStatus />
    </main>
  );
}
