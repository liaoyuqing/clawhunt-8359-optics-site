import { ANGLES, BAND_ORDER, SUBSTRATE_ORDER } from "./optics";
import type { Band, FilmSystem, Substrate } from "./types";

export type SubstrateFilter = "all" | Substrate;
export type BandFilter = "all" | Band;

export interface SelectorState {
  substrate: SubstrateFilter;
  band: BandFilter;
  angle: number;
  compare: string[];
}

export const DEFAULT_ANGLE = 30;
export const MAX_COMPARE = 3;

export const DEFAULT_SELECTOR: SelectorState = {
  substrate: "all",
  band: "all",
  angle: DEFAULT_ANGLE,
  compare: [],
};

export const ANGLE_OPTIONS: number[] = [...ANGLES];

type ParamSource = URLSearchParams | Record<string, string | string[] | undefined>;

function pick(params: ParamSource, key: string): string | undefined {
  if (params instanceof URLSearchParams) return params.get(key) ?? undefined;
  const v = params[key];
  return Array.isArray(v) ? v[0] : v;
}

/** URL → 状态；非法值一律回退默认（substrate/band → all，angle → 30，compare 去除未知项并截断到 3 个）。 */
export function parseSelectorParams(params: ParamSource, knownSlugs: readonly string[]): SelectorState {
  const rawSubstrate = pick(params, "substrate");
  const rawBand = pick(params, "band");
  const rawAngle = pick(params, "angle");
  const rawCompare = pick(params, "compare") ?? "";

  const substrate: SubstrateFilter =
    rawSubstrate === "all" || (SUBSTRATE_ORDER as string[]).includes(rawSubstrate ?? "")
      ? (rawSubstrate as SubstrateFilter)
      : "all";
  const band: BandFilter =
    rawBand === "all" || (BAND_ORDER as string[]).includes(rawBand ?? "") ? (rawBand as BandFilter) : "all";
  const angleNum = Number(rawAngle);
  const angle = rawAngle !== undefined && rawAngle !== "" && ANGLE_OPTIONS.includes(angleNum) ? angleNum : DEFAULT_ANGLE;

  const known = new Set(knownSlugs);
  const seen = new Set<string>();
  const compare: string[] = [];
  for (const part of rawCompare.split(",")) {
    const slug = part.trim();
    if (!slug || !known.has(slug) || seen.has(slug)) continue;
    seen.add(slug);
    compare.push(slug);
    if (compare.length >= MAX_COMPARE) break;
  }
  return { substrate, band, angle, compare };
}

export function canonicalQuery(state: SelectorState): string {
  // 固定参数顺序，逗号保持可读（slug 仅含小写字母、数字与连字符）
  const enc = (v: string) => encodeURIComponent(v);
  return (
    "substrate=" + enc(state.substrate) +
    "&band=" + enc(state.band) +
    "&angle=" + state.angle +
    "&compare=" + state.compare.map(enc).join(",")
  );
}

export function filterFilms(films: FilmSystem[], state: SelectorState): FilmSystem[] {
  return films.filter(
    (f) =>
      (state.substrate === "all" || f.substrate === state.substrate) &&
      (state.band === "all" || f.band === state.band),
  );
}

export interface CompareUpdate {
  state: SelectorState;
  kind: "added" | "removed" | "cleared" | "full" | "noop";
  message: string;
}

export function addToCompare(state: SelectorState, slug: string, displayName: string): CompareUpdate {
  if (state.compare.includes(slug)) {
    return { state, kind: "noop", message: displayName + " 已在对比清单中" };
  }
  if (state.compare.length >= MAX_COMPARE) {
    return { state, kind: "full", message: "最多对比 " + MAX_COMPARE + " 个膜系，请先移除一个后再加入" };
  }
  return {
    state: { ...state, compare: [...state.compare, slug] },
    kind: "added",
    message: "已加入 " + displayName + "，当前对比 " + (state.compare.length + 1) + " / " + MAX_COMPARE,
  };
}

export function removeFromCompare(state: SelectorState, slug: string, displayName: string): CompareUpdate {
  return {
    state: { ...state, compare: state.compare.filter((s) => s !== slug) },
    kind: "removed",
    message: "已移除 " + displayName,
  };
}

export function clearCompare(state: SelectorState): CompareUpdate {
  return { state: { ...state, compare: [] }, kind: "cleared", message: "对比清单已清空" };
}
