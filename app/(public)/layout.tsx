import { SiteShell } from "@/components/layout/site-shell";

export const instant = false;

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}
