import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Receipt, X } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/Table";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageSpinner } from "@/components/ui/Spinner";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SaleDetailModal } from "@/components/shared/SaleDetailModal";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/AuthContext";
import { saleApi } from "@/api/sale";
import { extractErrorMessage } from "@/api/client";
import { invalidateCatalogDependents } from "@/lib/invalidateCatalogDependents";
import { formatCurrency, formatDateInput, formatDateTime } from "@/lib/utils";
import type { SaleStatus } from "@/types";

const statusOptions: { value: SaleStatus | ""; label: string; }[] = [
  { value: "", label: "كل الحالات" },
  { value: "completed", label: "مكتملة" },
  { value: "cancelled", label: "ملغاة" },
  { value: "pending", label: "معلّقة" },
];

const statusBadge: Record<string, "success" | "danger" | "warning"> = {
  completed: "success",
  cancelled: "danger",
  pending: "warning",
};

const paymentLabel: Record<string, string> = { cash: "نقدًا", visa: "فيزا" };

export function SalesPage() {
  const { isAdmin } = useAuth();
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [selectedDate, setSelectedDate] = useState(formatDateInput());
  const [status, setStatus] = useState<SaleStatus | "">("");
  const [page, setPage] = useState(1);
  const [selectedSaleId, setSelectedSaleId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: [
      "sales",
      { invoiceNumber, status, page, date: selectedDate },
    ],
    queryFn: async () => {
      const { data } = await saleApi.list({
        invoiceNumber: invoiceNumber || undefined,
        status: status || undefined,
        startDate: selectedDate,
        endDate: selectedDate,
        page,
        limit: 20,
      });
      return data.data;
    },
    placeholderData: (prev) => prev,
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => saleApi.cancel(id),
    onSuccess: () => {
      showToast("تم إلغاء الفاتورة وإرجاع الكميات للمخزون");
      setCancellingId(null);
      setSelectedSaleId(null);
      // Cancelling restores stock (medicines/needed-medicines) and removes the sale from
      // completed-only report stats, so both need refreshing alongside sales/sale.
      queryClient.invalidateQueries({ queryKey: ["medicines"] });
      queryClient.invalidateQueries({ queryKey: ["needed-medicines"] });
      queryClient.invalidateQueries({ queryKey: ["pos-search"] });
      invalidateCatalogDependents(queryClient);
    },
    onError: (err) => showToast(extractErrorMessage(err), "error"),
  });

  const sales = data?.sales || [];

  const resetFilters = () => {
    const today = formatDateInput();
    setInvoiceNumber("");
    setStatus("");
    setSelectedDate(today);
    setPage(1);
  };

  const completedCount = sales.filter((sale) => sale.status === "completed").length;
  const cancelledCount = sales.filter((sale) => sale.status === "cancelled").length;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-extrabold text-ink-900">الفواتير والمبيعات</h1>
        <p className="text-sm text-ink-500">استعراض وتتبع جميع فواتير البيع</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-brand-100 bg-brand-50 p-4 shadow-sm">
          <p className="text-xs text-brand-700">مكتملة</p>
          <p className="mt-2 text-2xl font-extrabold text-brand-800">{completedCount}</p>
        </div>
        <div className="rounded-2xl border border-danger-100 bg-danger-50 p-4 shadow-sm">
          <p className="text-xs text-danger-700">ملغاة</p>
          <p className="mt-2 text-2xl font-extrabold text-danger-700">{cancelledCount}</p>
        </div>
        <div className="rounded-2xl border border-ink-100 bg-white p-4 shadow-sm">
          <p className="text-xs text-ink-500">إجمالي الفواتير</p>
          <p className="mt-2 text-2xl font-extrabold text-ink-900">{sales.length}</p>
        </div>
      </div>

      <Card>
        <div className="grid grid-cols-1 gap-3 border-b border-ink-100 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            label="رقم الفاتورة"
            placeholder="بحث برقم الفاتورة"
            value={invoiceNumber}
            onChange={(e) => {
              setInvoiceNumber(e.target.value);
              setPage(1);
            }}
          />
          <Select
            label="الحالة"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as SaleStatus | "");
              setPage(1);
            }}
          >
            {statusOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
          <Input
            label="التاريخ"
            type="date"
            value={selectedDate}
            onChange={(e) => {
              const nextDate = e.target.value || formatDateInput();
              setSelectedDate(nextDate);
              setPage(1);
            }}
          />
          <div className="flex items-end gap-2">
            <Button variant="outline" onClick={resetFilters} className="flex-1">
              <X className="h-4 w-4" />
              إعادة تعيين
            </Button>
            <RefreshButton onRefresh={() => refetch()} isFetching={isFetching} />
          </div>
        </div>

        {isLoading ? (
          <PageSpinner />
        ) : sales.length === 0 ? (
          <EmptyState icon={Receipt} title="لا توجد فواتير مطابقة" />
        ) : (
          <>
            <Table>
              <THead>
                <TR>
                  <TH>رقم الفاتورة</TH>
                  <TH>التاريخ</TH>
                  <TH>عدد الأصناف</TH>
                  <TH>طريقة الدفع</TH>
                  <TH>الإجمالي</TH>
                  <TH>الحالة</TH>
                  <TH className="text-left">إجراءات</TH>
                </TR>
              </THead>
              <TBody>
                {sales.map((sale) => (
                  <TR key={sale._id} className="cursor-pointer" onClick={() => setSelectedSaleId(sale._id)}>
                    <TD className="font-semibold text-brand-700">{sale.invoiceNumber}</TD>
                    <TD className="text-ink-500">{formatDateTime(sale.createdAt)}</TD>
                    <TD>{sale.items.length}</TD>
                    <TD>{paymentLabel[sale.paymentType] || sale.paymentType}</TD>
                    <TD className="font-semibold">{formatCurrency(sale.total)}</TD>
                    <TD>
                      <Badge variant={statusBadge[sale.status] || "neutral"}>
                        {statusOptions.find((s) => s.value === sale.status)?.label || sale.status}
                      </Badge>
                    </TD>
                    <TD onClick={(e) => e.stopPropagation()}>
                      {isAdmin && sale.status === "completed" && (
                        <Button variant="ghost" size="sm" onClick={() => setCancellingId(sale._id)}>
                          إلغاء
                        </Button>
                      )}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
            {data?.pagination && <Pagination pagination={data.pagination} onPageChange={setPage} />}
          </>
        )}
        {isFetching && !isLoading && (
          <p className="border-t border-ink-100 px-4 py-2 text-xs text-ink-400">جاري التحديث...</p>
        )}
      </Card>

      <SaleDetailModal
        saleId={selectedSaleId}
        allowCancel={isAdmin}
        onClose={() => setSelectedSaleId(null)}
        onCancelled={() => selectedSaleId && setCancellingId(selectedSaleId)}
      />

      <ConfirmDialog
        open={!!cancellingId}
        title="هل تريد إلغاء هذه الفاتورة؟"
        description="سيتم إرجاع كميات الأصناف إلى المخزون ولا يمكن التراجع عن هذا الإجراء."
        confirmLabel="إلغاء الفاتورة"
        loading={cancelMutation.isPending}
        onConfirm={() => cancellingId && cancelMutation.mutate(cancellingId)}
        onCancel={() => setCancellingId(null)}
      />
    </div>
  );
}
