import type { Metadata } from "next";
import { InquiryForm } from "@/components/InquiryForm";

export const metadata: Metadata = {
  title: "联系询价",
  description: "提交询价单：姓名、邮箱、需求描述与同意项经服务端校验，写入本地演示库；同一提交号重复提交幂等。",
};

export default function ContactPage() {
  return (
    <>
      <section className="page-head" aria-labelledby="contact-title">
        <div className="container">
          <p className="eyebrow">联系询价 / CONTACT</p>
          <h1 className="page-title" id="contact-title">
            把光谱指标写成一张询价单
          </h1>
          <p className="page-lead">
            请尽量写明基底、工作波段、入射角、目标透过率与数量。表单由服务端校验必填、邮箱、长度、电话与同意项；合法提交返回 201 并写入本地演示库。
          </p>
        </div>
      </section>

      <div className="container">
        <div className="contact-layout">
          <InquiryForm />
          <aside className="contact-info" aria-label="联系信息与说明">
            <div className="contact-card">
              <h2>直接联系</h2>
              <dl>
                <dt>邮箱</dt>
                <dd>
                  <a href="mailto:hello@jichuan-optics.example">hello@jichuan-optics.example</a>
                </dd>
                <dt>回复时间</dt>
                <dd>工作日 9:00–18:00（GMT+8），一个工作日内</dd>
                <dt>实体地址</dt>
                <dd>虚构教学品牌，无实体地址</dd>
              </dl>
            </div>
            <div className="contact-card">
              <h2>提交前可以先准备</h2>
              <ul className="check-list" style={{ marginTop: 12 }}>
                <li>基底牌号与尺寸（BK7 / 熔融石英 / 蓝宝石）</li>
                <li>工作波段与目标透过率（例如 400–700 nm 平均 ≥ 97%）</li>
                <li>主要入射角与角度范围</li>
                <li>数量与是否需要环境试验</li>
              </ul>
            </div>
            <div className="contact-card">
              <h2>演示边界</h2>
              <p>
                本站为虚构教学品牌。表单不会发送邮件、不会写入真实 CRM，也不会对外共享；记录仅追加到运行环境本地演示库，重复提交同一提交号只返回原记录。
              </p>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
