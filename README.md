<div align="center"><a name="readme-top"></a>

# GitHub 中文汉化翻译插件

> 将 GitHub 页面中的菜单、按钮、标题、提示语等界面文本进行本地化为简体中文，提升中文用户的浏览与协作效率。

**简体中文** · [反馈问题][github-issues-link]

<table>
<tr>
<td bgcolor="#fff2f0">

<h2>给低质量反馈的一点建议</h2>

<p><strong>你的一句“有问题”，版本不知道、步骤不知道、报错不知道，你让我修什么？修你的表达能力吗？</strong></p>

<p>GitHub 是开源者社区，遇到问题就把版本、页面、步骤和报错说清楚，也可以提交 Issue，一起完善代码；只会在评分区叽叽歪歪乱叫，却连基本信息都不提供的人，不适合使用此插件。</p>

<p>英文不好没关系，这个插件本来就是为了中文开发者提供方便；但不懂协作不懂表达的人，不适合使用此插件，请知悉。</p>

</td>
</tr>
</table>

<!-- SHIELD GROUP -->

[![GitHub stars][github-stars-shield]][github-stars-link]
[![GitHub forks][github-forks-shield]][github-forks-link]
[![GitHub issues][github-issues-shield]][github-issues-link]
[![license GPL-3.0][github-license-shield]][github-license-link]

</div>

<details>
<summary><kbd>目录树</kbd></summary>

#### TOC
- [🌟 功能特性](#-功能特性)
- [🔒 隐私与数据](#-隐私与数据)
- [💻 安装指南](#-安装指南)
- [🔧 本地调试](#-本地调试)
- [🔄 更新日志](#-更新日志)
- [📖 开源说明](#-开源说明)
</details>

<div align="center">

### [👉 前往 Chrome 应用商店安装 👈](https://chromewebstore.google.com/detail/emoeojemgbjcogiodobkpeohoailphgg?utm_source=item-share-cb)

### [👉 前往 Edge 加载项商店安装 👈](https://microsoftedge.microsoft.com/addons/detail/gafbkmdjmeamppdonbdcoekfcagfpcck)

### [👉 前往 Firefox 附加组件商店安装 👈](https://addons.mozilla.org/zh-CN/firefox/addon/github-%E4%B8%AD%E6%96%87%E6%B1%89%E5%8C%96%E6%8F%92%E4%BB%B6/)

</div>

## 🌟 功能特性

- 覆盖 `github.com`、`gist.github.com`、`skills.github.com`、`education.github.com`、`www.githubstatus.com`
- 使用内置词库与规则在本地执行界面翻译，无需依赖在线翻译服务
- 支持仓库 README 和侧栏 About 描述的英文内容翻译（可选）：默认选用哔哩哔哩翻译（Bilibili Index-Translate，免费免 Key，提供 [Win/macOS 一键托盘代理](https://github.com/MaydayV/github-chinese/releases/tag/bridge-v1.0.0) 或官方脚本 `call_api.py --serve`），并内置 DeepSeek、火山方舟、Kimi、智谱 GLM、MiniMax、Qwen、Qwen-MT、DeepL、Google Cloud Translation、Azure Translator 与 OpenAI 兼容接口
- 支持 Issue / Pull Request / Discussions / Release 正文翻译（可选）：复用同一套翻译接口配置，可手动翻译单条正文或评论，并在原文、译文、双语视图间切换
- 支持仓库首页 AI 速读胶囊 (TL;DR) 与开源协作 AI 润色助手（可选）：在仓库主页一键提炼项目核心定位与选型要点，在 Issue / PR / 评论框内将中文描述润色为地道英文；所有注入界面、设置页及弹窗全面适配深色/浅色与跟随系统主题
- 弹窗提供总开关；切换后若当前标签页为 GitHub 页面，将自动刷新并立即生效
- 支持翻译记录、缓存复用与分段渐进翻译（可在设置中按需开启）；记录会标注来源为 README、仓库简介、议题、拉取请求、讨论、发行版、协作润色或速读胶囊
- DeepL 与 Google Cloud Translation 使用官方 JSON 请求格式；Azure 单服务 Global 资源可不填写 Region，多服务或区域资源仍需填写
- 提供 Chrome、Edge、Firefox 三套浏览器扩展目录，便于按浏览器加载
- 优先显示仓库中已有的中文 README（默认开启）：通过当前仓库的语言链接或文件列表识别，可切回原文；未找到或读取失败时沿用原有 API 翻译设置，不会将 README 发往新的第三方服务
- “词库与维护”支持按页面范围分页管理、搜索、编辑、删除及导入导出精确匹配词条（导出词条不包含私有排除路径）；沿用代码、输入框和顶部搜索保护
- 支持排除当前页面或配置路径范围，停用匹配页面的界面和 AI 翻译；保存后刷新页面生效
- 可选本地界面漏译记录（默认关闭），支持导出与清空；只采集可识别界面控件，过滤邮箱、URL、敏感设置路径及正文编辑区，不上传记录；导出后会提示前往本仓库提交 Issue 附上清单以完善内置词库
- 配置备份与恢复包含设置、自定义词条和排除路径，默认排除 API Key；缓存与历史记录不进入配置备份

## 🔒 隐私与数据

- 默认仅进行本地界面翻译
- 仅本地保存插件配置（如开关状态、API 配置、缓存与记录）
- 不收集、不出售用户个人数据
- 当你主动开启 README、About、Issue、Pull Request、Discussions、Release 正文翻译、AI 速读胶囊或协作润色时，仅会将待处理内容发送到你所配置的翻译或 AI 接口

## 💻 安装指南

### Chrome 应用商店安装（推荐）

[**前往 Chrome 应用商店安装**](https://chromewebstore.google.com/detail/emoeojemgbjcogiodobkpeohoailphgg?utm_source=item-share-cb)

1. 点击上方链接进入 Chrome 应用商店
1. 点击 `添加至 Chrome`，并确认安装
1. 安装后可在 `chrome://extensions/` 中确认扩展已启用（建议固定到工具栏）
1. 打开任意 GitHub 页面即可自动中文化；如未立即生效，请刷新页面或重启浏览器

### Edge 加载项商店安装

[**前往 Edge 加载项商店安装**](https://microsoftedge.microsoft.com/addons/detail/gafbkmdjmeamppdonbdcoekfcagfpcck)

1. 点击上方链接进入 Edge 加载项商店
1. 点击 `获取`，并确认安装
1. 安装后可在 `edge://extensions/` 中确认扩展已启用（建议固定到工具栏）
1. 打开任意 GitHub 页面即可自动中文化；如未立即生效，请刷新页面或重启浏览器

### Firefox 附加组件商店安装

[**前往 Firefox 附加组件商店安装**](https://addons.mozilla.org/zh-CN/firefox/addon/github-%E4%B8%AD%E6%96%87%E6%B1%89%E5%8C%96%E6%8F%92%E4%BB%B6/)

1. 点击上方链接进入 Firefox 附加组件商店
1. 点击 `添加到 Firefox`，并确认安装
1. 安装后可在 `about:addons` 中确认扩展已启用（建议固定到工具栏）
1. 打开任意 GitHub 页面即可自动中文化；如未立即生效，请刷新页面或重启浏览器

### 开发者模式加载（Chrome / Edge）

1. Chrome 打开 `chrome://extensions/`；Edge 打开 `edge://extensions/`
1. 开启右上角 `开发者模式`
1. 点击 `加载已解压的扩展程序`
1. Chrome 选择本仓库的 `chrome` 目录；Edge 选择本仓库的 `edge` 目录
1. 确认扩展已启用后，刷新 GitHub 页面

### 临时加载（Firefox）

1. 打开 `about:debugging#/runtime/this-firefox`
1. 点击 `临时载入附加组件`
1. 选择本仓库 `firefox/manifest.json`
1. 确认扩展已启用后，刷新 GitHub 页面

<div align="right">

[![][back-to-top]](#readme-top)

</div>

## 🔧 本地调试

1. 克隆本仓库到本地
1. Chrome / Edge 在扩展管理页开启 `开发者模式`，加载 `chrome` 或 `edge` 目录
1. Firefox 在 `about:debugging#/runtime/this-firefox` 中临时载入 `firefox/manifest.json`
1. 修改对应浏览器目录下的 `locals.js` 后，在扩展管理页点击刷新按钮即可生效

发版时在更新下方「更新日志」后执行以下命令，把内容同步到官网 `index.html` 并自检：

```bash
node script/build-changelog.js
node script/test-update-entry.js
```

官网更新日志板块由 README 生成，请勿直接编辑 `index.html` 中 `<!-- CHANGELOG:START -->` 与 `<!-- CHANGELOG:END -->` 之间的内容。

## 词库维护工具（开发者）

在设置页开启“记录界面漏译”，浏览相关页面后导出清单；以下命令只处理本机词库和明确提供的样本，不自动访问用户页面：

```bash
node script/locale-maintenance.js check
node script/locale-maintenance.js check --strict
node script/locale-maintenance.js harvest /path/to/github-chinese-ui-misses.json
node script/locale-maintenance.js coverage /path/to/github-chinese-ui-misses.json
```

`check` 校验三端一致性、词条和规则格式，并报告同块静态词条、同页面正则的冲突；`--strict` 将冲突提示视为失败。`harvest` 去重并过滤导出样本，`coverage` 检查这些历史漏译样本在当前内置词库中的覆盖情况，不代表整个 GitHub 的覆盖率，也不计入个人自定义词条。恢复备份不会自动授予翻译接口的域名访问权限；首次使用请到“翻译接口”确认设置。

## 🔄 更新日志

### v3.1.6 (2026-12-05)

1. 修复 DeepSeek 及系统深色/跟随系统主题下 AI 速读胶囊白屏、React 重挂载导致按钮卡死及讨论区/协作润色深色样式适配问题。
1. 同步上游 `maboloshi/github-chinese` 最新 7 项词库与路由修复（含企业账单、导航栏与仓库设置等页面，覆盖 289 个页面规则）。
1. 全面加固翻译引擎与安全边界：支持页面切换即时取消在途翻译、HTTP 429 退避重试、推理模型思考标签与多模态字段过滤、火山方舟与 Kimi 国内站兼容、代理请求体积/凭据/来源校验、本地缓存 O(N) 体积裁剪与 HTML/SVG 净化加固。
1. 修复 Primer 左侧抽屉/头像等非搜索弹层（`header.AppHeader` 及 `[role="dialog"]`）未翻译及首屏/软导航防抖重扫导致翻译变慢的问题。
1. 优化设置页、词库维护与弹窗体验：合并“恢复默认值 → 测试连通性 → 保存设置”底部操作栏并明确先测试后保存状态提示；支持深色模式与无障碍键盘导航、跨服务商切换自动清空旧 API Key、未保存草稿防覆盖、导出词条不泄露排除路径、大词库分页搜索与全局事件监听去重防泄漏。
1. Chrome、Edge、Firefox 三端同步更新

### v3.1.5 (2026-11-24)

1. 新增“优先显示仓库已有中文 README”（默认开启）：自动识别仓库中文 README 并在安全净化后展示，完整保留中文目录锚点，支持一键切换英文原文或改用 API 翻译
1. 新增“词库与维护”面板及弹窗快捷排除：支持按页面范围管理/导入导出自定义精确词条、排除指定页面或路径、可选本地界面漏译记录与导出，以及配置备份与恢复（默认不含 API Key，变更接口域名自动清空旧密钥）
1. 内置并默认选用哔哩哔哩翻译（Bilibili Index-Translate 免费免 Key 服务，默认本地桥接 `http://127.0.0.1:8080/v1`，提供免安装 Python 的 Win `.exe` / macOS `.app` 一键托盘代理，支持可选 API Key、协作润色、AI 速读与自定义端口保留），适配异常响应、瞬态 502/503/504 重试与本地代理断连提示，修复设置页保存前“测试连通性”被拦截及接口地址含空白字符的问题；精简冗余顶层主机权限并强化后台代理来源与域名校验
1. 全面加固 README、AI 速读胶囊（TL;DR）、Issue/PR/Release 讨论区翻译与开源协作润色助手：修复品牌/技术栈/架构标签误判重翻、渐进式翻译并发控制与 Token 统计、Monorepo 子目录缓存隔离、跨仓库软导航状态残留及行内编辑失效问题
1. 补强 React 顶部全局导航防重入与自定义词条写入保护，修复多处内置词库正则遮蔽与未锚定误译（PR、Release、Forks、Gist、Marketplace、Codespaces 等）及页面路由边界识别
1. Chrome、Edge、Firefox 三端同步更新

### v3.1.4 (2026-11-17)

1. 修复下拉菜单、列表框和对话框等弹层动态更新后的文案漏译，同时保护顶部搜索框输入和查询回显
1. 补充新版议题/拉取请求详情、评论编辑器、工件操作及新版首页词条
1. 完善精细化个人访问令牌权限预览翻译，支持动态权限更新和较长权限说明
1. Chrome、Edge、Firefox 三端同步更新

### v3.1.3 (2026-11-07)

1. 修复相对时间规则将 `a second monitor` 等普通文本误译为时间的问题
1. 保留 Less 样式表语言名称，避免被翻译成“更少”
1. 补充未登录首页的工作流、导航和开发者社区词条
1. 补齐仓库项目空状态及拉取请求搜索说明的拆分文本词条
1. 修复仓库拉取请求侧栏中的筛选项漏译
1. Chrome、Edge、Firefox 三端同步更新，并保持顶部搜索框翻译和展开效果不变

### v3.1.2 (2026-10-29)

1. 修复 README 表格中的 PowerToys、Cursor 等产品/工具链接被误判为未翻译的问题
1. 完善品牌名、页面标题和技术字段的原文保护，减少无意义重试和 Token 消耗
1. Chrome、Edge、Firefox 三端同步更新

### v3.1.1 (2026-10-29)

1. 修复 README 参数说明中的 `slug`、`tags`、`title`、`content` 等技术字段被误判为未翻译的问题
1. 完成 VS Code、React、Kubernetes、PyTorch 等大型英文仓库的实际 README 翻译验证
1. Chrome、Edge、Firefox 三端同步更新，并保持代码块、命令、路径和技术标识的原文保护

### v3.1.0 (2026-10-29)

1. 修复 README 翻译初始化时序问题，确保配置读取完成后仍能触发 README 翻译
1. 修复仓库页面类型短暂识别异常导致 README 翻译被跳过的问题
1. 排除 GitHub 自动注入的代码复制按钮、命令、路径和技术标识，避免 README 被误判为“部分完成”
1. 修复 GitHub README 外层容器 class 被误当成跳过区域，导致 README 任务数为 0 的问题
1. 完善部分缓存恢复和失败节点补翻逻辑，刷新页面时只处理真正未翻译内容
1. Chrome、Edge、Firefox 三端同步更新，并保持顶部搜索框翻译、展开效果和输入保护不变

### v3.0.2 (2026-10-29)

1. 修复 README 中 GitHub 自动注入的代码复制按钮文本被误计为未翻译节点的问题
1. 增加常见命令、路径和技术内容识别，避免命令块导致 README 显示“部分完成”
1. Chrome、Edge、Firefox 三端同步更新并保持顶部搜索框翻译、展开效果和输入保护不变

### v3.0.1 (2026-10-29)

1. 修复 README、Issue、Pull Request 和 Release 部分翻译结果未写入缓存的问题，刷新页面时只重新请求失败或未翻译节点，避免重复消耗 Tokens
1. 完善部分缓存命中与补翻逻辑，翻译完成后自动升级为完整缓存
1. Chrome、Edge、Firefox 三端同步更新，并保持顶部搜索框翻译、展开效果和输入保护不变

### v3.0.0 (2026-10-22)

1. 全新推出开源协作润色助手：内置 Bug 反馈、功能建议、讨论回复与通用润色 4 种专业技术场景，支持双栏中英对照预览与代码块精准保留，全面适配新建 Issue 表单、新建 PR（`/compare`、`/pull/new`）及评论框
1. 新增仓库首页 AI 项目速读胶囊 (TL;DR)：在 README 顶部一键秒级提炼核心定位与技术选型考量，支持本地长效缓存与自适应折叠，统一刷新与关闭图标交互
1. Discussions 讨论区全面纳入双语翻译：深度适配 GitHub Discussions 主帖及全部互动楼层，支持原文、译文与双语对照三种视图无缝切换
1. Primer 暗黑模式深度视觉对齐：全面优化双语对照在深色模式下的对比度、引用线与分割线布局，提升夜间浏览阅读体验
1. 底层性能与稳定性全面加固：引入 Turbo 软导航防重入保护与 DOM 脱落熔断机制，实现 Storage 批量微防抖消除多标签页闪烁，修复节点遍历冗余
1. Chrome、Edge、Firefox 三端同步升级至 v3.0.0 正式版，统一多端清单配置与本地化文档

### v2.6.0 (2026-10-21)

1. 优化 README 与 About 的批量翻译流程，合并重复文本、减少无效重试并提升整体翻译速度
1. 修复 About 翻译与 README 翻译记录、缓存相互依赖的问题，支持 About 独立缓存与命中记录
1. 优化混合中文、技术名词和产品标识的完成判断，避免已处理内容被误判为部分完成并重复调用接口
1. 改进仓库缓存指纹与旧缓存迁移，页面刷新和 GitHub 动态重渲染后优先复用本地翻译结果
1. Chrome、Edge、Firefox 三端同步更新设置页文案、翻译记录来源和缓存状态展示
1. 保持顶部搜索框翻译、展开效果和输入保护不变

### v2.5.9 (2026-10-21)

1. 优化 DeepL 与 Google Cloud Translation 请求格式，改用官方 JSON 请求，提升接口兼容性
1. 优化 Azure Translator 配置，支持单服务 Global 资源省略 Region，并按资源类型发送认证请求头
1. 同步 Chrome、Edge、Firefox 三端接口实现、设置提示和版本号，保持 README、About 及顶部搜索框翻译行为不变
1. 跟进上游近期词条与 Issues 反馈，补充仓库文件导航、更多操作菜单、Dashboard 教育入口、Actions 工作流和议题拖拽等新版文案
1. 针对仓库页 Turbo hydration 文本变更启用字符数据监听，并新增回归校验；不改变顶部搜索框翻译、展开和输入保护

### v2.5.8 (2026-10-20)

1. 修复 Turbo 软导航后仓库首页因临时 analytics 元数据缺失而整页跳过翻译的问题，增加仓库元数据与 URL 结构兜底
1. 修复新版 GitHub 仓库侧栏 About 描述选择器，设置页明确说明与 README 共用翻译开关和接口
1. 补齐 Dashboard 预览菜单的 `Try the new dashboard` 与 `Switch to classic dashboard` 词条
1. 保留顶部搜索框翻译、展开保护和 `Tokens` 术语，三端同步并重新生成插件包

### v2.5.7 (2026-10-20)

1. 合并上游 PR #808，补充组织自定义属性、议题字段、Copilot 代码审查、编程智能体、互联网访问和运行器设置页面的路由与词条
1. 选择性同步上游 PR #668 的审查术语、登录验证、订单与未决状态词条优化
1. 保留顶部搜索框翻译、展开保护和 `Tokens` 术语，Chrome、Edge、Firefox 三端同步并重新生成插件包

### v2.5.6 (2026-10-09)

1. 合并上游 PR #801 的 Copilot 聊天输入框修复，补充完整 aria-label 词条并兼容顶部导航忽略树下的动态 textarea
1. 保留 textarea 用户输入内容不翻译，并继续保护顶部搜索框的翻译、展开和搜索组件行为
1. Chrome、Edge、Firefox 三端同步版本与实现，补充 PR #801 回归校验

### v2.5.5 (2026-09-28)

1. 精选合并上游 PR #800 的新增词条，覆盖 Copilot 应用、AI 用量、拉取请求收件箱、登录验证、通知筛选和组织账单提示
1. 保留既有顶部搜索框翻译、输入保护和展开行为；未直接合并 PR 中删除或改写旧词条的部分
1. Chrome、Edge、Firefox 三端同步版本并重新生成发布压缩包

### v2.5.4 (2026-09-14)

1. 合并上游历史导航修复，浏览器前进后退和 Turbo 页面恢复后重新翻译当前内容
1. 补充 Dashboard Copilot 搜索框 `aria-label` 翻译，并保留输入内容与顶部搜索框保护
1. Chrome、Edge、Firefox 三端同步版本并重新生成发布压缩包

### v2.5.3 (2026-09-04)

1. 同步上游 Dashboard 新手帮助、Copilot 聊天命令和推荐内容词条
1. 保留顶部搜索框专用翻译与展开保护，补充搜索组件回归校验
1. Chrome、Edge、Firefox 三端同步版本并重新生成发布压缩包

### v2.5.2 (2026-09-02)

1. 同步上游 Copilot 用量、复刻错误和仓库安全设置相关词条
1. 三端同步版本并重新生成发布压缩包

### v2.5.1 (2026-08-28)

1. 修复编辑区域保护规则误跳过 `input/textarea`，确保顶部搜索框占位符翻译与展开行为不受影响
1. 三端同步版本并重新生成发布压缩包

### v2.5.0 (2026-08-28)

1. Chrome、Edge、Firefox 三端插件版本同步至 `2.5.0`
1. 同步上游编辑区域保护、双因素认证截止日期和 PR 提交消息误翻译修复
1. 补充通知页 `Filter by…` 词条，并新增对应回归测试
1. 重新打包 Chrome、Edge、Firefox 三端发布压缩包

### v2.4.9 (2026-08-19)

1. Chrome、Edge、Firefox 三端插件版本同步至 `2.4.9`
1. 修复更新提示横幅的关闭按钮点击无响应：横幅样式中的 `display: flex` 会覆盖浏览器默认的 `[hidden]` 规则，导致没有更新记录时横幅仍常驻显示，且关闭事件未绑定
1. 移除弹窗底部的「官网 · 更新日志」按钮，官网入口保留在更新提示横幅与插件主页链接中
1. 重新打包 Chrome、Edge、Firefox 三端发布压缩包

### v2.4.8 (2026-08-17)

1. Chrome、Edge、Firefox 三端插件版本同步至 `2.4.8`
1. 同步上游一个月内新增的 122 条词条，覆盖拉取请求仪表板自定义版块、组织成员权限与应用访问请求、Copilot AI 额度、议题反馈弹窗等
1. 新增组织云沙盒设置页翻译，并补上 `orgs/settings/sandboxes` 页面匹配规则
1. 新增全局免翻区域：`.highlight` 语法高亮代码块、`.notranslate` 与 `[translate="no"]` 显式标记、`contenteditable` 可编辑区
1. 修复文本域内用户正在输入的内容被翻译的问题，同时保留输入框占位符与按钮文案翻译
1. 改进时间元素处理：移除 `on` 后不再残留多余空格，并避免赋值时抹掉同级节点
1. 新增顶栏搜索框占位文案翻译，混排在文字中的 `<kbd>` 按键不再被拆碎
1. 插件主页地址更正为官网，新增官网入口与版本更新提示
1. 重新打包 Chrome、Edge、Firefox 三端发布压缩包

### v2.4.7 (2026-08-13)

1. Chrome、Edge、Firefox 三端插件版本同步至 `2.4.7`
1. 补齐 Copilot 套内/超套用量、仓库复刻与标星列表、Issues 侧栏与子议题等界面词条
1. 补充仓库页 `Star` / `Unstar` 动态文案正则翻译
1. 重新打包 Chrome、Edge、Firefox 三端发布压缩包

### v2.4.6 (2026-07-31)

1. Chrome、Edge、Firefox 三端插件版本同步至 `2.4.6`
1. 支持仓库侧栏 About 描述的 AI 内容翻译，并适配新版 README DOM 选择器
1. 增强 OpenAI 兼容接口返回解析，避免 `[object Object]` 污染译文与缓存
1. 改进 README 渐进翻译的补翻重试、DOM 变更守卫，以及后台消息通道瞬时失败重试
1. 重新打包 Chrome、Edge、Firefox 三端发布压缩包

### v2.4.3 (2026-07-22)

1. Chrome、Edge、Firefox 三端插件版本同步至 `2.4.3`
1. 修复 Turbo 软导航（返回 / 切页）后仓库顶栏等界面漏译，需硬刷新才完整翻译的问题
1. 重新打包 Chrome、Edge、Firefox 三端发布压缩包

### v2.4.2 (2026-07-22)

1. Chrome、Edge、Firefox 三端插件版本同步至 `2.4.2`
1. 补齐仓库设置（常规、规则集、Actions、OIDC、Copilot 云端智能体）、确认访问、Projects、Agents、Issues 等页面词条
1. 校正规则集升级提示、Actions 白名单横幅、OIDC 主题声明、MCP 拆句等翻译语义
1. 重新打包 Chrome、Edge、Firefox 三端发布压缩包

### v2.4.1 (2026-07-16)

1. Chrome、Edge、Firefox 三端插件版本同步至 `2.4.1`
1. 补齐 GitHub Sponsors 仪表板个人资料上线、赞助按钮、推广、嵌入与完成状态词条
1. 修复 Sponsors 操作按钮动态 `Sponsor @用户名` 无障碍标签翻译
1. 重新打包 Chrome、Edge、Firefox 三端发布压缩包

### v2.4.0 (2026-07-10)

1. Chrome、Edge、Firefox 三端插件版本同步至 `2.4.0`
1. 补充 GitHub Sponsors 仪表板、账单与 Copilot 用量页面的本地化词条
1. 按页面功能语义修正成就、排序、设置开关、拉取请求和 Sponsors 操作文本
1. 重新打包 Chrome、Edge、Firefox 三端发布压缩包

### v2.3.5 (2026-07-06)

1. Chrome、Edge、Firefox 三端插件版本同步至 `2.3.5`
1. 补充 GitHub Sponsors 账户页、注册页、身份确认和账单信息表单相关词条
1. 新增 `settings/credentials` 凭据设置页翻译，覆盖访问令牌、OAuth 应用、GitHub Apps 和 SSH 密钥条目
1. 补齐新版全局搜索 `aria-label`、设置导航和数量统计文本翻译
1. 重新打包 Chrome、Edge、Firefox 三端发布压缩包

### v2.3.4 (2026-06-28)

1. Chrome、Edge、Firefox 三端插件版本同步至 `2.3.4`
1. 修复 GitHub 新版快速搜索弹窗展开后 `Recent`、`Repositories`、`Suggestions`、`Jump to` 等内容漏译
1. 优化左上角菜单与右上角头像菜单的 React Portal 弹窗翻译速度，减少展开后的英文闪现
1. 补充快速搜索、搜索建议与 Copilot 入口相关词条
1. 重新打包 Chrome、Edge、Firefox 三端发布压缩包

### v2.3.3 (2026-06-23)

1. Chrome、Edge、Firefox 三端插件版本同步至 `2.3.3`
1. 手动同步上游 React 全局导航、搜索弹层与 Primer Portal 弹层兼容修复，减少新版 GitHub 顶栏漏译和交互异常
1. 同步上游导航标签、组织被标记提示及 `Pricing`、`Healthcare`、`Nonprofits` 等词条修正
1. 修复 Firefox 第三方 API 翻译接口授权流程，点击“测试连通性”可正常触发域名授权弹窗
1. 重新打包 Chrome、Edge、Firefox 三端发布压缩包

### v2.3.1 (2026-06-14)

1. Chrome、Edge、Firefox 三端插件版本同步至 `2.3.1`
1. 适配 GitHub 最新 React 全局导航，等待组件 hydration 完成后再翻译
1. 修复开启插件后点击右上角搜索按钮无法打开搜索弹层的问题
1. 保留新版搜索按钮中文翻译，并避免破坏 GitHub 原生交互

### v2.3.0 (2026-06-05)

1. Chrome、Edge、Firefox 三端插件版本同步至 `2.3.0`
1. README 完整说明内容翻译能力，明确翻译接口同时用于 README、Issue、Pull Request 和 Release 正文翻译
1. 设置页标题与提示文案改为“内容翻译设置 / 翻译接口”，避免误解为仅支持 README 或 AI 翻译
1. 连通性测试请求文本改为中文，三端设置脚本保持一致

### v2.2.5 (2026-06-05)

1. 新增 Edge 插件目录，可通过 `edge/` 在 Edge 开发者模式加载
1. 新增 Firefox 插件目录，适配 Firefox 扩展后台脚本与 Gecko 配置
1. 更新插件图标资源与弹窗入口文件
1. 补充后台代理请求脚本，支持扩展内可选翻译接口请求
1. 同步 Chrome manifest 版本至 `2.2.5`，并更新版本检查脚本
1. 更新设置页和 README 文案，明确翻译接口同时服务 README、Issue、Pull Request 和 Release 正文翻译

### v2.2.4 (2026-05-26)

1. 新增 Issue / Pull Request / Release 正文翻译，可手动翻译正文与单条评论
1. 支持原文、译文、双语三种视图切换
1. 复用 README 翻译的分段渐进翻译、缓存复用与翻译记录能力
1. 翻译记录新增来源标签，区分 README、Issue、Pull Request 与 Release
1. 优化翻译按钮位置与 GitHub 绿色按钮样式
1. 修复插件上下文失效时的错误提示与重试状态

### v2.2.3 (2026-05-26)

1. 同步上游词条并补回 Chrome 插件本地补充词条
1. 清理重复翻译词条，减少词库冗余
1. 优化内容翻译设置页结构与交互文案
1. 改进翻译记录、缓存与高级功能开关的设置体验

### v2.2.2 (2026-05-26)

1. README 翻译支持多厂商翻译接口
1. 新增 OpenAI 兼容接口配置，支持自定义 API 地址与模型
1. 增加 DeepL、Google、Azure、Qwen-MT 等翻译服务配置入口
1. 优化 API 权限申请与连通性配置流程

### v2.2.1 (2026-05-05)

1. 同步 Chrome 插件上游词条
1. 增加页面文本翻译缓存，减少重复匹配与替换开销
1. 更新版本号并修正弹窗版本测试

### v2.2.0 (2026-04-07)

1. 同步上游新增词条（约 25 条）
1. 修正多处翻译一致性
1. 新增 Copilot 学生帐户、模型原生搜索、新版 PR 仪表板等词条
1. 修复 tooltip 悬浮翻译缺失

### v2.1.2 (2026-04-02)

1. 翻译 copilot/agents 试用按钮与能力链接
1. 修复 agents 页面分段漏翻与 trial 混排

### v2.0.0 (2026-03-11)

1. Chrome 扩展首个正式版本发布
1. 收敛主机权限并改为 API 域名按需授权
1. 完善 README 翻译体验并固定简体中文

<div align="right">

[![][back-to-top]](#readme-top)

</div>

## 📖 开源说明

本扩展为社区项目，非 GitHub 官方产品。

词条基于 [maboloshi/github-chinese](https://github.com/maboloshi/github-chinese) 项目，该项目由 [52cik](https://github.com/52cik) 创建，[maboloshi](https://github.com/maboloshi) 等社区成员持续维护，以 GPL-3.0 许可证开源。

如果你希望继续修改或完善，欢迎通过以下方式参与：

1. 直接向本仓库提交 PR，我们会基于变更内容进行 review 与合并
1. Fork 本仓库后继续开发，并将你的修改版本以开源仓库形式发布

请在二次发布时遵循本仓库许可证（GPL-3.0），并保留来源说明，方便社区持续协作与追溯。

<div align="right">

[![][back-to-top]](#readme-top)

</div>


<!-- LINK GROUP -->

[back-to-top]: https://img.shields.io/badge/-BACK_TO_TOP-151515?style=flat-square
[github-project-link]: https://github.com/MaydayV/github-chinese "GitHub 中文汉化翻译插件"
[github-issues-link]: https://github.com/MaydayV/github-chinese/issues "议题"
[github-issues-shield]: https://img.shields.io/github/issues/MaydayV/github-chinese?style=flat-square&logo=github&label=Issue
[github-stars-link]: https://github.com/MaydayV/github-chinese/stargazers "星标"
[github-stars-shield]: https://img.shields.io/github/stars/MaydayV/github-chinese?style=flat-square&logo=github&label=Star
[github-forks-link]: https://github.com/MaydayV/github-chinese/network "复刻"
[github-forks-shield]: https://img.shields.io/github/forks/MaydayV/github-chinese?style=flat-square&logo=github&label=Fork
[github-license-link]: https://opensource.org/licenses/GPL-3.0  "许可证"
[github-license-shield]: https://img.shields.io/github/license/MaydayV/github-chinese?style=flat-square&logo=github&label=License
