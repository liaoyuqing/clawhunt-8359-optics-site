import type { Metadata } from "next";
import { Suspense } from "react";
import { Selector } from "@/components/Selector";
import { CtaBand } from "@/components/CtaBand";

export const metadata: Metadata = {
  title: "膜系选型器",
  description: "按基底、波段与入射角筛选 12 个标准膜系，最多对比 3 个膜系并实时绘制 300–1200 nm 理论透过率曲线。",
};

export default function SelectorPage() {
  return (
    <>
      <section className="page-head" aria-labelledby="selector-title">
        <div className="container">
          <p className="eyebrow">膜系选型器 / SELECTOR</p>
          <h1 className="page-title" id="selector-title">
            按基底、波段与入射角，实时比较膜系
          </h1>
          <p className="page-lead">
            所有计算在浏览器内完成；基底、波段、入射角与对比清单同步写入链接，可分享、可回退。非法参数会回退到默认值。
          </p>
        </div>
      </section>
      <Suspense
        fallback={
          <div className="container" style={{ padding: "32px 0 96px" }}>
            <p className="page-lead">正在载入选型器…</p>
          </div>
        }
      >
        <Selector />
      </Suspense>
      <CtaBand />
    </>
  );
}
