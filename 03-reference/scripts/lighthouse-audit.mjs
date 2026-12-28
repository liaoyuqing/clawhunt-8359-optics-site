#!/usr/bin/env node
// Lighthouse 性能审计：对运行中的首页按 rubric Q5 的口径执行 3 次桌面预设审计并取中位数；
// 另做 1 次移动端预设审计作为参考（不参与判定）。只输出脱敏摘要，不含任何本机地址。
// 运行前设置 E2E_BASE_URL 与（可选）CHROME_PATH。需要本机 Chrome 或 Edge。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import lighthouse from "lighthouse";
import * as chromeLauncher from "chrome-launcher";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const outDir = path.resolve(root, "..", "proof", "checks");
const require = createRequire(import.meta.url);
const lhVersion = require("lighthouse/package.json").version;

const base = process.env.E2E_BASE_URL;
if (!base) {
  console.error("E2E_BASE_URL 未设置");
  process.exit(2);
}

const launchOptions = {
  chromeFlags: ["--headless=new", "--no-sandbox", "--disable-gpu", "--window-size=1440,900"],
  logLevel: "silent",
};
if (process.env.CHROME_PATH) launchOptions.chromePath = process.env.CHROME_PATH;

const DESKTOP = {
  formFactor: "desktop",
  screenEmulation: { mobile: false, width: 1440, height: 900, deviceScaleFactor: 1, disabled: false },
  throttlingMethod: "simulate",
  throttling: { rttMs: 40, throughputKbps: 10240, cpuSlowdownMultiplier: 1 },
};
const MOBILE = {
  formFactor: "mobile",
  screenEmulation: { mobile: true, width: 412, height: 823, deviceScaleFactor: 1.75, disabled: false },
  throttlingMethod: "simulate",
  throttling: { rttMs: 150, throughputKbps: 1638.4, cpuSlowdownMultiplier: 4 },
};

function summarize(lhr, run) {
  return {
    run,
    performanceScore: Math.round(lhr.categories.performance.score * 100),
    fcpMs: Math.round(lhr.audits["first-contentful-paint"].numericValue),
    lcpMs: Math.round(lhr.audits["largest-contentful-paint"].numericValue),
    tbtMs: Math.round(lhr.audits["total-blocking-time"].numericValue),
    cls: Number(lhr.audits["cumulative-layout-shift"].numericValue.toFixed(4)),
    speedIndexMs: Math.round(lhr.audits["speed-index"].numericValue),
  };
}

async function audit(port, settings, run) {
  const result = await lighthouse(base + "/", {
    port,
    output: "json",
    logLevel: "error",
    onlyCategories: ["performance"],
    ...settings,
  });
  return summarize(result.lhr, run);
}

const chrome = await chromeLauncher.launch(launchOptions);
const runs = [];
let mobileReference = null;
try {
  for (let i = 0; i < 3; i += 1) {
    runs.push(await audit(chrome.port, DESKTOP, i + 1));
    await new Promise((resolve) => setTimeout(resolve, 1200));
  }
  mobileReference = await audit(chrome.port, MOBILE, 1);
} finally {
  await chrome.kill();
}

const sorted = runs.map((r) => r.performanceScore).sort((a, b) => a - b);
const median = sorted[1];
const summary = {
  meta: {
    tool: "lighthouse",
    version: lhVersion,
    preset: "desktop",
    viewport: "1440x900",
    runs: 3,
    url: "/",
    thresholds: { performanceMedian: 90 },
    note: "Q5 以桌面预设三次中位数判定；mobileReference 为一次移动端 4x CPU 减速参考，不参与判定；不保存含本机地址的完整报告",
  },
  runs,
  medianPerformance: median,
  mobileReference,
  pass: median >= 90,
};

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "lighthouse.json"), JSON.stringify(summary, null, 2) + "\n", "utf8");
const fmt = (r) =>
  ["run=" + r.run, "performance=" + r.performanceScore, "FCP=" + r.fcpMs + "ms", "LCP=" + r.lcpMs + "ms",
    "TBT=" + r.tbtMs + "ms", "CLS=" + r.cls, "SI=" + r.speedIndexMs + "ms"].join(" | ");
const lines = [
  "tool=lighthouse@" + lhVersion + " preset=desktop viewport=1440x900 runs=3 url=/",
  ...runs.map(fmt),
  "medianPerformance=" + median,
  "threshold=90",
  "result=" + (median >= 90 ? "PASS" : "FAIL"),
  "mobileReference(not judged)=" + (mobileReference ? fmt(mobileReference) : "n/a"),
];
fs.writeFileSync(path.join(outDir, "lighthouse.log"), lines.join("\n") + "\n", "utf8");
console.log(lines.join("\n"));
process.exit(median >= 90 ? 0 : 1);
