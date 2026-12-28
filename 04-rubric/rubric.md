# 验收 rubric——霁川薄膜光学企业官网 · Visual Coding 困难题

> 28 条可判定（是/否）条件：视觉 9、功能 12、定量 7。每条只允许「是」或「否」；参考成品实测为 28/28 个「是」。

## 使用方式

- 判定人：未参与实现的评审者；在干净克隆（`npm ci` 后）按 `03-reference/docs/verification.md` 复跑，不采信作者自报。
- 每条「是」需同时满足：正文/代码/产物三处可对上；取证命令或证据文件可复现；观测值与阈值一致。任一子项不满足即判「否」，不设部分分。
- 证据路径均相对于仓库根；`proof/checks/*.log` 为测试用例写出的机器可读证据，`e2e/*.spec.ts`、`tests/*.test.ts` 为可重跑用例。
- 环境：Node 22.x、npm 11.x、Playwright Chromium、Lighthouse 13.9.1（桌面预设 + 本机 Chrome/Edge）；Python 3.11 + numpy 仅重算 golden 时需要。
- 若候选实现采用不同技术栈，只要入口、交互与证据满足条目即可判「是」；本 rubric 不以必须使用 Next.js 为条件（参考实现使用 Next.js 15）。

## 视觉（9 条）

| ID | 条件 | 判定为「是」的阈值/方法 | 取证 | 参考成品 |
| --- | --- | --- | --- | --- |
| V1 | 首屏 H1 与主 CTA 完整可见且不被主视觉遮挡：1440×900 视口内 h1 与主 CTA 四边均在视口内；两元素中心点 elementFromPoint 命中自身或后代；主 CTA 与 .hero-card 包围盒无交集 | Playwright：e2e/home.spec.ts「首屏 H1 与主 CTA 完整可见…」；视口 1440×900 | e2e/home.spec.ts；proof/checks/layout-boxes.log | 是（命中检查通过，无交叠） |
| V2 | 栅格与间距符合 tokens：容器宽 1248px；hero 列距 96px；section 上内边距 96px；卡片网格 gap 24px；H1→lead 间距 32px；lead→CTA 间距 32px | Playwright 读 computed style；对照 02-inputs/design/tokens.json | e2e/home.spec.ts 用例「品牌色、字号角色与栅格间距…」 | 是（6/6 数值一致） |
| V3 | 品牌色与字号角色正确，computed style 可机检：body 背景 rgb(244,241,232)、文字 rgb(11,27,31)；h1 64px/74px/700 且 font-family 含 Jichuan Serif；eyebrow 12px；lead 17px/28px；主 CTA 背景 rgb(11,27,31)、文字 rgb(244,241,232)、250×56px | Playwright 读 computed style；令牌见 tokens.json | e2e/home.spec.ts 用例「品牌色、字号角色与栅格间距…」 | 是 |
| V4 | 移动菜单开合正常：390×844 下点击菜单按钮后 #mobile-menu 可见且 aria-expanded=true；Escape 或再次点击后隐藏且 aria-expanded=false；hidden 属性生效 | Playwright：e2e/navigation.spec.ts 移动端用例 | e2e/navigation.spec.ts | 是 |
| V5 | 焦点态可见：键盘 Tab 后首个焦点为 skip link、第二个焦点为品牌链接，两者 outline-style=solid 且 outline-width ≥ 2px | Playwright 键盘 + computed style：e2e/navigation.spec.ts 用例 2 | e2e/navigation.spec.ts | 是（2px solid） |
| V6 | 膜系卡片层级正确：卡片子元素顺序 top→title→summary→metric→link；family 11px < title 21px；summary 13px < title；metric 30px > label 11px；title 字重 700、summary 400；title 字号 > summary×1.5 | Playwright：e2e/films-selector.spec.ts 用例 1；膜系库首卡 | e2e/films-selector.spec.ts | 是 |
| V7 | 曲线图例与坐标轴可读：对比 3 个膜系时图例 3 项（3 个色块 + 短名）；x 轴刻度 300/450/600/750/900/1050/1200 且含「波长」；y 轴含 0/25/50/75/100%；刻度与图例 computed font-size ≥ 11px；polyline 3 条 | Playwright：e2e/films-selector.spec.ts 用例 10 | e2e/films-selector.spec.ts | 是 |
| V8 | 390px 无横向滚动：390×844 下 8 个页面（/、/films、/selector、/films/bbar-vis、/capabilities、/applications、/quality、/contact）均 scrollWidth ≤ innerWidth | Playwright 逐页读 documentElement.scrollWidth | proof/checks/responsive-390.log | 是（8/8 均为 390） |
| V9 | 关键区块 bounding box 偏差 ≤ 8px：1440×900 下 h1、主 CTA、膜系库首卡与 02-inputs/design/layout-spec.json 的 x/y/宽/高逐项偏差 ≤ 8px | Playwright 读 boundingBox 并与 layout-spec.json 比较 | proof/checks/layout-boxes.log | 是（3/3，最大偏差 0.00px） |

## 功能（12 条）

| ID | 条件 | 判定为「是」的阈值/方法 | 取证 | 参考成品 |
| --- | --- | --- | --- | --- |
| F1 | 导航与移动菜单键盘可达：7 个一级栏目均可点击到达且 h1 正确、aria-current=page；移动菜单可用 Enter/Space 打开，焦点进入首链接，Tab 遍历，Enter 导航，Escape 关闭并把焦点还给按钮 | Playwright：e2e/navigation.spec.ts 三个用例 | e2e/navigation.spec.ts | 是 |
| F2 | 筛选与 12 膜系数据一致：4 种 substrate（含 all）× 6 种 band（含 all）= 24 种组合下，结果行 slug 顺序与直接按 film-systems.json 过滤一致；空组合显示空态 | Playwright 遍历 24 种 URL：e2e/films-selector.spec.ts 用例 5；对照 film-systems.json | proof/checks/filter-matrix.log | 是（24/24，含 4 个空态） |
| F3 | 加入、移除、清空对比：点击加入后 URL、对比胶囊、曲线条数同步 +1；移除后 -1；清空后胶囊 0、图例消失、显示空图表提示 | Playwright：e2e/films-selector.spec.ts 用例 6 | e2e/films-selector.spec.ts | 是 |
| F4 | 第 4 个加入被拒并 aria-live 提示：已对比 3 个时点击第 4 个「加入对比」：URL 不变、仍为 3 个、`role=status aria-live=polite` 区域出现「最多对比 3 个膜系」 | Playwright：e2e/films-selector.spec.ts 用例 6；Vitest：tests/negative-controls.test.ts | e2e/films-selector.spec.ts；proof/checks/negative-controls.log | 是 |
| F5 | 冷开分享 URL 还原：直接打开 `/selector?substrate=bk7&band=vis&angle=45&compare=bbar-vis,shortpass-500`：三个 select 值还原、2 个胶囊、2 条曲线、图例显示 45° 均值；刷新后保持 | Playwright：e2e/films-selector.spec.ts 用例 7 | e2e/films-selector.spec.ts | 是 |
| F6 | 空结果与非法参数回退：sapphire×vis-nir 显示空结果与「清除筛选」；清除后 12 条；非法 substrate=plastic/band=radio/angle=37 回退 all/all/30；compare 去重、去未知并截断为前 3 个，地址栏规范化为 `substrate=all&band=all&angle=30&compare=bbar-vis,hrf-532,bbar-nir` | Playwright：e2e/films-selector.spec.ts 用例 8–9 | e2e/films-selector.spec.ts | 是 |
| F7 | 404：GET /films/no-such-film 与 GET /not-a-page 均返回 HTTP 404；页面含「404」文案与「返回首页」「浏览膜系库」链接 | Playwright request + 页面：e2e/films-selector.spec.ts 用例 3 | e2e/films-selector.spec.ts | 是 |
| F8 | 详情页由数据生成：12 个 slug 均返回 200；h1 等于数据中的 name；层表行数等于 layers.length；性能表 5 行；曲线 1 条；面包屑含「膜系库」 | Playwright 逐页：e2e/films-selector.spec.ts 用例 2；构建日志显示 12 个 SSG 路径 | e2e/films-selector.spec.ts；proof/logs/build.log | 是（12/12） |
| F9 | 表单 5 类非法输入均 422：必填缺失（name/email/message）、邮箱格式、长度越界（message<10 或 >2000）、电话格式、consent 非 true 五类 POST 均返回 422 且 errors 含对应字段，不写入记录；UI 空表单与非法邮箱显示字段错误 | Playwright：e2e/form.spec.ts 用例 1–2；Vitest：tests/inquiry.test.ts 校验组 | e2e/form.spec.ts；tests/inquiry.test.ts | 是（5/5） |
| F10 | 合法提交 201 且持久化：合法 UI 提交与 API POST 返回 201；成功回执显示 JQ- 受理号；INQUIRY_DATA_DIR 下 inquiries.ndjson 新增一行，字段 name/email/consent/message 正确；响应不回显邮箱 | Playwright：e2e/form.spec.ts 用例 1、3；Vitest：tests/inquiry.test.ts | e2e/form.spec.ts；tests/inquiry.test.ts | 是 |
| F11 | 重复提交号幂等：同一 submissionId 第二次 POST 返回 200、duplicate=true、record.id 与首次相同；NDJSON 仅 1 行（并发 3 次同样只落 1 条） | Playwright：e2e/form.spec.ts 用例 3；Vitest：tests/inquiry.test.ts「并发提交同一号只落一条」 | e2e/form.spec.ts；tests/inquiry.test.ts | 是 |
| F12 | 禁用 JS 首屏主文案仍在 HTML：浏览器禁用 JavaScript 打开首页：h1 可见且含「做成可预测的光。」、主 CTA 可见、光谱预览曲线可见；原始 HTML 含「把每一层膜」「打开膜系选型器」「300–1200 nm」 | Playwright javaScriptEnabled=false：e2e/home.spec.ts 用例 3 | e2e/home.spec.ts | 是 |

## 定量（7 条）

| ID | 条件 | 判定为「是」的阈值/方法 | 取证 | 参考成品 |
| --- | --- | --- | --- | --- |
| Q1 | 12 组选型查询与 golden 结果集一致 12/12：12 组查询的 matchedSlugs 顺序、matchedCount、每个对比膜系的 Tavg 与 4 个采样波长 T_np 与 golden.json 在 2e-6 容差内一致；12/12 通过 | Vitest：tests/optics.test.ts「12 组选型查询…」；golden 由独立 Python 生成 | proof/checks/golden-queries.log | 是（12/12） |
| Q2 | 24 个波长×角度抽检点绝对误差 ≤ 0.5 个百分点：波长 {320,420,532,633,780,905,1064,1150} nm × 角度 {0°,30°,60°} = 24 对，覆盖全部 12 膜系共 288 个点，TypeScript 引擎相对 golden 的 \|ΔT\|×100 ≤ 0.5 | Vitest：tests/optics.test.ts「288 个抽检点…」；独立实现 03-reference/scripts/golden.py | proof/checks/golden-checkpoints.log | 是（最大 0.00005pp） |
| Q3 | axe serious/critical 为 0：axe-core 4.14.1（WCAG 2.0/2.1/2.2 A/AA 标签）扫描 8 个桌面页面 + 4 个移动页面，serious 或 critical 违规数为 0，且 color-contrast 违规为 0 | Playwright 注入 axe-core：e2e/quality.spec.ts 用例 1 | proof/checks/axe.log | 是（12 次，总违规 0） |
| Q4 | 抽检文本对比度 ≥ 4.5:1：15 组正文/按钮/图例文本配色按 WCAG 相对亮度公式计算，全部 ≥ 4.5:1；最低配色为 paper/teal 5.68:1 | Playwright：e2e/quality.spec.ts 用例 2；令牌见 tokens.json | proof/checks/contrast.log | 是（15/15，最低 5.68:1） |
| Q5 | Lighthouse 性能三次中位数 ≥ 90：对首页以 Lighthouse 13.9.1 桌面预设（1440×900，模拟 10 Mbps 网络与 1× CPU）连续审计 3 次，Performance 分数中位数 ≥ 90；移动端预设一次作为参考不参与判定 | node scripts/lighthouse-audit.mjs（npm run audit）；CHROME_PATH 指向本机 Chrome/Edge | proof/checks/lighthouse.log；proof/checks/lighthouse.json | 是（100/100/100，中位数 100；移动参考 89） |
| Q6 | 首页首屏 JS ≤ 200 KB gzip：首页首屏加载的全部 /_next/static 脚本按响应体 gzip 压缩后求和 ≤ 200 KB | Playwright 收集脚本响应并 zlib.gzipSync：e2e/quality.spec.ts 用例 4 | proof/checks/first-load-js.log | 是（7 个脚本，105.2 KB） |
| Q7 | 运行期外域请求 0：用 Playwright 走查 8 个页面（含选型器 3 对比与详情页），所有 http(s) 请求的 origin 均等于被测站点 origin；外域请求计数 = 0 | Playwright 请求监听：e2e/quality.spec.ts 用例 3 | proof/checks/external-requests.log | 是（0；同源 201 次） |

## 参考成品总分

- 视觉 9/9、功能 12/12、定量 7/7，合计 28/28 为「是」。
- 任一「否」即视为未达验收：视觉/功能项需修复后复跑；定量项需按阈值修正实现或数据口径（不得改 rubric 阈值凑通过）。

## 反例（证明 rubric 会判否）

运行：`npx vitest run tests/negative-controls.test.ts`，日志 `proof/checks/negative-controls.log`。

1. 对比清单已满 3 个仍尝试加入第 4 个 → `addToCompare` 返回 `kind=full`，状态不变，提示「最多对比 3 个膜系」→ F4 判否（系统已拒绝即视为候选实现失败）。
2. 曲线整体人为加 1 个百分点 → 相对 golden 最大误差 1.0000 个百分点 > 0.5 → Q2 判否。
3. 未勾选同意仍提交 → 服务端返回 422、未落库 → F9/F10 判否（若候选返回 201 并入库则判否）。

## 数据与口径引用

- 特征矩阵与采样口径：`02-inputs/feature-matrix.md`；数据：`02-inputs/data/`；golden：`04-rubric/golden/golden.json`。
- 需求→实现→测试→rubric 映射：`04-rubric/trace.csv`；原始需求：`01-brief/brief.md` 与 `change-order-R2.md`、`change-order-R3.md`。
- 已知边界：Q5 以桌面预设判定，移动端 4× CPU 参考多次运行 79–89 分不参与判定；光学模型无损、非偏振平均、仅 300–1200 nm。
