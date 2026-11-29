"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export interface CheckState {
  id: string;
  title: string;
  status: "pass" | "warn" | "fail" | "info";
}

interface Snapshot {
  grade: string;
  score: number;
  checks: CheckState[];
}

interface Diff {
  after: Snapshot;
  fixed: CheckState[];
  stillFailing: CheckState[];
  broke: CheckState[];
}

const bad = (s: CheckState["status"]) => s === "fail" || s === "warn";

function diff(before: Snapshot, after: Snapshot): Diff {
  const prev = new Map(before.checks.map((c) => [c.id, c]));
  const fixed: CheckState[] = [];
  const stillFailing: CheckState[] = [];
  const broke: CheckState[] = [];
  for (const c of after.checks) {
    const was = prev.get(c.id);
    if (was && bad(was.status) && !bad(c.status)) fixed.push(c);
    else if (bad(c.status) && was && bad(was.status)) stillFailing.push(c);
    else if (bad(c.status)) broke.push(c);
  }
  // A failing check that disappeared entirely (e.g. no more cookies) counts as fixed.
  const now = new Set(after.checks.map((c) => c.id));
  for (const c of before.checks) if (bad(c.status) && !now.has(c.id)) fixed.push(c);
  return { after, fixed, stillFailing, broke };
}

/** "Did it work?": rescans now and shows which checks the fix turned green. */
export function VerifyFix({ host, before, listed }: { host: string; before: Snapshot; listed: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "running" | "done" | "error">("idle");
  const [result, setResult] = useState<Diff>();
  const [error, setError] = useState("");

  async function run() {
    setState("running");
    setError("");
    try {
      const res = await fetch(`/api/audit?url=${encodeURIComponent(host)}&fresh=1${listed ? "" : "&private=1"}`, { cache: "no-store" });
      const data = (await res.json()) as Snapshot & { error?: string };
      if (!res.ok || data.error) throw new Error(data.error ?? `HTTP ${res.status}`);
      setResult(diff(before, data));
      setState("done");
    } catch (e) {
      setError((e as Error).message);
      setState("error");
    }
  }

  return (
    <div className="verify">
      <div className="verify-head">
        <div>
          <strong>Deployed the fix?</strong>
          <span className="small"> Rescan now to see exactly what changed.</span>
        </div>
        <button type="button" className="btn" onClick={run} disabled={state === "running"}>
          {state === "running" ? "Rescanning…" : state === "done" ? "Rescan again" : "Did it work?"}
        </button>
      </div>

      {state === "error" && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {state === "done" && result && (
        <div className="verify-result" aria-live="polite">
          <p className="verify-grade">
            {before.grade} <span aria-hidden="true">→</span> <strong>{result.after.grade}</strong>
            <span className="small">
              {" "}
              (score {before.score} → {result.after.score})
            </span>
          </p>
          {result.fixed.length === 0 && result.broke.length === 0 && (
            <p className="small">
              Nothing changed yet. If you just deployed, the CDN may still be serving old headers. Give it a minute and rescan.
            </p>
          )}
          {result.fixed.length > 0 && (
            <>
              <p className="verify-label c-pass">✓ Now passing ({result.fixed.length})</p>
              <ul className="verify-list">
                {result.fixed.map((c) => (
                  <li key={c.id}>{c.title}</li>
                ))}
              </ul>
            </>
          )}
          {result.broke.length > 0 && (
            <>
              <p className="verify-label c-fail">✕ Newly failing ({result.broke.length})</p>
              <ul className="verify-list">
                {result.broke.map((c) => (
                  <li key={c.id}>{c.title}</li>
                ))}
              </ul>
            </>
          )}
          {result.stillFailing.length > 0 && (
            <>
              <p className="verify-label c-warn">! Still to fix ({result.stillFailing.length})</p>
              <ul className="verify-list">
                {result.stillFailing.map((c) => (
                  <li key={c.id}>{c.title}</li>
                ))}
              </ul>
            </>
          )}
          <button type="button" className="copy" onClick={() => router.refresh()}>
            Update the full report
          </button>
        </div>
      )}
    </div>
  );
}
