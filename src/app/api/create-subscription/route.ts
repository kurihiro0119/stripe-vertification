import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { publicEnv } from "@/lib/env";

/**
 * サブスクリプションを作成し、初回支払い用の client_secret を返す。
 *
 * フロー（Payment Element でのサブスク）:
 *  1. Customer を作成（または既存を取得）
 *  2. Subscription を `payment_behavior: default_incomplete` で作成
 *     → まだ課金は確定せず、incomplete な Invoice ができる
 *  3. その Invoice の confirmation_secret.client_secret を返す
 *  4. フロントの Payment Element で支払い → 成功すると subscription が active に
 *
 * 本番ポイント:
 *  - Customer は自社ユーザーと 1:1 で紐付け、DB に stripe_customer_id を保存する。
 *    毎回 create すると顧客が無限に増える。
 *  - 課金確定の真実は webhook (invoice.paid / customer.subscription.updated) で受ける。
 *    このレスポンスが返った時点ではまだ「支払い待ち」。
 */
export async function POST(_req: NextRequest) {
  try {
    const priceId = publicEnv.subscriptionPriceId();

    // 実運用では既存ユーザーの customer を再利用する
    const customer = await stripe.customers.create({
      metadata: { demo: "subscription" },
    });

    const subscription = await stripe.subscriptions.create({
      customer: customer.id,
      items: [{ price: priceId }],
      payment_behavior: "default_incomplete",
      payment_settings: { save_default_payment_method: "on_subscription" },
      // 初回 invoice の client_secret（confirmation_secret）を展開して取得する
      expand: ["latest_invoice.confirmation_secret"],
    });

    const invoice = subscription.latest_invoice as Stripe.Invoice | null;
    const clientSecret = invoice?.confirmation_secret?.client_secret ?? null;

    if (!clientSecret) {
      throw new Error("初回 invoice の client_secret を取得できませんでした");
    }

    return NextResponse.json({
      subscriptionId: subscription.id,
      customerId: customer.id,
      clientSecret,
    });
  } catch (err) {
    console.error("[create-subscription] failed", err);
    return NextResponse.json(
      { error: "Subscription の作成に失敗しました" },
      { status: 500 },
    );
  }
}
