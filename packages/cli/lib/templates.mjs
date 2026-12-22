// Nibbo system templates — real end-to-end app templates generated purely from Nibbo tokens,
// multi-theme generation, mobile rules, and framework exports.
// Currently ships: `ai-companion` (AI Companion Mobile App with 4 contrast-verified user themes).
import { access, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { NS, buildTokens, toCssVars } from './tokens.mjs';
import { buildTheme, themeCss } from './theme.mjs';
import { exportTokens } from './export.mjs';
import { buildMobileContract } from './mobile.mjs';
import { syncAgentRules } from './agents.mjs';
import { loadBaseDoc } from './project.mjs';

export const TEMPLATES = [
  {
    id: 'ai-companion',
    name: { zh: 'AI 陪伴 App（手机端模板）', en: 'AI Companion Mobile App' },
    summary: {
      zh: '4 Tab 手机端完整可交互模板（对话 / 记忆 / 伙伴 / 主题），内置樱花 / 香芋 / 森林 / 鎏金 4 套自动对比度配色，一键导出 Web / Tailwind / 小程序 / uni-app / Flutter / SwiftUI / Compose 令牌，并通过 nibbo-cli check --mobile --strict 零报错。',
      en: '4-tab interactive mobile app template (Chat / Memory / Personas / Themes) with 4 contrast-verified palettes (Sakura, Taro, Forest, Gold), multi-framework exports, and 0-error `nibbo-cli check --mobile --strict`.',
    },
    defaultStyle: 'soft-utility',
    themes: [
      { name: 'sakura', label: '樱花 Sakura', accent: '#FFB7C5', bg: '#FFFFFF' },
      { name: 'taro', label: '香芋 Taro', accent: '#B7A3D6', bg: '#FFFFFF' },
      { name: 'forest', label: '森林 Forest', accent: '#228B22', bg: '#000000' },
      { name: 'gold', label: '鎏金 Gold', accent: '#D4AF37', bg: '#3B1F4A' },
    ],
    defaultTargets: ['css', 'tailwind', 'ts', 'wxss', 'flutter', 'swiftui', 'compose'],
  },
];

// Offline fallback style matching Nibbo's Free `soft-utility` style
const DEFAULT_SOFT_UTILITY_STYLE = {
  id: 'soft-utility',
  tier: 'free',
  category: 'utility',
  name: { zh: '柔和极简工具', en: 'Soft Utility' },
  palette: {
    bg: '#F7F7F5',
    surface: '#FFFFFF',
    ink: '#18181B',
    muted: '#6E6E73',
    accent: '#4A6FA5',
    accentInk: '#FFFFFF',
    border: '#E5E5E2',
  },
  typography: {
    display: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    body: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
    cjkDisplay: '"PingFang SC", "Noto Sans SC", sans-serif',
    cjkBody: '"PingFang SC", "Noto Sans SC", sans-serif',
    mono: '"JetBrains Mono", ui-monospace, monospace',
  },
  tokensCss: `:root {
  --nb-bg: #F7F7F5;
  --nb-surface: #FFFFFF;
  --nb-ink: #18181B;
  --nb-ink-muted: #6E6E73;
  --nb-accent: #4A6FA5;
  --nb-accent-ink: #FFFFFF;
  --nb-border: #E5E5E2;
  --nb-radius-xs: 6px;
  --nb-radius-sm: 10px;
  --nb-radius-md: 16px;
  --nb-radius-lg: 24px;
  --nb-radius-pill: 9999px;
}`,
};

function renderStylesCss() {
  return `/* AI Companion Mobile App — built strictly with Nibbo design tokens (.nibbo/export/nibbo.css) */

*,
*::before,
*::after {
  box-sizing: border-box;
  -webkit-tap-highlight-color: transparent;
}

html {
  scroll-padding-bottom: calc(var(--nb-mobile-tabbar-height) + 156px + env(safe-area-inset-bottom, 0px));
}

html:not([data-theme]) {
  color-scheme: light;
}

html.no-theme-transition *,
html.no-theme-transition *::before,
html.no-theme-transition *::after {
  transition: none !important;
}

html.is-embedded {
  --embed-top: 40px;
  --embed-bottom: 14px;
}

html,
body {
  margin: 0;
  padding: 0;
  min-height: 100dvh;
  background: var(--nb-bg);
  color: var(--nb-ink);
  font-family: var(--nb-font-body);
  font-size: var(--nb-text-body);
  line-height: var(--nb-leading-cjk);
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

button,
input,
textarea {
  font-family: inherit;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* Atmospheric Studio Canvas — lush top color bleed fading seamlessly into --nb-bg */
.app-shell {
  min-height: 100dvh;
  max-width: 480px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  background-color: var(--nb-bg);
  background-image:
    radial-gradient(132% 48% at 50% -12%, color-mix(in oklab, var(--nb-accent) 46%, transparent) 0%, color-mix(in oklab, var(--nb-accent) 16%, transparent) 44%, transparent 74%),
    radial-gradient(72% 30% at 94% 6%, color-mix(in oklab, var(--nb-accent) 22%, transparent) 0%, transparent 64%);
  position: relative;
}

[data-theme="forest"] .app-shell,
[data-theme="gold"] .app-shell {
  background-image:
    radial-gradient(124% 46% at 50% -14%, color-mix(in oklab, var(--nb-accent) 34%, transparent) 0%, color-mix(in oklab, var(--nb-accent) 10%, transparent) 46%, transparent 74%),
    radial-gradient(64% 26% at 88% 8%, color-mix(in oklab, var(--nb-accent) 16%, transparent) 0%, transparent 62%);
}

/* Seamless Floating Editorial Header (zero rigid box divider) */
.topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  min-height: var(--nb-mobile-nav-height);
  padding: max(var(--embed-top, var(--nb-space-3)), env(safe-area-inset-top, 0px)) var(--nb-mobile-page-padding) var(--nb-space-2);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--nb-space-3);
  background: linear-gradient(180deg, color-mix(in oklab, var(--nb-bg) 72%, transparent) 0%, transparent 100%);
  backdrop-filter: blur(18px) saturate(160%);
  -webkit-backdrop-filter: blur(18px) saturate(160%);
}

.persona-head {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.avatar {
  position: relative;
  width: 34px;
  height: 34px;
  border-radius: var(--nb-radius-pill);
  background:
    radial-gradient(circle at 28% 24%, color-mix(in oklab, var(--nb-bg) 52%, var(--nb-accent)) 0%, var(--nb-accent) 68%, color-mix(in oklab, var(--nb-ink) 18%, var(--nb-accent)) 100%);
  color: var(--nb-accent-ink);
  box-shadow:
    inset 0 1px 2px rgba(255, 255, 255, 0.55),
    0 6px 16px -4px color-mix(in oklab, var(--nb-accent) 48%, transparent);
  display: grid;
  place-items: center;
  font-family: var(--nb-font-display);
  font-weight: var(--nb-weight-semibold);
  font-size: var(--nb-text-body-sm);
  flex-shrink: 0;
}

.online-dot {
  position: absolute;
  right: -1px;
  bottom: -1px;
  width: 9px;
  height: 9px;
  border-radius: var(--nb-radius-pill);
  background: var(--nb-success);
  border: 2px solid var(--nb-bg);
}

.persona-meta {
  min-width: 0;
}

.persona-name {
  margin: 0;
  font-family: var(--nb-font-display);
  font-size: var(--nb-text-body);
  font-weight: var(--nb-weight-semibold);
  letter-spacing: -0.025em;
  line-height: 1.15;
}

.persona-sub {
  margin: 2px 0 0;
  font-size: var(--nb-text-caption);
  color: var(--nb-ink-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.2;
}

.theme-pill-btn {
  min-height: 32px;
  padding: 0 11px 0 9px;
  border-radius: var(--nb-radius-pill);
  border: 1px solid color-mix(in oklab, var(--nb-ink) 10%, transparent);
  background: color-mix(in oklab, var(--nb-surface) 76%, transparent);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  color: var(--nb-ink);
  font-size: var(--nb-text-caption);
  font-weight: var(--nb-weight-semibold);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  flex-shrink: 0;
  box-shadow: 0 4px 14px -6px rgba(0, 0, 0, 0.12);
  transition: transform var(--nb-duration-fast) var(--nb-ease), border-color var(--nb-duration-fast) var(--nb-ease);
}

.theme-pill-btn:active {
  transform: scale(0.95);
}

.theme-swatch-dot {
  width: 9px;
  height: 9px;
  border-radius: var(--nb-radius-pill);
  background: var(--nb-accent);
  box-shadow: 0 0 0 2.5px color-mix(in oklab, var(--nb-accent) 28%, transparent);
}

/* Main Views */
.view {
  flex: 1;
  display: none;
  flex-direction: column;
  padding: var(--nb-space-3) var(--nb-mobile-page-padding) calc(var(--nb-mobile-tabbar-height) + var(--embed-bottom, 0px) + var(--nb-space-10) + env(safe-area-inset-bottom, 0px));
  gap: var(--nb-mobile-card-gap);
}

.view.is-active {
  display: flex;
}

.view.chat-view {
  padding-top: var(--nb-space-1);
  padding-bottom: calc(var(--nb-mobile-tabbar-height) + var(--embed-bottom, 0px) + 140px + env(safe-area-inset-bottom, 0px));
  gap: 9px;
}

/* Sculptural Living Aura Banner (Zajno × Apple editorial hero strip) */
.aura-banner {
  position: relative;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 9px 12px;
  border-radius: var(--nb-radius-lg);
  background: color-mix(in oklab, var(--nb-surface) 74%, transparent);
  backdrop-filter: blur(18px) saturate(160%);
  -webkit-backdrop-filter: blur(18px) saturate(160%);
  border: 1px solid color-mix(in oklab, var(--nb-ink) 6%, transparent);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.55),
    0 10px 24px -14px color-mix(in oklab, var(--nb-accent) 34%, rgba(0, 0, 0, 0.1));
  overflow: hidden;
}

[data-theme="forest"] .aura-banner,
[data-theme="gold"] .aura-banner {
  background: color-mix(in oklab, var(--nb-surface) 84%, transparent);
  border-color: color-mix(in oklab, var(--nb-accent) 22%, transparent);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    0 14px 30px -14px rgba(0, 0, 0, 0.5);
}

.aura-orb {
  position: relative;
  width: 34px;
  height: 34px;
  border-radius: var(--nb-radius-pill);
  flex-shrink: 0;
  background:
    radial-gradient(circle at 38% 34%, color-mix(in oklab, var(--nb-bg) 34%, var(--nb-accent)) 0%, var(--nb-accent) 56%, color-mix(in oklab, var(--nb-accent) 42%, var(--nb-surface)) 100%);
  box-shadow:
    0 0 18px color-mix(in oklab, var(--nb-accent) 46%, transparent),
    inset 0 0 8px color-mix(in oklab, var(--nb-bg) 28%, transparent);
}

.aura-orb::after {
  content: "";
  position: absolute;
  inset: -4px;
  border-radius: var(--nb-radius-pill);
  border: 1px solid color-mix(in oklab, var(--nb-accent) 34%, transparent);
}

@media (prefers-reduced-motion: no-preference) {
  .aura-orb {
    animation: aura-breathe 4.4s ease-in-out infinite;
  }
  .aura-orb::after {
    animation: aura-ring 4.4s ease-in-out infinite;
  }
}

@keyframes aura-breathe {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

@keyframes aura-ring {
  0%, 100% { transform: scale(1); opacity: 0.55; }
  50% { transform: scale(1.13); opacity: 0.18; }
}

.aura-copy {
  min-width: 0;
  flex: 1;
}

.aura-eyebrow {
  display: flex;
  align-items: center;
  gap: 6px;
  font-family: var(--nb-font-mono);
  font-size: var(--nb-text-caption);
  color: var(--nb-accent-text);
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}

.aura-title {
  margin: 3px 0 0;
  font-family: var(--nb-font-display);
  font-size: var(--nb-text-body-sm);
  font-weight: var(--nb-weight-semibold);
  letter-spacing: -0.02em;
  color: var(--nb-ink);
  line-height: 1.32;
}

/* Chat Stream */
.messages {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.msg-group {
  display: flex;
  flex-direction: column;
  gap: 3px;
  max-width: 90%;
}

.msg-group.is-ai {
  align-self: flex-start;
  align-items: flex-start;
}

.msg-group.is-user {
  align-self: flex-end;
  align-items: flex-end;
}

.msg {
  padding: 10px 13px;
  border-radius: var(--nb-radius-lg);
  font-size: var(--nb-text-body-sm);
  line-height: 1.5;
  word-break: break-word;
  text-wrap: pretty;
}

.msg-ai {
  background: color-mix(in oklab, var(--nb-surface) 92%, var(--nb-bg));
  color: var(--nb-ink);
  border: 1px solid color-mix(in oklab, var(--nb-ink) 5%, transparent);
  border-bottom-left-radius: var(--nb-radius-xs);
  box-shadow:
    0 8px 24px -12px rgba(0, 0, 0, 0.1),
    inset 0 1px 0 rgba(255, 255, 255, 0.6);
}

[data-theme="forest"] .msg-ai,
[data-theme="gold"] .msg-ai {
  background: var(--nb-surface);
  border-color: color-mix(in oklab, var(--nb-ink) 10%, transparent);
  box-shadow: 0 8px 24px -10px rgba(0, 0, 0, 0.45);
}

.msg-user {
  background: linear-gradient(155deg, color-mix(in oklab, var(--nb-bg) 14%, var(--nb-accent)) 0%, var(--nb-accent) 100%);
  color: var(--nb-accent-ink);
  border-bottom-right-radius: var(--nb-radius-xs);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.34),
    0 10px 24px -10px color-mix(in oklab, var(--nb-accent) 52%, transparent);
}

.msg-time {
  padding: 0 6px;
  font-family: var(--nb-font-mono);
  font-size: var(--nb-text-caption);
  color: var(--nb-ink-muted);
  font-variant-numeric: tabular-nums;
  opacity: 0.72;
}

/* Zajno-Signature High-Contrast Floating Voice Module */
.voice-card {
  margin-top: 10px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 12px 7px 7px;
  border-radius: var(--nb-radius-pill);
  background: var(--nb-ink);
  color: var(--nb-bg);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.14),
    0 12px 26px -10px rgba(0, 0, 0, 0.36);
}

[data-theme="forest"] .voice-card,
[data-theme="gold"] .voice-card {
  background: color-mix(in oklab, var(--nb-accent) 16%, var(--nb-bg));
  color: var(--nb-ink);
  border: 1px solid color-mix(in oklab, var(--nb-accent) 36%, transparent);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.09),
    0 10px 24px -10px rgba(0, 0, 0, 0.55);
}

.voice-btn {
  width: 34px;
  height: 34px;
  border-radius: var(--nb-radius-pill);
  border: 0;
  background: var(--nb-accent);
  color: var(--nb-accent-ink);
  display: grid;
  place-items: center;
  cursor: pointer;
  flex-shrink: 0;
  box-shadow: 0 0 16px color-mix(in oklab, var(--nb-accent) 52%, transparent);
  transition: transform var(--nb-duration-fast) var(--nb-ease);
}

.voice-btn:active {
  transform: scale(0.92);
}

.voice-bars {
  display: flex;
  align-items: center;
  gap: 2.5px;
  height: 22px;
  flex: 1;
}

.voice-bars span {
  width: 2.5px;
  border-radius: var(--nb-radius-pill);
  background: currentColor;
  opacity: 0.36;
  transition: transform var(--nb-duration-base) var(--nb-ease), opacity var(--nb-duration-base) var(--nb-ease);
}

.voice-bars span:nth-child(-n + 6) {
  background: var(--nb-accent);
  opacity: 0.96;
}

.voice-card.is-playing .voice-bars span {
  background: var(--nb-accent);
  opacity: 1;
}

@media (prefers-reduced-motion: no-preference) {
  .voice-card.is-playing .voice-bars span {
    animation: wave 0.78s infinite ease-in-out alternate;
  }
}

@keyframes wave {
  from { transform: scaleY(0.38); }
  to { transform: scaleY(1.22); }
}

.voice-dur {
  font-family: var(--nb-font-mono);
  font-size: var(--nb-text-caption);
  font-variant-numeric: tabular-nums;
  font-weight: var(--nb-weight-medium);
  opacity: 0.88;
}

/* Bottom Dock: Quick Mood Chips + Floating Pill Composer above Detached Glass Tabbar */
.chat-dock {
  position: fixed;
  left: 0;
  right: 0;
  bottom: calc(var(--nb-mobile-tabbar-height) + var(--embed-bottom, 0px) + 14px + env(safe-area-inset-bottom, 0px));
  max-width: 480px;
  margin: 0 auto;
  padding: var(--nb-space-2) var(--nb-mobile-page-padding) var(--nb-space-2);
  background: linear-gradient(180deg, transparent 0%, color-mix(in oklab, var(--nb-bg) 88%, transparent) 30%, color-mix(in oklab, var(--nb-bg) 96%, transparent) 100%);
  display: flex;
  flex-direction: column;
  gap: 7px;
  z-index: 15;
}

.chat-dock.is-hidden {
  display: none;
}

.mood-strip {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  padding-right: 4px;
  scrollbar-width: none;
}

.mood-strip::-webkit-scrollbar {
  display: none;
}

.mood-chip {
  min-height: 29px;
  padding: 0 11px;
  border-radius: var(--nb-radius-pill);
  border: 1px solid color-mix(in oklab, var(--nb-ink) 8%, transparent);
  background: color-mix(in oklab, var(--nb-surface) 86%, transparent);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  color: var(--nb-ink);
  font-size: var(--nb-text-caption);
  font-weight: var(--nb-weight-medium);
  white-space: nowrap;
  flex-shrink: 0;
  cursor: pointer;
  transition: color var(--nb-duration-fast) var(--nb-ease), background var(--nb-duration-fast) var(--nb-ease), border-color var(--nb-duration-fast) var(--nb-ease);
}

.mood-chip:hover,
.mood-chip:active {
  background: color-mix(in oklab, var(--nb-accent) 20%, var(--nb-surface));
  border-color: color-mix(in oklab, var(--nb-accent) 42%, transparent);
  color: var(--nb-accent-text);
}

.composer {
  display: flex;
  align-items: center;
  gap: var(--nb-space-2);
  padding: 4px 4px 4px 15px;
  border-radius: var(--nb-radius-pill);
  border: 1px solid color-mix(in oklab, var(--nb-ink) 9%, transparent);
  background: color-mix(in oklab, var(--nb-surface) 92%, transparent);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  box-shadow: 0 8px 24px -10px rgba(0, 0, 0, 0.14);
}

.composer:focus-within {
  border-color: var(--nb-accent-text);
  box-shadow: 0 0 0 3px var(--nb-focus-ring);
}

.composer-input {
  flex: 1;
  min-width: 0;
  min-height: 36px;
  padding: 4px 0;
  border: 0;
  background: transparent;
  color: var(--nb-ink);
  font-size: var(--nb-mobile-input-font);
  outline: none;
}

.composer-input::placeholder {
  color: var(--nb-ink-muted);
  font-size: var(--nb-text-body-sm);
}

.send-btn {
  width: 36px;
  height: 36px;
  border-radius: var(--nb-radius-pill);
  border: 0;
  background: var(--nb-ink);
  color: var(--nb-bg);
  display: grid;
  place-items: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: transform var(--nb-duration-fast) var(--nb-ease);
}

[data-theme="forest"] .send-btn,
[data-theme="gold"] .send-btn {
  background: var(--nb-accent);
  color: var(--nb-accent-ink);
}

.send-btn:active {
  transform: scale(0.92);
}

/* Section Headers & Bento Cards (Memory / Personas / Themes) */
.sec-title {
  margin: 0;
  font-family: var(--nb-font-display);
  font-size: var(--nb-text-h3);
  font-weight: var(--nb-weight-display);
  letter-spacing: -0.028em;
  line-height: 1.18;
}

.sec-sub {
  margin: 4px 0 0;
  font-size: var(--nb-text-caption);
  color: var(--nb-ink-muted);
  line-height: 1.5;
}

.memory-bento {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.card {
  background: color-mix(in oklab, var(--nb-surface) 92%, var(--nb-bg));
  border: 1px solid color-mix(in oklab, var(--nb-ink) 6%, transparent);
  border-radius: var(--nb-radius-lg);
  padding: 13px;
  box-shadow: 0 8px 24px -14px rgba(0, 0, 0, 0.1);
}

.memory-bento .card:first-child {
  grid-column: 1 / -1;
  background:
    linear-gradient(145deg, color-mix(in oklab, var(--nb-accent) 18%, var(--nb-surface)) 0%, var(--nb-surface) 100%);
  border-color: color-mix(in oklab, var(--nb-accent) 26%, transparent);
}

.card-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--nb-space-2);
}

.tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: var(--nb-radius-pill);
  background: var(--nb-accent-subtle);
  border: 1px solid color-mix(in oklab, var(--nb-accent) 24%, transparent);
  color: var(--nb-accent-text);
  font-size: var(--nb-text-caption);
  font-weight: var(--nb-weight-semibold);
}

.memory-form {
  display: flex;
  gap: var(--nb-space-2);
}

.memory-input {
  flex: 1;
  min-width: 0;
  min-height: var(--nb-mobile-touch-ios);
  padding: 0 var(--nb-space-3);
  border-radius: var(--nb-radius-pill);
  border: 1px solid color-mix(in oklab, var(--nb-ink) 10%, transparent);
  background: var(--nb-surface);
  color: var(--nb-ink);
  font-size: var(--nb-mobile-input-font);
  outline: none;
}

.memory-input:focus {
  border-color: var(--nb-accent-text);
  box-shadow: 0 0 0 3px var(--nb-focus-ring);
}

.btn-primary {
  min-height: var(--nb-mobile-touch-ios);
  padding: 0 var(--nb-space-4);
  border-radius: var(--nb-radius-pill);
  border: 0;
  background: var(--nb-accent);
  color: var(--nb-accent-ink);
  font-size: var(--nb-text-label);
  font-weight: var(--nb-weight-semibold);
  cursor: pointer;
  white-space: nowrap;
}

.memory-item-text {
  margin: var(--nb-space-2) 0 0;
  font-size: var(--nb-text-body-sm);
  color: var(--nb-ink);
  line-height: 1.5;
}

/* Sculpted Persona Cards */
.persona-card {
  width: 100%;
  text-align: left;
  background: color-mix(in oklab, var(--nb-surface) 92%, var(--nb-bg));
  border: 1px solid color-mix(in oklab, var(--nb-ink) 7%, transparent);
  border-radius: var(--nb-radius-lg);
  padding: 13px;
  color: var(--nb-ink);
  cursor: pointer;
  display: flex;
  align-items: flex-start;
  gap: var(--nb-space-3);
  box-shadow: 0 6px 20px -12px rgba(0, 0, 0, 0.08);
  transition: border-color var(--nb-duration-fast) var(--nb-ease), transform var(--nb-duration-fast) var(--nb-ease);
}

.persona-card[aria-pressed="true"] {
  border-color: var(--nb-accent-text);
  background: color-mix(in oklab, var(--nb-accent) 14%, var(--nb-surface));
}

.persona-orb {
  width: 40px;
  height: 40px;
  border-radius: var(--nb-radius-pill);
  display: grid;
  place-items: center;
  font-family: var(--nb-font-display);
  font-weight: var(--nb-weight-semibold);
  font-size: var(--nb-text-body-sm);
  box-shadow: inset 0 1px 2px rgba(255, 255, 255, 0.45), 0 6px 14px -6px rgba(0, 0, 0, 0.28);
  flex-shrink: 0;
}

.persona-card-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.persona-card-title {
  font-family: var(--nb-font-display);
  font-size: var(--nb-text-body-sm);
  font-weight: var(--nb-weight-semibold);
}

.persona-card-desc {
  margin: 0;
  font-size: var(--nb-text-caption);
  color: var(--nb-ink-muted);
  line-height: 1.48;
}

/* Theme Studio Grid */
.theme-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.theme-card {
  text-align: left;
  min-height: 94px;
  padding: 11px;
  border-radius: var(--nb-radius-lg);
  border: 1px solid color-mix(in oklab, var(--nb-ink) 8%, transparent);
  background: var(--nb-surface);
  color: var(--nb-ink);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
}

.theme-card[aria-pressed="true"] {
  border-color: var(--nb-accent-text);
  box-shadow: 0 0 0 2px var(--nb-focus-ring);
}

.theme-card.is-full {
  grid-column: 1 / -1;
  min-height: auto;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.theme-card.is-full .theme-preview-bar {
  width: 82px;
  flex-shrink: 0;
}

.theme-preview-bar {
  display: flex;
  gap: 3px;
  height: 24px;
  border-radius: var(--nb-radius-sm);
  overflow: hidden;
  border: 1px solid color-mix(in oklab, var(--nb-ink) 8%, transparent);
}

.theme-preview-bar span {
  flex: 1;
}

.theme-name {
  font-weight: var(--nb-weight-semibold);
  font-size: var(--nb-text-body-sm);
  line-height: 1.25;
}

.theme-contrast {
  font-family: var(--nb-font-mono);
  font-size: var(--nb-text-caption);
  color: var(--nb-ink-muted);
  margin-top: 2px;
}

.export-list {
  display: grid;
  gap: 6px;
  margin: 10px 0 0;
  padding: 0;
  list-style: none;
  font-family: var(--nb-font-mono);
  font-size: var(--nb-text-caption);
  color: var(--nb-ink-muted);
}

/* Detached Floating Liquid-Glass Capsule Tabbar (iOS 26 / Dribbble flagship craft) */
.tabbar {
  position: fixed;
  left: 14px;
  right: 14px;
  bottom: max(calc(8px + var(--embed-bottom, 0px)), env(safe-area-inset-bottom, 8px));
  max-width: 452px;
  margin: 0 auto;
  min-height: var(--nb-mobile-tabbar-height);
  padding: 5px;
  border-radius: var(--nb-radius-pill);
  background: color-mix(in oklab, var(--nb-surface) 82%, transparent);
  backdrop-filter: blur(26px) saturate(180%);
  -webkit-backdrop-filter: blur(26px) saturate(180%);
  border: 1px solid color-mix(in oklab, var(--nb-ink) 9%, transparent);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.52),
    0 14px 32px -10px rgba(0, 0, 0, 0.2);
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
  z-index: 25;
}

[data-theme="forest"] .tabbar,
[data-theme="gold"] .tabbar {
  background: color-mix(in oklab, var(--nb-surface) 86%, transparent);
  border-color: color-mix(in oklab, var(--nb-ink) 14%, transparent);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    0 16px 36px -10px rgba(0, 0, 0, 0.65);
}

.tab-btn {
  position: relative;
  min-height: var(--nb-mobile-touch-ios);
  border: 0;
  background: transparent;
  color: var(--nb-ink-muted);
  border-radius: var(--nb-radius-pill);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  font-size: var(--nb-text-caption);
  font-weight: var(--nb-weight-medium);
  cursor: pointer;
  transition: color var(--nb-duration-fast) var(--nb-ease), background var(--nb-duration-fast) var(--nb-ease);
}

.tab-btn[aria-current="page"] {
  background: color-mix(in oklab, var(--nb-accent) 22%, transparent);
  color: var(--nb-accent-text);
  font-weight: var(--nb-weight-semibold);
}
`;
}

function renderIndexHtml(styleName) {
  return `<!doctype html>
<html lang="zh-CN" data-theme="sakura">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="theme-color" content="#FFFFFF" id="nb-theme-color" />
  <title>晴禾 · Nibbo AI 陪伴 App 手机端模板</title>
  <script>
    (function () {
      try {
        var p = new URLSearchParams(location.search);
        var r = document.documentElement;
        if (p.get('embedded') === '1') r.classList.add('is-embedded');
        if (p.get('lang') === 'en') r.lang = 'en';
        var t = p.get('theme');
        if (t === 'base') r.removeAttribute('data-theme');
        else if (t === 'sakura' || t === 'taro' || t === 'forest' || t === 'gold') r.setAttribute('data-theme', t);
      } catch (e) {}
    })();
  </script>
  <link rel="stylesheet" href="./.nibbo/export/nibbo.css" />
  <link rel="stylesheet" href="./styles.css" />
</head>
<body>
  <div class="app-shell">
    <header class="topbar">
      <div class="persona-head">
        <div class="avatar" aria-hidden="true">
          <span id="persona-avatar">晴</span>
          <span class="online-dot"></span>
        </div>
        <div class="persona-meta">
          <h1 class="persona-name" id="persona-name">晴禾</h1>
          <p class="persona-sub" id="persona-sub" data-style="${styleName}">日常语音伙伴 · 在线</p>
        </div>
      </div>
      <button class="theme-pill-btn" id="quick-theme-btn" type="button" aria-label="切换配色主题">
        <span class="theme-swatch-dot" aria-hidden="true"></span>
        <span id="quick-theme-label">樱花</span>
      </button>
    </header>

    <!-- 01 Chat View -->
    <main class="view chat-view is-active" id="view-chat">
      <section class="aura-banner" aria-label="晚安氛围">
        <div class="aura-orb" aria-hidden="true"></div>
        <div class="aura-copy">
          <div class="aura-eyebrow" id="chat-date">今晚 · 21:18 · 语音在线</div>
          <p class="aura-title" id="aura-title">晚上好，今天忙完了吗？</p>
        </div>
      </section>
      <section class="messages" id="messages" aria-live="polite"></section>
    </main>

    <!-- 02 Memory Bento -->
    <section class="view" id="view-memory" aria-label="记忆日记">
      <div>
        <h2 class="sec-title" id="mem-title">她记得的小事</h2>
        <p class="sec-sub" id="mem-sub">陪你聊过的习惯与约定，随时补充。</p>
      </div>
      <form class="memory-form" id="memory-form">
        <label class="sr-only" for="memory-input">写下一件希望记住的事</label>
        <input class="memory-input" id="memory-input" type="text" placeholder="写下一件希望记住的事…" />
        <button class="btn-primary" id="mem-submit" type="submit">记住</button>
      </form>
      <div class="memory-bento" id="memory-list"></div>
    </section>

    <!-- 03 Personas -->
    <section class="view" id="view-personas" aria-label="切换伙伴">
      <div>
        <h2 class="sec-title" id="per-title">选择陪伴角色</h2>
        <p class="sec-sub" id="per-sub">每个角色自带独立主题配色，点一下切换氛围。</p>
      </div>
      <div id="persona-list" style="display:grid;gap:var(--nb-mobile-card-gap)"></div>
    </section>

    <!-- 04 Themes & System Proof -->
    <section class="view" id="view-themes" aria-label="配色主题">
      <div>
        <h2 class="sec-title" id="thm-title">多主题实时切换</h2>
        <p class="sec-sub" id="thm-sub">给一个品牌色，自动验算深浅底色与文字对比度。</p>
      </div>
      <div class="theme-grid" id="theme-grid"></div>
      <div class="card">
        <div class="card-row">
          <strong id="exp-title" style="font-size:var(--nb-text-body-sm)">同步导出的 7 端令牌</strong>
          <span class="tag" id="exp-badge">check 0 报错</span>
        </div>
        <ul class="export-list">
          <li>nibbo.css · Web / PWA</li>
          <li>nibbo.tailwind.css · Tailwind CSS</li>
          <li>nibbo-tokens.ts · React Native / uni-app</li>
          <li id="exp-wxss">nibbo.wxss · 微信小程序</li>
          <li>nibbo_tokens.dart · Flutter</li>
          <li>NibboTokens.swift · SwiftUI</li>
          <li>NibboTokens.kt · Android Compose</li>
        </ul>
      </div>
    </section>

    <div class="chat-dock" id="chat-dock">
      <div class="mood-strip" id="mood-strip" role="group" aria-label="快捷心情"></div>
      <form class="composer" id="composer">
        <label class="sr-only" for="composer-input">发送消息</label>
        <input class="composer-input" id="composer-input" type="text" autocomplete="off" placeholder="跟晴禾说点什么…" />
        <button class="send-btn" id="send-btn" type="submit" aria-label="发送">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 19V5"></path>
            <path d="m5 12 7-7 7 7"></path>
          </svg>
        </button>
      </form>
    </div>

    <nav class="tabbar" id="tabbar" aria-label="底部导航">
      <button class="tab-btn" type="button" data-tab="chat" aria-current="page">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
        </svg>
        <span data-i18n="tabChat">对话</span>
      </button>
      <button class="tab-btn" type="button" data-tab="memory">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"></path>
        </svg>
        <span data-i18n="tabMemory">记忆</span>
      </button>
      <button class="tab-btn" type="button" data-tab="personas">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="8" r="4"></circle>
          <path d="M20 21a8 8 0 0 0-16 0"></path>
        </svg>
        <span data-i18n="tabPersonas">伙伴</span>
      </button>
      <button class="tab-btn" type="button" data-tab="themes">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9"></circle>
          <path d="M12 3a9 9 0 0 0 0 18"></path>
          <path d="M12 3v18"></path>
        </svg>
        <span data-i18n="tabThemes">主题</span>
      </button>
    </nav>
  </div>
  <script src="./app.js"></script>
</body>
</html>
`;
}

function renderAppJs(themeSummaries) {
  return `// AI Companion Mobile App interactive state — consumes Nibbo tokens purely via data-theme.
const THEMES = ${JSON.stringify(themeSummaries, null, 2)};

const COPY = {
  zh: {
    online: '在线',
    chatDate: '今晚 · 21:18 · 语音在线',
    auraTitle: '晚上好，今天忙完了吗？',
    memTitle: '她记得的小事',
    memSub: '陪你聊过的习惯与约定，随时补充。',
    memPlaceholder: '写下一件希望记住的事…',
    memSubmit: '记住',
    perTitle: '选择陪伴角色',
    perSub: '每个角色自带独立主题配色，点一下切换氛围。',
    thmTitle: '多主题实时切换',
    thmSub: '给一个品牌色，自动验算深浅底色与文字对比度。',
    expTitle: '同步导出的 7 端令牌',
    expBadge: 'check 0 报错',
    expWxss: 'nibbo.wxss · 微信小程序',
    ariaQuickTheme: '切换配色主题',
    ariaSend: '发送',
    ariaTabbar: '底部导航',
    ariaMoods: '快捷心情',
    playVoice: '播放语音留言',
    pauseVoice: '暂停语音留言',
    docTitle: '晴禾 · Nibbo AI 陪伴 App 手机端模板',
    tabChat: '对话',
    tabMemory: '记忆',
    tabPersonas: '伙伴',
    tabThemes: '主题',
    askPlaceholder: name => '跟' + name + '说点什么…',
    contrastFmt: t => '对比度 ' + t.inkContrast + ':1 · ' + (t.mode === 'dark' ? '深色' : '浅色'),
    themeShort: t => t.shortLabel,
    themeFull: t => t.label,
    justNow: '刚刚',
    today: '今天',
    moods: [
      { label: '今天好累', prompt: '今天有点累，只想随便聊两句' },
      { label: '记件小事', prompt: '帮我记一件今天开心的小事' },
      { label: '睡前放空', prompt: '睡前陪我放空三分钟吧' },
    ],
    personas: [
      { id: 'qinghe', avatar: '晴', name: '晴禾', role: '日常语音伙伴', theme: 'sakura', desc: '说话温和不催促，适合下班后随口聊几句。', greeting: '回来啦，今天忙完了吗？随便聊两句。' },
      { id: 'wumian', avatar: '雾', name: '雾眠', role: '睡前电台', theme: 'taro', desc: '语速偏慢，适合睡前记几句零碎想法。', greeting: '灯光调暗点了，今天还有什么没放下的事？' },
      { id: 'songjian', avatar: '松', name: '松间', role: '深夜专注搭子', theme: 'forest', desc: '纯黑低亮度深色界面，适合晚上写东西和复盘。', greeting: '台灯开了。先专心忙 25 分钟，做完碰个头。' },
      { id: 'mowan', avatar: '墨', name: '墨晚', role: '理清思路搭子', theme: 'gold', desc: '说话直接不绕弯，帮你拆解拿不准的决定。', greeting: '先挑一件现在最让你纠结的事说吧。' },
    ],
    initialMessages: [
      { role: 'ai', text: '回来啦，今天挺耗神的吧？不用整理思路，想到哪句说哪句就行。', time: '21:18', voice: '0:14' },
      { role: 'user', text: '刚把新版本上线，脑子还在转。', time: '21:19' },
    ],
    memories: [
      { tag: '习惯', date: '昨天', text: '晚上十点后更喜欢低亮度的深色界面，看字不累眼。' },
      { tag: '喜好', date: '3 天前', text: '遇到复杂决定时，希望先被听见，再一起列两个选项。' },
      { tag: '小目标', date: '本周', text: '每周留出一个晚上不看消息，安心散步半小时。' },
    ],
    replies: [
      '我记下来了。今天一直在照顾别人的进度，现在把节奏还给自己吧。',
      '先不用今晚就得出完美答案。我们放进记忆卡，明早清醒再看。',
      '嗯，我在听。最难的那段已经撑过去了，接下来慢慢来就好。',
    ],
  },
  en: {
    online: 'Online',
    chatDate: 'Tonight · 21:18 · Voice Session',
    auraTitle: 'Slow the tempo—I am here',
    memTitle: 'Small Things Remembered',
    memSub: 'Habits and promises from past chats—add or edit anytime.',
    memPlaceholder: 'Save something worth remembering…',
    memSubmit: 'Save',
    perTitle: 'Choose Companion',
    perSub: 'Each persona carries its own contrast-verified palette.',
    thmTitle: 'Live Multi-Theme Engine',
    thmSub: 'One brand color generates light & dark palettes with AAA contrast.',
    expTitle: '7 Exported Platform Targets',
    expBadge: '0 check issues',
    expWxss: 'nibbo.wxss · WeChat Mini-Program',
    ariaQuickTheme: 'Switch color theme',
    ariaSend: 'Send message',
    ariaTabbar: 'Bottom navigation',
    ariaMoods: 'Quick moods',
    playVoice: 'Play voice note',
    pauseVoice: 'Pause voice note',
    docTitle: 'Sora · Nibbo AI Companion Mobile App',
    tabChat: 'Chat',
    tabMemory: 'Memory',
    tabPersonas: 'Personas',
    tabThemes: 'Themes',
    askPlaceholder: name => 'Say something to ' + name + '…',
    contrastFmt: t => t.inkContrast + ':1 · ' + (t.mode === 'dark' ? 'Dark' : 'Light'),
    themeShort: t => ({ base: 'Base', sakura: 'Sakura', taro: 'Taro', forest: 'Forest', gold: 'Gold' }[t.name] || t.name),
    themeFull: t => ({ base: 'Base Light', sakura: 'Sakura', taro: 'Taro', forest: 'Forest', gold: 'Gold' }[t.name] || t.label),
    justNow: 'Now',
    today: 'Today',
    moods: [
      { label: 'Long day', prompt: 'Today drained me, just want to unwind for a minute.' },
      { label: 'Save note', prompt: 'Help me remember one small win from today.' },
      { label: 'Wind down', prompt: 'Walk me through a quiet 3-minute reset.' },
    ],
    personas: [
      { id: 'qinghe', avatar: 'S', name: 'Sora', role: 'Evening Listener', theme: 'sakura', desc: 'Unrushed and warm—built for decompressing after a long build day.', greeting: 'Welcome back. Rough day? No need to structure it—start wherever you like.' },
      { id: 'wumian', avatar: 'M', name: 'Mina', role: 'Night Radio', theme: 'taro', desc: 'Slow cadence for bedtime notes and quiet mental tidy-ups.', greeting: 'Let us dim the lights. Hand me the last loose thought from today.' },
      { id: 'songjian', avatar: 'P', name: 'Pine', role: 'Deep Focus Buddy', theme: 'forest', desc: 'Low-glare OLED dark theme for late-night writing and reviews.', greeting: 'Desk lamp is on. 25 quiet minutes on one task, then we check in.' },
      { id: 'mowan', avatar: 'V', name: 'Vesper', role: 'Study Sparring', theme: 'gold', desc: 'Sharp and restrained—helps untangle tough product decisions.', greeting: 'Mute the noise for a second. What is the one decision that matters now?' },
    ],
    initialMessages: [
      { role: 'ai', text: 'Welcome back. Long day? No need to organize your thoughts—just start anywhere.', time: '21:18', voice: '0:14' },
      { role: 'user', text: 'Just shipped a release and my head is still racing.', time: '21:19' },
    ],
    memories: [
      { tag: 'Habit', date: 'Yesterday', text: 'Prefers low-glare dark mode after 10 PM so reading feels effortless.' },
      { tag: 'Style', date: '3d ago', text: 'Likes being heard first before listing two clear options.' },
      { tag: 'Goal', date: 'This week', text: 'One phone-free evening walk every week for 30 minutes.' },
    ],
    replies: [
      'Noted. You spent all day keeping things moving—you can set the pace down now.',
      'No need to solve it tonight. Saved to memory so you can look with fresh eyes.',
      'I am listening. The hardest stretch is behind you; take the rest slow.',
    ],
  },
};

const params = new URLSearchParams(window.location.search);
if (params.get('embedded') === '1') {
  document.documentElement.classList.add('is-embedded');
}
let lang = params.get('lang') === 'en' ? 'en' : 'zh';
let activeTheme = params.get('theme') || 'sakura';
if (!THEMES.some(t => t.name === activeTheme)) activeTheme = 'sakura';
let activeTab = 'chat';
let activePersonaIdx = 0;
let messages = COPY[lang].initialMessages.map(m => ({ ...m }));
let memories = COPY[lang].memories.map(m => ({ ...m }));
let replyIdx = 0;
let voiceTimer = null;

function getCopy() {
  return COPY[lang];
}

function getPersona() {
  return getCopy().personas[activePersonaIdx] || getCopy().personas[0];
}

function applyLang(nextLang) {
  const target = nextLang === 'en' ? 'en' : 'zh';
  if (target === lang) return;
  lang = target;
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  messages = COPY[lang].initialMessages.map(m => ({ ...m }));
  memories = COPY[lang].memories.map(m => ({ ...m }));
  replyIdx = 0;
  syncStaticCopy();
  renderAll(false);
}

function syncStaticCopy() {
  const c = getCopy();
  const p = getPersona();
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  document.title = c.docTitle;
  document.getElementById('chat-date').textContent = c.chatDate;
  const auraEl = document.getElementById('aura-title');
  if (auraEl && c.auraTitle) auraEl.textContent = c.auraTitle;
  document.getElementById('mem-title').textContent = c.memTitle;
  document.getElementById('mem-sub').textContent = c.memSub;
  document.getElementById('memory-input').placeholder = c.memPlaceholder;
  document.getElementById('mem-submit').textContent = c.memSubmit;
  document.getElementById('per-title').textContent = c.perTitle;
  document.getElementById('per-sub').textContent = c.perSub;
  document.getElementById('thm-title').textContent = c.thmTitle;
  document.getElementById('thm-sub').textContent = c.thmSub;
  document.getElementById('exp-title').textContent = c.expTitle;
  document.getElementById('exp-badge').textContent = c.expBadge;
  const wxssEl = document.getElementById('exp-wxss');
  if (wxssEl && c.expWxss) wxssEl.textContent = c.expWxss;
  const qtBtn = document.getElementById('quick-theme-btn');
  if (qtBtn && c.ariaQuickTheme) qtBtn.setAttribute('aria-label', c.ariaQuickTheme);
  const sendBtn = document.getElementById('send-btn');
  if (sendBtn && c.ariaSend) sendBtn.setAttribute('aria-label', c.ariaSend);
  const tabbar = document.getElementById('tabbar');
  if (tabbar && c.ariaTabbar) tabbar.setAttribute('aria-label', c.ariaTabbar);
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const k = el.getAttribute('data-i18n');
    if (c[k]) el.textContent = c[k];
  });
  document.getElementById('persona-avatar').textContent = p.avatar;
  document.getElementById('persona-name').textContent = p.name;
  document.getElementById('persona-sub').textContent = p.role + ' · ' + c.online;
  document.getElementById('composer-input').placeholder = c.askPlaceholder(p.name);
  const moodHost = document.getElementById('mood-strip');
  if (c.ariaMoods) moodHost.setAttribute('aria-label', c.ariaMoods);
  moodHost.innerHTML = '';
  c.moods.forEach(item => {
    const btn = document.createElement('button');
    btn.className = 'mood-chip';
    btn.type = 'button';
    btn.textContent = item.label;
    btn.onclick = () => sendMessage(item.prompt);
    moodHost.appendChild(btn);
  });
}

function applyTheme(name, notifyParent = true) {
  const prevTheme = activeTheme;
  activeTheme = THEMES.some(t => t.name === name) ? name : 'sakura';
  if (prevTheme !== activeTheme) {
    document.documentElement.classList.add('no-theme-transition');
  }
  if (activeTheme === 'base') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', activeTheme);
  const found = THEMES.find(t => t.name === activeTheme) || THEMES[0];
  document.getElementById('quick-theme-label').textContent = getCopy().themeShort(found);
  const tcMeta = document.getElementById('nb-theme-color');
  if (tcMeta) tcMeta.setAttribute('content', found.bg);
  renderThemes();
  if (prevTheme !== activeTheme) {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.documentElement.classList.remove('no-theme-transition');
      });
    });
  }
  if (notifyParent && window.parent && window.parent !== window) {
    try {
      window.parent.postMessage(
        {
          type: 'nibbo:theme-change',
          theme: activeTheme,
          mode: found.mode,
          bg: found.bg,
          accent: found.accent,
          inkContrast: found.inkContrast,
        },
        '*'
      );
    } catch {}
  }
}

function applyPersona(idx) {
  activePersonaIdx = idx;
  const p = getPersona();
  const c = getCopy();
  document.getElementById('persona-avatar').textContent = p.avatar;
  document.getElementById('persona-name').textContent = p.name;
  document.getElementById('persona-sub').textContent = p.role + ' · ' + c.online;
  document.getElementById('composer-input').placeholder = c.askPlaceholder(p.name);
  applyTheme(p.theme);
  renderPersonas();
}

function switchTab(tab) {
  activeTab = tab;
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('is-active', v.id === 'view-' + tab));
  document.querySelectorAll('.tab-btn').forEach(b => {
    if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  document.getElementById('chat-dock').classList.toggle('is-hidden', tab !== 'chat');
}

const PLAY_SVG = '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>';
const PAUSE_SVG = '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"></rect><rect x="14" y="4" width="4" height="16" rx="1"></rect></svg>';

function renderMessages(shouldScroll) {
  const host = document.getElementById('messages');
  const c = getCopy();
  if (voiceTimer) {
    clearTimeout(voiceTimer);
    voiceTimer = null;
  }
  host.innerHTML = '';
  messages.forEach(m => {
    const group = document.createElement('div');
    group.className = 'msg-group ' + (m.role === 'user' ? 'is-user' : 'is-ai');
    const el = document.createElement('article');
    el.className = 'msg ' + (m.role === 'user' ? 'msg-user' : 'msg-ai');
    const text = document.createElement('div');
    text.textContent = m.text;
    el.appendChild(text);
    if (m.voice) {
      const vc = document.createElement('div');
      vc.className = 'voice-card';
      vc.innerHTML =
        '<button class="voice-btn" type="button" aria-pressed="false" aria-label="' + c.playVoice + '">' +
          PLAY_SVG +
        '</button>' +
        '<div class="voice-bars">' +
          [6, 12, 9, 17, 13, 19, 10, 15, 20, 12, 16, 9, 14, 18, 11, 15, 8, 10].map((h, i) => '<span style="height:' + h + 'px;animation-delay:' + (i * 0.05) + 's"></span>').join('') +
        '</div>' +
        '<span class="voice-dur">' + m.voice + '</span>';
      const vbtn = vc.querySelector('button');
      vbtn.onclick = () => {
        const playing = vc.classList.toggle('is-playing');
        vbtn.setAttribute('aria-pressed', String(playing));
        vbtn.setAttribute('aria-label', playing ? c.pauseVoice : c.playVoice);
        vbtn.innerHTML = playing ? PAUSE_SVG : PLAY_SVG;
        if (voiceTimer) clearTimeout(voiceTimer);
        if (playing) {
          voiceTimer = setTimeout(() => {
            vc.classList.remove('is-playing');
            vbtn.setAttribute('aria-pressed', 'false');
            vbtn.setAttribute('aria-label', c.playVoice);
            vbtn.innerHTML = PLAY_SVG;
            voiceTimer = null;
          }, 4500);
        }
      };
      el.appendChild(vc);
    }
    const tm = document.createElement('span');
    tm.className = 'msg-time';
    tm.textContent = m.time;
    group.appendChild(el);
    group.appendChild(tm);
    host.appendChild(group);
  });
  if (shouldScroll) {
    // Scroll only this iframe document—never scrollIntoView(), which would yank the parent host page!
    requestAnimationFrame(() => {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
    });
  }
}

function renderMemories() {
  const host = document.getElementById('memory-list');
  host.innerHTML = '';
  memories.forEach(item => {
    const card = document.createElement('article');
    card.className = 'card';
    card.innerHTML =
      '<div class="card-row"><span class="tag"></span><span style="font-size:var(--nb-text-caption);color:var(--nb-ink-muted)"></span></div>' +
      '<p class="memory-item-text"></p>';
    card.querySelector('.tag').textContent = item.tag;
    card.querySelectorAll('span')[1].textContent = item.date;
    card.querySelector('.memory-item-text').textContent = item.text;
    host.appendChild(card);
  });
}

function renderPersonas() {
  const host = document.getElementById('persona-list');
  host.innerHTML = '';
  const c = getCopy();
  c.personas.forEach((p, idx) => {
    const th = THEMES.find(t => t.name === p.theme) || THEMES[0];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'persona-card';
    btn.setAttribute('aria-pressed', String(activePersonaIdx === idx));
    btn.innerHTML =
      '<span class="persona-orb" style="background:var(--orb-bg);color:var(--orb-ink)"></span>' +
      '<div class="persona-card-body">' +
        '<div class="card-row"><span class="persona-card-title"></span><span class="tag"></span></div>' +
        '<p class="persona-card-desc"></p>' +
      '</div>';
    btn.style.setProperty('--orb-bg', th.accent); // nibbo-ignore
    btn.style.setProperty('--orb-ink', th.accentInk || th.ink); // nibbo-ignore
    btn.querySelector('.persona-orb').textContent = p.avatar;
    btn.querySelector('.persona-card-title').textContent = p.name + ' · ' + p.role;
    btn.querySelector('.tag').textContent = c.themeShort(th);
    btn.querySelector('.persona-card-desc').textContent = p.desc;
    btn.onclick = () => {
      applyPersona(idx);
      messages.push({ role: 'ai', text: p.greeting, time: nowTime() });
      switchTab('chat');
      renderMessages(true);
    };
    host.appendChild(btn);
  });
}

function renderThemes() {
  const host = document.getElementById('theme-grid');
  host.innerHTML = '';
  const c = getCopy();
  // Put the 4 custom color themes in a clean 2x2 grid, followed by the full-width base theme card (zero orphan!)
  const ordered = [...THEMES.filter(t => t.name !== 'base'), ...THEMES.filter(t => t.name === 'base')];
  ordered.forEach(t => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'theme-card' + (t.name === 'base' ? ' is-full' : '');
    btn.setAttribute('aria-pressed', String(activeTheme === t.name));
    btn.innerHTML =
      '<div class="theme-preview-bar"><span style="background:var(--sw-bg)"></span><span style="background:var(--sw-surface)"></span><span style="background:var(--sw-accent)"></span></div>' +
      '<div><div class="theme-name"></div><div class="theme-contrast"></div></div>';
    // Swatch previews read directly from Nibbo token values emitted at build time (nibbo-ignore)
    btn.style.setProperty('--sw-bg', t.bg); // nibbo-ignore
    btn.style.setProperty('--sw-surface', t.surface); // nibbo-ignore
    btn.style.setProperty('--sw-accent', t.accent); // nibbo-ignore
    btn.querySelector('.theme-name').textContent = c.themeFull(t);
    btn.querySelector('.theme-contrast').textContent = c.contrastFmt(t);
    btn.onclick = () => applyTheme(t.name);
    host.appendChild(btn);
  });
}

function nowTime() {
  const d = new Date();
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

function sendMessage(raw) {
  const text = raw.trim();
  if (!text) return;
  messages.push({ role: 'user', text, time: nowTime() });
  renderMessages(true);
  const c = getCopy();
  setTimeout(() => {
    messages.push({ role: 'ai', text: c.replies[replyIdx++ % c.replies.length], time: nowTime() });
    renderMessages(true);
  }, 320);
}

const composerForm = document.getElementById('composer');
const composerInput = document.getElementById('composer-input');

composerInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    if (e.isComposing || e.keyCode === 229) return;
    composerForm.requestSubmit();
  }
});

composerForm.addEventListener('submit', e => {
  e.preventDefault();
  sendMessage(composerInput.value);
  composerInput.value = '';
});

document.getElementById('memory-form').addEventListener('submit', e => {
  e.preventDefault();
  const inp = document.getElementById('memory-input');
  const val = inp.value.trim();
  if (!val) return;
  const c = getCopy();
  memories.unshift({ tag: c.justNow, date: c.today, text: val });
  inp.value = '';
  renderMemories();
});

document.getElementById('quick-theme-btn').addEventListener('click', () => {
  const idx = THEMES.findIndex(t => t.name === activeTheme);
  const next = THEMES[(idx + 1) % THEMES.length];
  applyTheme(next.name);
});

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

// Listen to Nibbo Preview & Homepage Showcase theme / language switches
window.addEventListener('message', e => {
  if (!e.data || typeof e.data !== 'object') return;
  if (e.data.type === 'nibbo:sync') {
    if (e.data.lang === 'zh' || e.data.lang === 'en') applyLang(e.data.lang);
    if (e.data.theme) applyTheme(e.data.theme, false);
    if (window.parent && window.parent !== window) {
      try {
        window.parent.postMessage({ type: 'nibbo:synced', theme: activeTheme, lang }, '*');
      } catch {}
    }
    return;
  }
  if (e.data.type === 'nibbo:theme' && e.data.theme) applyTheme(e.data.theme, false);
  if (e.data.type === 'nibbo:lang' && (e.data.lang === 'zh' || e.data.lang === 'en')) applyLang(e.data.lang);
});

function renderAll(shouldScroll) {
  renderMessages(shouldScroll);
  renderMemories();
  renderPersonas();
  applyTheme(activeTheme, false);
}

syncStaticCopy();
renderAll(false);
if (window.parent && window.parent !== window) {
  try {
    window.parent.postMessage({ type: 'nibbo:ready', theme: activeTheme, lang }, '*');
  } catch {}
}
`;
}

function renderTemplateReadme(styleId, themeSpecs, targets) {
  return `# AI 陪伴 App · 手机端模板（Nibbo 系统产物）

这套模板完全由 Nibbo 系统自动生成，用来验证「1 套核心令牌 + 4 套自动对比度配色 + 多端框架导出 + 手机端规范 + 零报错 check」完整闭环。

## 包含什么
- **基础风格**：\`${styleId}\`（\`.nibbo/tokens.json\`、\`.nibbo/tokens.css\`、\`.nibbo/mobile.md\`）
- **4 套用户可选配色主题**（\`.nibbo/themes/*.tokens.json\` + \`.nibbo/themes.css\`）：
${themeSpecs.map(t => `  - \`${t.name}\`（${t.label}）：主色 \`${t.accent}\`${t.bg ? `，底色 \`${t.bg}\`` : ''}`).join('\n')}
- **多端导出**（\`.nibbo/export/\`）：\`${targets.join(', ')}\`
- **4 Tab 可交互手机端界面**（\`index.html\` / \`styles.css\` / \`app.js\`）：对话、记忆日记、角色切换、主题对比度面板

## 本地预览与检查
\`\`\`bash
# 多尺寸手机并排预览（iPhone SE / iPhone 15 Pro / Android）+ 实时切换 5 套配色
npx -y nibbo-cli@latest preview .

# 运行规范与手机端严格检查（0 错误 0 提醒）
npx -y nibbo-cli@latest check --mobile --strict
\`\`\`
`;
}

export async function scaffoldTemplate(templateId, cwd, { style = null, lang = 'zh', targets = null, skillSrcPath = '', agents = [] } = {}) {
  const tpl = TEMPLATES.find(t => t.id === templateId);
  if (!tpl) {
    throw new Error(`未知模板 "${templateId}"。可选：${TEMPLATES.map(t => t.id).join(', ')}`);
  }

  await mkdir(cwd, { recursive: true });
  const existingBase = await loadBaseDoc(cwd);
  const styleObj = style || DEFAULT_SOFT_UTILITY_STYLE;
  const baseDoc = existingBase || buildTokens(styleObj);
  const styleId = baseDoc.$extensions?.[NS]?.styleId || styleObj.id;
  const styleName = baseDoc.$extensions?.[NS]?.name?.[lang] || styleObj.name?.[lang] || styleId;

  const nibboDir = path.join(cwd, '.nibbo');
  const themesDir = path.join(nibboDir, 'themes');
  const exportDir = path.join(nibboDir, 'export');
  await mkdir(themesDir, { recursive: true });
  await mkdir(exportDir, { recursive: true });

  // 1. Write base tokens + mobile.md (+ companion brief/taste/story if not already present)
  await writeFile(path.join(nibboDir, 'tokens.json'), JSON.stringify(baseDoc, null, 2) + '\n', 'utf8');
  const cssHeader = styleObj.tokensCss ? `${styleObj.tokensCss.trimEnd()}\n\n` : '';
  await writeFile(path.join(nibboDir, 'tokens.css'), `${cssHeader}${toCssVars(baseDoc, styleObj.tokensCss || '')}\n`, 'utf8');
  await writeFile(path.join(nibboDir, 'mobile.md'), buildMobileContract(styleObj, baseDoc, lang), 'utf8');

  const writeIfMissing = async (fname, body) => {
    const p = path.join(nibboDir, fname);
    try {
      await access(p);
    } catch {
      await writeFile(p, body.trimEnd() + '\n', 'utf8');
    }
  };
  await writeIfMissing(
    'brief.md',
    `---\nproduct: AI Companion App\nstyle_id: ${styleId}\n---\n\n# Brand Brief · AI 陪伴 App\n\n## 1. 一句话定位\n给下班后想安静聊几句、被记住小事的手机用户，提供低噪、有温度的日常 AI 陪伴。\n\n## 2. 核心价值取向（≤ 3）\n1. **不打扰的陪伴感**：安静留白、低刺激色板，不弹催促小红点和喧闹浮层。\n2. **多主题仍清晰易读**：用户可自由切换樱花 / 香芋 / 森林 / 鎏金，正文与链接始终满足 WCAG 对比度。\n3. **单手拇指区顺手**：高频操作全落底部，输入不缩放，长聊不累眼。\n`
  );
  await writeIfMissing(
    'taste.md',
    `---\nstyle_id: ${styleId}\n---\n\n# Taste Contract · AI Companion Mobile (${styleId})\n\n## REQUIRE\n- 只使用 \`.nibbo/export/nibbo.css\`（或对应原生导出文件）里的颜色、字体、圆角与间距令牌。\n- 淡色主题（如樱花、香芋）按钮底色用 \`--nb-accent\`，文字/链接/选中态一律用 \`--nb-accent-text\`。\n- 严格遵守 \`.nibbo/mobile.md\`：\`100dvh\`、44px 触控热区、16px 输入框、安全区内边距。\n\n## REJECT\n- 严禁紫蓝霓虹渐变、发光气泡、高饱和荧光背景。\n- 严禁拿 Emoji 充当导航图标或硬写 Tailwind/Material 默认色板。\n`
  );
  await writeIfMissing(
    'story.md',
    `---\nstyle_id: ${styleId}\n---\n\n# Story & Voice Contract · AI Companion\n\n- **人格**：温和、克制、不急着说教的倾听者。\n- **这样说**：「先喝半杯温水，把明天的事留给明早的你。」\n- **绝不说**：「作为您的智能 AI 助手，我将全方位赋能您的情绪价值！」\n`
  );

  // 2. Generate 4 contrast-verified themes
  const themes = tpl.themes.map(sp => buildTheme(baseDoc, sp));
  for (const th of themes) {
    const name = th.$extensions[NS].theme;
    await writeFile(path.join(themesDir, `${name}.tokens.json`), JSON.stringify(th, null, 2) + '\n', 'utf8');
  }
  await writeFile(
    path.join(nibboDir, 'themes.css'),
    `/* Nibbo themes for AI Companion Mobile App */\n${themes.map(th => themeCss(th)).join('\n\n')}\n`,
    'utf8'
  );

  // 3. Export to all mobile + web stacks
  const exportList = targets?.length ? targets : tpl.defaultTargets;
  const exported = exportTokens(baseDoc, themes, exportList);
  for (const [fname, content] of Object.entries(exported)) {
    await writeFile(path.join(exportDir, fname), content, 'utf8');
  }

  // 4. Sync agent rule files
  const agentRes = await syncAgentRules(cwd, { agents, skillSrcPath, styleId });

  // 5. Build clean theme summary metadata (using only Nibbo-derived colors!)
  const themeSummaries = [
    {
      name: 'base',
      label: `默认 · ${styleName}`,
      shortLabel: '默认',
      mode: baseDoc.$extensions?.[NS]?.mode || 'light',
      bg: baseDoc.color.bg.$value.hex,
      surface: baseDoc.color.surface.$value.hex,
      ink: baseDoc.color.ink.$value.hex,
      accent: baseDoc.color.accent.$value.hex,
      accentInk: baseDoc.color['accent-ink'].$value.hex,
      inkContrast: baseDoc.$extensions?.[NS]?.contrast?.['ink/bg'] || 14,
    },
    ...themes.map(th => {
      const m = th.$extensions[NS];
      return {
        name: m.theme,
        label: m.label || m.theme,
        shortLabel: String(m.label || m.theme).split(/\s+/)[0],
        mode: m.mode,
        bg: th.color.bg.$value.hex,
        surface: th.color.surface.$value.hex,
        ink: th.color.ink.$value.hex,
        accent: th.color.accent.$value.hex,
        accentInk: th.color['accent-ink'].$value.hex,
        inkContrast: m.contrast['ink/bg'],
      };
    }),
  ];

  // 6. Write runnable mobile web/PWA app consuming .nibbo/export/nibbo.css
  await writeFile(path.join(cwd, 'styles.css'), renderStylesCss(), 'utf8');
  await writeFile(path.join(cwd, 'index.html'), renderIndexHtml(styleName), 'utf8');
  await writeFile(path.join(cwd, 'app.js'), renderAppJs(themeSummaries), 'utf8');
  await writeFile(path.join(cwd, 'README.md'), renderTemplateReadme(styleId, tpl.themes, exportList), 'utf8');

  return {
    templateId: tpl.id,
    styleId,
    themes: themes.map(th => th.$extensions[NS].theme),
    exported: Object.keys(exported),
    agentFiles: agentRes.written,
  };
}
