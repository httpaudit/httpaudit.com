import { alertHosts, processHost } from "@/lib/alerts";
import { originOf } from "@/lib/origin";
import { runAudit } from "@/lib/run-audit";
import { recordScan } from "@/lib/store";
import type { NextRequest } from "next/server";

export const maxDuration = 300;

const MAX_HOSTS = 250;
const CONCURRENCY = 6;

/**
 * Daily job (vercel.json → crons): rescans every site that has alerts and notifies subscribers when its grade drops.
 * Vercel sends "Authorization: Bearer $CRON_SECRET" when CRON_SECRET is set; without the secret this refuses to run
 * in production.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authorized = secret ? request.headers.get("authorization") === `Bearer ${secret}` : process.env.NODE_ENV === "development";
  if (!authorized) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const origin = originOf(request);
  const hosts = (await alertHosts()).slice(0, MAX_HOSTS);
  const totals = { hosts: hosts.length, alerted: 0, removed: 0, failed: 0 };
  const queue = [...hosts];
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      for (let host = queue.shift(); host; host = queue.shift()) {
        try {
          const scan = await runAudit(host, true);
          await recordScan(host, scan);
          const r = await processHost(host, scan, origin);
          totals.alerted += r.alerted;
          totals.removed += r.removed;
        } catch (error) {
          totals.failed++;
          console.error(`cron: ${host} failed:`, (error as Error).message);
        }
      }
    }),
  );
  return Response.json(totals);
}
