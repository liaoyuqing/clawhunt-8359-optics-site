import type { Metadata } from "next";
import { FilmCard } from "@/components/FilmCard";
import { films } from "@/lib/dataset";

export const metadata: Metadata = {
  title: "膜系库",
  description: "12 个标准光学膜系：增透、高反、截止与带通，覆盖 300–1200 nm，含层序、厚度与特征矩阵结果。",
};

const FAMILY_ORDER = ["增透膜", "高反膜", "截止滤光片", "带通滤光片"];

export default function FilmsPage() {
  const counts = FAMILY_ORDER.map((family) => ({
    family,
    count: films.filter((f) => f.family === family).length,
  }));
  return (
    <>
      <section className="page-head" aria-labelledby="films-title">
        <div className="container">
          <p className="eyebrow">膜系库 / FILM LIBRARY</p>
          <h1 className="page-title" id="films-title">
            12 个标准膜系，覆盖 300–1200 nm
          </h1>
          <p className="page-lead">
            全部膜系均为教学合成数据；按基底与波段在选型器中筛选，最多对比 3 个膜系，查看逐波长透过率曲线。
          </p>
          <ul className="summary-chips" aria-label="膜系分类统计">
            <li className="is-first">全部 {films.length}</li>
            {counts.map((c) => (
              <li key={c.family}>
                {c.family} {c.count}
              </li>
            ))}
          </ul>
        </div>
      </section>
      <div className="container">
        <div className="films-grid">
          {films.map((film) => (
            <FilmCard key={film.slug} film={film} />
          ))}
        </div>
      </div>
      <div style={{ paddingBottom: 96 }} />
    </>
  );
}
