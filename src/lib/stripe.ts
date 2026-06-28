import "server-only";
import Stripe from "stripe";
import { serverEnv } from "@/lib/env";

/**
 * サーバー専用の Stripe クライアント。
 * `server-only` を import しているので、誤ってクライアントコンポーネントから
 * 読み込むとビルド時にエラーになる（秘密鍵の漏洩防止）。
 *
 * apiVersion は明示的に固定しない＝インストールした SDK が pin している
 * バージョンを使う。本番でバージョンを上げるときは SDK 更新 → 挙動差分を
 * Changelog で確認、という運用にすると事故りにくい。
 */
export const stripe = new Stripe(serverEnv.stripeSecretKey(), {
  // 失敗時に自動リトライ。冪等キーと組み合わせると二重課金を避けやすい
  maxNetworkRetries: 2,
  appInfo: {
    name: "stripe-verification",
  },
});
