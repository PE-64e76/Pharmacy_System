import { z } from "zod";

// A required numeric field that starts empty (not "0"). Kept as a plain string end-to-end
// (no z.coerce) so the resolver's input/output types stay identical — mixing z.coerce.number()
// with .refine() inside a union gives @hookform/resolvers a resolver whose inferred input type
// no longer matches the plain output type passed to useForm<T>(), which TypeScript rejects.
// The numeric conversion happens explicitly in each page's normalize*Payload() before the API
// call, exactly where it already coerces other fields (e.g. stripsPerBox) to numbers.
function requiredNumberString(requiredMessage: string, minMessage: string, min = 0) {
  return z
    .string()
    .refine((value) => value.trim() !== "", { message: requiredMessage })
    .refine((value) => !Number.isNaN(Number(value)), { message: minMessage })
    .refine((value) => Number(value) >= min, { message: minMessage });
}

export const medicineFormSchema = z.object({
  name: z.string().min(2, "اسم الدواء يجب أن يكون حرفين على الأقل").max(100),
  price: requiredNumberString("السعر مطلوب", "السعر يجب أن يكون رقمًا موجبًا"),
  quantity: requiredNumberString("الكمية مطلوبة", "الكمية يجب أن تكون رقمًا موجبًا"),
  barcode: z.string().trim().max(50).optional().or(z.literal("")),
  stripsPerBox: z
    .union([z.coerce.number<number>().int().min(1).max(1000), z.literal("")])
    .optional(),
  packagingUnit: z.string().trim().max(30).optional().or(z.literal("")),
});

export type MedicineFormValues = z.infer<typeof medicineFormSchema>;

export const serviceFormSchema = z.object({
  name: z.string().min(2, "اسم الخدمة يجب أن يكون حرفين على الأقل").max(100),
  price: requiredNumberString("السعر مطلوب", "السعر يجب أن يكون رقمًا موجبًا"),
});
export type ServiceFormValues = z.infer<typeof serviceFormSchema>;
