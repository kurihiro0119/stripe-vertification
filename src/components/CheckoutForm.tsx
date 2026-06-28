"use client";

import { useEffect, useState } from "react";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import type { StripeElementsOptions } from "@stripe/stripe-js";
import { getStripe } from "@/lib/stripe-client";

type Props = {
  /** clientSecret を取得する API エンドポイント（POST） */
  createEndpoint: string;
  /** 決済完了後の戻り先（return_url） */
  returnPath: string;
  submitLabel: string;
};

/**
 * 1. 親(このコンポーネント)が API を叩いて clientSecret を取得
 * 2. <Elements> に clientSecret を渡して初期化
 * 3. 中の <InnerForm> が PaymentElement を描画し confirmPayment する
 *
 * clientSecret が取れるまで Elements は描画できないので、取得を待ってから
 * マウントする構成にしている。
 */
export default function CheckoutForm({
  createEndpoint,
  returnPath,
  submitLabel,
}: Props) {
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let aborted = false;
    fetch(createEndpoint, { method: "POST" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "初期化に失敗しました");
        if (!aborted) setClientSecret(data.clientSecret);
      })
      .catch((e: unknown) => {
        if (!aborted) setError(e instanceof Error ? e.message : "不明なエラー");
      });
    return () => {
      aborted = true;
    };
  }, [createEndpoint]);

  if (error) return <p className="msg err">{error}</p>;
  if (!clientSecret) return <p className="msg">初期化中…</p>;

  const options: StripeElementsOptions = {
    clientSecret,
    appearance: { theme: "night", variables: { colorPrimary: "#635bff" } },
  };

  return (
    <Elements stripe={getStripe()} options={options}>
      <InnerForm returnPath={returnPath} submitLabel={submitLabel} />
    </Elements>
  );
}

function InnerForm({
  returnPath,
  submitLabel,
}: {
  returnPath: string;
  submitLabel: string;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;

    setSubmitting(true);
    setMessage(null);

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        // 3DS など別ページへの遷移が必要な場合のみここへ戻る
        return_url: `${window.location.origin}${returnPath}`,
      },
      // 認証リダイレクトが不要なら遷移せずこの場で結果を受け取る
      redirect: "if_required",
    });

    if (error) {
      setMessage({ ok: false, text: error.message ?? "決済に失敗しました" });
    } else if (paymentIntent?.status === "succeeded") {
      setMessage({
        ok: true,
        text: `決済成功 (${paymentIntent.id})。確定処理は Webhook 側で行われます。`,
      });
    } else if (paymentIntent) {
      setMessage({ ok: true, text: `状態: ${paymentIntent.status}` });
    }

    setSubmitting(false);
  }

  return (
    <form onSubmit={handleSubmit}>
      <PaymentElement />
      <button className="btn" type="submit" disabled={!stripe || submitting}>
        {submitting ? "処理中…" : submitLabel}
      </button>
      {message && (
        <p className={`msg ${message.ok ? "ok" : "err"}`}>{message.text}</p>
      )}
    </form>
  );
}
