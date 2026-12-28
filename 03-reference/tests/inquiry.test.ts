import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { INTERESTS, validateInquiry } from "@/lib/inquiry";
import { createInquiry, inquiryDataFile, listInquiryRecords } from "@/lib/inquiry-store";
import { GET, POST } from "@/app/api/inquiry/route";

const validBody = (overrides: Record<string, unknown> = {}) => ({
  submissionId: "sub-8359-0001",
  name: "林工",
  email: "lin@example.test",
  company: "霁川测试团队",
  phone: "+86 010-0000-0000",
  interest: INTERESTS[0],
  message: "需要 BK7 基底 400–700 nm 增透，入射角 0–30 度，首批 50 片，请给出膜系建议与排期。",
  consent: true,
  ...overrides,
});

let tmpDir = "";

beforeEach(async () => {
  tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "jichuan-inquiry-"));
  process.env.INQUIRY_DATA_DIR = tmpDir;
});

afterEach(async () => {
  delete process.env.INQUIRY_DATA_DIR;
  await fs.rm(tmpDir, { recursive: true, force: true });
});

afterAll(() => {
  delete process.env.INQUIRY_DATA_DIR;
});

describe("询价校验 validateInquiry", () => {
  it("合法输入通过并做 trim", () => {
    const r = validateInquiry(validBody({ name: "  林工  " }));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.name).toBe("林工");
      expect(r.value.consent).toBe(true);
      expect(r.value.interest).toBe(INTERESTS[0]);
    }
  });

  it("第 1 类非法：必填缺失（姓名、邮箱、需求）", () => {
    const r = validateInquiry(validBody({ name: "", email: "", message: "" }));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.name).toBeTruthy();
      expect(r.errors.email).toBeTruthy();
      expect(r.errors.message).toBeTruthy();
    }
  });

  it("第 2 类非法：邮箱格式不正确", () => {
    for (const bad of ["not-an-email", "a@b", "a b@c.test", "@example.test"]) {
      const r = validateInquiry(validBody({ email: bad }));
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.errors.email).toBeTruthy();
    }
  });

  it("第 3 类非法：长度越界（描述过短、过长、姓名过长、单位过长）", () => {
    const short = validateInquiry(validBody({ message: "太短" }));
    expect(short.ok).toBe(false);
    if (!short.ok) expect(short.errors.message).toContain("至少 10");
    const long = validateInquiry(validBody({ message: "长".repeat(2001) }));
    expect(long.ok).toBe(false);
    if (!long.ok) expect(long.errors.message).toContain("不超过 2000");
    const longName = validateInquiry(validBody({ name: "名".repeat(41) }));
    expect(longName.ok).toBe(false);
    if (!longName.ok) expect(longName.errors.name).toBeTruthy();
    const longCompany = validateInquiry(validBody({ company: "公".repeat(81) }));
    expect(longCompany.ok).toBe(false);
    if (!longCompany.ok) expect(longCompany.errors.company).toBeTruthy();
  });

  it("第 4 类非法：电话格式不正确（选填但填写后需合法）", () => {
    for (const bad of ["abc12345", "123", "123456789012345678901", "12#34#56"]) {
      const r = validateInquiry(validBody({ phone: bad }));
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.errors.phone).toBeTruthy();
    }
    const empty = validateInquiry(validBody({ phone: "" }));
    expect(empty.ok).toBe(true);
  });

  it("第 5 类非法：未勾选同意", () => {
    for (const consent of [false, "true", 1, null, undefined]) {
      const r = validateInquiry(validBody({ consent }));
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.errors.consent).toBeTruthy();
    }
  });

  it("提交号格式、咨询类型枚举、非对象请求体", () => {
    const badId = validateInquiry(validBody({ submissionId: "short" }));
    expect(badId.ok).toBe(false);
    if (!badId.ok) expect(badId.errors.submissionId).toBeTruthy();
    const badInterest = validateInquiry(validBody({ interest: "投资合作" }));
    expect(badInterest.ok).toBe(false);
    if (!badInterest.ok) expect(badInterest.errors.interest).toBeTruthy();
    expect(validateInquiry(null).ok).toBe(false);
    expect(validateInquiry([]).ok).toBe(false);
    expect(validateInquiry("text").ok).toBe(false);
  });
});

describe("本地 NDJSON 演示库 · 幂等", () => {
  it("首次写入一行；同一 submissionId 再提交返回原记录且不新增行", async () => {
    const parsed = validateInquiry(validBody());
    if (!parsed.ok) throw new Error("fixture invalid");
    const first = await createInquiry(parsed.value);
    expect(first.duplicate).toBe(false);
    const second = await createInquiry({ ...parsed.value, name: "另一个名字" });
    expect(second.duplicate).toBe(true);
    expect(second.record.id).toBe(first.record.id);
    expect(second.record.name).toBe("林工");
    const records = await listInquiryRecords();
    expect(records).toHaveLength(1);
    const text = await fs.readFile(inquiryDataFile(), "utf8");
    expect(text.trim().split("\n")).toHaveLength(1);
    const stored = JSON.parse(text.trim());
    expect(stored.submissionId).toBe("sub-8359-0001");
    expect(stored.consent).toBe(true);
    expect(stored.id).toMatch(/^JQ-\d{8}-[0-9A-F]{6}$/);
  });

  it("不同 submissionId 各自新增；并发提交同一号只落一条", async () => {
    const parsed = validateInquiry(validBody());
    if (!parsed.ok) throw new Error("fixture invalid");
    const results = await Promise.all([
      createInquiry(parsed.value),
      createInquiry(parsed.value),
      createInquiry(parsed.value),
    ]);
    expect(results.filter((r) => !r.duplicate)).toHaveLength(1);
    expect(new Set(results.map((r) => r.record.id)).size).toBe(1);
    const other = validateInquiry(validBody({ submissionId: "sub-8359-0002", name: "周工" }));
    if (!other.ok) throw new Error("fixture invalid");
    await createInquiry(other.value);
    expect(await listInquiryRecords()).toHaveLength(2);
  });
});

describe("POST /api/inquiry 路由", () => {
  const post = (body: unknown, raw?: string) =>
    POST(
      new NextRequest("http://jichuan.test/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: raw ?? JSON.stringify(body),
      }),
    );

  it("合法提交返回 201 与受理号，重复提交返回 200 与原记录", async () => {
    const res1 = await post(validBody());
    expect(res1.status).toBe(201);
    const data1 = await res1.json();
    expect(data1.ok).toBe(true);
    expect(data1.duplicate).toBe(false);
    expect(data1.record.id).toMatch(/^JQ-/);
    expect(data1.record.submissionId).toBe("sub-8359-0001");
    expect(JSON.stringify(data1)).not.toContain("lin@example.test");

    const res2 = await post(validBody({ name: "改名" }));
    expect(res2.status).toBe(200);
    const data2 = await res2.json();
    expect(data2.duplicate).toBe(true);
    expect(data2.record.id).toBe(data1.record.id);

    const stored = await listInquiryRecords();
    expect(stored).toHaveLength(1);
    expect(stored[0].name).toBe("林工");
  });

  it("五类非法输入均返回 422 与字段级 errors", async () => {
    const cases: [string, Record<string, unknown>, string][] = [
      ["required", { name: "", email: "", message: "" }, "name"],
      ["email", { email: "bad" }, "email"],
      ["length", { message: "短" }, "message"],
      ["phone", { phone: "call-me" }, "phone"],
      ["consent", { consent: false }, "consent"],
    ];
    for (const [, overrides, key] of cases) {
      const res = await post(validBody(overrides));
      expect(res.status).toBe(422);
      const data = await res.json();
      expect(data.ok).toBe(false);
      expect(data.errors[key]).toBeTruthy();
    }
    expect(await listInquiryRecords()).toHaveLength(0);
  });

  it("非法 JSON 返回 400，超大请求体返回 413，GET 返回 405", async () => {
    expect((await post(null, "{not json")).status).toBe(400);
    expect((await post(null, JSON.stringify(validBody({ company: "x".repeat(17000) })))).status).toBe(413);
    const getRes = await GET();
    expect(getRes.status).toBe(405);
    expect(getRes.headers.get("Allow")).toBe("POST");
  });
});
