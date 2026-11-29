import { ScoreRing } from "@/components/Grade";
import { normalizeHost } from "@/lib/host";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { runAudit } from "@/lib/run-audit";
import { timeAgo } from "@/lib/time";
import type { Metadata } from "next";
import { headers } from "next/headers";

export const maxDuration = 60;
export const metadata: Metadata = { title: "Security grade", robots: { index: false } };

type Props = { params: Promise<{ host: string }>; searchParams: Promise<{ theme?: string }> };

/**
 * A small card for other sites to frame on their security or trust page: /embed/example.com?theme=light|dark.
 * Framing is allowed here only (see proxy.ts and next.config.ts).
 */
export default async function Embed({ params, searchParams }: Props) {
  const host = normalizeHost((await params).host);
  const theme = (await searchParams).theme;
  const themeClass = theme === "dark" ? "theme-dark" : theme === "light" ? "theme-light" : "";
  const limited = !rateLimit(`embed:${clientIp(await headers())}`, 60).ok;
  const result = host && !limited ? await runAudit(host) : undefined;
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "";

  return (
    <div className={`embed ${themeClass}`}>
      {!host || !result || result.error ? (
        <div className="embed-card">
          <div className="embed-body">
            <strong>{host ?? "Unknown site"}</strong>
            <span className="embed-sub">{limited ? "Too many requests, try again shortly" : "Couldn't scan this site right now"}</span>
          </div>
        </div>
      ) : (
        <a className="embed-card" href={`${origin}/r/${host}`} target="_blank" rel="noopener">
          <ScoreRing grade={result.grade} score={result.score} />
          <div className="embed-body">
            <span className="embed-eyebrow">Security grade</span>
            <strong className="embed-host">{host}</strong>
            <span className="embed-sub">
              {result.checks.filter((c) => c.status === "pass").length} of {result.checks.length} checks passed · {timeAgo(result.checkedAt)}
            </span>
            <span className="embed-brand">Verified by HTTP Audit ↗</span>
          </div>
        </a>
      )}
    </div>
  );
}
