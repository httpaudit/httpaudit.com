import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About",
  description: "HTTP Audit checks a website's HTTPS, security headers, CSP, cookies, CORS and TLS in one scan, and gives you the config to fix it. Free and open source.",
};

const REPLACES = [
  ["Mozilla HTTP Observatory", "all 12 Observatory tests, with the same scoring"],
  ["securityheaders.com", "every security header, including deprecated ones"],
  ["Google's CSP Evaluator", "Content-Security-Policy weaknesses and bypasses"],
  ["SSL Labs", "certificate, key strength and TLS versions"],
  ["internet.nl", "DNS and email security: CAA, DNSSEC, SPF, DMARC, MTA-STS"],
  ["httpstatus.io", "redirect chains"],
] as const;

export default function AboutPage() {
  return (
    <article className="prose">
      <p className="eyebrow">About</p>
      <h1>One scan instead of six tabs</h1>
      <p className="lead-sm">
        Checking a site&apos;s security used to mean opening six tools, each covering one piece, none telling you what to actually change.
        HTTP Audit does it in one scan and ends with config you can paste.
      </p>

      <h2>What it does</h2>
      <p>For any public website, HTTP Audit checks:</p>
      <ul className="tick-list">
        {REPLACES.map(([tool, what]) => (
          <li key={tool}>
            <strong>{what}</strong> <span className="muted">(what you&apos;d use {tool} for)</span>
          </li>
        ))}
        <li>
          <strong>cookies and CORS</strong> <span className="muted">(Secure, HttpOnly, SameSite, prefixes, and whether any Origin is echoed back)</span>
        </li>
      </ul>
      <p>
        It grades the site from A+ to F, explains each finding in plain English (<Link href="/learn">see the glossary</Link>), and prints the fix for
        Next.js, Vercel, Netlify, Nginx, Apache or Express.
      </p>

      <h2>Not just a website</h2>
      <p>The same checks run wherever you work, from the same open-source package:</p>
      <div className="cards-3">
        <a className="card link-card" href="https://www.npmjs.com/package/httpaudit">
          <h3>CLI</h3>
          <p>
            <code>npx httpaudit yoursite.com</code>. No install, no account.
          </p>
        </a>
        <a className="card link-card" href="https://github.com/marketplace/actions/http-audit">
          <h3>GitHub Action</h3>
          <p>Fails the build when the grade drops, comments on pull requests, reports to the Security tab.</p>
        </a>
        <Link className="card link-card" href="/developers">
          <h3>API, badge & embed</h3>
          <p>JSON results, a README badge and a grade card for your trust page.</p>
        </Link>
      </div>

      <h2>Principles</h2>
      <ul>
        <li>
          <strong>Safe to point at any site.</strong> A handful of ordinary requests: the page, its http:// version, security.txt, one CORS probe and a TLS
          handshake. No vulnerability probing, no attack payloads.
        </li>
        <li>
          <strong>No account, no tracking.</strong> No cookies, no analytics. What little is stored is listed on the <Link href="/privacy">privacy page</Link>.
        </li>
        <li>
          <strong>Fixes, not just findings.</strong> Every failed header comes with config for your stack and a way to check the fix worked.
        </li>
        <li>
          <strong>Open source.</strong> MIT licensed. Read the checks, run them yourself, or send a pull request.
        </li>
      </ul>

      <h2>How grading works</h2>
      <p>
        Every site starts at 100. Problems take points away and good practices add a few back. The bands and weights follow{" "}
        <a href="https://developer.mozilla.org/en-US/observatory/docs/tests_and_scoring" target="_blank" rel="noopener noreferrer">
          Mozilla&apos;s HTTP Observatory
        </a>
        , including its rule that bonuses only count once a site already scores 90. In our tests, 7 of 8 well-known sites got the same grade and score.
        DNS and email checks are reported but never change the grade. Explanations draw on{" "}
        <a href="https://developer.mozilla.org/" target="_blank" rel="noopener noreferrer">
          MDN
        </a>{" "}
        and the{" "}
        <a href="https://cheatsheetseries.owasp.org/" target="_blank" rel="noopener noreferrer">
          OWASP cheat sheets
        </a>
        .
      </p>

      <h2>Who&apos;s behind it</h2>
      <div className="card author">
        <p>
          Hi, I&apos;m CK, a technology leader with 15+ years of building and shipping web platforms. I kept running the same five checks on every
          launch and wanted one tool that also told me what to change. HTTP Audit is that tool, open-sourced.
        </p>
        <p className="learn-links">
          <a href="https://github.com/ckgiri">GitHub: @ckgiri</a>
          <a href="https://github.com/httpaudit/httpaudit/issues">Report a bug or ask for a check</a>
        </p>
      </div>

      <h2>Source code</h2>
      <ul>
        <li>
          <a href="https://github.com/httpaudit/httpaudit">httpaudit/httpaudit</a>: the checks, CLI and GitHub Action
        </li>
        <li>
          <a href="https://github.com/httpaudit/httpaudit.com">httpaudit/httpaudit.com</a>: this website
        </li>
      </ul>
    </article>
  );
}
