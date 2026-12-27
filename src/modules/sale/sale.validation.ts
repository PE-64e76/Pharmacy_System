import { z } from "zod";
import { generalValidationFields } from "../../common/validation";
import { PaymentTypeEnum, SaleStatusEnum } from "../../common/enum";

export const createSale = {
    body: z.strictObject({
        items: z.array(z.strictObject({
            medicineId: generalValidationFields.id,
            quantity: z.number({ error: "Quantity is required" }).int().min(1),
            source: z.enum(["medicine", "neededMedicine", "service"]).default("medicine"),
            unit: z.enum(["box", "strip"]).default("box"),
        })).min(1, { error: "Sale must have at least one item" }),
        discount: z.number().min(0).default(0),
        paymentType: z.enum(PaymentTypeEnum).default(PaymentTypeEnum.Cash),
        notes: z.string().max(500).optional(),
        requestId: z.string().min(16).max(64).optional(),
    })
};

export const saleId = {
    params: z.strictObject({
        id: generalValidationFields.id
    })
};

export const listSales = {
    query: z.strictObject({
        status: z.enum(SaleStatusEnum).optional(),
        startDate: z.iso.date().optional(),
        endDate: z.iso.date().optional(),
        invoiceNumber: z.string().optional(),
        page: z.coerce.number().min(1).optional(),
        limit: z.coerce.number().min(1).max(100).optional(),
    })
};

export const dailyReport = {
    query: z.strictObject({
        date: z.iso.date().optional(),
    })
};
