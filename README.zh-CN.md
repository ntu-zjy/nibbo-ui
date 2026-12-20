# Nibbo UI

> **50 套视觉锚点设计系统（30 套商业网站 + 20 套 4 屏交互移动 App）、7 模块 Bento 组件规范板、140 项原子素材与动效配方、27 个交互组件、开源 CLI（`nibbo-cli`）与远程 MCP，适配 18 款 AI 编程工具。**  
> 让 Claude Code、Cursor、Codex、Windsurf、Copilot、Trae、WorkBuddy 等工具开工前先有确定性的视觉底座与变量标尺，告别紫蓝渐变模板味与多页跨对话走样。

> **品牌消歧**：**Nibbo UI**（`https://nibbo.jinglan.org`）是静澜PlayAI（`https://jinglan.org`）出品的独立开发者工具，与上海 Nibbo 巧克力品牌及 `nibbo.org` 无任何关联。

[English README](./README.md) · [官方网站](https://nibbo.jinglan.org/) · [50 套视觉锚点案例](https://nibbo.jinglan.org/studio) · [对比 shadcn/ui 与 v0](https://nibbo.jinglan.org/compare/) · [《原子设计》原理连载](https://nibbo.jinglan.org/blog/) · [npm `nibbo-cli`](https://www.npmjs.com/package/nibbo-cli)

<p align="center">
  <img src="assets/studio-visual-anchors.png" alt="Nibbo UI 视觉锚点首屏 — 50 套网页与移动 App 设计系统" width="96%" />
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

### 方式二：本地可视化挑选并锁进仓库（`nibbo-cli`）
```bash
# 打开本地可视化工坊，试换主色并实时校验 WCAG AA 对比度
npx -y nibbo-cli@latest flow

# 或直接初始化免费模板并同步 18 款 AI 工具规则
npx -y nibbo-cli@latest init --style forma-saas
npx -y nibbo-cli@latest agents sync --agents all

# 真 Chrome 三视口完成门禁（1440 / 768 / 390）
npx -y nibbo-cli@latest gate index.html --shoot
```

### 方式三：直连远程 MCP（免费版免密钥）
```bash
# Claude Code
claude mcp add --transport http nibbo https://nibbo.jinglan.org/mcp

# OpenAI Codex CLI
codex mcp add nibbo --url https://nibbo.jinglan.org/mcp
```

也可以直接把下面一句话发给你的 AI 编程工具：
> 先读 `https://nibbo.jinglan.org/SKILL.md`，别急着直接写页面代码。先帮我挑一套匹配本项目的 Nibbo 设计系统，运行 `nibbo-cli lock` 锁进仓库，再按规范实现页面，最后用 `gate` / `check` 扫描桌面端和手机端。

---

## 核心内容

- **50 套通用设计系统**（[浏览 `/studio`](https://nibbo.jinglan.org/studio)）：30 套商业网站 + 20 套 4 屏交互移动 App。第一层是视觉锚点卡片，鼠标悬停原地切换成真实网页首屏或双机 App 界面，点击展开 **7 模块 Bento 规范板**并支持 2× Retina PNG 导出。
- **140 项原子素材与动效配方**（[浏览 `/art-library/`](https://nibbo.jinglan.org/art-library/)）：24 套视觉画风、16 种构图原型、18 组中英字体配对、20 组 WCAG 校验配色节奏、30 枚视觉装饰与 32 组 GPU 动效预设。
- **27 个交互组件源码**（[浏览 `/components`](https://nibbo.jinglan.org/components)）：6 个永久免费源码 + 21 个 Pro 组件。
- **18 款主流 AI 编程工具**：Claude Code、Codex、Cursor、Antigravity、GitHub Copilot、Windsurf、Gemini CLI、Trae、通义灵码、Qoder、文心快码、Kimi Code、Cline、Roo Code、Kiro、OpenCode、腾讯 WorkBuddy / CodeBuddy 与 OpenClaw。
- **9 种技术栈导出**：CSS Variables、Tailwind、TS/JS、SCSS、微信小程序 WXSS、Flutter、SwiftUI 与 Jetpack Compose。

---

## 精选实景案例

| 设计系统 | 方向 | 版本 | 实景链接 |
| --- | --- | --- | --- |
| **Forma SaaS** | 瑞士网格 · 光学玻璃百叶实时云台 | **免费** | [打开实景](https://nibbo.jinglan.org/showcase/forma-saas/) |
| **Travertine Stay** | 洞石度假 · 地中海日光与直订日历 | **免费** | [打开实景](https://nibbo.jinglan.org/showcase/travertine-stay/) |
| **Clay Craft** | 软陶积木 · 柔和手账与消费工具 | **免费** | [打开实景](https://nibbo.jinglan.org/showcase/clay-craft/) |
| **Matcha Kyoto** | 宇治茶绿 · 石磨抹茶与器物订阅 | Pro | [打开实景](https://nibbo.jinglan.org/showcase/matcha-kyoto/) |
| **MAISON KŌ** | 绯红高定 · 先锋独立时装屋 | Pro | [打开实景](https://nibbo.jinglan.org/showcase/studio-type/) |
| **VOLT GEAR** | 电光酸黄 · 极地 3L 硬壳冲锋衣 | Pro | [打开实景](https://nibbo.jinglan.org/showcase/volt-ride/) |
| **Voxa AI** | 暖纸对话 · AI 助手（4 屏） | **免费** | [打开 App](https://nibbo.jinglan.org/systems/voxa-ai/app.html) |
| **VELVET BAR** | 午夜丝绒 · 精酿鸡尾酒酒吧（4 屏） | Pro | [打开 App](https://nibbo.jinglan.org/systems/velvet-cafe/app.html) |

---

## 定价说明

- **免费开源版（`¥0 / $0`）**：免注册直接用。包含 MIT 开源 `nibbo-cli`、**6 套永久免费通用模板**（3 套商业网站：`forma-saas`、`travertine-stay`、`clay-craft`；3 套移动 App：`voxa-ai`、`tempo-day`、`mori-shop`）、6 个免费交互组件源码与免费 MCP 工具。
- **Pro 早鸟终身买断（`¥99 / $19.9` 一次付款，原价 `¥299 / $49`）**：零月费零续费。永久解锁全部 50 套设计系统、140 项原子素材、27 个交互组件、远程 MCP、3 张 7 天好友体验卡与后续全部上新。
- **1v1 专属风格定制（`¥199 起 / $29+`）**：按你的品牌定做专属设计系统，成单直接赠 Pro 终身版。

延伸阅读：[Nibbo UI 对比 shadcn/ui、v0 和通用 frontend-design Skill](https://nibbo.jinglan.org/compare/)。

---

## 协议与支持

本公开 Skill 仓库（`SKILL.md`、文档与示例）采用 [MIT](./LICENSE) 协议。客服邮箱：`support@jinglan.org` · [服务条款](https://nibbo.jinglan.org/terms) · [隐私政策](https://nibbo.jinglan.org/privacy) · [退款政策](https://nibbo.jinglan.org/refund)
