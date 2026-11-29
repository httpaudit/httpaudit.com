import { audit } from "httpaudit";
import { kv1, parseJson } from "./kv";
import { safeFetch, safeTls } from "./safe-fetch";
import type { Scan } from "./store";

export const CACHE_SECONDS = 600;
const ERROR_CACHE_SECONDS = 60;

async function runFresh(host: string): Promise<Scan> {
  const result = await audit(`https://${host}/`, {
    fetch: safeFetch,
    tls: (h, p) => safeTls(h, p),
    timeoutMs: 12_000,
  });
  return { ...result, checkedAt: new Date().toISOString() };
}

// One scan per host at a time on this instance, however many people ask at once.
const inflight = new Map<string, Promise<Scan>>();

/**
 * Audits https://{host}/ through the guarded fetch. Results are shared through storage for 10 minutes;
 * `fresh` skips the stored result and replaces it, so every later view sees the new scan.
 * Pass a normalized host.
 */
export async function runAudit(host: string, fresh = false): Promise<Scan> {
  const key = `audit:${host}`;
  if (!fresh) {
    const hit = await kv1("GET", key).then(parseJson<Scan>, () => undefined);
    if (hit) return hit;
    const pending = inflight.get(host);
    if (pending) return pending;
  }
  const run = runFresh(host)
    .then(async (result) => {
      await kv1("SET", key, JSON.stringify(result), "EX", result.error ? ERROR_CACHE_SECONDS : CACHE_SECONDS).catch(() => {});
      return result;
    })
    .finally(() => {
      if (inflight.get(host) === run) inflight.delete(host);
    });
  inflight.set(host, run);
  return run;
}
