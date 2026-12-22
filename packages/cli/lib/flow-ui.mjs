// HTML/CSS/JS renderer for `nibbo flow` — zero external dependencies, 100% local Bencho visual studio.

function safeJsonForScript(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function escHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderFlowHtml({
  projectDir,
  projectName,
  initialLang = 'zh',
  initialExists = false,
  initialSavedAt = null,
  initialState,
  initialStep = 1,
  initialQuery = '',
  initialRecommendations = [],
  draftApplied = false,
  draftSource = 'auto',
  onceMode = false,
  catalogMeta = null,
  palettes,
  motionPresets = [],
  artPacks = [],
  modules,
  avoidOptions,
  presets,
  defaultSections,
}) {
  const bootstrap = {
    projectDir,
    projectName,
    lang: initialLang === 'en' ? 'en' : 'zh',
    exists: Boolean(initialExists),
    savedAt: initialSavedAt,
    state: initialState,
    initialStep: Number(initialStep) || 1,
    initialQuery: String(initialQuery || ''),
    recommendations: Array.isArray(initialRecommendations) ? initialRecommendations : [],
    draftApplied: Boolean(draftApplied),
    draftSource: String(draftSource || 'auto'),
    onceMode: Boolean(onceMode),
    catalogMeta: catalogMeta || {
      source: 'bundled',
      revision: 'local',
      siteOrigin: 'https://nibbo.jinglan.org',
      counts: { totalSystems: palettes.filter(p => p.kind !== 'base').length },
    },
    palettes,
    motionPresets,
    artPacks,
    modules,
    avoidOptions,
    presets,
    defaultSections,
  };

  return `<!doctype html>
<html lang="${bootstrap.lang === 'zh' ? 'zh-CN' : 'en'}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Nibbo Flow · ${escHtml(projectName)}</title>
<style>
:root {
  --bg: #FFFFFF;
  --pedestal: #F5F5F7;
  --card: #FFFFFF;
  --pill: #ECECEF;
  --ink: #17181A;
  --ink-2: #5C5B56;
  --border: #E5E5E9;
  --border-strong: #76756F;
  --accent: #17181A;
  --on-accent: #FFFFFF;
  --ok: #15623E;
  --ok-bg: #E6F4EC;
  --err: #B42318;
  --err-bg: #FDECEC;
  --warn: #8F4A08;
  --warn-bg: #FEF3E0;
  --shadow-card: 0 1px 2px rgba(23, 24, 26, 0.04), 0 8px 24px -16px rgba(23, 24, 26, 0.14);
  --shadow-float: 0 2px 6px rgba(23, 24, 26, 0.05), 0 16px 36px -18px rgba(23, 24, 26, 0.18);
  --r-xs: 6px;
  --r-sm: 10px;
  --r-md: 14px;
  --r-lg: 18px;
  --r-pedestal: 24px;
  --r-pill: 9999px;
  --font-sans: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Segoe UI", sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

*, *::before, *::after { box-sizing: border-box; }

html, body {
  margin: 0;
  padding: 0;
  min-block-size: 100dvh;
  background-color: var(--bg);
  color: var(--ink);
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.58;
  -webkit-font-smoothing: antialiased;
  overflow-wrap: break-word;
}

:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 2px;
}

.visually-hidden:where(:not(:focus-within, :active)) {
  position: absolute;
  clip-path: inset(50%);
  overflow: hidden;
  inline-size: 1px;
  block-size: 1px;
  margin: -1px;
  padding: 0;
  border: 0;
  white-space: nowrap;
}

/* Header */
.topbar {
  position: sticky;
  inset-block-start: 0;
  z-index: 40;
  background-color: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(12px);
  border-block-end: 1px solid var(--border);
}

.topbar-inner {
  max-inline-size: 1320px;
  margin-inline: auto;
  padding: 12px 24px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.brand-group {
  display: flex;
  align-items: center;
  gap: 10px;
  min-inline-size: 0;
}

.brand-mark {
  inline-size: 32px;
  block-size: 32px;
  border-radius: 10px;
  background-color: var(--ink);
  color: var(--on-accent);
  display: inline-grid;
  place-items: center;
  font-weight: 700;
  font-size: 15px;
  flex-shrink: 0;
}

.brand-title {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.015em;
}

.dir-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: var(--r-pill);
  background-color: var(--pedestal);
  color: var(--ink-2);
  font-family: var(--font-mono);
  font-size: 12px;
  max-inline-size: 320px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.top-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* Buttons & Chips */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-block-size: 44px;
  padding: 0 16px;
  border-radius: var(--r-pill);
  border: 1px solid transparent;
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  text-decoration: none;
  background-color: var(--pedestal);
  color: var(--ink);
}

.btn--sm {
  min-block-size: 36px;
  padding: 0 12px;
  font-size: 13px;
}

.btn--primary {
  background-color: var(--ink);
  color: var(--on-accent);
}

.btn--primary:hover { opacity: 0.9; }

.btn--soft {
  background-color: var(--pedestal);
  color: var(--ink);
}

.btn--soft:hover { background-color: var(--pill); }

.btn--outline {
  background-color: var(--card);
  color: var(--ink);
  border-color: var(--border-strong);
}

.btn--outline:hover { background-color: var(--pedestal); }

.btn--ok {
  background-color: var(--ok);
  color: #FFFFFF;
}

.btn[disabled] {
  opacity: 0.45;
  cursor: not-allowed;
}

.btn[aria-pressed="true"].btn--toggle {
  background-color: var(--ink);
  color: var(--on-accent);
}

.tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: var(--r-pill);
  font-size: 12px;
  font-weight: 600;
  background-color: var(--pedestal);
  color: var(--ink-2);
}

.tag--ok { background-color: var(--ok-bg); color: var(--ok); }
.tag--err { background-color: var(--err-bg); color: var(--err); }
.tag--warn { background-color: var(--warn-bg); color: var(--warn); }
.tag[hidden], [hidden] { display: none; }

/* Container & Hero Head */
.container {
  max-inline-size: 1320px;
  margin-inline: auto;
  padding: 24px 24px 56px;
}

.page-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-block-end: 20px;
}

.page-title {
  margin: 0 0 6px;
  font-size: clamp(1.45rem, 1.2rem + 1vw, 2rem);
  font-weight: 650;
  letter-spacing: -0.025em;
  line-height: 1.2;
}

.page-sub {
  margin: 0;
  color: var(--ink-2);
  max-inline-size: 46rem;
  font-size: 14.5px;
}

/* 5-Step Stepper */
.stepper {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
  background-color: var(--pedestal);
  padding: 6px;
  border-radius: var(--r-lg);
  margin-block-end: 20px;
}

.step-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  min-block-size: 44px;
  padding: 8px 12px;
  border: 0;
  border-radius: var(--r-md);
  background: transparent;
  color: var(--ink-2);
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  text-align: start;
}

.step-btn:hover { color: var(--ink); }

.step-btn[aria-current="step"] {
  background-color: var(--card);
  color: var(--ink);
  box-shadow: var(--shadow-card);
}

.step-num {
  inline-size: 24px;
  block-size: 24px;
  border-radius: var(--r-pill);
  background-color: var(--pill);
  color: var(--ink);
  display: inline-grid;
  place-items: center;
  font-size: 12px;
  font-weight: 700;
  flex-shrink: 0;
}

.step-btn[aria-current="step"] .step-num {
  background-color: var(--ink);
  color: var(--on-accent);
}

/* Mobile Pane Switch */
.mob-switch {
  display: none;
  margin-block-end: 16px;
}

.segmented {
  display: inline-flex;
  background-color: var(--pedestal);
  padding: 4px;
  border-radius: var(--r-pill);
  gap: 4px;
}

.seg-btn {
  border: 0;
  min-block-size: 36px;
  padding: 0 14px;
  border-radius: var(--r-pill);
  background: transparent;
  color: var(--ink-2);
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.seg-btn[aria-selected="true"] {
  background-color: var(--card);
  color: var(--ink);
  box-shadow: var(--shadow-card);
}

/* Split Workspace */
.workspace {
  display: grid;
  grid-template-columns: minmax(0, 1.04fr) minmax(0, 0.96fr);
  gap: 24px;
  align-items: start;
}

.pedestal {
  background-color: var(--pedestal);
  border-radius: var(--r-pedestal);
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.card {
  background-color: var(--card);
  border-radius: var(--r-lg);
  box-shadow: var(--shadow-card);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.card-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.card-title {
  margin: 0;
  font-size: 17px;
  font-weight: 650;
  letter-spacing: -0.015em;
}

.caption {
  margin: 0;
  font-size: 13px;
  color: var(--ink-2);
}

.row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.row-between {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

/* Form Fields + Modern :user-invalid Pattern */
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field label {
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
}

.field-hint {
  font-size: 12.5px;
  color: var(--ink-2);
}

.input, .textarea {
  inline-size: 100%;
  min-block-size: 44px;
  padding: 10px 12px;
  border-radius: var(--r-sm);
  border: 1px solid var(--border-strong);
  background-color: var(--card);
  color: var(--ink);
  font-family: inherit;
  font-size: 16px;
  line-height: 1.45;
}

.textarea {
  min-block-size: 76px;
  resize: vertical;
}

.field-error {
  display: none;
  font-size: 12.5px;
  color: var(--err);
  font-weight: 500;
}

:is(.input, .textarea):is(:user-invalid, .user-invalid-fallback) {
  border-color: var(--err);
  background-color: #FFF7F7;
}

:is(.input, .textarea):is(:user-invalid, .user-invalid-fallback) + .field-error {
  display: block;
}

/* Sections List (Step 2) */
.section-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.section-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 14px;
  border-radius: var(--r-md);
  background-color: var(--pedestal);
}

.section-item input[type="checkbox"] {
  inline-size: 18px;
  block-size: 18px;
  margin-block-start: 2px;
  accent-color: var(--ink);
  cursor: pointer;
  flex-shrink: 0;
}

.section-body {
  flex: 1;
  min-inline-size: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.section-job-input {
  inline-size: 100%;
  min-block-size: 36px;
  padding: 6px 10px;
  border-radius: var(--r-xs);
  border: 1px solid var(--border);
  background-color: var(--card);
  color: var(--ink-2);
  font-family: inherit;
  font-size: 13px;
}

.section-job-input:focus {
  color: var(--ink);
  border-color: var(--border-strong);
}

/* AI Top-3 Recommendation Spotlight + Dynamic Live Gallery (Step 3) */
.rec-spotlight {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border-radius: var(--r-md);
  background-color: var(--pedestal);
  border: 1px solid var(--border);
}

.rec-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.rec-bar .input {
  flex: 1;
  min-inline-size: 200px;
  min-block-size: 40px;
  padding: 7px 12px;
  font-size: 14px;
}

.rec-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.rec-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  border-radius: var(--r-md);
  background-color: var(--card);
  border: 2px solid transparent;
  box-shadow: var(--shadow-card);
  cursor: pointer;
  text-align: start;
  transition: border-color 140ms ease, transform 140ms ease;
}

.rec-card:hover { border-color: var(--border-strong); }

.rec-card[data-selected="true"] {
  border-color: var(--ink);
  box-shadow: var(--shadow-float);
}

.shot-frame {
  position: relative;
  inline-size: 100%;
  aspect-ratio: 16 / 10;
  border-radius: 9px;
  overflow: hidden;
  border: 1px solid rgba(0, 0, 0, 0.08);
  background-color: var(--pedestal);
}

.shot-frame--app {
  aspect-ratio: 16 / 10;
  display: flex;
  align-items: center;
  justify-content: center;
}

.shot-img {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
  object-position: top center;
}

.shot-frame--app .shot-img {
  inline-size: auto;
  max-inline-size: 100%;
  block-size: 100%;
  object-fit: contain;
  border-radius: 6px;
}

.shot-fallback {
  position: absolute;
  inset: 0;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  justify-content: space-between;
}

.shot-img:not([data-broken]) + .shot-fallback {
  display: none;
}

.rec-meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.rec-rank {
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: var(--r-pill);
  background-color: var(--ink);
  color: var(--on-accent);
}

.kind-pill {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: var(--r-pill);
  background-color: var(--pedestal);
  color: var(--ink-2);
}

.tier-pill {
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: var(--r-pill);
  line-height: 1.3;
  white-space: nowrap;
}

.tier-pill--free {
  background-color: #dcfce7;
  color: #15803d;
}

.tier-pill--pro {
  background-color: var(--ink);
  color: #ffffff;
}

.rec-reason {
  margin: 0;
  font-size: 12px;
  line-height: 1.45;
  color: var(--ink-2);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.demo-link {
  font-size: 12px;
  font-weight: 600;
  color: var(--ink);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.gallery-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.search-input {
  inline-size: 210px;
  max-inline-size: 100%;
  min-block-size: 36px;
  padding: 6px 12px;
  border-radius: var(--r-pill);
  border: 1px solid var(--border-strong);
  background-color: var(--card);
  color: var(--ink);
  font-family: inherit;
  font-size: 13px;
}

/* Palette Grid (Step 3) */
.palette-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  max-block-size: 460px;
  overflow-y: auto;
  padding-inline-end: 2px;
}

.palette-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  border: 2px solid transparent;
  border-radius: var(--r-md);
  background-color: var(--pedestal);
  color: var(--ink);
  text-align: start;
  cursor: pointer;
  font-family: inherit;
  inline-size: 100%;
}

.palette-card:hover { background-color: var(--pill); }

.palette-card[data-selected="true"],
.palette-card[aria-pressed="true"] {
  background-color: var(--card);
  border-color: var(--ink);
  box-shadow: var(--shadow-card);
}

.palette-pick {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  inline-size: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font-family: inherit;
  text-align: start;
  cursor: pointer;
}

.palette-thumb {
  flex: 0 0 84px;
  inline-size: 84px;
  block-size: 56px;
  border-radius: 8px;
  position: relative;
  border: 1px solid rgba(0, 0, 0, 0.1);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.palette-thumb .shot-img {
  inline-size: 100%;
  block-size: 100%;
}

.palette-thumb--app .shot-img {
  inline-size: auto;
  block-size: 100%;
  object-fit: contain;
}

.palette-thumb-fallback {
  position: absolute;
  inset: 0;
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.palette-thumb .shot-img:not([data-broken]) + .palette-thumb-fallback {
  display: none;
}

.palette-thumb-bar {
  block-size: 6px;
  inline-size: 72%;
  border-radius: 99px;
}

.palette-thumb-block {
  flex: 1;
  border-radius: 4px;
}

.palette-thumb-cta {
  block-size: 10px;
  inline-size: 58%;
  border-radius: 99px;
}

.motion-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.motion-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-block-size: 36px;
  padding: 4px 12px;
  border-radius: var(--r-pill);
  border: 1px solid var(--border-strong);
  background-color: var(--card);
  color: var(--ink);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.motion-chip[aria-pressed="true"] {
  background-color: var(--ink);
  border-color: var(--ink);
  color: var(--on-accent);
}

.select-input {
  inline-size: 100%;
  min-block-size: 40px;
  padding: 6px 12px;
  border-radius: var(--r-sm);
  border: 1px solid var(--border-strong);
  background-color: var(--card);
  color: var(--ink);
  font-family: inherit;
  font-size: 13.5px;
}

.palette-info {
  flex: 1;
  min-inline-size: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.palette-name {
  font-size: 13.5px;
  font-weight: 650;
  line-height: 1.25;
}

.swatches {
  display: inline-flex;
  gap: 4px;
  align-items: center;
}

.swatch-dot {
  inline-size: 12px;
  block-size: 12px;
  border-radius: var(--r-pill);
  border: 1px solid rgba(0, 0, 0, 0.14);
}

.color-btn {
  inline-size: 34px;
  block-size: 34px;
  border-radius: var(--r-pill);
  border: 2px solid transparent;
  cursor: pointer;
  padding: 0;
}

.color-btn[aria-pressed="true"] {
  border-color: var(--ink);
  box-shadow: 0 0 0 2px var(--card) inset;
}

.color-picker {
  inline-size: 40px;
  block-size: 36px;
  padding: 2px;
  border: 1px solid var(--border-strong);
  border-radius: var(--r-xs);
  background-color: var(--card);
  cursor: pointer;
}

.hex-input {
  inline-size: 108px;
  min-block-size: 36px;
  padding: 4px 10px;
  border-radius: var(--r-xs);
  border: 1px solid var(--border-strong);
  font-family: var(--font-mono);
  font-size: 13px;
  text-transform: uppercase;
}

.contrast-box {
  padding: 14px;
  border-radius: var(--r-md);
  background-color: var(--pedestal);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.two-col {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

/* Step 4 · Visual UI Module Cards with Live Miniature Previews */
.module-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.module-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border: 2px solid transparent;
  border-radius: var(--r-md);
  background-color: var(--pedestal);
  cursor: pointer;
  transition: border-color 140ms ease, background-color 140ms ease;
}

.module-card[data-selected="true"] {
  background-color: var(--card);
  border-color: var(--ink);
  box-shadow: var(--shadow-card);
}

.module-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  inline-size: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font-family: inherit;
  text-align: start;
  cursor: pointer;
}

.module-origin {
  font-size: 11px;
  font-weight: 600;
  color: var(--ink-2);
  padding: 2px 8px;
  border-radius: var(--r-pill);
  background-color: var(--card);
  border: 1px solid var(--border);
}

.module-check {
  inline-size: 22px;
  block-size: 22px;
  border-radius: var(--r-pill);
  border: 1.5px solid var(--border-strong);
  display: inline-grid;
  place-items: center;
  font-size: 12px;
  font-weight: 700;
  background-color: var(--card);
  color: transparent;
}

.module-card[data-selected="true"] .module-check {
  background-color: var(--ink);
  border-color: var(--ink);
  color: var(--on-accent);
}

.module-stage {
  border-radius: var(--flow-radius, 12px);
  background-color: var(--flow-bg, #FFFFFF);
  color: var(--flow-ink, #17181A);
  border: 1px solid var(--flow-border, #E5E5E9);
  padding: 10px;
  font-family: var(--flow-font, var(--font-sans));
  font-size: 12px;
  line-height: 1.35;
}

.module-title {
  margin: 0;
  font-size: 14px;
  font-weight: 650;
  color: var(--ink);
}

.module-desc {
  margin: 0;
  font-size: 12px;
  color: var(--ink-2);
}

/* Miniature Widget Primitives (live themed via --flow-*) */
.mini-surface {
  background-color: var(--flow-surface, #F5F5F7);
  border-radius: calc(var(--flow-radius, 12px) * 0.72);
  padding: 8px;
}

.mini-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4px 10px;
  border-radius: var(--flow-btn-radius, 9999px);
  background-color: var(--flow-accent, #17181A);
  color: var(--flow-on-accent, #FFFFFF);
  font-size: 11px;
  font-weight: 600;
  border: 1px solid transparent;
}

.mini-btn--ghost {
  background-color: transparent;
  color: var(--flow-ink, #17181A);
  border-color: var(--flow-border, #D4D4D8);
}

.mini-track {
  block-size: 7px;
  border-radius: 9999px;
  background-color: var(--flow-surface, #E5E5E9);
  overflow: hidden;
  margin-block: 6px;
}

.mini-fill {
  block-size: 100%;
  border-radius: 9999px;
  background-color: var(--flow-accent, #17181A);
}

/* Native <details> Disclosure following modern-web-guidance accordion */
.mini-details {
  border: 1px solid var(--flow-border, #E5E5E9);
  border-radius: calc(var(--flow-radius, 12px) * 0.72);
  background-color: var(--flow-surface, #F5F5F7);
  padding: 6px 8px;
}

.mini-details summary {
  list-style: none;
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  font-weight: 600;
  font-size: 11.5px;
  color: var(--flow-ink, #17181A);
}

.mini-details summary::-webkit-details-marker { display: none; }

.mini-details summary::before {
  content: "";
  inline-size: 0;
  block-size: 0;
  border-inline-start: 5px solid currentColor;
  border-block: 4px solid transparent;
  flex-shrink: 0;
  transform: rotate(0deg);
}

.mini-details[open] > summary::before {
  transform: rotate(90deg);
}

.mini-details::details-content {
  interpolate-size: allow-keywords;
  overflow: clip;
  contain: layout;
}

.mini-details:not([open])::details-content {
  block-size: 0;
}

@media (prefers-reduced-motion: no-preference) {
  .mini-details summary::before { transition: transform 180ms ease; }
  .mini-details::details-content {
    transition: block-size 220ms ease, content-visibility 220ms ease allow-discrete;
  }
}

.mini-heatmap {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 3px;
}

.mini-cell {
  aspect-ratio: 1;
  border-radius: 3px;
  background-color: var(--flow-accent, #17181A);
}

/* Step 5 · Gates, Save Result & File Inspector */
.gate-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.gate-item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 14px;
  border-radius: var(--r-md);
  background-color: var(--pedestal);
}

.save-banner {
  padding: 16px;
  border-radius: var(--r-md);
  background-color: var(--ok-bg);
  color: var(--ok);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.prompt-box {
  background-color: var(--card);
  color: var(--ink);
  border: 1px solid rgba(21, 98, 62, 0.25);
  border-radius: var(--r-sm);
  padding: 12px;
  font-family: var(--font-mono);
  font-size: 12.5px;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
}

.file-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  background-color: var(--pedestal);
  padding: 4px;
  border-radius: var(--r-md);
}

.file-pre {
  margin: 0;
  padding: 14px;
  border-radius: var(--r-md);
  background-color: var(--pedestal);
  color: var(--ink);
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 1.6;
  max-block-size: 320px;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-word;
}

/* Right Column Sticky Preview */
.preview-col {
  position: sticky;
  inset-block-start: 76px;
}

.preview-canvas {
  background-color: var(--flow-bg, #FFFFFF);
  color: var(--flow-ink, #17181A);
  font-family: var(--flow-font, var(--font-sans));
  border-radius: var(--r-lg);
  box-shadow: var(--shadow-float);
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-inline: auto;
  inline-size: 100%;
  transition: background-color 180ms ease, color 180ms ease;
}

.preview-canvas--mobile {
  max-inline-size: 360px;
}

.prev-nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-block-end: 12px;
  border-block-end: 1px solid var(--flow-border, #E5E5E9);
}

.prev-surface {
  background-color: var(--flow-surface, #F5F5F7);
  border-radius: var(--flow-radius, 12px);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.prev-surface--outlined {
  background-color: transparent;
  border: 1px solid var(--flow-border, #D4D4D8);
}

.prev-h1 {
  margin: 0;
  font-family: var(--flow-display, var(--flow-font, var(--font-sans)));
  font-size: 20px;
  font-weight: 650;
  line-height: 1.24;
  color: var(--flow-ink, #17181A);
}

.prev-muted {
  margin: 0;
  font-size: 13px;
  color: var(--flow-ink-2, #5C5B56);
}

.prev-cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 8px 16px;
  border-radius: var(--flow-btn-radius, 9999px);
  background-color: var(--flow-accent, #17181A);
  color: var(--flow-on-accent, #FFFFFF);
  font-size: 13px;
  font-weight: 600;
  border: 1px solid transparent;
}

.prev-cta--ghost {
  background-color: transparent;
  color: var(--flow-ink, #17181A);
  border-color: var(--flow-border, #D4D4D8);
}

.prev-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.preview-canvas--mobile .prev-grid {
  grid-template-columns: minmax(0, 1fr);
}

.nav-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.fb-dialog {
  border: 0;
  border-radius: var(--r-pedestal);
  background-color: var(--card);
  color: var(--ink);
  box-shadow: var(--shadow-float);
  padding: 22px;
  inline-size: min(480px, calc(100vw - 28px));
  max-block-size: calc(100dvh - 32px);
  overflow-y: auto;
}

.fb-dialog[open] {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.fb-dialog:modal {
  overscroll-behavior: contain;
}

.fb-dialog::backdrop {
  overflow: hidden;
  overscroll-behavior: contain;
  background-color: rgba(23, 24, 26, 0.36);
  backdrop-filter: blur(3px);
}

.fb-dialog-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.fb-dialog-title {
  margin: 0;
  font-size: 16px;
  font-weight: 650;
}

.fb-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

@media (max-width: 1024px) {
  .stepper { grid-template-columns: repeat(5, minmax(0, 1fr)); overflow-x: auto; }
  .mob-switch { display: flex; }
  .workspace { grid-template-columns: minmax(0, 1fr); }
  .preview-col { position: static; }
  .hidden-mob { display: none; }
}

@media (max-width: 680px) {
  .container { padding: 16px 14px 48px; }
  .topbar-inner { padding: 10px 14px; }
  .stepper { display: flex; overflow-x: auto; scroll-snap-type: inline proximity; }
  .step-btn { flex: none; white-space: nowrap; scroll-snap-align: start; }
  .palette-grid, .module-grid, .two-col, .rec-grid { grid-template-columns: minmax(0, 1fr); }
  .step-btn span:last-child { font-size: 12.5px; }
}
</style>
</head>
<body>
<div id="live-announcer" aria-live="polite" class="visually-hidden"></div>
<header class="topbar">
  <div class="topbar-inner">
    <div class="brand-group">
      <span class="brand-mark" aria-hidden="true">N</span>
      <span class="brand-title" id="top-title">Nibbo Flow</span>
      <span class="dir-pill" id="dir-pill" title="${escHtml(projectDir)}">${escHtml(projectName)}/.nibbo</span>
    </div>
    <div class="top-actions">
      <span class="tag" id="sync-badge"></span>
      <button type="button" class="btn btn--soft btn--sm" id="btn-sync"></button>
      <button type="button" class="btn btn--soft btn--sm" id="btn-feedback"></button>
      <button type="button" class="btn btn--soft btn--sm" id="btn-reset"></button>
      <button type="button" class="btn btn--outline btn--sm" id="btn-lang"></button>
    </div>
  </div>
</header>

<main class="container">
  <div class="page-head">
    <div>
      <h1 class="page-title" id="page-title"></h1>
      <p class="page-sub" id="page-sub"></p>
    </div>
    <span class="tag" id="resume-badge" hidden></span>
  </div>

  <nav class="stepper" id="stepper" aria-label="Steps"></nav>

  <div class="mob-switch" id="mob-switch">
    <div class="segmented" role="tablist">
      <button type="button" role="tab" class="seg-btn" id="mob-tab-edit" aria-selected="true"></button>
      <button type="button" role="tab" class="seg-btn" id="mob-tab-preview" aria-selected="false"></button>
    </div>
  </div>

  <div class="workspace">
    <section class="pedestal" id="editor-col"></section>
    <aside class="pedestal preview-col hidden-mob" id="preview-col"></aside>
  </div>
</main>

<dialog id="flow-fb-dialog" class="fb-dialog" closedby="any" aria-labelledby="flow-fb-title">
  <div class="fb-dialog-head">
    <h1 class="fb-dialog-title" id="flow-fb-title">提交反馈 / 许愿风格</h1>
    <form method="dialog">
      <button type="submit" class="btn btn--soft btn--sm" id="flow-fb-close">关闭</button>
    </form>
  </div>
  <p class="caption" id="flow-fb-sub">直接同步到 Nibbo 后台，用于排期新行业模板或修复问题。</p>
  <form id="flow-fb-form" class="fb-form">
    <label class="field">
      <span id="flow-fb-cat-lbl">反馈类型</span>
      <select class="input" name="category" id="flow-fb-cat">
        <option value="style">许愿新行业风格 / 模板</option>
        <option value="bug">Bug / 界面问题</option>
        <option value="agent">CLI / Flow / AI 工具体验</option>
        <option value="idea">功能建议</option>
        <option value="other">其他</option>
      </select>
    </label>
    <label class="field">
      <span id="flow-fb-msg-lbl">具体说明（至少 4 个字）</span>
      <textarea class="textarea" name="message" id="flow-fb-message" rows="4" required minlength="4" maxlength="2000" autofocus></textarea>
    </label>
    <label class="field">
      <span id="flow-fb-contact-lbl">邮箱或微信（选填）</span>
      <input class="input" type="text" name="contact" id="flow-fb-contact" maxlength="120" />
    </label>
    <p class="caption" id="flow-fb-status" role="status" aria-live="polite" hidden></p>
    <button type="submit" class="btn btn--primary" id="flow-fb-submit">同步提交到后台</button>
  </form>
</dialog>

<script>
const BOOT = ${safeJsonForScript(bootstrap)};

const ACCENT_SWATCHES = ['#17181A', '#0B6B49', '#1D4ED8', '#B8421D', '#9E3223', '#215B4C', '#D47244', '#B5F23A'];
const BANNED_RE = /赋能|全链路|一站式|颠覆|封神|炸裂|王炸|吊打|震惊|破局|抓手|闭环|无缝衔接|释放无限潜能|supercharge|seamless|revolutionary|game-?changer|unlock the power|next-gen/gi;

let lang = BOOT.lang;
let step = BOOT.initialStep || 1;
let mobPane = 'edit';
let previewMode = 'page';
let previewDevice = 'desktop';
let kindFilter = 'all';
let tierFilter = 'all';
let paletteFilter = 'all';
let searchQuery = '';
let recQuery = BOOT.initialQuery || '';
let recommendations = Array.isArray(BOOT.recommendations) ? BOOT.recommendations : [];
let recommending = false;
let syncingCatalog = false;
let activeFile = 'brief.md';
let state = structuredClone(BOOT.state);
let lastSaveResult = null;
let serverPreviewFiles = null;
let saving = false;
let copiedTag = '';

function siteOrigin() {
  let s = String(BOOT.catalogMeta?.siteOrigin || 'https://nibbo.jinglan.org');
  while (s.endsWith('/')) s = s.slice(0, -1);
  return s;
}
function absUrl(p) {
  if (!p) return '';
  if (p.startsWith('http://') || p.startsWith('https://')) return p;
  return siteOrigin() + (p.startsWith('/') ? p : '/' + p);
}
function palettePreviewUrl(p) {
  const pathVal = p.previewPath?.[lang] || p.previewPath?.zh || '';
  return absUrl(pathVal);
}
function paletteDemoUrl(p) {
  return absUrl(p.liveDemoPath || (p.kind === 'web' ? '/showcase/' + p.id + '/' : '/systems/' + p.id + '/app.html'));
}

const esc = s => String(s ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const t = (zh, en) => (lang === 'zh' ? zh : en);

/* ---------- Color & Contrast Math ---------- */
function parseHex(hex) {
  const clean = String(hex || '').replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const n = Number.parseInt(full, 16);
  if (Number.isNaN(n)) return [23, 24, 26];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHex(r, g, b) {
  const c = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0').toUpperCase();
  return '#' + c(r) + c(g) + c(b);
}
function relLum(hex) {
  const [r, g, b] = parseHex(hex).map(v => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrastRatio(a, b) {
  const l1 = relLum(a), l2 = relLum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
function autoFixAccent(accentHex, onAccentHex) {
  const onLight = relLum(onAccentHex) >= 0.5;
  let [r, g, b] = parseHex(accentHex);
  for (let i = 0; i < 42; i++) {
    const cand = rgbToHex(r, g, b);
    if (contrastRatio(onAccentHex, cand) >= 4.7) return cand;
    if (onLight) { r *= 0.91; g *= 0.91; b *= 0.91; }
    else { r += (255 - r) * 0.14; g += (255 - g) * 0.14; b += (255 - b) * 0.14; }
  }
  return onLight ? '#17181A' : '#B5F23A';
}

function getPalette(id) {
  return BOOT.palettes.find(p => p.id === id) || BOOT.palettes[0];
}
function isFreePalette(p) {
  return Boolean(p && p.tier === 'free' && !p.locked);
}
function palColors(p) {
  const dark = Boolean(p?.dark);
  const sw = Array.isArray(p?.swatches) ? p.swatches : [];
  const bg = p?.bg || sw[0] || (dark ? '#111216' : '#FFFFFF');
  const accent = p?.accent || sw[1] || sw[sw.length - 1] || (dark ? '#5E6AD2' : '#17181A');
  const surface = p?.surface || (dark ? '#1A1C23' : '#F5F5F7');
  const ink = p?.ink || (dark ? '#F5F6F8' : '#17181A');
  const ink2 = p?.ink2 || (dark ? '#9CA3AF' : '#5C5B56');
  const border = p?.border || (dark ? '#2A2D35' : '#E5E5E9');
  const onAccent = p?.onAccent || '#FFFFFF';
  const typo = p?.typography || {
    display: '"Plus Jakarta Sans", "Noto Sans SC", system-ui, sans-serif',
    body: '"Plus Jakarta Sans", "Noto Sans SC", system-ui, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, monospace',
  };
  return { bg, surface, ink, ink2, border, accent, onAccent, typography: typo, swatches: sw.length ? sw : [bg, accent] };
}
function radiusCss(id) {
  return id === 'sharp' ? '4px' : id === 'soft' ? '20px' : '12px';
}
function btnRadiusCss(id) {
  return id === 'sharp' ? '4px' : id === 'rounded' ? '10px' : '9999px';
}
function activeFontCss(pal, fontId) {
  const typo = palColors(pal).typography;
  if (fontId === 'editorial') return typo.display.includes('serif') ? typo.display : '"Newsreader", Georgia, "Noto Serif SC", serif';
  if (fontId === 'mono') return typo.mono;
  return typo.body;
}

function flowVarsStyle() {
  const pal = getPalette(state.baseId);
  const c = palColors(pal);
  return [
    '--flow-bg:' + c.bg,
    '--flow-surface:' + c.surface,
    '--flow-ink:' + c.ink,
    '--flow-ink-2:' + c.ink2,
    '--flow-border:' + c.border,
    '--flow-accent:' + (state.accent || c.accent),
    '--flow-on-accent:' + c.onAccent,
    '--flow-radius:' + radiusCss(state.radiusId),
    '--flow-btn-radius:' + btnRadiusCss(state.btnShape),
    '--flow-font:' + activeFontCss(pal, state.fontId),
    '--flow-display:' + (state.fontId === 'editorial' ? activeFontCss(pal, 'editorial') : c.typography.display),
  ].join(';');
}

function evaluateChecks() {
  const pal = getPalette(state.baseId);
  const c = palColors(pal);
  const allText = [state.productName, state.oneLiner, state.buyer, state.currentAlt, state.diff, state.primaryAction].join(' ');
  const m = allText.match(BANNED_RE) || [];
  const banned = [...new Set(m.map(x => x.trim()))];
  const enabled = state.sections.filter(s => s.enabled);
  const outlineOk = enabled.length >= 3 && enabled.length <= 6;
  const briefOk = state.productName.trim().length >= 1 && state.oneLiner.trim().length >= 6 && state.buyer.trim().length >= 2 && state.primaryAction.trim().length >= 2;
  const inkBg = contrastRatio(c.ink, c.bg);
  const accBtn = contrastRatio(c.onAccent, state.accent || c.accent);
  const accBg = contrastRatio(state.accent || c.accent, c.bg);
  const contrastOk = inkBg >= 4.5 && accBtn >= 4.5;
  const checks = [
    {
      id: 'brief-complete', ownerStage: 1, ok: briefOk,
      title: t('第 1 步 · 核心需求字段完整', 'Step 1 · Brief fields complete'),
      detail: briefOk
        ? t('已锁定「' + state.productName + '」与首屏动作「' + state.primaryAction + '」', 'Locked "' + state.productName + '" and CTA "' + state.primaryAction + '"')
        : t('产品名称、一句话承诺、目标用户或首屏动作尚未填完', 'Product name, one-liner, buyer, or primary CTA is incomplete'),
    },
    {
      id: 'brief-buzzwords', ownerStage: 1, ok: banned.length === 0,
      title: t('第 1 步 · 去 AI 空话与禁词检查', 'Step 1 · Anti-buzzword copy check'),
      detail: banned.length === 0
        ? t('0 处命中营销空词，表达平实具体', '0 buzzwords found; copy reads concrete and direct')
        : t('命中禁词：' + banned.join('、') + '，请改成具体事实', 'Found buzzwords: ' + banned.join(', ') + ' — replace with facts'),
    },
    {
      id: 'outline-budget', ownerStage: 2, ok: outlineOk,
      title: t('第 2 步 · 页面骨架收敛（3–6 屏）', 'Step 2 · Page outline focus (3–6 sections)'),
      detail: outlineOk
        ? t('当前共 ' + enabled.length + ' 屏，每屏单一职责清晰', enabled.length + ' focused sections selected')
        : t('当前已勾选 ' + enabled.length + ' 屏，建议保持在 3–6 屏以内', enabled.length + ' sections selected — keep between 3 and 6'),
    },
    {
      id: 'contrast-aa', ownerStage: 3, ok: contrastOk,
      title: t('第 3 步 · WCAG AA 对比度达标（>= 4.5:1）', 'Step 3 · WCAG AA contrast (>= 4.5:1)'),
      detail: contrastOk
        ? t('正文/背景 ' + inkBg.toFixed(2) + ':1，按钮字色/强调色 ' + accBtn.toFixed(2) + ':1', 'Body/bg ' + inkBg.toFixed(2) + ':1, CTA/accent ' + accBtn.toFixed(2) + ':1')
        : t('按钮字色（' + c.onAccent + '）在强调色（' + state.accent + '）上仅 ' + accBtn.toFixed(2) + ':1，低于 4.5:1', 'CTA text (' + c.onAccent + ') on accent (' + state.accent + ') is ' + accBtn.toFixed(2) + ':1 (< 4.5:1)'),
    },
    {
      id: 'modules-ready', ownerStage: 4, ok: true,
      title: t('第 4 步 · 设计令牌与界面模块已绑定', 'Step 4 · Tokens & UI modules bound'),
      detail: t('圆角 ' + radiusCss(state.radiusId) + ' · 已选 ' + state.selectedModules.length + ' 个界面模块', 'Radius ' + radiusCss(state.radiusId) + ' · ' + state.selectedModules.length + ' modules selected'),
    },
  ];
  return { checks, passed: checks.every(c => c.ok), banned, enabled, inkBg, accBtn, accBg, contrastOk };
}

/* ---------- Live Miniature Module Renderers ---------- */
function renderModuleMiniature(modId) {
  if (modId === 'approval-bar') {
    return '<div class="mini-surface" style="display:flex;flex-direction:column;gap:6px">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px">'
      + '<strong style="font-size:11.5px">' + t('云账单 #408 · $4,280', 'Cloud Bill #408 · $4,280') + '</strong>'
      + '<span style="font-size:10px;padding:1px 6px;border-radius:99px;background:var(--flow-bg);color:var(--flow-ink-2)">' + t('待批复', 'Pending') + '</span>'
      + '</div>'
      + '<div style="display:flex;gap:6px">'
      + '<span class="mini-btn mini-btn--ghost" style="flex:1">' + t('退回修改', 'Reject') + '</span>'
      + '<span class="mini-btn" style="flex:1.2">' + t('单手批准 ✓', 'Approve ✓') + '</span>'
      + '</div></div>';
  }
  if (modId === 'progress-meter') {
    return '<div class="mini-surface">'
      + '<div style="display:flex;justify-content:space-between;font-size:11px;font-weight:600">'
      + '<span>' + t('再加 $20 享全球含税免邮', 'Add $20 for free DDP shipping') + '</span>'
      + '<span style="font-family:var(--font-mono)">$280/$300</span></div>'
      + '<div class="mini-track"><div class="mini-fill" style="width:88%"></div></div>'
      + '<div style="font-size:10px;color:var(--flow-ink-2)">' + t('预计 48h 发出 · 结账无隐藏税费', 'Dispatches in 48h · zero surprise duties') + '</div>'
      + '</div>';
  }
  if (modId === 'ring-gauge') {
    return '<div class="mini-surface" style="display:flex;align-items:center;gap:10px">'
      + '<svg width="54" height="54" viewBox="0 0 64 64" aria-hidden="true" style="flex-shrink:0">'
      + '<circle cx="32" cy="32" r="26" fill="none" stroke="var(--flow-border)" stroke-width="5"/>'
      + '<circle cx="32" cy="32" r="26" fill="none" stroke="var(--flow-accent)" stroke-width="5" stroke-linecap="round" stroke-dasharray="140 164" transform="rotate(-90 32 32)"/>'
      + '<circle cx="32" cy="32" r="18" fill="none" stroke="var(--flow-border)" stroke-width="4.5"/>'
      + '<circle cx="32" cy="32" r="18" fill="none" stroke="var(--flow-ink)" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="86 113" transform="rotate(-90 32 32)"/>'
      + '<text x="32" y="36" text-anchor="middle" font-size="11" font-weight="700" fill="var(--flow-ink)">86%</text>'
      + '</svg>'
      + '<div style="display:flex;flex-direction:column;gap:2px">'
      + '<strong style="font-size:11.5px">' + t('今日目标达成', 'Daily Readiness') + '</strong>'
      + '<span style="font-size:10.5px;color:var(--flow-ink-2)">' + t('专注 92% · 运动 78% · 恢复 88%', 'Focus 92% · Move 78% · Rest 88%') + '</span>'
      + '</div></div>';
  }
  if (modId === 'thinking-disclosure') {
    return '<details class="mini-details" open>'
      + '<summary>' + t('已检索 3 份来源 · 用时 1.4s', 'Checked 3 sources · 1.4s') + '</summary>'
      + '<div style="margin-top:6px;display:flex;flex-direction:column;gap:4px;font-size:10.5px;color:var(--flow-ink-2)">'
      + '<span>1. ' + t('核对项目本地 tokens.json 对比度', 'Verified local tokens.json contrast') + '</span>'
      + '<span style="display:inline-flex;gap:4px;flex-wrap:wrap">'
      + '<span style="padding:1px 6px;border-radius:99px;background:var(--flow-bg);color:var(--flow-ink)">[1] DESIGN.md</span>'
      + '<span style="padding:1px 6px;border-radius:99px;background:var(--flow-bg);color:var(--flow-ink)">[2] WCAG AA</span>'
      + '</span></div></details>';
  }
  if (modId === 'pricing-toggle') {
    return '<div class="mini-surface" style="display:flex;flex-direction:column;gap:6px">'
      + '<div style="display:flex;justify-content:space-between;align-items:center">'
      + '<span style="display:inline-flex;padding:2px;border-radius:99px;background:var(--flow-bg);gap:4px;font-size:10px">'
      + '<span style="padding:2px 7px;color:var(--flow-ink-2)">' + t('月付', 'Mo') + '</span>'
      + '<span style="padding:2px 7px;border-radius:99px;background:var(--flow-accent);color:var(--flow-on-accent);font-weight:600">' + t('年付 -20%', 'Annual') + '</span>'
      + '</span>'
      + '<strong style="font-family:var(--font-mono);font-size:13px">$29<span style="font-size:10px;font-weight:400">/mo</span></strong>'
      + '</div>'
      + '<span class="mini-btn" style="width:100%">' + t('透明开通团队版', 'Start Team Plan') + '</span>'
      + '</div>';
  }
  if (modId === 'audio-deck') {
    return '<div style="border-radius:calc(var(--flow-radius,12px)*0.72);background:var(--flow-ink);color:var(--flow-bg);padding:8px 10px;display:flex;align-items:center;gap:8px">'
      + '<span style="inline-size:24px;block-size:24px;border-radius:99px;background:var(--flow-accent);color:var(--flow-on-accent);display:inline-grid;place-items:center;font-size:10px;flex-shrink:0">▶</span>'
      + '<div style="flex:1;min-inline-size:0">'
      + '<div style="font-size:10.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + t('Ep.14 · 设计系统与手工感', 'Ep.14 · Craft & Systems') + '</div>'
      + '<div style="block-size:4px;border-radius:99px;background:rgba(128,128,128,0.35);margin-top:4px;overflow:hidden"><div style="width:62%;height:100%;background:var(--flow-accent)"></div></div>'
      + '</div>'
      + '<span style="font-family:var(--font-mono);font-size:10px;padding:2px 6px;border-radius:99px;border:1px solid rgba(128,128,128,0.4)">1.5x</span>'
      + '</div>';
  }
  if (modId === 'finish-swatch') {
    return '<div class="mini-surface" style="display:flex;justify-content:space-between;align-items:center;gap:8px">'
      + '<div style="display:flex;flex-direction:column;gap:4px">'
      + '<span style="font-size:11px;font-weight:600">' + t('窑釉白 · SKU-04', 'Raw Chalk · SKU-04') + '</span>'
      + '<div style="display:flex;gap:5px">'
      + '<span style="inline-size:16px;block-size:16px;border-radius:99px;background:#EDE8DF;border:2px solid var(--flow-accent)"></span>'
      + '<span style="inline-size:16px;block-size:16px;border-radius:99px;background:#2A2927;border:1px solid var(--flow-border)"></span>'
      + '<span style="inline-size:16px;block-size:16px;border-radius:99px;background:#9A4532;border:1px solid var(--flow-border)"></span>'
      + '<span style="inline-size:16px;block-size:16px;border-radius:99px;background:#4E5F51;border:1px solid var(--flow-border)"></span>'
      + '</div></div>'
      + '<strong style="font-family:var(--font-mono);font-size:13px">$148</strong>'
      + '</div>';
  }
  // habit-heatmap
  const levels = [0.14, 0.35, 0.85, 0.55, 0.95, 0.2, 0.7, 0.45, 0.9, 0.65, 0.14, 0.8, 0.95, 0.5, 0.3, 0.75, 0.95, 0.6, 0.25, 0.85, 1];
  return '<div class="mini-surface" style="display:flex;flex-direction:column;gap:5px">'
    + '<div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--flow-ink-2)">'
    + '<span>' + t('连续 18 天记录', '18-day streak') + '</span><span style="font-family:var(--font-mono)">94%</span></div>'
    + '<div class="mini-heatmap">' + levels.map(op => '<span class="mini-cell" style="opacity:' + op + '"></span>').join('') + '</div>'
    + '</div>';
}

/* ---------- Preview Files Generator (mirrors server) ---------- */
function buildLocalPreviewFiles() {
  const pal = getPalette(state.baseId);
  if (lastSaveResult && lastSaveResult.files) {
    return lastSaveResult.files;
  }
  if (serverPreviewFiles) {
    return serverPreviewFiles;
  }
  if (!isFreePalette(pal)) {
    const lockedMsg = t(
      '# Pro 原创商用设计系统（需验证 Pro 授权）\\n\\n「' + pal.name.zh + '」（' + pal.id + '）属于 51 套 Nibbo Pro 原创商用设计系统。\\n前往 https://nibbo.jinglan.org/#pricing 早鸟一次买断终身 Pro（¥99 / $19.9，原价 ¥299 / $49，零订阅），然后运行 npx nibbo-cli login 绑定账号即可解锁导出与写入。',
      '# Pro Original Commercial System (Pro License Required)\\n\\n"' + pal.name.en + '" (' + pal.id + ') is part of the 51 Nibbo Pro original commercial design systems.\\nUnlock Lifetime Pro ($19.9 / ¥99 one-time, reg $49 / ¥299, zero subscriptions) at https://nibbo.jinglan.org/#pricing, then run npx nibbo-cli login to authenticate.'
    );
    return {
      'brief.md': lockedMsg,
      'outline.md': lockedMsg,
      'DESIGN.md': lockedMsg,
      'tokens.json': lockedMsg,
      'tokens.css': lockedMsg,
      'handoff-prompt.txt': lockedMsg,
    };
  }
  const c = palColors(pal);
  const ev = evaluateChecks();
  const rCss = radiusCss(state.radiusId);
  const bCss = btnRadiusCss(state.btnShape);
  const fontCss = activeFontCss(pal, state.fontId);
  const activeMods = BOOT.modules.filter(m => state.selectedModules.includes(m.id));
  const activeAvoids = BOOT.avoidOptions.filter(a => state.avoidList.includes(a.id));

  const brief = [
    '# ' + (state.productName || 'Untitled') + ' · Product Brief',
    '',
    '- **一句话承诺 / Core Promise**: ' + state.oneLiner,
    '- **买单的人 / Target Buyer**: ' + state.buyer,
    '- **现在怎么凑合 / Current Workaround**: ' + state.currentAlt,
    '- **核心差异 / Concrete Difference**: ' + state.diff,
    '- **首屏唯一主动作 / Primary CTA**: ' + state.primaryAction,
  ].join('\\n');

  const outline = [
    '# ' + (state.productName || 'Untitled') + ' · Page Outline',
    '',
    '| 序号 | 区块 | 一句话职责 |',
    '|---|---|---|',
    ...ev.enabled.map((s, i) => '| ' + (i + 1) + ' | ' + (lang === 'zh' ? s.labelZh : s.labelEn) + ' | ' + (lang === 'zh' ? s.jobZh : s.jobEn) + ' |'),
    '',
    t('总计：' + ev.enabled.length + ' 屏', 'Total: ' + ev.enabled.length + ' sections'),
  ].join('\\n');

  const design = [
    '# ' + (state.productName || 'Untitled') + ' · Design System (DESIGN.md)',
    '',
    '- **风格基底 / Base**: ' + pal.name.zh + ' (' + pal.name.en + ') · \`' + pal.id + '\`',
    '- **画布与表面 / Surfaces**: canvas \`' + c.bg + '\`, surface \`' + c.surface + '\`, border \`' + c.border + '\`, style \`' + state.surfaceStyle + '\`',
    '- **文字与强调色 / Ink & Accent**: ink \`' + c.ink + '\`, secondary \`' + c.ink2 + '\`, accent \`' + state.accent + '\`, onAccent \`' + c.onAccent + '\` (WCAG AA ' + ev.accBtn.toFixed(2) + ':1)',
    '- **圆角与按钮 / Geometry**: card \`' + rCss + '\`, button \`' + bCss + '\`',
    '- **字体 / Typography**: \`' + fontCss + '\`',
    '',
    '## 绝不要什么 / Avoid Guardrails',
    ...(activeAvoids.length ? activeAvoids.map(a => '- ' + (lang === 'zh' ? a.zh : a.en)) : ['- None']),
    '',
    '## 已选界面模块 / Selected UI Modules',
    ...(activeMods.length ? activeMods.map(m => '- **' + m.name.zh + ' / ' + m.name.en + '** (' + m.origin + '): ' + (lang === 'zh' ? m.summary.zh : m.summary.en)) : ['- None']),
  ].join('\\n');

  const tokensJson = JSON.stringify({
    $schema: 'https://tr.designtokens.org/format/',
    $description: 'Nibbo design tokens · ' + pal.name.en,
    color: {
      bg: { $type: 'color', $value: { hex: c.bg } },
      surface: { $type: 'color', $value: { hex: c.surface } },
      ink: { $type: 'color', $value: { hex: c.ink } },
      muted: { $type: 'color', $value: { hex: c.ink2 } },
      accent: { $type: 'color', $value: { hex: state.accent } },
      'accent-ink': { $type: 'color', $value: { hex: c.onAccent } },
      border: { $type: 'color', $value: { hex: c.border } },
    },
    radius: { md: rCss, btn: bCss },
    typography: { display: c.typography.display, body: fontCss, mono: c.typography.mono },
    selectedModules: state.selectedModules,
  }, null, 2);

  const tokensCss = [
    '/* Generated by Nibbo Local Flow Studio · ' + (state.productName || pal.id) + ' */',
    ':root {',
    '  --nb-bg: ' + c.bg + ';',
    '  --nb-surface: ' + c.surface + ';',
    '  --nb-ink: ' + c.ink + ';',
    '  --nb-ink-muted: ' + c.ink2 + ';',
    '  --nb-accent: ' + state.accent + ';',
    '  --nb-accent-ink: ' + c.onAccent + ';',
    '  --nb-border: ' + c.border + ';',
    '  --nb-radius-md: ' + rCss + ';',
    '  --nb-radius-btn: ' + bCss + ';',
    '  --nb-font-body: ' + fontCss + ';',
    '}',
  ].join('\\n');

  const handoff = lastSaveResult?.handoffPrompt || t(
    '请先读取本地 .nibbo/{brief.md,outline.md,DESIGN.md,tokens.json,tokens.css}，严格按已锁定规范构建「' + (state.productName || '本项目') + '」，完成后运行 npx -y nibbo-cli@latest check --mobile --slop 自检。',
    'Read local .nibbo/{brief.md,outline.md,DESIGN.md,tokens.json,tokens.css} first and build "' + (state.productName || 'this project') + '" strictly from those files, then run npx -y nibbo-cli@latest check --mobile --slop.'
  );

  return {
    'brief.md': brief,
    'outline.md': outline,
    'DESIGN.md': design,
    'tokens.json': tokensJson,
    'tokens.css': tokensCss,
    'handoff-prompt.txt': handoff,
  };
}

/* ---------- Modern Validation Sync (:user-invalid + ARIA + Fallback) ---------- */
const dirtyFields = new WeakMap();
const announcer = document.getElementById('live-announcer');
let announceTimer = null;

function linkError(el, shown) {
  const errId = el.dataset?.error;
  if (!errId) return;
  const ids = (el.getAttribute('aria-describedby') || '').split(/\\s+/).filter(id => id && id !== errId);
  if (shown) ids.push(errId);
  if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
  else el.removeAttribute('aria-describedby');
}

function syncFieldAria(el, announce) {
  if (!el || !el.matches || !el.matches('input[required], textarea[required]')) return;
  const supportsUserInvalid = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('selector(:user-invalid)');
  let invalid = false;
  if (supportsUserInvalid) {
    invalid = el.matches(':user-invalid');
  } else {
    const st = dirtyFields.get(el);
    invalid = Boolean(st && st.blurred && !el.validity.valid);
    el.classList.toggle('user-invalid-fallback', invalid);
  }
  el.setAttribute('aria-invalid', invalid ? 'true' : 'false');
  linkError(el, invalid);
  if (invalid && announce && el.dataset.error) {
    const errEl = document.getElementById(el.dataset.error);
    if (errEl) {
      clearTimeout(announceTimer);
      announcer.textContent = '';
      announceTimer = setTimeout(() => { announcer.textContent = errEl.textContent.trim(); }, 350);
    }
  }
}

document.addEventListener('blur', e => {
  const el = e.target;
  if (el && el.matches && el.matches('input[required], textarea[required]')) {
    const st = dirtyFields.get(el) || { interacted: false, blurred: false };
    st.blurred = true;
    dirtyFields.set(el, st);
    syncFieldAria(el, true);
  }
}, true);

document.addEventListener('input', e => {
  const el = e.target;
  if (el && el.matches && el.matches('input[required], textarea[required]')) {
    const st = dirtyFields.get(el) || { interacted: false, blurred: false };
    st.interacted = true;
    dirtyFields.set(el, st);
    syncFieldAria(el, false);
  }
});

async function copyToClipboard(key, text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  copiedTag = key;
  renderEditor();
  setTimeout(() => {
    if (copiedTag === key) { copiedTag = ''; renderEditor(); }
  }, 1800);
}

/* ---------- Render Top Chrome & Stepper ---------- */
function renderChrome() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.getElementById('top-title').textContent = t('Nibbo Flow · 本地设计工坊', 'Nibbo Flow · Local Studio');
  const totalSys = BOOT.palettes.filter(p => p.kind !== 'base').length;
  const src = BOOT.catalogMeta?.source || 'bundled';
  const syncBadge = document.getElementById('sync-badge');
  syncBadge.className = 'tag ' + (src === 'live' ? 'tag--ok' : '');
  syncBadge.textContent = src === 'live'
    ? t('云端已同步 · ' + totalSys + ' 套系统', 'Live synced · ' + totalSys + ' systems')
    : src === 'cache'
      ? t('已缓存 · ' + totalSys + ' 套系统', 'Cached · ' + totalSys + ' systems')
      : t('离线内置 · ' + totalSys + ' 套系统', 'Offline · ' + totalSys + ' systems');
  const syncBtn = document.getElementById('btn-sync');
  syncBtn.textContent = syncingCatalog ? t('同步中…', 'Syncing…') : t('同步最新目录', 'Sync Latest');
  syncBtn.disabled = syncingCatalog;
  const fbBtn = document.getElementById('btn-feedback');
  if (fbBtn) fbBtn.textContent = t('反馈 / 许愿风格', 'Feedback');
  const fbTitle = document.getElementById('flow-fb-title');
  if (fbTitle) fbTitle.textContent = t('提交反馈 / 许愿新风格', 'Send Feedback / Request Style');
  const fbClose = document.getElementById('flow-fb-close');
  if (fbClose) fbClose.textContent = t('关闭', 'Close');
  const fbSub = document.getElementById('flow-fb-sub');
  if (fbSub) fbSub.textContent = t('通过本地向导直达 Nibbo 后台，方便我们优先补你需要的行业模板或修问题。', 'Synced directly to the Nibbo dashboard to prioritize new styles and fixes.');
  const fbCatLbl = document.getElementById('flow-fb-cat-lbl');
  if (fbCatLbl) fbCatLbl.textContent = t('反馈类型', 'Category');
  const fbMsgLbl = document.getElementById('flow-fb-msg-lbl');
  if (fbMsgLbl) fbMsgLbl.textContent = t('具体说明（至少 4 个字）', 'Details (min 4 chars)');
  const fbContactLbl = document.getElementById('flow-fb-contact-lbl');
  if (fbContactLbl) fbContactLbl.textContent = t('邮箱或微信（选填）', 'Email or WeChat (optional)');
  const fbSubmitBtn = document.getElementById('flow-fb-submit');
  if (fbSubmitBtn) fbSubmitBtn.textContent = t('同步提交到后台', 'Send Feedback');
  document.getElementById('btn-reset').textContent = t('重置示例', 'Reset Preset');
  document.getElementById('btn-lang').textContent = lang === 'zh' ? 'EN' : '中文';
  document.getElementById('page-title').textContent = t('5 步选好风格与界面模块，直接写入本地 .nibbo/', 'Build & Save Your Local Design System in 5 Steps');
  document.getElementById('page-sub').textContent = t(
    '本机离线运行并自动同步官网全部 ' + totalSys + ' 套通用设计系统与动效素材；AI 先给 Top 3 推荐，你靠眼睛拍板后一键落盘。',
    'Runs locally and auto-syncs all ' + totalSys + ' universal design systems + motion recipes from nibbo.jinglan.org. Pick visually from AI Top-3 matches and lock straight to .nibbo/.'
  );

  const resumeBadge = document.getElementById('resume-badge');
  if (lastSaveResult?.savedAt || BOOT.exists) {
    const ts = (lastSaveResult?.savedAt || BOOT.savedAt || '').slice(0, 16).replace('T', ' ');
    resumeBadge.hidden = false;
    resumeBadge.className = 'tag tag--ok';
    resumeBadge.textContent = lastSaveResult
      ? t('✓ 已写入本地 .nibbo/ (' + ts + ')', '✓ Saved to local .nibbo/ (' + ts + ')')
      : t('已载入项目已有 .nibbo/flow-state.json', 'Resumed existing .nibbo/flow-state.json');
  } else {
    resumeBadge.hidden = true;
  }

  const steps = [
    [1, t('聊清需求', 'Brief')],
    [2, t('页面骨架', 'Outline')],
    [3, t('风格与配色', 'Style & Color')],
    [4, t('界面模块', 'UI Modules')],
    [5, t('检查并写入', 'Verify & Save')],
  ];
  const stepper = document.getElementById('stepper');
  stepper.setAttribute('aria-label', t('设计系统步骤', 'Design system steps'));
  stepper.innerHTML = steps.map(([num, label]) =>
    '<button type="button" class="step-btn" data-step="' + num + '"' + (step === num ? ' aria-current="step"' : '') + '>'
    + '<span class="step-num" aria-hidden="true">' + num + '</span>'
    + '<span>' + esc(label) + '</span>'
    + '</button>'
  ).join('');
  stepper.querySelectorAll('button').forEach(b => {
    b.onclick = () => { step = Number(b.dataset.step); mobPane = 'edit'; renderAll(); };
  });

  const tabEdit = document.getElementById('mob-tab-edit');
  const tabPrev = document.getElementById('mob-tab-preview');
  tabEdit.textContent = t('第 ' + step + ' 步配置', 'Step ' + step + ' Editor');
  tabPrev.textContent = t('实时预览', 'Live Preview');
  tabEdit.setAttribute('aria-selected', String(mobPane === 'edit'));
  tabPrev.setAttribute('aria-selected', String(mobPane === 'preview'));
  document.getElementById('editor-col').classList.toggle('hidden-mob', mobPane === 'preview');
  document.getElementById('preview-col').classList.toggle('hidden-mob', mobPane === 'edit');
}

/* ---------- Render Editor Column ---------- */
function renderEditor() {
  const col = document.getElementById('editor-col');
  const ev = evaluateChecks();
  const pal = getPalette(state.baseId);
  let body = '';

  if (step === 1) {
    body = '<div class="card">'
      + '<div class="card-head"><div><h2 class="card-title">' + t('第 1 步 · 聊清需求（写入 brief.md）', 'Step 1 · Product Brief (brief.md)') + '</h2>'
      + '<p class="caption">' + t('用大白话说清卖给谁、解决什么痛点。点下面样例一键填入再修改。', 'Explain who buys and what concrete problem you solve. Start from a preset or write your own.') + '</p></div></div>'
      + '<div class="row" role="group" aria-label="' + t('快速样例', 'Quick presets') + '">'
      + '<span class="caption">' + t('一键样例：', 'Presets:') + '</span>'
      + [['saas', t('企业 SaaS', 'B2B SaaS')], ['dtc', t('出海独立站', 'Outbound DTC')], ['app', t('AI 移动助手', 'AI Mobile App')]].map(([id, label]) =>
        '<button type="button" class="btn btn--sm btn--toggle ' + (state.presetId === id ? '' : 'btn--soft') + '" data-preset="' + id + '" aria-pressed="' + (state.presetId === id) + '">' + esc(label) + '</button>'
      ).join('')
      + '</div>'
      + '<div class="field"><label for="f-name">' + t('产品名称', 'Product name') + '</label>'
      + '<input id="f-name" class="input" required minlength="1" data-error="err-name" value="' + esc(state.productName) + '" />'
      + '<div id="err-name" class="field-error">' + t('请填写产品名称，例如「曜石 SOLIS 账本」。', 'Enter a product name, e.g. "SOLIS Treasury Ops".') + '</div></div>'
      + '<div class="field"><label for="f-liner">' + t('一句话承诺（直接作为首屏主标题）', 'One-sentence promise (Hero headline)') + '</label>'
      + '<textarea id="f-liner" class="textarea" required minlength="6" data-error="err-liner">' + esc(state.oneLiner) + '</textarea>'
      + '<div id="err-liner" class="field-error">' + t('请用至少 6 个字写清用户 3 秒能看懂的核心结果。', 'Write at least 6 characters describing the concrete outcome.') + '</div></div>'
      + '<div class="field"><label for="f-buyer">' + t('买单的人是谁？', 'Who is the target buyer?') + '</label>'
      + '<input id="f-buyer" class="input" required minlength="2" data-error="err-buyer" value="' + esc(state.buyer) + '" />'
      + '<div id="err-buyer" class="field-error">' + t('请写明具体目标用户群体。', 'Specify who uses or pays for this product.') + '</div></div>'
      + '<div class="field"><label for="f-alt">' + t('没有你时，他们现在怎么凑合？', 'What workaround do they use today?') + '</label>'
      + '<input id="f-alt" class="input" value="' + esc(state.currentAlt) + '" /></div>'
      + '<div class="field"><label for="f-diff">' + t('最关键的差异（说事实，不说空话）', 'Key difference (facts, not buzzwords)') + '</label>'
      + '<input id="f-diff" class="input" value="' + esc(state.diff) + '" /></div>'
      + '<div class="field"><label for="f-cta">' + t('首屏唯一主动作按钮', 'Single primary CTA') + '</label>'
      + '<input id="f-cta" class="input" required minlength="2" data-error="err-cta" value="' + esc(state.primaryAction) + '" />'
      + '<div id="err-cta" class="field-error">' + t('请填写明确的行动按钮文字。', 'Provide a clear action label for the primary button.') + '</div></div>'
      + (ev.banned.length
        ? '<div class="gate-item" role="status"><span class="tag tag--err">' + t('⚠ 检测到 AI 营销空词：' + ev.banned.join('、') + '，建议改为具体数字或事实', '⚠ Buzzwords found: ' + ev.banned.join(', ') + ' — use concrete facts') + '</span></div>'
        : '<div class="row-between"><span class="tag tag--ok">' + t('✓ 实时防空话检查通过（0 处营销套词）', '✓ Live anti-buzzword check passed (0 clichés)') + '</span>'
          + '<button type="button" class="btn btn--outline btn--sm" id="btn-brief-rec"' + (recommending ? ' disabled' : '') + '>'
          + (recommending ? t('匹配中…', 'Matching…') : t('按以上需求推荐 Top 3 风格 →', 'Recommend Top 3 Styles →'))
          + '</button></div>')
      + '</div>';
  } else if (step === 2) {
    body = '<div class="card">'
      + '<div class="card-head"><div><h2 class="card-title">' + t('第 2 步 · 确定页面骨架（写入 outline.md）', 'Step 2 · Lock Page Outline (outline.md)') + '</h2>'
      + '<p class="caption">' + t('勾选 3–6 个核心区块，每一屏只负责一件事。可直接微调每屏的一句话职责。', 'Toggle 3–6 focused sections. Every band owns one job—edit its 1-sentence job below if needed.') + '</p></div>'
      + '<span class="tag ' + (ev.enabled.length >= 3 && ev.enabled.length <= 6 ? 'tag--ok' : 'tag--err') + '">' + t('已选 ' + ev.enabled.length + ' / 6 屏', ev.enabled.length + ' / 6 sections') + '</span></div>'
      + '<div class="section-list">'
      + state.sections.map((sec, idx) =>
        '<div class="section-item">'
        + '<input type="checkbox" id="sec-' + sec.id + '" data-sec="' + sec.id + '"' + (sec.enabled ? ' checked' : '') + (sec.locked ? ' disabled' : '') + ' />'
        + '<div class="section-body">'
        + '<label for="sec-' + sec.id + '" style="font-weight:650;font-size:14px;cursor:' + (sec.locked ? 'default' : 'pointer') + '">'
        + (idx + 1) + '. ' + esc(lang === 'zh' ? sec.labelZh : sec.labelEn) + (sec.locked ? t('（必选）', ' (Required)') : '')
        + '</label>'
        + '<input type="text" class="section-job-input" data-sec-job="' + sec.id + '" aria-label="' + esc(lang === 'zh' ? sec.labelZh : sec.labelEn) + '" value="' + esc(lang === 'zh' ? sec.jobZh : sec.jobEn) + '" />'
        + '</div></div>'
      ).join('')
      + '</div></div>';
  } else if (step === 3) {
    const webCount = BOOT.palettes.filter(p => p.kind === 'web').length;
    const appCount = BOOT.palettes.filter(p => p.kind === 'app').length;
    const totalCount = webCount + appCount;
    const isFreePal = p => isFreePalette(p);
    const freeCount = BOOT.palettes.filter(p => (p.kind === 'web' || p.kind === 'app') && isFreePal(p)).length;
    const proCount = totalCount - freeCount;
    const tierBadgeHtml = p => isFreePal(p)
      ? '<span class="tier-pill tier-pill--free">' + t('免费', 'Free') + '</span>'
      : '<span class="tier-pill tier-pill--pro">' + t('Pro', 'Pro') + '</span>';
    const qLower = searchQuery.trim().toLowerCase();
    const sortedPals = [
      ...BOOT.palettes.filter(p => isFreePal(p)),
      ...BOOT.palettes.filter(p => !isFreePal(p)),
    ];
    const filteredPals = sortedPals.filter(p => {
      if (kindFilter === 'web' && p.kind !== 'web') return false;
      if (kindFilter === 'app' && p.kind !== 'app') return false;
      if (tierFilter === 'free' && !isFreePal(p)) return false;
      if (tierFilter === 'pro' && isFreePal(p)) return false;
      if (paletteFilter === 'dark' && !p.dark) return false;
      if (paletteFilter === 'light' && p.dark) return false;
      if (qLower) {
        const hay = [p.id, p.short, p.specimen || '', p.name?.zh || '', p.name?.en || '', p.desc?.zh || '', p.desc?.en || '', ...(p.keywords || [])].join(' ').toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });

    const isAgentRec = BOOT.draftSource === 'cli-flag' || BOOT.draftSource === 'agent';
    const recTitle = isAgentRec
      ? t('AI 为你的需求精选的 Top 3 风格（点击卡片直接切换）', 'AI-Picked Top 3 Styles for Your Brief (Click to Select)')
      : t('智能匹配的 Top 3 推荐风格（可输入业务词即时重算）', 'Smart Top 3 Style Matches (Type Any Brief to Re-Rank)');

    const recCardsHtml = recommendations.slice(0, 3).map((rec, idx) => {
      const p = getPalette(rec.id) || rec;
      const pc = palColors(p);
      const selected = state.baseId === rec.id;
      const shotUrl = rec.previewUrl?.[lang] || palettePreviewUrl(p);
      const demoUrl = rec.liveDemoUrl || paletteDemoUrl(p);
      const kindLbl = p.kind === 'web' ? t('商业网站', 'Website') : t('移动 App', 'Mobile App');
      const reasonTxt = rec.reason?.[lang] || rec.reason?.zh || (lang === 'zh' ? p.desc.zh : p.desc.en);
      return '<article class="rec-card" data-base="' + esc(p.id) + '" data-selected="' + selected + '">'
        + '<div class="shot-frame ' + (p.kind === 'app' ? 'shot-frame--app' : '') + '" style="background:' + pc.bg + '">'
        + (shotUrl ? '<img class="shot-img" src="' + esc(shotUrl) + '" alt="' + esc(lang === 'zh' ? p.name.zh : p.name.en) + '" loading="eager" onerror="this.dataset.broken=1" />' : '')
        + '<div class="shot-fallback" style="background:' + pc.bg + '" aria-hidden="true">'
        + '<span class="palette-thumb-bar" style="background:' + pc.ink + '"></span>'
        + '<span class="palette-thumb-block" style="background:' + pc.surface + '"></span>'
        + '<span class="palette-thumb-cta" style="background:' + pc.accent + '"></span>'
        + '</div></div>'
        + '<div class="rec-meta-row">'
        + '<span class="rec-rank">' + t('推荐 #' + (idx + 1), 'Pick #' + (idx + 1)) + '</span>'
        + '<span style="display:inline-flex;align-items:center;gap:4px">' + tierBadgeHtml(p) + '<span class="kind-pill">' + esc(kindLbl) + '</span></span>'
        + '</div>'
        + '<div class="palette-name">' + esc(lang === 'zh' ? p.name.zh : p.name.en) + '</div>'
        + '<p class="rec-reason">' + esc(reasonTxt) + '</p>'
        + '<div class="row-between">'
        + '<span class="swatches" aria-hidden="true">'
        + pc.swatches.map(hex => '<span class="swatch-dot" style="background:' + hex + '"></span>').join('')
        + '</span>'
        + '<a class="demo-link" href="' + esc(demoUrl) + '" target="_blank" rel="noopener" onclick="event.stopPropagation()">' + t('在线试玩 ↗', 'Live Demo ↗') + '</a>'
        + '</div></article>';
    }).join('');

    const allMotions = BOOT.motionPresets || [];
    const recMotionSet = new Set(pal.recommendedMotionIds || []);
    const orderedMotions = [
      ...allMotions.filter(m => recMotionSet.has(m.id)),
      ...allMotions.filter(m => !recMotionSet.has(m.id)),
    ].slice(0, 10);

    body = '<div class="card">'
      + '<div class="card-head"><div><h2 class="card-title">' + t('第 3 步 · 挑选设计风格、配色与动效（共 ' + totalCount + ' 套实时同步）', 'Step 3 · Pick Style, Color & Motion (' + totalCount + ' Live Systems)') + '</h2>'
      + '<p class="caption">' + t('先看 Top 3 匹配推荐，也可以在下方全部 ' + totalCount + ' 套通用网站与移动 App 里自由切换，随时微调主色与动效。', 'Compare your Top 3 matched systems first, or browse all ' + totalCount + ' live-synced websites and mobile apps below.') + '</p></div></div>'
      + '<div class="rec-spotlight">'
      + '<div class="row-between"><strong style="font-size:13.5px">' + esc(recTitle) + '</strong>'
      + '<span class="tag tag--ok">' + t('实景预览 · 一键切换', 'Live Previews · 1-Click Pick') + '</span></div>'
      + '<div class="rec-bar">'
      + '<input type="text" id="f-rec-query" class="input" placeholder="' + esc(t('输入你的产品类型或气质，如：精品咖啡订阅、跨境金融账本、极简摄影社区…', 'Describe your product or vibe, e.g. coffee subscription, fintech ledger, photo community…')) + '" value="' + esc(recQuery) + '" aria-label="' + esc(t('输入业务需求推荐风格', 'Describe your product to recommend styles')) + '" />'
      + '<button type="button" class="btn btn--primary btn--sm" id="btn-run-rec"' + (recommending ? ' disabled' : '') + '>' + (recommending ? t('计算中…', 'Matching…') : t('智能推荐 Top 3', 'Recommend Top 3')) + '</button>'
      + '</div>'
      + '<div class="rec-grid">' + recCardsHtml + '</div>'
      + '</div>'
      + '<div class="gallery-tools">'
      + '<div class="row">'
      + [['all', t('全部 ' + totalCount, 'All ' + totalCount)], ['free', t('免费 ' + freeCount, 'Free ' + freeCount)], ['pro', t('Pro ' + proCount, 'Pro ' + proCount)]].map(([tid, tlbl]) =>
        '<button type="button" class="btn btn--sm btn--toggle ' + (tierFilter === tid ? '' : 'btn--soft') + '" data-tier="' + tid + '" aria-pressed="' + (tierFilter === tid) + '">' + esc(tlbl) + '</button>'
      ).join('')
      + [['all', t('全部端', 'All Types')], ['web', t('商业网站 ' + webCount, 'Websites ' + webCount)], ['app', t('移动 App ' + appCount, 'Mobile Apps ' + appCount)]].map(([kid, klbl]) =>
        '<button type="button" class="btn btn--sm btn--toggle ' + (kindFilter === kid ? '' : 'btn--soft') + '" data-kind="' + kid + '" aria-pressed="' + (kindFilter === kid) + '">' + esc(klbl) + '</button>'
      ).join('')
      + [['all', t('明暗不限', 'Any Tone')], ['light', t('浅色', 'Light')], ['dark', t('深色', 'Dark')]].map(([fid, flabel]) =>
        '<button type="button" class="btn btn--sm btn--toggle ' + (paletteFilter === fid ? '' : 'btn--soft') + '" data-pfilter="' + fid + '" aria-pressed="' + (paletteFilter === fid) + '">' + esc(flabel) + '</button>'
      ).join('')
      + '</div>'
      + '<input type="search" id="f-search" class="search-input" placeholder="' + esc(t('筛选风格/行业…', 'Filter styles…')) + '" value="' + esc(searchQuery) + '" aria-label="' + esc(t('筛选全部风格', 'Filter all styles')) + '" />'
      + '</div>'
      + '<div class="palette-grid">'
      + (filteredPals.length
        ? filteredPals.map(p => {
            const pc = palColors(p);
            const selected = state.baseId === p.id;
            const shotUrl = palettePreviewUrl(p);
            const demoUrl = paletteDemoUrl(p);
            const kindLbl = p.kind === 'web' ? t('网站', 'Web') : p.kind === 'app' ? 'App' : t('基底', 'Base');
            return '<article class="palette-card" data-base="' + esc(p.id) + '" data-selected="' + selected + '">'
              + '<button type="button" class="palette-pick" data-base-pick="' + esc(p.id) + '" aria-pressed="' + selected + '">'
              + '<span class="palette-thumb ' + (p.kind === 'app' ? 'palette-thumb--app' : '') + '" style="background:' + pc.bg + ';border-color:' + pc.border + '" aria-hidden="true">'
              + (shotUrl ? '<img class="shot-img" src="' + esc(shotUrl) + '" alt="" loading="lazy" onerror="this.dataset.broken=1" />' : '')
              + '<span class="palette-thumb-fallback" style="background:' + pc.bg + '">'
              + '<span class="palette-thumb-bar" style="background:' + pc.ink + '"></span>'
              + '<span class="palette-thumb-block" style="background:' + pc.surface + '"></span>'
              + '<span class="palette-thumb-cta" style="background:' + pc.accent + '"></span>'
              + '</span></span>'
              + '<span class="palette-info">'
              + '<span class="row-between" style="gap:4px"><span class="palette-name">' + esc(lang === 'zh' ? p.name.zh : p.name.en) + '</span><span style="display:inline-flex;align-items:center;gap:4px">' + tierBadgeHtml(p) + '<span class="kind-pill">' + esc(kindLbl) + '</span></span></span>'
              + '<span class="caption" style="font-size:11.5px">' + esc(p.specimen || p.short) + ' · ' + esc(lang === 'zh' ? p.desc.zh : p.desc.en) + '</span>'
              + '</span></button>'
              + '<div class="row-between">'
              + '<span class="swatches" aria-hidden="true">'
              + pc.swatches.map(hex => '<span class="swatch-dot" style="background:' + hex + '"></span>').join('')
              + '</span>'
              + '<a class="demo-link" href="' + esc(demoUrl) + '" target="_blank" rel="noopener">' + t('试玩 ↗', 'Demo ↗') + '</a>'
              + '</div></article>';
          }).join('')
        : '<p class="caption" style="grid-column:1/-1;padding:12px">' + t('没有匹配该关键词的风格，清空搜索词可看全部。', 'No styles match that filter. Clear search to see all.') + '</p>')
      + '</div>'
      + (!isFreePal(pal)
        ? '<div class="gate-item" style="background:var(--warn-bg);border-radius:var(--r-md);padding:12px 14px">'
          + '<div style="display:flex;flex-direction:column;gap:4px">'
          + '<strong style="font-size:13.5px;color:var(--warn)">' + t('当前所选为 Pro 原创商用设计系统（写入时需服务端验证 Pro 授权）', 'Selected system is a Pro Original Commercial System (requires verified Pro auth on save)') + '</strong>'
          + '<span class="caption">' + t('免费版可直接落盘 7 套免费风格（6 大厂经典 + 圣诞跨年 2027）。早鸟 ¥99 / $19.9 一次买断解锁全部 51 套 Pro：', 'Free tier saves all 7 Free systems with zero login. Unlock all 51 original Pro systems ($19.9 / ¥99 lifetime buyout): ')
          + '<a class="demo-link" href="https://nibbo.jinglan.org/#pricing" target="_blank" rel="noopener">nibbo.jinglan.org/#pricing ↗</a>'
          + t('，付款后运行 npx nibbo-cli login。', ', then run npx nibbo-cli login.') + '</span></div></div>'
        : '')
      + '<div class="field"><label>' + t('微调品牌强调色（当前 ' + state.accent + '）', 'Brand accent color (' + state.accent + ')') + '</label>'
      + '<div class="row">'
      + ACCENT_SWATCHES.map(hex =>
        '<button type="button" class="color-btn" data-accent="' + hex + '" style="background:' + hex + '" aria-label="' + hex + '" aria-pressed="' + (state.accent.toUpperCase() === hex) + '"></button>'
      ).join('')
      + '<input type="color" id="f-color" class="color-picker" value="' + esc(state.accent) + '" aria-label="' + t('选择自定义强调色', 'Pick custom accent color') + '" />'
      + '<input type="text" id="f-hex" class="hex-input" value="' + esc(state.accent) + '" aria-label="' + t('十六进制色值', 'Hex color code') + '" />'
      + '</div></div>'
      + '<div class="contrast-box">'
      + '<div style="display:flex;flex-direction:column;gap:4px">'
      + '<div class="row"><strong style="font-size:14px">' + t('WCAG AA 对比度实时计算', 'Live WCAG AA Contrast') + '</strong>'
      + '<span class="tag ' + (ev.contrastOk ? 'tag--ok' : 'tag--err') + '">' + (ev.contrastOk ? 'AA Pass' : 'AA Warning') + '</span></div>'
      + '<span class="caption">'
      + t('正文/底色 ' + ev.inkBg.toFixed(2) + ':1 · 按钮文字/强调色 ' + ev.accBtn.toFixed(2) + ':1 · 强调色/底色 ' + ev.accBg.toFixed(2) + ':1（要求 >= 4.5:1）',
          'Ink/Canvas ' + ev.inkBg.toFixed(2) + ':1 · Button/Accent ' + ev.accBtn.toFixed(2) + ':1 · Accent/Canvas ' + ev.accBg.toFixed(2) + ':1 (Min 4.5:1)')
      + '</span></div>'
      + (!ev.contrastOk
        ? '<button type="button" class="btn btn--primary btn--sm" id="btn-autofix">' + t('一键校正至 AA 达标', 'Auto-fix to AA') + '</button>'
        : '')
      + '</div>'
      + '<div class="two-col">'
      + '<div class="field"><label>' + t('卡片圆角', 'Card radius') + '</label><div class="row">'
      + [['sharp', t('4px 利落', '4px Sharp')], ['balanced', t('12px 平衡', '12px Balanced')], ['soft', t('20px 柔和', '20px Soft')]].map(([id, label]) =>
        '<button type="button" class="btn btn--sm btn--toggle ' + (state.radiusId === id ? '' : 'btn--soft') + '" data-radius="' + id + '" aria-pressed="' + (state.radiusId === id) + '">' + esc(label) + '</button>'
      ).join('')
      + '</div></div>'
      + '<div class="field"><label>' + t('字体气质', 'Typography') + '</label><div class="row">'
      + [['sans', t('现代无衬线', 'Modern Sans')], ['editorial', t('刊物衬线', 'Editorial')], ['mono', t('技术等宽', 'Tech Mono')]].map(([id, label]) =>
        '<button type="button" class="btn btn--sm btn--toggle ' + (state.fontId === id ? '' : 'btn--soft') + '" data-font="' + id + '" aria-pressed="' + (state.fontId === id) + '">' + esc(label) + '</button>'
      ).join('')
      + '</div></div></div>'
      + (orderedMotions.length
        ? '<div class="field"><label>' + t('叠加动效节奏（最多选 2 项 · 自动带 reduced-motion 保护）', 'Motion Choreography (pick up to 2 · reduced-motion safe)') + '</label>'
          + '<div class="motion-grid">'
          + orderedMotions.map(m => {
              const active = (state.motionIds || []).includes(m.id);
              return '<button type="button" class="motion-chip" data-motion="' + esc(m.id) + '" aria-pressed="' + active + '">'
                + (recMotionSet.has(m.id) ? '★ ' : '') + esc(lang === 'zh' ? m.name.zh : m.name.en)
                + '</button>';
            }).join('')
          + '</div></div>'
        : '')
      + ((BOOT.artPacks || []).length
        ? '<div class="field"><label for="f-pack">' + t('可选：配套视觉画风配方（来自 140 项素材库）', 'Optional: Visual Art Direction Pack (from 140-Asset Library)') + '</label>'
          + '<select id="f-pack" class="select-input">'
          + '<option value="">' + t('自动跟随所选风格', 'Auto-match selected style') + '</option>'
          + (BOOT.artPacks || []).map(pk =>
              '<option value="' + esc(pk.id) + '"' + (state.packId === pk.id ? ' selected' : '') + '>'
              + esc((lang === 'zh' ? pk.name.zh : pk.name.en) + ' · ' + pk.id)
              + '</option>'
            ).join('')
          + '</select></div>'
        : '')
      + '<div class="field"><label>' + t('写进 DESIGN.md 的「绝不要什么」红线', 'Explicit "Never Do" Guardrails') + '</label>'
      + '<div class="section-list">'
      + BOOT.avoidOptions.map(opt => {
        const checked = state.avoidList.includes(opt.id);
        return '<label class="section-item" style="cursor:pointer;padding:10px 12px">'
          + '<input type="checkbox" data-avoid="' + opt.id + '"' + (checked ? ' checked' : '') + ' />'
          + '<span style="font-size:13.5px">' + esc(lang === 'zh' ? opt.zh : opt.en) + '</span></label>';
      }).join('')
      + '</div></div></div>';
  } else if (step === 4) {
    const vars = flowVarsStyle();
    body = '<div class="card">'
      + '<div class="card-head"><div><h2 class="card-title">' + t('第 4 步 · 挑选界面模块（实时配色预览）', 'Step 4 · Pick Interactive UI Modules') + '</h2>'
      + '<p class="caption">' + t('所有微缩卡片都实时套用你刚选好的配色、圆角与字体；勾选后会自动写入 DESIGN.md 与预览画布。', 'Every miniature preview renders live in your chosen palette and radius. Toggle modules to include them in your spec.') + '</p></div>'
      + '<span class="tag tag--ok">' + t('已选 ' + state.selectedModules.length + ' 个模块', state.selectedModules.length + ' selected') + '</span></div>'
      + '<div class="two-col">'
      + '<div class="field"><label>' + t('按钮外形', 'Button shape') + '</label><div class="row">'
      + [['pill', t('胶囊', 'Pill')], ['rounded', t('圆角', 'Rounded')], ['sharp', t('方正', 'Sharp')]].map(([id, label]) =>
        '<button type="button" class="btn btn--sm btn--toggle ' + (state.btnShape === id ? '' : 'btn--soft') + '" data-btnshape="' + id + '" aria-pressed="' + (state.btnShape === id) + '">' + esc(label) + '</button>'
      ).join('')
      + '</div></div>'
      + '<div class="field"><label>' + t('容器层次', 'Container style') + '</label><div class="row">'
      + [['pedestal', t('无边框柔灰展台', 'Soft Pedestal')], ['outlined', t('细线描边卡片', 'Hairline Outlined')]].map(([id, label]) =>
        '<button type="button" class="btn btn--sm btn--toggle ' + (state.surfaceStyle === id ? '' : 'btn--soft') + '" data-surface="' + id + '" aria-pressed="' + (state.surfaceStyle === id) + '">' + esc(label) + '</button>'
      ).join('')
      + '</div></div></div>'
      + '<div class="module-grid" style="' + vars + '">'
      + BOOT.modules.map(m => {
        const selected = state.selectedModules.includes(m.id);
        return '<article class="module-card" data-mod="' + m.id + '" data-selected="' + selected + '">'
          + '<button type="button" class="module-toggle" data-mod-toggle="' + m.id + '" aria-pressed="' + selected + '" aria-label="' + esc(m.origin + ' · ' + (lang === 'zh' ? m.name.zh : m.name.en)) + '">'
          + '<span class="module-origin">' + esc(m.origin) + '</span>'
          + '<span class="module-check" aria-hidden="true">✓</span>'
          + '</button>'
          + '<div class="module-stage">' + renderModuleMiniature(m.id) + '</div>'
          + '<h3 class="module-title">' + esc(lang === 'zh' ? m.name.zh : m.name.en) + '</h3>'
          + '<p class="module-desc">' + esc(lang === 'zh' ? m.summary.zh : m.summary.en) + '</p>'
          + '</article>';
      }).join('')
      + '</div></div>';
  } else {
    const files = buildLocalPreviewFiles();
    const fileNames = ['brief.md', 'outline.md', 'DESIGN.md', 'tokens.json', 'tokens.css', 'handoff-prompt.txt'];
    const oneLine = lastSaveResult?.oneLinePrompt?.[lang] || t(
      '请先读取本地 .nibbo/{brief.md,outline.md,DESIGN.md,tokens.json,tokens.css}，严格按里面的规范构建「' + (state.productName || '本项目') + '」，完成后运行 npx -y nibbo-cli@latest check --mobile --slop 自检。',
      'Read local .nibbo/{brief.md,outline.md,DESIGN.md,tokens.json,tokens.css} first and build "' + (state.productName || 'this project') + '" strictly from those files, then run npx -y nibbo-cli@latest check --mobile --slop.'
    );
    body = '<div class="card">'
      + '<div class="card-head"><div><h2 class="card-title">' + t('第 5 步 · 检查并直接写入本地项目', 'Step 5 · Verify & Write to Local Project') + '</h2>'
      + '<p class="caption">' + t('任何未通过项可直接一键跳回对应步骤修复，然后一次性写入本地 .nibbo/ 目录。', 'Jump back to fix any failing check upstream, then write all files straight into your local .nibbo/ directory.') + '</p></div>'
      + '<span class="tag ' + (ev.passed ? 'tag--ok' : 'tag--err') + '">' + (ev.passed ? t('5/5 检查通过', '5/5 Passed') : t(ev.checks.filter(c => c.ok).length + '/5 通过', ev.checks.filter(c => c.ok).length + '/5 Passed')) + '</span></div>'
      + '<div class="gate-list">'
      + ev.checks.map(c =>
        '<div class="gate-item">'
        + '<div style="display:flex;flex-direction:column;gap:2px;flex:1;min-inline-size:200px">'
        + '<strong style="font-size:13.5px;color:' + (c.ok ? 'var(--ok)' : 'var(--err)') + '">' + (c.ok ? '✓ ' : '✗ ') + esc(c.title) + '</strong>'
        + '<span class="caption">' + esc(c.detail) + '</span>'
        + '</div>'
        + (!c.ok ? '<button type="button" class="btn btn--outline btn--sm" data-jump="' + c.ownerStage + '">' + t('回第 ' + c.ownerStage + ' 步修复', 'Fix in Step ' + c.ownerStage) + '</button>' : '')
        + '</div>'
      ).join('')
      + '</div>'
      + '<div class="row">'
      + '<button type="button" class="btn ' + (lastSaveResult ? 'btn--ok' : 'btn--primary') + '" id="btn-save"' + (saving ? ' disabled' : '') + '>'
      + (saving ? t('正在写入本地 .nibbo/ …', 'Writing to .nibbo/ …') : lastSaveResult ? t('✓ 重新写入并更新本地 .nibbo/', '✓ Saved! Re-write local .nibbo/') : t('直接写入本地 .nibbo/ 并锁定', 'Write Directly to Local .nibbo/ & Lock'))
      + '</button>'
      + '</div>'
      + (lastSaveResult
        ? '<div class="save-banner" role="status">'
          + '<strong>' + (lastSaveResult.onceComplete
              ? t('✓ 已锁定并写入 ' + lastSaveResult.written.length + ' 个文件到本地 .nibbo/，现在切回你的 AI 工具即可自动继续构建！', '✓ Locked ' + lastSaveResult.written.length + ' files into local .nibbo/ — switch back to your AI coding tool to continue!')
              : t('✓ 已真实写入 ' + lastSaveResult.written.length + ' 个文件到本地目录：', '✓ Wrote ' + lastSaveResult.written.length + ' files directly to disk:')) + '</strong>'
          + '<div style="font-family:var(--font-mono);font-size:12px">' + lastSaveResult.written.map(esc).join(' · ') + '</div>'
          + '<div style="font-weight:600;font-size:13px">' + t('复制下面这一句话贴给 Claude Code / Cursor / Codex 即可开工：', 'Paste this one-line instruction into Claude Code / Cursor / Codex:') + '</div>'
          + '<div class="prompt-box">' + esc(oneLine) + '</div>'
          + '<div class="row">'
          + '<button type="button" class="btn btn--primary btn--sm" id="btn-copy-oneline">' + (copiedTag === 'oneline' ? t('✓ 已复制一句话指令', '✓ Copied One-Line Prompt') : t('复制一句话指令', 'Copy One-Line Instruction')) + '</button>'
          + '<button type="button" class="btn btn--outline btn--sm" id="btn-copy-full">' + (copiedTag === 'full' ? t('✓ 已复制完整交接单', '✓ Copied Full Handoff') : t('复制完整 handoff-prompt.txt', 'Copy Full Handoff Prompt')) + '</button>'
          + '</div></div>'
        : '')
      + '<div class="field"><label>' + t('本地文件预览', 'Inspect Generated Files') + '</label>'
      + '<div class="file-tabs" role="tablist">'
      + fileNames.map(fn =>
        '<button type="button" role="tab" class="seg-btn" data-file="' + fn + '" aria-selected="' + (activeFile === fn) + '">' + fn + '</button>'
      ).join('')
      + '</div>'
      + '<div class="row-between" style="margin-top:4px">'
      + '<code style="font-family:var(--font-mono);font-size:12px;color:var(--ink-2)">.nibbo/' + esc(activeFile) + '</code>'
      + '<button type="button" class="btn btn--outline btn--sm" id="btn-copy-file">' + (copiedTag === 'file' ? t('✓ 已复制', '✓ Copied') : t('复制此文件', 'Copy File')) + '</button>'
      + '</div>'
      + '<pre class="file-pre">' + esc(files[activeFile] || '') + '</pre>'
      + '</div></div>';
  }

  const foot = '<div class="nav-foot">'
    + '<button type="button" class="btn btn--soft" id="btn-prev"' + (step === 1 ? ' disabled' : '') + '>' + t('← 上一步', '← Previous') + '</button>'
    + '<span class="caption">' + t('第 ' + step + ' / 5 步 · 仅在本地运行', 'Step ' + step + ' of 5 · 100% Local') + '</span>'
    + (step < 5
      ? '<button type="button" class="btn btn--primary" id="btn-next">' + t('下一步 →', 'Next Step →') + '</button>'
      : '<button type="button" class="btn btn--primary" id="btn-save-foot"' + (saving ? ' disabled' : '') + '>' + t('写入本地 .nibbo/', 'Save to .nibbo/') + '</button>')
    + '</div>';

  col.innerHTML = body + foot;

  // Bind step handlers
  col.querySelectorAll('[data-preset]').forEach(b => {
    b.onclick = () => {
      const pid = b.dataset.preset;
      const p = BOOT.presets[pid][lang];
      state = { ...state, ...structuredClone(p), sections: state.sections, avoidList: state.avoidList };
      lastSaveResult = null;
      renderAll();
    };
  });

  const bindInput = (id, key) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.setAttribute('aria-invalid', 'false');
    el.addEventListener('input', () => {
      state[key] = el.value;
      lastSaveResult = null;
      renderPreview();
      // Live buzzword indicator refresh without breaking caret
      const evNow = evaluateChecks();
      const badge = col.querySelector('[role="status"], .tag--ok');
      if (badge && step === 1) {
        if (evNow.banned.length) {
          badge.className = 'tag tag--err';
          badge.textContent = t('⚠ 检测到 AI 营销空词：' + evNow.banned.join('、') + '，建议改为具体数字或事实', '⚠ Buzzwords found: ' + evNow.banned.join(', ') + ' — use concrete facts');
        } else {
          badge.className = 'tag tag--ok';
          badge.textContent = t('✓ 实时防空话检查通过（0 处营销套词）', '✓ Live anti-buzzword check passed (0 clichés)');
        }
      }
    });
  };
  bindInput('f-name', 'productName');
  bindInput('f-liner', 'oneLiner');
  bindInput('f-buyer', 'buyer');
  bindInput('f-alt', 'currentAlt');
  bindInput('f-diff', 'diff');
  bindInput('f-cta', 'primaryAction');

  col.querySelectorAll('[data-sec]').forEach(cb => {
    cb.onchange = () => {
      const sid = cb.dataset.sec;
      state.sections = state.sections.map(s => s.id === sid ? { ...s, enabled: cb.checked } : s);
      lastSaveResult = null;
      renderAll();
    };
  });

  col.querySelectorAll('[data-sec-job]').forEach(inp => {
    inp.oninput = () => {
      const sid = inp.dataset.secJob;
      state.sections = state.sections.map(s => s.id === sid ? { ...s, [lang === 'zh' ? 'jobZh' : 'jobEn']: inp.value } : s);
      lastSaveResult = null;
      renderPreview();
    };
  });

  const runRecommend = async (qStr, jumpTo3) => {
    if (recommending) return;
    recommending = true;
    renderEditor();
    try {
      const res = await fetch('/api/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: qStr, kind: kindFilter, top: 3, lang }),
      });
      const data = await res.json();
      if (res.ok && data.ok && Array.isArray(data.recommendations) && data.recommendations.length) {
        recommendations = data.recommendations;
        BOOT.draftSource = 'query';
        if (jumpTo3) step = 3;
      }
    } catch {}
    recommending = false;
    renderAll();
  };

  const briefRecBtn = document.getElementById('btn-brief-rec');
  if (briefRecBtn) {
    briefRecBtn.onclick = () => {
      const q = [state.productName, state.oneLiner, state.buyer, state.diff].filter(Boolean).join(' ');
      recQuery = q;
      runRecommend(q, true);
    };
  }

  const recInput = document.getElementById('f-rec-query');
  if (recInput) {
    recInput.oninput = () => { recQuery = recInput.value; };
    recInput.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); runRecommend(recQuery, false); } };
  }
  const runRecBtn = document.getElementById('btn-run-rec');
  if (runRecBtn) {
    runRecBtn.onclick = () => runRecommend(recQuery || [state.productName, state.oneLiner, state.buyer].join(' '), false);
  }

  col.querySelectorAll('[data-tier]').forEach(b => {
    b.onclick = () => { tierFilter = b.dataset.tier; renderEditor(); };
  });

  col.querySelectorAll('[data-kind]').forEach(b => {
    b.onclick = () => { kindFilter = b.dataset.kind; renderEditor(); };
  });

  col.querySelectorAll('[data-pfilter]').forEach(b => {
    b.onclick = () => { paletteFilter = b.dataset.pfilter; renderEditor(); };
  });

  const searchEl = document.getElementById('f-search');
  if (searchEl) {
    searchEl.oninput = () => {
      searchQuery = searchEl.value;
      const pos = searchEl.selectionStart;
      renderEditor();
      const nextEl = document.getElementById('f-search');
      if (nextEl) { nextEl.focus(); try { nextEl.setSelectionRange(pos, pos); } catch {} }
    };
  }

  col.querySelectorAll('[data-base]').forEach(b => {
    const choose = () => {
      const p = getPalette(b.dataset.base);
      const pc = palColors(p);
      state.baseId = p.id;
      state.accent = pc.accent;
      state.radiusId = p.defaultRadius || state.radiusId;
      state.fontId = p.defaultFont || state.fontId;
      state.motionIds = (p.recommendedMotionIds || []).slice(0, 2);
      state.packId = p.recommendedPackId || '';
      lastSaveResult = null;
      renderAll();
    };
    b.onclick = e => {
      if (e.target.closest('a')) return;
      choose();
    };
    b.onkeydown = e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); }
    };
  });

  col.querySelectorAll('[data-motion]').forEach(b => {
    b.onclick = () => {
      const mid = b.dataset.motion;
      const cur = Array.isArray(state.motionIds) ? state.motionIds : [];
      if (cur.includes(mid)) {
        state.motionIds = cur.filter(x => x !== mid);
      } else {
        state.motionIds = [...cur.slice(-1), mid];
      }
      lastSaveResult = null;
      renderEditor();
    };
  });

  const packSel = document.getElementById('f-pack');
  if (packSel) {
    packSel.onchange = () => {
      state.packId = packSel.value;
      lastSaveResult = null;
    };
  }

  col.querySelectorAll('[data-accent]').forEach(b => {
    b.onclick = () => { state.accent = b.dataset.accent; lastSaveResult = null; renderAll(); };
  });

  const colorInput = document.getElementById('f-color');
  const hexInput = document.getElementById('f-hex');
  if (colorInput) {
    colorInput.oninput = () => {
      state.accent = colorInput.value.toUpperCase();
      if (hexInput) hexInput.value = state.accent;
      lastSaveResult = null;
      renderAll();
    };
  }
  if (hexInput) {
    hexInput.onchange = () => {
      const v = hexInput.value.trim();
      if (/^#?[0-9a-fA-F]{6}$/.test(v)) {
        state.accent = (v.startsWith('#') ? v : '#' + v).toUpperCase();
        lastSaveResult = null;
        renderAll();
      }
    };
  }

  const autofixBtn = document.getElementById('btn-autofix');
  if (autofixBtn) {
    autofixBtn.onclick = () => {
      state.accent = autoFixAccent(state.accent, palColors(pal).onAccent);
      lastSaveResult = null;
      renderAll();
    };
  }

  col.querySelectorAll('[data-radius]').forEach(b => {
    b.onclick = () => { state.radiusId = b.dataset.radius; lastSaveResult = null; renderAll(); };
  });
  col.querySelectorAll('[data-font]').forEach(b => {
    b.onclick = () => { state.fontId = b.dataset.font; lastSaveResult = null; renderAll(); };
  });
  col.querySelectorAll('[data-avoid]').forEach(cb => {
    cb.onchange = () => {
      const id = cb.dataset.avoid;
      state.avoidList = cb.checked ? [...new Set([...state.avoidList, id])] : state.avoidList.filter(x => x !== id);
      lastSaveResult = null;
      renderPreview();
    };
  });
  col.querySelectorAll('[data-btnshape]').forEach(b => {
    b.onclick = () => { state.btnShape = b.dataset.btnshape; lastSaveResult = null; renderAll(); };
  });
  col.querySelectorAll('[data-surface]').forEach(b => {
    b.onclick = () => { state.surfaceStyle = b.dataset.surface; lastSaveResult = null; renderAll(); };
  });

  col.querySelectorAll('[data-mod]').forEach(card => {
    const toggle = () => {
      const mid = card.dataset.mod;
      state.selectedModules = state.selectedModules.includes(mid)
        ? state.selectedModules.filter(x => x !== mid)
        : [...state.selectedModules, mid];
      lastSaveResult = null;
      renderAll();
    };
    const btn = card.querySelector('[data-mod-toggle]');
    if (btn) btn.onclick = e => { e.stopPropagation(); toggle(); };
    card.onclick = e => {
      if (e.target.closest('summary, details, button')) return;
      toggle();
    };
  });

  col.querySelectorAll('[data-jump]').forEach(b => {
    b.onclick = () => { step = Number(b.dataset.jump); renderAll(); };
  });
  col.querySelectorAll('[data-file]').forEach(b => {
    b.onclick = () => { activeFile = b.dataset.file; renderEditor(); };
  });

  const doSave = async () => {
    if (saving) return;
    saving = true;
    renderEditor();
    try {
      const res = await fetch('/api/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state, lang }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Save failed');
      lastSaveResult = data;
      BOOT.exists = true;
      BOOT.savedAt = data.savedAt;
      announcer.textContent = t('已成功写入本地 .nibbo/ 目录', 'Saved files to local .nibbo/ directory');
    } catch (err) {
      alert(t('写入失败：', 'Save failed: ') + err.message);
    } finally {
      saving = false;
      renderAll();
    }
  };

  const saveBtn = document.getElementById('btn-save');
  const saveFoot = document.getElementById('btn-save-foot');
  if (saveBtn) saveBtn.onclick = doSave;
  if (saveFoot) saveFoot.onclick = doSave;

  const copyOneBtn = document.getElementById('btn-copy-oneline');
  if (copyOneBtn && lastSaveResult) {
    copyOneBtn.onclick = () => copyToClipboard('oneline', lastSaveResult.oneLinePrompt[lang]);
  }
  const copyFullBtn = document.getElementById('btn-copy-full');
  if (copyFullBtn && lastSaveResult) {
    copyFullBtn.onclick = () => copyToClipboard('full', lastSaveResult.handoffPrompt);
  }
  const copyFileBtn = document.getElementById('btn-copy-file');
  if (copyFileBtn) {
    copyFileBtn.onclick = () => copyToClipboard('file', buildLocalPreviewFiles()[activeFile] || '');
  }

  const prevBtn = document.getElementById('btn-prev');
  const nextBtn = document.getElementById('btn-next');
  if (prevBtn) prevBtn.onclick = () => { step = Math.max(1, step - 1); renderAll(); };
  if (nextBtn) nextBtn.onclick = () => { step = Math.min(5, step + 1); renderAll(); };
}

/* ---------- Render Sticky Live Preview Column ---------- */
function renderPreview() {
  const col = document.getElementById('preview-col');
  const pal = getPalette(state.baseId);
  const ev = evaluateChecks();
  const vars = flowVarsStyle();
  const surfCls = state.surfaceStyle === 'outlined' ? 'prev-surface prev-surface--outlined' : 'prev-surface';
  const activeMods = BOOT.modules.filter(m => state.selectedModules.includes(m.id));

  let inner = '';
  if (previewMode === 'page') {
    inner = '<div class="prev-nav">'
      + '<strong style="font-size:14px">' + esc(state.productName || 'Brand') + '</strong>'
      + '<div class="row">'
      + (previewDevice === 'desktop'
        ? ev.enabled.slice(1, 4).map(s => {
            const shortMap = { compare: t('对比', 'Compare'), workflow: t('流程', 'Steps'), showcase: t('预览', 'Preview'), pricing: t('定价', 'Pricing'), faq: t('问答', 'FAQ'), testimonials: t('评价', 'Stories') };
            return '<span class="prev-muted" style="font-size:12px">' + esc(shortMap[s.id] || (lang === 'zh' ? s.labelZh.slice(0, 4) : s.labelEn.slice(0, 8))) + '</span>';
          }).join('')
        : '')
      + '<span class="prev-cta" style="padding:5px 12px;font-size:12px">' + esc(state.primaryAction || t('立即开始', 'Start')) + '</span>'
      + '</div></div>'
      + '<div class="' + surfCls + '">'
      + '<h3 class="prev-h1">' + esc(state.oneLiner || t('输入你的一句话承诺', 'Enter your one-sentence promise')) + '</h3>'
      + '<p class="prev-muted">' + esc(state.diff) + '</p>'
      + '<div class="row">'
      + '<span class="prev-cta">' + esc(state.primaryAction || t('立即开始', 'Get Started')) + '</span>'
      + '<span class="prev-cta prev-cta--ghost">' + t('查看真实示例', 'See Examples') + '</span>'
      + '</div></div>'
      + '<div class="prev-grid">'
      + ev.enabled.slice(1, 5).map((s, idx) =>
        '<div class="' + surfCls + '" style="gap:4px">'
        + '<strong style="font-size:13px">' + (idx + 2) + '. ' + esc(lang === 'zh' ? s.labelZh : s.labelEn) + '</strong>'
        + '<p class="prev-muted" style="font-size:12px">' + esc(lang === 'zh' ? s.jobZh : s.jobEn) + '</p>'
        + '</div>'
      ).join('')
      + '</div>'
      + (activeMods.length
        ? '<div class="' + surfCls + '" style="gap:8px">'
          + '<strong style="font-size:12.5px">' + t('已装配的界面模块（' + activeMods.length + '）', 'Active UI Modules (' + activeMods.length + ')') + '</strong>'
          + '<div class="prev-grid">' + activeMods.slice(0, 4).map(m => '<div>' + renderModuleMiniature(m.id) + '</div>').join('') + '</div>'
          + '</div>'
        : '');
  } else {
    inner = '<div class="prev-nav">'
      + '<strong style="font-size:14px">' + esc(state.productName || 'Brand') + ' · ' + t('界面标本', 'UI Kit') + '</strong>'
      + '<span class="prev-muted" style="font-family:var(--font-mono);font-size:11.5px">AA ' + ev.accBtn.toFixed(1) + ':1</span>'
      + '</div>'
      + '<div class="' + surfCls + '">'
      + '<strong style="font-size:12.5px">' + t('按钮 · 配色 · 输入框', 'Controls · Swatches · Input') + '</strong>'
      + '<div class="row">'
      + '<span class="prev-cta">' + esc(state.primaryAction || t('主按钮', 'Primary')) + '</span>'
      + '<span class="prev-cta prev-cta--ghost">' + t('次按钮', 'Secondary') + '</span>'
      + '</div>'
      + '<div class="row">'
      + (isFreePalette(pal)
          ? [
              ['bg', palColors(pal).bg], ['surface', palColors(pal).surface], ['ink', palColors(pal).ink], ['accent', state.accent],
            ].map(([lbl, hex]) =>
              '<span style="display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:99px;border:1px solid var(--flow-border);background:var(--flow-bg);font-size:11px;font-family:var(--font-mono)">'
              + '<span style="inline-size:10px;block-size:10px;border-radius:99px;background:' + hex + ';border:1px solid rgba(128,128,128,0.3)"></span>'
              + lbl + ' ' + hex + '</span>'
            ).join('')
          : '<span class="caption">' + t('Pro 完整色板与设计令牌需登录 Pro 账号解锁', 'Full Pro palette & design tokens unlock after Pro login') + '</span>')
      + '</div>'
      + '<input type="text" readonly value="' + esc(t('team@product.com · 读取 .nibbo/tokens.css', 'team@product.com · bound to .nibbo/tokens.css')) + '" aria-label="Preview input" style="inline-size:100%;padding:8px 10px;border-radius:var(--flow-radius);border:1px solid var(--flow-border);background:var(--flow-bg);color:var(--flow-ink);font-family:inherit;font-size:13px" />'
      + '</div>'
      + '<div class="' + surfCls + '">'
      + '<strong style="font-size:12.5px">' + t('已选界面模块（' + activeMods.length + '）', 'Selected UI Modules (' + activeMods.length + ')') + '</strong>'
      + (activeMods.length
        ? activeMods.map(m => '<div style="display:flex;flex-direction:column;gap:4px"><span class="prev-muted" style="font-size:11.5px">' + esc(lang === 'zh' ? m.name.zh : m.name.en) + '</span>' + renderModuleMiniature(m.id) + '</div>').join('')
        : '<p class="prev-muted">' + t('在第 4 步勾选模块后，这里将实时呈现交互微缩预览。', 'Select modules in Step 4 to preview them live here.') + '</p>')
      + '</div>';
  }

  const demoHref = paletteDemoUrl(pal);
  col.innerHTML = '<div class="row-between">'
    + '<div class="segmented" role="tablist" aria-label="' + t('预览视角', 'Preview mode') + '">'
    + '<button type="button" role="tab" class="seg-btn" data-pmode="page" aria-selected="' + (previewMode === 'page') + '">' + t('整页预览', 'Full Page') + '</button>'
    + '<button type="button" role="tab" class="seg-btn" data-pmode="kit" aria-selected="' + (previewMode === 'kit') + '">' + t('界面标本', 'UI Kit') + '</button>'
    + '</div>'
    + '<div class="row">'
    + '<button type="button" class="btn btn--sm btn--toggle ' + (previewDevice === 'desktop' ? '' : 'btn--soft') + '" data-pdev="desktop" aria-pressed="' + (previewDevice === 'desktop') + '">' + t('桌面', 'Desktop') + '</button>'
    + '<button type="button" class="btn btn--sm btn--toggle ' + (previewDevice === 'mobile' ? '' : 'btn--soft') + '" data-pdev="mobile" aria-pressed="' + (previewDevice === 'mobile') + '">390px</button>'
    + '</div></div>'
    + '<div class="row-between" style="padding:0 4px">'
    + '<span class="caption">' + t('当前基底：', 'Active base: ') + '<strong>' + esc(lang === 'zh' ? pal.name.zh : pal.name.en) + '</strong> (' + esc(pal.specimen || pal.short) + ')</span>'
    + '<a class="demo-link" href="' + esc(demoHref) + '" target="_blank" rel="noopener">' + t('查看完整实景站 ↗', 'Open Live Specimen ↗') + '</a>'
    + '</div>'
    + '<div class="preview-canvas ' + (previewDevice === 'mobile' ? 'preview-canvas--mobile' : '') + '" style="' + vars + '">' + inner + '</div>';

  col.querySelectorAll('[data-pmode]').forEach(b => {
    b.onclick = () => { previewMode = b.dataset.pmode; renderPreview(); };
  });
  col.querySelectorAll('[data-pdev]').forEach(b => {
    b.onclick = () => { previewDevice = b.dataset.pdev; renderPreview(); };
  });
}

async function refreshServerPreviewFiles() {
  if (step !== 5 || lastSaveResult) return;
  try {
    const res = await fetch('/api/preview-files', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state, lang }),
    });
    const data = await res.json();
    if (res.ok && data.ok && data.files && step === 5 && !lastSaveResult) {
      serverPreviewFiles = data.files;
      const pre = document.querySelector('.file-pre');
      if (pre) pre.textContent = serverPreviewFiles[activeFile] || '';
    }
  } catch {}
}

function renderAll() {
  serverPreviewFiles = null;
  renderChrome();
  renderEditor();
  renderPreview();
  if (step === 5 && !lastSaveResult) refreshServerPreviewFiles();
}

document.getElementById('btn-sync').onclick = async () => {
  if (syncingCatalog) return;
  syncingCatalog = true;
  renderChrome();
  try {
    const res = await fetch('/api/sync-catalog', { method: 'POST' });
    const data = await res.json();
    if (res.ok && data.ok && Array.isArray(data.palettes)) {
      BOOT.palettes = data.palettes;
      BOOT.motionPresets = data.motionPresets || BOOT.motionPresets;
      BOOT.artPacks = data.artPacks || BOOT.artPacks;
      BOOT.modules = data.modules || BOOT.modules;
      BOOT.catalogMeta = data.catalogMeta || BOOT.catalogMeta;
      announcer.textContent = t('已从云端同步最新目录', 'Synced latest catalog from nibbo.jinglan.org');
    }
  } catch {}
  syncingCatalog = false;
  renderAll();
};

document.getElementById('btn-lang').onclick = () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  renderAll();
};

const flowFbBtn = document.getElementById('btn-feedback');
const flowFbDlg = document.getElementById('flow-fb-dialog');
const flowFbForm = document.getElementById('flow-fb-form');
const flowFbStatus = document.getElementById('flow-fb-status');
const flowFbSubmit = document.getElementById('flow-fb-submit');
if (flowFbBtn && flowFbDlg) {
  flowFbBtn.onclick = () => {
    if (flowFbStatus) { flowFbStatus.hidden = true; flowFbStatus.textContent = ''; }
    if (typeof flowFbDlg.showModal === 'function' && !flowFbDlg.open) flowFbDlg.showModal();
  };
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    let downOut = false;
    const isOut = e => {
      const r = flowFbDlg.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    flowFbDlg.addEventListener('pointerdown', e => { downOut = e.target === flowFbDlg && isOut(e); });
    flowFbDlg.addEventListener('pointerup', e => { if (downOut && e.target === flowFbDlg && isOut(e)) flowFbDlg.close(); downOut = false; });
  }
}
if (flowFbForm) {
  flowFbForm.onsubmit = async e => {
    e.preventDefault();
    const message = String(flowFbForm.elements.message?.value || '').trim();
    const category = String(flowFbForm.elements.category?.value || 'style');
    const contact = String(flowFbForm.elements.contact?.value || '').trim();
    if (message.length < 4) return;
    if (flowFbSubmit) flowFbSubmit.disabled = true;
    if (flowFbStatus) { flowFbStatus.hidden = false; flowFbStatus.textContent = t('正在同步提交…', 'Sending feedback…'); }
    try {
      const r = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, message, contact, lang, styleId: state.baseId }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) {
        if (flowFbStatus) flowFbStatus.textContent = d.error || t('提交失败（若当前离线请联网后再试）。', 'Failed to send (offline?).');
      } else {
        flowFbForm.reset();
        if (flowFbStatus) flowFbStatus.textContent = t('✓ 已同步到 Nibbo 后台（' + (d.id || 'OK') + '），感谢反馈！', '✓ Sent to Nibbo dashboard (' + (d.id || 'OK') + '). Thank you!');
      }
    } catch {
      if (flowFbStatus) flowFbStatus.textContent = t('提交失败，请检查网络连接。', 'Network error.');
    } finally {
      if (flowFbSubmit) flowFbSubmit.disabled = false;
    }
  };
}

document.getElementById('btn-reset').onclick = () => {
  const pid = state.presetId || 'saas';
  state = {
    ...structuredClone(BOOT.presets[pid][lang]),
    sections: structuredClone(BOOT.defaultSections),
    avoidList: BOOT.avoidOptions.map(o => o.id),
  };
  lastSaveResult = null;
  renderAll();
};

document.getElementById('mob-tab-edit').onclick = () => { mobPane = 'edit'; renderChrome(); };
document.getElementById('mob-tab-preview').onclick = () => { mobPane = 'preview'; renderChrome(); };

renderAll();
</script>
</body>
</html>`;
}
