import { NextResponse, type NextRequest } from "next/server";
import { validateInquiry } from "@/lib/inquiry";
import { createInquiry } from "@/lib/inquiry-store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BODY_BYTES = 16 * 1024;

/**
 * POST /api/inquiry
 * 校验失败 422（errors 字段级）；首次合法 201；同一 submissionId 重复提交 200 并返回原记录。
 */
export async function POST(request: NextRequest) {
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    return NextResponse.json({ ok: false, error: "payload_too_large" }, { status: 413 });
  }
  let text: string;
  try {
    text = await request.text();
  } catch {
    return NextResponse.json({ ok: false, error: "unreadable_body" }, { status: 400 });
  }
  if (Buffer.byteLength(text, "utf8") > MAX_BODY_BYTES) {
    return NextResponse.json({ ok: false, error: "payload_too_large" }, { status: 413 });
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }
  const parsed = validateInquiry(raw);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, errors: parsed.errors }, { status: 422 });
  }
  try {
    const { record, duplicate } = await createInquiry(parsed.value);
    return NextResponse.json(
      {
        ok: true,
        duplicate,
        record: { id: record.id, submissionId: record.submissionId, createdAt: record.createdAt },
      },
      { status: duplicate ? 200 : 201 },
    );
  } catch {
    return NextResponse.json({ ok: false, error: "storage_failed" }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json(
    { ok: false, error: "method_not_allowed" },
    { status: 405, headers: { Allow: "POST" } },
  );
}
