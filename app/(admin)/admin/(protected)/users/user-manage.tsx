"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createUser, deleteUser } from "./actions";
import { Plus, Trash2, Loader2, CheckCircle } from "lucide-react";
import { toast } from "react-toastify";

interface User { id: string; name: string | null; email: string; role: string }

export function AddUserForm({ currentUserId }: { currentUserId?: string }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("STAFF");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createUser({ name, email, password, role });
      if ("error" in res && res.error) {
        setError(res.error);
        toast.error(res.error);
        return;
      }
      toast.success("User created!");
      setDone(true);
      setName(""); setEmail(""); setPassword(""); setRole("STAFF");
      setTimeout(() => { setDone(false); setOpen(false); }, 2000);
    });
  }

  if (!open) {
    return (
      <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
        <Plus size={14} /> Add User
      </Button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-white p-5 flex flex-col gap-4 max-w-lg">
      <h3 className="font-bold text-base">New User</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <Label>Name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" />
        </div>
        <div className="flex flex-col gap-1">
          <Label>Email *</Label>
          <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="staff@example.com" />
        </div>
        <div className="flex flex-col gap-1">
          <Label>Password *</Label>
          <Input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 8 characters" />
        </div>
        <div className="flex flex-col gap-1">
          <Label>Role</Label>
          <select value={role} onChange={(e) => setRole(e.target.value)} className="rounded-[var(--radius)] border border-[var(--border)] px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)]">
            <option value="STAFF">Staff</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>
      </div>
      {error && <p className="text-sm text-[var(--red-600)]">{error}</p>}
      {done && <p className="text-sm text-green-600 flex items-center gap-1.5"><CheckCircle size={14} /> User created!</p>}
      <div className="flex gap-2">
        <Button type="submit" variant="primary" size="sm" disabled={isPending}>
          {isPending ? <><Loader2 size={12} className="animate-spin" /> Creating…</> : <><Plus size={12} /> Create User</>}
        </Button>
        <Button type="button" variant="ghost" size="sm" disabled={isPending} onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
  );
}

export function DeleteUserButton({ user, currentUserId }: { user: User; currentUserId?: string }) {
  const [isPending, startTransition] = useTransition();
  const isSelf = user.id === currentUserId;

  if (isSelf) return null;

  function handleDelete() {
    if (!confirm(`Delete ${user.email}? This cannot be undone.`)) return;
    startTransition(async () => {
      const res = await deleteUser(user.id);
      if (res && "error" in res && res.error) toast.error(res.error);
      else toast.success("User deleted");
    });
  }

  return (
    <button
      onClick={handleDelete}
      disabled={isPending}
      title="Delete user"
      className="p-1.5 text-[var(--muted-foreground)] hover:text-[var(--red-600)] disabled:cursor-not-allowed disabled:opacity-50"
    >
      {isPending ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
    </button>
  );
}
