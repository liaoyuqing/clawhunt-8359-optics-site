import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import tokensRaw from "../../02-inputs/design/tokens.json";
import layoutRaw from "../../02-inputs/design/layout-spec.json";
import { writeLog } from "./helpers";

const BASE = process.env.E2E_BASE_URL as string;
const ORIGIN = new URL(BASE).origin;

test("axe：12 次页面扫描的 serious/critical 为 0，color-contrast 违规为 0", async ({ page }) => {
  test.setTimeout(180_000);
  const axeSource = fs.readFileSync(path.join(process.cwd(), "node_modules", "axe-core", "axe.min.js"), "utf8");
  const pages = [
    "/", "/films", "/selector?substrate=all&band=all&angle=30&compare=bbar-vis,bbar-nir",
    "/films/bbar-vis", "/capabilities", "/applications", "/quality", "/contact",
  ];
  const mobilePages = ["/", "/films", "/selector?substrate=all&band=all&angle=30&compare=bbar-vis,bbar-nir", "/contact"];
  const rows: string[] = [];
  let totalSerious = 0;
  let totalContrast = 0;
  let runs = 0;

  const scan = async (p: string, width: number, height: number) => {
    await page.setViewportSize({ width, height });
    await page.goto(p, { waitUntil: "networkidle" });
    await page.addScriptTag({ content: axeSource });
    const violations = await page.evaluate(async () => {
      const axe = (window as unknown as { axe: { run: (ctx: Document, opts: unknown) => Promise<{ violations: { id: string; impact: string | null; help: string; nodes: { target: string[] }[] }[] }> } }).axe;
      const result = await axe.run(document, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
      });
      return result.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        help: v.help,
        nodes: v.nodes.length,
        targets: v.nodes.slice(0, 2).map((n) => n.target.join(" ")),
      }));
    });
    const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    const contrast = violations.filter((v) => v.id === "color-contrast");
    totalSerious += serious.length;
    totalContrast += contrast.length;
    runs += 1;
    rows.push(
      [p, width + "x" + height, "violations=" + violations.length, "serious/critical=" + serious.length,
        "color-contrast=" + contrast.length, "ids=" + (violations.map((v) => v.id).join(",") || "none")].join(" | "),
    );
    if (serious.length > 0) rows.push("  SERIOUS: " + JSON.stringify(serious));
    if (contrast.length > 0) rows.push("  CONTRAST: " + JSON.stringify(contrast));
  };

  for (const p of pages) await scan(p, 1440, 900);
  for (const p of mobilePages) await scan(p, 390, 844);

  writeLog("axe.log", ["runs=" + runs, ...rows, "TOTAL serious/critical=" + totalSerious, "TOTAL color-contrast=" + totalContrast]);
  expect(runs).toBe(12);
  expect(totalSerious).toBe(0);
  expect(totalContrast).toBe(0);
});

test("文本对比度抽检：所有正文/按钮/图例配色 token 对均 ≥ 4.5:1", async () => {
  const tokens = tokensRaw as unknown as { color: Record<string, unknown> };
  const c = tokens.color as Record<string, string>;
  const pairs: [string, string, string][] = [
    ["正文 ink / paper", c.ink, c.paper],
    ["卡片文字 ink / card", c.ink, c.card],
    ["次级文字 muted / paper", c.muted, c.paper],
    ["次级文字 muted / card", c.muted, c.card],
    ["强调文字 teal / paper", c.teal, c.paper],
    ["按钮文字 paper / teal", c.paper, c.teal],
    ["深底文字 paper / ink", c.paper, c.ink],
    ["深底次级 mutedOnInk / ink", c.mutedOnInk, c.ink],
    ["深底高亮 tealBright / ink", c.tealBright, c.ink],
    ["深底高亮 amberBright / ink", c.amberBright, c.ink],
    ["深底高亮 violetBright / ink", c.violetBright, c.ink],
    ["家族标签 amber 文本 / card", "#8A4E08", c.card],
    ["家族标签 violet 文本 / card", "#53339E", c.card],
    ["家族标签 blue 文本 / card", "#1F5673", c.card],
    ["错误提示 error / paper", "#9B2C1F", c.paper],
  ];
  const lum = (hex: string) => {
    const v = hex.replace("#", "");
    const ch = [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255);
    const lin = ch.map((x) => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)));
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  };
  const ratio = (a: string, b: string) => {
    const la = lum(a);
    const lb = lum(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  };
  const rows: string[] = [];
  let min = Infinity;
  for (const [label, fg, bg] of pairs) {
    const r = ratio(fg, bg);
    min = Math.min(min, r);
    rows.push([label, fg + " on " + bg, "ratio=" + r.toFixed(2), r >= 4.5 ? "PASS" : "FAIL"].join(" | "));
    expect(r, label).toBeGreaterThanOrEqual(4.5);
  }
  writeLog("contrast.log", [...rows, "pairs=" + pairs.length, "min=" + min.toFixed(2) + ":1", "threshold=4.5:1"]);
});

test("运行期外域请求为 0（8 个页面完整走查）", async ({ page }) => {
  const external: string[] = [];
  const rows: string[] = [];
  let sameOrigin = 0;
  page.on("request", (req) => {
    const u = req.url();
    if (!u.startsWith("http://") && !u.startsWith("https://")) return;
    if (new URL(u).origin === ORIGIN) sameOrigin += 1;
    else external.push(u);
  });
  const paths = [
    "/", "/films", "/selector?substrate=all&band=all&angle=30&compare=bbar-vis,bbar-nir,dual-band-ar",
    "/films/dual-band-ar", "/capabilities", "/applications", "/quality", "/contact",
  ];
  for (const p of paths) {
    const before = external.length;
    await page.goto(p, { waitUntil: "networkidle" });
    rows.push([p, "external=" + (external.length - before), "totalExternal=" + external.length].join(" | "));
  }
  writeLog("external-requests.log", [...rows, "sameOriginRequests=" + sameOrigin, "externalTotal=" + external.length]);
  expect(external).toEqual([]);
});

test("首页首屏 JS 资源 gzip 总量 ≤ 200 KB", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const responses: { url: string; resp: import("@playwright/test").Response }[] = [];
  page.on("response", (resp) => {
    const u = resp.url();
    if (resp.request().resourceType() === "script" && u.startsWith(ORIGIN) && u.includes("/_next/static/")) {
      responses.push({ url: u, resp });
    }
  });
  await page.goto("/", { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  const rows: string[] = [];
  let total = 0;
  for (const item of responses) {
    try {
      const body = await item.resp.body();
      const gz = gzipSync(body).length;
      total += gz;
      rows.push([new URL(item.url).pathname, "raw=" + body.length, "gzip=" + gz].join(" | "));
    } catch {
      rows.push([new URL(item.url).pathname, "body-unavailable"].join(" | "));
    }
  }
  writeLog("first-load-js.log", [
    "files=" + responses.length,
    ...rows,
    "totalGzipBytes=" + total,
    "totalGzipKB=" + (total / 1024).toFixed(1),
    "budgetKB=200",
    "result=" + (total <= 200 * 1024 ? "PASS" : "FAIL"),
  ]);
  expect(total).toBeGreaterThan(0);
  expect(total).toBeLessThanOrEqual(200 * 1024);
  await context.close();
});

test("关键区块 bounding box 与 layout-spec 偏差 ≤ 8px", async ({ page }) => {
  const spec = layoutRaw as unknown as {
    tolerancePx: number;
    boxes: { id: string; page: string; selector: string; x: number; y: number; width: number; height: number }[];
  };
  await page.setViewportSize({ width: 1440, height: 900 });
  const rows: string[] = [];
  for (const box of spec.boxes) {
    await page.goto(box.page, { waitUntil: "networkidle" });
    const el = page.locator(box.selector).first();
    await expect(el, box.id).toBeVisible();
    const b = await el.boundingBox();
    expect(b, box.id).not.toBeNull();
    const delta = { dx: b!.x - box.x, dy: b!.y - box.y, dw: b!.width - box.width, dh: b!.height - box.height };
    const maxAbs = Math.max(...Object.values(delta).map(Math.abs));
    rows.push([
      box.id, "spec=" + [box.x, box.y, box.width, box.height].join(","),
      "actual=" + [b!.x, b!.y, b!.width, b!.height].map((n) => Math.round(n * 10) / 10).join(","),
      "delta=" + JSON.stringify(delta), "maxAbs=" + maxAbs.toFixed(2), "tolerance=" + spec.tolerancePx,
      maxAbs <= spec.tolerancePx ? "PASS" : "FAIL",
    ].join(" | "));
    expect(maxAbs, box.id).toBeLessThanOrEqual(spec.tolerancePx);
  }
  writeLog("layout-boxes.log", rows);
});
