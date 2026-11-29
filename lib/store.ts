import type { AuditResult } from "httpaudit";
import { kv, kv1, kvKind, parseJson } from "./kv";

/** What we keep about each scan. No headers or page content, just the outcome. */
export interface ScanSummary {
  host: string;
  grade: string;
  score: number;
  at: string;
  pass: number;
  fail: number;
  warn: number;
}

export type Scan = AuditResult & { checkedAt: string };

export function summarize(host: string, result: Scan): ScanSummary {
  const count = (s: string) => result.checks.filter((c) => c.status === s).length;
  return { host, grade: result.grade, score: result.score, at: result.checkedAt, pass: count("pass"), fail: count("fail"), warn: count("warn") };
}

const RECENT_KEEP = 500;
const BEST_KEEP = 200;
const HISTORY_KEEP = 50;

/** History is a nice-to-have: if storage is down, reports still work. */
async function safely<T>(fallback: T, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    console.error("httpaudit store:", (error as Error).message);
    return fallback;
  }
}

async function byHosts(hosts: unknown): Promise<ScanSummary[]> {
  const list = Array.isArray(hosts) ? (hosts as string[]) : [];
  if (!list.length) return [];
  const values = (await kv1("HMGET", "scan:last", ...list)) as unknown[];
  return values.map((v) => parseJson<ScanSummary>(v)).filter((s): s is ScanSummary => Boolean(s));
}

/** Records a completed scan once. Cached results come back with the same checkedAt, so repeat views aren't counted again. */
export function recordScan(host: string, result: Scan): Promise<void> {
  if (result.error) return Promise.resolve();
  return safely(undefined, async () => {
    const previous = parseJson<ScanSummary>(await kv1("HGET", "scan:last", host));
    if (previous && Date.parse(previous.at) >= Date.parse(result.checkedAt)) return;
    const scan = summarize(host, result);
    const json = JSON.stringify(scan);
    const t = Date.parse(scan.at);
    await kv([
      ["HSET", "scan:last", host, json],
      ["ZADD", "scan:recent", t, host],
      ["ZREMRANGEBYRANK", "scan:recent", 0, -(RECENT_KEEP + 1)],
      // Ties on score go to the most recent scan.
      ["ZADD", "scan:best", scan.score * 1e13 + t, host],
      ["ZREMRANGEBYRANK", "scan:best", 0, -(BEST_KEEP + 1)],
      ["LPUSH", `scan:history:${host}`, json],
      ["LTRIM", `scan:history:${host}`, 0, HISTORY_KEEP - 1],
      ["INCR", "scan:total"],
    ]);
  });
}

export const recentScans = (n = 20) => safely<ScanSummary[]>([], async () => byHosts(await kv1("ZRANGE", "scan:recent", 0, n - 1, "REV")));
export const topScans = (n = 10) => safely<ScanSummary[]>([], async () => byHosts(await kv1("ZRANGE", "scan:best", 0, n - 1, "REV")));
export const hostHistory = (host: string) =>
  safely<ScanSummary[]>([], async () =>
    ((await kv1("LRANGE", `scan:history:${host}`, 0, HISTORY_KEEP - 1)) as unknown[]).map((v) => parseJson<ScanSummary>(v)).filter((s): s is ScanSummary => Boolean(s)),
  );
export const totalScans = () => safely(0, async () => Number((await kv1("GET", "scan:total")) ?? 0));
export const storeKind = kvKind;
