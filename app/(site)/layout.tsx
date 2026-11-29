import Link from "next/link";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="top">
        <div className="wrap top-inner">
          <Link href="/" className="logo">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3Z" fill="currentColor" />
              <path d="m8.5 12 2.5 2.5 4.5-5" fill="none" stroke="var(--bg)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            HTTP Audit
          </Link>
          <nav>
            <Link href="/#scan" className="nav-cta">
              Scan a site
            </Link>
            <Link href="/history">History</Link>
            <Link href="/learn" className="hide-xxs">
              Learn
            </Link>
            <Link href="/developers" className="hide-sm">
              API
            </Link>
            <Link href="/about" className="hide-xs">
              About
            </Link>
          </nav>
        </div>
      </header>
      <main className="wrap">{children}</main>
      <footer className="foot">
        <div className="wrap foot-inner">
          <p>
            <strong>HTTP Audit</strong> is open source (MIT). The same checks run in your terminal with <code>npx httpaudit yoursite.com</code> and in CI with
            the <a href="https://github.com/marketplace/actions/http-audit">GitHub Action</a>.
          </p>
          <nav className="foot-cols" aria-label="Footer">
            <div>
              <h2>Product</h2>
              <Link href="/">Scan a site</Link>
              <Link href="/history">Scan history</Link>
              <Link href="/developers">API, badge & embed</Link>
            </div>
            <div>
              <h2>Learn</h2>
              <Link href="/learn">Security terms explained</Link>
              <a href="https://github.com/httpaudit/httpaudit#readme">CLI docs</a>
              <a href="https://github.com/marketplace/actions/http-audit">GitHub Action</a>
            </div>
            <div>
              <h2>Project</h2>
              <Link href="/about">About</Link>
              <Link href="/privacy">Privacy</Link>
              <a href="https://github.com/httpaudit/httpaudit">GitHub</a>
              <a href="https://www.npmjs.com/package/httpaudit">npm</a>
            </div>
          </nav>
        </div>
      </footer>
    </>
  );
}
