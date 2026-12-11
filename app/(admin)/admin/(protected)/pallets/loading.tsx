import { TableSkeleton } from "@/components/ui/skeleton";

export default function AdminPalletsLoading() {
  return <TableSkeleton rows={6} columns={6} showSearch showThumbnail />;
}

