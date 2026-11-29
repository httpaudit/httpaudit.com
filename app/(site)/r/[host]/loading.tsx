export default function Loading() {
  return (
    <section className="result-empty" aria-busy="true">
      <div className="spinner" aria-hidden="true" />
      <h1>Scanning…</h1>
      <ol className="steps">
        <li>Loading the page and following redirects</li>
        <li>Checking the http:// to https:// upgrade</li>
        <li>Reading security headers and the CSP</li>
        <li>Sending a CORS probe</li>
        <li>Inspecting the TLS certificate</li>
      </ol>
    </section>
  );
}
