import { describe, expect, it } from "vitest";
import { GLOSSARY, termFor } from "../lib/glossary";

// Every check id httpaudit 1.2 can return (CSP sub-checks fall back to the CSP entry).
const IDS = ["https", "http-redirect", "redirect-chain", "hsts", "csp", "xfo", "xcto", "referrer", "coop", "permissions", "cors", "mixed-content", "sri", "tls", "tls-protocol", "security-txt", "disclosure", "cookies", "cookies-secure", "cookies-httponly", "cookies-samesite", "cookies-samesite-none", "cookies-prefix", "corp", "coep", "deprecated-headers", "tls-legacy", "tls-key", "caa", "dnssec", "ipv6", "spf", "dmarc", "mta-sts"];

describe("glossary", () => {
  it("explains every check, with at least one https reference", () => {
    for (const id of IDS) {
      const t = GLOSSARY[id];
      expect(t, id).toBeDefined();
      expect(t!.what.length, id).toBeGreaterThan(20);
      expect(t!.why.length, id).toBeGreaterThan(20);
      expect(t!.links.length, id).toBeGreaterThan(0);
      for (const l of t!.links) expect(l.url, id).toMatch(/^https:\/\//);
    }
  });
  it("falls back to the category for unknown checks", () => {
    expect(termFor("some-new-header", "headers").id).toBe("hsts");
    expect(termFor("csp", "csp").term.term).toContain("Content-Security-Policy");
  });
});
