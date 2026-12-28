# 特征矩阵口径（feature-matrix）

> 本文件是选型器、详情页、golden 与 rubric 共用的唯一计算口径。数据为教学合成，非厂商实测。

## 1. 模型与符号

- 波长 λ 与膜厚 d 单位为 nm；入射介质与出射介质均为空气，n₀ = 1。
- 材料折射率（Cauchy 模型）：`n(λ) = A + B / λ² + C / λ⁴`；全部材料 `k = 0`（无损介质）。参数见 `data/materials.json`。
- 蓝宝石基底仅取寻常光（o 光）折射率近似；不建模双折射。
- 入射角 θ₀ ∈ {0°, 15°, 30°, 45°, 60°}；膜层与基底内的折射角满足 Snell 定律：`n₀ sinθ₀ = n_j sinθ_j`，`cosθ_j = sqrt(1 − (n₀ sinθ₀ / n_j)²)`。

## 2. 特征矩阵（逐偏振）

对 s 偏振与 p 偏振分别定义光学导纳：

```
η_j(s) = n_j cosθ_j
η_j(p) = n_j / cosθ_j
η₀ = n₀ cosθ₀（s）或 n₀ / cosθ₀（p）
η_s = n_s cosθ_s（s）或 n_s / cosθ_s（p）
```

第 j 层的相位厚度 `δ_j = 2π n_j d_j cosθ_j / λ`，其特征矩阵为：

```
M_j = [  cosδ_j            i·sinδ_j / η_j ]
      [  i·η_j·sinδ_j      cosδ_j         ]
```

膜堆（空气侧 → 基底侧）总矩阵 `M = M₁ · M₂ · … · M_N`，取 `[B; C] = M · [1; η_s]`，则

```
r_pol = (η₀·B − C) / (η₀·B + C)
T_pol = 1 − |r_pol|²      （无损介质，能量守恒）
T_np = (T_s + T_p) / 2   （非偏振平均）
```

- 矩阵与参考实现（TypeScript）和独立 golden（Python）逐点使用同一公式；两套实现互不引用代码。
- 0 个膜层（裸基底）时 M 为单位矩阵，退化为单界面反射公式。

## 3. 采样与平均

- 全局网格：300–1200 nm，步长 5 nm，共 181 点（含两端）。
- 工作波段（由膜系的 `band` 字段决定）：

| band | 均值区间（nm） | 网格点数 |
| --- | --- | --- |
| uv | 300–400 | 21 |
| vis | 400–700 | 61 |
| nir | 700–1200 | 101 |
| vis-nir | 400–1100 | 141 |
| laser | 设计波长 ±15 nm 后向下/向上对齐到 5 nm 网格 | 例如 532 nm → 515–550（8 点）；1064 nm → 1045–1080（8 点） |

- 工作波段平均透过率 `Tavg(θ) = mean(T_np(θ, λ_i), λ_i ∈ 工作波段网格)`，为算术平均。
- 峰值 `peak`：0° 下 300–1200 nm 全网格的最大 T_np；带内最值 `bandMin / bandMax`：0° 下工作波段网格的最小/最大 T_np。

## 4. 特征矩阵（选型器用）

每个膜系一行，列如下：

| 列 | 含义 |
| --- | --- |
| slug / name / family | 标识、中文名、家族（增透膜 / 高反膜 / 截止滤光片 / 带通滤光片） |
| substrate | bk7 / fused-silica / sapphire |
| band | uv / vis / nir / vis-nir / laser |
| layers | 膜层数（5–21） |
| designWavelengthNm | 设计波长 |
| Tavg(θ) | θ = 0°, 15°, 30°, 45°, 60° 下的工作波段平均透过率 |
| peak / bandMin / bandMax | 0° 全网格峰值与带内最值 |

实现位置：`03-reference/src/lib/optics.ts` 的 `filmMetrics()`；用于膜系卡片、详情页性能表、选型器结果行与图例均值。

## 5. 筛选、对比与 URL 状态

- 筛选：`(substrate === "all" 或膜系基底相同) 且 (band === "all" 或膜系波段相同)`；结果顺序为 film-systems.json 的 order（1–12）。
- 对比清单与筛选相互独立：清单最多 3 个 slug，可加入、移除、清空；已满时加入第 4 个被拒并提示。
- 角度筛选同时决定结果行与图例中的「当前角度平均透过率」以及曲线所用角度；对比清单不随筛选自动清空。
- URL 参数（固定顺序）：`substrate`、`band`、`angle`、`compare`；`compare` 为逗号分隔 slug（空列表写作 `compare=`）。
- 回退规则：未知 substrate/band → `all`；未知 angle（或非 0/15/30/45/60）→ 30；compare 中未知 slug 去除、重复去除、只保留前 3 个；回退后用 replace 规范化地址栏。

## 6. Golden 数据

`03-reference/scripts/golden.py` 读取 `materials.json`、`film-systems.json`、`golden-queries.json`，写出 `04-rubric/golden/golden.json`：

- `curves`：12 膜系 × 5 角度 × 181 点，共 10,860 个 T_np（四舍五入到 6 位小数）。
- `tavg / peak / bandMin / bandMax`：按第 3 节口径。
- `checkpoints`：波长 {320, 420, 532, 633, 780, 905, 1064, 1150} nm × 入射角 {0°, 30°, 60°} × 12 膜系 = 288 个抽检点。
- `queries`：12 组查询的匹配 slug 列表、对比膜系的 Tavg 与 4 个采样波长（350 / 550 / 850 / 1100 nm）的 T_np。
- `handcalc`：3 个手算样例（H1 裸 BK7 550 nm 0°；H2 单层 MgF₂ 99.6 nm / BK7 550 nm 0°；H3 同结构 550 nm 30° 的 s/p 平均），含中间量与闭式公式。

当前实测：H1 = 95.7872%，H2 = 98.7159%，H3 = 98.5931%（见 `proof/checks/golden-checkpoints.log`）。

## 7. 验收阈值

- **Q1**：12 组查询的结果集（匹配 slug 顺序、Tavg、采样点）与 golden 一致 12/12。
- **Q2**：288 个抽检点的 TypeScript 引擎值相对 golden 的绝对误差 ≤ 0.5 个百分点（1 个百分点 = 透过率 0.01）。
- 参考实现实测：10,860 个曲线值最大绝对差 5.0e-7（0.00005 个百分点）；288 个抽检点最大误差 0.00005 个百分点。

## 8. 已知边界

- 无损、相干、各向同性、非偏振平均；不含吸收、散射、热漂移、应力、厚度误差容差分析与偏振分离设计。
- `k = 0`，故 T = 1 − R；若替换为吸收材料，需要改用复折射率与复导纳，本口径不适用。
- 激光线工作波段的 ±15 nm 对齐规则只为本库的统计口径，不代表激光器线宽或滤光片带宽的真实规格。
