"use client";

import { useState } from "react";

type Kind = "email" | "webhook";

/** Sign up for an email or webhook when a site's grade drops. */
export function AlertForm({ host, emailEnabled }: { host: string; emailEnabled: boolean }) {
  const [kind, setKind] = useState<Kind>(emailEnabled ? "email" : "webhook");
  const [target, setTarget] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    try {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ host, kind, target }),
      });
      const data = (await res.json()) as { status?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
      setMessage(
        data.status === "confirm-email"
          ? `Almost done: check ${target} and click the confirmation link.`
          : data.status === "already"
            ? `You're already getting alerts for ${host}.`
            : `Done. We sent a test message to your webhook and will post there if ${host}'s grade drops.`,
      );
      setState("done");
      setTarget("");
    } catch (err) {
      setMessage((err as Error).message);
      setState("error");
    }
  }

  return (
    <form className="alert-form" onSubmit={submit}>
      {emailEnabled && (
        <div className="seg" role="tablist" aria-label="Alert type">
          {(["email", "webhook"] as const).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={kind === k} onClick={() => setKind(k)}>
              {k === "email" ? "Email" : "Slack, Discord or webhook"}
            </button>
          ))}
        </div>
      )}
      <div className="form-row">
        <label htmlFor="alert-target" className="sr-only">
          {kind === "email" ? "Email address" : "Webhook URL"}
        </label>
        <input
          id="alert-target"
          type={kind === "email" ? "email" : "url"}
          required
          autoComplete={kind === "email" ? "email" : "off"}
          placeholder={kind === "email" ? "you@company.com" : "https://hooks.slack.com/services/…"}
          value={target}
          onChange={(e) => setTarget(e.target.value)}
        />
        <button type="submit" disabled={state === "sending"}>
          {state === "sending" ? "Saving…" : "Alert me"}
        </button>
      </div>
      {message && (
        <p className={state === "error" ? "form-error" : "form-ok"} role={state === "error" ? "alert" : "status"}>
          {message}
        </p>
      )}
      <p className="small">
        {kind === "email"
          ? "We'll email you once to confirm. Every alert has a one-click unsubscribe."
          : "Paste an incoming-webhook URL from Slack or Discord, or any https endpoint that accepts JSON. We'll send a test message now."}
      </p>
    </form>
  );
}
