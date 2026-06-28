import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { serverEnv } from "@/lib/env";

/**
 * Stripe Webhook 受信エンドポイント。
 *
 * 本番で最重要のファイル。決済の「確定」はここで受けるのが正解で、
 * フロントの成功画面やリダイレクトは信用しない（ユーザーが閉じる/失敗する）。
 *
 * 必須の注意点:
 *  1. 署名検証(constructEvent)を必ず通す。これを省くと誰でも偽の決済完了を
 *     POST できてしまう。
 *  2. 署名検証には「生のリクエストボディ」が必要。Next.js の App Router では
 *     req.text() で生ボディが取れる（req.json() で先にパースすると検証が壊れる）。
 *  3. 処理は冪等に。Stripe は同じイベントを複数回送ることがある。
 *     event.id を保存して二重処理を防ぐ（下記は TODO コメントで示す）。
 *  4. 重い処理は即やらず、まず 2xx を返してキューに積むのが理想
 *     （タイムアウトすると Stripe がリトライし続ける）。
 */
export async function POST(req: NextRequest) {
  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "署名ヘッダがありません" }, { status: 400 });
  }

  const rawBody = await req.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      serverEnv.webhookSecret(),
    );
  } catch (err) {
    console.error("[webhook] 署名検証に失敗", err);
    return NextResponse.json({ error: "署名検証に失敗しました" }, { status: 400 });
  }

  // TODO(本番): event.id を DB に保存して二重処理を弾く（冪等性）
  // if (await alreadyProcessed(event.id)) return NextResponse.json({ received: true });

  switch (event.type) {
    case "payment_intent.succeeded": {
      const pi = event.data.object as Stripe.PaymentIntent;
      console.log(
        `[webhook] 単発決済 成功: ${pi.id} / ${pi.amount} ${pi.currency} / metadata=`,
        pi.metadata,
      );
      // ここで注文を「支払い済み」に更新する
      break;
    }
    case "payment_intent.payment_failed": {
      const pi = event.data.object as Stripe.PaymentIntent;
      console.warn(`[webhook] 単発決済 失敗: ${pi.id}`);
      break;
    }
    case "invoice.paid": {
      const invoice = event.data.object as Stripe.Invoice;
      console.log(`[webhook] サブスク請求 成功: invoice=${invoice.id}`);
      // サブスクの利用権を有効化 / 継続更新する
      break;
    }
    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      console.warn(`[webhook] サブスク請求 失敗: invoice=${invoice.id}`);
      // 利用権の停止 / リマインドメールなど
      break;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      console.log(`[webhook] サブスク状態変化: ${sub.id} → ${sub.status}`);
      // DB の subscription_status を同期する（status が真実）
      break;
    }
    default:
      // 購読していないイベントも届きうる。無視して 2xx を返す
      console.log(`[webhook] 未処理のイベント: ${event.type}`);
  }

  return NextResponse.json({ received: true });
}
