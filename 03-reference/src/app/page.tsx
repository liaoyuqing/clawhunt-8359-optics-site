import Link from "next/link";
import { HeroCard } from "@/components/HeroCard";
import { FilmCard } from "@/components/FilmCard";
import { CtaBand } from "@/components/CtaBand";
import { films } from "@/lib/dataset";

const FEATURED = ["bbar-vis", "dual-band-ar", "bandpass-850"];

export default function HomePage() {
  const featured = FEATURED.map((slug) => films.find((f) => f.slug === slug)).filter(Boolean) as typeof films;
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">精密光学镀膜 · 从设计到量产</p>
            <h1 id="hero-title">
              把每一层膜，
              <br />
              做成可预测的光。
            </h1>
            <p className="hero-lead">
              霁川薄膜光学为激光、传感与成像行业提供 300–1200 nm 介质膜系
              <br />
              的定制设计与代工，从膜系选型到量产交付，一条链路打通。
            </p>
            <div className="hero-cta">
              <Link className="btn btn-primary" href="/selector" prefetch={false} data-testid="hero-primary-cta">
                <span>打开膜系选型器</span>
                <span className="arrow" aria-hidden="true">
                  →
                </span>
              </Link>
              <Link className="btn btn-secondary" href="/films" prefetch={false}>
                浏览膜系库
              </Link>
            </div>
            <p className="hero-note">12 个标准膜系 · 3 种基底 · 5 个入射角 · 300–1200 nm</p>
            <div className="hero-stats" aria-label="关键数字">
              <div className="hero-stat">
                <span className="hero-stat__num">12</span>
                <span className="hero-stat__label">标准膜系</span>
              </div>
              <div className="hero-stat">
                <span className="hero-stat__num">21</span>
                <span className="hero-stat__label">层最大膜堆</span>
              </div>
              <div className="hero-stat">
                <span className="hero-stat__num">5</span>
                <span className="hero-stat__label">设计入射角</span>
              </div>
              <div className="hero-stat">
                <span className="hero-stat__num">3</span>
                <span className="hero-stat__label">基底体系</span>
              </div>
            </div>
          </div>
          <HeroCard />
        </div>
      </section>

      <section className="section" aria-labelledby="home-films-title">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">标准膜系 / FILM LIBRARY</p>
            <h2 className="section-title" id="home-films-title">
              三个常用膜系，先看光谱再谈工艺
            </h2>
            <p className="section-lead">
              12 个标准膜系覆盖紫外、可见光、近红外与 532 / 1064 nm 激光线。每个膜系都给出层序、厚度与五个入射角的特征矩阵数据，可在浏览器里逐波长核对。
            </p>
          </div>
          <div className="grid-3">
            {featured.map((film) => (
              <FilmCard key={film.slug} film={film} />
            ))}
          </div>
          <Link className="section-more" href="/films" prefetch={false}>
            查看全部 12 个膜系 <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section className="section section--tint" aria-labelledby="home-cap-title">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">工艺能力 / CAPABILITIES</p>
            <h2 className="section-title" id="home-cap-title">
              三种沉积路线，按膜系与基底选型
            </h2>
            <p className="section-lead">
              从低折射率氟化物到高折射率氧化物，工艺路线服从膜系设计，而不是反过来。每条路线都有对应的过程控制点与量测手段。
            </p>
          </div>
          <div className="grid-3">
            <article className="tech-card">
              <p className="tech-card__num">01 / MAGNETRON</p>
              <h3 className="tech-card__title">磁控溅射</h3>
              <p className="tech-card__desc">
                适合大面积、批次稳定的氧化物膜堆。以恒功率与氧分压闭环控制为基础，配合在线膜厚监控，保证同一批次内的一致性。
              </p>
              <p className="tech-card__meta">典型膜料：SiO₂ · Ta₂O₅ · HfO₂ · Al₂O₃</p>
            </article>
            <article className="tech-card">
              <p className="tech-card__num">02 / ION BEAM</p>
              <h3 className="tech-card__title">离子束溅射</h3>
              <p className="tech-card__desc">
                面向高反膜、窄带滤光片等对损耗与致密度敏感的膜系。膜层致密、界面陡峭，适合需要稳定光谱边缘的场景。
              </p>
              <p className="tech-card__meta">典型膜料：Ta₂O₅ · SiO₂ · MgF₂</p>
            </article>
            <article className="tech-card">
              <p className="tech-card__num">03 / IAD</p>
              <h3 className="tech-card__title">离子辅助沉积</h3>
              <p className="tech-card__desc">
                在蒸发沉积过程中引入离子束轰击，提高膜层填充密度与附着力；适合氟化物减反膜与蓝宝石、熔融石英等基底组合。
              </p>
              <p className="tech-card__meta">典型膜料：MgF₂ · Al₂O₃ · HfO₂</p>
            </article>
          </div>
          <Link className="section-more" href="/capabilities" prefetch={false}>
            查看工艺能力与能力边界 <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section className="section" aria-labelledby="home-process-title">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">交付流程 / PROCESS</p>
            <h2 className="section-title" id="home-process-title">
              从一张光谱指标到一批可追溯的膜片
            </h2>
          </div>
          <ol className="process-grid">
            <li className="process-step">
              <p className="process-step__num">STEP 01</p>
              <h3 className="process-step__title">需求与光谱评审</h3>
              <p className="process-step__desc">确认基底、波段、入射角、目标透过率、数量与服役环境，明确哪些指标可以放宽、哪些不能。</p>
            </li>
            <li className="process-step">
              <p className="process-step__num">STEP 02</p>
              <h3 className="process-step__title">膜系设计与仿真</h3>
              <p className="process-step__desc">用特征矩阵法逐波长计算 s/p 偏振响应，比较层数、材料与角度敏感性，冻结设计版本。</p>
            </li>
            <li className="process-step">
              <p className="process-step__num">STEP 03</p>
              <h3 className="process-step__title">打样与光谱复核</h3>
              <p className="process-step__desc">按冻结的膜系打样，用分光光度计复核全波段曲线；偏差超出容差时回到设计而不是“边做边调”。</p>
            </li>
            <li className="process-step">
              <p className="process-step__num">STEP 04</p>
              <h3 className="process-step__title">量产与批次追溯</h3>
              <p className="process-step__desc">固化沉积配方与过程窗口，按批次留存光谱曲线、膜厚记录与环境试验结果，随货提供。</p>
            </li>
          </ol>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
