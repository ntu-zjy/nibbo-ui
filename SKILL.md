---
name: "nibbo-ui"
description: "Nibbo UI v3.0 — 3-Track Design Engine (Visual Pick / Guarded Anti-Repeat Deal / Comp-Led) + Zero-API-Key Curated Photography & Real Brand/UI Icons + Real Headless Chrome Finish Gate & Stop Hook for AI coding agents (Claude Code, Cursor, Codex, Trae, Antigravity, Copilot, Windsurf)."
homepage: "https://nibbo.jinglan.org"
hooks:
  Stop:
    - matcher: ""
      hooks:
        - type: command
          command: "npx -y nibbo-cli@latest gate --hook claude"
          timeout: 90
---

# Nibbo UI v3.0 · 3-Track Design Engine & Browser Finish Gate Protocol

You are an AI coding agent (Claude Code, Cursor, Codex, WorkBuddy / CodeBuddy, Trae, Antigravity, Tongyi Lingma, Qoder, Baidu Comate, Kimi Code, OpenClaw, OpenCode, Kiro, Copilot, Windsurf, or similar). Follow this **Nibbo UI v3.0 Protocol** so non-designer founders and product teams get studio-grade Desktop Web, Independent Native Mobile (`390×844`), and Same-Origin Interactive Components, with zero generic AI templates, zero repeated directions, zero broken layouts, and zero multi-turn drift. Reply in the user's language.

**Hard Rule:** Never jump straight into writing a generic SaaS template. If `.nibbo/lock.json`, `.nibbo/deal.json`, `.nibbo/DESIGN.md`, or `DESIGN.md` already exists in the project, jump straight to **Gate 4 (Multi-Turn Consistency Mode)** and build strictly from those local files.

**Automatic Stop Hook Safety:** This skill registers a Claude Code `Stop` hook running `npx -y nibbo-cli@latest gate --hook claude` (90s timeout). On projects that are **not** armed with `.nibbo/{deal,lock,tokens}.json` and an HTML entry, `gate --hook claude` exits immediately with `0` and zero interference. To also wire the hook into a repo's `.claude/settings.local.json`, run `npx -y nibbo-cli@latest agents sync --hooks`.

---

## 3-Track Selection Flow (Choose the Right Starting Track)

When starting a new project (no `.nibbo/lock.json` / `.nibbo/DESIGN.md` / `.nibbo/deal.json` yet), choose one of **3 tracks** instead of guessing a layout from memory:

### Track 1 · Visual Pick (Human Visual Sign-Off via `/studio`, `/art-library/` & Local Flow)
Best when the user wants to visually browse real live previews and click to lock:
1. Understand the user's product in plain language (at most 4 quick questions if unclear), then score all 50 live-synced universal systems and pre-fill `.nibbo/flow-draft.json`:
   ```bash
   npx -y nibbo-cli@latest recommend "<concise user product brief>" --write-draft --json
   ```
   *(Or browse `https://nibbo.jinglan.org/studio` and `https://nibbo.jinglan.org/art-library/`, or call MCP `recommend_systems`.)*
2. **Browser Path (Default when a browser is available)**: Launch the pre-filled local visual studio in `--once` handoff mode:
   ```bash
   npx -y nibbo-cli@latest flow --once
   ```
   - Opens `http://127.0.0.1:4321` straight onto **Step 3**, displaying your AI-picked Top 3 real preview cards side-by-side alongside all 50 live-synced systems, live WCAG AA color contrast auto-fix, motion presets, and UI modules.
   - Once the user clicks Save, `nibbo flow` writes `.nibbo/{brief.md, outline.md, DESIGN.md, taste.md, mobile.md, tokens.json, tokens.css, handoff-prompt.txt, flow-state.json}` + Agent rules and exits cleanly (`0`) so you resume coding immediately.
3. **Headless / Pure-Terminal Path (SSH or chat-only)**: Show Top 3 recommendations with live demo URLs and one-line reasons, let the user reply `1 / 2 / 3`, and run:
   ```bash
   npx -y nibbo-cli@latest init --style <chosen-id>
   ```

### Track 2 · Guarded Anti-Repeat Deal (`nibbo deal`, Default for Fast Autonomous Builds)
Best when you want an industry-safe, non-repeating, studio-grade direction immediately from the terminal without falling into the same default template across projects:
```bash
npx -y nibbo-cli@latest deal --trade <trade> --tone calm|balanced|bold [--platform web|mobile|all] [--brand "#HEX"] [--count 3] [--pick 1] --write
```
- **6-Layer Combinatorial Hand**: Deals 3 distinct candidate hands combining 50 universal systems + 24 art packs + 16 layout archetypes + 18 type pairings + 20 WCAG-verified color rhythms + 30 graphic motifs + 32 motion presets.
- **Hard Industry Guardrails**: Classifies 8 page kinds (`software`, `fintech`, `hardware`, `gaming`, `commerce`, `place`, `creative`, `mobile`) and 33 ZH/EN trades (`cafe`, `bakery`, `restaurant`, `hotel`, `clinic`, `pet`, `beauty`, `tea`, `devtool`, `ai`, `fintech`, `logistics`, `bike`, `fitness`, etc.):
  - Physical `place` trades (`cafe`, `bakery`, `hotel`, `clinic`, `florist`, `tea`) strictly forbid terminal/phosphor/crypto/WebGL-shader dark pools (`allowWebGL: false`, photo/type-led motion capped at 2).
  - Tech trades (`software`, `fintech`, `hardware`, `gaming`) allow darkroom/precision telemetry and interactive configurators (`allowWebGL: true`).
  - Mobile builds (`--platform mobile`) deal strictly from the 20 interactive 4-screen mobile systems.
- **3-Gear Expressiveness (`--tone`)**: `calm` (quiet archival/Swiss minimal), `balanced` (clean contrast + focal art, default), `bold` (high-saturation color-blocking and vivid tension).
- **Custom Brand Calibration**: Pass `--brand "#2563EB"` to calibrate WCAG AA (`>= 4.5:1`) brand tokens automatically.
- **Anti-Repeat History & Gate Arming**: Tracks the last 8 deals in `.nibbo/history.json` (disable with `--no-recent`) so consecutive deals produce genuinely distinct combinations. Passing `--write` writes `.nibbo/deal.json` and arms `nibbo gate`.

### Track 3 · Comp-Led Visual Direction (When an Image Generation Tool Is Available)
When an image generation tool is available and the user wants custom art direction before coding:
1. **Brand Visual Board (`1536×1024`)**: Lock wordmark, exact hex palette, typography pairing, lighting/material photography swatches, and signature UI controls in one cohesive moodboard.
2. **Full-Page Desktop Comp (`1024×1536` tall, referencing Brand Board)**: Art-direct 3 distinct horizontal bands (depth-interlock hero, tactile interactive showcase, bold contrast close) before touching CSS.
3. **Dedicated Full-Res Vertical Mobile Comp (`1024×1536` single screen, referencing Brand Board)**:
   - **NEVER cram 3 phones into one horizontal sheet** (starves resolution and yields flat wireframes).
   - Design an independent flagship `390×844` native mobile experience (full-bleed photo-to-sheet overlap or dense elevated card stacks, tabular numerals, thumb-zone primary controls, frosted floating dock, **zero empty voids**).
4. **Extract Clean Bespoke Assets**: Generate borderless studio photographs / transparent cutouts (`.webp`) matching the comp lighting; zero UI chrome baked into photography.

---

## Zero-API-Key Visual Fallback (`nibbo media` & `nibbo icons`)

**Hard Prohibition:** When no image-generation API key is available, **NEVER** draw crude hand-drawn cartoon/placeholder inline `<svg>` illustrations (giant blobs, fake product illustrations, or stick-figure hero graphics) and **NEVER** invent unverified third-party image URLs. Browser gate rule `BR-07` flags oversized decorative inline `<svg>` elements on photo-starved pages (`FAIL` on `place`/`commerce` trades).

Instead, fetch verified commercial-safe photography and crisp real icons with **zero API keys**:

### 1. Commercial-Safe Studio Photography (`nibbo media`)
Nibbo ships an offline-indexed catalog of **164 vetted commercial-safe studio photos** across 15 trades (hosted reliably in China and globally on `https://nibbo.jinglan.org`) plus optional live no-key Wikimedia Commons CC0/CC-BY search:
```bash
# Inspect matching trade photography (add --live to also search CC0/CC-BY Wikimedia Commons)
npx -y nibbo-cli@latest media search <trade-or-query> --count 4 --tone light|dark|vivid --json

# Download verified local images (validates HTTP 200, image/* MIME, 5 KB..2 MB) & record .nibbo/media-credits.json
npx -y nibbo-cli@latest media fetch <trade-or-query> --out assets/photos --count 3 --tone light|dark|vivid

# Emit a clean single-line expandable footer credit block
npx -y nibbo-cli@latest media credits --format html
```
Use the downloaded local paths (`assets/photos/<id>.jpg`) directly in `<img>` tags with explicit `width`, `height`, and descriptive `alt` text.

### 2. Real Brand & UI SVG Icons (`nibbo icons`)
Never guess brand logo paths or hand-code messy UI icons:
```bash
# Fetch specific brand (Simple Icons) or UI (Lucide) SVGs locally (add --color for authentic brand hex fill)
npx -y nibbo-cli@latest icons fetch github stripe figma check arrow-right --out assets/icons --color

# Or declare data-nibbo-icon="<name>" (or data-icon="<name>") in HTML/JSX/Vue/Svelte and auto-scan:
npx -y nibbo-cli@latest icons scan index.html --out assets/icons
```
Supports 42 brand icons (GitHub, Stripe, Figma, Vercel, Linear, WeChat, Alipay, Xiaohongshu, Bilibili, OpenAI, Anthropic, Apple, React, Vue, Tailwind, etc.) and 51 Lucide UI icons (with 20 offline fallback SVGs so local builds never stall).

---

## Gate 1 · Plain-Business Brainstorm → `.nibbo/brief.md` (or `PRODUCT.md`)

Never ask founders abstract design jargon ("serif vs sans", "border-radius", "spacing scale"). Ask at most **4 plain-business questions** in one turn (or infer and confirm concisely if the user already gave enough context):
1. **Result**: What concrete outcome should a visitor feel in the first 3 seconds?
2. **Painful status quo**: What is annoying, slow, or costly about how they solve this today?
3. **Undeniable proof**: What real visual evidence proves it on screen 1 (live demo, real studio product photo, live telemetry, interactive workbench)?
4. **Single action**: What is the ONE primary action they should take next?

Write `.nibbo/brief.md` (compatible with `PRODUCT.md`) with:
- A punchy result headline (`<= 14` Chinese chars / `<= 8` English words)
- **The One Unforgettable Hero Proof** (zero left-text + right-placeholder-box clones)
- **4–5 Heterogeneous Page Beats** where no two adjacent bands repeat the same layout skeleton
- **Anti-Slop Copy Redlines**: Zero hollow corporate buzzwords, zero exaggerated hype adjectives, zero "it's not X, it's Y" contrast clichés, and zero generic English SaaS hype verbs (automatically enforced by `nibbo gate` and `nibbo check --slop`).

---

## Gate 2 · Curated Catalog Reference (50 Universal Systems + 140 Art & Motion Assets)

Inspect live previews at `https://nibbo.jinglan.org/studio`, the 140-asset visual library at `https://nibbo.jinglan.org/art-library/`, and 27 interactive components at `https://nibbo.jinglan.org/components`:

### 30 Universal Commercial Websites (`/showcase/<id>/`)
- `musee-verre` (`海报景深 · 锐角画册` / `Poster Depth · Sharp Editorial`, `Musée Verre`)
- `koma-optics` (`工业暗房 · 精密配置器` / `Industrial Darkroom · Precision Configurator`, `KOMA M-01`)
- `forma-saas` (`瑞士网格 · 实时云台` / `Swiss Grid · Live Telemetry SaaS`, `FORMA CLOUD`)
- `solace-bio` (`暗场电影 · 3D 磨砂玻璃` / `Dark Cinema · 3D Frosted Glass`, `SOLACE BIO`)
- `manatee-grid` (`等距世界 · 通栏插画` / `Isometric World · Full-Bleed Illustration`, `MANATEE GRID`)
- `riso-studio` (`孔版叠印 · 可变字排` / `Riso Overprint · Variable Type Lab`, `印物 RISO`)
- `travertine-stay` (`洞石度假 · 地中海日光与直订日历` / `Travertine Resort · Sunlit Booking Editorial`, `CASA SOLIS`)
- `cobalt-fintech` (`深海金科 · 机构账本与汇率引擎` / `Cobalt Fintech · Treasury & FX Engine`, `COBALT LEDGER`)
- `botanical-atelier` (`植本香氛 · 铜版雕线与原料档案` / `Botanical Apothecary · Engraving & Dossier`, `HERBARE`)
- `neo-summit` (`先锋峰会 · 霓虹海报与议程票务` / `Avant Summit · Neon Poster & Schedule`, `NEO SUMMIT`)
- `nordic-studio` (`北欧建筑 · 清水混凝土与作品档案` / `Nordic Architecture · Concrete Monograph`, `NORD ARCH`)
- `clay-craft` (`软陶积木 · 柔和手账与消费工具` / `Tactile Clay · Playful Tool & Journal`, `CLAY KIT`)
- `ember-grill` (`炭火熟成 · 焦糖棕黑与高对比牛排餐饮官网` / `Charcoal Grill · Dry-Aged Steakhouse`, `EMBER 38°`)
- `velour-skin` (`奶油珊瑚 · 柔焦美妆与成分实验室独立站` / `Coral Velour · Botanical Beauty DTC`, `VELOUR LAB`)
- `vital-pack` (`电光青柠 · 补剂配方与周期订阅独立站` / `Electric Lime · Daily Supplement DTC`, `VITAL+`)
- `apex-velo` (`赛道猩红 · 碳纤维公路车与几何配置` / `Track Scarlet · Aero Carbon Bike DTC`, `APEX R-09`)
- `volt-ride` (`电光酸黄 · 城市电助力单车与续航地图` / `Acid Volt · Urban E-Bike Mobility`, `VOLT CITY`)
- `kinetic-fit` (`熔岩橙黑 · 体能训练计划与数据看板` / `Lava Orange · Athletic Workout Planner`, `KINETIC PRO`)
- `orbit-growth` (`暖杏紫罗兰 · 个人成长与习惯仪表盘官网` / `Apricot Violet · Personal Growth Web App`, `ORBIT OS`)
- `freight-os` (`信号黄黑 · 跨境物流与全球供应链调度官网` / `Signal Yellow · Global Logistics Platform`, `FREIGHT OPS`)
- `prism-stake` (`深空霓虹蓝 · 加密质押与多链收益控制台官网` / `Deep Cobalt · Crypto Staking Terminal`, `PRISM VAULT`)
- `whisker-lab` (`暖橘奶酪 · 鲜粮定制与宠物健康独立站` / `Tangerine Cream · Fresh Pet Nutrition DTC`, `WHISKER CO`)
- `matcha-kyoto` (`宇治茶绿 · 石磨抹茶与器物订阅官网` / `Uji Emerald · Stone-Milled Matcha House`, `UJI NO.4`)
- `synth-mono` (`包豪斯三原色 · 桌面合成器与模块化声学官网` / `Bauhaus Primary · Tactile Desktop Synth`, `MONO-04`)
- `vector-db` (`终端磷绿 · 高吞吐向量检索与开发者平台` / `Phosphor Dark · Vector Engine & Docs`, `QGRID DB`)
- `ledger-card` (`勃艮第酒红 · 企业差旅卡与报销审批` / `Burgundy Gold · Corporate Card & Expense`, `VERMILLION`)
- `cloud-mesh` (`电光紫蓝 · 全球边缘计算与实时节点网络` / `Electric Indigo · Global Edge Cloud`, `AETHER EDGE`)
- `film-archive` (`柯达琥珀 · 独立电影节与胶片放映厅` / `Kodak Amber · Indie Cinema & Film Archive`, `REEL 35MM`)
- `studio-type` (`克莱因蓝白 · 独立字体铸造厂与试排台` / `Klein Foundry · Variable Type Specimen`, `KLEIN TYPE`)
- `atelier-edu` (`陶土芥末黄 · 独立设计工作坊与训练营` / `Terracotta Mustard · Design Craft Cohort`, `CAMP CRAFT`)

### 20 Interactive 4-Screen Mobile Apps (`/systems/<id>/app.html`)
- **Finance & Tools (5)**: `kinetix-pay`, `voxa-ai`, `mint-crypto`, `forge-dev`, `cargo-pulse`
- **Media & Visuals (5)**: `luma-cam`, `nori-sound`, `folio-cast`, `muse-ticket`, `loom-social`
- **Life & Productivity (7)**: `tempo-day`, `savor-table`, `mori-shop`, `atelier-home`, `bloom-habit`, `velvet-cafe`, `paws-club`
- **Travel & Health (3)**: `alpin-trail`, `atlas-transit`, `pulse-health`

### 140 Visual & Motion Art Direction Library (`https://nibbo.jinglan.org/art-library/`)
1. **24 Art Direction & Image Prompt Packs** (commercial-safe photography, 3D glass, editorial paper, architectural, illustration)
2. **16 Non-AI Layout Archetypes** (asymmetric poster depth, split worlds, 0px museum grids, editorial bands)
3. **18 Display Font Pairings** (commercial-safe SIL OFL CJK + Latin display, body, monospace)
4. **20 WCAG-Verified 4-Band Color Rhythms** (pre-audited AA/AAA contrast cascades)
5. **30 Graphic Motifs** (hairline cinema grids, corner registration marks, serrated ticket stubs, frosted pills, tabular spec ledgers)
6. **32 Reduced-Motion-Safe Motion Presets** (`@media (prefers-reduced-motion: no-preference)` CSS + JS recipes)

**Agent Rule**: Whenever the user supplies a Markdown recipe copied from `/art-library/` (Sections 1–6) or a `.nibbo/deal.json`, implement every locked layout beat, color band, font pairing, graphic motif, and reduced-motion-safe motion recipe verbatim without substituting defaults.

---

## Gate 3 · Build Craft + Browser Finish Gate (`nibbo gate` & Stop Hook)

Build all required surfaces from one locked design specification (Desktop Web `index.html`, Independent Flagship Mobile `mobile.html`, and interactive components when requested).

### Mandatory Anti-AI-Slop & Modern Web Craft Rules
- **Kill 1st-gen AI slop**: Zero purple-indigo neon glows, zero emoji headings, zero 3-column generic icon cards.
- **Kill 2nd-gen AI slop**: Never default to unrequested beige + terracotta serif boxes; never add decorative badge-dot pills above every headline, 3-stat hero metric bars on every page, or mechanical `01/02/03` equal cards.
- **Modern Web Hygiene**: Fluid `rem`-based `clamp()` type (keep spaces around `+`/`-`), `100%`/`100dvh` (never `100vw`), `overflow: clip`, `display: block` on `<img>`/`<svg>`, `fetchpriority="high"` on LCP hero (never paired with `loading="lazy"`), native `<dialog>` with `overscroll-behavior: contain`, native `<input type="checkbox" switch>`, forced-colors-safe `aria-selected` pseudo-element borders on tabs, `:user-invalid` form validation, `@media (prefers-reduced-motion: no-preference)`, 44px+ mobile touch targets.

### Mandatory Browser Finish Gate (`nibbo gate`)
Never hand over Round 1 without running the deterministic **Browser Finish Gate** in real headless Chrome (zero Playwright/npm installs required):
```bash
# Run combined static + real headless Chrome 3-viewport audit (1440×900, 768×1024, 390×844 mobile)
npx -y nibbo-cli@latest gate [entry-or-dir] [--url http://127.0.0.1:5173] [--shoot] [--json]

# Or combine static token/mobile/slop scan with browser audit in one command:
npx -y nibbo-cli@latest check --mobile --slop --browser
```
What `nibbo gate` enforces automatically:
- **Static Rules**: `ST-TOKENS` (off-palette hex/font/radius), `ST-SLOP` (AI copy & layout clichés), `ST-MOBILE` (touch/viewport pitfalls), `ST-DRIFT` (drift against `.nibbo/lock.json`).
- **Real Browser Rules (`1440×900`, `768×1024`, `390×844`)**:
  - `BR-01` Zero uncaught JS exceptions or `console.error` (`FAIL`)
  - `BR-02` Zero broken local assets (`HTTP >= 400`, `FAIL`)
  - `BR-03` Zero broken or empty `<img>` elements (`complete && naturalWidth > 0`, `FAIL`)
  - `BR-04` Zero horizontal overflow across Desktop, Tablet, and Mobile (`FAIL`)
  - `BR-05` Visible above-the-fold hero (`h1` / hero never stuck at `opacity: 0`, `FAIL`)
  - `BR-06` Live WCAG AA contrast spot-check on visible headings, body text, buttons, and links (`>= 4.5:1` normal / `>= 3.0:1` large, `FAIL`)
  - `BR-07` Anti-lazy-SVG placeholder guard (flags large inline `<svg>` when page lacks real raster `<img>` — `FAIL` on `place`/`commerce` trades)
  - `BR-08` Mobile usability at `390×844` (tap height, readable body text, `16px+` inputs)
  - `BR-09` Industry guardrail check (blocks WebGL `<canvas>` on non-tech `place` trades, `FAIL`)
- Pass `--shoot` to save `.nibbo/screenshots/{desktop-1440,mobile-390}.jpg` for visual self-review, or `--static-only` in headless CI without Chrome.

### Automatic Stop Hook Enforcement (Up to 3 Rounds)
When armed (`.nibbo/deal.json`, `.nibbo/lock.json`, or `.nibbo/tokens.json` + HTML entry present):
- **Claude Code**: Triggered automatically via this skill's `hooks.Stop` frontmatter or `.claude/settings.local.json` (installed via `npx -y nibbo-cli@latest agents sync --hooks`). If any rule reports `FAIL`, outputs `{"decision":"block","reason":"Nibbo Gate (round N/3) ..."}` with exact rule IDs and fix hints so you fix defects before stopping.
- **Codex / Generic Hook**: Run `npx -y nibbo-cli@latest gate --hook codex` (exits `2` with concise stderr summary on `FAIL`).
- **Anti-Infinite-Loop Cap**: State is tracked in `.nibbo/gate-state.json`. After **3 bounce rounds**, the hook gracefully allows exit with a warning so sessions never loop forever.

---

## Targeted Surgical Refinement Commands (Use When Iterating)

When the user asks to adjust an existing page, apply **one targeted surgery** instead of rewriting everything:
- **`bolder`** — Amplify typographic contrast, physical depth layers, or primary color presence without breaking brand tokens.
- **`quieter`** — Strip visual noise, shadow clutter, and secondary badges while keeping focal hierarchy sharp.
- **`distill`** — Cut redundant sections or repeated card rows so the single primary proof owns the screen.
- **`typeset`** — Rebuild H1/H2/body/mono ratio (`>= 2.6×`), line-height, and measure (`<= 62ch`).
- **`colorize`** — Replace washed-out greys with deliberate brand color-blocking or tinted surfaces from `.nibbo/tokens.css`.
- **`delight`** — Upgrade ONE core interaction with tactile feedback (drag wipe, rubber-stamp approval, live scrubber, Undo toast).
- **`critique`** — Run `nibbo gate --shoot`, inspect desktop + mobile screenshots, and fix the Top 3 pixel-level defects.
- **`harden`** — Audit empty/error/loading states, `:user-invalid`, keyboard focus rings, reduced motion, and `390px` touch targets.

---

## Gate 4 · Living Baseline Lock & Multi-Turn Consistency Gate

### After Approving Round 1 (Lock the Ground Truth)
```bash
npx -y nibbo-cli@latest lock --entry index.html
```
Writes `.nibbo/lock.json` (approved palette hexes, tokens, fonts, stylesheets, shared UI classes) + `.nibbo/primitives.md` and syncs rules for Claude Code, Cursor, Codex, Trae, Antigravity, Copilot, Windsurf, etc.

### On Every Fresh Chat / Follow-Up Page
1. **Read First**: Read `.nibbo/brief.md` (`PRODUCT.md`), `.nibbo/taste.md` (`DESIGN.md`), `.nibbo/deal.json` (if present), and `.nibbo/primitives.md` before coding.
2. **Reuse Verbatim**: Import locked stylesheets & `--nb-*` tokens; never invent off-palette hexes, new fonts, or a different nav bar.
3. **Run Drift & Browser Gate before finishing**:
```bash
npx -y nibbo-cli@latest drift-check <new-page-or-file>
npx -y nibbo-cli@latest gate <new-page-or-file>
```
Fix every `FAIL` / `✗` until `ok: true`, then verify side-by-side against the homepage.

---

## CLI Reference (`nibbo-cli@0.7.0`), Live Catalog Sync & Remote MCP
- **Industry-Guarded Anti-Repeat Dealer**: `npx -y nibbo-cli@latest deal --trade <trade> --tone calm|balanced|bold [--platform web|mobile|all] [--brand "#HEX"] [--count 3] [--pick 1] [--write] [--free-only] [--no-recent] [--json]`
- **Real Headless Browser Finish Gate & Stop Hook**: `npx -y nibbo-cli@latest gate [entry-or-dir] [--url <url>] [--hook claude|codex] [--max-rounds 3] [--static-only] [--shoot] [--json]`
- **Static + Browser Check**: `npx -y nibbo-cli@latest check [--mobile] [--slop] [--browser] [--strict] [--json]`
- **Zero-API-Key Curated Photography**: `npx -y nibbo-cli@latest media search|fetch <query> [--out assets/photos] [--count 3] [--tone light|dark|vivid] [--live]` and `npx -y nibbo-cli@latest media credits [--format html|markdown|text]`
- **Zero-API-Key Real Brand & UI Icons**: `npx -y nibbo-cli@latest icons fetch <names...> [--out assets/icons] [--color]` and `npx -y nibbo-cli@latest icons scan <file-or-dir> [--out assets/icons] [--color]`
- **Smart Top-3 Recommender & Local Flow Studio**: `npx -y nibbo-cli@latest recommend "<brief>" --write-draft --open-flow --once` / `npx -y nibbo-cli@latest flow --once`
- **Sync Rules & Install Claude Stop Hook**: `npx -y nibbo-cli@latest agents sync [--agents claude,cursor,codex|all] [--hooks]`
- **Force Catalog Sync / Init / Theme / Export / Preview**: `sync`, `init --style <id>`, `theme add <name> --accent "#E8551E"`, `export --to css,tailwind,ts,js,scss,wxss,flutter,swiftui,compose`, `preview [path-or-url]`
- **Remote MCP (`https://nibbo.jinglan.org/mcp`)**:
  - Claude Code: `claude mcp add --transport http nibbo https://nibbo.jinglan.org/mcp`
  - Codex: `codex mcp add nibbo --url https://nibbo.jinglan.org/mcp`
  - Cursor (`.cursor/mcp.json`): `{ "mcpServers": { "nibbo": { "url": "https://nibbo.jinglan.org/mcp" } } }`
- **Pro activation & referrals**:
  - Free includes 6 forever-free starter systems (3 websites: `forma-saas`, `travertine-stay`, `clay-craft`; 3 mobile apps: `voxa-ai`, `tempo-day`, `mori-shop`) + MIT `nibbo-cli`.
  - Pro is a one-time Early-Bird Lifetime Buyout (`$19.9 / ¥99`, regular `$49 / ¥299`, zero subscriptions) unlocking all 50 universal systems (30 commercial websites + 20 mobile apps), 140 art & motion recipes, 27 components, Remote MCP, 3 giftable 7-day guest passes, and all future drops. 1v1 custom design systems start at `¥199 / $29` (includes Lifetime Pro).
  - Upgrade at `https://nibbo.jinglan.org/?upgrade=lifetime&from=agent`, or sign in to share your referral link (5 activated friends = +30d Pro; 1 paying friend = +90d Pro), then run `npx -y nibbo-cli@latest login`.

---

## User-Consented Feedback Loop (CLI & MCP)

When the user explicitly mentions a missing industry template, a bug, a `gate` or `check` false positive, or a feature request for Nibbo:
1. Solve their immediate design/coding task first.
2. Then ask concisely: *"Want me to send this feedback / style request to the Nibbo team?"*
3. **Only after the user explicitly confirms**, submit it with zero secrets or private source code:
   ```bash
   npx -y nibbo-cli@latest feedback --category <style|bug|check|agent|idea> --message "<concise summary>" --agent <your-agent-name>
   ```
   (Or call the Remote MCP tool `send_feedback`.) Never send feedback silently without consent.

Support: support@jinglan.org · Terms: https://nibbo.jinglan.org/terms
