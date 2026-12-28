# 最终验证日志

以下日志来自 2026-12-29 的最终实跑（Node 22.22.2、npm 11.12.1、Playwright 1.66.1、Lighthouse 13.9.1）。

| 文件 | 命令 | 结果 |
| --- | --- | --- |
| ci.log | npm ci --no-audit --no-fund | 149 packages，EXIT 0 |
| typecheck.log | npm run typecheck | EXIT 0 |
| vitest.log | npx vitest run | 4 files / 32 tests passed，EXIT 0 |
| golden.log | python scripts/golden.py | 12 膜系、288 抽检点、12 查询，EXIT 0 |
| build.log | npm run build | 7 栏目 + 12 SSG 详情页，EXIT 0 |
| verify.log | npm run verify（E2E_HOST/E2E_PORT/CHROME_PATH 由环境变量提供） | typecheck、Vitest、build、26 个 Playwright 用例、Lighthouse 桌面 3 次全部 PASS，EXIT 0 |
| playwright.log | 从 verify.log 截取的 Playwright 段 | 26 passed |

说明：
- 仅将日志中出现的本机仓库绝对路径前缀替换为 <repo>（及个别本机路径替换为 <host-path>），其余内容未改。
- npm 在 stderr 输出的环境提示（Unknown env config）未写入日志；工具实际 stdout 全部保留。
- Lighthouse 桌面为 Q5 判定口径；移动端参考值记录在 proof/checks/lighthouse.log。
