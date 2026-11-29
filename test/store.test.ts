import type { AuditResult } from "httpaudit";
import { describe, expect, it } from "vitest";
import { hostHistory, recentScans, recordScan, topScans, totalScans } from "../lib/store";
import { timeAgo } from "../lib/time";

const result = (grade: string, score: number, checkedAt: string, error?: string) =>
  ({
    url: "", finalUrl: "", status: 200, redirects: [], headers: {}, cookies: [], recommendations: [], notes: [],
    checks: [
      { id: "a", category: "headers", title: "", status: "pass", score: 0, message: "" },
      { id: "b", category: "headers", title: "", status: "fail", score: -20, message: "" },
    ],
    grade, score, checkedAt, error,
  }) as AuditResult & { checkedAt: string };

describe("scan history (in-memory store)", () => {
  it("records each completed scan once and keeps history per site", async () => {
    await recordScan("a.com", result("B", 75, "2026-11-01T00:00:00Z"));
    await recordScan("a.com", result("B", 75, "2026-11-01T00:00:00Z")); // same cached result viewed again
    await recordScan("a.com", result("A", 95, "2026-11-02T00:00:00Z"));
    await recordScan("b.com", result("F", 10, "2026-11-03T00:00:00Z"));
    await recordScan("down.com", result("F", 0, "2026-11-04T00:00:00Z", "Couldn't load"));

    expect(await totalScans()).toBe(3);
    expect((await recentScans()).map((s) => s.host)).toEqual(["b.com", "a.com"]);
    expect((await topScans()).map((s) => `${s.host}:${s.grade}`)).toEqual(["a.com:A", "b.com:F"]);
    const history = await hostHistory("a.com");
    expect(history.map((h) => h.score)).toEqual([95, 75]);
    expect(history[0]).toMatchObject({ pass: 1, fail: 1, warn: 0 });
  });
});

describe("timeAgo", () => {
  it("formats relative times", () => {
    const now = Date.parse("2026-11-29T12:00:00Z");
    expect(timeAgo("2026-11-29T11:59:30Z", now)).toBe("just now");
    expect(timeAgo("2026-11-29T11:55:00Z", now)).toBe("5 min ago");
    expect(timeAgo("2026-11-29T09:00:00Z", now)).toBe("3 h ago");
    expect(timeAgo("2026-11-28T12:00:00Z", now)).toBe("1 day ago");
    expect(timeAgo("2026-09-01T00:00:00Z", now)).toBe("2026-09-01");
  });
});
