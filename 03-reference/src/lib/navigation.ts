export interface NavLink {
  href: string;
  label: string;
}

/** 全站 7 个一级栏目（导航、页脚、路由与 rubric 共用）。 */
export const NAV_LINKS: NavLink[] = [
  { href: "/", label: "首页" },
  { href: "/films", label: "膜系库" },
  { href: "/selector", label: "选型器" },
  { href: "/capabilities", label: "工艺能力" },
  { href: "/applications", label: "应用领域" },
  { href: "/quality", label: "质量与检测" },
  { href: "/contact", label: "联系询价" },
];
