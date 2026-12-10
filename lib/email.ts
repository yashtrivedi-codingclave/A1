import { Resend } from "resend";

// Lazy — avoids throwing at module-eval time when env var is absent (e.g. during build)
let _resend: Resend | null = null;
export function hasResendConfig(): boolean {
  const key = process.env.RESEND_API_KEY?.trim();
  return Boolean(key && /^re_[A-Za-z0-9_]+$/.test(key) && !/^re_x{8,}$/i.test(key));
}

export function getResend(): Resend {
  if (!_resend) {
    if (!hasResendConfig()) throw new Error("A real RESEND_API_KEY is not set");
    _resend = new Resend(process.env.RESEND_API_KEY);
  }
  return _resend;
}

export const FROM_EMAIL =
  process.env.FROM_EMAIL ?? "A1 Liquidation <noreply@a1liquidation.com>";

export const NOTIFY_EMAIL = process.env.NOTIFICATION_EMAIL;

export function reservationConfirmHtml(data: {
  name: string;
  productTitle: string;
  expiresAt: Date;
  phone: string;
  storeAddress: string;
  storePhone: string;
}): string {
  const dateStr = data.expiresAt.toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", year: "numeric",
  });
  const timeStr = data.expiresAt.toLocaleTimeString("en-US", {
    hour: "numeric", minute: "2-digit", hour12: true,
  });
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Reservation Confirmed</title></head>
<body style="margin:0;padding:24px;background:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:white;border-radius:10px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.1);">
    <div style="background:#0B1B3F;padding:28px;">
      <h1 style="margin:0;color:white;font-size:22px;font-weight:800;">Your Item is Held!</h1>
      <p style="margin:6px 0 0;color:rgba(255,255,255,.65);font-size:14px;">A1 Liquidation &amp; Bargain Outlet</p>
    </div>
    <div style="padding:28px;">
      <p style="margin:0 0 16px;font-size:15px;">Hi <strong>${escHtml(data.name)}</strong>,</p>
      <p style="margin:0 0 20px;font-size:15px;line-height:1.6;">
        Great news! We&apos;ve reserved <strong style="color:#0B1B3F;">${escHtml(data.productTitle)}</strong> for you.
        Your hold expires on:
      </p>
      <div style="background:#f0f4ff;border-left:4px solid #0B1B3F;border-radius:6px;padding:16px 20px;margin-bottom:20px;">
        <p style="margin:0;font-size:18px;font-weight:700;color:#0B1B3F;">${escHtml(dateStr)}</p>
        <p style="margin:4px 0 0;font-size:16px;color:#0B1B3F;">${escHtml(timeStr)}</p>
      </div>
      <p style="margin:0 0 8px;font-size:14px;font-weight:600;color:#374151;">What to do next:</p>
      <ol style="margin:0 0 20px;padding-left:20px;font-size:14px;line-height:1.8;color:#374151;">
        <li>Come to our store before the hold expires</li>
        <li>Tell us your name or phone number at the counter</li>
        <li>Pay in-store — we accept cash &amp; cards</li>
      </ol>
      <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:16px 20px;margin-bottom:20px;">
        <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#374151;">Store Location</p>
        <p style="margin:0;font-size:14px;color:#6b7280;">2807 Lower Wetumpka Rd<br>Montgomery, AL 36110</p>
        <p style="margin:8px 0 0;font-size:14px;"><a href="tel:${escHtml(data.storePhone)}" style="color:#0B1B3F;font-weight:600;">${escHtml(data.storePhone)}</a></p>
      </div>
      <p style="margin:0;font-size:12px;color:#9ca3af;">
        No returns or exchanges. Item will be released back to inventory if not picked up by the hold expiry time.
      </p>
    </div>
    <div style="background:#f9fafb;border-top:1px solid #e5e7eb;padding:14px 24px;text-align:center;">
      <p style="margin:0;color:#9ca3af;font-size:12px;">Questions? Call us at ${escHtml(data.storePhone)}</p>
    </div>
  </div>
</body>
</html>`;
}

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

export function reservationReminderHtml(data: {
  name: string;
  productTitle: string;
  expiresAt: Date;
  storeAddress: string;
  storePhone: string;
}): string {
  const expiry = data.expiresAt.toLocaleString("en-US", {
    timeZone: "America/Chicago",
    timeZoneName: "short",
    weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit",
  });
  return `<!doctype html><html lang="en"><body style="font-family:Arial,sans-serif;color:#172033;line-height:1.6">
    <h1>Your item is still on hold</h1>
    <p>Hi ${escHtml(data.name)},</p>
    <p>Your hold for <strong>${escHtml(data.productTitle)}</strong> expires at <strong>${escHtml(expiry)}</strong>.</p>
    <p>Please visit ${escHtml(data.storeAddress)} before then and tell us your name or phone number.</p>
    <p>Questions? Call <a href="tel:${escHtml(data.storePhone)}">${escHtml(data.storePhone)}</a>.</p>
    <p>A1 Liquidation &amp; Bargain Outlet</p>
  </body></html>`;
}

export function passwordResetHtml(data: { resetUrl: string; expiresInMinutes: number }): string {
  return `<!doctype html><html lang="en"><body style="font-family:Arial,sans-serif;color:#172033;line-height:1.6">
    <h1>Reset your admin password</h1>
    <p>Use this link to choose a new password. It expires in ${data.expiresInMinutes} minutes and works once.</p>
    <p><a href="${escHtml(data.resetUrl)}">Reset password</a></p>
    <p>If you did not request this, you can ignore this email.</p>
  </body></html>`;
}
