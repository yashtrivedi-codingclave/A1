import { TableSkeleton } from "@/components/ui/skeleton";

export default function AdminProductsLoading() {
  return <TableSkeleton rows={8} columns={5} showSearch showThumbnail />;
}

