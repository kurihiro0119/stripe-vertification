"use client";

import { useEffect, useState } from "react";
import { getStripe } from "@/lib/stripe-client";

/**
 * return_url に戻ってきた後の結果表示。
 * Stripe は URL に payment_intent_client_secret を付けて返すので、
 * それを使って PaymentIntent の最新ステータスを取得する。
 *
 * ※ ここでの表示はあくまで UX。利用権付与などの確定処理は Webhook 側で行う。
 */
export default function PaymentStatus() {
  const [status, setStatus] = useState<string>("確認中…");
  const [ok, setOk] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const clientSecret = params.get("payment_intent_client_secret");
    if (!clientSecret) {
      setStatus("client_secret が見つかりません");
      return;
    }

    getStripe().then(async (stripe) => {
      if (!stripe) return;
      const { paymentIntent } = await stripe.retrievePaymentIntent(clientSecret);
      switch (paymentIntent?.status) {
        case "succeeded":
          setOk(true);
          setStatus("支払いが完了しました。");
          break;
        case "processing":
          setStatus("処理中です。完了後に Webhook で確定されます。");
          break;
        case "requires_payment_method":
          setStatus("支払いに失敗しました。別の手段で再試行してください。");
          break;
        default:
          setStatus(`状態: ${paymentIntent?.status ?? "不明"}`);
      }
    });
  }, []);

  return <p className={`msg ${ok ? "ok" : ""}`}>{status}</p>;
}
