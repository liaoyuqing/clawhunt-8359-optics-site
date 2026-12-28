"use client";

import { useRef, useState, type FormEvent } from "react";
import { INTERESTS, INQUIRY_LIMITS } from "@/lib/inquiry";

interface FormValues {
  name: string;
  company: string;
  email: string;
  phone: string;
  interest: string;
  message: string;
  consent: boolean;
}

interface Receipt {
  id: string;
  submissionId: string;
  createdAt: string;
  duplicate: boolean;
}

const INITIAL: FormValues = {
  name: "",
  company: "",
  email: "",
  phone: "",
  interest: INTERESTS[0],
  message: "",
  consent: false,
};

export function InquiryForm() {
  const [values, setValues] = useState<FormValues>(INITIAL);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState("");
  const [pending, setPending] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const submissionRef = useRef<string | null>(null);

  const update = <K extends keyof FormValues>(field: K, value: FormValues[K]) => {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((prev) => {
      if (!prev[field as string]) return prev;
      const next = { ...prev };
      delete next[field as string];
      return next;
    });
  };

  const submissionId = (): string => {
    if (!submissionRef.current) {
      const c = globalThis.crypto;
      submissionRef.current =
        c && typeof c.randomUUID === "function"
          ? c.randomUUID()
          : "inquiry-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10);
    }
    return submissionRef.current;
  };

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setSummary("");
    setErrors({});
    try {
      const res = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, submissionId: submissionId() }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        errors?: Record<string, string>;
        record?: { id: string; submissionId: string; createdAt: string };
        duplicate?: boolean;
      };
      if (res.ok && data.ok && data.record) {
        setReceipt({ ...data.record, duplicate: Boolean(data.duplicate) });
      } else if (res.status === 422 && data.errors) {
        setErrors(data.errors);
        setSummary(data.errors.form || "请修正标出的字段后重新提交。");
      } else {
        setSummary("提交未成功，请稍后重试，或直接发送邮件到 hello@jichuan-optics.example。");
      }
    } catch {
      setSummary("网络异常，提交未成功。请检查网络后重试。");
    } finally {
      setPending(false);
    }
  }

  if (receipt) {
    return (
      <div className="form-success" role="status" data-testid="inquiry-success">
        <h2>询价已收到</h2>
        <p>
          受理号 <code data-testid="inquiry-receipt-id">{receipt.id}</code>
          {receipt.duplicate ? "（同一提交号重复提交，已返回原记录，未新增记录）" : ""}
        </p>
        <p>
          提交号：<code>{receipt.submissionId}</code>
          。本页面为教学演示，记录已写入本地演示库，不会发送邮件，也不会进入任何真实业务系统。
        </p>
        <div className="form-actions" style={{ marginTop: 18 }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setReceipt(null);
              setValues(INITIAL);
              setErrors({});
              setSummary("");
              submissionRef.current = null;
            }}
          >
            再提交一条询价
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="inquiry-form" onSubmit={onSubmit} noValidate aria-label="询价表单" data-testid="inquiry-form">
      {summary ? (
        <div className="form-summary" role="alert" data-testid="form-summary">
          {summary}
        </div>
      ) : null}

      <div className="form-row">
        <div className="form-field">
          <label htmlFor="inq-name">
            姓名 <span className="req" aria-hidden="true">*</span>
          </label>
          <input
            id="inq-name"
            name="name"
            type="text"
            autoComplete="name"
            required
            value={values.name}
            aria-invalid={errors.name ? "true" : undefined}
            aria-describedby={errors.name ? "inq-name-error" : undefined}
            onChange={(e) => update("name", e.target.value)}
          />
          {errors.name ? (
            <p className="form-error" id="inq-name-error" data-testid="error-name">
              {errors.name}
            </p>
          ) : (
            <p className="form-hint">{INQUIRY_LIMITS.name.min}–{INQUIRY_LIMITS.name.max} 个字符</p>
          )}
        </div>
        <div className="form-field">
          <label htmlFor="inq-company">单位 / 团队</label>
          <input
            id="inq-company"
            name="company"
            type="text"
            autoComplete="organization"
            value={values.company}
            aria-invalid={errors.company ? "true" : undefined}
            aria-describedby={errors.company ? "inq-company-error" : undefined}
            onChange={(e) => update("company", e.target.value)}
          />
          {errors.company ? (
            <p className="form-error" id="inq-company-error" data-testid="error-company">
              {errors.company}
            </p>
          ) : (
            <p className="form-hint">选填，不超过 {INQUIRY_LIMITS.company.max} 个字符</p>
          )}
        </div>
      </div>

      <div className="form-row">
        <div className="form-field">
          <label htmlFor="inq-email">
            邮箱 <span className="req" aria-hidden="true">*</span>
          </label>
          <input
            id="inq-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={values.email}
            aria-invalid={errors.email ? "true" : undefined}
            aria-describedby={errors.email ? "inq-email-error" : undefined}
            onChange={(e) => update("email", e.target.value)}
          />
          {errors.email ? (
            <p className="form-error" id="inq-email-error" data-testid="error-email">
              {errors.email}
            </p>
          ) : (
            <p className="form-hint">用于接收膜系建议与排期，不作其他用途</p>
          )}
        </div>
        <div className="form-field">
          <label htmlFor="inq-phone">电话</label>
          <input
            id="inq-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            value={values.phone}
            aria-invalid={errors.phone ? "true" : undefined}
            aria-describedby={errors.phone ? "inq-phone-error" : undefined}
            onChange={(e) => update("phone", e.target.value)}
          />
          {errors.phone ? (
            <p className="form-error" id="inq-phone-error" data-testid="error-phone">
              {errors.phone}
            </p>
          ) : (
            <p className="form-hint">选填；仅允许数字、空格、+、- 与圆括号，7–20 个字符</p>
          )}
        </div>
      </div>

      <div className="form-field">
        <label htmlFor="inq-interest">咨询类型</label>
        <select
          id="inq-interest"
          name="interest"
          value={values.interest}
          aria-invalid={errors.interest ? "true" : undefined}
          onChange={(e) => update("interest", e.target.value)}
        >
          {INTERESTS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        {errors.interest ? (
          <p className="form-error" id="inq-interest-error" data-testid="error-interest">
            {errors.interest}
          </p>
        ) : null}
      </div>

      <div className="form-field">
        <label htmlFor="inq-message">
          需求描述 <span className="req" aria-hidden="true">*</span>
        </label>
        <textarea
          id="inq-message"
          name="message"
          required
          value={values.message}
          aria-invalid={errors.message ? "true" : undefined}
          aria-describedby={errors.message ? "inq-message-error" : "inq-message-hint"}
          onChange={(e) => update("message", e.target.value)}
        />
        {errors.message ? (
          <p className="form-error" id="inq-message-error" data-testid="error-message">
            {errors.message}
          </p>
        ) : (
          <p className="form-hint" id="inq-message-hint">
            请写明基底、工作波段、入射角、目标透过率与数量；{INQUIRY_LIMITS.message.min}–{INQUIRY_LIMITS.message.max} 个字符。
          </p>
        )}
      </div>

      <div className="form-field">
        <label className="form-consent" htmlFor="inq-consent">
          <input
            id="inq-consent"
            name="consent"
            type="checkbox"
            required
            checked={values.consent}
            aria-invalid={errors.consent ? "true" : undefined}
            aria-describedby={errors.consent ? "inq-consent-error" : undefined}
            onChange={(e) => update("consent", e.target.checked)}
          />
          <span>
            我同意所填资料仅用于本次询价回复。本站为虚构教学品牌，演示库不会对外发送或共享这些资料。
            <span className="req" aria-hidden="true">*</span>
          </span>
        </label>
        {errors.consent ? (
          <p className="form-error" id="inq-consent-error" data-testid="error-consent">
            {errors.consent}
          </p>
        ) : null}
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={pending} data-testid="inquiry-submit">
          {pending ? "提交中…" : "提交询价"}
        </button>
        <span className="form-hint">同一提交号重复点击只会返回同一条记录，不会重复入库。</span>
      </div>
    </form>
  );
}
