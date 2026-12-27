import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { userApi } from "@/api/auth";
import { extractErrorMessage } from "@/api/client";
import { signupSchema, type SignupFormValues } from "@/lib/authSchemas";

export function AddCashierDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { showToast } = useToast();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SignupFormValues>({ resolver: zodResolver(signupSchema) });

  const close = () => {
    reset();
    onClose();
  };

  const createMutation = useMutation({
    mutationFn: userApi.createCashier,
    onSuccess: () => {
      showToast("تم إنشاء حساب الكاشير");
      close();
    },
    onError: (err) => showToast(extractErrorMessage(err), "error"),
  });

  return (
    <Dialog
      open={open}
      onClose={close}
      title="إضافة كاشير"
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={close} disabled={createMutation.isPending}>
            إلغاء
          </Button>
          <Button type="submit" form="cashier-form" loading={createMutation.isPending}>
            حفظ
          </Button>
        </>
      }
    >
      <form id="cashier-form" onSubmit={handleSubmit((values) => createMutation.mutate(values))} className="space-y-4" noValidate>
        <Input label="الاسم الكامل" placeholder="الاسم الأول والأخير" error={errors.username?.message} {...register("username")} />
        <Input label="البريد الإلكتروني" type="email" error={errors.email?.message} {...register("email")} />
        <PasswordInput
          label="كلمة المرور"
          hint="٨ أحرف على الأقل، حرف كبير وصغير ورمز خاص"
          error={errors.password?.message}
          {...register("password")}
        />
        <PasswordInput label="تأكيد كلمة المرور" error={errors.confirmPassword?.message} {...register("confirmPassword")} />
      </form>
    </Dialog>
  );
}
