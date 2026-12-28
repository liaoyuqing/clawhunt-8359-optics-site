# 02-inputs · 输入素材

本目录是题目给定的全部素材：设计参考图、设计令牌、布局规格、12 个合成膜系与材料色散、golden 选型查询、生成脚本与口径说明。**全部为原创或固定种子合成，不含真实企业数据。**

## 1. design/

| 文件 | 尺寸 | 说明 |
| --- | --- | --- |
| `home-desktop.png` / `.svg` | 1440×900 | 首页：导航、两行 H1、CTA、数字条、深色光谱预览卡 |
| `films-desktop.png` / `.svg` | 1440×900 | 膜系库：分类统计胶囊、3 列卡片网格（首屏 6 张） |
| `selector-desktop.png` / `.svg` | 1440×900 | 选型器：筛选栏、结果列表、深色对比图表卡 |
| `home-mobile.png` / `.svg` | 390×844 | 首页移动版：折叠菜单、纵向 CTA、2×2 数字块 |
| `films-mobile.png` / `.svg` | 390×844 | 膜系库移动版：单列卡片 |
| `selector-mobile.png` / `.svg` | 390×844 | 选型器移动版：筛选三格、图表、对比胶囊 |

- PNG 为由同名 SVG 源用本机浏览器无头渲染得到的参考图；SVG 为可编辑源（文本、颜色、坐标均可改）。
- `tokens.json`：颜色、字号角色、行高、字重、间距、容器/栅格/圆角/断点。
- `layout-spec.json`：1440×900 下 3 个关键区块的目标包围盒（h1、主 CTA、膜系库首卡），容差 8px；对应 rubric V9。
- 参考图中的光谱曲线使用的是 `04-rubric/golden/golden.json` 中 bbar-vis / bbar-nir / dual-band-ar 在 30° 下的真实计算值，而不是装饰性随机曲线。

## 2. data/

| 文件 | 说明 |
| --- | --- |
| `materials.json` | 3 种基底（BK7、熔融石英、蓝宝石）与 6 种膜料（MgF₂、SiO₂、Al₂O₃、HfO₂、ZrO₂、Ta₂O₅）的 Cauchy 色散参数，k=0；入射/出射介质为空气 |
| `film-systems.json` | 12 个标准膜系：slug、中英文名称、家族、波段、基底、设计波长、膜层（材料 + 厚度 nm）、摘要、描述、应用、标签；seed 均为 20261229 |
| `design-report.json` | 合成脚本的优化结果：目标函数值、各角度工作波段均值、峰值、带内最值 |
| `golden-queries.json` | 12 组选型查询（基底、波段、入射角、对比清单） |
| `synth_designs.py` | 固定种子合成脚本：Cauchy 材料模型、特征矩阵计算、厚度优化、写出 film-systems.json / materials.json / design-report.json |
| `README.md` | 数据口径、复跑方法与性能汇总表 |

独立复算脚本在 `03-reference/scripts/golden.py`，读取本目录 JSON，写出 `04-rubric/golden/golden.json`。

## 3. 口径摘要（详见 feature-matrix.md）

- 无损介质、相干多层膜、特征矩阵法；s/p 偏振分别计算，非偏振平均 `T = (T_s + T_p) / 2`。
- 采样网格 300–1200 nm、步长 5 nm、181 点；显示角度 0°/15°/30°/45°/60°。
- 工作波段：UV 300–400、VIS 400–700、NIR 700–1200、VIS–NIR 400–1100、Laser 为设计波长 ±15 nm 后对齐到 5 nm 网格。
- 工作波段平均透过率 = 波段内全部 5 nm 网格点的算术平均（含端点）。
- 全部数值为教学合成，不代表任何厂商实测；不得用作真实光学设计或采购依据。

## 4. 再生成与再渲染

```bash
cd 02-inputs/data
python synth_designs.py            # 约 2–3 分钟，重写 film-systems.json、materials.json、design-report.json
cd ../../03-reference
python scripts/golden.py           # 重写 04-rubric/golden/golden.json
```

参考图 SVG 为源文件；PNG 可用任意 SVG 渲染器按标注尺寸导出。本仓库的 PNG 由本机浏览器无头截图生成（1440×900 与 390×844，deviceScaleFactor=1）。

## 5. 授权

本目录原创素材按 CC BY 4.0 授权，允许 AI 训练、评测、改写与再分发；字体许可见 `03-reference/public/fonts/`。逐文件出处见根目录 `SOURCES.csv`。
