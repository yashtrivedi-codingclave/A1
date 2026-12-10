import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { FROM_EMAIL, getResend, hasResendConfig, passwordResetHtml } from "@/lib/email";

const requestSchema = z.object({ email: z.string().email().max(200) });
const resetSchema = z.object({
  token: z.string().min(32).max(200),
  password: z.string().min(12).max(72),
});
const genericMessage = "If an admin account exists for that email, a reset link will be sent.";

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return NextResponse.json({ error: "Invalid content type" }, { status: 400 });
  }
  const body = await request.json().catch(() => null);
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email address." }, { status: 422 });

  const email = parsed.data.email.trim().toLowerCase();
  const emailHash = createHash("sha256").update(email).digest("hex");
  const allowedIp = await rateLimit(`password-reset-ip:${getClientIp(request)}`, 5, 60 * 60 * 1000);
  const allowedEmail = await rateLimit(`password-reset-email:${emailHash}`, 3, 60 * 60 * 1000);
  if (!allowedIp || !allowedEmail) {
    return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
  }
  if (!hasResendConfig()) {
    return NextResponse.json({ error: "Password reset email is not configured." }, { status: 503 });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !["ADMIN", "STAFF"].includes(user.role)) {
    return NextResponse.json({ message: genericMessage });
  }

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const key = `__password_reset__:${tokenHash}`;
  const expiresAt = Date.now() + 30 * 60 * 1000;
  await prisma.setting.create({
    data: { key, value: JSON.stringify({ userId: user.id, expiresAt }) },
  });

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const resetUrl = new URL("/admin/reset-password", baseUrl);
  resetUrl.searchParams.set("token", token);
  try {
    const result = await getResend().emails.send({
      from: FROM_EMAIL,
      to: user.email,
      subject: "Reset your A1 admin password",
      html: passwordResetHtml({ resetUrl: resetUrl.toString(), expiresInMinutes: 30 }),
    });
    if (result.error) throw result.error;
  } catch (error) {
    await prisma.setting.delete({ where: { key } }).catch(() => null);
    console.error("[Resend] Password reset email failed:", error);
    return NextResponse.json({ error: "Could not send the reset email. Please try again later." }, { status: 503 });
  }

  return NextResponse.json({ message: genericMessage });
}

export async function PUT(request: Request) {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return NextResponse.json({ error: "Invalid content type" }, { status: 400 });
  }
  const body = await request.json().catch(() => null);
  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Use a password with at least 12 characters." }, { status: 422 });

  if (!(await rateLimit(`password-reset-confirm:${getClientIp(request)}`, 10, 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
  }

  const tokenHash = createHash("sha256").update(parsed.data.token).digest("hex");
  const key = `__password_reset__:${tokenHash}`;
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);

  try {
    const changed = await prisma.$transaction(async (tx) => {
      const tokenRecord = await tx.setting.findUnique({ where: { key } });
      if (!tokenRecord) return false;
      let data: { userId: string; expiresAt: number };
      try {
        data = JSON.parse(tokenRecord.value) as { userId: string; expiresAt: number };
      } catch {
        await tx.setting.deleteMany({ where: { key } });
        return false;
      }
      if (!data.userId || data.expiresAt <= Date.now()) {
        await tx.setting.deleteMany({ where: { key } });
        return false;
      }

      const claimed = await tx.setting.deleteMany({ where: { key } });
      if (claimed.count !== 1) return false;
      await tx.user.update({
        where: { id: data.userId },
        data: { passwordHash, mustChangePassword: false },
      });
      return true;
    });
    if (!changed) return NextResponse.json({ error: "This reset link is invalid or has expired." }, { status: 400 });
  } catch (error) {
    console.error("[Auth] Password reset failed:", error);
    return NextResponse.json({ error: "Could not reset the password. Please request a new link." }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
