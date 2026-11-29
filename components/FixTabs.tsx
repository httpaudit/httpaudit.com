"use client";

import { useState } from "react";
import { CopyButton } from "./CopyButton";

export interface Fix {
  stack: string;
  label: string;
  code: string;
}

/** Paste-ready config per stack. The code is rendered on the server; this only switches tabs. */
export function FixTabs({ fixes }: { fixes: Fix[] }) {
  const [active, setActive] = useState(fixes[0]?.stack);
  const current = fixes.find((f) => f.stack === active) ?? fixes[0];
  if (!current) return null;
  return (
    <div className="tabs">
      <div role="tablist" aria-label="Your stack" className="tablist">
        {fixes.map((f) => (
          <button
            key={f.stack}
            type="button"
            role="tab"
            id={`tab-${f.stack}`}
            aria-selected={f.stack === current.stack}
            aria-controls="fix-panel"
            onClick={() => setActive(f.stack)}
          >
            {f.label.replace(/ \(.*\)$/, "")}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="fix-panel" aria-labelledby={`tab-${current.stack}`} className="code-block">
        <div className="code-head">
          <span>{current.label}</span>
          <CopyButton text={current.code} />
        </div>
        <pre>
          <code>{current.code}</code>
        </pre>
      </div>
    </div>
  );
}
