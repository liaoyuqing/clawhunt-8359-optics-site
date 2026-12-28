import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChartSvg, type ChartSeries } from "@/components/ChartSvg";
import { films, getFilm, materials } from "@/lib/dataset";
import { FAMILY_TONE, FILM_SHORT } from "@/lib/labels";
import {
  ANGLES,
  BANDS,
  SUBSTRATES,
  filmMetrics,
  formatPercent,
  refractiveIndex,
  transmittanceSeries,
} from "@/lib/optics";

export const dynamicParams = false;

export function generateStaticParams() {
  return films.map((film) => ({ slug: film.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const film = getFilm(slug);
  if (!film) return { title: "膜系不存在" };
  return {
    title: film.name,
    description: film.summary,
  };
}

const CHIP_TONE: Record<string, string> = {
  teal: "chip chip--teal",
  amber: "chip chip--amber",
  violet: "chip chip--violet",
  blue: "chip chip--blue",
};

export default async function FilmDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const film = getFilm(slug);
  if (!film) notFound();

  const metrics = filmMetrics(film, materials);
  const tone = FAMILY_TONE[film.family] ?? "teal";
  const series: ChartSeries[] = [
    {
      slug: film.slug,
      name: FILM_SHORT[film.slug] ?? film.slug,
      color: "#6fe0c8",
      values: transmittanceSeries(film, materials, 0),
    },
  ];
  const [lo, hi] = metrics.bandRangeNm;

  return (
    <div className="container">
      <nav className="breadcrumb" aria-label="面包屑">
        <Link href="/">首页</Link>
        <span aria-hidden="true">›</span>
        <Link href="/films">膜系库</Link>
        <span aria-hidden="true">›</span>
        <span aria-current="page">{film.name}</span>
      </nav>

      <header className="detail-head">
        <div className="detail-chips">
          <span className={CHIP_TONE[tone] ?? "chip"}>{film.family}</span>
          <span className="chip">{BANDS[film.band].label}</span>
          <span className="chip">教学合成</span>
        </div>
        <h1 className="detail-title">{film.name}</h1>
        <p className="detail-summary">{film.summary}</p>
        <dl className="detail-meta">
          <div className="detail-meta__item">
            <dt className="detail-meta__label">基底 SUBSTRATE</dt>
            <dd className="detail-meta__value">{SUBSTRATES[film.substrate].label}</dd>
          </div>
          <div className="detail-meta__item">
            <dt className="detail-meta__label">膜层 LAYERS</dt>
            <dd className="detail-meta__value">{film.layers.length} 层介质膜</dd>
          </div>
          <div className="detail-meta__item">
            <dt className="detail-meta__label">设计波长 DESIGN</dt>
            <dd className="detail-meta__value">{film.designWavelengthNm} nm</dd>
          </div>
          <div className="detail-meta__item">
            <dt className="detail-meta__label">工作波段 BAND</dt>
            <dd className="detail-meta__value">
              {lo}–{hi} nm
            </dd>
          </div>
        </dl>
      </header>

      <div className="detail-grid">
        <div>
          <section className="detail-section prose" aria-labelledby="detail-desc-title">
            <h2 id="detail-desc-title">膜系说明</h2>
            <p>{film.description}</p>
            <p>
              本膜系属于「{film.family}」，工作波段为 {BANDS[film.band].label}（{lo}–{hi} nm）。全部色散参数与膜厚由固定种子脚本合成，用于教学与评测，不代表任何厂商的实测数据。
            </p>
          </section>

          <section className="detail-section" aria-labelledby="detail-layers-title">
            <h2 id="detail-layers-title">膜层结构</h2>
            <p className="muted" style={{ fontSize: 13, marginBottom: 12 }}>
              从空气侧到基底侧共 {film.layers.length} 层；厚度单位 nm，折射率为 550 nm 处的 Cauchy 模型值。
            </p>
            <div className="layer-table-wrap">
              <table className="layer-table">
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col">材料</th>
                    <th scope="col" className="num">
                      n(550 nm)
                    </th>
                    <th scope="col" className="num">
                      厚度 / nm
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {film.layers.map((layer, index) => (
                    <tr key={index}>
                      <td className="layer-index">{String(index + 1).padStart(2, "0")}</td>
                      <td>{materials.materials[layer.material].name}</td>
                      <td className="num">{refractiveIndex(materials, layer.material, 550).toFixed(4)}</td>
                      <td className="num">{layer.thicknessNm.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="detail-section" aria-labelledby="detail-perf-title">
            <h2 id="detail-perf-title">性能（特征矩阵，非偏振平均）</h2>
            <div className="card" style={{ padding: "8px 20px" }}>
              <table className="perf-table">
                <thead>
                  <tr>
                    <th scope="col">入射角</th>
                    <th scope="col">工作波段内平均透过率</th>
                  </tr>
                </thead>
                <tbody>
                  {ANGLES.map((angle) => (
                    <tr key={angle}>
                      <th scope="row">{angle}°</th>
                      <td>{formatPercent(metrics.tavg[String(angle)], 2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted" style={{ fontSize: 12, marginTop: 10, lineHeight: 1.7 }}>
              工作波段 {lo}–{hi} nm；0° 峰值 {formatPercent(metrics.peak, 2)}，带内最低 {formatPercent(metrics.bandMin, 2)}。计算口径见 02-inputs/feature-matrix.md。
            </p>
          </section>

          <section className="detail-section" aria-labelledby="detail-app-title">
            <h2 id="detail-app-title">适用场景</h2>
            <ul className="check-list">
              {film.applications.map((app) => (
                <li key={app}>
                  <strong>{app}</strong>：在{app}场景中，{film.tags.join("、")}是核心诉求，可按本膜系的波段与入射角条件进一步评估。
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="detail-aside" aria-label="光谱曲线与操作">
          <div className="panel-dark dark-surface">
            <p className="selector-chart-card__title">0° 理论透过率</p>
            <p className="selector-chart-card__sub">非偏振平均 · 300–1200 nm · 每 5 nm 采样</p>
            <ul className="chart-legend" style={{ marginTop: 14 }} aria-label="曲线图例">
              <li className="chart-legend__item">
                <span className="chart-legend__swatch" style={{ background: "#6fe0c8" }} aria-hidden="true" />
                <span className="chart-legend__name">{FILM_SHORT[film.slug] ?? film.slug}</span>
                <span className="chart-legend__value">均值 {formatPercent(metrics.tavg["0"])}</span>
              </li>
            </ul>
            <ChartSvg
              series={series}
              variant="dark"
              ariaLabel={film.name + " 在 0 度入射角下的理论透过率曲线"}
            />
          </div>
          <div className="detail-actions">
            <Link
              className="btn btn-primary"
              href={"/selector?substrate=all&band=all&angle=30&compare=" + film.slug}
            >
              在选型器中对比
            </Link>
            <Link className="btn btn-secondary" href="/contact">
              提交询价
            </Link>
          </div>
          <p className="muted" style={{ fontSize: 12, marginTop: 14, lineHeight: 1.7 }}>
            曲线由与选型器相同的特征矩阵代码计算，可与 04-rubric/golden/golden.json 中的独立 Python 结果互相核对。
          </p>
        </aside>
      </div>
    </div>
  );
}
