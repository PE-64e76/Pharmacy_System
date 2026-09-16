import { z } from "zod";

const passwordRegex = /^(?=.*[a-z]){1,}(?=.*[A-Z]){1,}(?=.*\W){1,}[\w\W\d].{8,25}$/;

export const emailSchema = z.string().email("البريد الإلكتروني غير صحيح");

export const passwordSchema = z
  .string()
  .regex(
    passwordRegex,
    "٨ أحرف على الأقل، تحتوي على حرف كبير وحرف صغير ورمز خاص"
  );

export const usernameSchema = z
  .string()
  .min(4, "الاسم يجب أن يكون ٤ أحرف على الأقل")
  .max(51)
  .refine((v) => v.trim().split(/\s+/).length >= 2, {
    message: "يرجى إدخال الاسم الأول والأخير مفصولين بمسافة",
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "كلمة المرور مطلوبة"),
});
export type LoginFormValues = z.infer<typeof loginSchema>;

export const signupSchema = z
  .object({
    username: usernameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, "تأكيد كلمة المرور مطلوب"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "كلمة المرور غير متطابقة",
    path: ["confirmPassword"],
  });
export type SignupFormValues = z.infer<typeof signupSchema>;
