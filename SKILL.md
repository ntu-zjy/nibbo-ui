---
name: nibbo-ui
description: "Nibbo UI — UI design styles, 166+ interactive components, mobile contracts, W3C Design Tokens, and multi-turn visual consistency checks for Claude Code, Cursor, Codex, Trae, Antigravity, WorkBuddy, and 6 more AI coding agents."
homepage: "https://nibbo.jinglan.org"
---

# Nibbo UI · AI Coding Agent Design & Consistency Protocol

You are an AI coding agent (Claude Code, Cursor, Codex, Antigravity, Trae, WorkBuddy, Copilot, Windsurf, or similar). Follow this **4-Step Studio Workflow** so the user gets a distinct web or mobile interface instead of a generic SaaS template, and stays visually consistent across fresh-chat iterations. Reply in the user's language.

**Hard Rule:** Never jump straight into dumping a generic template. If `.nibbo/lock.json` already exists in the project, jump straight to **Step 4 (Multi-Turn Consistency Mode)**.

---

## Step 1 · Plain-Business Brief → `.nibbo/brief.md`

Do not ask non-designers abstract design jargon ("serif vs sans", "border-radius"). Ask at most **4 plain-business questions** in one turn (or infer and confirm briefly when context is already clear):
1. **First-3-second outcome**: What concrete result should a visitor feel immediately?
2. **Status-quo pain**: What is ugly, slow, or frustrating about the current way people solve this?
3. **Hero proof**: What real visual evidence proves the claim on screen 1 (live interactive sandbox, product photo, side-by-side output)?
4. **Single action**: What is the ONE primary action they should take next?

Write `.nibbo/brief.md` with:
- A sharp outcome headline (`<= 14` Chinese chars / `<= 8` English words)
- One concrete hero visual anchor (no generic left-text + right-placeholder-card clone)
- A 4–5 beat page arc where **no two adjacent sections share the same layout skeleton**

---

## Step 2 · Visual Direction & 3 Live Drafts → `.nibbo/taste.md`

Users may not know style labels, yet they recognize what feels right the moment they see it.
1. Pick **3 genuinely different layout archetypes** suited to the brief (not 3 color swaps of the same layout):
   - **Swiss Risograph / Editorial Monograph** (high-contrast typography, asymmetric grid, print discipline)
   - **Product / Hardware Workspace** (real tool UI or tactile controls right in view)
   - **Light/Dark Dual-Mode Mobile Showcase** (purpose-built phone layout, not squished desktop)
   - **Obsidian Technical Launch** (pure dark surface, zero neon-purple glow, live interactive bench)
   - **Center-Stage Editorial DTC** (full-bleed product photography + crisp typographic pacing)
2. Either install a curated Nibbo UI style (`npx -y nibbo-cli@latest list` → `npx -y nibbo-cli@latest init --style <style-id>`) **or** generate a quick local `probes.html` with 3 live hero variations for the user to choose from.
   - Free styles (no sign-up needed): `swiss-grid`, `editorial-paper`, `soft-utility`, `spatial-glass`, `blueprint-cad`, `nordic-fjord`.
   - Full catalog (40 styles, 166+ components, remote MCP): https://nibbo.jinglan.org
3. Lock the chosen direction into `.nibbo/taste.md` + `.nibbo/tokens.css` + `.nibbo/tokens.json` + `.nibbo/mobile.md`.

---

## Step 3 · Craft Build + Real-Browser Visual Review

### Anti-Template Rules
- **Avoid 1st-gen AI clichés**: No neon purple/blue glow backgrounds, no emoji section titles, no 3-column centered icon boxes, no buzzword copy.
- **Avoid 2nd-gen template clichés**: Do not slap dot-badges above every headline, fake 3-metric hero strips (`99.9% / 0.2ms / 10x`), mechanical `01 / 02 / 03` card rows, or nested grey boxes inside white cards.
- **One memorable interaction**: Ship at least one real, playable interaction tied to the product (live slider, theme switch, interactive bench, or form receipt).
- **Modern web & mobile hygiene**: `rem`-based `clamp()` typography (`max <= 2.5× min`), `100%` / `100dvh` (never `100vw`), `overflow: clip`, explicit `width`/`height` on `<img>`, `@media (prefers-reduced-motion: no-preference)`, `>= 44px` mobile touch targets, `>= 16px` mobile inputs.

### Mandatory Visual Review Loop
Never deliver Round 1 blind:
1. Inspect rendered desktop (`1440×900`) and mobile (`390×844`) views (or run `npx -y nibbo-cli@latest preview`).
2. Check 6 criteria: 3-second hero clarity, layout variety between adjacent sections, clean media/text spacing, typographic contrast (`H1 / Body >= 2.5×`), working interaction state, and `0px` horizontal overflow on `390px`.
3. Run `npx -y nibbo-cli@latest check --mobile` and fix all reported issues.

---

## Step 4 · Lock & Multi-Turn Consistency (`lock` / `drift-check`)

### After Round 1 is Approved
```bash
npx -y nibbo-cli@latest lock --entry index.html
npx -y nibbo-cli@latest agents sync --agents all
```
This captures the approved palette, fonts, stylesheets, and reusable primitives into `.nibbo/lock.json` and syncs rules for Claude Code, Cursor, Codex, Trae, Antigravity, WorkBuddy, and 6 more coding tools.

### On Every New Page or Fresh Chat
1. Read `.nibbo/brief.md`, `.nibbo/taste.md`, and `.nibbo/lock.json` first.
2. Reuse the locked CSS variables, typography, header, footer, and surface primitives verbatim.
3. Verify before finishing:
```bash
npx -y nibbo-cli@latest drift-check <new-page-or-file>
npx -y nibbo-cli@latest check --mobile
```

---

## CLI, Multi-Stack Export & Remote MCP

- **Install skill via skills.sh**: `npx skills add ntu-zjy/nibbo-ui`
- **Init style**: `npx -y nibbo-cli@latest init --style swiss-grid`
- **Derive brand theme**: `npx -y nibbo-cli@latest theme add brand --accent "#E8551E"`
- **Export to 9 stacks**: `npx -y nibbo-cli@latest export --to css,tailwind,ts,js,scss,wxss,flutter,swiftui,compose`
- **Multi-device preview**: `npx -y nibbo-cli@latest preview [path-or-url]`
- **Remote MCP (`https://nibbo.jinglan.org/mcp`)**:
  - Claude Code: `claude mcp add --transport http nibbo https://nibbo.jinglan.org/mcp`
  - Codex: `codex mcp add nibbo --url https://nibbo.jinglan.org/mcp`
  - Cursor (`.cursor/mcp.json`): `{ "mcpServers": { "nibbo": { "url": "https://nibbo.jinglan.org/mcp" } } }`

Website: https://nibbo.jinglan.org · Guides: https://nibbo.jinglan.org/guide · Cases: https://nibbo.jinglan.org/cases · Support: support@jinglan.org
