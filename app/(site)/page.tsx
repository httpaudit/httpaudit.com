import { AuditForm } from "@/components/AuditForm";
import { CopyButton } from "@/components/CopyButton";
import { ScanList } from "@/components/ScanList";
import { recentScans, topScans, totalScans } from "@/lib/store";
import Link from "next/link";

const EXAMPLES = ["github.com", "vercel.com", "stripe.com", "example.com"];

const AREAS = [
  ["HTTPS & redirects", "HTTPS, the http:// → https:// upgrade, redirect chains and loops", "M4 12h12m0 0-4-4m4 4-4 4M20 5v14"],
  ["Security headers", "HSTS, clickjacking, nosniff, Referrer-Policy, COOP, CORP, COEP, Permissions-Policy and deprecated headers", "M12 3 5 6v5c0 4.5 3 8.3 7 9.5 4-1.2 7-5 7-9.5V6l-7-3Z"],
  ["Content-Security-Policy", "Header and meta policies: unsafe-inline, wildcards, http: sources, CDN bypasses, reused nonces", "M8 9l-4 3 4 3m8-6 4 3-4 3M14 5l-4 14"],
  ["Cookies", "Secure, HttpOnly, SameSite and the __Host- and __Secure- prefix rules", "M12 3a9 9 0 1 0 9 9 4 4 0 0 1-4-4 4 4 0 0 1-5-5ZM8.5 11h.01M15 15.5h.01M10 16h.01"],
  ["CORS", "Whether your site echoes back any Origin it's sent, with or without credentials", "M7 7h10v10H7zM3 12h4m10 0h4M12 3v4m0 10v4"],
  ["TLS", "Certificate trust and expiry, key strength, TLS 1.3, and whether retired TLS 1.0/1.1 are still accepted", "M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z"],
  ["DNS & email", "CAA, DNSSEC, SPF, DMARC and MTA-STS, so nobody can spoof your domain or get a certificate for it", "M4 6h16v12H4zM4 7l8 6 8-6"],
  ["Page content", "Mixed content, forms that post to http://, and third-party scripts without integrity hashes", "M6 3h9l3 3v15H6zM9 10h6M9 14h6M9 18h3"],
] as const;

const ACTION = `- uses: httpaudit/httpaudit@v1
  with:
    url: https://yoursite.com
    fail-under: B`;

export default async function Home() {
  const [recent, top, total] = await Promise.all([recentScans(8), topScans(8), totalScans()]);
  return (
    <>
      <section className="hero" id="scan">
        <p className="eyebrow">Free · open source · no sign-up</p>
        <h1>
          How secure is <span className="hl">your website</span>?
        </h1>
        <p className="lead">
          One scan checks HTTPS, security headers, CSP, cookies, CORS, TLS and DNS, grades the site A+ to F, and gives you the exact config that fixes it.
        </p>
        <AuditForm />
        <p className="examples">
          Try{" "}
          {EXAMPLES.map((e) => (
            <Link key={e} href={`/r/${e}`} className="pill">
              {e}
            </Link>
          ))}
        </p>
        {total > 0 && (
          <p className="stat">
            <strong>{total.toLocaleString("en-US")}</strong> scans run so far
          </p>
        )}
      </section>

      <section className="boards">
        <div className="panel">
          <div className="panel-head">
            <h2>Recent scans</h2>
            <Link href="/history">See all →</Link>
          </div>
          <ScanList scans={recent} empty="No scans yet. Be the first." />
        </div>
        <div className="panel">
          <div className="panel-head">
            <h2>Top scores</h2>
            <Link href="/history?sort=top">Leaderboard →</Link>
          </div>
          <ScanList scans={top} empty="Scan a site to start the leaderboard." show="score" />
        </div>
      </section>

      <section>
        <h2 className="section-title">What gets checked</h2>
        <div className="grid grid-even">
          {AREAS.map(([title, text, icon]) => (
            <div key={title} className="card">
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" className="card-icon">
                <path d={icon} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="section-title">Same checks, everywhere you ship</h2>
        <div className="split">
          <div>
            <h3>Terminal</h3>
            <div className="code-block">
              <div className="code-head">
                <span>No install, no account</span>
                <CopyButton text="npx httpaudit yoursite.com --fix nextjs" />
              </div>
              <pre>
                <code>npx httpaudit yoursite.com --fix nextjs</code>
              </pre>
            </div>
          </div>
          <div>
            <h3>GitHub Actions</h3>
            <div className="code-block">
              <div className="code-head">
                <span>Fails the build below B</span>
                <CopyButton text={ACTION} />
              </div>
              <pre>
                <code>{ACTION}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      <section className="faq">
        <h2 className="section-title">Questions</h2>
        <details>
          <summary>Is it safe to scan any site?</summary>
          <p>
            Yes. HTTP Audit makes a few ordinary requests: the page, its http:// version, <code>/.well-known/security.txt</code>, one request with a test
            Origin header, and a TLS handshake. It doesn&apos;t probe for vulnerabilities or send attack payloads.
          </p>
        </details>
        <details>
          <summary>How is the grade worked out?</summary>
          <p>
            Every site starts at 100. Problems take points away and good practices add a few back, with the same bands and similar weights to
            Mozilla&apos;s HTTP Observatory.
          </p>
        </details>
        <details>
          <summary>What goes into the public history?</summary>
          <p>
            The domain, grade, score, pass/fail counts and the time of the scan. Nothing else. Untick &ldquo;Show in public scan history&rdquo; to keep a
            scan out of it, and sites that can&apos;t be reached are never listed.
          </p>
        </details>
        <details>
          <summary>I fixed my headers. Why is the result the same?</summary>
          <p>Results are cached for 10 minutes. Use &ldquo;Scan again&rdquo; on the report to skip the cache.</p>
        </details>
      </section>
    </>
  );
}
