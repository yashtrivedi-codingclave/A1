import { Resend } from "resend";

// Lazy — avoids throwing at module-eval time when env var is absent (e.g. during build)
let _resend: Resend | null = null;
export function getResend(): Resend {
  if (!_resend) {
    if (!process.env.RESEND_API_KEY) throw new Error("RESEND_API_KEY is not set");
    _resend = new Resend(process.env.RESEND_API_KEY);
  }
  return _resend;
}

export const FROM_EMAIL =
  process.env.FROM_EMAIL ?? "A1 Liquidation <noreply@a1liquidation.com>";

export const NOTIFY_EMAIL = process.env.NOTIFICATION_EMAIL;

function escHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function contactEmailHtml(data: {
  name: string;
  email: string;
  phone?: string | null;
  subject: string;
  message: string;
}): string {
  const rows = [
    ["Name", escHtml(data.name)],
    ["Email", `<a href="mailto:${escHtml(data.email)}" style="color:#0B1B3F;">${escHtml(data.email)}</a>`],
    ...(data.phone ? [["Phone", escHtml(data.phone)] as [string, string]] : []),
    ["Subject", escHtml(data.subject)],
  ]
    .map(
      ([label, value]) => `
      <tr>
        <td style="padding:8px 12px;color:#6b7280;width:80px;vertical-align:top;font-size:13px;">${label}</td>
        <td style="padding:8px 12px;font-size:14px;">${value}</td>
      </tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>New Contact Message</title></head>
<body style="margin:0;padding:24px;background:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:white;border-radius:10px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.1);">

    <div style="background:#0B1B3F;padding:24px 28px;">
      <h1 style="margin:0;color:white;font-size:18px;font-weight:700;">New Contact Message</h1>
      <p style="margin:4px 0 0;color:rgba(255,255,255,.65);font-size:13px;">A1 Liquidation &amp; Bargain Outlet</p>
    </div>

    <table style="width:100%;border-collapse:collapse;padding:0;" cellpadding="0" cellspacing="0">
      <tbody>${rows}</tbody>
    </table>

    <div style="padding:4px 12px 20px;">
      <p style="margin:4px 12px 8px;color:#6b7280;font-size:13px;">Message</p>
      <p style="margin:0 12px;white-space:pre-wrap;line-height:1.65;font-size:14px;border-left:3px solid #e5e7eb;padding-left:12px;">${escHtml(data.message)}</p>
    </div>

    <div style="background:#f9fafb;border-top:1px solid #e5e7eb;padding:14px 24px;text-align:center;">
      <p style="margin:0;color:#9ca3af;font-size:12px;">
        Reply to this email to respond directly to ${escHtml(data.name)}.
      </p>
    </div>
  </div>
</body>
</html>`;
}
