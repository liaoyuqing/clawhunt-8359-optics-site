import { films, materials } from "@/lib/dataset";
import { transmittanceSeries } from "@/lib/optics";
import { FILM_SHORT } from "@/lib/labels";
import { ChartSvg, type ChartSeries } from "./ChartSvg";

const HERO_SLUGS = ["bbar-vis", "bbar-nir", "dual-band-ar"];
const DARK_COLORS = ["#6fe0c8", "#f0b35a", "#b9a6ff"];

export function HeroCard() {
  const series: ChartSeries[] = HERO_SLUGS.map((slug, i) => {
    const film = films.find((f) => f.slug === slug);
    if (!film) throw new Error("hero film missing: " + slug);
    return {
      slug,
      name: FILM_SHORT[slug] ?? slug,
      color: DARK_COLORS[i],
      values: transmittanceSeries(film, materials, 30),
    };
  });

  return (
    <aside className="hero-card dark-surface" aria-label="膜系选型器曲线预览">
      <p className="hero-card__title">膜系选型器 · 实时曲线</p>
      <p className="hero-card__sub">非偏振平均透过率 / 入射角 30°</p>
      <ul className="legend" aria-label="曲线图例">
        {series.map((s) => (
          <li key={s.slug} className="legend-item">
            <span className="legend-swatch" style={{ background: s.color }} aria-hidden="true" />
            {s.name}
          </li>
        ))}
      </ul>
      <ChartSvg
        series={series}
        variant="dark"
        ariaLabel="BBAR-VIS、BBAR-NIR 与 Dual-Band AR 在 30 度入射角下的理论透过率曲线"
      />
      <div className="hero-card__foot">对比清单 3 / 3</div>
      <div className="hero-card__chips">
        {series.map((s) => (
          <span key={s.slug} className="compare-chip">
            <span className="compare-chip__dot" style={{ background: s.color }} aria-hidden="true" />
            {s.name}
          </span>
        ))}
      </div>
      <p className="hero-card__note">浏览器内逐波长计算 · 无外部请求 · 每 5 nm 一个采样点</p>
    </aside>
  );
}
