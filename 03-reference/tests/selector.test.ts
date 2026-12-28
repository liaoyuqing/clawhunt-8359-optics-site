import { describe, expect, it } from "vitest";
import { films } from "@/lib/dataset";
import {
  DEFAULT_SELECTOR,
  MAX_COMPARE,
  addToCompare,
  canonicalQuery,
  clearCompare,
  filterFilms,
  parseSelectorParams,
  removeFromCompare,
} from "@/lib/selector-state";

const SLUGS = films.map((f) => f.slug);

describe("选型器 URL 状态", () => {
  it("空参数返回默认：全部基底 / 全部波段 / 30° / 空对比", () => {
    expect(parseSelectorParams(new URLSearchParams(""), SLUGS)).toEqual(DEFAULT_SELECTOR);
  });

  it("合法参数被完整解析", () => {
    const state = parseSelectorParams(
      new URLSearchParams("substrate=bk7&band=vis&angle=15&compare=bbar-vis,shortpass-500"),
      SLUGS,
    );
    expect(state).toEqual({ substrate: "bk7", band: "vis", angle: 15, compare: ["bbar-vis", "shortpass-500"] });
  });

  it("非法 substrate / band / angle 回退默认值", () => {
    const state = parseSelectorParams(
      new URLSearchParams("substrate=plastic&band=radio&angle=37&compare=bbar-vis"),
      SLUGS,
    );
    expect(state.substrate).toBe("all");
    expect(state.band).toBe("all");
    expect(state.angle).toBe(30);
    expect(state.compare).toEqual(["bbar-vis"]);
  });

  it("compare 去除未知 slug 与重复项，并截断到 3 个", () => {
    const state = parseSelectorParams(
      new URLSearchParams("compare=bbar-vis,nope,bbar-vis,hrf-532,bbar-nir,dual-band-ar,longpass-650"),
      SLUGS,
    );
    expect(state.compare).toHaveLength(MAX_COMPARE);
    expect(state.compare).toEqual(["bbar-vis", "hrf-532", "bbar-nir"]);
  });

  it("canonicalQuery 解析后可还原同一状态", () => {
    const state = { substrate: "sapphire" as const, band: "nir" as const, angle: 60, compare: ["bbar-nir-sapphire"] };
    const qs = canonicalQuery(state);
    expect(qs).toBe("substrate=sapphire&band=nir&angle=60&compare=bbar-nir-sapphire");
    expect(parseSelectorParams(new URLSearchParams(qs), SLUGS)).toEqual(state);
  });
});

describe("筛选与对比清单操作", () => {
  it("筛选结果与 12 膜系数据一致", () => {
    expect(filterFilms(films, { substrate: "all", band: "all", angle: 30, compare: [] })).toHaveLength(12);
    expect(filterFilms(films, { substrate: "bk7", band: "all", angle: 30, compare: [] })).toHaveLength(6);
    expect(filterFilms(films, { substrate: "fused-silica", band: "all", angle: 30, compare: [] })).toHaveLength(3);
    expect(filterFilms(films, { substrate: "sapphire", band: "all", angle: 30, compare: [] })).toHaveLength(3);
    expect(filterFilms(films, { substrate: "sapphire", band: "vis-nir", angle: 30, compare: [] })).toHaveLength(0);
  });

  it("加入、重复加入、移除、清空", () => {
    let state = { ...DEFAULT_SELECTOR };
    const a = addToCompare(state, "bbar-vis", "宽谱增透 BBAR-VIS");
    expect(a.kind).toBe("added");
    expect(a.state.compare).toEqual(["bbar-vis"]);
    const again = addToCompare(a.state, "bbar-vis", "宽谱增透 BBAR-VIS");
    expect(again.kind).toBe("noop");
    expect(again.state.compare).toEqual(["bbar-vis"]);
    state = removeFromCompare(a.state, "bbar-vis", "宽谱增透 BBAR-VIS").state;
    expect(state.compare).toEqual([]);
    const c = clearCompare({ ...state, compare: ["bbar-vis", "hrf-532"] });
    expect(c.kind).toBe("cleared");
    expect(c.state.compare).toEqual([]);
  });

  it("第 4 个加入被拒，状态不变且给出 aria-live 提示文案", () => {
    const full = { ...DEFAULT_SELECTOR, compare: ["bbar-vis", "bbar-nir", "dual-band-ar"] };
    const result = addToCompare(full, "hrf-532", "532 nm 高反膜 HRF-532");
    expect(result.kind).toBe("full");
    expect(result.state).toBe(full);
    expect(result.state.compare).toHaveLength(3);
    expect(result.message).toContain("最多对比 3 个膜系");
  });
});
