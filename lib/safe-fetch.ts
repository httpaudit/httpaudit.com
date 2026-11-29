import dns from "node:dns";
import { isIP, type LookupFunction } from "node:net";
import { inspectTls, type TlsInfo } from "httpaudit";
import { Agent, fetch as undiciFetch } from "undici";
import { isPublicAddress } from "./ip";

export class BlockedTargetError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BlockedTargetError";
  }
}

const ALLOWED_PORTS = new Set(["", "80", "443"]);

/**
 * Resolves the hostname and refuses to connect if any address isn't public.
 * It runs at connect time, so a DNS answer that changes between a check and the request
 * (DNS rebinding) can't reach an internal address.
 */
export const guardedLookup: LookupFunction = (hostname, options, callback) => {
  dns.lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, "", 0);
    const list = addresses as dns.LookupAddress[];
    if (!list.length) return callback(new BlockedTargetError(`${hostname} has no address`), "", 0);
    if (list.some((a) => !isPublicAddress(a.address))) {
      return callback(new BlockedTargetError(`${hostname} resolves to a private or reserved address`), "", 0);
    }
    if (options.all) return (callback as unknown as (e: null, a: dns.LookupAddress[]) => void)(null, list);
    callback(null, list[0]!.address, list[0]!.family);
  });
};

/** Throws unless the URL is http(s) on the default ports and not a private IP literal. */
export function assertAllowedUrl(input: string | URL): URL {
  const url = new URL(String(input));
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new BlockedTargetError(`Only http and https are allowed`);
  if (!ALLOWED_PORTS.has(url.port)) throw new BlockedTargetError(`Only ports 80 and 443 are allowed`);
  if (url.username || url.password) throw new BlockedTargetError(`URLs with credentials aren't allowed`);
  const host = url.hostname.replace(/^\[|\]$/g, "");
  // Node skips the lookup function for IP literals, so check them here.
  if (isIP(host) && !isPublicAddress(host)) throw new BlockedTargetError(`${host} is a private or reserved address`);
  return url;
}

const agent = new Agent({
  connect: { lookup: guardedLookup, timeout: 10_000 },
  headersTimeout: 15_000,
  bodyTimeout: 15_000,
  maxResponseSize: 5 * 1024 * 1024,
});

/** A fetch for httpaudit that only reaches public hosts. Every redirect hop goes through it, because httpaudit follows redirects manually. */
export const safeFetch: typeof fetch = async (input, init) => {
  const url = assertAllowedUrl(input instanceof Request ? input.url : input);
  try {
    const res = await undiciFetch(url, { ...(init as Parameters<typeof undiciFetch>[1]), dispatcher: agent });
    return res as unknown as Response;
  } catch (error) {
    const cause = (error as { cause?: unknown }).cause;
    if (cause instanceof BlockedTargetError) throw cause;
    throw error;
  }
};

/** httpaudit's TLS inspection (certificate, key, protocol, legacy TLS probe) over guarded connections. Never throws. */
export async function safeTls(host: string, port: number, timeoutMs = 10_000): Promise<TlsInfo> {
  try {
    assertAllowedUrl(`https://${host.includes(":") ? `[${host}]` : host}:${port}/`);
  } catch (error) {
    return { connected: false, authorized: false, error: (error as Error).message };
  }
  return inspectTls(host, port, { timeoutMs, lookup: guardedLookup });
}
