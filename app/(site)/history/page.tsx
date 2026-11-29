import { GradeChip } from "@/components/Grade";
import { recentScans, topScans, totalScans } from "@/lib/store";
import { timeAgo } from "@/lib/time";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Scan history",
  description: "Recent public HTTP Audit scans and the best-scoring sites: security headers, CSP, HSTS, cookies, CORS and TLS grades.",
};

type Props = { searchParams: Promise<{ sort?: string }> };

export default async function HistoryPage({ searchParams }: Props) {
  const top = (await searchParams).sort === "top";
  const [scans, total] = await Promise.all([top ? topScans(100) : recentScans(100), totalScans()]);
  const now = Date.now();
  return (
    <>
      <section className="page-head">
        <h1>Scan history</h1>
        <p className="lead-sm">
          {total > 0 ? `${total.toLocaleString("en-US")} scans so far. ` : ""}Each site appears once, with its latest result.
        </p>
        <div className="seg" role="tablist" aria-label="Sort">
          <Link href="/history" role="tab" aria-selected={!top}>
            Most recent
          </Link>
          <Link href="/history?sort=top" role="tab" aria-selected={top}>
            Top scores
          </Link>
        </div>
      </section>

      {scans.length === 0 ? (
        <p className="empty">
          Nothing here yet. <Link href="/">Scan a site</Link> to start the history.
        </p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                {top && <th scope="col">#</th>}
                <th scope="col">Site</th>
                <th scope="col">Grade</th>
                <th scope="col" className="num">
                  Score
                </th>
                <th scope="col" className="hide-sm">
                  Checks
                </th>
                <th scope="col" className="num">
                  Scanned
                </th>
              </tr>
            </thead>
            <tbody>
              {scans.map((s, i) => (
                <tr key={s.host}>
                  {top && <td className="rank">{i + 1}</td>}
                  <td className="host-cell">
                    <Link href={`/r/${s.host}`}>{s.host}</Link>
                  </td>
                  <td>
                    <GradeChip grade={s.grade} />
                  </td>
                  <td className="num">{s.score}</td>
                  <td className="hide-sm counts">
                    <span className="c-pass">{s.pass} passed</span>
                    {s.fail > 0 && <span className="c-fail">{s.fail} failed</span>}
                    {s.warn > 0 && <span className="c-warn">{s.warn} warnings</span>}
                  </td>
                  <td className="num muted">
                    <time dateTime={s.at}>{timeAgo(s.at, now)}</time>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
