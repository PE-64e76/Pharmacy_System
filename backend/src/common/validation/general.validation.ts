import { z } from "zod";

export const generalValidationFields = {
    email: z.email({ error: "Invalid email address" }),
    password: z.string({ error: "Password is required" })
        .regex(/^(?=.*[a-z]){1,}(?=.*[A-Z]){1,}(?=.*\W){1,}[\w\W\d].{8,25}$/,
            { message: "Password must be 8 characters or more and contain at least one A-Z letter and 1-9 and a special character" }),
    confirmPassword: z.string({ error: "Confirm password is required" }),
    username: z.string({ error: "Username is required" })
        .min(4, { message: "Username must be at least 4 characters" })
        .max(51)
        .refine((value) => value.trim().split(/\s+/).length >= 2, {
            message: "Username must include a first and last name separated by a space"
        }),
    otp: z.string().regex(new RegExp(/^\d{6}$/)),
    id: z.string({ error: "Id is required" }).regex(/^[0-9a-fA-F]{24}$/, { message: "Invalid id format" }),

};
