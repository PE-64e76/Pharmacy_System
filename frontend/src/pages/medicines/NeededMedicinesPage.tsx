import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Barcode as BarcodeIcon, ClipboardList } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { SearchInput } from "@/components/ui/SearchInput";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/Table";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageSpinner } from "@/components/ui/Spinner";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { MedicineFormModal } from "@/components/shared/MedicineFormModal";
import { useToast } from "@/components/ui/Toast";
import { neededMedicineApi } from "@/api/neededMedicine";
import { extractErrorMessage } from "@/api/client";
import { invalidateCatalogDependents } from "@/lib/invalidateCatalogDependents";
import { formatCurrency, stockLabel, packagingLabel, DEFAULT_PACKAGING_UNIT } from "@/lib/utils";
import type { NeededMedicine } from "@/types";
import type { MedicineFormValues } from "@/lib/formSchemas";

export function NeededMedicinesPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<NeededMedicine | null>(null);
  const [deleting, setDeleting] = useState<NeededMedicine | null>(null);

  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["needed-medicines", { search, page }],
    queryFn: async () => {
      const { data } = await neededMedicineApi.list({ search: search || undefined, page, limit: 20 });
      return data.data;
    },
    placeholderData: (prev) => prev,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["needed-medicines"] });
    // POS search results embed price/stock/name/active-status for all three catalogs, so
    // any needed-medicine change can make them stale too.
    queryClient.invalidateQueries({ queryKey: ["pos-search"] });
  };
  const invalidateAfterRename = () => {
    invalidate();
    invalidateCatalogDependents(queryClient);
  };

  const createMutation = useMutation({
    mutationFn: (values: MedicineFormValues) => neededMedicineApi.create(normalizePayload(values)),
    onSuccess: () => {
      showToast("تمت إضافة الدواء المطلوب");
      setFormOpen(false);
      invalidate();
    },
    onError: (err) => showToast(extractErrorMessage(err), "error"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, values }: { id: string; values: MedicineFormValues; }) =>
      neededMedicineApi.update(id, normalizePayload(values)),
    onSuccess: () => {
      showToast("تم تحديث البيانات بنجاح");
      setFormOpen(false);
      setEditing(null);
      invalidateAfterRename();
    },
    onError: (err) => showToast(extractErrorMessage(err), "error"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => neededMedicineApi.remove(id),
    onSuccess: () => {
      showToast("تم حذف الطلب بنجاح");
      setDeleting(null);
      invalidate();
    },
    onError: (err) => showToast(extractErrorMessage(err), "error"),
  });

  const items = data?.neededMedicines || [];

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold text-ink-900">الأدوية المطلوبة</h1>
          <p className="text-sm text-ink-500">أدوية طلبها الطبيب لعميل ولم تكن متوفرة بالمخزون</p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          إضافة طلب
        </Button>
      </div>

      <Card>
        <div className="flex items-center gap-3 border-b border-ink-100 p-4">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="بحث بالاسم أو الباركود..."
            className="max-w-sm"
          />
          <div className="flex items-center gap-2">
            {isFetching && !isLoading && <span className="text-xs text-ink-400">جاري التحديث...</span>}
            <RefreshButton onRefresh={() => refetch()} isFetching={isFetching} />
          </div>
        </div>

        {isLoading ? (
          <PageSpinner />
        ) : items.length === 0 ? (
          <EmptyState icon={ClipboardList} title="لا توجد أدوية مطلوبة حاليًا" />
        ) : (
          <>
            <Table>
              <THead>
                <TR>
                  <TH>الاسم</TH>
                  <TH>الباركود</TH>
                  <TH>السعر</TH>
                  <TH>الكمية</TH>
                  <TH>وحدة التعبئة</TH>
                  <TH className="text-left">إجراءات</TH>
                </TR>
              </THead>
              <TBody>
                {items.map((item) => (
                  <TR key={item._id}>
                    <TD className="font-semibold text-ink-900">{item.name}</TD>
                    <TD className="text-ink-500">
                      {item.barcode ? (
                        <span className="inline-flex items-center gap-1">
                          <BarcodeIcon className="h-3.5 w-3.5" />
                          {item.barcode}
                        </span>
                      ) : (
                        "—"
                      )}
                    </TD>
                    <TD>{formatCurrency(item.price)}</TD>
                    <TD>{stockLabel(item)}</TD>
                    <TD className="text-ink-500">{packagingLabel(item.packagingUnit)}</TD>
                    <TD>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setEditing(item);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleting(item)}>
                          <Trash2 className="h-4 w-4 text-danger-600" />
                        </Button>
                      </div>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
            {data?.pagination && <Pagination pagination={data.pagination} onPageChange={setPage} />}
          </>
        )}
      </Card>

      <MedicineFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        initialValues={editing}
        submitting={createMutation.isPending || updateMutation.isPending}
        title={editing ? "تعديل الدواء المطلوب" : "إضافة دواء مطلوب"}
        onSubmit={async (values) => {
          if (editing) {
            await updateMutation.mutateAsync({ id: editing._id, values });
          } else {
            await createMutation.mutateAsync(values);
          }
        }}
      />

      <ConfirmDialog
        open={!!deleting}
        title={`هل تريد حذف "${deleting?.name}"؟`}
        description="سيتم حذف هذا الطلب نهائيًا."
        confirmLabel="حذف"
        loading={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting._id)}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}

function normalizePayload(values: MedicineFormValues) {
  const packagingUnit = typeof values.packagingUnit === "string"
    ? values.packagingUnit.trim()
    : "";

  return {
    name: values.name,
    price: Number(values.price),
    quantity: Number(values.quantity),
    barcode: values.barcode || undefined,
    stripsPerBox:
      values.stripsPerBox === "" || values.stripsPerBox === undefined
        ? undefined
        : Number(values.stripsPerBox),
    packagingUnit: packagingUnit || DEFAULT_PACKAGING_UNIT,
  };
}
