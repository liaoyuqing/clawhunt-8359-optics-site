import { promises as fs } from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import type { InquiryInput } from "./inquiry";

export interface StoredInquiry extends InquiryInput {
  id: string;
  createdAt: string;
}

export interface CreateResult {
  record: StoredInquiry;
  duplicate: boolean;
}

let mutationChain: Promise<unknown> = Promise.resolve();

export function inquiryDataDir(): string {
  return process.env.INQUIRY_DATA_DIR || path.join(process.cwd(), "var");
}

export function inquiryDataFile(): string {
  return path.join(inquiryDataDir(), "inquiries.ndjson");
}

function newId(now: Date): string {
  const ymd = now.toISOString().slice(0, 10).replace(/-/g, "");
  return "JQ-" + ymd + "-" + randomBytes(3).toString("hex").toUpperCase();
}

async function readAll(file: string): Promise<StoredInquiry[]> {
  let text: string;
  try {
    text = await fs.readFile(file, "utf8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw err;
  }
  const out: StoredInquiry[] = [];
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      out.push(JSON.parse(trimmed) as StoredInquiry);
    } catch {
      // 跳过损坏行，不阻断后续写入
    }
  }
  return out;
}

/**
 * 追加写入 NDJSON；同一 submissionId 重复提交返回原记录（幂等）。
 * 所有写操作经模块级 Promise 链串行化，避免同进程并发追加交错。
 */
export function createInquiry(input: InquiryInput): Promise<CreateResult> {
  const run = mutationChain.then(async () => {
    const dir = inquiryDataDir();
    const file = inquiryDataFile();
    await fs.mkdir(dir, { recursive: true });
    const existing = await readAll(file);
    const found = existing.find((r) => r.submissionId === input.submissionId);
    if (found) return { record: found, duplicate: true };
    const now = new Date();
    const record: StoredInquiry = { id: newId(now), createdAt: now.toISOString(), ...input };
    await fs.appendFile(file, JSON.stringify(record) + "\n", "utf8");
    return { record, duplicate: false };
  });
  mutationChain = run.catch(() => undefined);
  return run;
}

/** 仅供测试：等待当前写链排空。 */
export async function flushInquiryWrites(): Promise<void> {
  await mutationChain;
}

export async function listInquiryRecords(): Promise<StoredInquiry[]> {
  await flushInquiryWrites();
  return readAll(inquiryDataFile());
}
