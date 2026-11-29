"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

/** Turns "https://Example.com/page" into "example.com" for the result URL. The server validates it again. */
function hostOf(input: string): string | undefined {
  const value = input.trim();
  if (!value) return undefined;
  try {
    return new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`).hostname.toLowerCase() || undefined;
  } catch {
    return undefined;
  }
}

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
        const host = hostOf(value);
        if (!host || !host.includes(".")) {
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
          onChange={(e) => setValue(e.target.value)}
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
