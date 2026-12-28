import Link from "next/link";
import { NAV_LINKS } from "@/lib/navigation";
import { BrandMark } from "./BrandMark";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="brand">
              <BrandMark />
              <span className="brand-text">
                <span className="brand-name">霁川薄膜光学</span>
                <span className="brand-latin">JICHUAN THIN-FILM OPTICS</span>
              </span>
            </div>
            <p className="footer-note">
              虚构的精密光学镀膜教学品牌。膜系、色散参数与性能数值全部由固定种子脚本合成，不代表任何厂商的真实产品实测数据。
            </p>
          </div>
          <div>
            <p className="footer-title">栏目</p>
            <ul className="footer-links">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} prefetch={false}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="footer-title">关于本站</p>
            <p className="footer-note">
              企业官网 Visual Coding 参考实现：Next.js 15 App Router、TypeScript strict、Vitest 与 Playwright。
              选型器的全部曲线在浏览器内逐波长计算，不请求任何外部服务。
            </p>
          </div>
        </div>
        <div className="footer-legal">
          <span>© 2026 霁川薄膜光学（虚构教学品牌）</span>
          <span>Visual Coding · 企业官网 · 困难题参考实现</span>
        </div>
      </div>
    </footer>
  );
}
