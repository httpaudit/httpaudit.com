import { AlertForm } from "@/components/AlertForm";
import { AuditForm } from "@/components/AuditForm";
import { VerifyFix } from "@/components/VerifyFix";
import { emailEnabled } from "@/lib/email";
import { termFor } from "@/lib/glossary";
import { CopyButton } from "@/components/CopyButton";
import { FixTabs, type Fix } from "@/components/FixTabs";
import { GradeChip, ScoreRing } from "@/components/Grade";
import { HistoryChart } from "@/components/HistoryChart";
import { normalizeHost } from "@/lib/host";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { runAudit } from "@/lib/run-audit";
import { siteOrigin } from "@/lib/site";
import { hostHistory, recordScan } from "@/lib/store";
import { timeAgo } from "@/lib/time";
import { renderFix, STACKS, type Category, type Check, type Status } from "httpaudit";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";

export const maxDuration = 60;

type Props = { params: Promise<{ host: string }>; searchParams: Promise<{ fresh?: string; private?: string }> };

const STACK_LABEL: Record<(typeof STACKS)[number], string> = {
  nextjs: "Next.js (next.config.js)",
  vercel: "Vercel (vercel.json)",
  netlify: "Netlify (_headers)",
  nginx: "Nginx (server block)",
  apache: "Apache (.htaccess)",
  express: "Express",
};

const CATEGORY_LABEL: Record<Category, string> = {
  transport: "HTTPS & redirects",
  headers: "Security headers",
  csp: "Content-Security-Policy",
  cookies: "Cookies",
  cors: "CORS",
  content: "Page content",
  tls: "TLS",
  disclosure: "Disclosure",
  dns: "DNS & email",
};

const STATUS_ICON: Record<Status, string> = { pass: "✓", fail: "✕", warn: "!", info: "i" };
const STATUS_LABEL: Record<Status, string> = { pass: "Passed", fail: "Failed", warn: "Warning", info: "Info" };
const ORDER: Status[] = ["fail", "warn", "pass", "info"];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const host = normalizeHost((await params).host);
  if (!host) return { title: "Not a valid domain" };
  return {
    title: `${host} security report`,
    description: `Security headers, CSP, HSTS, cookies, CORS and TLS for ${host}, graded A+ to F, with config to fix what's missing.`,
    robots: { index: false },
  };
}

function points(score: number): string {
  return score > 0 ? `+${score}` : score < 0 ? `${score}` : "";
}

function CheckRow({ check }: { check: Check }) {
  const { id, term } = termFor(check.id, check.category);
  return (
    <li className={`check s-${check.status}`}>
      <span className="icon" role="img" aria-label={STATUS_LABEL[check.status]} title={STATUS_LABEL[check.status]}>
        {STATUS_ICON[check.status]}
      </span>
      <div className="check-body">
        <div className="check-title">
          <strong>{check.title}</strong>
          {check.score !== 0 && <span className={check.score > 0 ? "pts plus" : "pts minus"}>{points(check.score)}</span>}
        </div>
        <p>{check.message}</p>
        {check.value && <code className="value">{check.value}</code>}
        <details className="learn">
          <summary>
            <span className="info-i" aria-hidden="true">
              i
            </span>
            About {term.term.replace(/ \(.*\)$/, "")}
          </summary>
          <div className="learn-body">
            <p>{term.what}</p>
            <p>
              <strong>Why it matters:</strong> {term.why}
            </p>
            <p className="learn-links">
              {term.links.map((l) => (
                <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer">
                  {l.label} ↗
                </a>
              ))}
              <Link href={`/learn#${id}`}>All terms</Link>
            </p>
          </div>
        </details>
      </div>
    </li>
  );
}

/** The worst status in a group decides its colour on the overview. */
function worst(checks: Check[]): Status {
  return ORDER.find((s) => checks.some((c) => c.status === s)) ?? "info";
}

export default async function ResultPage({ params, searchParams }: Props) {
  const host = normalizeHost((await params).host);
  if (!host) notFound();
  const query = await searchParams;
  const fresh = query.fresh === "1";
  const listed = query.private !== "1";
  const again = `/r/${host}?fresh=1${listed ? "" : "&private=1"}`;

  const ip = clientIp(await headers());
  const limit = fresh ? rateLimit(`fresh:${ip}`, 3) : rateLimit(`page:${ip}`, 20);
  if (!limit.ok) {
    return (
      <section className="result-empty">
        <h1>Slow down a little</h1>
        <p>
          You&apos;ve run a lot of scans in the last minute. Try again in {limit.retryAfter} seconds, or run them locally with <code>npx httpaudit {host}</code>.
        </p>
      </section>
    );
  }

  const result = await runAudit(host, fresh);
  if (listed) await recordScan(host, result);
  const [origin, history] = await Promise.all([siteOrigin(), hostHistory(host)]);

  if (result.error) {
    return (
      <>
        <AuditForm initial={host} compact />
        <section className="result-empty">
          <div className="big-icon s-fail" aria-hidden="true">
            ✕
          </div>
          <h1>Couldn&apos;t scan {host}</h1>
          <p>{result.error.replace(/^Couldn't load [^:]+:\/\/[^:]+: ?/, "")}</p>
          <p>
            The site has to be reachable over the public internet on port 80 or 443. <Link href={again}>Try again</Link>
          </p>
        </section>
      </>
    );
  }

  const counts = { pass: 0, fail: 0, warn: 0, info: 0 } as Record<Status, number>;
  for (const c of result.checks) counts[c.status]++;
  const groups = new Map<Category, Check[]>();
  for (const c of result.checks) groups.set(c.category, [...(groups.get(c.category) ?? []), c]);
  const fixes: Fix[] = result.recommendations.length
    ? STACKS.map((stack) => ({ stack, label: STACK_LABEL[stack], code: renderFix(stack, result.recommendations) }))
    : [];
  const badgeMd = `[![HTTP Audit](${origin}/badge/${host})](${origin}/r/${host})`;
  const reportUrl = `${origin}/r/${host}`;
  const embedScript = `<script src="${origin}/embed.js" data-host="${host}" async></script>`;
  const embedIframe = `<iframe src="${origin}/embed/${host}" title="Security grade for ${host}" width="380" height="150" style="border:0;max-width:100%" loading="lazy"></iframe>`;
  const before = { grade: result.grade, score: result.score, checks: result.checks.map(({ id, title, status }) => ({ id, title, status })) };
  const previous = history.find((h) => h.at !== result.checkedAt);
  const delta = previous ? result.score - previous.score : 0;

  return (
    <>
      <AuditForm initial={host} compact />

      <section className="summary">
        <ScoreRing grade={result.grade} score={result.score} />
        <div className="summary-text">
          <p className="eyebrow">Security report</p>
          <h1>{host}</h1>
          <div className="stat-pills">
            <span className="sp s-pass">{counts.pass} passed</span>
            <span className="sp s-fail">{counts.fail} failed</span>
            <span className="sp s-warn">{counts.warn} warnings</span>
            {previous && delta !== 0 && (
              <span className={delta > 0 ? "sp s-pass" : "sp s-fail"}>
                {delta > 0 ? "▲" : "▼"} {Math.abs(delta)} since {timeAgo(previous.at)}
              </span>
            )}
          </div>
          <p className="meta">
            {result.finalUrl !== result.url && (
              <>
                Ended at <code>{result.finalUrl}</code> ·{" "}
              </>
            )}
            Scanned <time dateTime={result.checkedAt}>{timeAgo(result.checkedAt)}</time>
            {!listed && " · not listed publicly"}
          </p>
          <div className="actions">
            <Link href={again} prefetch={false} className="btn">
              Scan again
            </Link>
            <CopyButton text={reportUrl} label="Copy link" />
          </div>
        </div>
      </section>

      <nav className="overview" aria-label="Results by area">
        {[...groups].map(([category, checks]) => {
          const passed = checks.filter((c) => c.status === "pass").length;
          return (
            <a key={category} href={`#${category}`} className={`ov s-${worst(checks)}`}>
              <span className="icon" aria-hidden="true">
                {STATUS_ICON[worst(checks)]}
              </span>
              <span className="ov-text">
                <span className="ov-title">{CATEGORY_LABEL[category]}</span>
                <span className="ov-sub">
                  {passed}/{checks.filter((c) => c.status !== "info").length} passed
                  {checks.some((c) => c.status === "info") && ` · ${checks.filter((c) => c.status === "info").length} optional`}
                </span>
              </span>
            </a>
          );
        })}
      </nav>

      {fixes.length > 0 && (
        <section className="panel fix-panel">
          <h2>Fix it</h2>
          <p>
            Paste this into your config to add or correct{" "}
            {result.recommendations.length === 1 ? "the missing header" : `${result.recommendations.length} headers`}.
          </p>
          <FixTabs fixes={fixes} />
          <p className="small">
            The suggested Content-Security-Policy is report-only, so it logs what it would block without breaking anything. Once the browser console is
            clean, rename it to <code>Content-Security-Policy</code>.
          </p>
          {result.notes.length > 0 && (
            <>
              <h3>Also fix</h3>
              <ul className="notes">
                {result.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </>
          )}
          <VerifyFix host={host} listed={listed} before={before} />
        </section>
      )}

      {fixes.length === 0 && (counts.fail > 0 || counts.warn > 0) && (
        <section className="panel fix-panel">
          <h2>Fixed something?</h2>
          <VerifyFix host={host} listed={listed} before={before} />
        </section>
      )}

      <section>
        <h2 className="section-title">Every check</h2>
        {[...groups].map(([category, checks]) => (
          <div key={category} id={category} className="group">
            <h3>
              {CATEGORY_LABEL[category]}
              {category === "dns" && (
                <span className="not-graded" title="Reported for completeness. These don't change the grade, which stays comparable with Mozilla's Observatory.">
                  not graded
                </span>
              )}
            </h3>
            <ul className="checks">
              {[...checks]
                .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status))
                .map((c) => (
                  <CheckRow key={c.id} check={c} />
                ))}
            </ul>
          </div>
        ))}
      </section>

      {result.redirects.length > 1 && (
        <section>
          <h2 className="section-title">Redirects</h2>
          <ol className="hops">
            {result.redirects.map((h, i) => (
              <li key={i}>
                <span className="hop-status">{h.status}</span> <code>{h.url}</code>
              </li>
            ))}
          </ol>
        </section>
      )}

      {history.length > 0 && (
        <section>
          <h2 className="section-title">History</h2>
          <div className="panel">
            {history.length > 1 ? <HistoryChart scans={history} /> : <p className="empty">This is the first recorded scan. Scan again later to see a trend.</p>}
            <ul className="scan-list history-list">
              {history.slice(0, 10).map((h) => (
                <li key={h.at}>
                  <span className="row">
                    <GradeChip grade={h.grade} />
                    <span className="scan-host">
                      {h.score} pts · {h.pass} passed{h.fail ? `, ${h.fail} failed` : ""}
                    </span>
                    <span className="scan-meta">
                      <time dateTime={h.at}>{timeAgo(h.at)}</time>
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="panel alert-panel" id="alerts">
        <div className="alert-intro">
          <h2>Get told when it slips</h2>
          <p>
            We rescan {host} every day. If its grade drops (say, a deploy removes a header), you get an email or a Slack or Discord message listing what
            broke.
          </p>
        </div>
        <AlertForm host={host} emailEnabled={emailEnabled} />
      </section>

      <section>
        <h2 className="section-title">Show it off</h2>
        <p className="lead-sm">Put a live security grade on your trust or security page. It links to this report and updates daily.</p>
        <div className="embed-grid">
          <div className="embed-preview">
            <iframe src={`/embed/${host}`} title={`HTTP Audit security grade for ${host}`} width="380" height="150" loading="lazy" />
          </div>
          <div className="embed-codes">
            <div className="code-block">
              <div className="code-head">
                <span>Script tag</span>
                <CopyButton text={embedScript} />
              </div>
              <pre>
                <code>{embedScript}</code>
              </pre>
            </div>
            <div className="code-block">
              <div className="code-head">
                <span>Or an iframe</span>
                <CopyButton text={embedIframe} />
              </div>
              <pre>
                <code>{embedIframe}</code>
              </pre>
            </div>
            <p className="small">
              Add <code>data-theme=&quot;dark&quot;</code> (or <code>?theme=dark</code> on the iframe) to force a theme; by default it follows the
              visitor&apos;s.
            </p>
          </div>
        </div>
      </section>

      <section className="split">
        <div>
          <h2 className="section-title">Add a badge</h2>
          <p>Show the grade in your README. It updates about once a day.</p>
          <div className="badge-row">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/badge/${host}`} alt={`HTTP Audit grade for ${host}`} height={20} />
          </div>
          <div className="code-block">
            <div className="code-head">
              <span>Markdown</span>
              <CopyButton text={badgeMd} />
            </div>
            <pre>
              <code>{badgeMd}</code>
            </pre>
          </div>
        </div>
        <div>
          <h2 className="section-title">Keep it this way</h2>
          <p>Fail CI when the grade drops, using the same checks:</p>
          <div className="code-block">
            <div className="code-head">
              <span>Terminal</span>
              <CopyButton text={`npx httpaudit ${host} --fail-under B`} />
            </div>
            <pre>
              <code>npx httpaudit {host} --fail-under B</code>
            </pre>
          </div>
          <p className="small">
            Or use the <a href="https://github.com/httpaudit/httpaudit#github-action">GitHub Action</a>, which comments on pull requests and fails when
            security regresses.
          </p>
        </div>
      </section>
    </>
  );
}
