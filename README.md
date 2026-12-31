# Nibbo

> **From one sentence to a finished website, made with your own AI coding tool.**  
> Tell Nibbo what you want to make. It asks what matters, shows you three anchor pictures (or uses your own photo), derives your brand colours, typography and layout, matches and recolours parts from a library of **1,722 components & effects**, **13,451 icons**, **570 sounds**, **52 typefaces**, and **56 textures**, and reviews six-viewport screenshots until the site is ready.

> **Entity Disambiguation**: **Nibbo** (`https://nibbo.jinglan.org`) is an independent developer tool created by PlayAI / 静澜 (`https://jinglan.org`). It is unaffiliated with the chocolate brand of the same name or `nibbo.org`.

[中文文档](./README.zh-CN.md) · [Official Website (EN)](https://nibbo.jinglan.org/) · [中文官网](https://nibbo.jinglan.org/zh/) · [31 Live Works](https://nibbo.jinglan.org/works/) · [Templates](https://nibbo.jinglan.org/templates/) · [Library](https://nibbo.jinglan.org/library/) · [Docs & API](https://nibbo.jinglan.org/docs/) · [MCP Server](https://nibbo.jinglan.org/mcp-tools/) · [Benchmark](https://nibbo.jinglan.org/benchmark/) · [SKILL.md](./SKILL.md) · [npm `nibbo-cli`](https://www.npmjs.com/package/nibbo-cli)

---

<p align="center">
  <img src="assets/nibbo-en.jpg" alt="Nibbo v1.0 — Good-looking websites, made with your own AI" width="96%" />
</p>

---

## Quick Start

Works with **18 AI coding tools** that can run commands: **Claude Code**, **Cursor**, **Codex**, **WorkBuddy**, **Trae**, **Antigravity**, **Tongyi Lingma**, **Qoder**, **Baidu Comate**, **Kimi Code**, **OpenClaw**, **OpenCode**, **Kiro**, **Windsurf**, **GitHub Copilot**, **Gemini CLI**, **Cline**, and **Roo Code**.

### Option 1 — Tell your coding agent directly

```text
Read https://nibbo.jinglan.org/SKILL.md and build me a website for <your business>.
```

### Option 2 — Install the Agent Skill (`skills.sh`)

```bash
npx skills add ntu-zjy/nibbo-ui
```

### Option 3 — Run `nibbo-cli` (`v1.0.0`, MIT, Node 22+)

```bash
npx -y nibbo-cli@latest login
npx -y nibbo-cli@latest start
```

### Option 4 — Connect Remote MCP Server (`https://nibbo.jinglan.org/mcp`)

```json
{
  "mcpServers": {
    "nibbo": {
      "type": "http",
      "url": "https://nibbo.jinglan.org/mcp"
    }
  }
}
```

Exposes `make_a_website` and `send_feedback` publicly over Streamable HTTP (JSON-RPC 2.0, protocol `2025-06-18`). See [MCP Server Docs](https://nibbo.jinglan.org/mcp-tools/) and [CLI & API Docs](https://nibbo.jinglan.org/docs/).

Requires **Node 22+** and **Chrome, Edge, or Chromium** for headless screenshot & interaction review. New accounts include **15 free credits**.

---

## Two Ways to Use Nibbo

1. **Free — Copy a ready-made sample template** ([browse 31 live works](https://nibbo.jinglan.org/works/) · [style & industry hubs](https://nibbo.jinglan.org/templates/))
   - Open any of the **31 interactive sample sites** (13 E-commerce, 7 Software & SaaS, 4 Business, 3 Shops & stays, 4 Personal & Events), play with it live, and copy its prompt to your AI tool for free.
2. **Build your own design system from scratch** (`Starter` from `$12 / ¥59`)
   - Start from one sentence and your own photo (or 3 generated anchor directions). Nibbo establishes a bespoke brand palette, type pairing, page plan, matched open-source components, and consistent imagery — exporting clean **React + Tailwind** source code that you completely own with zero runtime lock-in.

---

## How the 5-Step Workflow Works

| Step | Command | What it does |
| --- | --- | --- |
| **0. Sign in** | `npx -y nibbo-cli@latest login` | Opens browser approval at `nibbo.jinglan.org/link/`; new accounts get **15 free credits** |
| **1. Ask** | `start` → `ask` | Scaffolds React + Tailwind and interviews 5 everyday business questions in `.nibbo/story.md` |
| **2. Pick one picture** | `ideas` → `pick <n or photo>` | Generates 3 visual anchor directions (or uses `.nibbo/mine/<photo>.jpg`), sets colours/type/tone/layout, and pulls recoloured library parts |
| **3. Draw & connect** | `draw` | Optionally draws missing site imagery consistent with your chosen anchor; skip when using your own photos |
| **4. Look & fix** | `shot <url> --do "..."` | Captures 6 viewport sizes in headless Chrome, executes real clicks/drags, runs free structural checks first, then gives art-director review |
| **5. Optional note** | `card` | Optionally generates `public/colophon.html` documenting the design decisions |

Additional commands: `find` (free semantic search across components, icons, sounds, textures), `take <id>` (install & recolour a library item), `see <image> "<q>"` (image description for text-only agents), and `balance`.

---

## Library Scale

All items are searchable by meaning for free ([browse `/library/`](https://nibbo.jinglan.org/library/)):

- **1,722** components & motion effects (sourced from open-source React/Tailwind libraries; licenses preserved in `src/atoms/LICENSES.txt`)
- **13,451** icons
- **570** interactive sound effects (CC0)
- **52** curated typefaces
- **56** surface textures
- **31** live interactive sample sites ([browse `/works/`](https://nibbo.jinglan.org/works/) · [templates](https://nibbo.jinglan.org/templates/))
- **Reproducible benchmark**: [DeepSeek vs. Claude Opus 5.6 & library audit](https://nibbo.jinglan.org/benchmark/) · [Comparisons](https://nibbo.jinglan.org/alternatives/)

---

## Pricing (Pay-As-You-Go Credits, No Subscription)

Credits are valid for **365 days**, unused paid credits are refundable, and failed steps automatically refund credits. Both **Creem** (international cards/Apple Pay) and **Alipay** are supported on English and Chinese pages.

| Plan | Price | Credits | What it covers |
| --- | --- | --- | --- |
| **Free** | `$0` / `¥0` | **15** (at sign-up) | Browse all 31 sample sites & copy prompts, unlimited `nib find`, 2 rounds of `nib ask`, 1 run of `nib ideas` (words) |
| **Starter (新手版)** | `$12` / `¥59` | **300** (one-time) | ~1 full site with generated images (or ~3 sites with your own photos), full workflow (`pick`, `draw`, `shot`, `take`) |
| **Studio (工作室版)** | `$34` / `¥169` | **1,000** (one-time) | ~4 full sites (~15% less per credit), shareable across multiple projects |

### Credit Cost per Step

| Step | Credits |
| --- | --- |
| Talking the idea through (`ask`) | Free |
| Searching the library (`find`) | Free |
| Taking one component, sound, or texture (`take`) | 1 |
| Looking at one picture (`see`) | 4 |
| Drawing one matched picture (`draw`) | 10 |
| Three directions in words (`ideas`) | 15 |
| One round of screenshot & interaction review (`shot`) | 15 |
| Brand, page plan & matched parts (`pick`) | 25 |

> A full site typically uses **~220 credits**, or **~100 credits** when supplying your own photos. See [nibbo.jinglan.org/#pricing](https://nibbo.jinglan.org/#pricing) for the full feature comparison table.

---

## Privacy & Telemetry

Your source code always stays on your machine. Interviews, layout plans, and downscaled images/screenshots are sent to Nibbo only to execute the step you requested. By default, Nibbo records de-identified structural metrics only (step, duration, status/error code, site kind, library IDs, CLI version — never interview text, prompts, photos, screenshots, or email). Set `NIBBO_TELEMETRY=0` to disable telemetry. Raw inputs are deleted within 30 days unless you explicitly opt in. Details: [Privacy Policy](https://nibbo.jinglan.org/privacy/).

---

## Legacy Lifetime Plan & v0.8 Compatibility

If you purchased the earlier lifetime plan, your **51 design specs** remain permanently accessible via `npx nibbo-cli@latest specs`, and **300 bonus credits** have been credited to your account. Legacy v0.8 CLI commands remain available at `npx nibbo-cli@0.8.0`.

---

## Repository Scope & License

This public repository contains the official Agent Skill (`SKILL.md`), the MIT-licensed `nibbo-cli` (`packages/cli/`), and documentation. Server-side art-direction workflows, payment webhooks, and hosted library backends live in private infrastructure.

Licensed under [MIT](./LICENSE). Support: `support@jinglan.org` · [About](https://nibbo.jinglan.org/about/) · [Contact](https://nibbo.jinglan.org/contact/) · [Terms](https://nibbo.jinglan.org/terms/) · [Privacy](https://nibbo.jinglan.org/privacy/) · [Refunds](https://nibbo.jinglan.org/refund/) · [`llms.txt`](https://nibbo.jinglan.org/llms.txt) · [`llms-full.txt`](https://nibbo.jinglan.org/llms-full.txt)
