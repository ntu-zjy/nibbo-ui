# Nibbo UI (`nibbo-cli@0.8.1`)

**Nibbo UI** (independent developer tool by 静澜PlayAI, unaffiliated with `nibbo.org` / Nibbo Chocolate): **58 design systems** = **7 Free** (6 iconic classic brand benchmarks: `brand-apple`, `brand-linear`, `brand-stripe`, `brand-airbnb`, `brand-claude`, `brand-vercel` + 1 seasonal free showcase `winter-holiday`, zero sign-up) + **51 Original Commercial Pro** (31 original commercial websites + 20 4-screen mobile apps = 80 interactive screens), **149 free visual & motion atoms**, **27 interactive components**, plus **Nibbo Engine v4** (`wish`, `anchor init/lock/compare`, `deal`, real headless Chrome 3-viewport `gate` & Agent `Stop` hook, zero-API-key Studio + 195k+ Open Museum CC0 `media` / `icons`, local visual `flow`, and multi-turn `lock` / `drift-check`) for 18 AI coding agents.

- **Pricing**:
  - **Free (MIT `nibbo-cli` · Zero Sign-Up)**: **7 Free design systems** — 6 classic brand benchmarks (`brand-apple`, `brand-linear`, `brand-stripe`, `brand-airbnb`, `brand-claude`, `brand-vercel`, each emitting a 520+ line WCAG-verified `DESIGN.md v2`) + 1 seasonal showcase (`winter-holiday`), plus Anchor-Vision (`wish` / `anchor`), real Chrome `gate`, `media` / `icons`, and 6 free interactive components.
  - **Early-Bird Lifetime Pro (`$19.9 / ¥99` one-time, reg `$49 / ¥299`, zero subscriptions)**: unlocks all **51 original commercial Pro systems** (**31 commercial websites + 20 4-screen mobile apps**, delivered as `DESIGN.md`, tokens & mobile rules; demo site source is not included), source for **27 interactive components**, Remote MCP Pro tools, and future drops at **https://nibbo.jinglan.org/#pricing**.
  - **Homepage made for you (`$29 / ¥199`, first 5 orders)**: includes Lifetime Pro.
- **Website (EN)**: **https://nibbo.jinglan.org/en/** · **Studio (58 Systems)**: **https://nibbo.jinglan.org/studio** · **Tool Comparison**: **https://nibbo.jinglan.org/en/compare/** · **Method Blog**: **https://nibbo.jinglan.org/en/blog/** · **Live Catalog**: **https://nibbo.jinglan.org/catalog.json** · **GitHub**: **https://github.com/ntu-zjy/nibbo-ui** (`npx skills add ntu-zjy/nibbo-ui`)

**Nibbo UI（`nibbo-cli@0.8.1`）**：静澜PlayAI 出品的独立 AI 设计系统工具（与上海 Nibbo 巧克力及 `nibbo.org` 无关）。共 **58 套设计系统** = **免费 7 套**（6 套经典大厂风格 `brand-apple` / `brand-linear` / `brand-stripe` / `brand-airbnb` / `brand-claude` / `brand-vercel` + 1 套圣诞跨年 2027 `winter-holiday`，免登即用并输出 520+ 行 WCAG 校验 `DESIGN.md v2`）+ **Pro 原创商用 51 套**（31 套原创商业网站 + 20 套 4 屏移动 App = 80 屏）、27 个交互组件，以及 Anchor-Vision 视觉锚点引擎（`wish` / `anchor`）、行业护栏抽牌（`deal`）、真 Chrome 三视口完成门禁（`gate`）与 18 款 AI 工具规则同步（`lock` / `drift-check`）。Pro 早鸟 **¥99 / $19.9 一次买断终身**（原价 ¥299 / $49，零订阅）。

## Quick start

```bash
# 1. Initialize a Free classic brand DESIGN.md v2 (520+ lines, WCAG-verified, zero login!)
npx -y nibbo-cli@latest init --style brand-apple

# 2. Or start from a raw wish + 1-3 Visual Anchors (Anchor-Vision Engine v4)
npx -y nibbo-cli@latest wish "Craft coffee roastery landing page with tactile bag configurator"
npx -y nibbo-cli@latest media fetch coffee --source studio --out assets/anchors --count 3
npx -y nibbo-cli@latest anchor init --brand "Roast Lab" assets/anchors/ref-1.jpg
npx -y nibbo-cli@latest anchor lock

# 3. Deal a trade-safe, non-repeating 6-layer direction (--free-only works without login)
npx -y nibbo-cli@latest deal --trade saas --tone calm --free-only --write

# 4. Run real headless Chrome 3-viewport finish gate (Desktop + Tablet + Mobile)
npx -y nibbo-cli@latest gate index.html --shoot

# 5. Unlock all 51 Original Commercial Pro systems (31 websites + 20 mobile apps)
#    Upgrade at https://nibbo.jinglan.org/#pricing, then link your device:
npx -y nibbo-cli@latest login
npx -y nibbo-cli@latest init --style pomo-fizz

# 6. Wire Claude Code Stop Hook into .claude/settings.local.json (auto-bounces up to 3 rounds)
npx -y nibbo-cli@latest agents sync --agents claude --hooks
```

Or install globally: `npm i -g nibbo-cli`, then run `nibbo init`, `nibbo wish`, `nibbo anchor`, `nibbo gate`, `nibbo media`, `nibbo icons`, or `nibbo flow`.

### Free vs. Pro Access Model

- **7 Free Systems (zero login, works offline)**: `brand-apple`, `brand-linear`, `brand-stripe`, `brand-airbnb`, `brand-claude`, `brand-vercel`, `winter-holiday`.
- **51 Original Commercial Pro Systems (verified server-side via `npx nibbo-cli login` or `NIBBO_TOKEN`)**: 31 original commercial websites (including `pomo-fizz`, `synth-mono`, `vector-db`, `forma-saas`, `travertine-stay`, `clay-craft`, `cobalt-fintech`, `koma-optics`, `musee-verre`, `matcha-kyoto`, etc.) + 20 4-screen mobile apps (including `voxa-ai`, `tempo-day`, `mori-shop`, `paws-club`, `kinetix-pay`, `velvet-cafe`, `loom-social`, etc.).
- Public `catalog.json` and the bundled CLI snapshot carry discovery/preview metadata only for Pro systems; full Pro tokens, CSS, and `DESIGN.md` packs are verified and delivered exclusively by authenticated `/api/registry` and `/mcp` endpoints.

### Zero-Republish Live Catalog Sync

Every run of `deal`, `recommend`, `flow`, `list`, `init`, or `add` automatically syncs the latest catalog from `https://nibbo.jinglan.org/catalog.json` (with 5-minute ETag cache in `~/.nibbo/catalog-cache.json` and instant bundled offline fallback). Run `npx nibbo-cli sync` anytime.

## Output in `.nibbo/`

| Path | What it is |
|---|---|
| `DESIGN.md` & `.nibbo/DESIGN.md` | Full WCAG-verified `DESIGN.md v2` (520+ lines for classic brands) portable across all AI coding agents |
| `.nibbo/wish.json`, `anchor-dna.json`, `anchor-compare.jpg` | Anchor-Vision wish contract, 1–3 visual anchor DNA (`evoke`/`translate`/`feature`), and multi-state compare sheet |
| `.nibbo/deal.json`, `history.json` | Active trade-guarded 6-layer deal (arms `nibbo gate`) + 8-deal FIFO anti-repeat history |
| `.nibbo/gate-state.json`, `screenshots/` | Stop Hook bounce-round state (capped at 3 rounds) & optional `--shoot` JPEGs |
| `.nibbo/media-credits.json` | Commercial-safe photo attribution ledger consumed by `nibbo media credits` |
| `.nibbo/brief.md`, `outline.md`, `taste.md`, `story.md`, `mobile.md` | Locked product positioning, page outline, taste rules, voice guardrails, and mobile contract |
| `.nibbo/tokens.json`, `tokens.css` | W3C Design Tokens (2025.10) & CSS custom properties (`--nb-*`) |
| `.nibbo/handoff-prompt.txt`, `flow-state.json` | Ready-to-paste handoff prompt & resumable local studio state |
| `.nibbo/lock.json`, `primitives.md` | Frozen Round-1 baseline for `drift-check` across future chats |
| `AGENTS.md`, `CLAUDE.md`, `.claude/settings.local.json`, per-tool rules | Unified rules for 18 AI coding tools (incl. WorkBuddy/CodeBuddy, Trae, Lingma, Qoder, Comate, Kimi, Kiro, OpenCode) + optional Claude Code Stop Hook (`--hooks`) |

## Commands (`v0.8.1`)

```bash
# Engine v4: Anchor-Vision, Wish, Deal, Gate, Media & Icons
npx nibbo-cli wish "<raw wish>" [--brand "<Name>"] [--ref img1,img2]
                                         # arm .nibbo/wish.json & .nibbo/anchor-dna.json with 4 deep-craft pillars
npx nibbo-cli anchor <init|lock|compare> # author visual anchor DNA, OKLCH-lock tokens/DESIGN.md, generate multi-state compare sheet
npx nibbo-cli deal [--trade <trade>] [--kind <kind>] [--tone calm|balanced|bold] [--platform web|mobile|all] [--brand "#HEX"] [--count 3] [--pick 1] [--write] [--free-only] [--no-recent] [--json]
                                         # deal 3 distinct trade-safe 6-layer hands with WCAG AA brand calibration & 8-deal anti-repeat memory
npx nibbo-cli gate [entry-or-dir] [--url <url>] [--hook claude|codex] [--max-rounds 3] [--static-only] [--shoot] [--json]
                                         # zero-dep headless Chrome 3-viewport audit (BR-01..BR-09) + static anti-slop/drift + Stop Hook mode
npx nibbo-cli media search|fetch <query> [--source studio|museum|wikimedia|all] [--kind cutout|photo] [--count 3] [--out assets/anchors]
                                         # search/download curated studio photos, 195k+ Open Museum CC0 works, or Wikimedia CC0/CC-BY
npx nibbo-cli media cutout <input> [output.webp] [--tolerance 36]
                                         # optional local transparent cutout cleaner for foreground feature objects
npx nibbo-cli media credits [--format html|markdown|text]
                                         # output clean single-line expandable footer photo credits
npx nibbo-cli icons fetch|scan ...       # fetch Simple Icons (brand) / Lucide (UI) SVGs locally

# Style Systems, Studio, Export & Multi-Turn Consistency
npx nibbo-cli init [--style brand-apple] [--agents claude,cursor,codex|all]
                                         # initialize .nibbo/ + DESIGN.md (7 Free work anonymously; 51 Pro require `nibbo login`)
npx nibbo-cli add <style-id> [--lang zh|en]
                                         # pull a specific Free or Pro style pack
npx nibbo-cli list [--kind all|web|app] [--refresh] [--offline] [--json]
                                         # list all 58 systems (7 Free + 51 Original Commercial Pro)
npx nibbo-cli recommend "<brief>" [--kind all|web|app] [--write-draft] [--open-flow] [--once] [--json]
                                         # score all 58 live systems, show Top 3 matches, optionally launch Flow
npx nibbo-cli flow [--port 4321] [--dir .] [--recommend id1,id2,id3] [--query "..."] [--once] [--no-open]
                                         # local visual design studio (Free saves locally; Pro verifies license server-side)
npx nibbo-cli login / token              # device-code browser login & print Pro Bearer token for CLI / Remote MCP
npx nibbo-cli sync                       # force refresh local catalog metadata from https://nibbo.jinglan.org/catalog.json
npx nibbo-cli lock [--entry index.html]  # lock approved Round-1 baseline into .nibbo/lock.json + primitives.md
npx nibbo-cli drift-check [file]         # catch off-palette hexes, font/radius drift, or missing landmarks on new pages
npx nibbo-cli check [--mobile] [--slop] [--browser] [--strict] [--json]
                                         # deterministic token, mobile pitfall & anti-slop scanner (--browser runs headless Chrome audit)
npx nibbo-cli theme add <name> --accent <color> [--bg <color>] [--mode dark]
                                         # derive a full WCAG AA theme from one brand color
npx nibbo-cli export [--to design-md,css,tailwind,ts,js,scss,wxss,flutter,swiftui,compose] [--out <dir>]
                                         # export tokens & themes to DESIGN.md + 9 web/mobile/mini-program stacks
npx nibbo-cli preview [path-or-url] [--port 4178]
                                         # multi-viewport live preview with safe-area guides & hot reload
npx nibbo-cli agents [list | sync] [--agents all] [--hooks]
                                         # inspect 18-agent compatibility table, sync rule files & install Claude Code Stop Hook
```

**Easiest setup:** tell your AI coding agent *"Read https://nibbo.jinglan.org/SKILL.md and set up Nibbo in this project."*

## Remote MCP (`https://nibbo.jinglan.org/mcp`)

Connect directly in Claude Code or Codex to expose `recommend_systems`, `list_styles`, `get_style_pack`, `audit_against_taste`, `export_tokens`, and `get_pattern_code` (7 Free systems work anonymously; 51 Original Commercial Pro systems require `Authorization: Bearer <token>` from `npx nibbo-cli login`):

```bash
# Free tier (7 free systems, no key needed)
claude mcp add --transport http nibbo https://nibbo.jinglan.org/mcp
codex mcp add nibbo --url https://nibbo.jinglan.org/mcp

# Pro tier (all 58 systems: 7 free + 51 original commercial Pro)
claude mcp add --transport http nibbo https://nibbo.jinglan.org/mcp --header "Authorization: Bearer $(npx -y nibbo-cli token)"
```

## Requirements & License

Node.js 18 or newer. Zero runtime dependencies. MIT License (`nibbo-cli`).

Support: support@jinglan.org · [Pricing](https://nibbo.jinglan.org/#pricing) · [Terms](https://nibbo.jinglan.org/terms) · [Privacy](https://nibbo.jinglan.org/privacy) · [Refunds](https://nibbo.jinglan.org/refund)
