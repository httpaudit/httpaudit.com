import { describe, expect, it } from "vitest";
import { badgeSvg } from "../lib/badge";
import { gradeColor } from "../lib/grade";
import { normalizeHost } from "../lib/host";
import { isPublicAddress } from "../lib/ip";
import { rateLimit } from "../lib/rate-limit";
import { assertAllowedUrl, safeFetch, safeTls } from "../lib/safe-fetch";

describe("isPublicAddress", () => {
  it("blocks loopback, private, link-local, metadata and reserved addresses", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "255.255.255.255", "::1", "::", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "::ffff:7f00:1", "64:ff9b::a00:1", "2002:7f00:1::1", "[::1]", "not-an-ip"]) {
      expect(isPublicAddress(ip), ip).toBe(false);
    }
  });
  it("allows public addresses", () => {
    for (const ip of ["93.184.215.14", "8.8.8.8", "172.32.0.1", "2606:4700:4700::1111", "::ffff:8.8.8.8"]) {
      expect(isPublicAddress(ip), ip).toBe(true);
    }
  });
});

describe("normalizeHost", () => {
  it("accepts domains and URLs", () => {
    expect(normalizeHost("Example.COM")).toBe("example.com");
    expect(normalizeHost("https://www.example.com/page?x=1#y")).toBe("www.example.com");
    expect(normalizeHost("example.com.")).toBe("example.com");
    expect(normalizeHost("xn--bcher-kva.example.de")).toBe("xn--bcher-kva.example.de");
    expect(normalizeHost("bücher.de")).toBe("xn--bcher-kva.de");
  });
  it("rejects IPs, ports, internal names and junk", () => {
    for (const bad of ["", "localhost", "127.0.0.1", "http://10.0.0.1/", "[::1]", "example.com:8080", "user:pw@example.com", "router.local", "db.internal", "ftp://example.com", "a..com", "-bad.com", "x".repeat(300), "2130706433", "0x7f.1"]) {
      expect(normalizeHost(bad), bad).toBeUndefined();
    }
  });
});

describe("assertAllowedUrl / safeFetch", () => {
  it("refuses private IP literals, other ports and schemes", () => {
    expect(() => assertAllowedUrl("http://127.0.0.1/")).toThrow(/private/);
    expect(() => assertAllowedUrl("http://[::1]/")).toThrow(/private/);
    expect(() => assertAllowedUrl("http://169.254.169.254/latest/meta-data")).toThrow(/private/);
    expect(() => assertAllowedUrl("https://example.com:8443/")).toThrow(/ports/);
    expect(() => assertAllowedUrl("file:///etc/passwd")).toThrow(/http/);
    expect(assertAllowedUrl("https://example.com/").hostname).toBe("example.com");
  });
  it("refuses hostnames that resolve to private addresses at connect time", async () => {
    await expect(safeFetch("http://localhost/")).rejects.toThrow(/private or reserved/);
  });
  it("guards the TLS check too", async () => {
    expect((await safeTls("localhost", 443)).error).toMatch(/private or reserved/);
    expect((await safeTls("127.0.0.1", 443)).error).toMatch(/private/);
  });
});

describe("badge", () => {
  it("renders an escaped SVG with the grade colour", () => {
    const svg = badgeSvg("security", "A+", gradeColor("A+"));
    expect(svg).toMatch(/^<svg/);
    expect(svg).toContain(">A+</text>");
    expect(svg).toContain("#44cc11");
    expect(badgeSvg("<x>", "a&b", "#000")).toContain("&lt;x&gt;");
    expect(gradeColor("F")).toBe("#e05d44");
    expect(gradeColor("B-")).toBe("#a4a61d");
  });
});

describe("rateLimit", () => {
  it("allows up to the limit per window", () => {
    const t = 1_000_000;
    for (let i = 0; i < 3; i++) expect(rateLimit("k", 3, t).ok).toBe(true);
    expect(rateLimit("k", 3, t).ok).toBe(false);
    expect(rateLimit("k", 3, t + 61_000).ok).toBe(true);
  });
});
