import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { medicineFormSchema, type MedicineFormValues } from "@/lib/formSchemas";
import { DEFAULT_PACKAGING_UNIT } from "@/lib/utils";
import type { Medicine, NeededMedicine } from "@/types";

interface MedicineFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: MedicineFormValues) => Promise<void> | void;
  initialValues?: Medicine | NeededMedicine | null;
  submitting?: boolean;
  title: string;
}

const emptyValues: MedicineFormValues = {
  name: "",
  price: "",
  quantity: "",
  barcode: "",
  stripsPerBox: "",
  packagingUnit: DEFAULT_PACKAGING_UNIT,
};

export function MedicineFormModal({
  open,
  onClose,
  onSubmit,
  initialValues,
  submitting,
  title,
}: MedicineFormModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<MedicineFormValues>({
    resolver: zodResolver(medicineFormSchema),
    defaultValues: emptyValues,
  });

  const formId = "medicine-form";

  const quantityValue = Number(watch("quantity") || 0);
  const stripsPerBoxValue = Number(watch("stripsPerBox") || 0);
  const quantityPreview =
    stripsPerBoxValue > 1 && quantityValue >= 0
      ? (() => {
        const boxes = Math.floor(quantityValue / stripsPerBoxValue);
        const remainder = quantityValue % stripsPerBoxValue;
        return remainder > 0
          ? `${boxes} علبة + ${remainder} شريط`
          : `${boxes} علبة`;
      })()
      : null;

  useEffect(() => {
    if (!open) return;
    if (initialValues) {
      reset({
        name: initialValues.name,
        price: String(initialValues.price),
        quantity: String(initialValues.quantity),
        barcode: initialValues.barcode || "",
        stripsPerBox: initialValues.stripsPerBox || "",
        packagingUnit: initialValues.packagingUnit?.trim() ? initialValues.packagingUnit.trim() : DEFAULT_PACKAGING_UNIT,
      });
    } else {
      reset(emptyValues);
    }
  }, [open, initialValues, reset]);

  const submit = handleSubmit(async (values) => {
    await onSubmit(values);
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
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
      <form id={formId} onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
        <div className="sm:col-span-2">
          <Input
            label="اسم الدواء"
            placeholder="مثال: بنادول اكسترا"
            error={errors.name?.message}
            {...register("name")}
          />
        </div>

        <Input
          label="السعر (للعلبة)"
          type="number"
          step="0.01"
          min="0"
          placeholder="0.00"
          error={errors.price?.message}
          {...register("price")}
        />

        <div className="sm:col-span-2">
          <Input
            label="الكمية المتاحة"
            type="number"
            min="0"
            placeholder="0"
            hint="بالشرائط إن كان الدواء يُباع بالشريط، أو بالوحدة/العلبة غير ذلك"
            error={errors.quantity?.message}
            {...register("quantity")}
          />
          {quantityPreview && (
            <div className="mt-2 rounded-lg border border-brand-100 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700">
              التوزيع الحالي: {quantityPreview}
            </div>
          )}
        </div>

        <Input label="الباركود (اختياري)" placeholder="غير مطلوب" {...register("barcode")} />

        <Input
          label="عدد الشرائط في العلبة (اختياري)"
          type="number"
          min="1"
          max="1000"
          placeholder="اتركه فارغًا إذا لا يُباع بالشريط"
          error={errors.stripsPerBox?.message}
          {...register("stripsPerBox")}
        />

        <div className="sm:col-span-2">
          <Input
            label="وحدة التعبئة (اختياري)"
            placeholder="علبة (افتراضي) — أو زجاجة، أنبوبة..."
            hint='إن تركته فارغًا سيتم استخدام "علبة" كافتراضي'
            {...register("packagingUnit")}
          />
        </div>

      </form>
    </Dialog>
  );
}
