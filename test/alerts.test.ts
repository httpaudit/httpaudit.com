import { describe, expect, it, vi } from "vitest";
import { compareToLast, confirmSubscription, getSubscription, processHost, subscribe, subscriptionsFor, validateEmail, validateWebhook } from "../lib/alerts";
import { kv } from "../lib/kv";
import type { Scan } from "../lib/store";

vi.mock("../lib/email", async (orig) => ({ ...(await orig<typeof import("../lib/email")>()), sendEmail: vi.fn(async () => {}) }));
const { sendEmail } = await import("../lib/email");

const scan = (grade: string, score: number, failing: string[] = [], error?: string) =>
  ({
    url: "", finalUrl: "", status: 200, redirects: [], headers: {}, cookies: [], recommendations: [], notes: [], grade, score, error,
    checkedAt: new Date().toISOString(),
    checks: failing.map((title, i) => ({ id: `c${i}`, category: "headers", title, status: "fail", score: -10, message: "" })),
  }) as Scan;

describe("validation", () => {
  it("accepts reasonable emails and public https webhooks only", () => {
    expect(validateEmail(" dev@example.com ")).toBe("dev@example.com");
    expect(validateEmail("not an email")).toBeUndefined();
    expect(validateEmail("a@b")).toBeUndefined();
    expect(validateWebhook("https://hooks.slack.com/services/T/B/x")).toBe("https://hooks.slack.com/services/T/B/x");
    expect(validateWebhook("http://hooks.slack.com/x")).toBeUndefined();
    expect(validateWebhook("https://127.0.0.1/hook")).toBeUndefined();
    expect(validateWebhook("https://example.com:8443/hook")).toBeUndefined();
    expect(validateWebhook("https://169.254.169.254/latest")).toBeUndefined();
  });
});

describe("compareToLast", () => {
  const last = { lastGrade: "A", lastScore: 95, lastFailing: ["Referrer-Policy"] };
  it("flags a lower grade or a 10+ point drop, and lists newly failing checks", () => {
    expect(compareToLast(last, scan("B", 80, ["Referrer-Policy", "HSTS"]))).toEqual({ dropped: true, newlyFailing: ["HSTS"] });
    expect(compareToLast(last, scan("A", 85))).toMatchObject({ dropped: true });
    expect(compareToLast(last, scan("A", 92))).toMatchObject({ dropped: false });
    expect(compareToLast(last, scan("A+", 105))).toMatchObject({ dropped: false });
  });
});

describe("email alerts", () => {
  it("needs confirmation, alerts once on a drop, and cleans up", async () => {
    const r = await subscribe("watch.com", "email", "me@example.com", scan("A", 95), "https://site.test");
    expect(r).toEqual({ ok: true, status: "confirm-email" });
    expect(vi.mocked(sendEmail).mock.calls[0]![0].text).toContain("https://site.test/alerts?action=confirm&id=");

    const [sub] = await subscriptionsFor("watch.com");
    expect(sub!.confirmed).toBe(false);
    expect(await getSubscription(sub!.id, "wrong-token")).toBeUndefined();

    // Unconfirmed: the daily job doesn't alert.
    vi.mocked(sendEmail).mockClear();
    expect((await processHost("watch.com", scan("C", 60), "https://site.test")).alerted).toBe(0);

    await confirmSubscription((await getSubscription(sub!.id, sub!.token))!);
    // Same subscription again is reported as already active.
    expect(await subscribe("watch.com", "email", "me@example.com", scan("A", 95), "https://site.test")).toEqual({ ok: true, status: "already" });

    // A drop alerts; the next run at the same grade doesn't alert again.
    expect((await processHost("watch.com", scan("C", 60, ["HSTS"]), "https://site.test")).alerted).toBe(1);
    const mail = vi.mocked(sendEmail).mock.calls[0]![0];
    expect(mail.subject).toContain("dropped from A to C");
    expect(mail.text).toContain("Newly failing: HSTS");
    expect(mail.unsubscribeUrl).toContain("/api/alerts/unsubscribe?id=");
    expect((await processHost("watch.com", scan("C", 60, ["HSTS"]), "https://site.test")).alerted).toBe(0);
    // A site that's briefly down isn't a drop.
    expect((await processHost("watch.com", scan("F", 0, [], "timed out"), "https://site.test")).alerted).toBe(0);
  });

  it("removes unconfirmed signups after a week", async () => {
    await subscribe("stale.com", "email", "old@example.com", scan("B", 75), "https://site.test");
    const later = Date.now() + 8 * 86_400_000;
    expect((await processHost("stale.com", scan("B", 75), "https://site.test", later)).removed).toBe(1);
    expect(await subscriptionsFor("stale.com")).toEqual([]);
    expect(await kv([["SMEMBERS", "alert:hosts"]])).toEqual([["watch.com"]]);
  });

  it("refuses webhooks on private networks", async () => {
    const r = await subscribe("watch.com", "webhook", "https://localhost/hook", scan("A", 95), "https://site.test");
    expect(r.ok).toBe(false);
  });
});
