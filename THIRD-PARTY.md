# 第三方组件与许可证

本项目运行时与开发时依赖由 npm 安装，未将 `node_modules` 提交入库。许可证以各包内 `LICENSE` 文件为准；下表为直接依赖的许可证类型（以包发布版本为准）。

| 组件 | 版本 | 用途 | 许可证 |
| --- | --- | --- | --- |
| next | 15.5.31 | App Router 框架、静态生成与 API 路由 | MIT |
| react / react-dom | 19.3.1 | UI 运行时与服务端渲染 | MIT |
| typescript | 5.9.3 | 类型检查 | Apache-2.0 |
| vitest | 3.2.4 | 单元测试 | MIT |
| @playwright/test | 1.66.1 | 端到端、可访问性与布局取证 | Apache-2.0 |
| axe-core | 4.14.1 | 可访问性扫描引擎 | MPL-2.0 |
| lighthouse | 13.9.1 | 性能审计 | Apache-2.0 |
| chrome-launcher | （lighthouse 传递依赖） | 启动本机浏览器 | Apache-2.0 |
| Noto Sans SC / Noto Serif SC | 系统版本子集 | 中文显示字体 | SIL OFL 1.1 |

开发辅助（非依赖，仅本机）：Python 3.11、numpy（BSD-3-Clause）、fontTools（MIT）、brotli（MIT）用于合成数据、golden 复算与字体子集化。

字体许可证全文随包保存：

- `03-reference/public/fonts/OFL-NotoSansSC.txt`
- `03-reference/public/fonts/OFL-NotoSerifSC.txt`

OFL 1.1 允许使用、研究、修改与再分发，要求衍生字体不得单独出售且保留版权与许可证声明；本项目仅做字形子集化，并以 `Jichuan Sans` / `Jichuan Serif` 作为界面的别名引用。
