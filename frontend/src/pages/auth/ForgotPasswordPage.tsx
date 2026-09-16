import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, CheckCircle2 } from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { OtpInput } from "@/components/ui/OtpInput";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { authApi } from "@/api/auth";
import { extractErrorMessage } from "@/api/client";
import { passwordSchema } from "@/lib/authSchemas";

type Step = "email" | "otp" | "reset" | "done";

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleRequestCode = async () => {
    setError("");
    if (!email) {
      setError("يرجى إدخال البريد الإلكتروني");
      return;
    }
    setSubmitting(true);
    try {
      await authApi.requestForgotPasswordCode({ email });
      showToast("تم إرسال رمز التحقق إلى بريدك الإلكتروني");
      setStep("otp");
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError("");
    if (otp.length !== 6) {
      setError("يرجى إدخال الرمز المكوّن من ٦ أرقام");
      return;
    }
    setSubmitting(true);
    try {
      await authApi.verifyForgotPasswordCode({ email, otp });
      setStep("reset");
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async () => {
    setError("");
    const parsed = passwordSchema.safeParse(password);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "كلمة المرور غير صالحة");
      return;
    }
    if (password !== confirmPassword) {
      setError("كلمة المرور غير متطابقة");
      return;
    }
    setSubmitting(true);
    try {
      await authApi.resetForgotPasswordCode({ email, otp, password });
      setStep("done");
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="استعادة كلمة المرور"
      description={
        step === "email"
          ? "أدخل بريدك الإلكتروني لإرسال رمز التحقق"
          : step === "otp"
          ? "أدخل الرمز المُرسل إلى بريدك الإلكتروني"
          : step === "reset"
          ? "أدخل كلمة المرور الجديدة"
          : undefined
      }
    >
      {step === "email" && (
        <div className="space-y-5">
          <Input
            label="البريد الإلكتروني"
            type="email"
            icon={<Mail className="h-4 w-4" />}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            error={error}
          />
          <Button className="w-full" size="lg" loading={submitting} onClick={handleRequestCode}>
            إرسال رمز التحقق
          </Button>
        </div>
      )}

      {step === "otp" && (
        <div className="space-y-5">
          <OtpInput value={otp} onChange={setOtp} error={error} />
          <Button className="w-full" size="lg" loading={submitting} onClick={handleVerifyOtp}>
            تأكيد الرمز
          </Button>
        </div>
      )}

      {step === "reset" && (
        <div className="space-y-4">
          <PasswordInput
            label="كلمة المرور الجديدة"
            hint="٨ أحرف على الأقل، حرف كبير وصغير ورمز خاص"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <PasswordInput
            label="تأكيد كلمة المرور"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={error}
          />
          <Button className="w-full" size="lg" loading={submitting} onClick={handleReset}>
            تعيين كلمة المرور
          </Button>
        </div>
      )}

      {step === "done" && (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success-100 text-success-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="font-bold text-ink-900">تم تغيير كلمة المرور بنجاح</p>
          <Button className="mt-2 w-full" size="lg" onClick={() => navigate("/login")}>
            الذهاب لتسجيل الدخول
          </Button>
        </div>
      )}

      {step !== "done" && (
        <p className="mt-6 text-center text-sm text-ink-500">
          <Link to="/login" className="font-semibold text-brand-600 hover:underline">
            العودة لتسجيل الدخول
          </Link>
        </p>
      )}
    </AuthLayout>
  );
}
