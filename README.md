# Nibbo UI

> **UI design styles, 166+ interactive components, CLI (`nibbo-cli`), and remote MCP for AI coding agents.**  
> Give Claude Code, Cursor, OpenAI Codex, Trae, Antigravity, WorkBuddy, and 6 more coding tools a real design system so every site and mobile screen skips generic AI templates and stays consistent across fresh chats.

[中文文档 (Chinese README)](./README.zh-CN.md) · [Official Website](https://nibbo.jinglan.org/) · [Interactive Case Studies](https://nibbo.jinglan.org/cases) · [Practical Guides](https://nibbo.jinglan.org/guide) · [npm `nibbo-cli`](https://www.npmjs.com/package/nibbo-cli)

<p align="center">
  <img src="assets/yinwu-1440.jpg" alt="Nibbo UI Case Study — YINWU Print Foundry Swiss Risograph Website" width="90%" />
</p>

---

## Install in 10 Seconds

### Option 1 — Install the Agent Skill (`skills.sh`)
```bash
npx skills add ntu-zjy/nibbo-ui
```

### Option 2 — Install Design Tokens & Rules into Your Project (`nibbo-cli`)
```bash
npx -y nibbo-cli@latest init --style swiss-grid
npx -y nibbo-cli@latest agents sync --agents all
```

### Option 3 — Connect Remote MCP (Free Tier Needs No Key)
```bash
# Claude Code
claude mcp add --transport http nibbo https://nibbo.jinglan.org/mcp

# OpenAI Codex CLI
codex mcp add nibbo --url https://nibbo.jinglan.org/mcp
```

Or simply tell your coding agent:
> Read `https://nibbo.jinglan.org/SKILL.md` and help me design my site — clarify my pitch first, then show 3 hero directions.

---

## Live Interactive Case Studies

Every showcase below is a live interactive web or mobile demo built with **Nibbo UI** (inspect both the design breakdown and the live site):

| Case Study | Style Direction | Breakdown | Live Demo |
| --- | --- | --- | --- |
| **印物工坊 YINWU** | Swiss Risograph poster + acid-lime variable type lab | [Case Study](https://nibbo.jinglan.org/cases/yinwu) | [Open Demo ↗](https://nibbo.jinglan.org/demos/yinwu/index.html) |
| **潮汐志 TIDE LOG** | Daylight mint / dark ocean dual-mode coastal app + SVG tide curves | [Case Study](https://nibbo.jinglan.org/cases/tide) | [Open Demo ↗](https://nibbo.jinglan.org/demos/tide/index.html) |
| **木白协作 MUBAI** | Warm-paper hardware & product workspace with live thread composer | [Case Study](https://nibbo.jinglan.org/cases/mubai) | [Open Demo ↗](https://nibbo.jinglan.org/demos/mubai/index.html) |
| **SOLARIS 日光冷萃** | Center-stage DTC beverage poster with live flavor switching | [Case Study](https://nibbo.jinglan.org/cases/solaris) | [Open Demo ↗](https://nibbo.jinglan.org/demos/solaris/index.html) |
| **LUMEN 4.2** | Pure-black WebGPU optics launch page with live refraction bench | [Case Study](https://nibbo.jinglan.org/cases/lumen) | [Open Demo ↗](https://nibbo.jinglan.org/demos/lumen/index.html) |
| **KAWAKAMI 川上建筑** | Monochrome Swiss architectural monograph & works ledger | [Case Study](https://nibbo.jinglan.org/cases/kawakami) | [Open Demo ↗](https://nibbo.jinglan.org/demos/kawakami/index.html) |
| **KOMA 声匣 Benchmark** | Same prompt: bare AI vs Nibbo UI + zero-memory fresh-chat order page | [Case Study](https://nibbo.jinglan.org/cases/koma) | [Nibbo UI ↗](https://nibbo.jinglan.org/demos/koma-nibbo/index.html) · [Bare AI ↗](https://nibbo.jinglan.org/demos/koma-control/index.html) |

<p align="center">
  <img src="assets/tide-1440.jpg" alt="Nibbo UI Case Study — TIDE LOG Dual-Mode Mobile App" width="46%" />
  &nbsp;
  <img src="assets/mubai-1440.jpg" alt="Nibbo UI Case Study — MUBAI Warm-Paper Hardware Workspace" width="46%" />
</p>

---

## Core Capabilities

- **40 Art-Directed Web & Mobile Styles** (6 free with zero sign-up, 34 Pro) shipping W3C Design Tokens (`tokens.json`), `tokens.css`, `taste.md`, `story.md`, and `mobile.md`.
- **166+ Interactive UI Components** (47 free) with real physics, tactile controls, and clean source code (`npx -y nibbo-cli@latest add-pattern <id>`).
- **12 AI Coding Agents Synced from One Source**: Claude Code (`CLAUDE.md`), OpenAI Codex (`AGENTS.md`), Cursor (`.cursor/rules/nibbo.mdc`), Antigravity, GitHub Copilot, Windsurf, Gemini CLI, Trae, Tongyi Lingma / Qoder, Cline, Tencent WorkBuddy / CodeBuddy, and OpenClaw.
- **9-Stack Token Export**: CSS, Tailwind, TypeScript/JS (React Native / uni-app), SCSS, WeChat Mini-Program WXSS, Flutter, SwiftUI, and Jetpack Compose (`npx -y nibbo-cli@latest export`).
- **Multi-Turn Drift Guard**: Lock an approved homepage (`nibbo-cli lock --entry index.html`) and verify new pages written in fresh chats (`nibbo-cli drift-check <file>` & `nibbo-cli check --mobile`).
- **Multi-Device Local Preview**: `npx -y nibbo-cli@latest preview [path-or-url]` previews iPhone SE, iPhone 15 Pro, Android, iPad, and Desktop simultaneously with safe-area guides.

---

## Practical Guides (中文指南)

- [在 Claude Code 中使用 Nibbo UI：做出不带模板味的网页与手机界面](https://nibbo.jinglan.org/guide/claude-code-ui-design)
- [在 Cursor、Codex 和 Trae 里共享同一套 UI 风格规范](https://nibbo.jinglan.org/guide/cursor-codex-ui-design)
- [AI 写出来的网页为什么一眼像模板？一套可落地的去模板味做法](https://nibbo.jinglan.org/guide/fix-ai-slop-ui)

---

## Free vs. Pro & Open Source Boundary

- **Open Source (MIT — this repository & `nibbo-cli`)**: The `SKILL.md` workflow protocol, the full local CLI (`init`, `theme`, `export`, `agents`, `check`, `preview`, `lock`, `drift-check`, `template`), 6 complete styles, 47 interactive components, and free MCP tools.
- **Nibbo UI Pro** (optional, at [nibbo.jinglan.org](https://nibbo.jinglan.org/)): Unlocks all 40 design styles, 166+ interactive component sources, studio assets, and full remote MCP. Annual Pro is ¥129 / $19 per year (no auto-renewal); Early-bird Lifetime is ¥299 / $39 once (capped at 200 seats).

---

## Entity Note

**Nibbo UI** (`https://nibbo.jinglan.org`, npm `nibbo-cli`) is an independent developer tool created by [Jinglan (静澜PlayAI)](https://jinglan.org/). It is unrelated to the Shanghai craft chocolate brand "Nibbo" and unrelated to `nibbo.org`.

Support: `support@jinglan.org` · [Terms](https://nibbo.jinglan.org/terms) · [Privacy](https://nibbo.jinglan.org/privacy) · [Refunds](https://nibbo.jinglan.org/refund)
