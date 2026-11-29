import { getSubscription } from "@/lib/alerts";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Alerts", robots: { index: false } };

type Props = { searchParams: Promise<{ action?: string; status?: string; id?: string; token?: string; host?: string }> };

/**
 * Confirm and unsubscribe pages. Links in emails land here and show a button, which POSTs to the API:
 * mail scanners follow links, so a plain GET mustn't change anything.
 */
export default async function AlertsPage({ searchParams }: Props) {
  const q = await searchParams;

  if (q.status) {
    const host = q.host && /^[a-z0-9.-]+$/.test(q.host) ? q.host : undefined;
    const messages: Record<string, [string, string]> = {
      confirmed: ["Alerts are on", host ? `We'll email you if ${host}'s security grade drops. We rescan it every day.` : "We'll email you if the grade drops."],
      unsubscribed: ["You're unsubscribed", host ? `You won't get any more alerts about ${host}.` : "You won't get any more alerts."],
      invalid: ["That link doesn't work", "It may have been used already, or the alert was removed."],
    };
    const [title, text] = messages[q.status] ?? messages.invalid!;
    return (
      <section className="result-empty">
        <h1>{title}</h1>
        <p>{text}</p>
        <p>{host ? <Link href={`/r/${host}`}>See the report for {host}</Link> : <Link href="/">Scan a site</Link>}</p>
      </section>
    );
  }

  const sub = q.id && q.token ? await getSubscription(q.id, q.token) : undefined;
  if (!sub || (q.action !== "confirm" && q.action !== "unsubscribe")) {
    return (
      <section className="result-empty">
        <h1>That link doesn&apos;t work</h1>
        <p>It may have been used already, or the alert was removed.</p>
        <p>
          <Link href="/">Scan a site</Link>
        </p>
      </section>
    );
  }

  const confirm = q.action === "confirm";
  const action = `/api/alerts/${confirm ? "confirm" : "unsubscribe"}?id=${encodeURIComponent(sub.id)}&token=${encodeURIComponent(sub.token)}`;
  return (
    <section className="result-empty">
      <h1>{confirm ? `Turn on alerts for ${sub.host}?` : `Stop alerts for ${sub.host}?`}</h1>
      <p>
        {confirm
          ? `We'll rescan ${sub.host} every day and email ${sub.kind === "email" ? sub.target : "you"} if its security grade drops.`
          : `${sub.kind === "email" ? sub.target : "This webhook"} won't get any more alerts about ${sub.host}.`}
      </p>
      <form method="post" action={action}>
        <button type="submit" className="btn">
          {confirm ? "Turn on alerts" : "Unsubscribe"}
        </button>
      </form>
    </section>
  );
}
