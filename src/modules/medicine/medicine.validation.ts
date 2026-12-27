import { z } from "zod";
import { generalValidationFields } from "../../common/validation";
import { DEFAULT_PACKAGING_UNIT, normalizePackagingUnitInput } from "../../common/utils/packaging";

const medicineBody = {
    name: z.string({ error: "Medicine name is required" }).min(2).max(100),
    price: z.number({ error: "Price is required" }).min(0),
    // For a strip-split medicine, this is the TOTAL number of individual strips in stock
    // (e.g. 5 boxes of 3 = 15), not the box count. See IMedicine for details.
    quantity: z.number({ error: "Quantity is required" }).min(0).default(0),
    barcode: z.string().trim().min(1).max(50).optional(),
    // Set only for medicines that are sold both as a full box and as individual strips.
    stripsPerBox: z.number().int().min(1).max(1000).optional(),
    // Free-text name for the whole/sealed unit (e.g. "زجاجة", "أنبوب") — falls back to
    // "علبة" wherever displayed if left empty.
    packagingUnit: z.preprocess(normalizePackagingUnitInput, z.string().trim().min(1).max(30)),
};

export const createMedicine = {
    body: z.strictObject({
        ...medicineBody,
        packagingUnit: z.preprocess((value) => value === undefined ? DEFAULT_PACKAGING_UNIT : normalizePackagingUnitInput(value), z.string().trim().min(1).max(30)).optional(),
    })
};

export const updateMedicine = {
    params: z.strictObject({
        id: generalValidationFields.id
    }),
    body: z.strictObject({
        name: medicineBody.name.optional(),
        price: medicineBody.price.optional(),
        quantity: medicineBody.quantity.optional(),
        barcode: medicineBody.barcode,
        stripsPerBox: medicineBody.stripsPerBox,
        packagingUnit: z.preprocess((value) => value === undefined ? undefined : normalizePackagingUnitInput(value), z.string().trim().min(1).max(30)).optional(),
        isActive: z.boolean().optional(),
    })
};

export const medicineId = {
    params: z.strictObject({
        id: generalValidationFields.id
    })
};

export const medicineByBarcode = {
    params: z.strictObject({
        barcode: z.string({ error: "Barcode is required" })
    })
};

export const listMedicines = {
    query: z.strictObject({
        search: z.string().optional(),
        page: z.coerce.number().min(1).optional(),
        limit: z.coerce.number().min(1).max(100).optional(),
    })
};
