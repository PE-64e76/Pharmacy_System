import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Barcode as BarcodeIcon, Pill } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { SearchInput } from "@/components/ui/SearchInput";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/Table";
import { Pagination } from "@/components/ui/Pagination";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageSpinner } from "@/components/ui/Spinner";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { MedicineFormModal } from "@/components/shared/MedicineFormModal";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/AuthContext";
import { medicineApi } from "@/api/medicine";
import { extractErrorMessage } from "@/api/client";
import { invalidateCatalogDependents } from "@/lib/invalidateCatalogDependents";
import { formatCurrency, stockLabel, packagingLabel, DEFAULT_PACKAGING_UNIT } from "@/lib/utils";
import type { Medicine } from "@/types";
import type { MedicineFormValues } from "@/lib/formSchemas";

export function MedicinesPage() {
  const { isAdmin } = useAuth();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Medicine | null>(null);
  const [deleting, setDeleting] = useState<Medicine | null>(null);

  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["medicines", { search, page }],
    queryFn: async () => {
      const { data } = await medicineApi.list({ search: search || undefined, page, limit: 20 });
      return data.data;
    },
    placeholderData: (prev) => prev,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["medicines"] });
    // POS search results embed price/stock/name/active-status for all three catalogs, so
    // any medicine change can make them stale too.
    queryClient.invalidateQueries({ queryKey: ["pos-search"] });
  };
  const invalidateAfterRename = () => {
    invalidate();
    invalidateCatalogDependents(queryClient);
  };

  const createMutation = useMutation({
    mutationFn: (values: MedicineFormValues) =>
      medicineApi.create(normalizePayload(values)),
    onSuccess: () => {
      showToast("تم إضافة الدواء بنجاح");
      setFormOpen(false);
      invalidate();
    },
    onError: (err) => showToast(extractErrorMessage(err), "error"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, values }: { id: string; values: MedicineFormValues; }) =>
      medicineApi.update(id, normalizePayload(values)),
    onSuccess: () => {
      showToast("تم تحديث الدواء بنجاح");
      setFormOpen(false);
      setEditing(null);
      invalidateAfterRename();
    },
    onError: (err) => showToast(extractErrorMessage(err), "error"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => medicineApi.remove(id),
    onSuccess: () => {
      showToast("تم حذف الدواء بنجاح");
      setDeleting(null);
      invalidate();
    },
    onError: (err) => showToast(extractErrorMessage(err), "error"),
  });

  const medicines = data?.medicines || [];

  const activeCount = medicines.filter((medicine) => medicine.isActive).length;
  const lowStockCount = medicines.filter((medicine) => medicine.quantity === 0).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold text-ink-900">إدارة الأدوية</h1>
          <p className="text-sm text-ink-500">إضافة وتعديل وإدارة مخزون الأدوية</p>
        </div>
        {isAdmin && (
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            إضافة دواء
          </Button>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-ink-100 bg-white p-4 shadow-sm">
          <p className="text-xs text-ink-500">إجمالي الأدوية</p>
          <p className="mt-2 text-2xl font-extrabold text-ink-900">{medicines.length}</p>
        </div>
        <div className="rounded-xl border border-brand-100 bg-brand-50 p-4 shadow-sm">
          <p className="text-xs text-brand-700">نشط</p>
          <p className="mt-2 text-2xl font-extrabold text-brand-800">{activeCount}</p>
        </div>
        <div className="rounded-xl border border-danger-100 bg-danger-50 p-4 shadow-sm">
          <p className="text-xs text-danger-700">منتهي من المخزون</p>
          <p className="mt-2 text-2xl font-extrabold text-danger-700">{lowStockCount}</p>
        </div>
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 sm:flex-row sm:items-center sm:justify-between">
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
        ) : medicines.length === 0 ? (
          <EmptyState
            icon={Pill}
            title="لا توجد أدوية"
            description="ابدأ بإضافة أول دواء إلى المخزون"
            action={
              isAdmin && (
                <Button onClick={() => setFormOpen(true)}>
                  <Plus className="h-4 w-4" />
                  إضافة دواء
                </Button>
              )
            }
          />
        ) : (
          <>
            <Table>
              <THead>
                <TR>
                  <TH>الاسم</TH>
                  <TH>الباركود</TH>
                  <TH>السعر</TH>
                  <TH>الكمية المتاحة</TH>
                  <TH>وحدة التعبئة</TH>
                  <TH>الحالة</TH>
                  {isAdmin && <TH className="text-left">إجراءات</TH>}
                </TR>
              </THead>
              <TBody>
                {medicines.map((medicine) => (
                  <TR key={medicine._id}>
                    <TD className="font-semibold text-ink-900">
                      {medicine.name}
                      {medicine.stripsPerBox && medicine.stripsPerBox > 1 && (
                        <span className="ml-2 text-xs font-normal text-ink-400">
                          ({medicine.stripsPerBox} شريط/{packagingLabel(medicine.packagingUnit)})
                        </span>
                      )}
                    </TD>
                    <TD className="text-ink-500">
                      {medicine.barcode ? (
                        <span className="inline-flex items-center gap-1">
                          <BarcodeIcon className="h-3.5 w-3.5" />
                          {medicine.barcode}
                        </span>
                      ) : (
                        "—"
                      )}
                    </TD>
                    <TD>
                      {formatCurrency(medicine.price)}
                      {medicine.pricePerStrip !== undefined && (
                        <span className="block text-xs text-ink-400">
                          {formatCurrency(medicine.pricePerStrip)}/شريط
                        </span>
                      )}
                    </TD>
                    <TD>
                      <span className={medicine.quantity === 0 ? "font-semibold text-danger-600" : ""}>
                        {stockLabel(medicine)}
                      </span>
                    </TD>
                    <TD className="text-ink-500">{packagingLabel(medicine.packagingUnit)}</TD>
                    <TD>
                      <Badge variant={medicine.isActive ? "success" : "neutral"}>
                        {medicine.isActive ? "نشط" : "غير نشط"}
                      </Badge>
                    </TD>
                    {isAdmin && (
                      <TD>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setEditing(medicine);
                              setFormOpen(true);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => setDeleting(medicine)}>
                            <Trash2 className="h-4 w-4 text-danger-600" />
                          </Button>
                        </div>
                      </TD>
                    )}
                  </TR>
                ))}
              </TBody>
            </Table>
            {data?.pagination && (
              <Pagination pagination={data.pagination} onPageChange={setPage} />
            )}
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
        title={editing ? "تعديل بيانات الدواء" : "إضافة دواء جديد"}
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
        description="سيتم إخفاء الدواء من القوائم، ويمكن استرجاعه لاحقًا من قاعدة البيانات."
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
    stripsPerBox: values.stripsPerBox === "" || values.stripsPerBox === undefined
      ? undefined
      : Number(values.stripsPerBox),
    packagingUnit: packagingUnit || DEFAULT_PACKAGING_UNIT,
  };
}
