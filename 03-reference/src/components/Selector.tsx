"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { films, filmBySlug, materials } from "@/lib/dataset";
import { FILM_SHORT } from "@/lib/labels";
import {
  ANGLE_OPTIONS,
  DEFAULT_SELECTOR,
  MAX_COMPARE,
  addToCompare,
  canonicalQuery,
  clearCompare,
  filterFilms,
  parseSelectorParams,
  removeFromCompare,
  type SelectorState,
} from "@/lib/selector-state";
import {
  BANDS,
  BAND_ORDER,
  SUBSTRATES,
  SUBSTRATE_ORDER,
  WAVELENGTHS,
  filmMetrics,
  formatPercent,
  transmittanceSeries,
} from "@/lib/optics";
import { ChartSvg, type ChartSeries } from "./ChartSvg";

const SLUGS = films.map((f) => f.slug);
const CHART_DARK = ["#6fe0c8", "#f0b35a", "#b9a6ff"];
const SAMPLE_INDEXES = [0, 30, 60, 90, 120, 150, 180]; // 300, 450, 600, 750, 900, 1050, 1200 nm

export function Selector() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const current = searchParams.toString();
  const state = useMemo(() => parseSelectorParams(new URLSearchParams(current), SLUGS), [current]);
  const [live, setLive] = useState("");

  const metricsBySlug = useMemo(
    () => Object.fromEntries(films.map((f) => [f.slug, filmMetrics(f, materials)])),
    [],
  );

  const visible = useMemo(() => filterFilms(films, state), [state]);
  const series: ChartSeries[] = useMemo(
    () =>
      state.compare.map((slug, index) => {
        const film = filmBySlug[slug];
        return {
          slug,
          name: FILM_SHORT[slug] ?? slug,
          color: CHART_DARK[index % CHART_DARK.length],
          values: transmittanceSeries(film, materials, state.angle),
        };
      }),
    [state.compare, state.angle],
  );

  // 非法参数回退默认后，把地址栏规范化（replace 不新增历史记录）。
  useEffect(() => {
    const canonical = canonicalQuery(state);
    if (canonical !== current) router.replace("/selector?" + canonical, { scroll: false });
  }, [state, current, router]);

  const pushState = (next: SelectorState) => {
    router.push("/selector?" + canonicalQuery(next), { scroll: false });
  };

  const onFilter = (patch: Partial<SelectorState>) => {
    setLive("");
    pushState({ ...state, ...patch });
  };

  const onAdd = (slug: string, name: string) => {
    const result = addToCompare(state, slug, name);
    setLive(result.message);
    if (result.kind === "added") pushState(result.state);
  };

  const onRemove = (slug: string, name: string) => {
    const result = removeFromCompare(state, slug, name);
    setLive(result.message);
    pushState(result.state);
  };

  const onClear = () => {
    const result = clearCompare(state);
    setLive(result.message);
    pushState(result.state);
  };

  const onResetAll = () => {
    setLive("已重置全部筛选与对比清单");
    pushState(DEFAULT_SELECTOR);
  };

  const onResetFilters = () => {
    setLive("已清除筛选条件，保留对比清单");
    pushState({ ...state, substrate: "all", band: "all" });
  };

  return (
    <div className="selector-shell">
      <div className="container">
        <form
          className="selector-filters"
          aria-label="筛选膜系"
          onSubmit={(e) => e.preventDefault()}
        >
          <label className="select-field">
            <span>基底 SUBSTRATE</span>
            <select
              data-testid="filter-substrate"
              value={state.substrate}
              onChange={(e) => onFilter({ substrate: e.target.value as SelectorState["substrate"] })}
            >
              <option value="all">全部基底</option>
              {SUBSTRATE_ORDER.map((s) => (
                <option key={s} value={s}>
                  {SUBSTRATES[s].label}
                </option>
              ))}
            </select>
          </label>
          <label className="select-field">
            <span>波段 BAND</span>
            <select
              data-testid="filter-band"
              value={state.band}
              onChange={(e) => onFilter({ band: e.target.value as SelectorState["band"] })}
            >
              <option value="all">全部波段</option>
              {BAND_ORDER.map((b) => (
                <option key={b} value={b}>
                  {BANDS[b].label}
                </option>
              ))}
            </select>
          </label>
          <label className="select-field select-field--angle">
            <span>入射角 ANGLE</span>
            <select
              data-testid="filter-angle"
              value={String(state.angle)}
              onChange={(e) => onFilter({ angle: Number(e.target.value) })}
            >
              {ANGLE_OPTIONS.map((a) => (
                <option key={a} value={String(a)}>
                  {a}°
                </option>
              ))}
            </select>
          </label>
          <div className="selector-filter-note">
            <span data-testid="compare-count">对比 {state.compare.length} / {MAX_COMPARE}</span>
            <button type="button" className="link-button" onClick={onResetAll} data-testid="reset-all">
              重置条件
            </button>
          </div>
        </form>

        <div className="selector-layout">
          <section className="selector-results" aria-label="筛选结果">
            <div className="selector-results__head">
              <span>
                <strong>筛选结果</strong> · 当前 {state.angle}°
              </span>
              <span data-testid="result-count">
                显示 {visible.length} / {films.length} 个膜系
              </span>
            </div>

            {visible.length === 0 ? (
              <div className="result-empty" data-testid="empty-state">
                <strong>没有符合条件的膜系</strong>
                当前组合（{SUBSTRATES[state.substrate as keyof typeof SUBSTRATES]?.label ?? "全部基底"} ×{" "}
                {BANDS[state.band as keyof typeof BANDS]?.label ?? "全部波段"}）在 {films.length} 个标准膜系中没有匹配项。
                调整基底或波段，或清除筛选。
                <br />
                <button type="button" className="btn btn-ghost" onClick={onResetFilters} data-testid="clear-filters">
                  清除筛选
                </button>
              </div>
            ) : (
              <ul className="result-list">
                {visible.map((f) => {
                  const inCompare = state.compare.includes(f.slug);
                  const tavg = metricsBySlug[f.slug].tavg[String(state.angle)];
                  return (
                    <li key={f.slug} data-testid="result-row" data-slug={f.slug}>
                      <div>
                        <span className="result-row__family">{f.family}</span>
                        <span className="result-row__title">
                          <Link href={"/films/" + f.slug}>{f.name}</Link>
                        </span>
                        <span className="result-row__meta">
                          {SUBSTRATES[f.substrate].short} · {BANDS[f.band].short} · {f.layers.length} 层 ·{" "}
                          {f.designWavelengthNm} nm
                        </span>
                      </div>
                      <div className="result-row__metric">
                        <strong>{formatPercent(tavg)}</strong>
                        <span>{state.angle}° 平均透过率</span>
                      </div>
                      <div className="result-row__actions">
                        {inCompare ? (
                          <button
                            type="button"
                            className="btn-small btn-small--quiet"
                            data-testid={"remove-" + f.slug}
                            onClick={() => onRemove(f.slug, f.name)}
                          >
                            移除对比
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn-small"
                            data-testid={"add-" + f.slug}
                            onClick={() => onAdd(f.slug, f.name)}
                          >
                            加入对比
                          </button>
                        )}
                        <Link className="link-button" href={"/films/" + f.slug}>
                          查看详情
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="selector-chart-card dark-surface" aria-label="对比曲线">
            <div className="selector-chart-card__head">
              <div>
                <p className="selector-chart-card__title">理论透过率曲线</p>
                <p className="selector-chart-card__sub">
                  非偏振平均 · 入射角 {state.angle}° · 300–1200 nm
                </p>
              </div>
              <span className="selector-chart-card__badge">
                {series.length} / {MAX_COMPARE}
              </span>
            </div>

            {series.length === 0 ? (
              <div className="chart-empty" data-testid="chart-empty">
                尚未加入对比膜系。
                <br />
                在左侧选择最多 3 个膜系，查看 300–1200 nm 的理论透过率曲线。
              </div>
            ) : (
              <>
                <ul className="chart-legend" aria-label="曲线图例">
                  {series.map((s) => (
                    <li key={s.slug} className="chart-legend__item">
                      <span className="chart-legend__swatch" style={{ background: s.color }} aria-hidden="true" />
                      <span className="chart-legend__name">{s.name}</span>
                      <span className="chart-legend__value">{renderSeriesSummary(s.slug, state.angle)}</span>
                      <button
                        type="button"
                        className="chart-legend__remove"
                        aria-label={"从对比中移除 " + s.name}
                        data-testid={"legend-remove-" + s.slug}
                        onClick={() => onRemove(s.slug, filmBySlug[s.slug].name)}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
                <ChartSvg
                  series={series}
                  variant="dark"
                  ariaLabel={series.map((s) => s.name).join("、") + " 在 " + state.angle + " 度入射角下的理论透过率曲线"}
                />
                <details className="chart-data">
                  <summary>查看采样数据（每 150 nm）</summary>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th scope="col">波长 / nm</th>
                        {series.map((s) => (
                          <th key={s.slug} scope="col">
                            {s.name}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {SAMPLE_INDEXES.map((idx) => (
                        <tr key={idx}>
                          <th scope="row">{WAVELENGTHS[idx]}</th>
                          {series.map((s) => (
                            <td key={s.slug}>{formatPercent(s.values[idx], 2)}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              </>
            )}

            <div className="selector-compare-foot">
              <div className="selector-compare-foot__title">
                <span>
                  对比清单 {state.compare.length} / {MAX_COMPARE}
                </span>
                <button
                  type="button"
                  className="link-button"
                  style={{ color: "#6fe0c8" }}
                  onClick={onClear}
                  data-testid="clear-compare"
                >
                  清空对比
                </button>
              </div>
              <div className="selector-compare-foot__chips">
                {state.compare.map((slug, index) => (
                  <span key={slug} className="compare-chip" data-testid={"compare-chip-" + slug}>
                    <span
                      className="compare-chip__dot"
                      style={{ background: CHART_DARK[index % CHART_DARK.length] }}
                      aria-hidden="true"
                    />
                    {FILM_SHORT[slug] ?? slug}
                    <button
                      type="button"
                      className="compare-chip__x"
                      aria-label={"移除 " + (FILM_SHORT[slug] ?? slug)}
                      onClick={() => onRemove(slug, filmBySlug[slug].name)}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <p className="selector-live" role="status" aria-live="polite" data-testid="selector-live">
                {live}
              </p>
              <p className="selector-note">
                最多对比 {MAX_COMPARE} 个膜系。基底、波段、入射角与对比清单都会写入链接，刷新、直链与浏览器后退均可还原。
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function renderSeriesSummary(slug: string, angle: number): string {
  const film = filmBySlug[slug];
  if (!film) return "";
  const m = filmMetrics(film, materials);
  return angle + "° 均值 " + formatPercent(m.tavg[String(angle)]);
}
