import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./login-form";
import { Logo } from "@/components/brand/logo";
import { prisma } from "@/lib/prisma";

export const instant = false;

export const metadata: Metadata = {
  title: "Admin Login",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const logo = await prisma.setting.findUnique({ where: { key: "logoUrl" } }).catch(() => null);

  return (
    <div className="min-h-svh flex flex-col items-center justify-center bg-[var(--navy-950)] p-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="inline-block bg-white rounded-md px-3 py-1.5">
            <Logo size="md" href="/" src={logo?.value} />
          </div>
          <h1 className="text-white/70 text-sm">Admin Panel</h1>
        </div>

        <div className="rounded-[var(--radius-lg)] bg-white p-8 shadow-2xl">
          <h2 className="font-display font-bold text-2xl text-[var(--foreground)] mb-6">
            Sign In
          </h2>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>

        <p className="mt-6 text-center text-xs text-white/30">
          Authorized personnel only. All access is logged.
        </p>
      </div>
    </div>
  );
}
