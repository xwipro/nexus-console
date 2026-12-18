/** 登录 / 找回密码 / 成员邀请共用的邮箱判据 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(value: string): string | null {
  const v = value.trim();
  if (!v) return "请输入企业邮箱";
  if (!EMAIL_RE.test(v)) return "邮箱格式不正确，请检查拼写";
  return null;
}

