import { TableSkeleton } from "@/components/ui/skeleton";

export default function AdminCategoriesLoading() {
  return <TableSkeleton rows={6} columns={4} showSearch={false} />;
}

