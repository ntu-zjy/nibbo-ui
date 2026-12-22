// Deterministic Anti-AI-Slop scanner for `nibbo-cli check --slop` (and default `drift-check`).
// Zero LLM dependency: catches concrete 1st-gen & 2nd-gen AI copy/layout clichés statically.

const SLOP_RULES = [
  {
    id: 'copy-buzzword-zh',
    severity: 'warning',
    re: /(?:赋能|全链路|一站式|释放无限潜能|封神|炸裂|王炸|吊打|震惊)/g,
    message: {
      zh: '出现高频 AI 营销套词，建议改写为具体产品事实或数字',
      en: 'AI marketing buzzword detected; replace with a concrete product fact',
    },
    suggestion: 'concrete fact / metric',
  },
  {
    id: 'copy-contrast-zh',
    severity: 'warning',
    re: /(?:其实不是[^。！？\n]{1,24}而是|与其说是[^。！？\n]{1,24}不如说是)/g,
    message: {
      zh: '出现 AI 经典对比转折套句，建议直接说核心价值',
      en: 'Formulaic AI contrast phrasing detected; state the value directly',
    },
    suggestion: 'direct statement',
  },
  {
    id: 'copy-buzzword-en',
    severity: 'warning',
    re: /\b(?:Supercharge your|Revolutionize your|Unlock the power of|Elevate your workflow|Next-gen AI-powered)\b/gi,
    message: {
      zh: '出现英文 AI 模板口号，建议改为具体结果承诺',
      en: 'Generic AI SaaS slogan detected; replace with a concrete outcome',
    },
    suggestion: 'specific outcome headline',
  },
  {
    id: 'purple-neon-gradient',
    severity: 'error',
    re: /\b(?:from|via|to)-(?:purple|violet|fuchsia|indigo)-(?:400|500|600)\b[^"'\n]{0,40}\b(?:to|via)-(?:indigo|violet|purple|cyan|pink)-(?:400|500|600)\b/gi,
    message: {
      zh: '命中一代 AI 紫蓝霓虹渐变套壳，换回项目锁定色板',
      en: '1st-gen purple/indigo AI neon gradient detected; use locked brand tokens',
    },
    suggestion: 'var(--nb-accent) / solid editorial contrast',
  },
  {
    id: 'overflow-100vw',
    severity: 'error',
    re: /\b(?:width|min-width|max-width)\s*:\s*100vw\b/gi,
    message: {
      zh: '使用 100vw 易在桌面滚动条下造成横向溢出，改用 100%',
      en: '100vw causes horizontal overflow with classic scrollbars; use 100%',
    },
    suggestion: '100%',
  },
  {
    id: 'hero-badge-dot',
    severity: 'warning',
    re: /class=["'][^"']*(?:hero-badge|eyebrow-pill|status-badge-pill)[^"']*["']/gi,
    message: {
      zh: '检测到标题上方胶囊徽章（典型 AI 首屏套路），无明确实时状态需求请删除',
      en: 'Badge-above-headline AI cliché detected; remove unless showing live state',
    },
    suggestion: 'clean display headline without decorative pill',
  },
];

const TEXT_EXTS = new Set([
  '.html', '.htm', '.css', '.scss', '.sass', '.less',
  '.jsx', '.tsx', '.js', '.ts', '.mjs', '.vue', '.svelte', '.astro',
]);

export function scanSlopLine(line, ext) {
  if (!TEXT_EXTS.has(ext)) return [];
  // Ignore CSS/JS comments and nibbo-ignore markers
  if (/^\s*(\/\/|\/\*|\*|<!--)/.test(line)) return [];
  const findings = [];
  for (const rule of SLOP_RULES) {
    rule.re.lastIndex = 0;
    for (const m of line.matchAll(rule.re)) {
      findings.push({
        col: m.index + 1,
        severity: rule.severity,
        kind: 'slop',
        ruleId: rule.id,
        value: m[0].slice(0, 48),
        message: rule.message,
        suggestion: rule.suggestion,
      });
    }
  }
  return findings;
}
