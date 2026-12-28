# 反例（negative controls）

> 目的：证明 28 条 rubric 不是「怎么写都能过」。三个反例分别对应功能、定量与校验边界，全部由可执行测试构造并记录结果。

## 运行

```bash
cd 03-reference
npx vitest run tests/negative-controls.test.ts
```

日志：`../proof/checks/negative-controls.log`。

## 三个反例

### 1. 第 4 个对比被加入（对应 F4）

- 构造：对比清单预置 `bbar-vis / bbar-nir / dual-band-ar` 三项，再调用 `addToCompare` 加入 `bbar-uv`。
- 期望：返回 `kind="full"`，状态对象保持原引用（3 项不变），提示含「最多对比 3 个膜系」。
- 判否逻辑：若候选实现真的把第 4 个加进清单（长度 4 或状态改变），F4 判「否」。参考实现拒绝了第 4 个，因此 F4 得「是」。

### 2. 曲线偏 1 个百分点（对应 Q2）

- 构造：取 `bbar-vis` 0° 的 181 点，在 TypeScript 计算值上人为加 `0.01`（1 个百分点），再与 golden 比较。
- 期望：最大误差 1.0000 个百分点，超过 0.5 个百分点阈值。
- 判否逻辑：候选实现的曲线若与 golden 偏差 > 0.5 个百分点，Q2 判「否」。这是一个故意偏置的负样本，证明阈值有判别力。

### 3. 未勾选同意仍提交（对应 F9 / F10）

- 构造：向 `POST /api/inquiry` 提交 `consent:false` 的完整载荷（其余字段合法、submissionId 合法）。
- 期望：HTTP 422、`errors.consent` 存在、`inquiries.ndjson` 不存在（未写入）。
- 判否逻辑：若候选返回 201 或写入记录，F9/F10 判「否」。参考实现返回 422 且不落库。

## 与 rubric 的关系

- 反例的「否」是对**错误实现**的预测结果，不是参考实现的失败；参考实现的三项行为均为正确拒绝对应错误输入，日志中 `judged=否` 指「该错误实现会被判否」。
- 正例证据见 `../../proof/checks/`：`axe.log`、`contrast.log`、`layout-boxes.log`、`lighthouse.log`、`first-load-js.log`、`external-requests.log`、`golden-*.log`、`filter-matrix.log`、`responsive-390.log`。
