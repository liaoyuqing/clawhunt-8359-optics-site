import type { Metadata } from "next";
import { CtaBand } from "@/components/CtaBand";

export const metadata: Metadata = {
  title: "质量与检测",
  description: "膜厚与光谱量测、附着力与环境试验，以及每批随货留档的光谱曲线与批次记录。",
};

const EQUIPMENT = [
  {
    name: "分光光度计",
    meta: "300–1200 nm / 每批留档",
    desc: "按 5 nm 步长复核全波段透过率，与设计曲线和 golden 数据比对；超差批次退回工艺而不是放行。",
  },
  {
    name: "椭偏仪",
    meta: "单层膜厚 / 折射率拟合",
    desc: "在打样阶段拟合单层膜厚与折射率，校准材料色散参数，作为多层膜系复核的输入。",
  },
  {
    name: "白光干涉仪",
    meta: "表面粗糙度 / 面形",
    desc: "来料与成膜后的表面质量检查，确认基底面形与粗糙度不会破坏膜系的光谱边缘。",
  },
  {
    name: "附着力试验",
    meta: "胶带 / 划格 / 抽检",
    desc: "按批次抽检膜基结合力，重点覆盖蓝宝石与熔融石英基底上的氟化物减反膜。",
  },
  {
    name: "环境试验",
    meta: "高温高湿 / 冷热冲击",
    desc: "按需执行高温高湿与冷热冲击，试验前后各测一次光谱，记录漂移量。",
  },
  {
    name: "膜厚在线监控",
    meta: "石英晶体 / 光学监控",
    desc: "沉积过程中实时监控膜厚与速率，异常时中止本炉，避免把偏差带到下一层。",
  },
];

const QC_FLOW = [
  { num: "QC 01", title: "来料检验", desc: "核对基底牌号、尺寸、面形与粗糙度；蓝宝石按 o 光近似记录。材料批次与合成参数一同存档。" },
  { num: "QC 02", title: "沉积过程监控", desc: "每层膜厚、速率与气氛参数实时记录；超出过程窗口即中止并追溯。" },
  { num: "QC 03", title: "成膜后光谱复核", desc: "分光光度计按 5 nm 步长测全波段透过率，与设计曲线及 golden 对照，输出偏差表。" },
  { num: "QC 04", title: "批次放行与留档", desc: "光谱曲线、过程记录、膜层结构表、环境试验（如适用）合并为随货文件，按批次编号保存。" },
];

export default function QualityPage() {
  return (
    <>
      <section className="page-head" aria-labelledby="quality-title">
        <div className="container">
          <p className="eyebrow">质量与检测 / QUALITY</p>
          <h1 className="page-title" id="quality-title">
            用可复算的数据，替代口头保证
          </h1>
          <p className="page-lead">
            每一批膜片都随货提供光谱曲线、过程记录与膜层结构表。下面列出本站参考实现采用的量测手段与质控流程，均为教学合成设定。
          </p>
        </div>
      </section>

      <section className="section section--flush" aria-labelledby="quality-equipment-title">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">量测手段 / METROLOGY</p>
            <h2 className="section-title" id="quality-equipment-title">
              六类量测，覆盖从膜厚到可靠性
            </h2>
          </div>
          <div className="equipment-grid">
            {EQUIPMENT.map((item) => (
              <div key={item.name} className="equipment-item">
                <h3 className="equipment-item__name">{item.name}</h3>
                <p className="equipment-item__meta">{item.meta}</p>
                <p className="equipment-item__desc">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tint" aria-labelledby="quality-flow-title">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">质控流程 / CONTROL LOOP</p>
            <h2 className="section-title" id="quality-flow-title">
              四个关口，任何一关超差都不放行
            </h2>
          </div>
          <ol className="process-grid">
            {QC_FLOW.map((step) => (
              <li key={step.num} className="process-step">
                <p className="process-step__num">{step.num}</p>
                <h3 className="process-step__title">{step.title}</h3>
                <p className="process-step__desc">{step.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section" aria-labelledby="quality-docs-title">
        <div className="container">
          <div className="split">
            <div>
              <p className="eyebrow">随货文件 / DOCUMENTATION</p>
              <h2 className="section-title" id="quality-docs-title">
                每批膜片随货交付的文件
              </h2>
              <p className="section-lead">
                文件既是质量记录，也是复算入口：拿到曲线，就能用本仓库的特征矩阵脚本重算一遍并核对偏差。
              </p>
            </div>
            <ul className="check-list">
              <li>
                <strong>光谱曲线 CSV</strong>：300–1200 nm，5 nm 步长，含 0°/15°/30°/45°/60° 五个入射角。
              </li>
              <li>
                <strong>批次记录</strong>：沉积日期、设备、膜料批次、过程窗口与实际参数。
              </li>
              <li>
                <strong>膜层结构表</strong>：材料、厚度、设计波长与优化目标，对应 02-inputs/data/film-systems.json。
              </li>
              <li>
                <strong>环境试验报告</strong>：如执行高温高湿或冷热冲击，附试验前后光谱与漂移量。
              </li>
              <li>
                <strong>合成与授权说明</strong>：数据由固定种子脚本合成，来源与授权范围见仓库 RIGHTS.md 与 SOURCES.csv。
              </li>
            </ul>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
