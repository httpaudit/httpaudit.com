import type { Category } from "httpaudit";

export interface Term {
  /** The name people search for. */
  term: string;
  /** What it is, in one or two plain sentences. */
  what: string;
  /** Why it matters: the attack it prevents. */
  why: string;
  links: { label: string; url: string }[];
}

const MDN = "https://developer.mozilla.org/en-US/docs";
const OWASP = "https://cheatsheetseries.owasp.org/cheatsheets";

/** Plain-English explanations and references for every httpaudit check, keyed by check id. */
export const GLOSSARY: Record<string, Term> = {
  https: {
    term: "HTTPS",
    what: "HTTP over an encrypted TLS connection. The padlock in the address bar.",
    why: "Without it, anyone on the network (public Wi-Fi, an ISP, a compromised router) can read and change what's sent, including passwords and the page itself.",
    links: [
      { label: "MDN: HTTPS", url: `${MDN}/Glossary/HTTPS` },
      { label: "web.dev: Why HTTPS matters", url: "https://web.dev/articles/why-https-matters" },
    ],
  },
  "http-redirect": {
    term: "HTTP → HTTPS redirect",
    what: "When someone visits the http:// address, the server immediately sends them to the https:// version of the same site.",
    why: "People still type addresses without https:// and old links point to http://. Without the redirect they stay on the unencrypted version.",
    links: [
      { label: "MDN: Redirections in HTTP", url: `${MDN}/Web/HTTP/Guides/Redirections` },
      { label: "OWASP: Transport Layer Security", url: `${OWASP}/Transport_Layer_Security_Cheat_Sheet.html` },
    ],
  },
  "redirect-chain": {
    term: "Redirect chain",
    what: "The sequence of redirects a browser follows before reaching the final page, for example http → https → www.",
    why: "Each hop costs time, and a hop over plain http:// can be intercepted. Short chains are faster and safer.",
    links: [{ label: "MDN: Redirections in HTTP", url: `${MDN}/Web/HTTP/Guides/Redirections` }],
  },
  hsts: {
    term: "Strict-Transport-Security (HSTS)",
    what: "A header that tells browsers: only ever connect to this site over HTTPS, for the next max-age seconds. includeSubDomains extends it to subdomains; preload asks browsers to build it in.",
    why: "Stops downgrade attacks (SSL stripping), where an attacker on the network keeps a visitor on http:// before the redirect to https:// can happen.",
    links: [
      { label: "MDN: Strict-Transport-Security", url: `${MDN}/Web/HTTP/Reference/Headers/Strict-Transport-Security` },
      { label: "HSTS preload list", url: "https://hstspreload.org/" },
      { label: "OWASP: HSTS", url: `${OWASP}/HTTP_Strict_Transport_Security_Cheat_Sheet.html` },
    ],
  },
  csp: {
    term: "Content-Security-Policy (CSP)",
    what: "A header listing where the page may load scripts, styles, images, frames and other resources from. Anything else is blocked by the browser.",
    why: "The strongest defence against cross-site scripting (XSS): even if an attacker injects a <script>, the browser refuses to run it. 'unsafe-inline' and wildcards switch most of that protection off.",
    links: [
      { label: "MDN: Content Security Policy", url: `${MDN}/Web/HTTP/Guides/CSP` },
      { label: "OWASP: CSP cheat sheet", url: `${OWASP}/Content_Security_Policy_Cheat_Sheet.html` },
      { label: "web.dev: Strict CSP", url: "https://web.dev/articles/strict-csp" },
    ],
  },
  xfo: {
    term: "Clickjacking protection (X-Frame-Options / frame-ancestors)",
    what: "X-Frame-Options, or the CSP directive frame-ancestors, controls which sites may show your pages inside an iframe.",
    why: "Stops clickjacking: an attacker loads your site invisibly in a frame and tricks visitors into clicking buttons on it (deleting an account, approving a payment).",
    links: [
      { label: "MDN: X-Frame-Options", url: `${MDN}/Web/HTTP/Reference/Headers/X-Frame-Options` },
      { label: "MDN: frame-ancestors", url: `${MDN}/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors` },
      { label: "OWASP: Clickjacking defense", url: `${OWASP}/Clickjacking_Defense_Cheat_Sheet.html` },
    ],
  },
  xcto: {
    term: "X-Content-Type-Options",
    what: "Set to nosniff, it tells browsers to trust the Content-Type the server sends instead of guessing the type from the content.",
    why: "Stops a file uploaded as an image or text from being run as a script or rendered as HTML (MIME sniffing attacks).",
    links: [{ label: "MDN: X-Content-Type-Options", url: `${MDN}/Web/HTTP/Reference/Headers/X-Content-Type-Options` }],
  },
  referrer: {
    term: "Referrer-Policy",
    what: "Controls how much of the current page's URL is sent to other sites in the Referer header when a visitor clicks a link or the page loads a resource.",
    why: "URLs can contain private data: reset tokens, search terms, account IDs. A strict policy such as strict-origin-when-cross-origin sends only the domain to other sites.",
    links: [{ label: "MDN: Referrer-Policy", url: `${MDN}/Web/HTTP/Reference/Headers/Referrer-Policy` }],
  },
  coop: {
    term: "Cross-Origin-Opener-Policy (COOP)",
    what: "Set to same-origin, it puts your page in its own browsing context group, cut off from windows opened by or opening other sites.",
    why: "Stops other sites from keeping a handle on your window (XS-Leaks, tabnabbing) and helps isolate the page from side-channel attacks like Spectre.",
    links: [
      { label: "MDN: Cross-Origin-Opener-Policy", url: `${MDN}/Web/HTTP/Reference/Headers/Cross-Origin-Opener-Policy` },
      { label: "web.dev: COOP and COEP", url: "https://web.dev/articles/why-coop-coep" },
    ],
  },
  permissions: {
    term: "Permissions-Policy",
    what: "Turns browser features such as the camera, microphone, geolocation and payments on or off for your page and anything it embeds.",
    why: "If a third-party script or iframe is compromised, it can't quietly ask for features your site never uses.",
    links: [{ label: "MDN: Permissions-Policy", url: `${MDN}/Web/HTTP/Reference/Headers/Permissions-Policy` }],
  },
  cors: {
    term: "CORS (Cross-Origin Resource Sharing)",
    what: "Headers such as Access-Control-Allow-Origin that let a server say which other websites may read its responses from JavaScript.",
    why: "If a server echoes back any Origin it's sent (especially with credentials allowed), any website can read your users' private data while they're logged in.",
    links: [
      { label: "MDN: CORS", url: `${MDN}/Web/HTTP/Guides/CORS` },
      { label: "PortSwigger: CORS vulnerabilities", url: "https://portswigger.net/web-security/cors" },
    ],
  },
  "mixed-content": {
    term: "Mixed content",
    what: "An https:// page that loads scripts, styles, images or frames over plain http://.",
    why: "The http:// parts can be read and changed in transit, so one insecure script undoes the page's HTTPS. Browsers block most of it, which can also break the page.",
    links: [{ label: "MDN: Mixed content", url: `${MDN}/Web/Security/Defenses/Mixed_content` }],
  },
  sri: {
    term: "Subresource Integrity (SRI)",
    what: "An integrity attribute on <script> and <link> tags with a hash of the file. The browser refuses to run the file if it doesn't match.",
    why: "If a CDN or third-party host is hacked and the file is swapped, visitors' browsers won't run the tampered version.",
    links: [
      { label: "MDN: Subresource Integrity", url: `${MDN}/Web/Security/Defenses/Subresource_Integrity` },
      { label: "SRI hash generator", url: "https://srihash.org/" },
    ],
  },
  tls: {
    term: "TLS certificate",
    what: "The certificate that proves the server really is this domain, issued by a certificate authority browsers trust. It expires and must be renewed.",
    why: "An expired, self-signed or mismatched certificate shows visitors a full-page warning and trains them to click through warnings.",
    links: [
      { label: "MDN: Transport Layer Security", url: `${MDN}/Web/Security/Defenses/Transport_Layer_Security` },
      { label: "Let's Encrypt: free certificates", url: "https://letsencrypt.org/getting-started/" },
    ],
  },
  "tls-protocol": {
    term: "TLS version",
    what: "The version of the TLS protocol used for the connection. TLS 1.2 and 1.3 are current; 1.0 and 1.1 are retired.",
    why: "Old versions have known weaknesses and are rejected by modern browsers.",
    links: [
      { label: "OWASP: Transport Layer Security", url: `${OWASP}/Transport_Layer_Security_Cheat_Sheet.html` },
      { label: "Mozilla SSL config generator", url: "https://ssl-config.mozilla.org/" },
    ],
  },
  "security-txt": {
    term: "security.txt",
    what: "A text file at /.well-known/security.txt saying how to report a security problem with your site (RFC 9116).",
    why: "Researchers who find a vulnerability know whom to tell, instead of giving up or posting it publicly.",
    links: [
      { label: "securitytxt.org (generator)", url: "https://securitytxt.org/" },
      { label: "RFC 9116", url: "https://www.rfc-editor.org/rfc/rfc9116" },
    ],
  },
  disclosure: {
    term: "Software version disclosure",
    what: "Headers such as Server: nginx/1.18.0 or X-Powered-By: PHP/7.4 that announce exactly which software and version the site runs.",
    why: "Attackers scan for known-vulnerable versions. Hiding them doesn't fix anything, but it stops your site turning up in those searches.",
    links: [{ label: "OWASP: HTTP headers cheat sheet", url: `${OWASP}/HTTP_Headers_Cheat_Sheet.html` }],
  },
  cookies: {
    term: "Cookie security flags",
    what: "Attributes on Set-Cookie: Secure (HTTPS only), HttpOnly (hidden from JavaScript) and SameSite (not sent on requests from other sites).",
    why: "Session cookies without them can be stolen over the network, read by injected scripts, or used in cross-site request forgery (CSRF).",
    links: [
      { label: "MDN: Set-Cookie", url: `${MDN}/Web/HTTP/Reference/Headers/Set-Cookie` },
      { label: "OWASP: Session management", url: `${OWASP}/Session_Management_Cheat_Sheet.html` },
    ],
  },
  "cookies-secure": {
    term: "Cookie Secure flag",
    what: "A cookie marked Secure is only ever sent over HTTPS.",
    why: "Without it, the cookie goes out in plain text whenever anything is requested over http://, where anyone on the network can copy it.",
    links: [{ label: "MDN: Set-Cookie Secure", url: `${MDN}/Web/HTTP/Reference/Headers/Set-Cookie#secure` }],
  },
  "cookies-httponly": {
    term: "Cookie HttpOnly flag",
    what: "A cookie marked HttpOnly can't be read by JavaScript (document.cookie).",
    why: "If an attacker gets a script onto the page (XSS), they still can't steal the session cookie.",
    links: [
      { label: "MDN: Set-Cookie HttpOnly", url: `${MDN}/Web/HTTP/Reference/Headers/Set-Cookie#httponly` },
      { label: "OWASP: Session management", url: `${OWASP}/Session_Management_Cheat_Sheet.html` },
    ],
  },
  "cookies-samesite": {
    term: "SameSite cookies",
    what: "SameSite=Lax or Strict stops the browser from sending the cookie on requests that start on another site.",
    why: "The main defence against cross-site request forgery (CSRF), where another site makes your logged-in visitors' browsers perform actions.",
    links: [
      { label: "web.dev: SameSite cookies explained", url: "https://web.dev/articles/samesite-cookies-explained" },
      { label: "MDN: SameSite", url: `${MDN}/Web/HTTP/Reference/Headers/Set-Cookie#samesitesamesite-value` },
    ],
  },
  "cookies-samesite-none": {
    term: "SameSite=None without Secure",
    what: "SameSite=None lets a cookie be sent from other sites, and browsers require such cookies to also be Secure.",
    why: "Browsers reject SameSite=None cookies that aren't Secure, so they silently don't work.",
    links: [{ label: "web.dev: SameSite cookies explained", url: "https://web.dev/articles/samesite-cookies-explained" }],
  },
  "cookies-prefix": {
    term: "Cookie name prefixes (__Host- and __Secure-)",
    what: "Cookies named __Secure-… must be Secure; __Host-… must also have Path=/ and no Domain. Browsers enforce these rules.",
    why: "Stops a subdomain or a plain-HTTP page from overwriting your important cookies (cookie tossing).",
    links: [{ label: "MDN: Cookie prefixes", url: `${MDN}/Web/HTTP/Reference/Headers/Set-Cookie#cookie_prefixes` }],
  },
  corp: {
    term: "Cross-Origin-Resource-Policy (CORP)",
    what: "Says which sites may load this response into their own pages: same-origin, same-site, or cross-origin (anyone).",
    why: "Stops other sites from pulling your responses into their pages, where side-channel attacks like Spectre could read them.",
    links: [
      { label: "MDN: Cross-Origin-Resource-Policy", url: `${MDN}/Web/HTTP/Reference/Headers/Cross-Origin-Resource-Policy` },
      { label: "web.dev: COOP and COEP", url: "https://web.dev/articles/why-coop-coep" },
    ],
  },
  coep: {
    term: "Cross-Origin-Embedder-Policy (COEP)",
    what: "require-corp or credentialless makes the page load cross-origin resources only if they opt in (or without cookies). Together with COOP it makes the page cross-origin isolated.",
    why: "Isolation keeps other sites' data out of your page's process, and unlocks powerful features like SharedArrayBuffer safely. Test first: third-party embeds may stop loading.",
    links: [
      { label: "MDN: Cross-Origin-Embedder-Policy", url: `${MDN}/Web/HTTP/Reference/Headers/Cross-Origin-Embedder-Policy` },
      { label: "web.dev: Making your site cross-origin isolated", url: "https://web.dev/articles/coop-coep" },
    ],
  },
  "deprecated-headers": {
    term: "Deprecated security headers",
    what: "Headers browsers no longer use: X-XSS-Protection, Expect-CT, Public-Key-Pins and Feature-Policy (replaced by Permissions-Policy).",
    why: "They do nothing at best. X-XSS-Protection: 1 can even introduce leaks in old browsers, and a wrong Public-Key-Pins could lock visitors out.",
    links: [
      { label: "MDN: X-XSS-Protection", url: `${MDN}/Web/HTTP/Reference/Headers/X-XSS-Protection` },
      { label: "OWASP: HTTP headers cheat sheet", url: `${OWASP}/HTTP_Headers_Cheat_Sheet.html` },
    ],
  },
  "tls-legacy": {
    term: "Legacy TLS (1.0 and 1.1)",
    what: "Old versions of the TLS protocol that the server may still accept when a client asks for them, even if modern browsers use TLS 1.2 or 1.3.",
    why: "They rely on weak cryptography and were formally retired in 2021 (RFC 8996). Accepting them lets downgrade attacks and old, unpatched clients in.",
    links: [
      { label: "RFC 8996: Deprecating TLS 1.0 and 1.1", url: "https://www.rfc-editor.org/rfc/rfc8996" },
      { label: "Mozilla SSL config generator", url: "https://ssl-config.mozilla.org/" },
    ],
  },
  "tls-key": {
    term: "Certificate key strength",
    what: "The size of the certificate's public key: RSA keys should be at least 2048 bits, elliptic-curve (ECDSA) keys at least 256 bits.",
    why: "Weak keys can be broken, letting an attacker impersonate the site.",
    links: [{ label: "OWASP: Transport Layer Security", url: `${OWASP}/Transport_Layer_Security_Cheat_Sheet.html` }],
  },
  caa: {
    term: "CAA records",
    what: "A DNS record listing which certificate authorities may issue certificates for your domain, e.g. only Let's Encrypt.",
    why: "If someone tricks another authority into issuing a certificate for your domain, CAA-compliant authorities refuse.",
    links: [
      { label: "Let's Encrypt: CAA", url: "https://letsencrypt.org/docs/caa/" },
      { label: "RFC 8659", url: "https://www.rfc-editor.org/rfc/rfc8659" },
    ],
  },
  dnssec: {
    term: "DNSSEC",
    what: "Cryptographic signatures on your DNS records, so resolvers can check the answers really come from your domain.",
    why: "Without it, an attacker who can tamper with DNS can send visitors (and email) to their own servers.",
    links: [
      { label: "ICANN: DNSSEC explained", url: "https://www.icann.org/resources/pages/dnssec-what-is-it-why-important-2019-03-05-en" },
      { label: "DNSViz: check your DNSSEC", url: "https://dnsviz.net/" },
    ],
  },
  ipv6: {
    term: "IPv6",
    what: "The newer internet addressing system. A site reachable over IPv6 has an AAAA record in DNS.",
    why: "Not a security issue on its own; some mobile and corporate networks are IPv6-first, so supporting it improves reach.",
    links: [{ label: "internet.nl: IPv6", url: "https://internet.nl/faqs/ipv6/" }],
  },
  spf: {
    term: "SPF (Sender Policy Framework)",
    what: "A DNS TXT record listing the servers allowed to send email for your domain, ending in -all (reject others) or ~all.",
    why: "Without it, anyone can send email that claims to be from your domain (phishing your customers and staff).",
    links: [
      { label: "Google: Set up SPF", url: "https://support.google.com/a/answer/33786" },
      { label: "RFC 7208", url: "https://www.rfc-editor.org/rfc/rfc7208" },
    ],
  },
  dmarc: {
    term: "DMARC",
    what: "A DNS record at _dmarc.yourdomain telling receiving mail servers what to do with email that fails SPF/DKIM: nothing (p=none), spam (quarantine) or reject.",
    why: "It's what actually stops spoofed email from being delivered, and gives you reports about who sends as your domain. Gmail and Yahoo require it for bulk senders.",
    links: [
      { label: "dmarc.org overview", url: "https://dmarc.org/overview/" },
      { label: "Google: Bulk sender requirements", url: "https://support.google.com/a/answer/81126" },
    ],
  },
  "mta-sts": {
    term: "MTA-STS",
    what: "A policy that tells other mail servers to deliver email to you only over encrypted, verified connections.",
    why: "Stops attackers on the network from downgrading incoming email to plain text and reading it.",
    links: [
      { label: "RFC 8461", url: "https://www.rfc-editor.org/rfc/rfc8461" },
      { label: "Google: About MTA-STS", url: "https://support.google.com/a/answer/9261504" },
    ],
  },
};

const BY_CATEGORY: Record<Category, string> = {
  transport: "https",
  headers: "hsts",
  csp: "csp",
  cookies: "cookies",
  cors: "cors",
  content: "mixed-content",
  tls: "tls",
  disclosure: "disclosure",
  dns: "caa",
};

/** The explanation for a check, falling back to its category's for checks added later. */
export function termFor(id: string, category: Category): { id: string; term: Term } {
  const key = GLOSSARY[id] ? id : BY_CATEGORY[category];
  return { id: key, term: GLOSSARY[key]! };
}

/** Grading methodology reference, shown on the glossary page. */
export const SCORING_LINK = { label: "Mozilla HTTP Observatory scoring", url: "https://developer.mozilla.org/en-US/observatory/docs/tests_and_scoring" };
