import { test, expect } from "@playwright/test";
import { writeLog } from "./helpers";

test("首屏 H1 与主 CTA 完整可见、不被遮挡，位于首屏视口内", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const h1 = page.locator("h1");
  const cta = page.getByTestId("hero-primary-cta");
  await expect(h1).toBeVisible();
  await expect(cta).toBeVisible();
  const hb = await h1.boundingBox();
  const cb = await cta.boundingBox();
  expect(hb).not.toBeNull();
  expect(cb).not.toBeNull();
  for (const b of [hb!, cb!]) {
    expect(b.y).toBeGreaterThanOrEqual(0);
    expect(b.y + b.height).toBeLessThanOrEqual(900);
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(1440);
  }
  const hit = await page.evaluate(() => {
    const h = document.querySelector("h1") as HTMLElement;
    const c = document.querySelector('[data-testid="hero-primary-cta"]') as HTMLElement;
    const card = document.querySelector(".hero-card") as HTMLElement;
    const hr = h.getBoundingClientRect();
    const cr = c.getBoundingClientRect();
    const kr = card.getBoundingClientRect();
    const hHit = document.elementFromPoint(hr.left + hr.width / 2, hr.top + hr.height / 4);
    const cHit = document.elementFromPoint(cr.left + cr.width / 2, cr.top + cr.height / 2);
    const overlap = !(cr.right <= kr.left || cr.left >= kr.right || cr.bottom <= kr.top || cr.top >= kr.bottom);
    return { h1Hit: !!hHit && (h.contains(hHit) || hHit === h), ctaHit: !!cHit && (c.contains(cHit) || cHit === c), overlap };
  });
  expect(hit.h1Hit).toBe(true);
  expect(hit.ctaHit).toBe(true);
  expect(hit.overlap).toBe(false);
});

test("品牌色、字号角色与栅格间距符合设计令牌", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const s = await page.evaluate(() => {
    const style = (sel: string) => {
      const el = document.querySelector(sel) as HTMLElement;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        fontSize: cs.fontSize, lineHeight: cs.lineHeight, fontWeight: cs.fontWeight, fontFamily: cs.fontFamily,
        color: cs.color, backgroundColor: cs.backgroundColor, columnGap: cs.columnGap, rowGap: cs.rowGap,
        paddingTop: cs.paddingTop, width: r.width, top: r.top, bottom: r.bottom, height: r.height,
      };
    };
    return {
      body: style("body"), h1: style("h1"), lead: style(".hero-lead"), cta: style('[data-testid="hero-primary-cta"]'),
      eyebrow: style(".hero-copy .eyebrow"), grid: style(".hero-grid"), section: style(".section"),
      sectionTitle: style(".section-title"), cardGrid: style(".grid-3"), container: style(".header-inner"),
    };
  });
  expect(s.body.backgroundColor).toBe("rgb(244, 241, 232)");
  expect(s.body.color).toBe("rgb(11, 27, 31)");
  expect(s.h1.fontSize).toBe("64px");
  expect(s.h1.lineHeight).toBe("74px");
  expect(s.h1.fontWeight).toBe("700");
  expect(s.h1.fontFamily).toContain("Jichuan Serif");
  expect(s.eyebrow.fontSize).toBe("12px");
  expect(s.lead.fontSize).toBe("17px");
  expect(s.lead.lineHeight).toBe("28px");
  expect(Math.round(s.cta.height)).toBe(56);
  expect(Math.round(s.cta.width)).toBe(250);
  expect(s.cta.backgroundColor).toBe("rgb(11, 27, 31)");
  expect(s.cta.color).toBe("rgb(244, 241, 232)");
  expect(s.grid.columnGap).toBe("96px");
  expect(s.section.paddingTop).toBe("96px");
  expect(s.sectionTitle.fontSize).toBe("40px");
  expect(s.cardGrid.columnGap).toBe("24px");
  expect(Math.round(s.container.width)).toBe(1248);
  // 间距：H1 → lead 32px，lead → CTA 32px，CTA 高 56px
  expect(Math.round(s.lead.top - s.h1.bottom)).toBe(32);
  expect(Math.round(s.cta.top - s.lead.bottom)).toBe(32);
  expect(Math.round(s.cta.top - s.h1.bottom)).toBe(120);
});

test("禁用 JavaScript 时首屏主文案与曲线仍在服务端 HTML 中", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const res = await page.goto("/");
  expect(res?.status()).toBe(200);
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator("h1")).toContainText("做成可预测的光。");
  await expect(page.getByTestId("hero-primary-cta")).toBeVisible();
  await expect(page.locator(".hero-card [data-testid='chart']")).toBeVisible();
  const html = await res!.text();
  expect(html).toContain("把每一层膜");
  expect(html).toContain("打开膜系选型器");
  expect(html).toContain("300–1200 nm");
  await context.close();
});

test("390px 下 8 个页面均无横向滚动", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const paths = ["/", "/films", "/selector?substrate=all&band=all&angle=30&compare=bbar-vis,bbar-nir", "/films/bbar-vis", "/capabilities", "/applications", "/quality", "/contact"];
  const rows: string[] = [];
  for (const p of paths) {
    await page.goto(p, { waitUntil: "networkidle" });
    const m = await page.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth, bodyW: document.body.scrollWidth }));
    rows.push([p, "scrollWidth=" + m.scrollW, "innerWidth=" + m.innerW].join(" | "));
    expect(m.scrollW, p + " 横向滚动").toBeLessThanOrEqual(m.innerW + 1);
  }
  writeLog("responsive-390.log", rows);
  test.info().annotations.push({ type: "rows", description: rows.join("\n") });
});
