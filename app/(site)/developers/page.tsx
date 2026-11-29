import { CopyButton } from "@/components/CopyButton";
import { siteOrigin } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "API, badge and embed",
  description: "Free JSON API for website security scans, a README badge and an embeddable grade card. No key needed.",
};

function Code({ label, code }: { label: string; code: string }) {
  return (
    <div className="code-block">
      <div className="code-head">
        <span>{label}</span>
        <CopyButton text={code} />
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}

const FIELDS: [string, string][] = [
  ["grade", "A+ to F"],
  ["score", "Points; 100 is the baseline, bonuses can take it above"],
  ["checks[]", "Every check: id, category, title, status (pass, warn, fail, info), score, message, value"],
  ["recommendations[]", "Headers to add or change: name, value, note"],
  ["notes[]", "Fixes that aren't headers (redirects, cookie flags)"],
  ["headers", "Response headers of the final page, lower-cased"],
  ["redirects[]", "Each hop: url, status, location"],
  ["tls", "connected, authorized, protocol, issuer, validTo, daysLeft"],
  ["finalUrl, status", "Where the redirects ended and its HTTP status"],
  ["checkedAt", "When the scan ran (ISO 8601). Results are cached for 10 minutes"],
  ["error", "Present only when the site couldn't be loaded"],
];

export default async function ApiDocs() {
  const origin = await siteOrigin();
  return (
    <article className="prose">
      <p className="eyebrow">Developers</p>
      <h1>API, badge and embed</h1>
      <p className="lead-sm">Free, no key, no sign-up. Please be gentle: limits are per IP address.</p>

      <nav className="toc" aria-label="On this page">
        <a href="#api" className="pill">
          JSON API
        </a>
        <a href="#badge" className="pill">
          README badge
        </a>
        <a href="#embed" className="pill">
          Embed widget
        </a>
        <a href="#limits" className="pill">
          Limits
        </a>
        <a href="#cli" className="pill">
          CLI & CI
        </a>
      </nav>

      <h2 id="api">JSON API</h2>
      <p>
        <code>GET /api/audit?url=&lt;domain&gt;</code> returns the full scan. CORS is open, so you can call it from a browser.
      </p>
      <Code label="curl" code={`curl "${origin}/api/audit?url=example.com"`} />
      <Code
        label="JavaScript"
        code={`const res = await fetch("${origin}/api/audit?url=example.com");
const result = await res.json();
console.log(result.grade, result.score);`}
      />
      <table className="table spec">
        <thead>
          <tr>
            <th scope="col">Parameter</th>
            <th scope="col">Meaning</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>url</code>
            </td>
            <td>A public domain or URL. Only the hostname is used; https://hostname/ is scanned.</td>
          </tr>
          <tr>
            <td>
              <code>fresh=1</code>
            </td>
            <td>Skip the 10-minute cache and scan now (stricter limit).</td>
          </tr>
          <tr>
            <td>
              <code>private=1</code>
            </td>
            <td>Keep this scan out of the public history.</td>
          </tr>
        </tbody>
      </table>
      <h3>Response fields</h3>
      <table className="table spec">
        <tbody>
          {FIELDS.map(([f, d]) => (
            <tr key={f}>
              <td>
                <code>{f}</code>
              </td>
              <td>{d}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small">
        Errors: <code>400</code> for a missing or non-public domain, <code>429</code> when rate limited (with <code>Retry-After</code>). A site that
        can&apos;t be reached returns <code>200</code> with an <code>error</code> field. What each check id means: <Link href="/learn">glossary</Link>.
      </p>

      <h2 id="badge">README badge</h2>
      <p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/badge/github.com" alt="Example badge: security A+" height={20} /> An SVG that shows the current grade, cached for a day.
      </p>
      <Code label="Markdown" code={`[![HTTP Audit](${origin}/badge/yoursite.com)](${origin}/r/yoursite.com)`} />
      <Code label="HTML" code={`<a href="${origin}/r/yoursite.com"><img src="${origin}/badge/yoursite.com" alt="HTTP Audit security grade"></a>`} />

      <h2 id="embed">Embed widget</h2>
      <p>A live grade card for a trust or security page. It links to the full report.</p>
      <div className="embed-preview">
        <iframe src="/embed/github.com" title="Example: HTTP Audit grade card for github.com" width="380" height="150" loading="lazy" />
      </div>
      <Code label="Script tag (recommended)" code={`<script src="${origin}/embed.js" data-host="yoursite.com" async></script>`} />
      <Code
        label="Iframe"
        code={`<iframe src="${origin}/embed/yoursite.com" title="Security grade" width="380" height="150" style="border:0;max-width:100%" loading="lazy"></iframe>`}
      />
      <p className="small">
        Themes: <code>data-theme=&quot;light&quot;</code> or <code>&quot;dark&quot;</code> on the script, <code>?theme=</code> on the iframe. By default
        it follows the visitor&apos;s system setting.
      </p>

      <h2 id="limits">Limits</h2>
      <table className="table spec">
        <thead>
          <tr>
            <th scope="col">Endpoint</th>
            <th scope="col">Per IP, per minute</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>/api/audit</code>
            </td>
            <td>10 (3 with fresh=1)</td>
          </tr>
          <tr>
            <td>
              <code>/badge</code>, <code>/embed</code>
            </td>
            <td>60</td>
          </tr>
        </tbody>
      </table>
      <p className="small">
        Only public domains on ports 80 and 443 can be scanned. Need more, or scanning internal sites? Run the <a href="https://www.npmjs.com/package/httpaudit">CLI</a> or{" "}
        <code>import {"{ audit }"} from &quot;httpaudit&quot;</code> yourself; it has no limits.
      </p>

      <h2 id="cli">CLI & CI</h2>
      <Code label="Terminal" code="npx httpaudit yoursite.com --fix nextjs --fail-under B" />
      <p>
        For CI, the <a href="https://github.com/marketplace/actions/http-audit">GitHub Action</a> fails builds on low grades or regressions, comments on pull
        requests and uploads SARIF. Full options are in the <a href="https://github.com/httpaudit/httpaudit#readme">README</a>.
      </p>
    </article>
  );
}
