import { z } from "zod";
import { RoleEnum } from "../../common/enum";
import { generalValidationFields } from "../../common/validation";

export const updateAccount = {
    params: z.strictObject({
        id: generalValidationFields.id
    }),
    body: z.strictObject({
        role: z.enum(RoleEnum).optional(),
        isActive: z.boolean().optional(),
    }).refine((data) => data.role !== undefined || data.isActive !== undefined, { error: "Nothing to update" })
};
