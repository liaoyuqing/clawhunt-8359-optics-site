import { test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { ensureDir, SCREENSHOT_DIR, writeLog } from "./helpers";

test("生成参考实现取证截图（桌面 5 张、移动 3 张）", async ({ page, browser }) => {
  test.setTimeout(120_000);
  ensureDir(SCREENSHOT_DIR);
  const names: string[] = [];
  const shot = async (p: string, name: string, fullPage = false) => {
    await page.goto(p, { waitUntil: "networkidle" });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, name), fullPage });
    names.push(name);
  };
  await page.setViewportSize({ width: 1440, height: 900 });
  await shot("/", "home-desktop.png");
  await shot("/films", "films-desktop.png");
  await shot("/selector?substrate=all&band=all&angle=30&compare=bbar-vis,bbar-nir,dual-band-ar", "selector-desktop.png");
  await shot("/films/dual-band-ar", "film-detail-desktop.png", true);
  await shot("/contact", "contact-desktop.png", true);

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const mshot = async (p: string, name: string, fullPage = false) => {
    await mobile.goto(p, { waitUntil: "networkidle" });
    await mobile.waitForTimeout(300);
    await mobile.screenshot({ path: path.join(SCREENSHOT_DIR, name), fullPage });
    names.push(name);
  };
  await mshot("/", "home-mobile.png");
  await mshot("/films", "films-mobile.png", true);
  await mshot("/selector?substrate=all&band=all&angle=30&compare=bbar-vis,bbar-nir", "selector-mobile.png", true);
  await mobile.close();

  const rows = names.map((n) => {
    const stat = fs.statSync(path.join(SCREENSHOT_DIR, n));
    return n + " | " + stat.size + " bytes";
  });
  writeLog("screenshots.log", rows);
});
