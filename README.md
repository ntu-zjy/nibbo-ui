# Nibbo UI

> **58 visual-anchor design systems (7 Free: 6 classic brand benchmarks + 1 seasonal drop · 51 Original Commercial Pro: 31 commercial websites + 20 4-screen mobile apps = 80 screens), 7-module Bento spec boards, 149 free atomic art & motion recipes, 27 interactive components, open-source CLI (`nibbo-cli`), and Remote MCP for 18 AI coding agents.**  
> Give Claude Code, Cursor, OpenAI Codex, Windsurf, GitHub Copilot, Trae, Antigravity, WorkBuddy, and 10 more coding tools a real WCAG-verified `DESIGN.md v2` and deterministic token lock so every site and mobile screen skips generic AI templates and stays consistent across fresh chats.

> **Entity Disambiguation**: **Nibbo UI** (`https://nibbo.jinglan.org`) is an independent developer tool created by 静澜PlayAI (`https://jinglan.org`). It is unaffiliated with the Shanghai chocolate brand "Nibbo" or `nibbo.org`. Classic brand benchmarks (Apple, Linear, Stripe, Airbnb, Claude, Vercel) are independent educational references; trademarks belong to their respective owners.

[中文文档](./README.zh-CN.md) · [Official Website (EN)](https://nibbo.jinglan.org/en/) · [Studio (58 Systems)](https://nibbo.jinglan.org/studio) · [Controlled A/B & Compare](https://nibbo.jinglan.org/en/compare/) · [Method Blog](https://nibbo.jinglan.org/en/blog/) · [Affiliate Program (30%)](https://nibbo.jinglan.org/en/affiliates) · [CLI Source](./packages/cli/) · [npm `nibbo-cli`](https://www.npmjs.com/package/nibbo-cli)

## Same request, thought through first

> "Make a homepage for a late-night corner store. It should feel childlike."

| Straight to the AI | First decide who it's for and what it says, then make the picture |
| --- | --- |
| [![Flat illustrated shop under a navy sky](assets/sample-moth-before.webp)](https://nibbo.jinglan.org/samples/moth-store/plain/) | [![A lit felt shop on a cobbled street with a moth behind the counter](assets/sample-moth-after.webp)](https://nibbo.jinglan.org/samples/moth-store/) |

One run each, both in Chinese. The left got only that sentence and no image generation. The right also has an AI-generated main picture. The shop is fictional. Its [`story.md`](https://nibbo.jinglan.org/samples/moth-store/story.md), [`taste.md`](https://nibbo.jinglan.org/samples/moth-store/taste.md) and [`DESIGN.md`](https://nibbo.jinglan.org/samples/moth-store/DESIGN.md) are public.

Want one for your own site? [Send me your URL](https://nibbo.jinglan.org/en/#pricing). The first 5 homepages are $29 / ¥199 each.

---

<p align="center">
  <img src="assets/studio-visual-anchors.png" alt="Nibbo UI Visual Anchor Gallery — 58 Web & Mobile Design Systems (7 Free + 51 Pro)" width="96%" />
</p>

<p align="center">
  <img src="assets/bento-matcha-kyoto.png" alt="Nibbo UI 7-Module Bento Component Spec Board — Uji Emerald Matcha Kyoto" width="96%" />
</p>

---

## Install in 10 Seconds

### Option 1 — Install the Agent Skill (`skills.sh`)
```bash
npx skills add ntu-zjy/nibbo-ui
```

### Option 2 — Initialize a Free `DESIGN.md v2` & Lock Rules (`nibbo-cli`)
```bash
# Initialize any of the 6 Free classic brand benchmarks (520+ lines, WCAG-verified, zero login)
npx -y nibbo-cli@latest init --style brand-apple
npx -y nibbo-cli@latest agents sync --agents all

# Or start from a plain-language wish + 1-3 Visual Anchors (Anchor-Vision Engine v4.5)
npx -y nibbo-cli@latest wish "Craft coffee roastery landing page with tactile bag configurator"
npx -y nibbo-cli@latest flow

# Run headless Chrome 3-viewport finish gate (1440 / 768 / 390)
npx -y nibbo-cli@latest gate index.html --shoot

# Unlock all 51 Original Commercial Pro systems after upgrading at nibbo.jinglan.org/#pricing
npx -y nibbo-cli@latest login
npx -y nibbo-cli@latest init --style pomo-fizz
```

### Option 3 — Connect Remote MCP (7 Free Systems Need No Key)
```bash
# Claude Code (Free tier — 7 free systems, zero key)
claude mcp add --transport http nibbo https://nibbo.jinglan.org/mcp

# Claude Code (Pro tier — all 58 systems: 7 free + 51 original commercial Pro)
claude mcp add --transport http nibbo https://nibbo.jinglan.org/mcp --header "Authorization: Bearer $(npx -y nibbo-cli token)"

# OpenAI Codex CLI
codex mcp add nibbo --url https://nibbo.jinglan.org/mcp
```

Cursor (`.cursor/mcp.json`):
```json
{
  "mcpServers": {
    "nibbo": {
      "url": "https://nibbo.jinglan.org/mcp"
    }
  }
}
```

Or simply tell your coding agent:
> Read `https://nibbo.jinglan.org/SKILL.md` — hold off on writing page code first. Help me establish visual anchors or pick a Nibbo design system that fits this project, write `DESIGN.md` and lock tokens into `.nibbo/`, build on top of those tokens, and verify desktop and mobile with `gate` / `drift-check`.

---

## What's Inside

- **58 Design Systems** ([browse `/studio`](https://nibbo.jinglan.org/studio)):
  - **7 Free Systems (Zero Sign-Up)**: 6 iconic classic brand benchmarks (`brand-apple`, `brand-linear`, `brand-stripe`, `brand-airbnb`, `brand-claude`, `brand-vercel` — each compiling a **520+ line** WCAG-verified `DESIGN.md v2`) + 1 seasonal showcase (`winter-holiday`).
  - **51 Original Commercial Pro Systems**: **31 original commercial websites** + **20 interactive 4-screen mobile apps (80 screens)** built with original IP, living physics, and 7-module Bento spec boards with 2× Retina PNG export.
- **Open-Source CLI (`packages/cli/`, MIT)**: Anchor-Vision (`wish`, `anchor init/lock/compare`), trade-guarded `deal`, real headless Chrome 3-viewport `gate` & Claude Code `Stop` hook, zero-API-key Studio + 195k+ Open Museum CC0 `media` / `icons`, local visual `flow`, and multi-turn `lock` / `drift-check`.
- **149 Atomic Art & Motion Recipes, all free** ([browse `/art-library/`](https://nibbo.jinglan.org/art-library/)): 24 art packs, 16 layout archetypes, 18 bilingual type pairings, 9 mood palettes, 20 WCAG-verified color rhythms, 30 graphic motifs, and 32 reduced-motion-safe motion presets.
- **27 Interactive Components** ([browse `/components`](https://nibbo.jinglan.org/components)): copy-ready React/CSS components (6 with free source + 21 Pro).
- **18 Supported AI Coding Agents**: Claude Code, OpenAI Codex, Cursor, Antigravity, GitHub Copilot, Windsurf, Gemini CLI, Trae, Tongyi Lingma, Qoder, Baidu Comate, Kimi Code, Cline, Roo Code, Kiro, OpenCode, Tencent WorkBuddy / CodeBuddy, and OpenClaw.
- **9 Export Stacks + Portable `DESIGN.md`**: `DESIGN.md`, CSS Variables, Tailwind, TS/JS, SCSS, WeChat Mini-Program WXSS, Flutter, SwiftUI, and Jetpack Compose.

---

## Highlighted Live Showcases

| System | Direction | Tier | Live Demo |
| --- | --- | --- | --- |
| **Apple (`brand-apple`)** | Precision Whitespace & Industrial Keynote Stage | **Free** | [Live Site](https://nibbo.jinglan.org/showcase/brand-apple/) · [DESIGN.md](https://nibbo.jinglan.org/brands/apple/DESIGN.md) |
| **Linear (`brand-linear`)** | Void-Obsidian Keyboard-First Workspace | **Free** | [Live Site](https://nibbo.jinglan.org/showcase/brand-linear/) · [DESIGN.md](https://nibbo.jinglan.org/brands/linear/DESIGN.md) |
| **Stripe (`brand-stripe`)** | Deep-Navy Editorial Finance Grid | **Free** | [Live Site](https://nibbo.jinglan.org/showcase/brand-stripe/) · [DESIGN.md](https://nibbo.jinglan.org/brands/stripe/DESIGN.md) |
| **Claude (`brand-claude`)** | Warm Parchment & Humanist Serif Calm | **Free** | [Live Site](https://nibbo.jinglan.org/showcase/brand-claude/) · [DESIGN.md](https://nibbo.jinglan.org/brands/claude/DESIGN.md) |
| **NOËL WISH (`winter-holiday`)** | Seasonal Holiday 2027 · 3D Velvet Tree Depth | **Free** | [Live Site](https://nibbo.jinglan.org/showcase/winter-holiday/) |
| **POMO FIZZ (`pomo-fizz`)** | Living Physics · Translucent Citrus Sparkle | Pro | [Live Site](https://nibbo.jinglan.org/showcase/pomo-fizz/) |
| **Forma SaaS (`forma-saas`)** | Swiss Grid · Optical Glass Louver Telemetry | Pro | [Live Site](https://nibbo.jinglan.org/showcase/forma-saas/) |
| **Matcha Kyoto (`matcha-kyoto`)** | Uji Emerald & Washi Paper Editorial Store | Pro | [Live Site](https://nibbo.jinglan.org/showcase/matcha-kyoto/) |
| **Voxa AI (`voxa-ai`)** | Warm Archival Paper AI Assistant (4 screens) | Pro | [Live App](https://nibbo.jinglan.org/systems/voxa-ai/app.html) |
| **VELVET BAR (`velvet-cafe`)** | Espresso & Cognac Cocktail Lounge (4 screens) | Pro | [Live App](https://nibbo.jinglan.org/systems/velvet-cafe/app.html) |

---

## Pricing & Partner Program

- **Free Open Source (`$0 / ¥0`)**: No sign-up required. MIT-licensed `nibbo-cli`, **7 free design systems** (6 classic brand benchmarks: `brand-apple`, `brand-linear`, `brand-stripe`, `brand-airbnb`, `brand-claude`, `brand-vercel` + seasonal `winter-holiday`), all 149 atomic art/motion recipes, 6 free interactive component sources, and free Remote MCP tools.
- **Pro Early-Bird Lifetime Buyout (`$19.9 / ¥99` once, regular `$49 / ¥299`)**: Zero subscriptions. Unlocks all **51 original commercial Pro systems** (31 websites + 20 4-screen mobile apps = 80 screens, delivered as `DESIGN.md`, tokens & mobile rules; demo site source is not included), source for all 27 interactive components, full Remote MCP Pro tools, 3 giftable 7-day guest passes, and all future drops at [nibbo.jinglan.org/#pricing](https://nibbo.jinglan.org/#pricing).
- **Homepage made for you (`$29 / ¥199`, first 5 orders)**: one working homepage for desktop and phone, a main picture made only for you, `story.md` / `taste.md` / `DESIGN.md`, a before-and-after image, and Lifetime Pro. In return, I can publish your before and after screenshots. If your site is not a fit, you pay nothing.
- **Affiliate Partner Program (30%)**: Single-tier 30% commission on net paid orders with 30-day attribution (overseas via Creem Affiliate, domestic monthly manual payout + exclusive buyer discount codes). See [Partner Rules](https://nibbo.jinglan.org/en/affiliates).

Read the controlled A/B benchmark & honest tool comparison (explaining `getdesign.md` `7/10 PASS` prose-only vs Nibbo v2 `11/11 PASS` with cross-page token lock): [Nibbo UI vs getdesign.md, shadcn/ui, v0 & frontend-design Skills](https://nibbo.jinglan.org/en/compare/).

---

## Repository Scope & License

This public repository contains the open-source Agent Skill (`SKILL.md`), MIT-licensed CLI (`packages/cli/`), and documentation. Server-side Pro catalogs, payment webhooks, and private commercial showcase source code are maintained privately.

Licensed under [MIT](./LICENSE). Support: `support@jinglan.org` · [Terms](https://nibbo.jinglan.org/terms) · [Privacy](https://nibbo.jinglan.org/privacy) · [Refunds](https://nibbo.jinglan.org/refund)
