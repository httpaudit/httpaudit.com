import { AuditForm } from "@/components/AuditForm";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap">
      <section className="result-empty">
        <p className="eyebrow">
          <Link href="/">HTTP Audit</Link>
        </p>
        <h1>That&apos;s not a domain we can scan</h1>
        <p>Enter a public domain name like example.com. IP addresses, ports and internal names aren&apos;t supported.</p>
        <AuditForm />
      </section>
    </main>
  );
}
