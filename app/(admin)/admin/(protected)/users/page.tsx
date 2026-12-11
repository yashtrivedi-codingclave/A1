import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { AddUserForm, DeleteUserButton } from "./user-manage";

export const instant = false;

export default async function AdminUsersPage() {
  const session = await auth();
  if ((session?.user as { role?: string })?.role !== "ADMIN") redirect("/admin");

  const currentUserId = (session?.user as { id?: string })?.id;

  const users = await prisma.user
    .findMany({ orderBy: { createdAt: "desc" } })
    .catch(() => []);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-black text-2xl">Users</h1>
          <p className="text-sm text-[var(--muted-foreground)]">{users.length} total</p>
        </div>
        <AddUserForm currentUserId={currentUserId} />
      </div>

      <div className="rounded-[var(--radius)] border border-[var(--border)] bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--muted)]">
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Name</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)] hidden sm:table-cell">Email</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Role</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)] hidden sm:table-cell">Created</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-[var(--muted)]/50">
                <td className="px-4 py-3">
                  <div className="font-medium">{u.name ?? "—"}</div>
                  <div className="text-xs text-[var(--muted-foreground)] sm:hidden truncate max-w-[140px]">{u.email}</div>
                </td>
                <td className="px-4 py-3 text-[var(--muted-foreground)] hidden sm:table-cell">{u.email}</td>
                <td className="px-4 py-3">
                  <Badge variant={u.role === "ADMIN" ? "navy" : "outline"} size="sm">
                    {u.role}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-[var(--muted-foreground)] hidden sm:table-cell">
                  {new Date(u.createdAt).toLocaleDateString()}
                </td>
                <td className="px-4 py-3">
                  <DeleteUserButton user={{ id: u.id, name: u.name, email: u.email, role: u.role }} currentUserId={currentUserId} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
