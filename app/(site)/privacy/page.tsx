import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What HTTP Audit stores (very little), for how long, and who processes it. No cookies, no analytics.",
};

const UPDATED = "2026-11-29";

export default function PrivacyPage() {
  return (
    <article className="prose">
      <p className="eyebrow">Privacy</p>
      <h1>What we store, and what we don&apos;t</h1>
      <p className="lead-sm">
        Short version: no accounts, no cookies, no analytics, no ads. We keep scan results and, if you ask for alerts, the address to send them to. Last
        updated {UPDATED}.
      </p>

      <h2>Things we don&apos;t do</h2>
      <ul>
        <li>No cookies of any kind, and no browser storage.</li>
        <li>No analytics, tracking pixels, fingerprinting or third-party scripts. Every script on this site comes from this site.</li>
        <li>No selling or sharing of data.</li>
      </ul>

      <h2>When you scan a site</h2>
      <table className="table spec">
        <thead>
          <tr>
            <th scope="col">What</th>
            <th scope="col">Why</th>
            <th scope="col">How long</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>The full result (the scanned site&apos;s public headers, cookie names and flags, redirects, certificate details)</td>
            <td>So repeat views don&apos;t rescan the site</td>
            <td>10 minutes</td>
          </tr>
          <tr>
            <td>Domain, grade, score, pass/fail counts and time</td>
            <td>
              <Link href="/history">Public scan history</Link>, the leaderboard and each site&apos;s trend chart
            </td>
            <td>Latest 500 sites; last 50 scans per site</td>
          </tr>
        </tbody>
      </table>
      <p>
        Untick <strong>Show in public scan history</strong> (or add <code>private=1</code> to API calls) and the scan isn&apos;t added to the history.
        Sites that can&apos;t be reached are never listed. Scans are tied to the domain, not to you: we don&apos;t record who ran them.
      </p>

      <h2>When you sign up for alerts</h2>
      <p>
        We store your email address or webhook URL, the domain you&apos;re watching and its last grade, score and failing checks (to tell what changed).
        It&apos;s deleted as soon as you unsubscribe, using the link in every alert. Email sign-ups that are never confirmed are deleted after 7 days.
        We only ever send you the confirmation and the alerts you asked for.
      </p>

      <h2>IP addresses</h2>
      <p>
        Your IP address is used to rate-limit requests. It&apos;s held in memory for up to a minute and never written to storage. Our hosting provider
        keeps standard request logs for operating and securing the service (see their policy below).
      </p>

      <h2>The sites you scan</h2>
      <p>
        Scanning sends a few ordinary requests to the site from our servers, identified as <code>httpaudit</code>, and two TLS handshakes (one
        offering only old TLS versions, to see whether they&apos;re still accepted). Site owners see these in their logs like any other visit. We
        also look up the domain&apos;s public DNS records, check it on{" "}
        <a href="https://hstspreload.org/" target="_blank" rel="noopener noreferrer">
          hstspreload.org
        </a>
        , and ask Cloudflare&apos;s public DNS-over-HTTPS resolver (1.1.1.1) whether its DNS is signed (DNSSEC).
      </p>

      <h2>Service providers</h2>
      <ul>
        <li>
          <strong>Vercel</strong> hosts the site (
          <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">
            privacy policy
          </a>
          ).
        </li>
        <li>
          <strong>Upstash</strong> stores scan results, history and alert sign-ups (
          <a href="https://upstash.com/trust/privacy.pdf" target="_blank" rel="noopener noreferrer">
            privacy policy
          </a>
          ).
        </li>
        <li>
          <strong>Resend</strong> delivers alert emails (
          <a href="https://resend.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">
            privacy policy
          </a>
          ).
        </li>
      </ul>

      <h2>Removing a site from the history</h2>
      <p>
        If you own a domain and want it taken out of the public history, <a href="https://github.com/httpaudit/httpaudit.com/issues">open an issue</a> and
        we&apos;ll remove it.
      </p>

      <h2>Open source</h2>
      <p>
        Everything above can be checked in the <a href="https://github.com/httpaudit/httpaudit.com">source code</a>. If this page and the code ever
        disagree, that&apos;s a bug: please report it.
      </p>
    </article>
  );
}
