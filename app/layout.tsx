import type { Metadata } from "next";
import { connection } from "next/server";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL) : undefined,
  title: { default: "HTTP Audit: check your website's security headers", template: "%s · HTTP Audit" },
  description:
    "Free security check for any website: HTTPS, HSTS, Content-Security-Policy, cookies, CORS and TLS. Graded A+ to F, with config you can paste for Next.js, Vercel, Netlify, Nginx, Apache or Express.",
  openGraph: { siteName: "HTTP Audit", type: "website" },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Every page is rendered per request so it can carry the CSP nonce from proxy.ts.
  await connection();
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
