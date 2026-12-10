import type { Metadata } from "next";
import { ResetPasswordForm } from "./reset-password-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Reset Password",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = "" } = await searchParams;
  return (
    <main className="flex min-h-svh items-center justify-center bg-[var(--muted)] px-4 py-12">
      <section className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-white p-8 shadow-sm">
        <h1 className="font-display text-2xl font-black">Choose a new password</h1>
        <p className="mt-2 mb-6 text-sm text-[var(--muted-foreground)]">Reset links expire after 30 minutes and can only be used once.</p>
        <ResetPasswordForm token={token} />
      </section>
    </main>
  );
}
