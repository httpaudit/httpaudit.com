import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { GRADE_ORDER } from "httpaudit";
import { emailHtml, escapeHtml, sendEmail } from "./email";
import { kv, kv1, parseJson } from "./kv";
import { assertAllowedUrl, safeFetch } from "./safe-fetch";
import type { Scan } from "./store";

export type AlertKind = "email" | "webhook";

export interface Subscription {
  id: string;
  host: string;
  kind: AlertKind;
  target: string;
  token: string;
  confirmed: boolean;
  createdAt: string;
  lastGrade: string;
  lastScore: number;
  /** Titles of the checks that failed at the last scan, to report what newly broke. */
  lastFailing: string[];
  lastCheckedAt?: string;
}

/** Alerts fire when the grade falls, or the score falls by at least this much. */
export const SCORE_DROP = 10;
const MAX_PER_TARGET = 20;
const UNCONFIRMED_DAYS = 7;

const subKey = (id: string) => `alert:sub:${id}`;
const hostKey = (host: string) => `alert:host:${host}`;
const targetKey = (target: string) => `alert:target:${createHash("sha256").update(target.toLowerCase()).digest("hex").slice(0, 32)}`;

const failingTitles = (scan: Scan) => scan.checks.filter((c) => c.status === "fail").map((c) => c.title);

export function validateEmail(input: string): string | undefined {
  const email = input.trim();
  return email.length <= 254 && /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i.test(email) ? email : undefined;
}

/** Webhooks must be public https URLs. The guarded fetch checks the resolved address again on every send. */
export function validateWebhook(input: string): string | undefined {
  try {
    const url = assertAllowedUrl(input.trim());
    return url.protocol === "https:" && input.length <= 2048 ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

function sameToken(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export async function getSubscription(id: string, token: string): Promise<Subscription | undefined> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return undefined;
  const sub = parseJson<Subscription>(await kv1("GET", subKey(id)));
  return sub && sameToken(sub.token, token) ? sub : undefined;
}

async function save(sub: Subscription): Promise<void> {
  await kv1("SET", subKey(sub.id), JSON.stringify(sub));
}

export async function deleteSubscription(sub: Subscription): Promise<void> {
  await kv([
    ["DEL", subKey(sub.id)],
    ["SREM", hostKey(sub.host), sub.id],
    ["SREM", targetKey(sub.target), sub.id],
  ]);
}

export async function subscriptionsFor(host: string): Promise<Subscription[]> {
  const ids = ((await kv1("SMEMBERS", hostKey(host))) as string[]) ?? [];
  if (!ids.length) return [];
  const values = await kv(ids.map((id) => ["GET", subKey(id)]));
  return values.map((v) => parseJson<Subscription>(v)).filter((s): s is Subscription => Boolean(s));
}

export async function alertHosts(): Promise<string[]> {
  return ((await kv1("SMEMBERS", "alert:hosts")) as string[]) ?? [];
}

export type SubscribeResult = { ok: true; status: "confirm-email" | "subscribed" | "already" } | { ok: false; error: string };

/**
 * Creates a subscription for a site that was just scanned. Email needs confirming by link (so nobody can sign up
 * someone else's inbox); a webhook is checked by sending it a test message.
 */
export async function subscribe(host: string, kind: AlertKind, rawTarget: string, scan: Scan, origin: string): Promise<SubscribeResult> {
  const target = kind === "email" ? validateEmail(rawTarget) : validateWebhook(rawTarget);
  if (!target) return { ok: false, error: kind === "email" ? "That doesn't look like an email address." : "Use a public https:// webhook URL." };

  const existingIds = ((await kv1("SMEMBERS", targetKey(target))) as string[]) ?? [];
  if (existingIds.length >= MAX_PER_TARGET) return { ok: false, error: `That ${kind === "email" ? "address" : "webhook"} already has ${MAX_PER_TARGET} alerts.` };
  const existing = (await kv(existingIds.map((id) => ["GET", subKey(id)])))
    .map((v) => parseJson<Subscription>(v))
    .find((s) => s?.host === host);
  if (existing?.confirmed) return { ok: true, status: "already" };

  const sub: Subscription = existing ?? {
    id: randomUUID(),
    host,
    kind,
    target,
    token: randomBytes(24).toString("base64url"),
    confirmed: false,
    createdAt: new Date().toISOString(),
    lastGrade: scan.grade,
    lastScore: scan.score,
    lastFailing: failingTitles(scan),
    lastCheckedAt: scan.checkedAt,
  };
  const links = linksFor(sub, origin);

  if (kind === "webhook") {
    const sent = await postWebhook(sub, `✅ HTTP Audit will post here if ${host}'s security grade drops. It's ${scan.grade} (score ${scan.score}) right now.`, {
      event: "subscribed",
      grade: scan.grade,
      score: scan.score,
    }, origin);
    if (!sent.ok) return { ok: false, error: `The webhook didn't accept a test message (${sent.error}).` };
    sub.confirmed = true;
  } else {
    await sendEmail({
      to: target,
      subject: `Confirm security alerts for ${host}`,
      text: `Confirm that you want an email when ${host}'s security grade drops:\n${links.confirm}\n\nIf you didn't ask for this, ignore this email.`,
      html: emailHtml({
        heading: `Confirm alerts for ${host}`,
        paragraphs: [`HTTP Audit rescans ${host} every day. Confirm and you'll get an email if its security grade drops. It's ${scan.grade} right now.`],
        button: { text: "Confirm alerts", url: links.confirm },
        footer: "If you didn't ask for this, ignore this email and nothing will be sent.",
      }),
    });
  }

  await save(sub);
  await kv([
    ["SADD", hostKey(host), sub.id],
    ["SADD", targetKey(target), sub.id],
    ["SADD", "alert:hosts", host],
  ]);
  return { ok: true, status: sub.confirmed ? "subscribed" : "confirm-email" };
}

export async function confirmSubscription(sub: Subscription): Promise<void> {
  await save({ ...sub, confirmed: true });
}

export function linksFor(sub: Subscription, origin: string) {
  const q = `id=${sub.id}&token=${encodeURIComponent(sub.token)}`;
  return {
    confirm: `${origin}/alerts?action=confirm&${q}`,
    unsubscribe: `${origin}/alerts?action=unsubscribe&${q}`,
    oneClick: `${origin}/api/alerts/unsubscribe?${q}`,
    report: `${origin}/r/${sub.host}`,
  };
}

/** Slack and Discord get their own message format; anything else gets the full JSON event. */
async function postWebhook(sub: Subscription, text: string, data: Record<string, unknown>, origin: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const links = linksFor(sub, origin);
  const host = new URL(sub.target).hostname;
  const full = `${text}\n${links.report}`;
  const body = /(^|\.)slack\.com$/.test(host)
    ? { text: `${full}\n<${links.unsubscribe}|Stop these alerts>` }
    : /(^|\.)discord(app)?\.com$/.test(host)
      ? { content: `${full}\nStop these alerts: <${links.unsubscribe}>` }
      : { text, host: sub.host, report: links.report, unsubscribe: links.unsubscribe, ...data };
  try {
    const res = await safeFetch(sub.target, {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": "httpaudit-alerts (+https://github.com/httpaudit/httpaudit)" },
      body: JSON.stringify(body),
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
    });
    res.body?.cancel().catch(() => {});
    return res.ok ? { ok: true } : { ok: false, error: `HTTP ${res.status}` };
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }
}

export interface Change {
  dropped: boolean;
  newlyFailing: string[];
}

/** Whether a new scan is worse than what the subscriber last saw. */
export function compareToLast(sub: Pick<Subscription, "lastGrade" | "lastScore" | "lastFailing">, scan: Scan): Change {
  const gradeFell = GRADE_ORDER.indexOf(scan.grade) < GRADE_ORDER.indexOf(sub.lastGrade);
  const scoreFell = sub.lastScore - scan.score >= SCORE_DROP;
  const before = new Set(sub.lastFailing);
  return { dropped: gradeFell || scoreFell, newlyFailing: failingTitles(scan).filter((t) => !before.has(t)) };
}

async function notify(sub: Subscription, scan: Scan, change: Change, origin: string): Promise<void> {
  const links = linksFor(sub, origin);
  const headline = `${sub.host}'s security grade dropped from ${sub.lastGrade} to ${scan.grade}`;
  const scoreLine = `Score ${sub.lastScore} → ${scan.score}.`;
  const broke = change.newlyFailing.length ? `Newly failing: ${change.newlyFailing.join(", ")}.` : "";
  if (sub.kind === "webhook") {
    await postWebhook(sub, `⚠️ ${headline}. ${scoreLine} ${broke}`.trim(), {
      event: "grade_dropped",
      previousGrade: sub.lastGrade,
      grade: scan.grade,
      previousScore: sub.lastScore,
      score: scan.score,
      newlyFailing: change.newlyFailing,
    }, origin);
    return;
  }
  await sendEmail({
    to: sub.target,
    subject: `⚠️ ${headline}`,
    text: `${headline}. ${scoreLine}\n${broke}\n\nSee the report and the fix: ${links.report}\n\nStop these alerts: ${links.unsubscribe}`,
    html: emailHtml({
      heading: headline,
      paragraphs: [scoreLine, ...(change.newlyFailing.length ? ["These checks started failing since the last scan:"] : [])],
      list: change.newlyFailing,
      button: { text: "See the report and the fix", url: links.report },
      footer: `You're getting this because you asked for alerts about ${escapeHtml(sub.host)}. <a href="${escapeHtml(links.unsubscribe)}" style="color:#64748b">Stop these alerts</a>.`,
    }),
    unsubscribeUrl: links.oneClick,
  });
}

/**
 * The daily job's work for one site: compare the new scan with what each subscriber last saw, alert on drops,
 * and remember the new state. Unconfirmed email signups older than a week are removed.
 */
export async function processHost(host: string, scan: Scan, origin: string, now = Date.now()): Promise<{ alerted: number; removed: number }> {
  const subs = await subscriptionsFor(host);
  let alerted = 0;
  let removed = 0;
  for (const sub of subs) {
    if (!sub.confirmed) {
      if (now - Date.parse(sub.createdAt) > UNCONFIRMED_DAYS * 86_400_000) {
        await deleteSubscription(sub);
        removed++;
      }
      continue;
    }
    if (scan.error) continue; // A site being briefly down isn't a grade drop.
    const change = compareToLast(sub, scan);
    if (change.dropped) {
      try {
        await notify(sub, scan, change, origin);
        alerted++;
      } catch (error) {
        console.error(`alert for ${host} failed:`, (error as Error).message);
      }
    }
    await save({ ...sub, lastGrade: scan.grade, lastScore: scan.score, lastFailing: failingTitles(scan), lastCheckedAt: scan.checkedAt });
  }
  if (subs.length === removed) await kv1("SREM", "alert:hosts", host);
  return { alerted, removed };
}
