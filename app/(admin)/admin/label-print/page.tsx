import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { PrintClient } from "./print-client";

export const instant = false;

/** Lives outside `(protected)` so the print preview has no sidebar/header, but still requires login. */
export default async function LabelPrintPage() {
  const session = await auth();
  if (!session?.user) redirect("/admin/login");
  return <PrintClient />;
}
