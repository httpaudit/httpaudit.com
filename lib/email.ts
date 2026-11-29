/**
 * Email through Resend's HTTP API. Needs RESEND_API_KEY and ALERT_FROM_EMAIL (e.g. "HTTP Audit <alerts@yourdomain.com>",
 * on a domain verified in Resend). In development without a key, emails are printed to the server log instead.
 */
const apiKey = process.env.RESEND_API_KEY;
const from = process.env.ALERT_FROM_EMAIL;
const devLog = !apiKey && process.env.NODE_ENV === "development";

export const emailEnabled = Boolean((apiKey && from) || devLog);

export interface Email {
  to: string;
  subject: string;
  text: string;
  html: string;
  unsubscribeUrl?: string;
}

export async function sendEmail(email: Email): Promise<void> {
  if (devLog) {
    console.log(`\n[email to ${email.to}] ${email.subject}\n${email.text}\n`);
    return;
  }
  if (!apiKey || !from) throw new Error("Email isn't configured");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({
      from,
      to: [email.to],
      subject: email.subject,
      text: email.text,
      html: email.html,
      headers: email.unsubscribeUrl ? { "List-Unsubscribe": `<${email.unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } : undefined,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Resend returned ${res.status}`);
}

export const escapeHtml = (s: string) => s.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" })[c]!);

/** A plain, readable HTML email: a heading, paragraphs, an optional list and one button. */
export function emailHtml(opts: { heading: string; paragraphs: string[]; list?: string[]; button?: { text: string; url: string }; footer?: string }): string {
  const p = (s: string) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.55;color:#334155">${escapeHtml(s)}</p>`;
  return `<!doctype html><html><body style="margin:0;padding:24px;background:#f3f6f9;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif">
<div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e3e8ef;border-radius:12px;padding:28px">
<p style="margin:0 0 18px;font-weight:700;color:#0e9f6e">HTTP Audit</p>
<h1 style="margin:0 0 16px;font-size:20px;color:#0f172a">${escapeHtml(opts.heading)}</h1>
${opts.paragraphs.map(p).join("")}
${opts.list?.length ? `<ul style="margin:0 0 16px;padding-left:20px;color:#334155;font-size:15px;line-height:1.6">${opts.list.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>` : ""}
${opts.button ? `<p style="margin:22px 0"><a href="${escapeHtml(opts.button.url)}" style="display:inline-block;background:#0e9f6e;color:#fff;text-decoration:none;font-weight:600;padding:11px 20px;border-radius:8px">${escapeHtml(opts.button.text)}</a></p>` : ""}
${opts.footer ? `<p style="margin:24px 0 0;font-size:12px;color:#64748b">${opts.footer}</p>` : ""}
</div></body></html>`;
}
