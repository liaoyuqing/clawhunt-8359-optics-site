import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "霁川薄膜光学 — 精密光学镀膜定制与代工",
    template: "%s · 霁川薄膜光学",
  },
  description:
    "霁川薄膜光学（虚构教学品牌）：300–1200 nm 光学介质膜系的定制设计、选型与代工，内置膜系选型器、12 个标准膜系与本地询价演示。",
  applicationName: "霁川薄膜光学企业官网",
  authors: [{ name: "Jichuan Optics benchmark authors" }],
  keywords: ["光学镀膜", "薄膜光学", "增透膜", "高反膜", "企业官网", "Visual Coding"],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b1b1f",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <head>
        <link rel="preload" href="/fonts/jichuan-serif.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>
        <a className="skip-link" href="#main">
          跳到主要内容
        </a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
