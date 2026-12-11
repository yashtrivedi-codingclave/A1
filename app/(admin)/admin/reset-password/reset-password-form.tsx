"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useConfirmPasswordResetMutation } from "@/lib/services/api";
import { getApiErrorMessage } from "@/lib/api-error";

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, { isLoading: loading }] = useConfirmPasswordResetMutation();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      toast.error("The passwords do not match.");
      return;
    }
    try {
      await confirmReset({ token, password }).unwrap();
      toast.success("Password reset! Please sign in.");
      router.push("/admin/login?passwordReset=1");
      router.refresh();
    } catch (cause) {
      const msg = getApiErrorMessage(cause, "Could not reset the password. Please try again.");
      setError(msg);
      toast.error(msg);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">New password</Label>
        <Input id="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required value={password} onChange={(event) => setPassword(event.target.value)} />
        <p className="text-xs text-[var(--muted-foreground)]">Use at least 12 characters.</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="confirmPassword">Confirm password</Label>
        <Input id="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={72} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
      </div>
      {error && <p role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <Button type="submit" variant="navy" size="lg" disabled={loading || !token} className="w-full">
        {loading ? <><Loader2 size={15} className="animate-spin" /> Saving…</> : "Save new password"}
      </Button>
      <Link href="/admin/login" className="text-center text-sm text-[var(--navy-700)] hover:underline">Back to sign in</Link>
    </form>
  );
}
