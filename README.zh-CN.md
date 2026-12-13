# Nibbo UI

> **给 AI 编程工具用的 UI 设计风格与组件系统（`nibbo-cli` + 远程 MCP + Agent Skill）。**  
> 让 Claude Code、Cursor、OpenAI Codex、Trae、Antigravity、WorkBuddy 等 12 款 AI 编程工具直接照着成熟的设计体系写网页和手机端界面，告别千篇一律的模板味，新开对话加新页面也不跑偏。

[English README](./README.md) · [官网首页](https://nibbo.jinglan.org/) · [案例拆解](https://nibbo.jinglan.org/cases) · [中文实战指南](https://nibbo.jinglan.org/guide) · [npm `nibbo-cli`](https://www.npmjs.com/package/nibbo-cli)

<p align="center">
  <img src="assets/yinwu-1440.jpg" alt="Nibbo UI 案例：印物工坊 YINWU 瑞士孔版印刷风网站" width="90%" />
</p>

---

## 10 秒快速接入

### 方式一：通过 `skills.sh` 安装 Agent Skill
```bash
npx skills add ntu-zjy/nibbo-ui
```

### 方式二：用 CLI 直接把风格令牌写入项目
```bash
npx -y nibbo-cli@latest init --style swiss-grid
npx -y nibbo-cli@latest agents sync --agents all
```

### 方式三：接入远程 MCP（免费层免密钥）
```bash
# Claude Code
claude mcp add --transport http nibbo https://nibbo.jinglan.org/mcp

# OpenAI Codex CLI
codex mcp add nibbo --url https://nibbo.jinglan.org/mcp
```

或者直接把这句话发给你的 AI 编程工具：
> 读一下 `https://nibbo.jinglan.org/SKILL.md` ，帮我挑一套合适的风格，先聊清产品卖点，再出 3 版不同构图的首屏小样让我选。

---

## 7 套可交互完整案例（实拍与在线体验）

| 案例名称 | 风格方向 | 设计拆解 | 在线体验 |
| --- | --- | --- | --- |
| **印物工坊 YINWU** | 瑞士红蓝孔版叠印海报 + 柠檬黄在线可变字排台 | [查看拆解](https://nibbo.jinglan.org/cases/yinwu) | [打开演示 ↗](https://nibbo.jinglan.org/demos/yinwu/index.html) |
| **潮汐志 TIDE LOG** | 日光薄荷浅色 + 暗夜海蓝深色双模海岸监测 App | [查看拆解](https://nibbo.jinglan.org/cases/tide) | [打开演示 ↗](https://nibbo.jinglan.org/demos/tide/index.html) |
| **木白协作 MUBAI** | 暖纸工业风产品与硬件团队协作工作台 | [查看拆解](https://nibbo.jinglan.org/cases/mubai) | [打开演示 ↗](https://nibbo.jinglan.org/demos/mubai/index.html) |
| **SOLARIS 日光冷萃** | 居中瓶身摄影海报风 DTC 饮品独立站 | [查看拆解](https://nibbo.jinglan.org/cases/solaris) | [打开演示 ↗](https://nibbo.jinglan.org/demos/solaris/index.html) |
| **LUMEN 4.2** | 纯黑 WebGPU 光学发布页 + 实时折射实验台 | [查看拆解](https://nibbo.jinglan.org/cases/lumen) | [打开演示 ↗](https://nibbo.jinglan.org/demos/lumen/index.html) |
| **KAWAKAMI 川上建筑** | 极简黑白混凝土建筑专著官网与作品台账 | [查看拆解](https://nibbo.jinglan.org/cases/kawakami) | [打开演示 ↗](https://nibbo.jinglan.org/demos/kawakami/index.html) |
| **KOMA 声匣同题实测** | 裸跑 AI vs Nibbo UI 同题对比 + 零记忆新对话加页 | [查看拆解](https://nibbo.jinglan.org/cases/koma) | [Nibbo UI 版 ↗](https://nibbo.jinglan.org/demos/koma-nibbo/index.html) · [裸跑对照 ↗](https://nibbo.jinglan.org/demos/koma-control/index.html) |

<p align="center">
  <img src="assets/koma-nibbo-r1-1440.jpg" alt="Nibbo UI 同题实测案例：KOMA 声匣" width="90%" />
</p>

---

## 核心能力

- **40 套网页与手机端风格**（免费 6 套免注册直接使用，Pro 34 套），每套自带 W3C Design Tokens（`tokens.json`）、`tokens.css`、`taste.md`、`story.md` 与移动端规范 `mobile.md`。
- **166+ 可交互组件**（47 款免费），直接用 `npx -y nibbo-cli@latest add-pattern <id>` 拉取源码进项目。
- **一份规范同步 12 款 AI 编程工具**：Claude Code、OpenAI Codex、Cursor、Antigravity、GitHub Copilot、Windsurf、Gemini CLI、Trae、通义灵码 / Qoder、Cline、腾讯 WorkBuddy / CodeBuddy、OpenClaw。
- **9 种技术栈一键导出**：CSS、Tailwind、TypeScript / JS（React Native / uni-app）、SCSS、微信小程序 WXSS、Flutter、SwiftUI、Jetpack Compose。
- **跨对话防跑偏检查**：首版验收通过后执行 `nibbo-cli lock --entry index.html` 锁定配色与字体基线，新对话写出新页面后运行 `nibbo-cli drift-check` 与 `nibbo-cli check --mobile` 自动拦截偏色和手机端坑位。

---

## 实战指南

- [在 Claude Code 中使用 Nibbo UI：做出不带模板味的网页与手机界面](https://nibbo.jinglan.org/guide/claude-code-ui-design)
- [在 Cursor、Codex 和 Trae 里共享同一套 UI 风格规范](https://nibbo.jinglan.org/guide/cursor-codex-ui-design)
- [AI 写出来的网页为什么一眼像模板？一套可落地的去模板味做法](https://nibbo.jinglan.org/guide/fix-ai-slop-ui)

---

## 开源与授权说明

- **开源免费（MIT）**：本仓库 `SKILL.md` 协议、`nibbo-cli` 全部本地命令、6 套完整风格、47 款交互组件与免费层 MCP 工具，无需注册即可使用。
- **Nibbo UI Pro**（官网 [nibbo.jinglan.org](https://nibbo.jinglan.org/)）：解锁全部 40 套设计风格、166+ 交互组件完整源码、配套视觉素材与完整远程 MCP。年度 Pro ¥129 / 年（$19/年，不自动续费）；早鸟终身版 ¥299（$39，限量 200 份）。

---

## 实体说明

**Nibbo UI**（`https://nibbo.jinglan.org`）是由 [静澜PlayAI（jinglan.org）](https://jinglan.org/) 独立开发的 AI 前端设计工具与风格系统，与上海 Nibbo 巧克力品牌及 `nibbo.org` 均无关联。

联系与支持：`support@jinglan.org` · [服务条款](https://nibbo.jinglan.org/terms) · [隐私政策](https://nibbo.jinglan.org/privacy) · [退款政策](https://nibbo.jinglan.org/refund)
