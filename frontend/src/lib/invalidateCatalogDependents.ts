import type { QueryClient } from "@tanstack/react-query";

/** Refetch sales, invoices, and report views that resolve item names from catalog IDs. */
export function invalidateCatalogDependents(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: ["sales"] });
  queryClient.invalidateQueries({ queryKey: ["sale"] });
  queryClient.invalidateQueries({ queryKey: ["daily-report"] });
  queryClient.invalidateQueries({ queryKey: ["daily-medicine-summary"] });
}
