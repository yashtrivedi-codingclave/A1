import { TableSkeleton } from "@/components/ui/skeleton";

export default function AdminNewsletterLoading() {
  return <TableSkeleton rows={6} columns={5} showSearch />;
}
