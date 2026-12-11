"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { UserRole } from "@/app/generated/prisma/enums";

export async function createUser(data: { name: string; email: string; password: string; role: string }) {
  const session = await auth();
  if ((session?.user as { role?: string })?.role !== "ADMIN") throw new Error("Admin only");

  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) return { error: "Email already in use." };

  const hash = await bcrypt.hash(data.password, 12);
  await prisma.user.create({
    data: {
      name: data.name || null,
      email: data.email,
      passwordHash: hash,
      role: data.role as UserRole,
    },
  });

  revalidatePath("/admin/users");
  return { ok: true };
}

export async function deleteUser(userId: string) {
  const session = await auth();
  if ((session?.user as { role?: string })?.role !== "ADMIN") throw new Error("Admin only");
  if (!session) throw new Error("Unauthorized");
  if ((session.user as { id?: string })?.id === userId) return { error: "Cannot delete yourself." };

  await prisma.user.delete({ where: { id: userId } });
  revalidatePath("/admin/users");
  return { ok: true };
}
