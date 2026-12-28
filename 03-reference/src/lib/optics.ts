import type { Band, FilmMetrics, FilmSystem, MaterialsFile, Substrate } from "./types";

/** 全局采样网格：300–1200 nm，步长 5 nm，共 181 点（与 golden 一致）。 */
export const GRID_START = 300;
export const GRID_END = 1200;
export const GRID_STEP = 5;
export const WAVELENGTHS: readonly number[] = Array.from(
  { length: (GRID_END - GRID_START) / GRID_STEP + 1 },
  (_, i) => GRID_START + i * GRID_STEP,
);

export const ANGLES = [0, 15, 30, 45, 60] as const;
export type Angle = (typeof ANGLES)[number];

export const BANDS: Record<Band, { label: string; short: string; range: [number, number] | null }> = {
  uv: { label: "紫外 UV", short: "UV", range: [300, 400] },
  vis: { label: "可见光 VIS", short: "VIS", range: [400, 700] },
  nir: { label: "近红外 NIR", short: "NIR", range: [700, 1200] },
  "vis-nir": { label: "可见–近红外 VIS–NIR", short: "VIS–NIR", range: [400, 1100] },
  laser: { label: "激光线 Laser", short: "Laser", range: null },
};

export const BAND_ORDER: Band[] = ["uv", "vis", "nir", "vis-nir", "laser"];

export const SUBSTRATES: Record<Substrate, { label: string; short: string }> = {
  bk7: { label: "BK7 硼硅光学玻璃", short: "BK7" },
  "fused-silica": { label: "熔融石英", short: "Fused Silica" },
  sapphire: { label: "蓝宝石（o 光）", short: "Sapphire" },
};

export const SUBSTRATE_ORDER: Substrate[] = ["bk7", "fused-silica", "sapphire"];

type C = [number, number];

const cadd = (a: C, b: C): C => [a[0] + b[0], a[1] + b[1]];
const csub = (a: C, b: C): C => [a[0] - b[0], a[1] - b[1]];
const cmul = (a: C, b: C): C => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const cscale = (a: C, k: number): C => [a[0] * k, a[1] * k];
const cdiv = (a: C, b: C): C => {
  const d = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
};
const cabs2 = (a: C): number => a[0] * a[0] + a[1] * a[1];

/** Cauchy 折射率：n(λ) = A + B/λ² + C/λ⁴，λ 单位 nm。 */
export function refractiveIndex(materials: MaterialsFile, id: string, wavelengthNm: number): number {
  const m = materials.materials[id];
  if (!m) throw new Error("unknown material: " + id);
  const l2 = wavelengthNm * wavelengthNm;
  return m.A + m.B / l2 + m.C / (l2 * l2);
}

/** 膜系工作波段；激光线取设计波长 ±15 nm 后对齐到 5 nm 网格（与 golden.py 一致）。 */
export function bandRange(film: Pick<FilmSystem, "band" | "designWavelengthNm">): [number, number] {
  const r = BANDS[film.band].range;
  if (r) return [r[0], r[1]];
  const lam0 = film.designWavelengthNm;
  return [Math.floor((lam0 - 15) / 5) * 5, Math.ceil((lam0 + 15) / 5) * 5];
}

export function bandWavelengths(film: Pick<FilmSystem, "band" | "designWavelengthNm">): number[] {
  const [lo, hi] = bandRange(film);
  return WAVELENGTHS.filter((w) => w >= lo && w <= hi);
}

/** 单偏振（s 或 p）的多层相干透过率，特征矩阵法；无损介质 T = 1 - |r|²。 */
function transmittancePol(
  film: FilmSystem,
  materials: MaterialsFile,
  wavelengthNm: number,
  thetaDeg: number,
  pol: "s" | "p",
): number {
  const theta0 = (thetaDeg * Math.PI) / 180;
  const n0 = materials.ambient.n;
  const sin0 = Math.sin(theta0);
  const ns = refractiveIndex(materials, film.substrate, wavelengthNm);
  const cosS = Math.sqrt(Math.max(0, 1 - (sin0 / ns) ** 2));
  const eta0 = pol === "s" ? n0 * Math.cos(theta0) : n0 / Math.cos(theta0);
  const etaS = pol === "s" ? ns * cosS : ns / cosS;

  let m00: C = [1, 0];
  let m01: C = [0, 0];
  let m10: C = [0, 0];
  let m11: C = [1, 0];
  for (const layer of film.layers) {
    const n = refractiveIndex(materials, layer.material, wavelengthNm);
    const cosJ = Math.sqrt(Math.max(0, 1 - (sin0 / n) ** 2));
    const eta = pol === "s" ? n * cosJ : n / cosJ;
    const delta = (2 * Math.PI * n * layer.thicknessNm * cosJ) / wavelengthNm;
    const c = Math.cos(delta);
    const s = Math.sin(delta);
    const a00: C = [c, 0];
    const a01: C = [0, s / eta];
    const a10: C = [0, eta * s];
    const a11: C = [c, 0];
    const n00 = cadd(cmul(m00, a00), cmul(m01, a10));
    const n01 = cadd(cmul(m00, a01), cmul(m01, a11));
    const n10 = cadd(cmul(m10, a00), cmul(m11, a10));
    const n11 = cadd(cmul(m10, a01), cmul(m11, a11));
    m00 = n00;
    m01 = n01;
    m10 = n10;
    m11 = n11;
  }
  const B = cadd(m00, cscale(m01, etaS));
  const Cc = cadd(m10, cscale(m11, etaS));
  const r = cdiv(csub(cscale(B, eta0), Cc), cadd(cscale(B, eta0), Cc));
  return 1 - cabs2(r);
}

/** 非偏振平均透过率 T = (T_s + T_p) / 2。 */
export function transmittance(film: FilmSystem, materials: MaterialsFile, wavelengthNm: number, thetaDeg: number): number {
  const ts = transmittancePol(film, materials, wavelengthNm, thetaDeg, "s");
  const tp = transmittancePol(film, materials, wavelengthNm, thetaDeg, "p");
  const v = 0.5 * (ts + tp);
  return Math.min(1, Math.max(0, v));
}

export function transmittanceSeries(film: FilmSystem, materials: MaterialsFile, thetaDeg: number): number[] {
  return WAVELENGTHS.map((w) => transmittance(film, materials, w, thetaDeg));
}

/** 膜系特征矩阵：各入射角的工作波段平均透过率、峰值与带内最值（0°）。 */
export function filmMetrics(film: FilmSystem, materials: MaterialsFile): FilmMetrics {
  const bandWl = bandWavelengths(film);
  const tavg: Record<string, number> = {};
  for (const angle of ANGLES) {
    let sum = 0;
    for (const w of bandWl) sum += transmittance(film, materials, w, angle);
    tavg[String(angle)] = sum / bandWl.length;
  }
  const t0 = bandWl.map((w) => transmittance(film, materials, w, 0));
  const all0 = WAVELENGTHS.map((w) => transmittance(film, materials, w, 0));
  return {
    tavg,
    peak: Math.max(...all0),
    bandMin: Math.min(...t0),
    bandMax: Math.max(...t0),
    bandRangeNm: bandRange(film),
  };
}

export function formatPercent(v: number, digits = 1): string {
  return (v * 100).toFixed(digits) + "%";
}

export function formatNm(v: number): string {
  return (v / 1000).toFixed(3).replace(/0+$/, "").replace(/\.$/, "") + " µm";
}

export function materialLabel(materials: MaterialsFile, id: string): string {
  return materials.materials[id]?.name ?? id;
}
