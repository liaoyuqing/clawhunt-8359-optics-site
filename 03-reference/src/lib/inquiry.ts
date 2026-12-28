export interface InquiryInput {
  submissionId: string;
  name: string;
  email: string;
  company: string;
  phone: string;
  interest: string;
  message: string;
  consent: true;
}

export type InquiryErrors = Record<string, string>;

export const INQUIRY_LIMITS = {
  submissionId: { pattern: /^[A-Za-z0-9_-]{8,64}$/ },
  name: { min: 2, max: 40 },
  email: { max: 120 },
  company: { max: 80 },
  phone: { max: 20, pattern: /^[0-9+\-() ]{7,20}$/ },
  message: { min: 10, max: 2000 },
} as const;

export const INTERESTS = ["膜系选型咨询", "批量代工报价", "定制膜系开发", "质量与检测", "其他"] as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function asString(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

export type ValidationResult =
  | { ok: true; value: InquiryInput }
  | { ok: false; errors: InquiryErrors };

/**
 * 服务端校验（表单与路由共用）：
 * - 必填：submissionId、name、email、message、consent
 * - 邮箱格式
 * - 长度：name 2–40、email ≤120、company ≤80、phone ≤20、message 10–2000
 * - 电话（可选）格式
 * - consent 必须为 true；interest 必须在枚举内
 */
export function validateInquiry(raw: unknown): ValidationResult {
  const errors: InquiryErrors = {};
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ok: false, errors: { form: "请求体必须是 JSON 对象" } };
  }
  const body = raw as Record<string, unknown>;
  const submissionId = asString(body.submissionId);
  const name = asString(body.name);
  const email = asString(body.email);
  const company = asString(body.company);
  const phone = asString(body.phone);
  const interestRaw = asString(body.interest);
  const message = asString(body.message);
  const consent = body.consent;

  if (!INQUIRY_LIMITS.submissionId.pattern.test(submissionId)) {
    errors.submissionId = "提交号缺失或格式不符（8–64 位字母、数字、下划线或连字符）";
  }
  if (!name) errors.name = "请填写姓名";
  else if (name.length < INQUIRY_LIMITS.name.min) errors.name = "姓名至少 2 个字符";
  else if (name.length > INQUIRY_LIMITS.name.max) errors.name = "姓名不超过 40 个字符";

  if (!email) errors.email = "请填写邮箱";
  else if (email.length > INQUIRY_LIMITS.email.max) errors.email = "邮箱不超过 120 个字符";
  else if (!EMAIL_RE.test(email)) errors.email = "邮箱格式不正确";

  if (company.length > INQUIRY_LIMITS.company.max) errors.company = "单位名称不超过 80 个字符";

  if (phone) {
    if (phone.length > INQUIRY_LIMITS.phone.max) errors.phone = "电话不超过 20 个字符";
    else if (!INQUIRY_LIMITS.phone.pattern.test(phone)) errors.phone = "电话仅允许数字、空格、+、-、圆括号，长度 7–20";
  }

  const interest = interestRaw || INTERESTS[0];
  if (!(INTERESTS as readonly string[]).includes(interest)) errors.interest = "咨询类型不在可选范围内";

  if (!message) errors.message = "请填写需求描述";
  else if (message.length < INQUIRY_LIMITS.message.min) errors.message = "需求描述至少 10 个字符";
  else if (message.length > INQUIRY_LIMITS.message.max) errors.message = "需求描述不超过 2000 个字符";

  if (consent !== true) errors.consent = "请勾选同意：资料仅用于本次询价回复";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: { submissionId, name, email, company, phone, interest, message, consent: true },
  };
}
