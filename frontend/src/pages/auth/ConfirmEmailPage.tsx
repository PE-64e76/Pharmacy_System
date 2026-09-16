import { useEffect, useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { Mail } from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Input } from "@/components/ui/Input";
import { OtpInput } from "@/components/ui/OtpInput";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { authApi } from "@/api/auth";
import { extractErrorMessage } from "@/api/client";

const RESEND_COOLDOWN = 60;

export function ConfirmEmailPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [email, setEmail] = useState((location.state as { email?: string })?.email || "");
  const [otp, setOtp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((c) => c - 1), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleConfirm = async () => {
    setError("");
    if (!email) {
      setError("يرجى إدخال البريد الإلكتروني");
      return;
    }
    if (otp.length !== 6) {
      setError("يرجى إدخال الرمز المكوّن من ٦ أرقام");
      return;
    }
    setSubmitting(true);
    try {
      await authApi.confirmEmail({ email, otp });
      showToast("تم تفعيل بريدك الإلكتروني بنجاح");
      navigate("/login", { replace: true });
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!email) {
      setError("يرجى إدخال البريد الإلكتروني");
      return;
    }
    setResending(true);
    try {
      await authApi.resendConfirmEmail({ email });
      showToast("تم إرسال رمز جديد إلى بريدك الإلكتروني");
      setCooldown(RESEND_COOLDOWN);
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      title="تفعيل البريد الإلكتروني"
      description="أدخل الرمز المكوّن من ٦ أرقام المُرسل إلى بريدك الإلكتروني"
    >
      <div className="space-y-5">
        <Input
          label="البريد الإلكتروني"
          type="email"
          icon={<Mail className="h-4 w-4" />}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />

        <div>
          <p className="mb-2 text-sm font-medium text-ink-700">رمز التحقق</p>
          <OtpInput value={otp} onChange={setOtp} error={error} />
        </div>

        <Button className="w-full" size="lg" loading={submitting} onClick={handleConfirm}>
          تفعيل الحساب
        </Button>

        <div className="text-center text-sm text-ink-500">
          لم يصلك الرمز؟{" "}
          <button
            type="button"
            disabled={cooldown > 0 || resending}
            onClick={handleResend}
            className="font-semibold text-brand-600 hover:underline disabled:cursor-not-allowed disabled:text-ink-400 disabled:no-underline"
          >
            {cooldown > 0 ? `إعادة الإرسال بعد ${cooldown} ثانية` : "إعادة إرسال الرمز"}
          </button>
        </div>
      </div>

      <p className="mt-6 text-center text-sm text-ink-500">
        <Link to="/login" className="font-semibold text-brand-600 hover:underline">
          العودة لتسجيل الدخول
        </Link>
      </p>
    </AuthLayout>
  );
}
