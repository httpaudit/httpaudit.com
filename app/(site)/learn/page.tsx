import { GLOSSARY, SCORING_LINK } from "@/lib/glossary";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Website security terms explained",
  description:
    "Plain-English explanations of HSTS, Content-Security-Policy, X-Frame-Options, Referrer-Policy, CORS, cookie flags, TLS and more, with links to MDN and OWASP.",
};

const GROUPS: [string, string[]][] = [
  ["HTTPS & redirects", ["https", "http-redirect", "redirect-chain"]],
  ["Security headers", ["hsts", "csp", "xfo", "xcto", "referrer", "coop", "corp", "coep", "permissions", "deprecated-headers"]],
  ["Cookies", ["cookies", "cookies-secure", "cookies-httponly", "cookies-samesite", "cookies-samesite-none", "cookies-prefix"]],
  ["CORS & page content", ["cors", "mixed-content", "sri"]],
  ["TLS & disclosure", ["tls", "tls-protocol", "tls-legacy", "tls-key", "security-txt", "disclosure"]],
  ["DNS & email", ["caa", "dnssec", "spf", "dmarc", "mta-sts", "ipv6"]],
];

export default function LearnPage() {
  return (
    <>
      <section className="page-head">
        <p className="eyebrow">Glossary</p>
        <h1>Website security terms, explained</h1>
        <p className="lead-sm">
          What each check means, the attack it stops, and where to read more. Grades follow the same approach as{" "}
          <a href={SCORING_LINK.url} target="_blank" rel="noopener noreferrer">
            {SCORING_LINK.label}
          </a>
          .
        </p>
        <nav className="toc" aria-label="Terms">
          {GROUPS.flatMap(([, ids]) => ids).map((id) => (
            <a key={id} href={`#${id}`} className="pill">
              {GLOSSARY[id]!.term.replace(/ \(.*\)$/, "")}
            </a>
          ))}
        </nav>
      </section>

      {GROUPS.map(([group, ids]) => (
        <section key={group}>
          <h2 className="section-title">{group}</h2>
          <div className="terms">
            {ids.map((id) => {
              const t = GLOSSARY[id]!;
              return (
                <article key={id} id={id} className="card term">
                  <h3>{t.term}</h3>
                  <p>{t.what}</p>
                  <p>
                    <strong>Why it matters:</strong> {t.why}
                  </p>
                  <p className="learn-links">
                    {t.links.map((l) => (
                      <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer">
                        {l.label} ↗
                      </a>
                    ))}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      ))}

      <section className="result-empty">
        <h2>See how your site does</h2>
        <p>
          <Link href="/" className="btn">
            Scan a site
          </Link>
        </p>
      </section>
    </>
  );
}
