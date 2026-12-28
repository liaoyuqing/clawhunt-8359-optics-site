import Link from "next/link";
import { materials } from "@/lib/dataset";
import { FAMILY_TONE } from "@/lib/labels";
import { BANDS, SUBSTRATES, filmMetrics, formatPercent } from "@/lib/optics";
import type { FilmSystem } from "@/lib/types";

export function FilmCard({ film }: { film: FilmSystem }) {
  const metrics = filmMetrics(film, materials);
  const tone = FAMILY_TONE[film.family] ?? "teal";
  return (
    <article className="film-card" data-testid="film-card" data-slug={film.slug}>
      <div className="film-card__top">
        <span className={"film-card__family" + (tone !== "teal" ? " film-card__family--" + tone : "")}>
          {film.family}
        </span>
        <span className="film-card__band">{BANDS[film.band].short}</span>
      </div>
      <h3 className="film-card__title">
        <Link href={"/films/" + film.slug} prefetch={false}>{film.name}</Link>
      </h3>
      <p className="film-card__summary">{film.summary}</p>
      <div className="film-card__metric">
        <div>
          <span className="film-card__metric-value">{formatPercent(metrics.tavg["0"])}</span>
          <span className="film-card__metric-label">0° 平均透过率</span>
        </div>
        <div className="film-card__meta">
          {SUBSTRATES[film.substrate].short}
          <br />
          {film.layers.length} 层 · {film.designWavelengthNm} nm
        </div>
      </div>
      <Link className="film-card__link" href={"/films/" + film.slug} prefetch={false} tabIndex={-1} aria-hidden="true">
        <span>查看膜系详情</span>
        <span>→</span>
      </Link>
    </article>
  );
}
