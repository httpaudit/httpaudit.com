import { isIP } from "node:net";

/**
 * Turns what someone typed ("Example.com", "https://example.com/page?x=1") into a hostname
 * we're willing to check, or undefined. Only public domain names: no IPs, ports, localhost or internal TLDs.
 */
export function normalizeHost(input: string): string | undefined {
  const trimmed = decodeURIComponent(String(input ?? "")).trim();
  if (!trimmed || trimmed.length > 300) return undefined;
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
  } catch {
    return undefined;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return undefined;
  if (url.port || url.username || url.password) return undefined;
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!host || host.length > 253 || isIP(host.replace(/^\[|\]$/g, ""))) return undefined;
  const labels = host.split(".");
  if (labels.length < 2) return undefined;
  if (!labels.every((l) => /^(?!-)[a-z0-9-]{1,63}(?<!-)$/.test(l))) return undefined;
  const tld = labels[labels.length - 1]!;
  if (/^\d+$/.test(tld) || ["localhost", "local", "internal", "intranet", "lan", "home", "corp", "localdomain", "test", "invalid", "example", "onion"].includes(tld)) return undefined;
  return host;
}
