import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";

/**
 * Payment Element 用の PaymentIntent を作成し client_secret を返す。
 *
 * 本番の超重要ポイント:
 *  - 金額(amount)は絶対にサーバーで決める。クライアントから金額を受け取って
 *    そのまま使うと、ブラウザ側で書き換えて「1円で購入」が可能になる。
 *    ここではデモなので固定額にしているが、実際は productId / cartId を受け取り、
 *    サーバー側 DB で価格を引いて計算する。
 *  - 通貨最小単位で渡す（JPY は 1=1円。USD は 1=1セント=$0.01）。
 */
export async function POST(req: NextRequest) {
  try {
    // 実運用ではここで body の cartId 等を受け取りサーバーで金額計算する
    const amount = 1000; // = 1000円（JPY は最小単位がそのまま円）
    const currency = "jpy";

    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency,
      // 利用可能な決済手段を Stripe 側のダッシュボード設定に任せる
      automatic_payment_methods: { enabled: true },
      metadata: {
        // 自社の注文IDなどを必ず紐付ける。webhook 受信時の突合に使う
        demo: "payment-element",
      },
    });

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
      amount,
      currency,
    });
  } catch (err) {
    console.error("[payment-intent] failed", err);
    return NextResponse.json(
      { error: "PaymentIntent の作成に失敗しました" },
      { status: 500 },
    );
  }
}
