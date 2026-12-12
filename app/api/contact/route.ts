import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getResend, FROM_EMAIL, NOTIFY_EMAIL, contactEmailHtml, hasResendConfig } from "@/lib/email";
import { sendPushToAll } from "@/lib/push";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

const schema = z.object({
  name:    z.string().min(2).max(100),
  email:   z.string().email().max(200),
  phone:   z.string().max(30).optional(),
  subject: z.string().min(2).max(200),
  message: z.string().min(10).max(2000),
  consent: z.literal(true),
});

export async function POST(req: Request) {
  // 3 contact messages per IP per hour
  if (!(await rateLimit(`contact:${getClientIp(req)}`, 3, 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
  }

  if (!req.headers.get("content-type")?.includes("application/json")) {
    return NextResponse.json({ error: "Invalid content type" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", issues: parsed.error.issues }, { status: 422 });
  }

  const { name, email, phone, subject, message } = parsed.data;

  await prisma.lead.create({
    data: {
      type: "CONTACT",
      name,
      email,
      phone: phone ?? null,
      message: `[${subject}] ${message}`,
    },
  });

  // Fire-and-forget email + push — never fail the request
  if (NOTIFY_EMAIL && hasResendConfig()) {
    try {
      const result = await getResend().emails.send({
        from: FROM_EMAIL,
        to: NOTIFY_EMAIL,
        replyTo: email,
        subject: `New contact from ${name}: ${subject}`,
        html: contactEmailHtml({ name, email, phone, subject, message }),
      });
      if (result.error) console.error("[Resend] Failed to send contact notification:", result.error);
    } catch (err) {
      console.error("[Resend] Failed to send contact notification:", err);
    }
  }

  sendPushToAll(
    "New Contact Message",
    `${name}: ${subject}`,
    "/admin"
  ).catch(() => {});

  return NextResponse.json({ ok: true });
}
