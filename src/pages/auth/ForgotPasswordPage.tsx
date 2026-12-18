import { Button } from "@/components/ui/Button";
import { FormAlert } from "@/components/ui/FormAlert";
import { TextField } from "@/components/ui/TextField";
import { ApiError, requestPasswordReset } from "@/lib/auth-api";
import { useDocumentTitle } from "@/lib/use-document-title";
import { validateEmail } from "@/lib/validation";
import { ArrowLeft, Mail, MailCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

export function ForgotPasswordPage() {
  useDocumentTitle("找回密码");

  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function send(target: string) {
    setSubmitting(true);
    setFormError(null);
    try {
      await requestPasswordReset(target);
      setSentTo(target.trim());
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "网络异常，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const emailError = validateEmail(email);
    setError(emailError);
    if (emailError) return;
    await send(email);
  }

  if (sentTo) {
    return (
      <div className="text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-[18px] border border-emerald-400/25 bg-emerald-400/10 text-emerald-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
          <MailCheck size={24} strokeWidth={1.7} />
        </span>

        <h1 className="mt-5 text-[21px] font-semibold tracking-[-0.01em] text-white">重置链接已发出</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">
          请查收 <span className="break-all text-white/90">{sentTo}</span>，链接 30 分钟内有效。
        </p>

        <div className="mt-6 space-y-3">
          <Button size="lg" block onClick={() => send(sentTo)} loading={submitting}>
            {submitting ? "正在重发…" : "重新发送邮件"}
          </Button>
          <Link to="/login" className="block">
            <Button variant="glass" size="lg" block leadingIcon={<ArrowLeft size={15} />}>
              返回登录
            </Button>
          </Link>
        </div>

        {formError && (
          <FormAlert tone="error" className="mt-4 text-left">
            {formError}
          </FormAlert>
        )}

        <p className="mt-5 text-[11.5px] leading-relaxed text-ink-faint">
          没收到？请检查垃圾邮件，或确认邮箱是否属于本组织。
        </p>
      </div>
    );
  }

  return (
    <div>
      <header>
        <h1 className="text-[22px] font-semibold tracking-[-0.01em] text-white">找回密码</h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-ink-muted">
          输入注册邮箱，我们会发送一条重置链接。
        </p>
      </header>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <TextField
          label="企业邮箱"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoFocus
          placeholder="you@company.com"
          icon={<Mail size={16} />}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (error) setError(null);
          }}
          error={error}
        />

        {formError && <FormAlert tone="error">{formError}</FormAlert>}

        <Button type="submit" size="lg" block loading={submitting}>
          {submitting ? "正在发送…" : "发送重置链接"}
        </Button>
      </form>

      <Link
        to="/login"
        className="mt-6 flex items-center justify-center gap-1.5 text-[13px] text-ink-muted transition hover:text-white"
      >
        <ArrowLeft size={14} />
        返回登录
      </Link>
    </div>
  );
}