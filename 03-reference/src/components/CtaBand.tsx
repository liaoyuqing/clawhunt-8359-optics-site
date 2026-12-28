import Link from "next/link";

export function CtaBand() {
  return (
    <section className="section section--flush" aria-label="下一步">
      <div className="container">
        <div className="cta-band">
          <div>
            <p className="eyebrow">下一步 / NEXT STEP</p>
            <h2 className="cta-band__title">把你的光谱指标交给霁川</h2>
            <p className="cta-band__desc">
              先在选型器中比较最多 3 个标准膜系，再把基底、波段、入射角与目标透过率写进询价单。
              我们会在一个工作日内给出膜系建议与打样排期。
            </p>
          </div>
          <div className="cta-band__actions">
            <Link className="btn btn-primary" href="/selector" prefetch={false}>
              打开选型器
            </Link>
            <Link className="btn btn-secondary" href="/contact" prefetch={false}>
              提交询价
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
