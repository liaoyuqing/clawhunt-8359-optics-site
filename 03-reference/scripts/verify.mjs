#!/usr/bin/env node
// 一键验证：typecheck → vitest → build → 启动生产服务 → Playwright（含 axe/布局/外域/首屏 JS/截图）→ Lighthouse。
// 运行地址不写进仓库：请先设置 E2E_HOST（本机回环主机名），或直接设置 E2E_BASE_URL。
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const port = Number(process.env.E2E_PORT || "3210");
const explicitBase = process.env.E2E_BASE_URL;
const host = process.env.E2E_HOST;
if (!explicitBase && !host) {
  console.error("请先设置 E2E_HOST（运行服务的本机回环主机名）或 E2E_BASE_URL，再运行 npm run verify。");
  process.exit(2);
}
const base = explicitBase || "http://" + host + ":" + port;
const dataDir = process.env.INQUIRY_DATA_DIR || fs.mkdtempSync(path.join(os.tmpdir(), "jichuan-verify-"));
const env = { ...process.env, E2E_BASE_URL: base, INQUIRY_DATA_DIR: dataDir };

const bin = {
  tsc: path.join(root, "node_modules", "typescript", "bin", "tsc"),
  vitest: path.join(root, "node_modules", "vitest", "vitest.mjs"),
  next: path.join(root, "node_modules", "next", "dist", "bin", "next"),
  playwright: path.join(root, "node_modules", "@playwright", "test", "cli.js"),
};

function runNode(label, script, args, extraEnv = env) {
  console.log("\n[verify] " + label);
  const r = spawnSync(process.execPath, [script, ...args], { cwd: root, stdio: "inherit", env: extraEnv });
  if (r.error) {
    console.error("[verify] " + label + " 启动失败: " + r.error.message);
    return 1;
  }
  if (r.status !== 0) console.error("[verify] " + label + " 失败，exit=" + r.status);
  return r.status ?? 1;
}

let code = 0;
code = code || runNode("typecheck", bin.tsc, ["--noEmit", "-p", "tsconfig.json"]);
code = code || runNode("unit tests", bin.vitest, ["run"]);
code = code || runNode("production build", bin.next, ["build"]);

let server = null;
let serverErr = "";
function stopServer() {
  if (!server) return;
  try {
    server.kill();
  } catch {}
  if (process.platform === "win32") {
    try {
      spawnSync("taskkill", ["/pid", String(server.pid), "/T", "/F"], { stdio: "ignore" });
    } catch {}
  }
  server = null;
}
process.on("SIGINT", () => {
  stopServer();
  process.exit(130);
});

async function main() {
  console.log("\n[verify] 启动生产服务，端口=" + port);
  server = spawn(process.execPath, [bin.next, "start", "-p", String(port)], {
    cwd: root,
    env,
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  server.stderr.on("data", (d) => {
    serverErr += String(d);
  });
  let healthy = false;
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(base + "/api/health");
      if (res.ok) {
        healthy = true;
        break;
      }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  if (!healthy) {
    console.error("[verify] 服务未在 30 秒内就绪");
    if (serverErr) console.error(serverErr.split("\n").slice(0, 6).join("\n"));
    stopServer();
    process.exit(1);
  }
  code = code || runNode("playwright e2e", bin.playwright, ["test"]);
  code = code || runNode("lighthouse", path.join(here, "lighthouse-audit.mjs"), []);
  stopServer();
  console.log("\n[verify] 完成，退出码 " + code);
  process.exit(code);
}

main().catch((err) => {
  console.error(err);
  stopServer();
  process.exit(1);
});
