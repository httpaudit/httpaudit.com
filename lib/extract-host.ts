/**
 * Finds the domain in whatever someone pastes or types:
 * "https://WWW.Example.com/page?x=1#top", "example.com:8080", "//cdn.example.com",
 * "view-source:https://example.com", "info@example.com", "Check out example.com!",
 * quoted or bracketed text, or a URL copied from an email ("<https://example.com>").
 *
 * Browser-safe (no Node APIs). The server still validates the result with normalizeHost.
 */
export function extractHost(input: string): string | undefined {
  const text = String(input ?? "").trim();
  if (!text) return undefined;

  for (const raw of text.split(/\s+/)) {
    const host = hostFromToken(raw);
    if (host) return host;
  }
  return undefined;
}

function hostFromToken(raw: string): string | undefined {
  let token = raw
    .replace(/^[\s"'`<([{]+/, "")
    .replace(/[\s"'`>)\]},.;:!?]+$/, "")
    .replace(/^view-source:/i, "");
  if (!token) return undefined;

  // An email address: use the part after "@".
  if (!token.includes("://") && /^[^/@\s]+@[^@\s]+$/.test(token)) token = token.slice(token.indexOf("@") + 1);

  if (token.startsWith("//")) token = `https:${token}`;
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(token) ? token : `https://${token}`;

  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return undefined;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return undefined;

  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  const labels = host.split(".");
  if (labels.length < 2 || labels.some((l) => !l)) return undefined;
  // The last label must look like a real TLD (letters, or punycode for internationalised TLDs).
  if (!/^(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/.test(labels[labels.length - 1]!)) return undefined;
  return host;
}
