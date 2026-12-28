# 霁川薄膜光学企业官网 · Visual Coding 困难题参考包

一道完整的「企业官网 · Visual Coding 网站开发 · 困难」题：**原始需求、输入素材、参考成品、验收 rubric** 四部分同处一个仓库。

- 虚构品牌：霁川薄膜光学（Jichuan Thin-Film Optics），精密光学镀膜定制与代工。
- 题目形态：给定三轮演进的委托书、6 张参考设计图、12 个合成膜系与色散数据，用代码交付可运行、可交互、可渲染的企业官网。
- 参考实现：Next.js 15 App Router + TypeScript strict，7 个一级栏目、12 个静态生成的膜系详情页、浏览器内实时光谱选型器（最多对比 3 个膜系、300–1200 nm 逐波长透过率）与本地询价演示。
- 所有品牌、文案、设计图、数据、代码均为本仓库原创或合成；不含真实企业、生产数据、凭证与个人隐私。

## 目录

| 路径 | 内容 |
| --- | --- |
| `01-brief/` | 原始委托书（R1）、两份变更单（R2 选型器与详情页 / R3 询价、无障碍与性能预算）、需求追踪表 |
| `02-inputs/` | 设计参考图（6 张 PNG + 6 份可编辑 SVG 源）、设计令牌、布局规格、12 个膜系、色散表、golden 查询、合成脚本与特征矩阵口径 |
| `03-reference/` | 参考成品：Next.js 15 源码、锁文件、Vitest/Playwright 测试、运行说明与验证手册 |
| `04-rubric/` | 28 条 rubric（视觉 9 / 功能 12 / 定量 7）、rubric.csv、追踪表、golden 数据与 3 个反例 |
| `proof/` | 真实实跑日志、检查证据、参考实现截图（桌面 5 张 + 移动 3 张） |
| `LICENSE` `RIGHTS.md` `SOURCES.csv` `THIRD-PARTY.md` | 授权、来源与逐文件出处 |

## 快速开始

环境：Node.js 22.x、npm 11.x；Python 3.11（仅 golden 复算与数据再生成需要，依赖 numpy）；Lighthouse 审计需要本机 Chrome 或 Edge。

```bash
cd 03-reference
npm ci
npm run typecheck
npm test
npm run build
npm start -- -p 3210
```

运行地址不写进仓库：端到端测试与 Lighthouse 需通过环境变量提供。

- `E2E_HOST`：运行服务的本机回环主机名（按你的系统填写），配合 `E2E_PORT`（默认 3210）；
- 或直接设置 `E2E_BASE_URL`（含协议、主机与端口）；
- `INQUIRY_DATA_DIR`：询价演示库目录（测试用，默认在项目内 `var/`，不入库）；
- `CHROME_PATH`：Lighthouse 使用的本机 Chrome/Edge 可执行文件路径。

一键验证（会自动 typecheck、Vitest、构建、启动服务、Playwright、Lighthouse）：

```bash
E2E_HOST=<本机回环主机名> E2E_PORT=3210 CHROME_PATH=<本机浏览器路径> npm run verify
```

Windows PowerShell 写法：`$env:E2E_HOST='<本机回环主机名>'; $env:E2E_PORT='3210'; $env:CHROME_PATH='<浏览器路径>'; npm run verify`。

## 实测结果（2026-12-29，本机实跑）

| 检查 | 实测 | 证据 |
| --- | --- | --- |
| 类型检查 | `tsc --noEmit` EXIT 0 | `proof/logs/typecheck.log` |
| 单元测试 | Vitest 4 个文件 / 32 个用例全部通过 | `proof/logs/vitest.log` |
| 端到端 | Playwright 26 个用例全部通过 | `proof/logs/playwright.log` |
| 生产构建 | 7 个栏目页 + 12 个静态膜系详情页 + 404 + 2 个 API | `proof/logs/build.log` |
| 光学对拍 | 12 膜系 × 5 角度 × 181 波长 = 10,860 点；最大绝对差 5.0e-7（0.00005 个百分点） | `proof/checks/golden-curves.log` |
| 抽检点 | 288 个点最大误差 0.00005 个百分点（阈值 0.5） | `proof/checks/golden-checkpoints.log` |
| golden 查询 | 12 / 12 一致 | `proof/checks/golden-queries.log` |
| axe | 12 次扫描（桌面 8 + 移动 4）严重/关键违规 0，color-contrast 0 | `proof/checks/axe.log` |
| 文本对比度 | 15 组配色全部 ≥ 4.5:1，最低 5.68:1 | `proof/checks/contrast.log` |
| 布局规格 | 3 个关键区块与 layout-spec 偏差 0 px（容差 8 px） | `proof/checks/layout-boxes.log` |
| 首屏 JS | 首页 7 个脚本合计 105.2 KB gzip（预算 200 KB） | `proof/checks/first-load-js.log` |
| 外域请求 | 8 个页面走查合计 0 | `proof/checks/external-requests.log` |
| Lighthouse | 桌面预设三次 100 / 100 / 100，中位数 100（≥ 90）；移动端 4× CPU 参考本次 89（多次运行 79–89 波动，不参与判定） | `proof/checks/lighthouse.log` |
| 390px 横向滚动 | 8 个页面 scrollWidth 均等于 390 | `proof/checks/responsive-390.log` |
| rubric 反例 | 3 个反例均被系统/阈值判否 | `proof/checks/negative-controls.log` |

> Lighthouse 口径说明：Q5 以桌面预设（1440×900）三次中位数判定（最终实跑 100 / 100 / 100，中位数 100）；移动端 4× CPU 减速模拟作为参考，多次运行在 79–89 分之间波动，不参与 Q5 判定，最终日志记录为 89。

## 四部分如何对应

1. **原始需求**：`01-brief/brief.md`（R1）与两份变更单；需求逐条落点见 `01-brief/requirement-trace.csv`。
2. **输入素材**：`02-inputs/design/` 的 6 张参考图与令牌；`02-inputs/data/` 的 12 个合成膜系、色散、合成脚本与 golden 查询；特征矩阵口径见 `02-inputs/feature-matrix.md`。
3. **参考成品**：`03-reference/` 的 Next.js 工程；逐条验收的复现方法见 `03-reference/docs/verification.md`。
4. **验收 rubric**：`04-rubric/rubric.md` 与 `rubric.csv`，共 28 条可判定（是/否）条件；需求→实现→测试→rubric 的映射见 `04-rubric/trace.csv`。

## 题目边界

- 品牌、地址、联系方式、检测设备与批次均为教学设定，无真实生产数据。
- 光学模型为无损介质、相干多层、非偏振平均；不建模吸收、散射、应力、热漂移与双折射；蓝宝石仅取寻常光近似。
- 询价只写本地 NDJSON 演示库，不发送邮件、不接 CRM、不接支付。
- 全部外部依赖的许可证见 `THIRD-PARTY.md`；字体 OFL 许可证随包放在 `03-reference/public/fonts/`。

授权：代码 MIT；文档、设计图、数据与 rubric 为 CC BY 4.0；详见 `LICENSE` 与 `RIGHTS.md`。买方与平台可在 AI 模型训练、评测、改写加工与再分发中使用本仓库全部原创内容。
