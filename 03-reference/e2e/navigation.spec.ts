import { test, expect } from "@playwright/test";

const PAGES: { href: string; label: string; title: RegExp | string }[] = [
  { href: "/", label: "首页", title: /把每一层膜，\s*做成可预测的光。/ },
  { href: "/films", label: "膜系库", title: "12 个标准膜系，覆盖 300–1200 nm" },
  { href: "/selector", label: "选型器", title: "按基底、波段与入射角，实时比较膜系" },
  { href: "/capabilities", label: "工艺能力", title: "让工艺路线服从膜系设计" },
  { href: "/applications", label: "应用领域", title: "从激光线到拉曼信号，膜系先看场景" },
  { href: "/quality", label: "质量与检测", title: "用可复算的数据，替代口头保证" },
  { href: "/contact", label: "联系询价", title: "把光谱指标写成一张询价单" },
];

test("主导航 7 个栏目全部可达，标题与 aria-current 正确", async ({ page }) => {
  await page.goto("/");
  const links = page.locator(".nav-desktop a");
  await expect(links).toHaveCount(7);
  for (const p of PAGES) {
    await page.goto("/");
    await page.locator('.nav-desktop a[href="' + p.href + '"]').click();
    await expect(page).toHaveURL(new RegExp((p.href === "/" ? "/" : p.href) + "$"));
    await expect(page.locator("h1")).toHaveText(p.title);
    await expect(page.locator('.nav-desktop a[href="' + p.href + '"]')).toHaveAttribute("aria-current", "page");
  }
});

test("跳到主要内容链接可用，且焦点态可见", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const first = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement;
    const cs = getComputedStyle(el);
    return { text: el.textContent ?? "", href: el.getAttribute("href"), outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth };
  });
  expect(first.text).toContain("跳到主要内容");
  expect(first.href).toBe("#main");
  expect(first.outlineStyle).toBe("solid");
  expect(parseFloat(first.outlineWidth)).toBeGreaterThanOrEqual(2);

  await page.keyboard.press("Tab");
  const second = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement;
    const cs = getComputedStyle(el);
    return { tag: el.tagName, outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth };
  });
  expect(second.tag).toBe("A");
  expect(second.outlineStyle).toBe("solid");
  expect(parseFloat(second.outlineWidth)).toBeGreaterThanOrEqual(2);
});

test.describe("移动端菜单", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("开合、键盘焦点、Escape 关闭并返回按钮、键盘导航", async ({ page }) => {
    await page.goto("/");
    const toggle = page.locator(".menu-toggle");
    const menu = page.locator("#mobile-menu");
    await expect(toggle).toBeVisible();
    await expect(menu).toBeHidden();
    await expect(page.locator(".nav-desktop")).toBeHidden();

    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(menu).toBeVisible();
    await expect(menu.locator("a")).toHaveCount(7);
    await expect(menu.locator("a").first()).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toBeHidden();
    await expect(toggle).toBeFocused();

    await page.keyboard.press("Space");
    await expect(menu).toBeVisible();
    await expect(menu.locator("a").first()).toBeFocused();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/films$/);
    await expect(page.locator("h1")).toContainText("12 个标准膜系");
    await expect(page.locator("#mobile-menu")).toBeHidden();
  });
});
