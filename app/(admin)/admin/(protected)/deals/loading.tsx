import { TableSkeleton } from "@/components/ui/skeleton";

export default function AdminDealsLoading() {
  return <TableSkeleton rows={6} columns={6} showSearch={false} showThumbnail />;
}

