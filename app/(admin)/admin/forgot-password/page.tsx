import type { Metadata } from "next";
import { ForgotPasswordForm } from "./forgot-password-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Forgot Password",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-[var(--muted)] px-4 py-12">
      <section className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-white p-8 shadow-sm">
        <h1 className="font-display text-2xl font-black">Reset admin password</h1>
        <p className="mt-2 mb-6 text-sm text-[var(--muted-foreground)]">Enter your admin email and we’ll send a one-time reset link.</p>
        <ForgotPasswordForm />
      </section>
    </main>
  );
}
