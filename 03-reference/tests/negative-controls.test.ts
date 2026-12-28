import { afterAll, describe, expect, it } from "vitest";
import { promises as fs } from "node:fs";
import fsSync from "node:fs";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import goldenRaw from "../../04-rubric/golden/golden.json";
import { getFilm, materials } from "@/lib/dataset";
import { DEFAULT_SELECTOR, addToCompare } from "@/lib/selector-state";
import { WAVELENGTHS, transmittance } from "@/lib/optics";
import { POST } from "@/app/api/inquiry/route";

const golden = goldenRaw as unknown as { systems: Record<string, { curves: Record<string, number[]> }> };
const LOG = path.resolve(process.cwd(), "..", "proof", "checks", "negative-controls.log");
const lines: string[] = ["rubric 反例（故意构造，预期判否）"];
let tmpDir = "";

afterAll(() => {
  fsSync.mkdirSync(path.dirname(LOG), { recursive: true });
  fsSync.writeFileSync(LOG, lines.join("\n") + "\n", "utf8");
  delete process.env.INQUIRY_DATA_DIR;
  if (tmpDir) fsSync.rmSync(tmpDir, { recursive: true, force: true });
});

describe("rubric 反例：三种故意破坏都必须被判否", () => {
  it("反例 1：对比清单已满 3 个时仍尝试加入第 4 个 → 系统拒绝，判定为否", () => {
    const full = { ...DEFAULT_SELECTOR, compare: ["bbar-vis", "bbar-nir", "dual-band-ar"] };
    const result = addToCompare(full, "bbar-uv", "紫外增透 BBAR-UV");
    expect(result.kind).toBe("full");
    expect(result.state).toBe(full); // 状态未改变，第 4 个没有进入清单
    expect(result.state.compare).toHaveLength(3);
    expect(result.message).toContain("最多对比 3 个膜系");
    lines.push("case=第4个对比被加入 | expected=否(拒绝) | actual=kind=" + result.kind + ",compare=" + result.state.compare.length + " | judged=否");
  });

  it("反例 2：曲线整体偏 1 个百分点 → 超过 0.5pp 阈值，判定为否", () => {
    const film = getFilm("bbar-vis")!;
    const expected = golden.systems["bbar-vis"].curves["0"];
    let maxPp = 0;
    for (let i = 0; i < WAVELENGTHS.length; i += 1) {
      const biased = transmittance(film, materials, WAVELENGTHS[i], 0) + 0.01; // 故意加 1 个百分点
      maxPp = Math.max(maxPp, Math.abs(biased - expected[i]) * 100);
    }
    expect(maxPp).toBeGreaterThan(0.5);
    expect(maxPp).toBeLessThan(1.01);
    lines.push("case=曲线偏1个百分点 | threshold=0.5pp | maxErrorPp=" + maxPp.toFixed(4) + " | judged=否");
  });

  it("反例 3：未勾选同意仍提交 → 服务端 422，不写入记录，判定为否", async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "jichuan-negative-"));
    process.env.INQUIRY_DATA_DIR = tmpDir;
    const res = await POST(
      new NextRequest("http://jichuan.test/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId: "negative-8359-0001",
          name: "林工",
          email: "lin@example.test",
          company: "",
          phone: "",
          interest: "膜系选型咨询",
          message: "需要 BK7 基底 400–700 nm 增透膜，入射角 0–30 度，首批 50 片。",
          consent: false,
        }),
      }),
    );
    expect(res.status).toBe(422);
    const data = await res.json();
    expect(data.ok).toBe(false);
    expect(data.errors.consent).toBeTruthy();
    const file = path.join(tmpDir, "inquiries.ndjson");
    expect(fsSync.existsSync(file)).toBe(false);
    lines.push("case=未勾选同意仍201 | expected=422 | actual=status=" + res.status + ",stored=" + fsSync.existsSync(file) + " | judged=否");
  });
});
