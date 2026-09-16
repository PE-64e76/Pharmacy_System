import { useQuery } from "@tanstack/react-query";
import { Printer, Ban } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PageSpinner } from "@/components/ui/Spinner";
import { saleApi } from "@/api/sale";
import { formatCurrency, formatDateTime, packagingLabel, stockLabel } from "@/lib/utils";
import type { CashierRef } from "@/types";

function cashierName(ref: CashierRef | string | undefined): string {
  if (!ref) return "—";
  if (typeof ref === "string") return ref;
  return `${ref.firstName} ${ref.lastName}`;
}

const statusLabel: Record<string, { label: string; variant: "success" | "danger" | "warning" }> = {
  completed: { label: "مكتملة", variant: "success" },
  cancelled: { label: "ملغاة", variant: "danger" },
  pending: { label: "معلّقة", variant: "warning" },
};

const paymentLabel: Record<string, string> = {
  cash: "نقدًا",
  visa: "فيزا",
};

interface SaleDetailModalProps {
  saleId: string | null;
  onClose: () => void;
  onCancelled?: () => void;
  allowCancel?: boolean;
}

export function SaleDetailModal({ saleId, onClose, onCancelled, allowCancel = true }: SaleDetailModalProps) {
  const { data: sale, isLoading } = useQuery({
    queryKey: ["sale", saleId],
    queryFn: async () => {
      const { data } = await saleApi.getById(saleId as string);
      return data.data;
    },
    enabled: !!saleId,
  });

  const handlePrint = () => window.print();

  return (
    <Dialog
      open={!!saleId}
      onClose={onClose}
      title={sale ? `فاتورة ${sale.invoiceNumber}` : "تفاصيل الفاتورة"}
      description={sale ? formatDateTime(sale.createdAt) : undefined}
      footer={
        sale ? (
          <>
            {allowCancel && sale.status === "completed" && (
              <Button variant="danger" onClick={() => onCancelled?.()}>
                <Ban className="h-4 w-4" />
                إلغاء الفاتورة
              </Button>
            )}
            <Button variant="outline" onClick={handlePrint}>
              <Printer className="h-4 w-4" />
              طباعة
            </Button>
          </>
        ) : undefined
      }
    >
      {isLoading || !sale ? (
        <PageSpinner />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={statusLabel[sale.status]?.variant || "neutral"}>
              {statusLabel[sale.status]?.label || sale.status}
            </Badge>
            <Badge variant="brand">{paymentLabel[sale.paymentType] || sale.paymentType}</Badge>
            <span className="text-sm text-ink-500">الكاشير: {cashierName(sale.cashierId)}</span>
          </div>

          <div className="overflow-hidden rounded-lg border border-ink-100">
            <table className="w-full text-sm">
              <thead className="bg-ink-50 text-xs font-bold uppercase text-ink-500">
                <tr>
                  <th className="px-3 py-2 text-right">الصنف</th>
                  <th className="px-3 py-2 text-right">الوحدة</th>
                  <th className="px-3 py-2 text-right">الكمية</th>
                  <th className="px-3 py-2 text-right">السعر</th>
                  <th className="px-3 py-2 text-right">الإجمالي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {sale.items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2 font-medium text-ink-800">
                      {item.medicineName}
                      {item.itemSource === "NeededMedicine" && (
                        <span className="mr-1 text-xs text-warning-600"> (مطلوب)</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-ink-500">
                      {item.itemSource === "Service"
                        ? "—"
                        : item.stripsPerBox && item.stripsPerBox > 1
                        ? "—"
                        : packagingLabel(item.packagingUnit)}
                    </td>
                    <td className="px-3 py-2">
                      {item.itemSource === "Service" ? item.quantity : stockLabel(item)}
                    </td>
                    <td className="px-3 py-2">{formatCurrency(item.price)}</td>
                    <td className="px-3 py-2 font-semibold">{formatCurrency(item.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-1.5 border-t border-ink-100 pt-3 text-sm">
            <div className="flex justify-between text-ink-500">
              <span>المجموع الفرعي</span>
              <span>{formatCurrency(sale.subtotal)}</span>
            </div>
            <div className="flex justify-between text-ink-500">
              <span>الخصم</span>
              <span>{formatCurrency(sale.discount)}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold text-ink-900">
              <span>الإجمالي</span>
              <span>{formatCurrency(sale.total)}</span>
            </div>
          </div>

          {sale.notes && (
            <div className="rounded-lg bg-ink-50 p-3 text-sm text-ink-600">
              <span className="font-semibold text-ink-700">ملاحظات: </span>
              {sale.notes}
            </div>
          )}

          {sale.status === "cancelled" && sale.cancelledAt && (
            <div className="rounded-lg bg-danger-50 p-3 text-sm text-danger-700">
              تم إلغاء الفاتورة بواسطة {cashierName(sale.cancelledBy)} في {formatDateTime(sale.cancelledAt)}
            </div>
          )}
        </div>
      )}
    </Dialog>
  );
}
