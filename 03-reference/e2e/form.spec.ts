import { test, expect } from "@playwright/test";
import { readInquiryLines } from "./helpers";

interface ApiResult {
  ok: boolean;
  duplicate?: boolean;
  record?: { id: string; submissionId: string; createdAt: string };
  errors?: Record<string, string>;
}

const payload = (submissionId: string, overrides: Record<string, unknown> = {}) => ({
  submissionId,
  name: "林工",
  email: "lin@example.test",
  company: "霁川测试团队",
  phone: "+86 010-0000-0000",
  interest: "膜系选型咨询",
  message: "需要 BK7 基底 400–700 nm 增透膜，入射角 0–30 度，首批 50 片，请给出膜系建议与排期。",
  consent: true,
  ...overrides,
});

const uid = (suffix: string) => "e2e-" + Date.now() + "-" + suffix;

test("表单 UI：空表单与非法邮箱被服务端 422 拒绝，修正后 201 并写入演示库", async ({ page }) => {
  await page.goto("/contact");
  await expect(page.getByTestId("inquiry-form")).toBeVisible();
  await page.getByTestId("inquiry-submit").click();
  await expect(page.getByTestId("form-summary")).toBeVisible();
  await expect(page.getByTestId("error-name")).toBeVisible();
  await expect(page.getByTestId("error-email")).toBeVisible();
  await expect(page.getByTestId("error-message")).toBeVisible();
  await expect(page.getByTestId("error-consent")).toBeVisible();
  await expect(page.getByTestId("inquiry-success")).toHaveCount(0);

  await page.locator("#inq-name").fill("林工");
  await page.locator("#inq-email").fill("bad-email");
  await page.locator("#inq-message").fill("需要 BK7 基底 400–700 nm 增透膜，入射角 0–30 度，首批 50 片。");
  await page.getByTestId("inquiry-submit").click();
  await expect(page.getByTestId("error-email")).toBeVisible();
  await expect(page.getByTestId("form-summary")).toBeVisible();
  await expect(page.getByTestId("inquiry-success")).toHaveCount(0);

  await page.locator("#inq-email").fill("lin@example.test");
  await page.locator("#inq-consent").check();
  await page.getByTestId("inquiry-submit").click();
  await expect(page.getByTestId("inquiry-success")).toBeVisible();
  const receiptId = (await page.getByTestId("inquiry-receipt-id").textContent()) ?? "";
  expect(receiptId).toMatch(/^JQ-\d{8}-[0-9A-F]{6}$/);
  const codes = await page.locator("[data-testid='inquiry-success'] code").allTextContents();
  const submissionId = codes[1];
  expect(submissionId).toMatch(/^[A-Za-z0-9_-]{8,64}$/);

  const rows = readInquiryLines().filter((r) => r.id === receiptId);
  expect(rows).toHaveLength(1);
  expect(rows[0].submissionId).toBe(submissionId);
  expect(rows[0].name).toBe("林工");
  expect(rows[0].email).toBe("lin@example.test");
  expect(rows[0].consent).toBe(true);
  expect(rows[0].message).toContain("400–700 nm");
});

test("API：五类非法输入均返回 422 与字段错误，未写入记录", async ({ request }) => {
  const cases: { label: string; overrides: Record<string, unknown>; key: string }[] = [
    { label: "必填缺失", overrides: { name: "", email: "", message: "" }, key: "name" },
    { label: "邮箱格式", overrides: { email: "not-an-email" }, key: "email" },
    { label: "长度越界", overrides: { message: "短" }, key: "message" },
    { label: "电话格式", overrides: { phone: "call-me" }, key: "phone" },
    { label: "未同意", overrides: { consent: false }, key: "consent" },
  ];
  const before = readInquiryLines().length;
  for (let i = 0; i < cases.length; i += 1) {
    const c = cases[i];
    const res = await request.post("/api/inquiry", { data: payload(uid("invalid-" + i), c.overrides) });
    expect(res.status(), c.label).toBe(422);
    const body = (await res.json()) as ApiResult;
    expect(body.ok).toBe(false);
    expect(body.errors?.[c.key], c.label + " 应包含 " + c.key).toBeTruthy();
  }
  expect(readInquiryLines().length).toBe(before);

  const notJson = await request.post("/api/inquiry", {
    headers: { "Content-Type": "application/json" },
    data: Buffer.from("{not-json", "utf8"),
  });
  expect(notJson.status()).toBe(400);
  const tooLarge = await request.post("/api/inquiry", {
    data: payload(uid("large"), { company: "x".repeat(17000) }),
  });
  expect(tooLarge.status()).toBe(413);
  const getRes = await request.get("/api/inquiry");
  expect(getRes.status()).toBe(405);
  expect(getRes.headers()["allow"]).toBe("POST");
});

test("API：合法提交 201 且持久化为一行；同一提交号重复 POST 返回原记录 200 且不新增", async ({ request }) => {
  const submissionId = uid("idem");
  const first = await request.post("/api/inquiry", { data: payload(submissionId) });
  expect(first.status()).toBe(201);
  const d1 = (await first.json()) as ApiResult;
  expect(d1.ok).toBe(true);
  expect(d1.duplicate).toBe(false);
  expect(d1.record?.id).toMatch(/^JQ-/);
  expect(d1.record?.submissionId).toBe(submissionId);
  expect(JSON.stringify(d1)).not.toContain("lin@example.test");

  const second = await request.post("/api/inquiry", { data: payload(submissionId, { name: "改名" }) });
  expect(second.status()).toBe(200);
  const d2 = (await second.json()) as ApiResult;
  expect(d2.duplicate).toBe(true);
  expect(d2.record?.id).toBe(d1.record?.id);

  const rows = readInquiryLines().filter((r) => r.submissionId === submissionId);
  expect(rows).toHaveLength(1);
  expect(rows[0].name).toBe("林工");
  expect(rows[0].id).toBe(d1.record?.id);
});
