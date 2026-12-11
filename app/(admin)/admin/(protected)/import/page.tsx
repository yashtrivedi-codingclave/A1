import { redirect } from "next/navigation";

export const instant = false;

export default function AdminImportRedirectPage() {
  redirect("/admin/pallets?import=1");
}
