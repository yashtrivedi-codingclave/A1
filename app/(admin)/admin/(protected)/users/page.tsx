import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { auth } from "@/auth";
import { redirect } from "next/navigation";

export const instant = false;

export default async function AdminUsersPage() {
  const session = await auth();
  // Only admins can manage users
  if ((session?.user as { role?: string })?.role !== "ADMIN") redirect("/admin");

  const users = await prisma.user
    .findMany({ orderBy: { createdAt: "desc" } })
    .catch(() => []);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display font-black text-2xl">Users</h1>

      <div className="rounded-[var(--radius)] border border-[var(--border)] bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--muted)]">
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Name</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Email</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Role</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--muted-foreground)]">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-[var(--muted)]/50">
                <td className="px-4 py-3 font-medium">{u.name ?? "—"}</td>
                <td className="px-4 py-3 text-[var(--muted-foreground)]">{u.email}</td>
                <td className="px-4 py-3">
                  <Badge variant={u.role === "ADMIN" ? "navy" : "outline"} size="sm">
                    {u.role}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-[var(--muted-foreground)]">
                  {new Date(u.createdAt).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
