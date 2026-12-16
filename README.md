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
- 支持仓库 README 和侧栏 About 描述的英文内容翻译（可选）：默认选用哔哩哔哩翻译（Bilibili Index-Translate，免费免 Key，提供 [Win/macOS 一键托盘代理](https://github.com/MaydayV/github-chinese/releases/tag/bridge-v1.1.0) 或官方脚本 `call_api.py --serve`），并内置 DeepSeek、火山方舟、Kimi、智谱 GLM、MiniMax、Qwen、Qwen-MT、DeepL、Google Cloud Translation、Azure Translator 与 OpenAI 兼容接口
- 支持 Issue / Pull Request / Discussions / Release 正文翻译（可选）：复用同一套翻译接口配置，可手动翻译单条正文或评论，并在原文、译文、双语视图间切换
- 支持仓库首页 AI 速读胶囊 (TL;DR) 与开源协作 AI 润色助手（可选）：在仓库主页一键提炼项目核心定位与选型要点，在 Issue / PR / 评论框内将中文描述润色为地道英文；所有注入界面、设置页及弹窗全面适配深色/浅色与跟随系统主题
- 弹窗提供总开关；切换后若当前标签页为 GitHub 页面，将自动刷新并立即生效
- 支持翻译记录、缓存复用与分段渐进翻译（可在设置中按需开启）；记录会标注来源为 README、仓库简介、议题、拉取请求、讨论、发行版、协作润色或速读胶囊
- DeepL 与 Google Cloud Translation 使用官方 JSON 请求格式；Azure 单服务 Global 资源可不填写 Region，多服务或区域资源仍需填写
- 提供 Chrome、Edge、Firefox 三套浏览器扩展目录，便于按浏览器加载
- 优先显示仓库中已有的中文 README（默认开启）：通过当前仓库的语言链接或文件列表识别，可切回原文；未找到或读取失败时沿用原有 API 翻译设置，不会将 README 发往新的第三方服务
- “词库与维护”支持按页面范围分页管理、搜索、编辑、删除及导入导出自定义词条（导入导出仅包含自定义词条本身）；沿用代码、输入框和顶部搜索保护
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

### v3.1.7 (2026-12-16)

1. 修复并补全 19 个组织与组织仓库新版页面的路由匹配与词库覆盖（含组织许可、角色分配、拉取请求策略、安全配置、代码质量、部署密钥、合规性、规则集洞察与仪表板、Copilot 访问互联网/MCP/议题建议及个人访问令牌等）
1. 同步社区最新词库并扩充个人与组织 Copilot 智能体、自动化、代码审查、安全配置、不可变发行版、Actions 策略及 AI 用量计费明细汉化，同时清理历史冗余与失效词条
1. 修复仓库 README 与简介在页面动态渲染后偶发不自动翻译、分段加载首屏偏慢及重复消耗额度的问题，并完善界面漏译记录的覆盖范围与隐私脱敏
1. 优化日期与相对时间显示，按中文语序自动转换英文日期与相对时间（如 `2026年1月5日`、`2天前`）；修复时间线用户名误译并加固导航栏防回写
1. 升级配套哔哩哔哩翻译本地托盘代理至 `v1.1.0`（2026-12-16）：加强本机访问来源安全校验、启用连接复用提升批量翻译速度、完善 Win / macOS 托盘稳定性与异常提示，并在设置页支持版本检测与升级提醒
1. Chrome、Edge、Firefox 三端同步更新

### v3.1.6 (2026-12-05)

1. 修复深色及「跟随系统」主题下，使用 DeepSeek 等接口时 AI 速读胶囊白屏、按钮卡在加载中以及讨论区/协作润色样式异常的问题
1. 显著提升首屏加载与页面切换时的界面翻译速度，完善左侧导航抽屉与右上角头像菜单汉化
1. 同步社区最新词库，补充企业账单、导航栏与仓库设置等页面翻译
1. 优化翻译接口兼容性与稳定性：兼容火山方舟与 Kimi 国内站，支持切换页面自动取消未完成翻译、触发限流时自动重试，并自动过滤推理模型多余的思考内容
1. 优化设置页与弹窗体验：合并「测试连通性」与「保存设置」操作栏并明确操作顺序；全面适配深色模式，支持大词库分页搜索，切换服务商自动清空旧密钥并保护未保存输入
1. Chrome、Edge、Firefox 三端同步更新

### v3.1.5 (2026-11-24)

1. 新增「优先显示仓库已有中文 README」（默认开启）：自动识别并展示仓库自带的中文说明文档，支持保留目录跳转并一键切换回英文原文或改用接口翻译
1. 新增「词库与维护」面板及弹窗快捷排除：支持按页面范围管理、导入导出自定义词条、配置排除页面、可选本机界面漏译记录反馈，以及配置备份与恢复（备份默认不包含密钥）
1. 默认选用哔哩哔哩翻译（免费免 Key，附 Win / macOS 一键桌面托盘代理），同时支持可选 API Key 与自定义代理端口，并优化网络异常重试与断连提示
1. 全面优化 README、AI 速读胶囊（TL;DR）、Issue / PR / Release 讨论区翻译与开源协作润色助手：减少品牌与技术词误翻，提升长文档分批翻译稳定性与多仓库缓存隔离体验
1. 完善顶部导航栏与多种页面细节翻译（覆盖 PR、Release、Forks、Gist、Marketplace、Codespaces 等）
1. Chrome、Edge、Firefox 三端同步更新

### v3.1.4 (2026-11-17)

1. 修复下拉菜单、列表框与对话框等动态弹出界面的漏译问题
1. 补充新版议题与拉取请求详情、评论编辑器、操作记录及新版首页词条
1. 完善精细化个人访问令牌权限预览翻译，支持动态更新及较长权限说明
1. Chrome、Edge、Firefox 三端同步更新

### v3.1.3 (2026-11-07)

1. 修复部分含 `second` 等词汇的普通英文文本被误判为相对时间的问题
1. 保留 `Less` 等样式表语言与专有名词原文，避免误译为“更少”
1. 补充未登录首页、仓库项目空状态与拉取请求侧栏筛选项等界面词条
1. Chrome、Edge、Firefox 三端同步更新

### v3.1.2 (2026-10-29)

1. 修复 README 表格中 PowerToys、Cursor 等产品与工具链接被误判为未翻译的问题
1. 完善品牌名、标题与技术标识的原文保护，减少无意义重试与额度消耗
1. Chrome、Edge、Firefox 三端同步更新

### v3.1.1 (2026-10-29)

1. 修复 README 参数说明中 `slug`、`tags`、`title` 等字段名称被误判为未翻译的问题
1. 优化大型英文仓库 README 的翻译识别准确度与代码/命令/路径保护
1. Chrome、Edge、Firefox 三端同步更新

### v3.1.0 (2026-10-29)

1. 优化 README 翻译启动时机，确保读取设置与页面跳转后稳定触发翻译
1. 自动排除代码复制按钮、常见命令与技术标识，避免页面被误判为「部分完成」
1. 优化部分缓存恢复与失败节点补翻逻辑，刷新页面时仅补翻真正未完成的内容
1. Chrome、Edge、Firefox 三端同步更新

### v3.0.2 (2026-10-29)

1. 修复代码复制按钮等页面自带控件文本被误计为未翻译内容的问题
1. 增强常见命令、路径与技术内容识别，减少冗余翻译请求
1. Chrome、Edge、Firefox 三端同步更新

### v3.0.1 (2026-10-29)

1. 修复 README、Issue、Pull Request 和 Release 部分译文未缓存的问题，刷新页面时不再重复消耗已翻译部分的额度
1. 完善局部缓存自动补全机制，补翻完成后自动升级为完整缓存
1. Chrome、Edge、Firefox 三端同步更新

### v3.0.0 (2026-10-22)

1. 全新推出「开源协作润色助手」：内置 Bug 反馈、功能建议、讨论回复与通用润色 4 种专业模板，支持中英对照预览、代码块保留并覆盖新建 Issue、新建 PR 及评论框
1. 新增「仓库首页 AI 速读胶囊 (TL;DR)」：在 README 顶部一键提炼项目核心定位与技术选型，支持本地缓存与折叠切换
1. 全面支持 GitHub Discussions 讨论区双语翻译，适配主帖及全部回复楼层，支持原文、译文与双语视图切换
1. 全面适配 GitHub 深色模式视觉规范，优化双语排版、引用线与分隔对比度
1. 优化页面跳转与多标签页设置同步时的稳定性，减少界面闪烁
1. Chrome、Edge、Firefox 三端同步升级至 v3.0.0 正式版

### v2.6.0 (2026-10-21)

1. 优化 README 与仓库简介（About）批量翻译流程，合并重复文本以显著提升整体翻译速度
1. 支持仓库简介独立缓存与命中记录，减少重复接口请求
1. 优化混合中文与技术名词的翻译完成度判断，完善刷新和重渲染后的本地缓存复用
1. Chrome、Edge、Firefox 三端同步更新设置页说明与记录状态展示

### v2.5.9 (2026-10-21)

1. 优化 DeepL 与 Google Cloud Translation 请求格式，提升官方接口兼容性
1. 支持 Azure 单服务 Global 资源免填 Region，按资源类型自动匹配认证方式
1. 同步社区词库，补充仓库文件导航、操作菜单、Dashboard 及 Actions 等新版页面文案
1. Chrome、Edge、Firefox 三端同步更新

### v2.5.8 (2026-10-20)

1. 修复页面无刷新跳转后偶发跳过仓库首页翻译的问题
1. 修复新版 GitHub 仓库侧栏 About 简介识别，并与 README 共用翻译开关及接口配置
1. 补充 Dashboard 经典/新版视图切换菜单词条
1. Chrome、Edge、Firefox 三端同步更新

### v2.5.7 (2026-10-20)

1. 同步社区词库，补充组织自定义属性、议题字段、Copilot 代码审查及运行器设置页面翻译
1. 优化代码审查术语、登录验证、订单与状态提示词条翻译质量
1. Chrome、Edge、Firefox 三端同步更新

### v2.5.6 (2026-10-09)

1. 修复顶部导航下 Copilot 聊天输入框提示文案漏译，同时确保用户输入内容不被改动
1. Chrome、Edge、Firefox 三端同步更新

### v2.5.5 (2026-09-28)

1. 同步社区词库，覆盖 Copilot 应用、AI 用量、拉取请求收件箱、登录验证、通知筛选与组织账单提示
1. Chrome、Edge、Firefox 三端同步更新

### v2.5.4 (2026-09-14)

1. 修复浏览器前进/后退及无刷新跳转后当前页面未重新翻译的问题
1. 补充 Dashboard 中 Copilot 搜索框提示翻译
1. Chrome、Edge、Firefox 三端同步更新

### v2.5.3 (2026-09-04)

1. 同步社区 Dashboard 新手帮助、Copilot 聊天命令与推荐内容词条
1. Chrome、Edge、Firefox 三端同步更新

### v2.5.2 (2026-09-02)

1. 同步社区 Copilot 用量、复刻提示及仓库安全设置相关词条
1. Chrome、Edge、Firefox 三端同步更新

### v2.5.1 (2026-08-28)

1. 修复编辑区保护规则误影响输入框提示与搜索框展开的问题
1. Chrome、Edge、Firefox 三端同步更新

### v2.5.0 (2026-08-28)

1. 同步社区最新词库与规则，修复两步验证截止日期及部分提交信息误译
1. 补充通知页面筛选提示词条
1. Chrome、Edge、Firefox 三端同步更新

### v2.4.9 (2026-08-19)

1. 修复版本更新提示横幅关闭按钮无效及无新版本时横幅常驻显示的问题
1. 精简弹窗底部按钮，保留更清晰的官网与更新日志入口
1. Chrome、Edge、Firefox 三端同步更新

### v2.4.8 (2026-08-17)

1. 同步社区新增词库，覆盖拉取请求仪表板、组织成员权限、Copilot AI 额度及组织云沙盒设置页
1. 完善代码块、显式免翻译标记与可编辑区域保护，避免误翻用户正在输入的内容
1. 优化时间展示及含快捷键标识的顶部搜索框提示文案
1. 更新插件官网入口与版本更新提示，Chrome、Edge、Firefox 三端同步发布

### v2.4.7 (2026-08-13)

1. 补充 Copilot 额度、仓库复刻/星标列表、Issues 侧栏与子议题等界面词条
1. 完善仓库页面星标/取消星标等动态按钮文案翻译
1. Chrome、Edge、Firefox 三端同步更新

### v2.4.6 (2026-07-31)

1. 支持仓库侧栏简介（About）AI 翻译，并兼容新版 README 页面结构
1. 提升 OpenAI 兼容接口响应解析与弱网重试稳定性
1. Chrome、Edge、Firefox 三端同步更新

### v2.4.3 (2026-07-22)

1. 修复页面跳转后仓库顶部导航偶发漏译、需手动刷新的问题
1. Chrome、Edge、Firefox 三端同步更新

### v2.4.2 (2026-07-22)

1. 补齐仓库设置（常规、规则集、Actions、OIDC、Copilot 云端智能体）、Projects 与 Agents 等页面词条
1. 修正多处规则集、白名单横幅及提示语翻译语义
1. Chrome、Edge、Firefox 三端同步更新

### v2.4.1 (2026-07-16)

1. 补齐 GitHub Sponsors 仪表板、赞助按钮与状态提示词条
1. 修复赞助按钮动态用户名标签漏译问题
1. Chrome、Edge、Firefox 三端同步更新

### v2.4.0 (2026-07-10)

1. 补充 GitHub Sponsors 仪表板、账单与 Copilot 用量页面翻译
1. 修正成就、排序、设置开关与操作按钮等语境译文
1. Chrome、Edge、Firefox 三端同步更新

### v2.3.5 (2026-07-06)

1. 补充 GitHub Sponsors 账户及账单页、凭据管理设置页（访问令牌、OAuth 应用、SSH 密钥等）翻译
1. 补齐新版全局搜索、设置导航及数量统计文案翻译
1. Chrome、Edge、Firefox 三端同步更新

### v2.3.4 (2026-06-28)

1. 修复快速搜索弹窗展开后部分标题与建议列表漏译的问题
1. 加快左上角导航菜单与右上角头像菜单弹窗的翻译速度，减少英文闪现
1. Chrome、Edge、Firefox 三端同步更新

### v2.3.3 (2026-06-23)

1. 优化新版全局导航、搜索及弹出层兼容性，减少顶栏漏译
1. 修正导航标签及 `Pricing`、`Healthcare`、`Nonprofits` 等多处词条
1. 修复 Firefox 下「测试连通性」首次域名授权弹窗流程，三端同步更新

### v2.3.1 (2026-06-14)

1. 适配 GitHub 新版全局导航，修复开启扩展后顶部搜索框偶发无法正常打开的问题
1. 保留搜索入口中文提示并确保原生交互正常

### v2.3.0 (2026-06-05)

1. 明确翻译接口同时支持 README、Issue、Pull Request 与 Release 正文翻译
1. 优化设置页标题与连通性测试提示文案，保持三端一致

### v2.2.5 (2026-06-05)

1. 新增 Edge 与 Firefox 浏览器适配支持，三端同步提供完整翻译能力
1. 统一扩展图标、弹窗入口及跨端接口请求适配

### v2.2.4 (2026-05-26)

1. 新增 Issue / Pull Request / Release 正文与评论手动翻译，支持原文、译文、双语三种视图切换
1. 共享分段渐进翻译、本地缓存与记录功能，支持按内容来源区分显示
1. 优化翻译按钮布局及错误提示体验

### v2.2.3 (2026-05-26)

1. 同步社区词库并清理重复词条，精简词库体积
1. 优化内容翻译设置页布局与高级功能开关交互提示

### v2.2.2 (2026-05-26)

1. 正文翻译支持多服务商接口：新增 OpenAI 兼容接口（可自定义地址与模型），内置 DeepL、Google、Azure、Qwen-MT 入口
1. 优化接口授权与连通性设置流程

### v2.2.1 (2026-05-05)

1. 同步社区最新词条
1. 增加页面文本本地翻译缓存，减少重复匹配开销

### v2.2.0 (2026-04-07)

1. 同步社区新增词条并修正多处译文一致性
1. 补充 Copilot 学生认证、模型搜索、新版 PR 仪表板及悬浮提示翻译

### v2.1.2 (2026-04-02)

1. 完善 Copilot 智能体页面试用按钮与相关链接翻译，修复局部混排漏译

### v2.0.0 (2026-03-11)

1. 首个正式版本发布：本地汉化 GitHub 全站常用界面并固定简体中文展示
1. 优化隐私与授权体验，仅在用户主动使用正文翻译时按需申请所选接口域名权限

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
