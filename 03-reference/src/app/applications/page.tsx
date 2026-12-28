import type { Metadata } from "next";
import Link from "next/link";
import { films } from "@/lib/dataset";
import { CtaBand } from "@/components/CtaBand";

export const metadata: Metadata = {
  title: "应用领域",
  description: "激光加工、激光雷达、医疗与荧光成像、多光谱遥感、显示与工业相机、拉曼隔离六个应用场景与对应膜系。",
};

const APPLICATIONS = [
  {
    index: "01 / LASER",
    title: "激光加工与合束",
    desc: "532 nm 与 1064 nm 是工业和科研激光器最常见的两条线。高反镜需要在设计波长附近保持尽可能低的透过率，并控制膜层吸收与热漂移。",
    slugs: ["hrf-532", "hrf-1064"],
  },
  {
    index: "02 / LIDAR",
    title: "激光雷达与测距",
    desc: "接收窗口要求 750–1100 nm 宽带低反射，发射端常用 850 nm 或 1064 nm 窄带滤光。蓝宝石窗口适合户外与高温环境。",
    slugs: ["bbar-nir", "bandpass-850", "bbar-nir-sapphire"],
  },
  {
    index: "03 / BIO & UV",
    title: "医疗与荧光成像",
    desc: "荧光检测常在紫外激发，需要 300–450 nm 增透与 340 nm 窄带滤光；短波通滤光片用于分离激发光与发射光。",
    slugs: ["bbar-uv", "uv-bandpass-340", "shortpass-500"],
  },
  {
    index: "04 / MULTISPECTRAL",
    title: "多光谱与遥感",
    desc: "可见光与近红外共光路的相机窗口需要双通带增透，在两个通带内同时压低反射，中间过渡带按系统设计取舍。",
    slugs: ["dual-band-ar", "bbar-vis", "bbar-nir"],
  },
  {
    index: "05 / IMAGING",
    title: "显示与工业相机",
    desc: "机器视觉镜头与显示前光对可见光区的剩余反射敏感，六层梯度折射率增透膜可显著降低眩光与鬼影。",
    slugs: ["bbar-vis", "bbar-sapphire"],
  },
  {
    index: "06 / RAMAN",
    title: "拉曼与光谱隔离",
    desc: "拉曼光谱需要透过 720 nm 以上近红外、同时阻断可见激发光，长波通滤光片与窄带滤光片组合使用。",
    slugs: ["longpass-650", "bandpass-850", "bbar-nir"],
  },
];

const titleOf = (slug: string) => films.find((f) => f.slug === slug)?.name ?? slug;

export default function ApplicationsPage() {
  return (
    <>
      <section className="page-head" aria-labelledby="app-title">
        <div className="container">
          <p className="eyebrow">应用领域 / APPLICATIONS</p>
          <h1 className="page-title" id="app-title">
            从激光线到拉曼信号，膜系先看场景
          </h1>
          <p className="page-lead">
            六个典型场景对应不同的波段、入射角与抗损伤诉求。每个场景给出可直接比较的标准膜系入口。
          </p>
        </div>
      </section>

      <section className="section section--flush" aria-label="应用场景列表">
        <div className="container">
          <div className="grid-3">
            {APPLICATIONS.map((app) => (
              <article key={app.title} className="app-card">
                <p className="app-card__index">{app.index}</p>
                <h2 className="app-card__title">{app.title}</h2>
                <p className="app-card__desc">{app.desc}</p>
                <p className="app-card__links">
                  {app.slugs.map((slug) => (
                    <Link key={slug} href={"/films/" + slug}>
                      {titleOf(slug)} →
                    </Link>
                  ))}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
