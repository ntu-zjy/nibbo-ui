// Nibbo mobile design tokens, per-style mobile.md contract generator, and mobile code hygiene rules.
// One rule core for Mobile Web / PWA, WeChat mini-programs, uni-app, React Native, Flutter, SwiftUI & Compose.

const NS = 'org.jinglan.nibbo';
const px = value => ({ value, unit: 'px' });

export function buildMobileTokens(style = {}, radiusScale = {}) {
  const cat = style.category || 'utility';
  const roomy = cat === 'editorial' || cat === 'brand' || cat === 'creative';
  const sharp = (radiusScale.md ?? 8) <= 2;
  const sheetRadius = sharp ? 0 : Math.min(24, Math.max(16, radiusScale.lg || 20));

  const values = {
    'page-padding': [roomy ? 20 : 16, 'Horizontal outer gutter on phones (360-430px wide).'],
    'card-gap': [roomy ? 16 : 12, 'Vertical and horizontal gap between mobile cards.'],
    'nav-height': [48, 'Top mobile navigation bar height (excluding status bar / Dynamic Island).'],
    'tabbar-height': [56, 'Bottom thumb-zone tab bar height (excluding home indicator safe area).'],
    'touch-ios': [44, 'Minimum tap target on Mobile Web and iOS (44pt).'],
    'touch-android': [48, 'Minimum tap target on Android / Material 3 (48dp).'],
    'touch-gap': [8, 'Minimum separation between adjacent interactive targets.'],
    'input-font': [16, 'Minimum font size for text inputs to prevent iOS Safari focus zoom.'],
    'sheet-radius': [sheetRadius, 'Top corner radius for bottom sheets and mobile drawers (0px for sharp styles).'],
    'safe-top': [44, 'Fallback top safe-area inset when env(safe-area-inset-top) is unavailable.'],
    'safe-bottom': [34, 'Fallback bottom safe-area inset when env(safe-area-inset-bottom) is unavailable.'],
  };

  const group = {
    $type: 'dimension',
    $description: 'Phone-first layout, touch-target and safe-area tokens derived from the style.',
  };
  const cssVars = {};
  for (const [k, [v, desc]] of Object.entries(values)) {
    group[k] = { $value: px(v), $description: desc };
    cssVars[`mobile.${k}`] = `--nb-mobile-${k}`;
  }
  return { group, cssVars };
}

export function buildMobileContract(style, doc, lang = 'zh') {
  const meta = doc?.$extensions?.[NS] || {};
  const m = doc?.mobile || {};
  const val = (k, fallback) => m[k]?.$value?.value ?? fallback;
  const pad = val('page-padding', 16);
  const gap = val('card-gap', 12);
  const navH = val('nav-height', 48);
  const tabH = val('tabbar-height', 56);
  const sheetR = val('sheet-radius', 20);
  const h1m = doc?.font?.['size-mobile']?.h1?.$value?.value ?? 26;
  const h2m = doc?.font?.['size-mobile']?.h2?.$value?.value ?? 22;
  const body = doc?.font?.['size-mobile']?.body?.$value?.value ?? 16;
  const bodySm = doc?.font?.['size-mobile']?.['body-sm']?.$value?.value ?? 14;
  const leading = doc?.['line-height']?.cjk?.$value ?? 1.7;
  const accent = style?.palette?.accent || doc?.color?.accent?.$value?.hex || '#111111';
  const bg = style?.palette?.bg || doc?.color?.bg?.$value?.hex || '#FFFFFF';
  const mode = meta.mode || 'light';
  const styleName = style?.name?.[lang] || style?.id || 'Nibbo';

  if (lang === 'en') {
    return `---
style_id: ${style?.id || meta.styleId || 'custom'}
protocol: nibbo/mobile@1.0
mode: ${mode}
---

# Mobile Contract · ${styleName}

Apply these rules whenever building a phone app, mini-program, PWA, or responsive mobile screen (\`< 640px\`).

## 1. Layout & Safe Areas
- **Single-column first**: Never cram desktop multi-column tables or horizontal navbars onto 360–430px screens. Outer gutter \`${pad}px\` (\`--nb-mobile-page-padding\`), card gap \`${gap}px\` (\`--nb-mobile-card-gap\`).
- **Safe areas are mandatory**: Always pad top bars for status bar / Dynamic Island (\`env(safe-area-inset-top)\`) and bottom bars / composers for the Home Indicator (\`env(safe-area-inset-bottom)\`).
- **Dynamic viewport height**: Use \`100dvh\` (or \`100svh\`) instead of \`100vh\` on mobile web so browser toolbars never cut off bottom buttons.
- **No horizontal overflow**: Every grid uses \`minmax(0, 1fr)\`; media and code blocks stay inside \`max-width: 100%\`.

## 2. Thumb Zone & Touch Targets
- **Tap targets**: Every button, tab, icon action and list row hit area must be at least **44×44px** on Web/iOS (\`--nb-mobile-touch-ios\`) and **48×48dp** on Android (\`--nb-mobile-touch-android\`), with \`>= 8px\` spacing between neighboring targets.
- **Navigation**: Place primary navigation in a bottom tab bar (\`${tabH}px\` + bottom safe area, **3–5 tabs max**) and keep the top bar focused to a **single compact row** (\`${navH}px\`, < 12% viewport height — never stack 2+ sticky bars on phones).
- **PC Sidebar → Mobile Bottom Sheet**: On desktop (\`> 768px\`), use a persistent top bar + collapsible side inspector/rail. Below \`768px\`, collapse primary tabs into the bottom tab bar and convert every side inspector, filter panel, or spec drawer into a slide-up Bottom Sheet (\`--nb-mobile-sheet-radius: ${sheetR}px\`, \`0px\` for sharp styles) rather than dumping panels at the bottom of a long scroll or opening centered modals.
- **Complete Dual-Viewport Viewing**: Whenever a screen displays a desktop canvas or wide multi-column proof on a phone, offer a proportionally scaled fit-to-width view (with 1:1 zoom toggle) or synchronized Dual-Screen pane rather than crushing a 1280px desktop frame into a broken single column.

## 3. Mobile Typography & Inputs
- **Type scale**: H1 \`${h1m}px\`, H2 \`${h2m}px\`, Body \`${body}px\`, Secondary \`${bodySm}px\`, CJK line-height \`${leading}\`. Never drop readable copy below \`12px\`.
- **Prevent iOS auto-zoom**: Every \`input\`, \`textarea\`, and \`select\` MUST use \`font-size >= 16px\` (\`--nb-mobile-input-font\`).
- **Color discipline on small screens**: Base canvas \`${bg}\`, accent \`${accent}\` stays compact (active tab, primary CTA, key indicator). For pale accents on light backgrounds, always use \`accent-text\` (\`--nb-accent-text\`) for text and links.

## 4. Stack Mapping
- **Mobile Web / PWA**: Import \`.nibbo/tokens.css\` (mobile font sizes switch automatically under \`640px\`), add \`viewport-fit=cover\`.
- **WeChat Mini-Program / uni-app**: Export with \`npx nibbo-cli export --to wxss,scss\`; respect top-right menu capsule clearance when using custom navbars.
- **Flutter**: Export \`--to flutter\`; wrap screens in \`SafeArea\`, use \`NibboText.h1(mobile: true)\`, \`nibboTouchTarget\`.
- **SwiftUI**: Export \`--to swiftui\`; use \`.safeAreaInset(edge: .bottom)\`, \`NibboFont.h1(mobile: true)\`.
- **Jetpack Compose**: Export \`--to compose\`; apply \`Modifier.windowInsetsPadding(WindowInsets.safeDrawing)\` and \`48.dp\` min touch targets.

## 5. Pre-Ship Verification
- Run \`npx -y nibbo-cli@latest check --mobile\` to scan colors, fonts, radii and mobile pitfalls.
- Run \`npx -y nibbo-cli@latest preview\` to inspect iPhone SE (375px), iPhone 15 Pro (393px), Pixel (412px), iPad and Desktop side by side with live theme switching.
`;
  }

  return `---
style_id: ${style?.id || meta.styleId || 'custom'}
protocol: nibbo/mobile@1.0
mode: ${mode}
---

# 手机端设计规范 · ${styleName}

凡是做手机 App、小程序、uni-app、PWA 或移动端适配页面（宽度 \`< 640px\`），一律遵守以下规则。

## 1. 版式与安全区
- **单列优先**：360–430px 屏幕严禁硬塞桌面多栏表格或挤爆顶栏。页面左右留白 \`${pad}px\`（\`--nb-mobile-page-padding\`），卡片间距 \`${gap}px\`（\`--nb-mobile-card-gap\`）。
- **必须留安全区**：顶栏预留状态栏 / 灵动岛安全区（\`env(safe-area-inset-top)\`），底部导航和输入框预留 Home 指示条安全区（\`env(safe-area-inset-bottom)\`）。
- **视口高度用 \`100dvh\`**：移动浏览器禁止直接用 \`100vh\` 撑满全屏（地址栏伸缩会遮挡底部按钮），改用 \`100dvh\` 或 \`100svh\`。
- **零横向溢出**：网格一律 \`minmax(0, 1fr)\`，图片与代码块限制 \`max-width: 100%\`。

## 2. 拇指区与触控热区
- **最小点击热区**：所有按钮、图标操作、开关、标签的点击热区不得小于 **44×44px**（Web / iOS，\`--nb-mobile-touch-ios\`）或 **48×48dp**（Android，\`--nb-mobile-touch-android\`），相邻热区间距 \`≥ 8px\`。
- **主导航放底部、顶栏单行克制**：主入口用底部 Tab 栏（高 \`${tabH}px\` + 底部安全区，**最多 3–5 个 Tab**）；顶栏严格保持**单行克制**（高 \`${navH}px\`，不超过视口高度 12%，手机上严禁堆叠两层以上吸顶栏）。
- **PC 侧栏 → 手机底部抽屉（双端同构规范）**：桌面端（\`> 768px\`）用单行顶栏 + 可折叠右侧边栏；手机端（\`<= 768px\`）自动切为「单行顶栏 + 底部 Tab 栏」，把 PC 侧边栏、筛选面板或规范代码抽屉统一收进底部弹出抽屉（Bottom Sheet，顶部圆角 \`${sheetR}px\`，硬朗风格为 \`0px\`），绝不把侧栏塞到长页最底端或弹大块居中弹窗。
- **小屏完整看双端**：当页面需要在手机上展示桌面宽屏内容或双端对照时，采用等比缩放桌面视口（带「适应屏宽 / 1:1 原寸」切换）或上下双屏同步视图，确保手机上也能看完整、不裁切。

## 3. 手机端字号与输入防踩坑
- **手机端字阶**：主标题 H1 \`${h1m}px\`、次标题 H2 \`${h2m}px\`、正文 \`${body}px\`、辅助字 \`${bodySm}px\`，中文正文行高 \`${leading}\`；可读文字不要低于 \`12px\`。
- **输入框字号 ≥ 16px**：所有 \`input\`、\`textarea\`、\`select\` 必须 \`font-size >= 16px\`（\`--nb-mobile-input-font\`），否则 iOS Safari 聚焦时会强行放大页面。
- **小屏色彩克制**：主底色 \`${bg}\`，强调色 \`${accent}\` 只落在主按钮、选中 Tab 与关键状态；淡色主色做文字/链接时改用 \`--nb-accent-text\` 确保对比度 ≥ 4.5:1。

## 4. 各框架落地方式
- **Mobile Web / PWA**：引入 \`.nibbo/tokens.css\`（\`< 640px\` 自动切换手机字阶），HTML 加 \`viewport-fit=cover\`。
- **微信小程序 / uni-app**：运行 \`npx nibbo-cli export --to wxss,scss\`；自定义顶栏时右侧必须避让微信胶囊按钮。
- **Flutter**：\`npx nibbo-cli export --to flutter\`，页面包 \`SafeArea\`，字号用 \`NibboText.h1(mobile: true)\`，热区用 \`nibboTouchTarget\`。
- **SwiftUI**：\`npx nibbo-cli export --to swiftui\`，底部操作栏用 \`.safeAreaInset(edge: .bottom)\`，字号用 \`NibboFont.h1(mobile: true)\`。
- **Jetpack Compose**：\`npx nibbo-cli export --to compose\`，安全区用 \`Modifier.windowInsetsPadding(WindowInsets.safeDrawing)\`，热区用 \`48.dp\`。

## 5. 交付前验收
- 运行 \`npx -y nibbo-cli@latest check --mobile\` 检查色板、字体、圆角与手机端常见踩坑。
- 运行 \`npx -y nibbo-cli@latest preview\` 同时预览 iPhone SE（375px）、iPhone 15 Pro（393px）、Pixel（412px）、iPad 与桌面端，并一键切换所有配色主题。
`;
}

// Mobile hygiene checks for `nibbo-cli check --mobile`
export function scanMobileLine(line, ext, { inInputRule = false } = {}) {
  const out = [];
  const isWeb = ['.css', '.scss', '.sass', '.less', '.html', '.htm', '.vue', '.svelte', '.astro', '.jsx', '.tsx', '.wxss', '.acss'].includes(ext);
  if (!isWeb) return out;

  // 1) 100vh on mobile browsers gets clipped by the dynamic address bar
  for (const m of line.matchAll(/\b100vh\b/g)) {
    if (/\b100[ds]vh\b/.test(line)) continue; // fallback + dvh on same line is fine
    out.push({
      col: m.index + 1,
      severity: 'warning',
      kind: 'mobile',
      value: '100vh',
      message: {
        zh: '手机浏览器里 100vh 容易被地址栏遮挡底部按钮',
        en: '100vh clips behind mobile browser address bars',
      },
      suggestion: '100dvh（或 100svh）',
    });
  }

  // 2) Input font-size < 16px triggers iOS Safari auto-zoom
  if (inInputRule || /(?:<input|<textarea|<select|\binput\b|\btextarea\b|\bselect\b)/i.test(line)) {
    for (const m of line.matchAll(/font-?size\s*[:=]\s*["']?(\d+(?:\.\d+)?)px/gi)) {
      const sz = parseFloat(m[1]);
      if (sz > 0 && sz < 16) {
        out.push({
          col: m.index + 1,
          severity: 'warning',
          kind: 'mobile',
          value: `${sz}px`,
          message: {
            zh: `输入框字号 ${sz}px 小于 16px，iOS Safari 聚焦时会强行放大页面`,
            en: `input font-size ${sz}px is under 16px and triggers iOS Safari zoom on focus`,
          },
          suggestion: 'var(--nb-mobile-input-font) (16px)',
        });
      }
    }
  }

  // 3) Unreadable micro text < 11px
  for (const m of line.matchAll(/font-?size\s*:\s*(\d+(?:\.\d+)?)px/gi)) {
    const sz = parseFloat(m[1]);
    if (sz > 0 && sz < 11) {
      out.push({
        col: m.index + 1,
        severity: 'warning',
        kind: 'mobile',
        value: `${sz}px`,
        message: {
          zh: `字号 ${sz}px 在手机屏幕上偏小难读（建议 ≥ 12px）`,
          en: `font-size ${sz}px is too small to read comfortably on a phone (min 12px)`,
        },
        suggestion: 'var(--nb-text-caption) (12px)',
      });
    }
  }

  // 4) Hardcoded wide width without max-width
  for (const m of line.matchAll(/(?<![a-z-])width\s*:\s*(\d+)px/gi)) {
    const w = parseInt(m[1], 10);
    if (w >= 480 && !/max-width/i.test(line)) {
      out.push({
        col: m.index + 1,
        severity: 'warning',
        kind: 'mobile',
        value: `width: ${w}px`,
        message: {
          zh: `固定宽度 ${w}px 在手机屏上会导致横向溢出`,
          en: `fixed width ${w}px overflows phone viewports horizontally`,
        },
        suggestion: `width: 100%; max-width: ${w}px`,
      });
    }
  }

  return out;
}
