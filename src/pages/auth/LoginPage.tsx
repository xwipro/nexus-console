import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { FormAlert } from "@/components/ui/FormAlert";
import { TextField } from "@/components/ui/TextField";
import { ApiError } from "@/lib/auth-api";
import { useAuth } from "@/lib/auth";
import { useDocumentTitle } from "@/lib/use-document-title";
import { validateEmail } from "@/lib/validation";
import { ArrowRight, Lock, Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

export function LoginPage() {
  useDocumentTitle("登录");

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = (location.state as { from?: string } | null)?.from ?? "/dashboard";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const emailError = validateEmail(email);
    const passwordError = password ? null : "请输入密码";
    if (emailError || passwordError) {
      setErrors({ email: emailError ?? undefined, password: passwordError ?? undefined });
      setFormError(null);
      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      await login({ email, password }, remember);
      // 进控制台前先把图表库拉下来，概览页的图表才不用等一次网络往返
      void import("@/lib/echarts");
      navigate(redirectTo, { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.field === "email" || error.field === "password") {
          setErrors((prev) => ({ ...prev, [error.field as "email" | "password"]: error.message }));
        } else {
          setFormError(error.message);
        }
      } else {
        setFormError("网络异常，请检查连接后重试");
      }
      setSubmitting(false);
    }
  }

  return (
    <div>
      <h1 className="text-[22px] font-semibold tracking-[-0.01em] text-white">登录</h1>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <TextField
          label="企业邮箱"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoFocus
          placeholder="you@company.com"
          icon={<Mail size={16} />}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
          }}
          error={errors.email}
        />

        <TextField
          label="密码"
          revealable
          autoComplete="current-password"
          placeholder="输入登录密码"
          icon={<Lock size={16} />}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
          }}
          error={errors.password}
          labelAction={
            <Link
              to="/forgot-password"
              className="text-[12.5px] text-ink-faint transition hover:text-accent-soft"
            >
              忘记密码？
            </Link>
          }
        />

        <Checkbox checked={remember} onChange={setRemember}>
          在此设备保持登录
        </Checkbox>

        {formError && <FormAlert tone="error">{formError}</FormAlert>}

        <Button
          type="submit"
          size="lg"
          block
          loading={submitting}
          trailingIcon={<ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />}
        >
          {submitting ? "正在验证…" : "登录"}
        </Button>
      </form>
    </div>
  );
}