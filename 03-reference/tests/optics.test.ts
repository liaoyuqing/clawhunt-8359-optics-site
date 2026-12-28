import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const CHECK_DIR = path.resolve(process.cwd(), "..", "proof", "checks");
function log(name: string, lines: string[]) {
  fs.mkdirSync(CHECK_DIR, { recursive: true });
  fs.writeFileSync(path.join(CHECK_DIR, name), lines.join("\n") + "\n", "utf8");
}
import goldenRaw from "../../04-rubric/golden/golden.json";
import { films, getFilm, materials } from "@/lib/dataset";
import {
  ANGLES,
  WAVELENGTHS,
  bandRange,
  bandWavelengths,
  filmMetrics,
  transmittance,
  transmittanceSeries,
} from "@/lib/optics";
import type { Band, FilmSystem, Substrate } from "@/lib/types";

interface GoldenSystem {
  bandRangeNm: [number, number];
  tavg: Record<string, number>;
  peak: number;
  bandMin: number;
  bandMax: number;
  curves: Record<string, number[]>;
}
interface Golden {
  handcalc: { id: string; values: Record<string, number>; T_percent: number }[];
  systems: Record<string, GoldenSystem>;
  checkpoints: { slug: string; wavelengthNm: number; angleDeg: number; transmittance: number }[];
  queries: {
    id: string;
    substrate: string;
    band: string;
    angle: number;
    compare: string[];
    matchedSlugs: string[];
    matchedCount: number;
    compared: { slug: string; tavg: number; samples: { wavelengthNm: number; transmittance: number }[] }[];
  }[];
}
const golden = goldenRaw as unknown as Golden;

function oneLayer(thicknessNm: number, substrate: Substrate): FilmSystem {
  return {
    order: 0,
    slug: "handcalc",
    name: "handcalc",
    family: "增透膜",
    band: "vis" as Band,
    substrate,
    designWavelengthNm: 550,
    summary: "",
    description: "",
    applications: [],
    tags: [],
    layers: [{ material: "mgf2", thicknessNm }],
    seed: 0,
    synthetic: true,
  };
}

describe("薄膜光学引擎 · 手算样例", () => {
  it("H1 裸 BK7 在 550 nm / 0° 的透过率与闭式解一致", () => {
    const h = golden.handcalc.find((x) => x.id === "H1")!;
    const bare = { ...oneLayer(0, "bk7"), layers: [] };
    const t = transmittance(bare, materials, 550, 0);
    expect(h.values.T).toBeCloseTo(t, 5);
    expect(Math.abs(t - h.values.T)).toBeLessThanOrEqual(5e-5);
  });

  it("H2 单层 MgF2 99.6 nm 在 550 nm / 0° 与四分之一波长闭式解一致", () => {
    const h = golden.handcalc.find((x) => x.id === "H2")!;
    const t = transmittance(oneLayer(99.6, "bk7"), materials, 550, 0);
    expect(Math.abs(t - h.values.T)).toBeLessThanOrEqual(5e-5);
    expect(h.T_percent).toBeCloseTo(98.7159, 4);
  });

  it("H3 单层 MgF2 99.6 nm 在 550 nm / 30° 的 s/p 平均与特征矩阵手算一致", () => {
    const h = golden.handcalc.find((x) => x.id === "H3")!;
    const t = transmittance(oneLayer(99.6, "bk7"), materials, 550, 30);
    expect(Math.abs(t - h.values.T_np)).toBeLessThanOrEqual(5e-5);
  });
});

describe("薄膜光学引擎 · 与独立 Python golden 对拍", () => {
  it("12 个膜系 × 5 个入射角 × 181 个波长点的曲线一致", () => {
    let maxAbs = 0;
    for (const film of films) {
      const g = golden.systems[film.slug];
      for (const angle of ANGLES) {
        const series = transmittanceSeries(film, materials, angle);
        expect(series).toHaveLength(WAVELENGTHS.length);
        expect(series).toHaveLength(181);
        const expected = g.curves[String(angle)];
        for (let i = 0; i < expected.length; i += 1) {
          maxAbs = Math.max(maxAbs, Math.abs(series[i] - expected[i]));
        }
      }
    }
    expect(maxAbs).toBeLessThanOrEqual(2e-6);
    log("golden-curves.log", [
      "systems=12 angles=5 wavelengths=181 points=" + 12 * 5 * 181,
      "maxAbsDiffT=" + maxAbs.toExponential(3),
      "maxDiffPp=" + (maxAbs * 100).toExponential(3),
      "toleranceAbs=2e-6",
      "result=PASS",
    ]);
  });

  it("工作波段、各角度平均透过率、峰值与带内最值一致", () => {
    for (const film of films) {
      const g = golden.systems[film.slug];
      expect(bandRange(film)).toEqual(g.bandRangeNm);
      expect(bandWavelengths(film).length).toBeGreaterThan(0);
      const m = filmMetrics(film, materials);
      for (const angle of ANGLES) {
        expect(Math.abs(m.tavg[String(angle)] - g.tavg[String(angle)])).toBeLessThanOrEqual(2e-6);
      }
      expect(Math.abs(m.peak - g.peak)).toBeLessThanOrEqual(2e-6);
      expect(Math.abs(m.bandMin - g.bandMin)).toBeLessThanOrEqual(2e-6);
      expect(Math.abs(m.bandMax - g.bandMax)).toBeLessThanOrEqual(2e-6);
    }
  });

  it("288 个抽检点（8 波长 × 3 角度 × 12 膜系）绝对误差均不超过 0.5 个百分点", () => {
    expect(golden.checkpoints).toHaveLength(288);
    let maxPp = 0;
    for (const cp of golden.checkpoints) {
      const film = getFilm(cp.slug)!;
      const t = transmittance(film, materials, cp.wavelengthNm, cp.angleDeg);
      const pp = Math.abs(t - cp.transmittance) * 100;
      maxPp = Math.max(maxPp, pp);
      expect(pp).toBeLessThanOrEqual(0.5);
    }
    // 同一算法、同一输入，实测误差应远小于 0.5 个百分点
    expect(maxPp).toBeLessThanOrEqual(0.001);
    const hc = golden.handcalc.map((h) => h.id + "=" + h.T_percent + "%").join(" | ");
    log("golden-checkpoints.log", [
      "checkpoints=" + golden.checkpoints.length,
      "thresholdPp=0.5",
      "maxErrorPp=" + maxPp.toFixed(6),
      "handcalc=" + hc,
      "result=PASS",
    ]);
  });

  it("12 组选型查询的结果集（匹配 slug、对比均值、采样点）全部一致", () => {
    expect(golden.queries).toHaveLength(12);
    let matched = 0;
    const queryRows: string[] = [];
    for (const q of golden.queries) {
      const got = films.filter(
        (f) =>
          (q.substrate === "all" || f.substrate === q.substrate) &&
          (q.band === "all" || f.band === q.band),
      );
      expect(got.map((f) => f.slug)).toEqual(q.matchedSlugs);
      expect(got.length).toBe(q.matchedCount);
      for (const cmp of q.compared) {
        const film = getFilm(cmp.slug)!;
        const wl = bandWavelengths(film);
        const tavg = wl.reduce((sum, w) => sum + transmittance(film, materials, w, q.angle), 0) / wl.length;
        expect(Math.abs(tavg - cmp.tavg)).toBeLessThanOrEqual(2e-6);
        for (const s of cmp.samples) {
          expect(Math.abs(transmittance(film, materials, s.wavelengthNm, q.angle) - s.transmittance)).toBeLessThanOrEqual(2e-6);
        }
      }
      queryRows.push([q.id, q.substrate + "×" + q.band + "@" + q.angle + "°", "matched=" + q.matchedCount + " [" + q.matchedSlugs.join(",") + "]", "compared=" + q.compare.length, "PASS"].join(" | "));
      matched += 1;
    }
    expect(matched).toBe(12);
    log("golden-queries.log", [...queryRows, "queriesMatched=12/12", "result=PASS"]);
  });
});

describe("合成数据完整性", () => {
  it("12 个膜系、slug 唯一、order 连续、波段与基底取值合法", () => {
    expect(films).toHaveLength(12);
    expect(new Set(films.map((f) => f.slug)).size).toBe(12);
    expect(films.map((f) => f.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(new Set(films.map((f) => f.substrate))).toEqual(new Set(["bk7", "fused-silica", "sapphire"]));
    expect(new Set(films.map((f) => f.band))).toEqual(new Set(["uv", "vis", "nir", "vis-nir", "laser"]));
    for (const film of films) {
      expect(film.layers.length).toBeGreaterThanOrEqual(5);
      expect(film.layers.length).toBeLessThanOrEqual(21);
      for (const layer of film.layers) {
        expect(materials.materials[layer.material]).toBeDefined();
        expect(layer.thicknessNm).toBeGreaterThanOrEqual(8);
        expect(layer.thicknessNm).toBeLessThanOrEqual(900);
      }
      expect(film.synthetic).toBe(true);
      expect(film.seed).toBe(20261229);
    }
  });

  it("空结果组合存在：蓝宝石 + VIS–NIR 无匹配膜系", () => {
    const empty = films.filter((f) => f.substrate === "sapphire" && f.band === "vis-nir");
    expect(empty).toHaveLength(0);
  });
});
