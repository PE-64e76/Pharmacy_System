import { z } from "zod";
import { generalValidationFields } from "../../common/validation";

const serviceBody = {
    name: z.string({ error: "Service name is required" }).min(2).max(100),
    price: z.number({ error: "Price is required" }).min(0),
};

export const createService = {
    body: z.strictObject(serviceBody)
};

export const updateService = {
    params: z.strictObject({
        id: generalValidationFields.id
    }),
    body: z.strictObject({
        name: serviceBody.name.optional(),
        price: serviceBody.price.optional(),
        isActive: z.boolean().optional(),
    })
};

export const serviceId = {
    params: z.strictObject({
        id: generalValidationFields.id
    })
};

export const listServices = {
    query: z.strictObject({
        search: z.string().optional(),
        page: z.coerce.number().min(1).optional(),
        limit: z.coerce.number().min(1).max(100).optional(),
    })
};
