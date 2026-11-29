import { normalizeHost } from "@/lib/host";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { CACHE_SECONDS, runAudit } from "@/lib/run-audit";
import { recordScan } from "@/lib/store";
import type { NextRequest } from "next/server";

export const maxDuration = 60;

const json = (body: unknown, status: number, extra: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "Access-Control-Allow-Origin": "*", ...extra } });

/**
 * GET /api/audit?url=example.com — the full httpaudit result as JSON.
 * &fresh=1 skips the 10-minute cache (stricter limit); &private=1 keeps the scan out of public history.
 */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const host = normalizeHost(q.get("url") ?? q.get("host") ?? "");
  if (!host) return json({ error: "Pass ?url= with a public domain name, e.g. ?url=example.com" }, 400);

  const fresh = q.get("fresh") === "1";
  const ip = clientIp(request.headers);
  const limit = fresh ? rateLimit(`fresh:${ip}`, 3) : rateLimit(`api:${ip}`, 10);
  if (!limit.ok) return json({ error: `Too many scans. Try again in ${limit.retryAfter} seconds.` }, 429, { "Retry-After": String(limit.retryAfter) });

  const result = await runAudit(host, fresh);
  if (q.get("private") !== "1") await recordScan(host, result);
  const cache = fresh ? "no-store" : result.error ? "public, s-maxage=60" : `public, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=3600`;
  return json(result, 200, { "Cache-Control": cache });
}
