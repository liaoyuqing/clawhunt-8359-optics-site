# 03-reference · 参考成品（Next.js 15 App Router）

霁川薄膜光学企业官网参考实现：7 个一级栏目、12 个静态生成的膜系详情页、404、浏览器内实时光学选型器、本地询价 API。数据直接读取 `../02-inputs/data/` 与 `../04-rubric/golden/`（单一数据源，不复制手写数字）。

## 环境与依赖

- Node.js 22.x（实测 22.22.2）、npm 11.x（实测 11.12.1）
- 直接依赖：`next@15.5.31`、`react@19.3.1`、`react-dom@19.3.1`
- 开发依赖：`typescript@5.9.3`、`vitest@3.2.4`、`@playwright/test@1.66.1`、`axe-core@4.14.1`、`lighthouse@13.9.1`
- 外部工具：Playwright Chromium（首次需 `npx playwright install chromium`）；Lighthouse 需要本机 Chrome 或 Edge（用 `CHROME_PATH` 指定）；`python` + numpy 仅重新生成 golden/数据时需要

## 安装与运行

```bash
npm ci
npm run typecheck
npm test
npm run build
npm start -- -p 3210
```

- `npm run dev`：开发模式。
- `npm start -- -p 3210`：生产模式，监听所选端口。
- 运行地址不写入仓库。端到端测试与审计需导出 `E2E_HOST`（或 `E2E_BASE_URL`）；详见 `docs/verification.md`。

## 环境变量

| 变量 | 用途 | 默认 |
| --- | --- | --- |
| `E2E_HOST` | 运行服务的本机回环主机名（测试/审计用） | 无；未设置且无 `E2E_BASE_URL` 时 verify 报错退出 2 |
| `E2E_PORT` | 端口 | 3210 |
| `E2E_BASE_URL` | 完整基础地址（协议 + 主机 + 端口），优先于 `E2E_HOST` | 无 |
| `INQUIRY_DATA_DIR` | 询价 NDJSON 演示库目录 | `./var`（不入库） |
| `CHROME_PATH` | Lighthouse 使用的 Chrome/Edge 可执行文件 | chrome-launcher 自动探测 |
| `PYTHONIOENCODING` | Windows 控制台运行 golden.py 时建议设为 `utf-8` | 无 |

## 脚本

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 开发服务器 |
| `npm run build` | 生产构建（静态生成 7 栏目 + 12 详情页） |
| `npm start` | 生产服务；用 `-- -p <端口>` 指定端口 |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest：32 个用例（光学引擎/golden 对拍、选型器状态、询价校验与幂等、反例） |
| `npm run e2e` | Playwright：26 个用例（需 `E2E_BASE_URL` 与 `INQUIRY_DATA_DIR`，且服务已启动） |
| `npm run golden` | 独立 Python 复算，写出 `../04-rubric/golden/golden.json` |
| `npm run audit` | Lighthouse 桌面 3 次 + 移动 1 次参考，写 `../proof/checks/lighthouse.*` |
| `npm run verify` | 一键：typecheck → Vitest → build → 启动服务 → Playwright → Lighthouse；需 `E2E_HOST` 或 `E2E_BASE_URL` |

`npm run verify` 的 PowerShell 写法：

```powershell
$env:E2E_HOST='<本机回环主机名>'
$env:E2E_PORT='3210'
$env:CHROME_PATH='<Chrome 或 Edge 可执行文件路径>'
npm run verify
```

## 目录结构

```
src/
  app/
    layout.tsx            根布局：字体预加载、Header、Footer、skip link
    page.tsx              首页（服务端组件）
    globals.css           设计令牌与全站样式（约 42 KB）
    films/page.tsx        膜系库（12 卡片）
    films/[slug]/page.tsx 详情页（generateStaticParams；dynamicParams=false）
    selector/page.tsx     选型器（Suspense 包裹客户端组件）
    capabilities/ applications/ quality/ contact/ page.tsx
    not-found.tsx         404
    api/inquiry/route.ts  POST 询价（422/201/200/413/405/400）
    api/health/route.ts   健康检查
  components/
    Header.tsx (client)   导航与移动菜单（焦点管理、Escape 关闭）
    Selector.tsx (client) 筛选/对比/URL 状态/图表
    InquiryForm.tsx (client) 表单、错误、回执、提交号复用
    ChartSvg.tsx          纯展示 SVG 曲线（服务端与客户端共用）
    HeroCard.tsx          首页光谱预览（服务端计算 3 条曲线）
    FilmCard.tsx Footer.tsx CtaBand.tsx BrandMark.tsx
  lib/
    optics.ts             特征矩阵、波段、指标、格式
    dataset.ts            读取 02-inputs/data 的 JSON
    selector-state.ts     参数解析、规范化、对比操作
    inquiry.ts            服务端/表单共用校验
    inquiry-store.ts      NDJSON 追加与幂等（Promise 链串行）
    labels.ts navigation.ts types.ts
tests/                    Vitest 单元测试（4 个文件）
e2e/                      Playwright 测试（6 个 spec + helpers）
scripts/                  golden.py、lighthouse-audit.mjs、verify.mjs
docs/verification.md      验证手册与逐条证据映射
public/fonts/             子集化 woff2 字体 + OFL 许可证文本
```

## 数据流

- 膜系/材料：`src/lib/dataset.ts` 静态导入 `../../02-inputs/data/*.json`（构建期打包；浏览器端选型器只带 12 个膜系与材料参数，约几十 KB 原始 JSON）。
- 光学计算：`src/lib/optics.ts` 的 `transmittance / transmittanceSeries / filmMetrics`；服务端（首页/详情/卡片）与客户端（选型器曲线）共用。
- 图标与曲线：无外部图片、无图表库、无外部字体请求；曲线为内联 SVG `polyline`。

## 询价 API 合约

`POST /api/inquiry`，请求体为 JSON 对象：

| 字段 | 规则 |
| --- | --- |
| submissionId | 必填；8–64 位字母/数字/下划线/连字符 |
| name | 必填；2–40 字符 |
| company | 选填；≤ 80 字符 |
| email | 必填；常见邮箱格式；≤ 120 字符 |
| phone | 选填；填写时为数字、空格、+、-、圆括号，7–20 字符 |
| interest | 选填；默认「膜系选型咨询」；枚举：膜系选型咨询 / 批量代工报价 / 定制膜系开发 / 质量与检测 / 其他 |
| message | 必填；10–2000 字符 |
| consent | 必须为布尔 `true` |

| 场景 | 状态码 | 响应要点 |
| --- | --- | --- |
| 校验失败 | 422 | `{ ok:false, errors:{字段: 文案} }` |
| 合法首次提交 | 201 | `{ ok:true, duplicate:false, record:{ id, submissionId, createdAt } }`；落一行 NDJSON |
| 同一 submissionId 重复提交 | 200 | `duplicate:true`，返回原记录，不新增行 |
| 非法 JSON | 400 | `{ ok:false, error:"invalid_json" }` |
| 请求体 > 16 KB | 413 | `{ ok:false, error:"payload_too_large" }` |
| GET | 405 | `Allow: POST` |

记录字段：`id`（`JQ-` + 8 位日期 + `-` + 6 位大写十六进制）、`submissionId`、`name`、`email`、`company`、`phone`、`interest`、`message`、`consent`、`createdAt`。响应不回显邮箱/电话/描述全文。

## 无障碍与性能实现要点

- 语义地标：`header`、`nav`、`main`、`footer`；每页唯一 `h1`；skip link。
- 移动菜单：`aria-expanded`、`aria-controls`、`hidden`；打开后焦点移入第一个链接，Escape 关闭并把焦点还给按钮；路由变化自动收起。
- 选型器：筛选控件用原生 `select` + `label`；加入/移除按钮为原生 `button`；提示区 `role="status" aria-live="polite"`；图表 `role="img"` + `aria-label` + `<title>` + 可展开数据表。
- 表单：`noValidate` 让服务端成为唯一校验源；字段级 `aria-invalid` / `aria-describedby`；错误汇总 `role="alert"`；成功回执 `role="status"`。
- 颜色：所有正文/按钮/图例配色经 WCAG 相对亮度公式抽检，最低对比度 5.68:1。
- 性能：首页服务端组件为主，Header 为唯一客户端组件；全站 `next/link` 关闭自动预取（`prefetch={false}`）；衬线字体预加载；sticky 头部不使用毛玻璃；首屏脚本 105.2 KB gzip。
- 数据本地化：无外域请求；脚本统计见 `../proof/checks/external-requests.log`。

## 测试清单

- Vitest（`npm test`，32 个）：
  - `tests/optics.test.ts`（9）：3 个手算样例；10,860 个曲线值对拍；均值/峰值/最值对拍；288 个抽检点；12 组查询；数据完整性；空结果组合。
  - `tests/selector.test.ts`（8）：默认值、合法解析、非法回退、compare 去重截断、canonical 往返、筛选计数、加入/移除/清空、第 4 个被拒。
  - `tests/inquiry.test.ts`（12）：校验 7 组、NDJSON 写入/幂等/并发、路由 201/200/422/400/413/405。
  - `tests/negative-controls.test.ts`（3）：三个 rubric 反例（第 4 个对比、曲线偏 1pp、未同意仍提交）。
- Playwright（`npm run e2e`，26 个）：
  - `films-selector.spec.ts`（10）：卡片层级与盒子、12 详情页、404、默认状态、24 种筛选组合、对比操作与第 4 个拒绝、冷开分享 URL、前进/后退、非法参数与空结果、图例/坐标轴与角度重算。
  - `form.spec.ts`（3）：UI 空表单与非法邮箱、API 五类 422/400/413/405、201 持久化与幂等。
  - `home.spec.ts`（4）：H1/CTA 可见无遮挡、令牌 computed style 与间距、禁用 JS、390px 无横向滚动。
  - `navigation.spec.ts`（3）：7 栏目、skip link 与焦点态、移动菜单键盘。
  - `quality.spec.ts`（5）：axe 12 次、15 组对比度、外域请求 0、首屏 JS gzip、布局盒子。
  - `screenshots.spec.ts`（1）：生成 8 张取证截图。

## 已知边界

- Lighthouse Q5 以桌面预设三次中位数判定（实测 100）；移动端 4× CPU 模拟参考在 79–89 分之间波动（最终日志为 89），不参与 Q5，记录在 `../proof/checks/lighthouse.log`。
- 询价演示库为单进程内 Promise 链串行写入，面向本地演示；多实例并发部署时应替换为数据库唯一约束。
- 光学引擎只覆盖无损介质；新增吸收材料需扩展为复折射率实现。
- 字体子集只包含当前站点文本用到的字形；新增文案后需重新子集化（见根目录 SOURCES 说明），或回退到系统 Noto 字体。

## 许可

代码 MIT；文档与数据 CC BY 4.0；字体 OFL 1.1（`public/fonts/OFL-*.txt`）。详见仓库根目录 `LICENSE`、`RIGHTS.md`、`SOURCES.csv`、`THIRD-PARTY.md`。
