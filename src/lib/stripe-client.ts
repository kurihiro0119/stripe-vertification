"use client";
import { loadStripe, type Stripe } from "@stripe/stripe-js";
import { publicEnv } from "@/lib/env";

/**
 * loadStripe はアプリで 1 回だけ呼ぶのが鉄則（毎レンダリングで呼ぶと
 * Stripe.js を何度も読み込んでしまう）。Promise をモジュールスコープに
 * キャッシュして使い回す。
 */
let stripePromise: Promise<Stripe | null> | null = null;

export function getStripe(): Promise<Stripe | null> {
  if (!stripePromise) {
    stripePromise = loadStripe(publicEnv.publishableKey());
  }
  return stripePromise;
}
