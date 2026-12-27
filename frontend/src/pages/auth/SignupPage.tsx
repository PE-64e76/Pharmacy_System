import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, User } from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { authApi } from "@/api/auth";
import { extractErrorMessage } from "@/api/client";
import { signupSchema, type SignupFormValues } from "@/lib/authSchemas";

export function SignupPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupFormValues>({ resolver: zodResolver(signupSchema) });

  const onSubmit = async (values: SignupFormValues) => {
    setSubmitting(true);
    try {
      await authApi.signup(values);
      showToast("تم إنشاء الحساب! تحقق من بريدك الإلكتروني لتفعيله");
      navigate("/confirm-email", { state: { email: values.email } });
    } catch (error) {
      showToast(extractErrorMessage(error), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="إنشاء حساب جديد" description="لإنشاء حساب المدير أول مرة فقط، وبعدها يضيف المدير حسابات الكاشير">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="الاسم الكامل"
          placeholder="الاسم الأول والأخير"
          icon={<User className="h-4 w-4" />}
          hint="يجب إدخال الاسم الأول والأخير مفصولين بمسافة"
          error={errors.username?.message}
          {...register("username")}
        />
        <Input
          label="البريد الإلكتروني"
          type="email"
          placeholder="you@example.com"
          icon={<Mail className="h-4 w-4" />}
          error={errors.email?.message}
          {...register("email")}
        />
        <PasswordInput
          label="كلمة المرور"
          placeholder="••••••••"
          hint="٨ أحرف على الأقل، حرف كبير وصغير ورمز خاص"
          error={errors.password?.message}
          {...register("password")}
        />
        <PasswordInput
          label="تأكيد كلمة المرور"
          placeholder="••••••••"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />

        <Button type="submit" className="w-full" size="lg" loading={submitting}>
          إنشاء الحساب
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-500">
        لديك حساب بالفعل؟{" "}
        <Link to="/login" className="font-semibold text-brand-600 hover:underline">
          تسجيل الدخول
        </Link>
      </p>
    </AuthLayout>
  );
}
