import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

interface RefreshButtonProps {
  onRefresh: () => void;
  isFetching: boolean;
}

/** Manual refetch trigger for a server-side list/section. Spins while `isFetching` is
 * true (driven directly by the section's own `useQuery`, so no separate loading state
 * is needed) and is disabled for that same duration to avoid duplicate requests. */
export function RefreshButton({ onRefresh, isFetching }: RefreshButtonProps) {
  return (
    <Button
      variant="outline"
      size="icon"
      onClick={onRefresh}
      disabled={isFetching}
      aria-label="تحديث البيانات"
      title="تحديث"
    >
      <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />
    </Button>
  );
}
