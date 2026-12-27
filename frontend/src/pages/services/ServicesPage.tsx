import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Stethoscope } from "lucide-react";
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
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/AuthContext";
import { serviceApi } from "@/api/service";
import { extractErrorMessage } from "@/api/client";
import { invalidateCatalogDependents } from "@/lib/invalidateCatalogDependents";
import { formatCurrency } from "@/lib/utils";
import { serviceFormSchema, type ServiceFormValues } from "@/lib/formSchemas";
import type { Service } from "@/types";

export function ServicesPage() {
  const { isAdmin } = useAuth();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [deleting, setDeleting] = useState<Service | null>(null);

  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["services", { search, page }],
    queryFn: async () => {
      const { data } = await serviceApi.list({ search: search || undefined, page, limit: 20 });
      return data.data;
    },
    placeholderData: (prev) => prev,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["services"] });
    // POS search results embed price/name/active-status for all three catalogs, so any
    // service change can make them stale too.
    queryClient.invalidateQueries({ queryKey: ["pos-search"] });
  };
  const invalidateAfterRename = () => {
    invalidate();
    invalidateCatalogDependents(queryClient);
  };

  const createMutation = useMutation({
    mutationFn: (values: ServiceFormValues) => serviceApi.create(normalizeServicePayload(values)),
    onSuccess: () => {
      showToast("تمت إضافة الخدمة بنجاح");
      setFormOpen(false);
      invalidate();
    },
    onError: (err) => showToast(extractErrorMessage(err), "error"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, values }: { id: string; values: ServiceFormValues; }) =>
      serviceApi.update(id, normalizeServicePayload(values)),
    onSuccess: () => {
      showToast("تم تحديث الخدمة بنجاح");
      setFormOpen(false);
      setEditing(null);
      invalidateAfterRename();
    },
    onError: (err) => showToast(extractErrorMessage(err), "error"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => serviceApi.remove(id),
    onSuccess: () => {
      showToast("تم حذف الخدمة بنجاح");
      setDeleting(null);
      invalidate();
    },
    onError: (err) => showToast(extractErrorMessage(err), "error"),
  });

  const services = data?.services || [];

  const activeCount = services.filter((service) => service.isActive).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold text-ink-900">الخدمات</h1>
          <p className="text-sm text-ink-500">خدمات الصيدلية الثابتة السعر (وزن، قياس ضغط، ...)</p>
        </div>
        {isAdmin && (
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            إضافة خدمة
          </Button>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-ink-100 bg-white p-4 shadow-sm">
          <p className="text-xs text-ink-500">إجمالي الخدمات</p>
          <p className="mt-2 text-2xl font-extrabold text-ink-900">{services.length}</p>
        </div>
        <div className="rounded-2xl border border-brand-100 bg-brand-50 p-4 shadow-sm">
          <p className="text-xs text-brand-700">نشطة</p>
          <p className="mt-2 text-2xl font-extrabold text-brand-800">{activeCount}</p>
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
            placeholder="بحث عن خدمة..."
            className="max-w-sm"
          />
          <div className="flex items-center gap-2">
            {isFetching && !isLoading && <span className="text-xs text-ink-400">جاري التحديث...</span>}
            <RefreshButton onRefresh={() => refetch()} isFetching={isFetching} />
          </div>
        </div>

        {isLoading ? (
          <PageSpinner />
        ) : services.length === 0 ? (
          <EmptyState icon={Stethoscope} title="لا توجد خدمات مسجلة بعد" />
        ) : (
          <>
            <Table>
              <THead>
                <TR>
                  <TH>اسم الخدمة</TH>
                  <TH>السعر</TH>
                  <TH>الحالة</TH>
                  {isAdmin && <TH className="text-left">إجراءات</TH>}
                </TR>
              </THead>
              <TBody>
                {services.map((service) => (
                  <TR key={service._id}>
                    <TD className="font-semibold text-ink-900">{service.name}</TD>
                    <TD>{formatCurrency(service.price)}</TD>
                    <TD>
                      <Badge variant={service.isActive ? "success" : "neutral"}>
                        {service.isActive ? "نشطة" : "غير نشطة"}
                      </Badge>
                    </TD>
                    {isAdmin && (
                      <TD>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setEditing(service);
                              setFormOpen(true);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => setDeleting(service)}>
                            <Trash2 className="h-4 w-4 text-danger-600" />
                          </Button>
                        </div>
                      </TD>
                    )}
                  </TR>
                ))}
              </TBody>
            </Table>
            {data?.pagination && <Pagination pagination={data.pagination} onPageChange={setPage} />}
          </>
        )}
      </Card>

      <ServiceFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        initialValues={editing}
        submitting={createMutation.isPending || updateMutation.isPending}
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
        description="سيتم إخفاء الخدمة من القوائم."
        confirmLabel="حذف"
        loading={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting._id)}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}

function normalizeServicePayload(values: ServiceFormValues) {
  return { name: values.name, price: Number(values.price) };
}

function ServiceFormModal({
  open,
  onClose,
  onSubmit,
  initialValues,
  submitting,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: ServiceFormValues) => Promise<void>;
  initialValues?: Service | null;
  submitting?: boolean;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: { name: "", price: "" },
  });

  const formId = "service-form";

  useEffect(() => {
    if (!open) return;
    reset(initialValues ? { name: initialValues.name, price: String(initialValues.price) } : { name: "", price: "" });
  }, [open, initialValues, reset]);

  const submit = handleSubmit(onSubmit);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={initialValues ? "تعديل الخدمة" : "إضافة خدمة جديدة"}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            إلغاء
          </Button>
          <Button type="submit" form={formId} loading={submitting}>
            حفظ
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="space-y-4" noValidate>
        <Input
          label="اسم الخدمة"
          placeholder="مثال: قياس الضغط"
          error={errors.name?.message}
          {...register("name")}
        />
        <Input
          label="السعر"
          type="number"
          step="0.01"
          min="0"
          placeholder="0.00"
          error={errors.price?.message}
          {...register("price")}
        />
      </form>
    </Dialog>
  );
}
