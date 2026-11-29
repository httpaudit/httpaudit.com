"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { extractHost } from "@/lib/extract-host";

/** Characters that mean the field holds more than a bare domain (a pasted URL, path, port or email). */
const NOT_BARE = /[\s/:@?#"'<>]/;

export function AuditForm({ initial = "", compact = false }: { initial?: string; compact?: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [listed, setListed] = useState(true);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <form
      className={compact ? "audit-form compact" : "audit-form"}
      onSubmit={(e) => {
        e.preventDefault();
        const host = extractHost(value);
        if (!host) {
          setError("Enter a domain like example.com");
          return;
        }
        setError("");
        startTransition(() => router.push(`/r/${encodeURIComponent(host)}${listed ? "" : "?private=1"}`));
      }}
    >
      <div className="form-row">
        <label htmlFor={compact ? "url-c" : "url"} className="sr-only">
          Website
        </label>
        <span className="prefix" aria-hidden="true">
          https://
        </span>
        <input
          id={compact ? "url-c" : "url"}
          name="url"
          type="text"
          inputMode="url"
          autoComplete="url"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="yoursite.com"
          value={value}
          onPaste={(e) => {
            // Show just the domain, whatever was pasted: a full URL, a link with a path, an email address…
            const host = extractHost(e.clipboardData.getData("text"));
            if (!host) return;
            e.preventDefault();
            setValue(host);
            setError("");
          }}
          onChange={(e) => {
            const next = e.target.value;
            // Dropped or autofilled text (several characters at once): keep only the domain.
            // Plain typing is left alone until blur, so "https://site.com/page" isn't cut short mid-word.
            const bulk = next.length - value.length > 1 && NOT_BARE.test(next.trim());
            const host = bulk ? extractHost(next) : undefined;
            setValue(host ?? next);
          }}
          onBlur={() => {
            const host = extractHost(value);
            if (host && host !== value) setValue(host);
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "url-error" : undefined}
        />
        <button type="submit" disabled={pending}>
          {pending ? "Scanning…" : "Scan"}
        </button>
      </div>
      <div className="form-foot">
        <label className="check-label">
          <input type="checkbox" checked={listed} onChange={(e) => setListed(e.target.checked)} />
          Show in public scan history
        </label>
        {error && (
          <span id="url-error" className="form-error" role="alert">
            {error}
          </span>
        )}
      </div>
    </form>
  );
}
