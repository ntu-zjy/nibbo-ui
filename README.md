# Nibbo UI

> **50 visual-anchor design systems (30 commercial websites + 20 4-screen mobile apps), 7-module Bento spec boards, 140 atomic art & motion recipes, 27 interactive components, CLI (`nibbo-cli`), and Remote MCP for 18 AI coding agents.**  
> Give Claude Code, Cursor, OpenAI Codex, Windsurf, GitHub Copilot, Trae, Antigravity, WorkBuddy, and 10 more coding tools a real design system so every site and mobile screen skips generic purple AI templates and stays consistent across fresh chats.

> **Entity Disambiguation**: **Nibbo UI** (`https://nibbo.jinglan.org`) is an independent developer tool created by 静澜PlayAI (`https://jinglan.org`). It is unaffiliated with the Shanghai chocolate brand "Nibbo" or `nibbo.org`.

[中文文档](./README.zh-CN.md) · [Official Website (EN)](https://nibbo.jinglan.org/en/) · [Visual-Anchor Cases (50)](https://nibbo.jinglan.org/studio) · [Compare vs shadcn/ui & v0](https://nibbo.jinglan.org/en/compare/) · [Method Blog](https://nibbo.jinglan.org/en/blog/) · [npm `nibbo-cli`](https://www.npmjs.com/package/nibbo-cli)

<p align="center">
  <img src="assets/studio-visual-anchors.png" alt="Nibbo UI Visual Anchor Gallery — 50 Web & Mobile Design Systems" width="96%" />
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

### Option 2 — Launch Local Visual Picker & Lock Rules (`nibbo-cli`)
```bash
# Open local visual studio & test-swap your brand color with WCAG AA contrast checks
npx -y nibbo-cli@latest flow

# Or initialize a forever-free starter system & sync rules to 18 coding agents
npx -y nibbo-cli@latest init --style forma-saas
npx -y nibbo-cli@latest agents sync --agents all

# Run headless Chrome 3-viewport finish gate (1440 / 768 / 390)
npx -y nibbo-cli@latest gate index.html --shoot
```

### Option 3 — Connect Remote MCP (Free Tier Needs No Key)
```bash
# Claude Code
claude mcp add --transport http nibbo https://nibbo.jinglan.org/mcp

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
> Read `https://nibbo.jinglan.org/SKILL.md` — hold off on writing page code first. Help me pick a Nibbo design system that fits this project, run `nibbo-cli lock` to write rules into the repo, build on top of those tokens, and verify desktop and mobile with `gate` / `check`.

---

## What's Inside

- **50 Universal Design Systems** ([browse `/studio`](https://nibbo.jinglan.org/studio)): 30 commercial websites + 20 4-screen interactive mobile apps. Hover any visual-anchor card to preview the live site or dual-phone app; click to open a **7-module Bento spec board** with 2× Retina PNG export.
- **140 Atomic Art & Motion Recipes** ([browse `/art-library/`](https://nibbo.jinglan.org/art-library/)): 24 art packs, 16 layout archetypes, 18 type pairings, 20 WCAG-verified color rhythms, 30 graphic motifs, and 32 GPU-composited motion presets.
- **27 Interactive Components** ([browse `/components`](https://nibbo.jinglan.org/components)): copy-ready React/CSS components (6 free source code + 21 Pro).
- **18 Supported AI Coding Agents**: Claude Code, OpenAI Codex, Cursor, Antigravity, GitHub Copilot, Windsurf, Gemini CLI, Trae, Tongyi Lingma, Qoder, Baidu Comate, Kimi Code, Cline, Roo Code, Kiro, OpenCode, Tencent WorkBuddy / CodeBuddy, and OpenClaw.
- **9 Export Stacks**: CSS Variables, Tailwind, TS/JS, SCSS, WeChat Mini-Program WXSS, Flutter, SwiftUI, and Jetpack Compose.

---

## Highlighted Live Showcases

| System | Direction | Tier | Live Demo |
| --- | --- | --- | --- |
| **Forma SaaS** | Swiss Grid · Optical Glass Louver Telemetry | **Free** | [Live Site](https://nibbo.jinglan.org/showcase/forma-saas/) |
| **Travertine Stay** | Sunlit Limestone Retreat & Direct Booking | **Free** | [Live Site](https://nibbo.jinglan.org/showcase/travertine-stay/) |
| **Clay Craft** | Tactile Oat-Paper & Ceramic Creator Desk | **Free** | [Live Site](https://nibbo.jinglan.org/showcase/clay-craft/) |
| **Matcha Kyoto** | Uji Emerald & Washi Paper Editorial Store | Pro | [Live Site](https://nibbo.jinglan.org/showcase/matcha-kyoto/) |
| **MAISON KŌ** | Ivory, Ink & Crimson Couture House | Pro | [Live Site](https://nibbo.jinglan.org/showcase/studio-type/) |
| **VOLT GEAR** | Concrete Mist & Acid-Volt 3L Alpine Shell | Pro | [Live Site](https://nibbo.jinglan.org/showcase/volt-ride/) |
| **Voxa AI** | Warm Archival Paper AI Assistant (4 screens) | **Free** | [Live App](https://nibbo.jinglan.org/systems/voxa-ai/app.html) |
| **VELVET BAR** | Espresso & Cognac Cocktail Lounge (4 screens) | Pro | [Live App](https://nibbo.jinglan.org/systems/velvet-cafe/app.html) |

---

## Pricing

- **Free Open Source (`$0 / ¥0`)**: No sign-up required. MIT-licensed `nibbo-cli` (`flow`, `deal`, `media`, `icons`, `gate`, `lock`, `drift-check`), **6 forever-free starter systems** (3 websites: `forma-saas`, `travertine-stay`, `clay-craft`; 3 mobile apps: `voxa-ai`, `tempo-day`, `mori-shop`), 6 free interactive component sources, and free Remote MCP tools.
- **Pro Early-Bird Lifetime Buyout (`$19.9 / ¥99` once, regular `$49 / ¥299`)**: Zero subscriptions. Unlocks all 50 universal design systems, 140 atomic art/motion recipes, 27 interactive components, full Remote MCP, 3 giftable 7-day guest passes, and all future drops.
- **1v1 Custom Design System (`$29+ / ¥199+`)**: Bespoke design system tailored to your product, with complimentary Lifetime Pro included.

Read the honest tool comparison: [Nibbo UI vs shadcn/ui vs v0 vs frontend-design Skills](https://nibbo.jinglan.org/en/compare/).

---

## License

This public skill repository (`SKILL.md`, documentation, and examples) is licensed under [MIT](./LICENSE). Support: `support@jinglan.org` · [Terms](https://nibbo.jinglan.org/terms) · [Privacy](https://nibbo.jinglan.org/privacy) · [Refunds](https://nibbo.jinglan.org/refund)
