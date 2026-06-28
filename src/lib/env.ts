/**
 * 環境変数を 1 箇所に集約し、起動時に欠落を検知する。
 * 本番では「キーが無いまま起動 → 決済時に初めて落ちる」が一番怖いので、
 * サーバー起動コードパスで早期に投げて気付けるようにしている。
 */

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `環境変数 ${name} が未設定です。.env.local を確認してください（.env.local.example 参照）。`,
    );
  }
  return value;
}

export const serverEnv = {
  stripeSecretKey: () => required("STRIPE_SECRET_KEY"),
  webhookSecret: () => required("STRIPE_WEBHOOK_SECRET"),
};

/**
 * NEXT_PUBLIC_* はクライアントにも露出する。
 * 注意: Next.js は `process.env.NEXT_PUBLIC_FOO` のように "リテラルキー" で
 * 書いた場合だけビルド時にインライン展開する。`process.env[name]` の動的
 * アクセスはクライアントで undefined になるので、ここは必ず静的に書く。
 */
export const publicEnv = {
  publishableKey: () => {
    const v = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
    if (!v) throw new Error("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY が未設定です");
    return v;
  },
  subscriptionPriceId: () => {
    const v = process.env.NEXT_PUBLIC_SUBSCRIPTION_PRICE_ID;
    if (!v) throw new Error("NEXT_PUBLIC_SUBSCRIPTION_PRICE_ID が未設定です");
    return v;
  },
};
