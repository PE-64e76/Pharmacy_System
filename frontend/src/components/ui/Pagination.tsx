import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Pagination as PaginationType } from "@/types";
import { Button } from "./Button";

interface PaginationProps {
  pagination: PaginationType;
  onPageChange: (page: number) => void;
}

export function Pagination({ pagination, onPageChange }: PaginationProps) {
  const { page, pages, total } = pagination;
  if (total === 0) return null;

  return (
    <div className="flex items-center justify-between gap-3 border-t border-ink-100 px-5 py-3.5">
      <p className="text-xs text-ink-500">
        صفحة <span className="font-semibold text-ink-700">{page}</span> من{" "}
        <span className="font-semibold text-ink-700">{Math.max(pages, 1)}</span> — {total} نتيجة
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronRight className="h-4 w-4" />
          السابق
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
        >
          التالي
          <ChevronLeft className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
