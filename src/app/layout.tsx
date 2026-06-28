import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Stripe 検証",
  description: "Payment Element / Subscriptions / Webhook の検証用",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
