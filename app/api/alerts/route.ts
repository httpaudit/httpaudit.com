import { subscribe, type AlertKind } from "@/lib/alerts";
import { emailEnabled } from "@/lib/email";
import { normalizeHost } from "@/lib/host";
import { originOf } from "@/lib/origin";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { runAudit } from "@/lib/run-audit";
import type { NextRequest } from "next/server";

export const maxDuration = 60;

/** POST /api/alerts {host, kind: "email" | "webhook", target} — sign up for grade-drop alerts. */
export async function POST(request: NextRequest) {
  // JSON only: browsers can't send this cross-site without a CORS preflight, which we never approve.
  if (!request.headers.get("content-type")?.includes("application/json")) return Response.json({ error: "Send JSON" }, { status: 415 });
  if (!rateLimit(`alerts:${clientIp(request.headers)}`, 5).ok) return Response.json({ error: "Too many sign-ups. Try again in a minute." }, { status: 429 });

  const body = (await request.json().catch(() => ({}))) as { host?: unknown; kind?: unknown; target?: unknown };
  const host = normalizeHost(String(body.host ?? ""));
  const kind = body.kind === "email" || body.kind === "webhook" ? (body.kind as AlertKind) : undefined;
  const target = typeof body.target === "string" ? body.target : "";
  if (!host || !kind || !target) return Response.json({ error: "Missing host, kind or target." }, { status: 400 });
  if (kind === "email" && !emailEnabled) return Response.json({ error: "Email alerts aren't set up on this server. Use a webhook." }, { status: 400 });

  const scan = await runAudit(host);
  if (scan.error) return Response.json({ error: `${host} can't be reached right now, so there's no grade to watch yet.` }, { status: 400 });

  try {
    const result = await subscribe(host, kind, target, scan, originOf(request));
    return result.ok ? Response.json(result) : Response.json({ error: result.error }, { status: 400 });
  } catch (error) {
    console.error("subscribe failed:", (error as Error).message);
    return Response.json({ error: "Couldn't save the alert. Try again later." }, { status: 500 });
  }
}
