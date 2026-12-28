import { test, expect } from "@playwright/test";
import filmData from "../../02-inputs/data/film-systems.json";
import { writeLog } from "./helpers";

interface FilmLike {
  slug: string;
  name: string;
  substrate: string;
  band: string;
  layers: { material: string; thicknessNm: number }[];
}
const FILMS = (filmData as unknown as { systems: FilmLike[] }).systems;
const ALL = "substrate=all&band=all&angle=30&compare=";

test("膜系库渲染 12 张卡片，卡片层级与设计规格一致", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/films");
  const cards = page.getByTestId("film-card");
  await expect(cards).toHaveCount(12);
  await expect(page.locator(".summary-chips li")).toHaveCount(5);
  const slugs = await cards.evaluateAll((els) => els.map((e) => e.getAttribute("data-slug")));
  expect(slugs).toEqual(FILMS.map((f) => f.slug));

  const first = cards.first();
  const box = await first.boundingBox();
  expect(box).not.toBeNull();
  expect(Math.round(box!.x)).toBe(96);
  expect(Math.round(box!.y)).toBe(316);
  expect(Math.round(box!.width)).toBe(384);
  expect(Math.round(box!.height)).toBe(248);

  const info = await first.evaluate((card) => {
    const pick = (sel: string) => card.querySelector(sel) as HTMLElement;
    const cs = (el: Element) => getComputedStyle(el);
    return {
      children: Array.from(card.children).map((c) => c.className),
      familySize: parseFloat(cs(pick(".film-card__family")).fontSize),
      familyColor: cs(pick(".film-card__family")).color,
      titleSize: parseFloat(cs(pick(".film-card__title")).fontSize),
      titleWeight: cs(pick(".film-card__title")).fontWeight,
      titleColor: cs(pick(".film-card__title")).color,
      summarySize: parseFloat(cs(pick(".film-card__summary")).fontSize),
      summaryWeight: cs(pick(".film-card__summary")).fontWeight,
      metricSize: parseFloat(cs(pick(".film-card__metric-value")).fontSize),
      labelSize: parseFloat(cs(pick(".film-card__metric-label")).fontSize),
      linkColor: cs(pick(".film-card__link")).color,
      linkText: pick(".film-card__link").textContent ?? "",
      titleHref: pick(".film-card__title a").getAttribute("href"),
    };
  });
  expect(info.children).toEqual([
    "film-card__top",
    "film-card__title",
    "film-card__summary",
    "film-card__metric",
    "film-card__link",
  ]);
  expect(info.familySize).toBeLessThan(info.titleSize);
  expect(info.summarySize).toBeLessThan(info.titleSize);
  expect(info.labelSize).toBeLessThan(info.metricSize);
  expect(info.titleWeight).toBe("700");
  expect(info.summaryWeight).toBe("400");
  expect(info.familyColor).not.toBe(info.titleColor);
  expect(info.titleSize).toBeGreaterThan(info.summarySize * 1.5);
  expect(info.linkColor).toBe("rgb(11, 107, 93)");
  expect(info.linkText).toContain("查看膜系详情");
  expect(info.titleHref).toBe("/films/" + FILMS[0].slug);
});

test("12 个详情页由数据生成：标题、层数与性能表逐页匹配", async ({ page }) => {
  for (const f of FILMS) {
    const res = await page.goto("/films/" + f.slug, { waitUntil: "networkidle" });
    expect(res?.status(), f.slug).toBe(200);
    await expect(page.locator("h1")).toHaveText(f.name);
    await expect(page.locator(".layer-table tbody tr")).toHaveCount(f.layers.length);
    await expect(page.locator(".perf-table tbody tr")).toHaveCount(5);
    await expect(page.locator("[data-testid='chart']")).toHaveAttribute("data-series-count", "1");
    await expect(page.locator(".breadcrumb")).toContainText("膜系库");
  }
});

test("未知路由与未知膜系返回 404 页面", async ({ page }) => {
  for (const path of ["/films/no-such-film", "/not-a-page"]) {
    const res = await page.request.get(path);
    expect(res.status(), path).toBe(404);
  }
  await page.goto("/films/no-such-film");
  await expect(page.locator(".not-found__code")).toHaveText("404");
  await expect(page.getByRole("link", { name: "返回首页" })).toBeVisible();
  await expect(page.getByRole("link", { name: "浏览膜系库" })).toBeVisible();
});

test("选型器默认状态：12 个结果、空对比、空图表", async ({ page }) => {
  await page.goto("/selector");
  await expect(page.getByTestId("filter-substrate")).toHaveValue("all");
  await expect(page.getByTestId("filter-band")).toHaveValue("all");
  await expect(page.getByTestId("filter-angle")).toHaveValue("30");
  await expect(page.getByTestId("result-count")).toHaveText("显示 12 / 12 个膜系");
  await expect(page.getByTestId("result-row")).toHaveCount(12);
  await expect(page.getByTestId("compare-count")).toHaveText("对比 0 / 3");
  await expect(page.getByTestId("chart-empty")).toBeVisible();
  await expect(page).toHaveURL(new RegExp(ALL.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$"));
});

test("筛选结果与 12 膜系数据在全部 24 种基底×波段组合下一致", async ({ page }) => {
  const substrates = ["all", "bk7", "fused-silica", "sapphire"];
  const bands = ["all", "uv", "vis", "nir", "vis-nir", "laser"];
  let combos = 0;
  const rows: string[] = ["combo | expectedSlugs | actualSlugs | result"];
  for (const s of substrates) {
    for (const b of bands) {
      const expected = FILMS.filter(
        (f) => (s === "all" || f.substrate === s) && (b === "all" || f.band === b),
      ).map((f) => f.slug);
      await page.goto("/selector?substrate=" + s + "&band=" + b + "&angle=30&compare=");
      await expect(page.getByTestId("result-count")).toHaveText("显示 " + expected.length + " / 12 个膜系");
      if (expected.length === 0) {
        await expect(page.getByTestId("empty-state")).toBeVisible();
      } else {
        const got = await page
          .locator("[data-testid='result-row']")
          .evaluateAll((els) => els.map((e) => e.getAttribute("data-slug")));
        expect(got, s + "×" + b).toEqual(expected);
        rows.push([s + "×" + b, expected.join(",") || "(empty)", got.join(",") || "(empty)", "PASS"].join(" | "));
      }
      if (expected.length === 0) rows.push([s + "×" + b, "(empty)", "(empty)", "EMPTY_STATE_PASS"].join(" | "));
      combos += 1;
    }
  }
  writeLog("filter-matrix.log", [...rows, "combos=" + combos]);
  expect(combos).toBe(24);
});

test("加入、移除、清空对比；第 4 个被拒并给出 aria-live 提示", async ({ page }) => {
  await page.goto("/selector?" + ALL);
  await expect(page.getByTestId("chart-empty")).toBeVisible();

  await page.getByTestId("add-bbar-vis").click();
  await expect(page).toHaveURL(/compare=bbar-vis$/);
  await expect(page.getByTestId("compare-chip-bbar-vis")).toBeVisible();
  await expect(page.getByTestId("chart")).toHaveAttribute("data-series-count", "1");
  await expect(page.getByTestId("selector-live")).toContainText("已加入");

  await page.getByTestId("add-bbar-nir").click();
  await expect(page).toHaveURL(/compare=bbar-vis,bbar-nir$/);
  await expect(page.getByTestId("chart")).toHaveAttribute("data-series-count", "2");

  await page.getByTestId("add-dual-band-ar").click();
  await expect(page).toHaveURL(/compare=bbar-vis,bbar-nir,dual-band-ar$/);
  await expect(page.getByTestId("compare-count")).toHaveText("对比 3 / 3");
  await expect(page.locator("[data-testid^='compare-chip-']")).toHaveCount(3);

  const before = page.url();
  await page.getByTestId("add-bbar-uv").click();
  await expect(page.getByTestId("selector-live")).toContainText("最多对比 3 个膜系");
  await expect(page.getByTestId("compare-count")).toHaveText("对比 3 / 3");
  await expect(page.locator("[data-testid^='compare-chip-']")).toHaveCount(3);
  expect(page.url()).toBe(before);

  await page.getByTestId("remove-bbar-nir").click();
  await expect(page.locator("[data-testid^='compare-chip-']")).toHaveCount(2);
  await expect(page.getByTestId("chart")).toHaveAttribute("data-series-count", "2");
  await expect(page.getByTestId("selector-live")).toContainText("已移除");

  await page.getByTestId("clear-compare").click();
  await expect(page.locator("[data-testid^='compare-chip-']")).toHaveCount(0);
  await expect(page.getByTestId("chart-empty")).toBeVisible();
  await expect(page.getByTestId("selector-live")).toContainText("对比清单已清空");
});

test("冷开分享 URL 可还原筛选、角度与对比清单；刷新不丢", async ({ page }) => {
  const url = "/selector?substrate=bk7&band=vis&angle=45&compare=bbar-vis,shortpass-500";
  await page.goto(url);
  await expect(page.getByTestId("filter-substrate")).toHaveValue("bk7");
  await expect(page.getByTestId("filter-band")).toHaveValue("vis");
  await expect(page.getByTestId("filter-angle")).toHaveValue("45");
  await expect(page.locator("[data-testid^='compare-chip-']")).toHaveCount(2);
  await expect(page.getByTestId("compare-chip-bbar-vis")).toBeVisible();
  await expect(page.getByTestId("compare-chip-shortpass-500")).toBeVisible();
  await expect(page.getByTestId("chart")).toHaveAttribute("data-series-count", "2");
  await expect(page.getByTestId("result-count")).toHaveText("显示 1 / 12 个膜系");
  await expect(page.locator(".chart-legend__value").first()).toContainText("45° 均值");

  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByTestId("filter-substrate")).toHaveValue("bk7");
  await expect(page.getByTestId("filter-angle")).toHaveValue("45");
  await expect(page.locator("[data-testid^='compare-chip-']")).toHaveCount(2);
  await expect(page.getByTestId("chart")).toHaveAttribute("data-series-count", "2");
});

test("浏览器后退与前进可还原对比清单", async ({ page }) => {
  await page.goto("/selector?" + ALL);
  await page.getByTestId("add-bbar-vis").click();
  await expect(page).toHaveURL(/compare=bbar-vis$/);
  await page.getByTestId("add-bbar-nir").click();
  await expect(page).toHaveURL(/compare=bbar-vis,bbar-nir$/);
  await expect(page.getByTestId("chart")).toHaveAttribute("data-series-count", "2");

  await page.goBack();
  await expect(page).toHaveURL(/compare=bbar-vis$/);
  await expect(page.locator("[data-testid^='compare-chip-']")).toHaveCount(1);
  await expect(page.getByTestId("chart")).toHaveAttribute("data-series-count", "1");

  await page.goForward();
  await expect(page).toHaveURL(/compare=bbar-vis,bbar-nir$/);
  await expect(page.locator("[data-testid^='compare-chip-']")).toHaveCount(2);
  await expect(page.getByTestId("chart")).toHaveAttribute("data-series-count", "2");
});

test("非法参数回退默认；空结果有提示且可清除筛选", async ({ page }) => {
  await page.goto(
    "/selector?substrate=plastic&band=radio&angle=37&compare=bbar-vis,nope,bbar-vis,hrf-532,bbar-nir,dual-band-ar",
  );
  await expect(page.getByTestId("filter-substrate")).toHaveValue("all");
  await expect(page.getByTestId("filter-band")).toHaveValue("all");
  await expect(page.getByTestId("filter-angle")).toHaveValue("30");
  await expect(page.locator("[data-testid^='compare-chip-']")).toHaveCount(3);
  await expect(page.getByTestId("compare-chip-bbar-vis")).toBeVisible();
  await expect(page.getByTestId("compare-chip-hrf-532")).toBeVisible();
  await expect(page.getByTestId("compare-chip-bbar-nir")).toBeVisible();
  await expect(page.getByTestId("chart")).toHaveAttribute("data-series-count", "3");
  await expect(page).toHaveURL(/substrate=all&band=all&angle=30&compare=bbar-vis,hrf-532,bbar-nir$/);

  await page.goto("/selector?substrate=sapphire&band=vis-nir&angle=30&compare=");
  await expect(page.getByTestId("empty-state")).toBeVisible();
  await expect(page.getByTestId("result-count")).toHaveText("显示 0 / 12 个膜系");
  await expect(page.getByTestId("chart-empty")).toBeVisible();
  await page.getByTestId("clear-filters").click();
  await expect(page.getByTestId("result-count")).toHaveText("显示 12 / 12 个膜系");
  await expect(page.getByTestId("filter-substrate")).toHaveValue("all");
  await expect(page.getByTestId("filter-band")).toHaveValue("all");
});

test("图表图例与坐标轴可读，切换入射角会重算数值与曲线", async ({ page }) => {
  await page.goto("/selector?substrate=all&band=all&angle=30&compare=bbar-vis,bbar-nir,dual-band-ar");
  await expect(page.locator(".chart-legend__item")).toHaveCount(3);
  await expect(page.locator("[data-testid='chart'] polyline")).toHaveCount(3);
  const xTicks = (await page.locator("[data-testid='x-axis'] text").allTextContents()).join(" ");
  for (const v of ["300", "450", "600", "750", "900", "1050", "1200", "波长"]) expect(xTicks).toContain(v);
  const yTicks = (await page.locator("[data-testid='y-axis'] text").allTextContents()).join(" ");
  for (const v of ["0", "25", "50", "75", "100%"]) expect(yTicks).toContain(v);
  const tickSize = await page
    .locator("[data-testid='x-axis'] text")
    .first()
    .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(tickSize).toBeGreaterThanOrEqual(11);
  const legendSizes = await page
    .locator(".chart-legend__name")
    .evaluateAll((els) => els.map((el) => parseFloat(getComputedStyle(el).fontSize)));
  for (const s of legendSizes) expect(s).toBeGreaterThanOrEqual(11);
  const legendText = (await page.locator(".chart-legend__name").allTextContents()).join(" ");
  for (const name of ["BBAR-VIS", "BBAR-NIR", "Dual-Band AR"]) expect(legendText).toContain(name);
  await expect(page.locator(".chart-legend__swatch")).toHaveCount(3);

  const before = await page.locator(".chart-legend__value").allTextContents();
  await page.getByTestId("filter-angle").selectOption("60");
  await expect(page).toHaveURL(/angle=60/);
  await expect(page.getByTestId("filter-angle")).toHaveValue("60");
  await expect(page.locator(".result-row__metric span").first()).toHaveText("60° 平均透过率");
  const after = await page.locator(".chart-legend__value").allTextContents();
  expect(after).not.toEqual(before);
  await expect(page.locator(".chart-legend__value").first()).toContainText("60° 均值");
});
