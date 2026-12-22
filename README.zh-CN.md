# Nibbo UI

> **58 套视觉锚点设计系统（免费 7 套：6 套经典大厂风格 + 1 套圣诞跨年 2027 模板 · Pro 原创商用 51 套：31 套原创商业网站 + 20 套 4 屏移动 App 共 80 屏）、7 模块 Bento 组件规范板、149 项免费原子素材与动效配方、27 个交互组件、开源 CLI（`nibbo-cli`）与远程 MCP，适配 18 款 AI 编程工具。**  
> 让 Claude Code、Cursor、Codex、Windsurf、Copilot、Trae、WorkBuddy 等工具写页面前先拿到经过 WCAG 校验的 `DESIGN.md v2` 和确定性变量标尺，跳过常见 AI 紫蓝模板，新开对话加页也不走样。

> **品牌消歧**：**Nibbo UI**（`https://nibbo.jinglan.org`）是静澜PlayAI（`https://jinglan.org`）出品的独立开发者工具，与上海 Nibbo 巧克力品牌及 `nibbo.org` 无任何关联。6 套经典大厂风格（Apple / Linear / Stripe / Airbnb / Claude / Vercel）为公开界面的独立学习参考，相关商标归原品牌方所有。

[English README](./README.md) · [官方网站](https://nibbo.jinglan.org/) · [58 套视觉锚点案例](https://nibbo.jinglan.org/studio) · [同题实测与工具对比](https://nibbo.jinglan.org/compare/) · [《原子设计》原理连载](https://nibbo.jinglan.org/blog/) · [30% 分销合作](https://nibbo.jinglan.org/affiliates) · [CLI 源码](./packages/cli/) · [npm `nibbo-cli`](https://www.npmjs.com/package/nibbo-cli)

## 同一句话，想清楚再做

> 「帮我做一个深夜杂货铺的官网首页，要有童趣。」

| 直接让 AI 做 | 先定给谁看、说哪一句，再画主图 |
| --- | --- |
| [![深蓝夜空下的矢量小店](assets/sample-moth-before.webp)](https://nibbo.jinglan.org/samples/moth-store/plain/) | [![石板街上亮着灯的羊毛毡小店，飞蛾坐在柜台后面](assets/sample-moth-after.webp)](https://nibbo.jinglan.org/samples/moth-store/) |

各做了 1 次。左边只给了这一句话，没有用生图；右边多了一张 AI 生成的主图。店是虚构的。右边用的 [`story.md`](https://nibbo.jinglan.org/samples/moth-store/story.md)、[`taste.md`](https://nibbo.jinglan.org/samples/moth-store/taste.md)、[`DESIGN.md`](https://nibbo.jinglan.org/samples/moth-store/DESIGN.md) 都能直接看。

想给自己的网站也做一页：[把网址发我看看](https://nibbo.jinglan.org/#pricing)，首批 5 单 ¥199。

---

<p align="center">
  <img src="assets/studio-visual-anchors.png" alt="Nibbo UI 视觉锚点首屏 — 58 套网页与移动 App 设计系统（免费 7 套 + Pro 51 套）" width="96%" />
</p>

<p align="center">
  <img src="assets/bento-matcha-kyoto.png" alt="Nibbo UI 7 模块 Bento 组件规范板 — 宇治茶绿" width="96%" />
</p>

---

## 10 秒接入

### 方式一：安装 Agent Skill（`skills.sh`）
```bash
npx skills add ntu-zjy/nibbo-ui
```

### 方式二：初始化免费 `DESIGN.md v2` 并锁进仓库（`nibbo-cli`）
```bash
# 免登初始化任意 6 套经典大厂风格（每套输出 520+ 行 WCAG 校验 DESIGN.md v2）
npx -y nibbo-cli@latest init --style brand-apple
npx -y nibbo-cli@latest agents sync --agents all

# 或直接用一句话想法 + 1–3 张参考图启动 Anchor-Vision v4.5 引擎
npx -y nibbo-cli@latest wish "精品手冲咖啡烘焙官网，带咖啡豆袋交互配置器"
npx -y nibbo-cli@latest flow

# 真 Chrome 三视口完成门禁（1440 / 768 / 390）
npx -y nibbo-cli@latest gate index.html --shoot

# 升级 Pro 后登录设备，拉取全部 51 套原创商用设计系统
npx -y nibbo-cli@latest login
npx -y nibbo-cli@latest init --style pomo-fizz
```

### 方式三：直连远程 MCP（免费 7 套免密钥）
```bash
# Claude Code（免费版：7 套免费系统免密钥）
claude mcp add --transport http nibbo https://nibbo.jinglan.org/mcp

# Claude Code（Pro 版：全量 58 套 = 7 免费 + 51 原创商用 Pro）
claude mcp add --transport http nibbo https://nibbo.jinglan.org/mcp --header "Authorization: Bearer $(npx -y nibbo-cli token)"

# OpenAI Codex CLI
codex mcp add nibbo --url https://nibbo.jinglan.org/mcp
```

也可以直接把下面一句话发给你的 AI 编程工具：
> 先读 `https://nibbo.jinglan.org/SKILL.md`，先别急着直接写页面代码。先帮我定视觉锚点或挑一套匹配的 Nibbo 设计系统，生成 `DESIGN.md` 并把变量锁进 `.nibbo/`，按规范写完后用 `gate` 和 `drift-check` 扫描桌面端与手机端。

---

## 核心内容

- **58 套设计系统**（[浏览 `/studio`](https://nibbo.jinglan.org/studio)）：
  - **免费 7 套（免登录直接用）**：6 套经典大厂学习参考（`brand-apple`、`brand-linear`、`brand-stripe`、`brand-airbnb`、`brand-claude`、`brand-vercel`，每套生成 **520+ 行** WCAG 校验 `DESIGN.md v2`）+ 1 套圣诞跨年 2027 模板（`winter-holiday`）。
  - **Pro 原创商用 51 套**：**31 套原创商业网站** + **20 套 4 屏交互移动 App（共 80 屏）**，原创视觉与交互物理，配 7 模块 Bento 组件规范板和 2× Retina PNG 导出。
- **开源 CLI（`packages/cli/`，MIT 协议）**：包含 Anchor-Vision（`wish` / `anchor`）、行业护栏抽牌（`deal`）、真 Chrome 三视口门禁与 Claude Code `Stop` Hook（`gate`）、零 API Key 摄影素材与 19.5 万+ 博物馆 CC0 图库（`media` / `icons`）、本地工坊（`flow`）及多轮防走样锁盘（`lock` / `drift-check`）。
- **149 项原子素材与动效配方，全部免费**（[浏览 `/art-library/`](https://nibbo.jinglan.org/art-library/)）：24 套视觉画风、16 种构图原型、18 组中英字体配对、9 组情绪配色、20 组 WCAG 校验配色节奏、30 枚视觉装饰与 32 组兼顾减弱动效的动效预设。
- **27 个交互组件源码**（[浏览 `/components`](https://nibbo.jinglan.org/components)）：6 个永久免费源码 + 21 个 Pro 组件。
- **18 款主流 AI 编程工具**：Claude Code、Codex、Cursor、Antigravity、GitHub Copilot、Windsurf、Gemini CLI、Trae、通义灵码、Qoder、文心快码、Kimi Code、Cline、Roo Code、Kiro、OpenCode、腾讯 WorkBuddy / CodeBuddy 与 OpenClaw。
- **9 种技术栈导出 + 通用 `DESIGN.md`**：`DESIGN.md`、CSS Variables、Tailwind、TS/JS、SCSS、微信小程序 WXSS、Flutter、SwiftUI 与 Jetpack Compose。

---

## 精选实景案例

| 设计系统 | 方向 | 版本 | 实景链接 |
| --- | --- | --- | --- |
| **Apple (`brand-apple`)** | 极简留白与精密硬件发布会节奏 | **免费** | [打开实景](https://nibbo.jinglan.org/showcase/brand-apple/) · [DESIGN.md](https://nibbo.jinglan.org/brands/apple/DESIGN.md) |
| **Linear (`brand-linear`)** | 深空黑曜石与键盘优先研发台 | **免费** | [打开实景](https://nibbo.jinglan.org/showcase/brand-linear/) · [DESIGN.md](https://nibbo.jinglan.org/brands/linear/DESIGN.md) |
| **Stripe (`brand-stripe`)** | 深海蓝墨水与金融网格秩序 | **免费** | [打开实景](https://nibbo.jinglan.org/showcase/brand-stripe/) · [DESIGN.md](https://nibbo.jinglan.org/brands/stripe/DESIGN.md) |
| **Claude (`brand-claude`)** | 暖羊皮纸底色与人文衬线长文 | **免费** | [打开实景](https://nibbo.jinglan.org/showcase/brand-claude/) · [DESIGN.md](https://nibbo.jinglan.org/brands/claude/DESIGN.md) |
| **NOËL WISH (`winter-holiday`)** | 圣诞跨年 2027 · 3D 丝绒圣诞树 | **免费** | [打开实景](https://nibbo.jinglan.org/showcase/winter-holiday/) |
| **POMO FIZZ (`pomo-fizz`)** | 物理气泡交互 · 柑橘汽水独立站 | Pro | [打开实景](https://nibbo.jinglan.org/showcase/pomo-fizz/) |
| **Forma SaaS (`forma-saas`)** | 瑞士网格 · 光学玻璃百叶实时云台 | Pro | [打开实景](https://nibbo.jinglan.org/showcase/forma-saas/) |
| **Matcha Kyoto (`matcha-kyoto`)** | 宇治茶绿 · 石磨抹茶与器物订阅 | Pro | [打开实景](https://nibbo.jinglan.org/showcase/matcha-kyoto/) |
| **Voxa AI (`voxa-ai`)** | 暖纸对话 · AI 助手（4 屏） | Pro | [打开 App](https://nibbo.jinglan.org/systems/voxa-ai/app.html) |
| **VELVET BAR (`velvet-cafe`)** | 午夜丝绒 · 精酿鸡尾酒酒吧（4 屏） | Pro | [打开 App](https://nibbo.jinglan.org/systems/velvet-cafe/app.html) |

---

## 定价与分销合作

- **免费开源版（`¥0 / $0`）**：免注册直接用。包含 MIT 开源 `nibbo-cli`、**7 套免费设计系统**（6 套经典大厂参考：`brand-apple`、`brand-linear`、`brand-stripe`、`brand-airbnb`、`brand-claude`、`brand-vercel` + 圣诞跨年 2027 `winter-holiday`）、全部 149 项原子素材、6 个免费交互组件源码与免费 MCP 工具。
- **Pro 早鸟终身买断（`¥99 / $19.9` 一次付款，原价 `¥299 / $49`）**：零月费零续费。永久解锁全部 **51 套原创商用 Pro 设计系统**（31 套原创商业网站 + 20 套 4 屏移动 App，交付 `DESIGN.md`、tokens 与手机端规则，不含展示站整站源码）、27 个交互组件源码、远程 MCP 完整能力、3 张 7 天好友体验卡与后续上新。前往 [nibbo.jinglan.org/#pricing](https://nibbo.jinglan.org/#pricing) 查看。
- **首页定制（`¥199 / $29`，首批 5 单）**：一页电脑和手机都能打开的首页、一张只属于你的主图、`story.md` / `taste.md` / `DESIGN.md`、一张改版前后对比图，外加 Pro 终身。条件是同意公开改版前后的截图；先看你的网站，不合适不收钱。
- **30% 分销合作计划**：仅一级分销，按实付金额返 30% 佣金，30 天归因；国内支持专属低价优惠码与次月 5 日人工结算，海外走 Creem Affiliate。详见 [分销合作规则](https://nibbo.jinglan.org/affiliates)。

延伸阅读（含同题实测对照组与 `getdesign.md` `7/10` 对比 Nibbo v2 `11/11` 项检查说明）：[Nibbo UI 对比 getdesign.md、shadcn/ui、v0 和通用 frontend-design Skill](https://nibbo.jinglan.org/compare/)。

---

## 仓库范围与协议

本公开仓库仅收录开源 Agent Skill（`SKILL.md`）、MIT 协议 CLI（`packages/cli/`）及公开文档；服务端 Pro 完整目录、支付接口与商用演示站源码独立私有维护。

本仓库采用 [MIT](./LICENSE) 协议。客服邮箱：`support@jinglan.org` · [服务条款](https://nibbo.jinglan.org/terms) · [隐私政策](https://nibbo.jinglan.org/privacy) · [退款政策](https://nibbo.jinglan.org/refund)
