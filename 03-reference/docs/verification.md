# 验证手册（逐条复现与证据）

> 所有命令均在 `03-reference/` 目录执行。运行地址用环境变量提供，仓库不保存任何本机地址。

## 0. 一键验证与分步验证

```bash
# 一键（PowerShell 先设置 E2E_HOST / E2E_PORT / CHROME_PATH）
npm run verify

# 分步
npm ci
npm run typecheck                       # tsc --noEmit
npm test                                # Vitest 32 用例
python scripts/golden.py                # 可选：独立复算 golden（需 numpy）
npm run build
INQUIRY_DATA_DIR=<演示库目录> npm start -- -p 3210    # 终端 A 常驻
# 终端 B
E2E_BASE_URL=<基础地址> INQUIRY_DATA_DIR=<同一演示库目录> npm run e2e
E2E_BASE_URL=<基础地址> CHROME_PATH=<Chrome/Edge 路径> npm run audit
```

预期：typecheck EXIT 0；Vitest 4 files / 32 tests passed；build EXIT 0（22 个静态页面生成完成）；Playwright 26 passed；Lighthouse 桌面三次 100/100/100，中位数 100。

## 1. 需求 → 实现 → 测试 → rubric

| 需求 | 实现 | 验证命令/测试 | rubric |
| --- | --- | --- | --- |
| R1 6 基础栏目 | `src/app/` 对应页面 | `e2e/navigation.spec.ts` | F1 |
| R1 首页首屏与设计令牌 | `src/app/page.tsx`、`globals.css`、`HeroCard.tsx` | `e2e/home.spec.ts`；`proof/checks/layout-boxes.log` | V1 V2 V3 V9 |
| R1 12 卡片膜系库 | `films/page.tsx`、`FilmCard.tsx` | `e2e/films-selector.spec.ts` 用例 1 | V6 F2 |
| R1 零外域 | 无外部资源 | `e2e/quality.spec.ts`；`external-requests.log` | Q7 |
| R2 选型器（第 7 栏目） | `selector/page.tsx`、`Selector.tsx`、`selector-state.ts` | `e2e/films-selector.spec.ts` 用例 4–10 | F1–F6 V4 V7 |
| R2 12 详情页 | `films/[slug]/page.tsx` | `e2e/films-selector.spec.ts` 用例 2 | F8 |
| R2 404 | `not-found.tsx`、`dynamicParams=false` | `e2e/films-selector.spec.ts` 用例 3 | F7 |
| R2 光学口径 | `lib/optics.ts`、`scripts/golden.py` | `tests/optics.test.ts`；`golden-*.log` | Q1 Q2 |
| R3 询价校验与五类 422 | `lib/inquiry.ts`、`api/inquiry/route.ts` | `tests/inquiry.test.ts`；`e2e/form.spec.ts` | F9 |
| R3 201 持久化与幂等 | `lib/inquiry-store.ts` | `tests/inquiry.test.ts`；`e2e/form.spec.ts` | F10 F11 |
| R3 无障碍 | `Header.tsx`、`globals.css`、表单语义 | `e2e/navigation.spec.ts`、`e2e/quality.spec.ts`；`axe.log`、`contrast.log` | V4 V5 Q3 Q4 |
| R3 性能预算 | `layout.tsx`、`page.tsx`、`next.config.mjs` | `e2e/quality.spec.ts`；`lighthouse.log`、`first-load-js.log` | Q5 Q6 |
| R3 无 JS 首屏、390 无横向滚动 | 服务端渲染 + 响应式 CSS | `e2e/home.spec.ts`；`responsive-390.log` | F12 V8 |
| R3 rubric 与反例 | `04-rubric/`、`tests/negative-controls.test.ts` | `proof/checks/negative-controls.log` | 全部 |

## 2. 逐条证据（V/F/Q）

### 视觉 V1–V9

| ID | 入口/输入 | 操作 | 预期（是/否条件） | 实测 | 证据 |
| --- | --- | --- | --- | --- | --- |
| V1 | 桌面 1440×900 打开首页 | 观察 h1 与主 CTA；`elementFromPoint` 检查遮挡；与 `.hero-card` 求交 | h1 与主 CTA 完全在视口内、命中自身或后代、与主视觉无交叠 | 全部通过，无交叠 | `e2e/home.spec.ts`；`layout-boxes.log` |
| V2 | 首页 | 读 computed style | 容器 1248、hero 列距 96、section 上内边距 96、卡片 gap 24、H1→lead 32、lead→CTA 32 | 6/6 数值一致 | `e2e/home.spec.ts` 用例 2 |
| V3 | 首页 | 读 body/h1/eyebrow/lead/CTA computed style | body 背景 rgb(244,241,232)；h1 64px/74px/700 且含 Jichuan Serif；eyebrow 12px；lead 17/28；CTA 背景 rgb(11,27,31)、文字 rgb(244,241,232)、250×56 | 全部相等 | `e2e/home.spec.ts` 用例 2 |
| V4 | 390×844 首页 | 点击菜单按钮、Escape、Tab/Enter | 菜单开合，`aria-expanded` 同步，打开后焦点首链接，Escape 关闭并还焦点 | 通过 | `e2e/navigation.spec.ts` 移动端用例 |
| V5 | 任意页 | 按 Tab 两次 | 首焦点为 skip link 且 outline 为 solid ≥2px；下一焦点为链接且 outline 可见 | 通过 | `e2e/navigation.spec.ts` 用例 2 |
| V6 | `/films` 首张卡片 | 检查子元素顺序与 computed style | 顺序 top→title→summary→metric→link；family 11px < title 21px；summary 13px < title；metric 30px > label 11px；title 700、summary 400 | 通过 | `e2e/films-selector.spec.ts` 用例 1 |
| V7 | 选型器带 3 个对比 | 读图例、SVG 文本、computed font-size | 3 个图例项；x 轴 300/450/600/750/900/1050/1200 + 波长；y 轴 0/25/50/75/100%；刻度与图例 ≥11px | 通过 | `e2e/films-selector.spec.ts` 用例 10 |
| V8 | 390×844 打开 8 个页面 | 读 `scrollWidth` 与 `innerWidth` | 8 个页面 `scrollWidth ≤ innerWidth` | 8/8 均为 390/390 | `responsive-390.log` |
| V9 | 1440×900 首页与膜系库 | 测 h1、主 CTA、首卡 bounding box，与 layout-spec 比较 | 4 个边界差值均 ≤8px | 3/3 个盒子最大偏差 0.00px | `layout-boxes.log` |

### 功能 F1–F12

| ID | 入口/输入 | 操作 | 预期 | 实测 | 证据 |
| --- | --- | --- | --- | --- | --- |
| F1 | 桌面与 390 菜单 | 逐个点击 7 栏目；键盘操作菜单 | 7 个栏目可达且标题正确；菜单 Enter/Space 打开、Tab、Enter 导航、Escape 关闭 | 通过 | `e2e/navigation.spec.ts` |
| F2 | 选型器 24 种 substrate×band 组合 | 直接打开对应 URL，比对结果行 slug | 每行 slug 顺序与数据过滤一致，空组合显示空态 | 24/24 通过（其中 4 个空态） | `filter-matrix.log` |
| F3 | 选型器 | 依次加入 3 个、移除 1 个、清空 | URL、胶囊、图例与曲线数量同步；清空后显示空图表提示 | 通过 | `e2e/films-selector.spec.ts` 用例 5 |
| F4 | 选型器 3 个已对比 | 点击第 4 个「加入对比」 | URL 不变、仍 3 个、`aria-live` 出现「最多对比 3 个膜系」 | 通过 | 同上；`negative-controls.log` |
| F5 | 直接打开 `?substrate=bk7&band=vis&angle=45&compare=bbar-vis,shortpass-500` | 检查控件、胶囊、曲线；刷新 | 全部还原；刷新不丢 | 通过 | `e2e/films-selector.spec.ts` 用例 6 |
| F6 | 非法参数 URL；sapphire×vis-nir | 打开；检查回退与空态；点击清除筛选 | 非法参数回退 all/all/30；compare 截断为 3 个；空态出现且清除后恢复 12 条 | 通过 | `e2e/films-selector.spec.ts` 用例 8–9 |
| F7 | `/films/no-such-film`、`/not-a-page` | HTTP GET 并打开 | 404 状态码与 404 页面，含返回首页/膜系库链接 | 通过 | `e2e/films-selector.spec.ts` 用例 3 |
| F8 | 12 个 slug | 逐页打开比对 h1、层表行数、性能表 5 行、曲线 1 条 | 12/12 通过 | 通过 | `e2e/films-selector.spec.ts` 用例 2 |
| F9 | 空表单；非法邮箱；API 5 类非法输入 | 点击提交；POST 对应载荷 | UI 显示字段错误；API 均 422 且 errors 含对应字段 | 5/5 通过 | `e2e/form.spec.ts` 用例 1–2 |
| F10 | 合法表单/合法 API 载荷 | 提交 | 201；成功回执含 JQ- 受理号；NDJSON 新增一行且字段正确 | 通过 | `e2e/form.spec.ts` 用例 1、3 |
| F11 | 同一 submissionId 重复 POST | 连续两次（单元测试另测并发 3 次） | 首次 201、第二次 200 且 record.id 相同；文件仅 1 行 | 通过 | `e2e/form.spec.ts` 用例 3；`tests/inquiry.test.ts` |
| F12 | 浏览器禁用 JS 打开首页 | 检查 h1、主 CTA、曲线；读原始 HTML | 均可见/存在；HTML 含主文案 | 通过 | `e2e/home.spec.ts` 用例 3 |

### 定量 Q1–Q7

| ID | 输入 | 判定阈值 | 实测 | 证据 |
| --- | --- | --- | --- | --- |
| Q1 | 12 组 golden 查询 | 匹配 slug 顺序、对比 Tavg 与 4 个采样点全部一致，12/12 | 12/12 一致 | `tests/optics.test.ts`；`golden-queries.log` |
| Q2 | 12 膜系 × 8 波长 × 3 角度 = 288 点 | 绝对误差 ≤ 0.5 个百分点 | 最大 0.00005 个百分点 | `golden-checkpoints.log`；`tests/optics.test.ts` |
| Q3 | 8 桌面页 + 4 移动页 | axe WCAG A/AA 标签下 serious/critical = 0，color-contrast = 0 | 12/12 次均为 0；总违规 0 | `axe.log` |
| Q4 | 15 组文本配色 | 每组 ≥ 4.5:1 | 最低 5.68:1，15/15 通过 | `contrast.log` |
| Q5 | 首页，Lighthouse 桌面预设，3 次 | 中位数 ≥ 90 | 100 / 100 / 100，中位数 100 | `lighthouse.log`；`lighthouse.json` |
| Q6 | 首页首屏脚本 | gzip 总量 ≤ 200 KB | 7 个脚本合计 105.2 KB | `first-load-js.log` |
| Q7 | 8 个页面全程请求 | 外域请求 = 0 | 0（同源 201 次） | `external-requests.log` |

## 3. 人工走查建议

1. 首页：确认 H1 两行、主 CTA、光谱预览卡、数字条与三段内容；点击导航 7 个栏目。
2. 膜系库：24 种筛选在选型器验证；点开任一详情页核对层表与五个角度均值。
3. 选型器：加入 bbar-vis、bbar-nir、dual-band-ar，观察曲线与图例均值；点第 4 个 bbar-uv 应被拒；切换 60° 观察曲线与均值变化；复制地址刷新观察还原；使用浏览器后退。
4. 联系询价：空提交、非法邮箱、过短描述、非法电话、不勾选同意分别查看错误；合法提交后查看受理号；再次点击同一表单（或 API 重复提交）确认不新增记录。
5. 移动视口 390×844：打开菜单、进入膜系库与选型器、滚到底确认无横向滚动。
6. 关闭 JavaScript 刷新首页：首屏文案与曲线仍在。

## 4. 日志说明

`../proof/logs/` 保存最终验证运行的原始输出副本；`../proof/checks/` 保存测试用例写出的机器可读证据；`../proof/screenshots/` 保存 8 张参考实现截图。日志中仅将本机绝对路径前缀替换为 `<repo>`，其余未改。
