"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRequestPasswordResetMutation } from "@/lib/services/api";
import { getApiErrorMessage } from "@/lib/api-error";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [requestReset, { isLoading: loading }] = useRequestPasswordResetMutation();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setError(null);
    try {
      const data = await requestReset({ email }).unwrap();
      setMessage(data.message);
      toast.success(data.message);
    } catch (cause) {
      const msg = getApiErrorMessage(cause, "Could not request a reset link. Please try again.");
      setError(msg);
      toast.error(msg);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Admin email</Label>
        <Input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
      </div>
      {message && <p role="status" className="rounded border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">{message}</p>}
      {error && <p role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <Button type="submit" variant="navy" size="lg" disabled={loading} className="w-full">
        {loading ? <><Loader2 size={15} className="animate-spin" /> Sending…</> : "Send reset link"}
      </Button>
      <Link href="/admin/login" className="text-center text-sm text-[var(--navy-700)] hover:underline">Back to sign in</Link>
    </form>
  );
}
