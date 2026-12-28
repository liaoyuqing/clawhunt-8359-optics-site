import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand } from "@/components/CtaBand";

export const metadata: Metadata = {
  title: "工艺能力",
  description: "磁控溅射、离子束溅射与离子辅助沉积三条路线，以及膜料、基底、入射角与过程量测能力。",
};

const TECHNOLOGIES = [
  {
    num: "01 / MAGNETRON",
    title: "磁控溅射",
    desc: "适合大面积、批次稳定的氧化物膜堆。以恒功率与氧分压闭环控制为基础，配合在线膜厚监控，保证同一批次内的一致性。",
    meta: "典型膜料：SiO₂ · Ta₂O₅ · HfO₂ · Al₂O₃",
  },
  {
    num: "02 / ION BEAM",
    title: "离子束溅射",
    desc: "面向高反膜、窄带滤光片等对损耗与致密度敏感的膜系。膜层致密、界面陡峭，适合需要稳定光谱边缘的场景。",
    meta: "典型膜料：Ta₂O₅ · SiO₂ · MgF₂",
  },
  {
    num: "03 / IAD",
    title: "离子辅助沉积",
    desc: "在蒸发沉积过程中引入离子束轰击，提高膜层填充密度与附着力；适合氟化物减反膜与蓝宝石、熔融石英等基底组合。",
    meta: "典型膜料：MgF₂ · Al₂O₃ · HfO₂",
  },
];

const CAPABILITIES = [
  ["可镀膜料", "MgF₂、SiO₂、Al₂O₃、HfO₂、ZrO₂、Ta₂O₅（教学合成色散）"],
  ["膜层厚度范围", "10–900 nm（单层），设计值取 0.1 nm 精度"],
  ["最大膜层数", "21 层（SP-500 / LP-650 截止滤光片）"],
  ["基底", "BK7、熔融石英、蓝宝石（仅 o 光近似）"],
  ["设计入射角", "0° / 15° / 30° / 45° / 60°"],
  ["工作波段", "300–1200 nm，5 nm 步长"],
  ["过程量测", "分光光度计、椭偏仪、白光干涉仪、附着力与环境试验"],
];

const BOUNDARIES = [
  ["只做教学合成", "不承接真实生产订单；全部膜系与性能数值为固定种子合成结果，不代表任何厂商实测。"],
  ["无损介质模型", "只计算相干多层介质膜的反射/透射，不建模吸收、散射、热漂移与应力。"],
  ["非偏振平均", "按 s/p 偏振分别计算后取平均，不输出偏振分离或相位差设计。"],
  ["波长边界", "只覆盖 300–1200 nm；带外性能不纳入合格判定。"],
  ["蓝宝石各向异性", "蓝宝石基底仅按寻常光（o 光）折射率近似，不做双折射建模。"],
];

export default function CapabilitiesPage() {
  return (
    <>
      <section className="page-head" aria-labelledby="cap-title">
        <div className="container">
          <p className="eyebrow">工艺能力 / CAPABILITIES</p>
          <h1 className="page-title" id="cap-title">
            让工艺路线服从膜系设计
          </h1>
          <p className="page-lead">
            三条沉积路线覆盖从低折射率氟化物到高折射率氧化物的常见组合。下面的能力表与 12 个标准膜系共享同一份合成数据口径。
          </p>
        </div>
      </section>

      <section className="section section--flush" aria-label="沉积路线">
        <div className="container">
          <div className="grid-3">
            {TECHNOLOGIES.map((tech) => (
              <article key={tech.title} className="tech-card">
                <p className="tech-card__num">{tech.num}</p>
                <h2 className="tech-card__title">{tech.title}</h2>
                <p className="tech-card__desc">{tech.desc}</p>
                <p className="tech-card__meta">{tech.meta}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="cap-table-title">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">能力表 / CAPABILITY MATRIX</p>
            <h2 className="section-title" id="cap-table-title">
              可以承诺的范围，写在表里
            </h2>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">项目</th>
                  <th scope="col">范围与说明</th>
                </tr>
              </thead>
              <tbody>
                {CAPABILITIES.map(([name, value]) => (
                  <tr key={name}>
                    <td>
                      <strong>{name}</strong>
                    </td>
                    <td>{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section section--tint" aria-labelledby="cap-boundary-title">
        <div className="container">
          <div className="split">
            <div>
              <p className="eyebrow">能力边界 / BOUNDARIES</p>
              <h2 className="section-title" id="cap-boundary-title">
                把不能做的，也提前说清楚
              </h2>
              <p className="section-lead">
                本站是企业官网的参考实现与教学基准，以下边界同样适用于 rubric 与验收。先划清边界，再讨论光谱指标才有意义。
              </p>
              <Link className="section-more" href="/quality">
                查看质量与检测手段 <span aria-hidden="true">→</span>
              </Link>
            </div>
            <ul className="check-list">
              {BOUNDARIES.map(([title, desc]) => (
                <li key={title}>
                  <strong>{title}</strong>：{desc}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
