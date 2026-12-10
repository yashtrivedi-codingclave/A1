import { prisma } from "@/lib/prisma";
import { SettingsForm } from "./settings-form";
import { auth } from "@/auth";
import { redirect } from "next/navigation";

export const instant = false;

export default async function AdminSettingsPage() {
  const session = await auth();
  if (!session?.user) redirect("/admin/login");

  const settings = await prisma.setting.findMany({
    where: { NOT: { key: { startsWith: "__" } } },
  }).catch(() => []);
  const data = Object.fromEntries(settings.map((s) => [s.key, s.value]));

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <h1 className="font-display font-black text-2xl">Settings</h1>
      <SettingsForm initialData={data} />
    </div>
  );
}
