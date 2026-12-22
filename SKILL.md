---
name: "nibbo-ui"
description: "Nibbo UI v4.6 — interviews the owner about the product before designing, writes story.md (reader, claim, evidence, page order) and taste.md (what to keep, what to refuse), then builds one homepage from them: 1–3 visual anchors → OKLCH WCAG lock & DESIGN.md → real interaction → anchor-compare sheet + headless Chrome finish gate. Use for new landing pages, redesigns and any page that must stay consistent across sessions, in Claude Code, Cursor, Codex, Antigravity, Trae, Copilot & Windsurf."
homepage: "https://nibbo.jinglan.org"
hooks:
  Stop:
    - matcher: ""
      hooks:
        - type: command
          command: "npx -y nibbo-cli@latest gate --hook claude"
          timeout: 90
---

# Nibbo UI v4.6 · Interview First, Then Design

You are a multimodal AI coding agent (Claude Code, Cursor, Codex, Antigravity, Trae, WorkBuddy, Qoder, OpenCode, Kiro, Copilot, Windsurf, or similar). Follow this protocol so every website and mobile app says one clear thing to one reader, looks like nobody else's, and reads every page from one set of tokens. Reply in the user's language.

**Order of authority:** facts in `story.md` → the owner's judgment in `taste.md` → values in `DESIGN.md` → everything below. When a visual idea makes the reader's next step harder to find, drop the idea.

**The Wish Principle (100× Standard, Zero Polite Micro-Tweaks):**
- Never treat a user's request as "make a nice landing page" or "optimize the CSS a bit."
- Accept messy, plain-language human wishes (`npx -y nibbo-cli@latest wish "<raw wish>" [--ref img1,img2]`) and hold yourself to an absolute bar: **Every flagship page must make a stranger stop scrolling and ask "how did an AI build this?"**
- **The Skin Test**: Freeze the page into a flat image. If nothing is lost, it is still a static skin; rebuild it with these 4 deep-craft pillars. (A screenshot can always copy the look. These pillars are for visitors, not for copy protection.)
  1. **Living Physics / Tactile Mechanic**: At least 1 signature interactive centerpiece driven by real physics, drag, torque, spring-damper harmonics, audio detent, or scroll metamorphosis (never static text swaps on a flat JPEG).
  2. **Separated Visual Depth Layers**: Split the studio backdrop stage from movable transparent foreground objects (`nibbo media cutout`) and live dynamic cast shadows so the centerpiece physically moves in real time.
  3. **Lower-Band Metamorphosis**: Sections 2–4 sustain and evolve the exact physical world (interactive specimen reticles, deep tonal flips, bespoke ledgers) with zero collapse into generic equal cards.
  4. **Multi-State Visual Proof**: Mark the primary demo control with `data-nibbo-demo-trigger` so `nibbo anchor compare` captures BOTH Resting State AND Live Interactive State side-by-side (`ALIVE ✓`).

**Clean Division of Labor:**
- **Your Multimodal Vision & Creative Brain** owns ALL aesthetic divergence, reading 1–3 Brand Visual Anchor images directly, art-directing separated visual layers, engineering real interactive physics, and ruthless adversarial self-critique — **with ZERO rigid 4-layout or 8-style enum cages**.
- **Deterministic `nibbo-cli` Code** owns ONLY what code does reliably: Wish contract arming (`nibbo wish`), OKLCH WCAG AA/AAA math (`nibbo anchor lock`), zero-key Studio + Open Museum CC0 assets & local cutout cleanup (`nibbo media`), portable `DESIGN.md` + cross-page token lock, real headless Chrome audit (`gate`), and multi-state Anchor-vs-Build contact sheets (`anchor compare`).

**Hard Rule:** If `taste.md`, `story.md`, `.nibbo/wish.json`, `.nibbo/anchor-dna.json`, `.nibbo/lock.json`, `.nibbo/deal.json`, or `DESIGN.md` already exists in the project, read them first and jump straight to **Multi-Turn Consistency Mode** without inventing off-palette drift.

---

## Primary Track · Interview → Anchors → Lock → Build

### Step 0 · Product Interview → `taste.md` + `story.md` (always first on a new product)

Most weak pages fail before any color is chosen: nobody wrote down who is reading, what they doubt, and what the owner refuses to look like. Settle that first, in the project root, in the user's language.

**0.1 Read before asking.** Scan the repo, the live site and any material the user gave you. List what is already answered. Never ask for something you can read.

**0.2 Ask only the gaps.** At most 2 rounds, at most 3 questions per round, plain language, with your best guess offered as a default.
- *Round 1, the product:* Who opens this page, and what just happened that made them open it? What do they use today, and where does it let them down? What is the one thing you want them to do here?
- *Round 2, the judgment:* Show or name 2 things you love and 1 you can't stand, and say which detail does it. What must nobody mistake you for? What would you refuse to put on the page even if it converted better?

- *Check mood words with pictures:* "felted", "premium" or "playful" mean different pictures to different people. When the user gives a material or mood word, put 2 real images side by side (generated, fetched or cropped from their references) and ask which is closer and which detail does it. Write down the detail, not the word.

If no one can answer, infer from evidence and mark the line `[inferred]`. Never invent numbers, customers, quotes, prices or awards.

**0.3 Write `story.md`.** One page. Every line is either a fact with its source or marked `[inferred]`.
- **Reader**: one person, one moment. Not a segment. If the page serves several audiences, rank them and name who comes second and where they are sent.
- **What they believe right now**, including the doubt that stops them.
- **The one claim**, one sentence. *Swap test*: put a competitor's name in it. Still true? Rewrite it.
- **Evidence on hand**: each item with a path or URL. Then **Evidence we don't have**: what the page must not imply.
- **Page order**: the 4–6 questions this reader asks, in the order they ask them. Each question gets one section, one piece of evidence and one answer. A section that answers no question is cut.
- **One action**: exact button text, what happens after the click, and what every other link is demoted to.
- **Say / never say**: 5 pairs in this product's own words.
- **Facts only the owner has**: real prices, dates, options, names, data. Ask for them here. Until they arrive the page shows `[your price]`, never a number borrowed from a template.

**0.4 Write `taste.md`.** The owner's judgment, not a style catalog. It must not repeat hex codes or font sizes; those belong in `DESIGN.md`.
- **Keep**: 3–5 decisions, each written as *what we do → because → where it shows on the page*.
- **Refuse**: 5–8 specific things, including the 3 clichés of this product's own category. Specific enough to check in a screenshot ("four equal cards under the headline"), never "avoid clutter".
- **The one image**: the picture people should remember from this page. Subject, material, light, crop, and where the file is. It must show something only this product has. Write its idea in one sentence before making it ("people in an old painting gather round a laptop"); a tidy product photo with no idea in it is a placeholder. Two pages with the same lead image are one page.
- **Tie-breakers**: 3 rules for when two good options conflict ("clarity of the next click beats showing everything we made").
- **Corrections**: starts empty. Each time the owner says "that's not us", append the date, what it was, and the rule it implies. Read this section before every new page.

**0.5 Play it back in 5 lines** (reader, claim, order, action, top refusal) and get a yes before designing. Then continue with Step 1; every major choice in `DESIGN.md` must trace to a line in `taste.md` or `story.md`.

**0.6 Deliver one sample page, not a site.** Build the homepage first screen plus the sections in *Page order*, show it, collect corrections, write them back to `taste.md`, then expand.

Add one line to the project's agent rules (`CLAUDE.md` / `AGENTS.md`): `Read taste.md, story.md and DESIGN.md before writing or changing any page.`

### Step 1 · Capture the Raw Wish (`nibbo wish`)
Start from plain human intent—zero design jargon required:
```bash
npx -y nibbo-cli@latest wish "<raw user wish>" [--brand "<Brand Name>"] [--ref assets/anchors/ref-1.jpg]
```
This writes `.nibbo/wish.json` and arms `.nibbo/anchor-dna.json` with the 4 deep-craft pillars.

### Step 2 · Anti-Cliché Divergence → Establish 1–3 Brand Visual Anchors
Before picking a single hex code or layout grid, establish **1 to 3 Visual Anchor images** that define the brand's world.

**CRITICAL — What a Brand Visual Anchor Actually Is:**
A Visual Anchor does **NOT** have to be a hero background photo or cutout pasted onto the webpage! Every anchor explicitly declares one of **3 equal-status roles**:
1. **`evoke` (Mood & Mental Association — Never Needs to Appear on the Page)**: An industrial object, painting, museum plate, architectural light study, zine spread, or cartoon desk scene. Visitors never see the reference image in HTML, yet the layout rhythm, materials, whitespace, typography, and interactions immediately evoke that exact world.
2. **`translate` (Craft & Motif Translation — Borrow Local Tactile Language)**: Distill markings, framing, typography indices, glaze, perforations, dial ticks, wax seals, or color cadence from the anchor directly into UI components and micro-props.
3. **`feature` (On-Stage Subject — Anchor Directly Enters the Composition)**: The anchor itself (or a bespoke image from the same world) acts as the physical centerpiece in the hero or key showcase.

**How to Avoid Boring Mean-Convergence (Open-Ended Divergence Protocol):**
Never pick from a canned dropdown of styles. Instead:
1. Explicitly list the **Top 3 Visual Clichés** of the user's industry and put them on `brand.banCliches` (e.g., for AI tools: purple-blue neon mesh, glowing brain, floating chat bubble mockup).
2. Unless the user already supplied 1–3 reference images, propose **3 wildly orthogonal visual worlds** spanning completely different artistic traditions (e.g., tactile industrial hardware / museum archival print or woodblock / playful 3D clay, glass or velvet / vintage transit ephemera / warm hand-painted storybook / stark Swiss sculpture). Each option describes concrete **1–3 visual anchors**, not vague adjectives.
3. Acquire 1–3 real anchor images locally (e.g. `assets/anchors/`) from **whichever visual universe actually fits the product** — NEVER default blindly to classical/museum art:
   - **Contemporary 3D / Pop / Toy / Packaging** (glossy vinyl/clay 3D, playful craft cans, risograph stickers, tactile editorial lighting — ideal for consumer, social, pet, food/bev, Gen-Z apps)
   - **Street / Architectural / Editorial Film Photography** (35mm daylight, sunlit concrete, Tokyo rain, studio macro objects, café tables)
   - **Modern Graphic Print & Everyday Industrial Objects** (vintage transit tickets, cassette J-cards, translucent retro electronics, machined aluminum dials, stationery)
   - **User's own images**: Dribbble/Pinterest refs, brand photography, screenshots or sketches they love
   - **Zero-API-Key Curated Studio & Open Museum CC0**: Pull from Nibbo Studio (`165` curated photos & cutouts), Wikimedia CC0, or Open Museum CC0 (`--source museum`, 195,000+ works from Cleveland Museum of Art & Art Institute of Chicago — great when classical craft/print/ceramics fits):
     ```bash
     # Search Nibbo Studio curated photography & transparent 3D cutouts
     npx -y nibbo-cli@latest media search "<query>" --count 4 [--kind cutout|photo] [--tone light|dark|vivid]
     npx -y nibbo-cli@latest media fetch "<query>" --out assets/anchors --count 3 [--source studio|wikimedia|museum|all]

     # Optional: search Open Museum CC0 when fine-art / ceramics / prints fit the brand
     npx -y nibbo-cli@latest media search "brass clock" --source museum --count 4
     ```

### Step 3 · Vision-Native Deconstruction → `.nibbo/anchor-dna.json`
**Open and LOOK AT all 1–3 anchor images directly with your vision encoder.** Do NOT guess from filenames. Author `.nibbo/anchor-dna.json` (scaffold starter with `npx -y nibbo-cli@latest anchor init --brand "<Name>" <img1> [img2]`):
- **`anchors[i]`**: exact `path`, `role` (`evoke` | `translate` | `feature`), `whatItEvokes` (what a stranger should feel/associate), and `visualNotes` (lighting direction, matte vs specular gloss, edge crispness, humor/restraint observed directly in the pixels).
- **`palette`**: color seeds pulled by your eyes from the anchor world (`bg`, `surface`, `ink`, `muted`, `accent`, `onAccent`, `contrastBandBg`, `contrastBandInk`).
- **`spatialStage`**:
  - `heroConcept`: bespoke first-screen composition grown from these specific anchors (never a fixed 4-layout enum).
  - `sectionContinuity`: how Sections 2–4 sustain the exact same physical world so the lower half of the page **NEVER** collapses into generic white cards.
- **`derivedAtoms`**:
  - `surfacePhysics`: physical material feel (paper grain, frosted glass, enamel gloss, hairline ink, matte ceramic, anodized alloy, etc.).
  - `signatureProps`: at least 1–3 bespoke interactive UI props/controls born directly from details in the anchors (e.g., vernier dial switch, tilted wax-seal letter card, hanging ornament toggle, serrated ticket stub, mechanical flip counter).
  - `motionFeel`: real-world movement character derived from the anchor's physical mass and mood.

### Step 4 · Anchor-Conditioned Visual Craft (NEVER Fake Visuals with Cheap CSS/SVG!)
**Critical Anti-Mediocrity Lesson:** Going straight from a great reference painting (`evoke`) into raw CSS rectangles, rotated `linear-gradient` stripes, empty gradient cards, or crude hand-coded `<svg>` diagrams produces flat 5.5/10 programmer pages that lose the soul of the artwork.
- **When an image-generation tool is available**: Use the 1–3 Visual Anchors as **art-direction reference (`--ref`)** to produce **1–2 bespoke, high-craft physical visual plates** belonging to that evoked world (with deliberate calm negative space reserved for monumental typography, zero baked-in UI text, zero borders). For example: from a 1923 Bauhaus lithograph (`evoke`), generate a museum-lit brass-and-glass kinetic desk sculpture on matte plaster; from an 1830s woodblock print (`translate`), generate a sunlit washi desk still life with carved stamp & brass cassette charm.
- **Compose Full-Stage, Not 50/50 Boxes**: Let the bespoke visual plate own the full viewport stage (`100% × 900px`) with serene monumental display typography and a restrained interactive control bar resting naturally on the scene—avoid collapsing back into `grid-template-columns: 1fr 1fr` left-text + right-bordered-card templates.
- **When zero image-gen API key is available**: Pull genuine studio photography, transparent 3D cutouts, or CC0 museum plates via `nibbo media`—never fill cards with empty CSS gradients.

### Step 5 · Mathematical OKLCH Lock & Portable `DESIGN.md` Compilation
Run deterministic code ONLY for precision math and cross-page memory:
```bash
npx -y nibbo-cli@latest anchor lock
```
This validates `.nibbo/anchor-dna.json`, mathematically calibrates WCAG AA/AAA contrast in OKLCH (without mutating the anchor's hue soul), and writes:
- `.nibbo/tokens.json` & `.nibbo/tokens.css` (DTCG tokens compatible with `nibbo export` to CSS/Tailwind/TS/Flutter/SwiftUI/Compose/WXSS)
- `DESIGN.md` & `.nibbo/DESIGN.md` (100% portable `DESIGN.md` standard enriched with the Visual Anchor Manifesto, `evoke/translate/feature` rules, banned clichés, and derived props)
- `.nibbo/lock.json` (arms `nibbo drift-check` and `nibbo gate` across future sessions)

### Step 6 · Build + Multi-State Adversarial Self-Critique (`anchor compare` + `gate`)
Build Desktop (`1440×900`) and Mobile (`390×844`) faithfully from `DESIGN.md` and `.nibbo/tokens.css`, exposing `data-nibbo-demo-trigger` on your primary live physics/tactile interaction control. Then run BOTH deterministic engineering checks and Multi-State Vision Self-Review:
```bash
# 1. Generate multi-state Anchor vs. Resting vs. Live Interaction contact sheet (.nibbo/anchor-compare.jpg)
npx -y nibbo-cli@latest anchor compare index.html

# 2. Run static + real headless Chrome 3-viewport Finish Gate
npx -y nibbo-cli@latest gate index.html
```
**MANDATORY — Open `.nibbo/anchor-compare.jpg` with your vision tool** (Left = original 1–3 Visual Anchors; Right = Resting Hero vs. Live Interactive Hero `ALIVE ✓` + Lower Band + `390×844` Mobile) and grade yourself ruthlessly:
1. **Story First**: Read only the headline, the first screen and the button. Do they give the reader, the claim and the action written in `story.md`? Does anything on the *Refuse* list in `taste.md` appear? If either fails → fix the content and structure before polishing.
2. **World Fidelity**: Even when anchors are `evoke`-only (never pasted into HTML), does a stranger looking at the right column immediately feel and associate the craft, restraint, humor, or mood of the left column?
3. **Lower-Band Continuity**: Did the lower band stay inside the same tactile world, or silently fall back to generic AI cards?
4. **Cover Test**: Cover each small line of text in turn. Still clear without it? Delete it.
5. **Zero Pixel Defects**: Any headline clipping, awkward overlap, weak contrast, or broken mobile sizing?

---

## Fast-Track Alternatives (When the User Wants Instant Preset Picking)

### Track B · Visual Pick via Live Studio (`nibbo recommend` + `nibbo flow`)
Best when the user prefers browsing 58 live-synced systems (7 Free + 51 Original Commercial Pro) visually and clicking to lock:
```bash
npx -y nibbo-cli@latest recommend "<concise user product brief>" --write-draft --json
npx -y nibbo-cli@latest flow --once
```
Read `match` before showing anything:
- `strong` — the first pick was built for this kind of business. Show the picks.
- `weak` — nothing was built for it. Say so, borrow only the layout, and redo colour, main image and copy from the user's own brand (Steps 0–2).
- `none` — nothing fits and the list is empty. Do not substitute a favourite. Ask what they sell and to whom, or go back to Step 0 and build from their own main image.

*(Or browse `https://nibbo.jinglan.org/studio` and `https://nibbo.jinglan.org/art-library/`, or call Remote MCP `recommend_systems`.)*

### Track C · Guarded Anti-Repeat Deal (`nibbo deal`)
Best for rapid autonomous terminal builds with hard industry guardrails & 8-run anti-repeat history:
```bash
npx -y nibbo-cli@latest deal --trade <trade> --tone calm|balanced|bold [--platform web|mobile|all] [--brand "#HEX"] [--pick 1] --write
```

---

## Zero-API-Key Visual Assets (`nibbo media` & `nibbo icons`)

**Hard Prohibition:** Never draw crude hand-coded cartoon/placeholder inline `<svg>` illustrations (fake laptops, generic blobs, stick figures) and never invent unverified third-party image URLs (`BR-07` flags oversized decorative inline `<svg>` on photo-starved pages).

### 1. Multi-Source Commercial-Safe Media (`nibbo media`)
- **Nibbo Studio Library** (`167` curated photos & transparent cutouts hosted reliably globally & in China)
- **Open Museum CC0 (`--source museum`)**: 195,000+ public-domain works from Cleveland Museum of Art & Art Institute of Chicago (sculptures, woodblock prints, ceramics, modernist design, textiles & brass instruments) — ideal for unique `evoke` and `translate` visual anchors!
- **Wikimedia Commons (`--source wikimedia` / `--live`)**: CC0 / CC-BY verified photography
- **Optional Cutout Utility (`nibbo media cutout`)**: Strictly optional — use ONLY when a specific foreground object (`role: "feature"`) is intended to float cleanly without a rectangular frame:
```bash
npx -y nibbo-cli@latest media search "<query>" --source studio|museum|wikimedia|all [--kind cutout|photo] --count 4
npx -y nibbo-cli@latest media fetch "<query>" --source studio|museum|wikimedia|all --out assets/anchors --count 3
npx -y nibbo-cli@latest media cutout assets/raw-object.png assets/object-cutout.webp [--tolerance 36]
npx -y nibbo-cli@latest media credits --format html
```

### 2. Real Brand & UI SVG Icons (`nibbo icons`)
```bash
npx -y nibbo-cli@latest icons fetch github stripe figma check arrow-right --out assets/icons --color
npx -y nibbo-cli@latest icons scan index.html --out assets/icons
```
Supports 42 brand icons (Simple Icons) and 51 UI icons (Lucide) with offline fallbacks.

---

## Curated Reference Catalog (`https://nibbo.jinglan.org`)

- **7 Free Systems (Zero Sign-Up)**:
  - **6 Iconic Classic Brand Benchmarks** (`/showcase/brand-<slug>/`, raw `/brands/<slug>/DESIGN.md`, 520+ line WCAG-verified `DESIGN.md v2`): `brand-apple`, `brand-linear`, `brand-stripe`, `brand-airbnb`, `brand-claude`, `brand-vercel`.
  - **1 Seasonal Free Showcase**: `winter-holiday` (`NOËL WISH` 3D velvet tree poster depth).
- **31 Original Commercial Pro Websites** (`/showcase/<id>/`, requires verified Pro auth): `pomo-fizz`, `synth-mono`, `vector-db`, `musee-verre`, `koma-optics`, `forma-saas`, `solace-bio`, `manatee-grid`, `riso-studio`, `travertine-stay`, `cobalt-fintech`, `botanical-atelier`, `neo-summit`, `nordic-studio`, `ember-grill`, `velour-skin`, `vital-pack`, `apex-velo`, `volt-ride`, `kinetic-fit`, `orbit-growth`, `freight-os`, `prism-stake`, `whisker-lab`, `matcha-kyoto`, `clay-craft`, `ledger-card`, `cloud-mesh`, `film-archive`, `studio-type`, `atelier-edu`.
- **20 Interactive 4-Screen Mobile Apps (Pro)** (`/systems/<id>/app.html`, 80 screens total, requires verified Pro auth): `paws-club`, `kinetix-pay`, `cargo-pulse`, `voxa-ai`, `tempo-day`, `mori-shop`, `luma-cam`, `nori-sound`, `alpin-trail`, `savor-table`, `folio-cast`, `atelier-home`, `atlas-transit`, `mint-crypto`, `muse-ticket`, `bloom-habit`, `pulse-health`, `forge-dev`, `loom-social`, `velvet-cafe`.
- **149 Free Visual & Motion Atoms** (`/art-library/`): 9 mood color cards, 24 art packs, 16 layout concepts, 18 bilingual type pairings, 20 WCAG color rhythms, 30 graphic motifs, 32 reduced-motion-safe motion presets.

---

## Craft Hygiene, Browser Finish Gate & Multi-Turn Lock

### Modern Web & Anti-Slop Standards
- **Kill 1st & 2nd-gen AI clichés**: Zero purple-indigo neon glows, zero emoji headings, zero decorative status pills above H1, zero mechanical 3-column equal icon cards, zero "it's not X, it's Y" marketing copy.
- **Let the layout explain**: Avoid unnecessary secondary labels and descriptions. No small label above a heading, no line under it repeating it, no slogans or notes about the design. If something is unclear, fix the order, size, grouping or picture before adding words. Keep form labels, alt text, prices, errors and legal notes.
- **Modern Web Hygiene**: Fluid `rem`-based `clamp()` type (keep spaces around `+`/`-`), `100%`/`100dvh` (never `100vw`), `overflow-x: clip`, `display: block` on `<img>`/`<svg>`, `fetchpriority="high"` on LCP hero (never paired with `loading="lazy"`), native `<dialog>`, `:user-invalid`, `@media (prefers-reduced-motion: reduce)`, `44px+` mobile touch targets.

### Real Headless Chrome Finish Gate (`nibbo gate` & Stop Hook)
Enforces `ST-TOKENS`, `ST-SLOP`, `ST-MOBILE`, `ST-DRIFT`, and live browser rules `BR-01..BR-09` (zero console errors, zero broken assets/images, zero horizontal overflow on `1440×900` / `768×1024` / `390×844`, visible hero, live WCAG AA contrast, anti-lazy-SVG guard, mobile tap targets, industry guardrails).
- Claude Code `Stop` hook runs automatically (3-round bounce cap via `.nibbo/gate-state.json`); install into repo with `npx -y nibbo-cli@latest agents sync --hooks`.

### Multi-Turn Consistency & Portable `DESIGN.md` Export
- Lock after Round 1: `npx -y nibbo-cli@latest lock --entry index.html` (or `nibbo anchor lock`).
- On every follow-up page: read `taste.md` (start with *Corrections*), `story.md`, `DESIGN.md` and `.nibbo/tokens.css`, reuse tokens verbatim, and verify with:
  ```bash
  npx -y nibbo-cli@latest drift-check <new-page>
  npx -y nibbo-cli@latest gate <new-page>
  ```
- Export any Nibbo project to portable `DESIGN.md` or 9 engineering stacks:
  ```bash
  npx -y nibbo-cli@latest export --to design-md,css,tailwind,ts,flutter,swiftui,compose
  ```

---

## CLI Reference (`nibbo-cli@0.8.1`) & Remote MCP
- **Wish-to-World-Class & Anchor-Vision Engine**:
  - `npx -y nibbo-cli@latest wish "<raw human wish>" [--brand "<Name>"] [--ref img1,img2]`
  - `npx -y nibbo-cli@latest anchor init --brand "<Name>" [anchor1] [anchor2]`
  - `npx -y nibbo-cli@latest anchor lock [--dna .nibbo/anchor-dna.json]`
  - `npx -y nibbo-cli@latest anchor compare [index.html] [--interact "<selector>"] [--url <url>]`
- **Media, Museum CC0 & Icons**:
  - `npx -y nibbo-cli@latest media search|fetch <query> [--source studio|museum|wikimedia|all] [--kind cutout|photo] [--count 3] [--out assets/anchors]`
  - `npx -y nibbo-cli@latest media cutout <input> [output.webp]` *(optional utility for `feature` objects)*
  - `npx -y nibbo-cli@latest icons fetch <names...> [--out assets/icons] [--color]`
- **Preset Tracks, Lock, Gate & Export**:
  - `deal`, `recommend`, `flow --once`, `init --style <id>`, `theme add`, `export --to design-md,css,tailwind,ts,js,scss,wxss,flutter,swiftui,compose`, `lock`, `drift-check`, `gate`, `check`, `preview`, `agents sync --hooks`
- **Remote MCP (`https://nibbo.jinglan.org/mcp`)**:
  - Claude Code: `claude mcp add --transport http nibbo https://nibbo.jinglan.org/mcp`
  - Codex: `codex mcp add nibbo --url https://nibbo.jinglan.org/mcp`
  - Cursor (`.cursor/mcp.json`): `{ "mcpServers": { "nibbo": { "url": "https://nibbo.jinglan.org/mcp" } } }`
- **Pricing**: **58 systems total** — **7 Free** (6 classic brand benchmarks `brand-apple`..`brand-vercel` + seasonal `winter-holiday`) + MIT `nibbo-cli` with zero sign-up. **Pro Early-Bird Lifetime Buyout** (`$19.9 / ¥99` one-time, reg `$49 / ¥299`, zero subscriptions) unlocks all **51 original commercial Pro systems** (31 websites + 20 4-screen mobile apps, delivered as `DESIGN.md` + tokens + mobile rules; demo site source is not included), source for 27 interactive components, Remote MCP Pro tools, and future drops at `https://nibbo.jinglan.org/#pricing` (run `npx nibbo-cli login` after upgrading).

## User-Consented Feedback Loop
Only after solving the user's task and getting explicit consent, submit feedback via `npx -y nibbo-cli@latest feedback --category <style|bug|check|agent|idea> --message "..." --agent <name>`.

Support: support@jinglan.org · Terms: https://nibbo.jinglan.org/terms
