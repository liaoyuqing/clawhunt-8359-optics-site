import fs from "node:fs";
import path from "node:path";

export const EVIDENCE_DIR = path.resolve(process.cwd(), "..", "proof", "checks");
export const SCREENSHOT_DIR = path.resolve(process.cwd(), "..", "proof", "screenshots");

export function ensureDir(dir: string): void {
  fs.mkdirSync(dir, { recursive: true });
}

export function writeLog(name: string, lines: string[]): void {
  ensureDir(EVIDENCE_DIR);
  fs.writeFileSync(path.join(EVIDENCE_DIR, name), lines.join("\n") + "\n", "utf8");
}

export function dataDir(): string {
  const d = process.env.INQUIRY_DATA_DIR;
  if (!d) throw new Error("INQUIRY_DATA_DIR 必须指向生产服务使用的本地演示库目录");
  return d;
}

export function readInquiryLines(): Record<string, unknown>[] {
  const file = path.join(dataDir(), "inquiries.ndjson");
  if (!fs.existsSync(file)) return [];
  return fs
    .readFileSync(file, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => JSON.parse(l) as Record<string, unknown>);
}
