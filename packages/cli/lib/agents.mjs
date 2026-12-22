// Single source of truth for AI coding agent compatibility and rule-file generation.
// Consumed by the CLI (`init`, `add`, `pull`, `agents`), the public catalog builder, and docs.
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const HOOK_START = '<!-- nibbo:brand-anchor -->';
export const HOOK_END = '<!-- /nibbo:brand-anchor -->';
export const MCP_URL = 'https://nibbo.jinglan.org/mcp';
export const CLAUDE_STOP_HOOK_CMD = 'npx -y nibbo-cli@latest gate --hook claude';
export const CLAUDE_STOP_HOOK_TIMEOUT = 90;

// Canonical Nibbo agent contract rules — every tool's rule file is rendered from these lines.
export const CANONICAL_RULES = [
  'Before building UI or writing product copy, ALWAYS read `.nibbo/brief.md`, `.nibbo/taste.md`, `.nibbo/story.md`, `.nibbo/mobile.md` (when building phone/responsive UI), `.nibbo/deal.json` (if dealt), and the design tokens (`.nibbo/tokens.json`, CSS variables in `.nibbo/tokens.css`, themes in `.nibbo/themes.css`).',
  'For fresh projects without a locked system, deal a trade-safe, non-repeating direction with `npx -y nibbo-cli@latest deal --trade <trade> --tone calm|balanced|bold --write` (or open `npx -y nibbo-cli@latest flow --once`).',
  'Use only token colors, fonts, radii, spacing and mobile touch sizes; never invent off-palette values or swap in framework default palettes (Tailwind `pink-500`, Flutter `Colors.pink`, SwiftUI `.pink`).',
  'Strictly enforce every `REJECT` guardrail in `.nibbo/taste.md` and `.nibbo/deal.json`. When no image-generation API key is available, NEVER draw crude placeholder SVGs: fetch commercial-safe studio photos via `npx -y nibbo-cli@latest media fetch <trade> --out assets/photos` and real icons via `npx -y nibbo-cli@latest icons scan <file> --out assets/icons`.',
  'Avoid unnecessary secondary labels and descriptions. Let the layout do the explaining. Before adding a line of small text, try to fix the order, size, grouping or picture instead; keep form labels, alt text, prices, errors and legal notes.',
  'Before finishing, run `npx -y nibbo-cli@latest gate` (real headless Chrome + static token/slop/drift audit; or `npx -y nibbo-cli@latest check --browser`) and fix every `FAIL` / `✗` before handing off.',
  'If Nibbo misreports a token, an export fails, or an agent integration breaks, report it with `npx -y nibbo-cli@latest feedback` or the MCP `send_feedback` tool.',
];

export const AGENT_MATRIX = [
  {
    id: 'claude',
    name: 'Claude Code',
    rulePath: 'CLAUDE.md',
    ruleFormat: 'block',
    readsAgentsMd: false,
    readsSkill: true,
    mcpSupport: 'http',
    mcpCmd: `claude mcp add --transport http nibbo ${MCP_URL}`,
    mcpCmdPro: `claude mcp add --transport http nibbo ${MCP_URL} --header "Authorization: Bearer $(npx -y nibbo-cli token)"`,
    mcpConfigPath: '.mcp.json',
    status: 'verified',
    testedVersion: '2.1.345',
    testedDate: '2026-12-12',
    detectPaths: ['CLAUDE.md', '.claude', '.mcp.json'],
    notes: {
      zh: '原生读 CLAUDE.md + .agents/skills/；实测 claude mcp add --transport http 直接写通 .mcp.json',
      en: 'Reads CLAUDE.md & .agents/skills/; verified HTTP MCP via `claude mcp add --transport http`.',
    },
  },
  {
    id: 'codex',
    name: 'OpenAI Codex',
    rulePath: 'AGENTS.md',
    ruleFormat: 'block',
    readsAgentsMd: true,
    readsSkill: true,
    mcpSupport: 'http',
    mcpCmd: `codex mcp add nibbo --url ${MCP_URL}`,
    mcpCmdPro: `codex mcp add nibbo --url ${MCP_URL} --bearer-token-env-var NIBBO_TOKEN`,
    mcpConfigPath: '~/.codex/config.toml',
    status: 'verified',
    testedVersion: '0.172.0',
    testedDate: '2026-12-12',
    detectPaths: ['AGENTS.md', '.codex'],
    notes: {
      zh: '原生读 AGENTS.md + .agents/skills/；实测 codex mcp --url 识别 Streamable HTTP',
      en: 'Reads AGENTS.md & .agents/skills/; verified Streamable HTTP MCP via `codex mcp add --url`.',
    },
  },
  {
    id: 'cursor',
    name: 'Cursor',
    rulePath: '.cursor/rules/nibbo.mdc',
    ruleFormat: 'mdc',
    readsAgentsMd: true,
    readsSkill: true,
    mcpSupport: 'http',
    mcpCmd: '{"mcpServers":{"nibbo":{"url":"https://nibbo.jinglan.org/mcp"}}}',
    mcpCmdPro: '{"mcpServers":{"nibbo":{"url":"https://nibbo.jinglan.org/mcp","headers":{"Authorization":"Bearer <token>"}}}}',
    mcpConfigPath: '.cursor/mcp.json',
    status: 'verified',
    testedVersion: '3.22.12',
    testedDate: '2026-12-12',
    detectPaths: ['.cursor', '.cursorrules'],
    notes: {
      zh: '同时支持 .cursor/rules/nibbo.mdc（alwaysApply）与 AGENTS.md；支持官网一键 deeplink 装 MCP',
      en: 'Reads .cursor/rules/nibbo.mdc (alwaysApply) and AGENTS.md; supports one-click MCP deeplink.',
    },
  },
  {
    id: 'antigravity',
    name: 'Antigravity',
    rulePath: 'AGENTS.md',
    ruleFormat: 'block',
    readsAgentsMd: true,
    readsSkill: true,
    mcpSupport: 'http',
    mcpCmd: '{"mcpServers":{"nibbo":{"url":"https://nibbo.jinglan.org/mcp"}}}',
    mcpCmdPro: '{"mcpServers":{"nibbo":{"url":"https://nibbo.jinglan.org/mcp","headers":{"Authorization":"Bearer <token>"}}}}',
    mcpConfigPath: '~/.gemini/mcp_config.json',
    status: 'verified',
    testedVersion: '2026-12',
    testedDate: '2026-12-12',
    detectPaths: ['.agents', '.gemini'],
    notes: {
      zh: '原生读 AGENTS.md 与 .agents/skills/nibbo-taste/SKILL.md，可直接调用 CLI 与远程 MCP',
      en: 'Natively discovers AGENTS.md and .agents/skills/nibbo-taste/SKILL.md alongside CLI & MCP.',
    },
  },
  {
    id: 'copilot',
    name: 'GitHub Copilot',
    rulePath: '.github/copilot-instructions.md',
    ruleFormat: 'block',
    readsAgentsMd: true,
    readsSkill: false,
    mcpSupport: 'http',
    mcpCmd: '{"servers":{"nibbo":{"type":"http","url":"https://nibbo.jinglan.org/mcp"}}}',
    mcpCmdPro: '{"servers":{"nibbo":{"type":"http","url":"https://nibbo.jinglan.org/mcp","headers":{"Authorization":"Bearer <token>"}}}}',
    mcpConfigPath: '.vscode/mcp.json',
    status: 'spec',
    testedVersion: '',
    testedDate: '',
    detectPaths: ['.github', '.vscode'],
    notes: {
      zh: '按官方文档适配：.github/copilot-instructions.md + .vscode/mcp.json（顶层键是 servers）',
      en: 'Configured from official spec: .github/copilot-instructions.md and .vscode/mcp.json ("servers").',
    },
  },
  {
    id: 'windsurf',
    name: 'Windsurf / Devin',
    rulePath: '.windsurf/rules/nibbo.md',
    ruleFormat: 'windsurf',
    readsAgentsMd: true,
    readsSkill: false,
    mcpSupport: 'http',
    mcpCmd: '{"mcpServers":{"nibbo":{"serverUrl":"https://nibbo.jinglan.org/mcp"}}}',
    mcpCmdPro: '{"mcpServers":{"nibbo":{"serverUrl":"https://nibbo.jinglan.org/mcp","headers":{"Authorization":"Bearer <token>"}}}}',
    mcpConfigPath: '~/.codeium/windsurf/mcp_config.json',
    status: 'spec',
    testedVersion: '',
    testedDate: '',
    detectPaths: ['.windsurf', '.windsurfrules', '.devin'],
    notes: {
      zh: '按官方文档适配：.windsurf/rules/nibbo.md（trigger: always_on），兼容 AGENTS.md',
      en: 'Configured from official spec: .windsurf/rules/nibbo.md (trigger: always_on) + AGENTS.md.',
    },
  },
  {
    id: 'gemini',
    name: 'Gemini CLI',
    rulePath: 'GEMINI.md',
    ruleFormat: 'block',
    readsAgentsMd: false,
    readsSkill: true,
    mcpSupport: 'http',
    mcpCmd: '{"mcpServers":{"nibbo":{"httpUrl":"https://nibbo.jinglan.org/mcp"}}}',
    mcpCmdPro: '{"mcpServers":{"nibbo":{"httpUrl":"https://nibbo.jinglan.org/mcp","headers":{"Authorization":"Bearer <token>"}}}}',
    mcpConfigPath: '.gemini/settings.json',
    status: 'spec',
    testedVersion: '',
    testedDate: '',
    detectPaths: ['GEMINI.md', '.gemini'],
    notes: {
      zh: '按官方文档适配：默认自动加载 GEMINI.md，MCP 配置使用 httpUrl 字段',
      en: 'Configured from official spec: reads GEMINI.md automatically; MCP uses `httpUrl`.',
    },
  },
  {
    id: 'trae',
    name: 'Trae',
    rulePath: '.trae/rules/nibbo.md',
    ruleFormat: 'markdown',
    readsAgentsMd: false,
    readsSkill: false,
    mcpSupport: 'http',
    mcpCmd: `Trae MCP Settings → HTTP URL: ${MCP_URL}`,
    mcpCmdPro: `Trae MCP Settings → HTTP URL: ${MCP_URL} + Header Authorization: Bearer <token>`,
    mcpConfigPath: '.trae/mcp.json',
    status: 'spec',
    testedVersion: '',
    testedDate: '',
    detectPaths: ['.trae'],
    notes: {
      zh: '按官方文档适配：.trae/rules/nibbo.md，MCP 在 Trae 设置中添加 Streamable HTTP',
      en: 'Configured from official spec: .trae/rules/nibbo.md; add Streamable HTTP URL in Trae MCP settings.',
    },
  },
  {
    id: 'lingma',
    name: '通义灵码',
    rulePath: '.lingma/rules/nibbo.md',
    ruleFormat: 'markdown',
    readsAgentsMd: false,
    readsSkill: false,
    mcpSupport: 'http',
    mcpCmd: `通义灵码 MCP 配置 → HTTP URL: ${MCP_URL}`,
    mcpCmdPro: `通义灵码 MCP 配置 → HTTP URL: ${MCP_URL} + Authorization: Bearer <token>`,
    mcpConfigPath: '.lingma/mcp.json',
    status: 'spec',
    testedVersion: '',
    testedDate: '',
    detectPaths: ['.lingma'],
    notes: {
      zh: '阿里云通义灵码：写入 .lingma/rules/nibbo.md，并配远程 Streamable HTTP MCP',
      en: 'Alibaba Tongyi Lingma: writes .lingma/rules/nibbo.md with remote Streamable HTTP MCP.',
    },
  },
  {
    id: 'qoder',
    name: 'Qoder',
    rulePath: '.qoder/rules/nibbo.md',
    ruleFormat: 'markdown',
    readsAgentsMd: true,
    readsSkill: true,
    mcpSupport: 'http',
    mcpCmd: `Qoder MCP 配置 → HTTP URL: ${MCP_URL}`,
    mcpCmdPro: `Qoder MCP 配置 → HTTP URL: ${MCP_URL} + Authorization: Bearer <token>`,
    mcpConfigPath: '.qoder/mcp.json',
    status: 'spec',
    testedVersion: '',
    testedDate: '',
    detectPaths: ['.qoder'],
    notes: {
      zh: '阿里 Agentic IDE：写入 .qoder/rules/nibbo.md，并兼容 AGENTS.md 与远程 HTTP MCP',
      en: 'Alibaba Qoder Agentic IDE: writes .qoder/rules/nibbo.md alongside AGENTS.md & remote HTTP MCP.',
    },
  },
  {
    id: 'cline',
    name: 'Cline',
    rulePath: '.clinerules/nibbo.md',
    ruleFormat: 'markdown',
    readsAgentsMd: true,
    readsSkill: false,
    mcpSupport: 'http',
    mcpCmd: '{"mcpServers":{"nibbo":{"url":"https://nibbo.jinglan.org/mcp","type":"streamableHttp"}}}',
    mcpCmdPro: '{"mcpServers":{"nibbo":{"url":"https://nibbo.jinglan.org/mcp","type":"streamableHttp","headers":{"Authorization":"Bearer <token>"}}}}',
    mcpConfigPath: 'cline_mcp_settings.json',
    status: 'spec',
    testedVersion: '',
    testedDate: '',
    detectPaths: ['.clinerules', '.cline'],
    notes: {
      zh: '按官方文档适配：.clinerules/nibbo.md，并原生兼容 AGENTS.md',
      en: 'Configured from official spec: .clinerules/nibbo.md; also reads AGENTS.md natively.',
    },
  },
  {
    id: 'roocode',
    name: 'Roo Code',
    rulePath: '.roo/rules/nibbo.md',
    ruleFormat: 'markdown',
    readsAgentsMd: true,
    readsSkill: false,
    mcpSupport: 'http',
    mcpCmd: '{"mcpServers":{"nibbo":{"url":"https://nibbo.jinglan.org/mcp","type":"streamableHttp"}}}',
    mcpCmdPro: '{"mcpServers":{"nibbo":{"url":"https://nibbo.jinglan.org/mcp","type":"streamableHttp","headers":{"Authorization":"Bearer <token>"}}}}',
    mcpConfigPath: '.roo/mcp.json',
    status: 'spec',
    testedVersion: '',
    testedDate: '',
    detectPaths: ['.roo', '.roorules'],
    notes: {
      zh: '按官方文档适配：.roo/rules/nibbo.md + .roo/mcp.json，并原生兼容 AGENTS.md',
      en: 'Configured from official spec: .roo/rules/nibbo.md + .roo/mcp.json; also reads AGENTS.md.',
    },
  },
  {
    id: 'workbuddy',
    name: 'WorkBuddy / CodeBuddy',
    rulePath: '.workbuddy/skills/nibbo-taste/SKILL.md',
    extraRulePaths: [
      { path: '.codebuddy/rules/nibbo/RULE.mdc', format: 'mdc', triggers: ['codebuddy', 'workbuddy'] },
    ],
    ruleFormat: 'workbuddy-skill',
    readsAgentsMd: true,
    readsSkill: true,
    mcpSupport: 'http',
    mcpCmd: '{"mcpServers":{"nibbo":{"url":"https://nibbo.jinglan.org/mcp"}}}',
    mcpCmdPro: '{"mcpServers":{"nibbo":{"url":"https://nibbo.jinglan.org/mcp","headers":{"Authorization":"Bearer <token>"}}}}',
    mcpConfigPath: '~/.workbuddy/mcp.json',
    status: 'spec',
    testedVersion: '',
    testedDate: '',
    detectPaths: ['.workbuddy', '.codebuddy'],
    notes: {
      zh: '腾讯 WorkBuddy / CodeBuddy：写入 .workbuddy/skills/nibbo-taste/SKILL.md 与 .codebuddy/rules/nibbo/RULE.mdc，并配 mcp.json',
      en: 'Tencent WorkBuddy / CodeBuddy: writes .workbuddy/skills/nibbo-taste/SKILL.md & .codebuddy/rules/nibbo/RULE.mdc + mcp.json.',
    },
  },
  {
    id: 'comate',
    name: '文心快码 Comate',
    rulePath: '.comate/rules/nibbo.mdr',
    ruleFormat: 'markdown',
    readsAgentsMd: false,
    readsSkill: false,
    mcpSupport: 'http',
    mcpCmd: '{"mcpServers":{"nibbo":{"type":"http","url":"https://nibbo.jinglan.org/mcp"}}}',
    mcpCmdPro: '{"mcpServers":{"nibbo":{"type":"http","url":"https://nibbo.jinglan.org/mcp","headers":{"Authorization":"Bearer <token>"}}}}',
    mcpConfigPath: '.comate/mcp.json',
    status: 'spec',
    testedVersion: '',
    testedDate: '',
    detectPaths: ['.comate', '.baidu-comate'],
    notes: {
      zh: '百度文心快码（Comate / Zulu）：写入 .comate/rules/nibbo.mdr 与 .comate/mcp.json',
      en: 'Baidu Comate (Zulu): writes .comate/rules/nibbo.mdr and connects via .comate/mcp.json.',
    },
  },
  {
    id: 'kimi',
    name: 'Kimi Code',
    rulePath: 'AGENTS.md',
    extraRulePaths: [
      { path: '.kimi/skills/nibbo-taste/SKILL.md', format: 'workbuddy-skill', triggers: ['kimi', 'kimi-code', 'kimi-cli'] },
    ],
    ruleFormat: 'block',
    readsAgentsMd: true,
    readsSkill: true,
    mcpSupport: 'http',
    mcpCmd: '{"mcpServers":{"nibbo":{"url":"https://nibbo.jinglan.org/mcp"}}}',
    mcpCmdPro: '{"mcpServers":{"nibbo":{"url":"https://nibbo.jinglan.org/mcp","headers":{"Authorization":"Bearer <token>"}}}}',
    mcpConfigPath: '~/.kimi/mcp.json',
    status: 'spec',
    testedVersion: '',
    testedDate: '',
    detectPaths: ['.kimi'],
    notes: {
      zh: 'Kimi Code CLI：原生读取 AGENTS.md 与 .kimi/skills/ / .agents/skills/，并支持远程 HTTP MCP',
      en: 'Kimi Code CLI: reads AGENTS.md and .kimi/skills/ / .agents/skills/ natively alongside remote HTTP MCP.',
    },
  },
  {
    id: 'kiro',
    name: 'Kiro',
    rulePath: '.kiro/steering/nibbo.md',
    ruleFormat: 'kiro',
    readsAgentsMd: true,
    readsSkill: false,
    mcpSupport: 'http',
    mcpCmd: '{"mcpServers":{"nibbo":{"url":"https://nibbo.jinglan.org/mcp"}}}',
    mcpCmdPro: '{"mcpServers":{"nibbo":{"url":"https://nibbo.jinglan.org/mcp","headers":{"Authorization":"Bearer <token>"}}}}',
    mcpConfigPath: '.kiro/settings/mcp.json',
    status: 'spec',
    testedVersion: '',
    testedDate: '',
    detectPaths: ['.kiro'],
    notes: {
      zh: 'AWS Kiro IDE：写入 .kiro/steering/nibbo.md（inclusion: always），并兼容 AGENTS.md',
      en: 'AWS Kiro IDE: writes .kiro/steering/nibbo.md (inclusion: always) and also reads AGENTS.md.',
    },
  },
  {
    id: 'opencode',
    name: 'OpenCode',
    rulePath: 'AGENTS.md',
    ruleFormat: 'block',
    readsAgentsMd: true,
    readsSkill: true,
    mcpSupport: 'http',
    mcpCmd: '{"mcp":{"nibbo":{"type":"remote","url":"https://nibbo.jinglan.org/mcp"}}}',
    mcpCmdPro: '{"mcp":{"nibbo":{"type":"remote","url":"https://nibbo.jinglan.org/mcp","headers":{"Authorization":"Bearer <token>"}}}}',
    mcpConfigPath: 'opencode.json',
    status: 'spec',
    testedVersion: '',
    testedDate: '',
    detectPaths: ['.opencode', 'opencode.json', 'opencode.jsonc'],
    notes: {
      zh: '开源终端编程 Agent：原生读 AGENTS.md 与 .agents/skills/，opencode.json 直连远程 MCP',
      en: 'Open-source terminal coding agent: reads AGENTS.md & .agents/skills/, connects via opencode.json.',
    },
  },
  {
    id: 'openclaw',
    name: 'OpenClaw',
    rulePath: 'AGENTS.md',
    ruleFormat: 'block',
    readsAgentsMd: true,
    readsSkill: true,
    mcpSupport: 'http',
    mcpCmd: '{"mcpServers":{"nibbo":{"url":"https://nibbo.jinglan.org/mcp"}}}',
    mcpCmdPro: '{"mcpServers":{"nibbo":{"url":"https://nibbo.jinglan.org/mcp","headers":{"Authorization":"Bearer <token>"}}}}',
    mcpConfigPath: '~/.openclaw/mcp.json',
    status: 'spec',
    testedVersion: '',
    testedDate: '',
    detectPaths: ['.openclaw'],
    notes: {
      zh: '原生兼容 AGENTS.md 与 .agents/skills/nibbo-taste/SKILL.md，可直接接入远程 HTTP MCP',
      en: 'Reads AGENTS.md and .agents/skills/nibbo-taste/SKILL.md natively alongside remote HTTP MCP.',
    },
  },
];

export const AGENT_IDS = AGENT_MATRIX.map(a => a.id);

const ALIASES = {
  'claude-code': 'claude',
  claudecode: 'claude',
  'github-copilot': 'copilot',
  vscode: 'copilot',
  'gemini-cli': 'gemini',
  devin: 'windsurf',
  marscode: 'trae',
  'tongyi-lingma': 'lingma',
  codebuddy: 'workbuddy',
  'tencent-workbuddy': 'workbuddy',
  'baidu-comate': 'comate',
  zulu: 'comate',
  'kimi-code': 'kimi',
  'kimi-cli': 'kimi',
  claw: 'openclaw',
  roo: 'roocode',
  'roo-code': 'roocode',
};

export function normalizeAgentId(raw) {
  const k = String(raw || '').trim().toLowerCase();
  if (!k) return '';
  if (AGENT_IDS.includes(k)) return k;
  return ALIASES[k] || '';
}

export function getAgentSpec(id) {
  const norm = normalizeAgentId(id);
  return AGENT_MATRIX.find(a => a.id === norm) || null;
}

export function renderHookBlock(styleId = '') {
  const styleLine = styleId ? `Active Nibbo style: \`${styleId}\`.\n` : '';
  return [
    HOOK_START,
    '## Nibbo Brand Anchor & Taste Contract',
    styleLine + CANONICAL_RULES.map(line => `- ${line}`).join('\n'),
    HOOK_END,
  ].join('\n');
}

export function upsertHookBlock(existingText, styleId = '') {
  const block = renderHookBlock(styleId);
  const start = existingText.indexOf(HOOK_START);
  const end = existingText.indexOf(HOOK_END);
  if (start >= 0 && end > start) {
    return (existingText.slice(0, start) + block + existingText.slice(end + HOOK_END.length)).trimEnd() + '\n';
  }
  const base = existingText.trimEnd();
  return (base ? `${base}\n\n${block}` : block) + '\n';
}

export function renderRuleContent(format, { existingText = '', styleId = '', header = '# Agent Instructions' } = {}) {
  const bullets = CANONICAL_RULES.map(line => `- ${line}`).join('\n');
  const styleLine = styleId ? `Active Nibbo style: \`${styleId}\`.\n\n` : '';
  if (format === 'block') {
    const base = existingText || `${header}\n`;
    return upsertHookBlock(base, styleId);
  }
  if (format === 'mdc') {
    return [
      '---',
      'description: Enforce Nibbo brief.md, taste.md, story.md, mobile.md and design tokens',
      'alwaysApply: true',
      '---',
      '',
      '# Nibbo Brand Anchor & Taste Contract',
      '',
      `${styleLine}${bullets}`,
      '',
    ].join('\n');
  }
  if (format === 'windsurf') {
    return [
      '---',
      'trigger: always_on',
      'description: "Enforce Nibbo brief.md, taste.md, story.md, mobile.md and design tokens"',
      '---',
      '',
      '# Nibbo Brand Anchor & Taste Contract',
      '',
      `${styleLine}${bullets}`,
      '',
    ].join('\n');
  }
  if (format === 'kiro') {
    return [
      '---',
      'inclusion: always',
      '---',
      '',
      '# Nibbo Brand Anchor & Taste Contract',
      '',
      `${styleLine}${bullets}`,
      '',
    ].join('\n');
  }
  if (format === 'workbuddy-skill') {
    return [
      '---',
      'name: "nibbo-taste"',
      'display_name: "Nibbo 品牌审美契约"',
      'display_name_en: "Nibbo Brand Taste Contract"',
      'description: "写页面、改 UI 或写产品文案前先读取 .nibbo 设计令牌与规范，交付前运行 nibbo-cli check 防止跑偏。"',
      'version: 1.0.0',
      'examples_zh: ["按当前 Nibbo 风格重做首页", "按主色生成一套高对比度主题", "检查页面里规范外的颜色和字体"]',
      'examples_en: ["Redesign the homepage with Nibbo tokens", "Generate a contrast-safe color theme", "Check off-token colors and fonts"]',
      '---',
      '',
      '# Nibbo Brand Anchor & Taste Contract',
      '',
      `${styleLine}${bullets}`,
      '',
    ].join('\n');
  }
  return [
    '# Nibbo Brand Anchor & Taste Contract',
    '',
    `${styleLine}${bullets}`,
    '',
  ].join('\n');
}

async function exists(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

export async function detectProjectAgents(cwd) {
  const found = new Set();
  for (const agent of AGENT_MATRIX) {
    for (const rel of agent.detectPaths) {
      if (await exists(path.join(cwd, rel))) {
        found.add(agent.id);
        break;
      }
    }
  }
  return [...found];
}

function isNibboGateHookCommand(cmd) {
  const s = String(cmd || '');
  return /\bnibbo(?:-cli)?(?:@[^\s]+)?\s+gate\b/i.test(s);
}

/**
 * Safely merge a Claude Code Stop hook (`npx -y nibbo-cli@latest gate --hook claude`)
 * into `<cwd>/.claude/settings.local.json` without clobbering existing settings or hooks.
 */
export async function installStopHook(
  cwd,
  { agent = 'claude', command = CLAUDE_STOP_HOOK_CMD, timeout = CLAUDE_STOP_HOOK_TIMEOUT } = {}
) {
  const normAgent = normalizeAgentId(agent) || String(agent || 'claude').trim().toLowerCase();
  if (normAgent !== 'claude') {
    return {
      ok: true,
      agent: normAgent,
      skipped: true,
      reason: `Automatic Stop hook installation currently supports Claude Code (.claude/settings.local.json). For ${normAgent}, run \`npx -y nibbo-cli@latest gate --hook ${normAgent}\` in your agent hook config.`,
      path: null,
      absPath: null,
      command: `npx -y nibbo-cli@latest gate --hook ${normAgent}`,
      created: false,
      updated: false,
    };
  }

  const relPath = '.claude/settings.local.json';
  const absPath = path.join(cwd, '.claude', 'settings.local.json');
  let settings = {};
  let existed = false;

  if (await exists(absPath)) {
    existed = true;
    const raw = (await readFile(absPath, 'utf8')).trim();
    if (raw) {
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (err) {
        throw new Error(`无法解析已有 ${relPath}（JSON 格式错误）：${err.message}`);
      }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error(`已有 ${relPath} 必须是 JSON 对象，未覆盖。`);
      }
      settings = parsed;
    }
  }

  const hooksObj =
    settings.hooks && typeof settings.hooks === 'object' && !Array.isArray(settings.hooks)
      ? { ...settings.hooks }
      : {};
  const stopList = Array.isArray(hooksObj.Stop) ? hooksObj.Stop.map(entry => ({ ...entry })) : [];

  const desiredHook = { type: 'command', command, timeout };
  let replaced = false;
  let alreadyExact = false;

  for (const entry of stopList) {
    if (!entry || typeof entry !== 'object') continue;
    if (Array.isArray(entry.hooks)) {
      const idx = entry.hooks.findIndex(h => h && typeof h === 'object' && isNibboGateHookCommand(h.command));
      if (idx >= 0) {
        const prev = entry.hooks[idx];
        if (prev.command === command && prev.type === 'command' && prev.timeout === timeout) {
          alreadyExact = true;
        }
        entry.hooks = entry.hooks.map((h, i) => (i === idx ? { ...h, ...desiredHook } : h));
        replaced = true;
        break;
      }
    } else if (isNibboGateHookCommand(entry.command)) {
      if (entry.command === command && entry.type === 'command' && entry.timeout === timeout) {
        alreadyExact = true;
      }
      Object.assign(entry, desiredHook);
      replaced = true;
      break;
    }
  }

  if (!replaced) {
    stopList.push({
      matcher: '',
      hooks: [desiredHook],
    });
  }

  const nextSettings = {
    ...settings,
    hooks: {
      ...hooksObj,
      Stop: stopList,
    },
  };

  await mkdir(path.dirname(absPath), { recursive: true });
  await writeFile(absPath, JSON.stringify(nextSettings, null, 2) + '\n', 'utf8');

  return {
    ok: true,
    agent: 'claude',
    skipped: false,
    path: relPath,
    absPath,
    command,
    timeout,
    created: !existed,
    updated: !alreadyExact,
  };
}

// Writes universal rules (AGENTS.md, .agents/skills/nibbo-taste/SKILL.md, .cursor/rules/nibbo.mdc)
// plus rules for every auto-detected or explicitly requested agent.
export async function syncAgentRules(
  cwd,
  { agents = [], skillSrcPath = '', styleId = '', includeDefaults = true, installHooks = false } = {}
) {
  const requested = new Set();
  const explicitRaw = (Array.isArray(agents) ? agents : String(agents || '').split(','))
    .map(s => String(s).trim().toLowerCase())
    .filter(Boolean);

  let unknown = [];
  if (explicitRaw.includes('all')) {
    for (const id of AGENT_IDS) requested.add(id);
  } else {
    for (const raw of explicitRaw) {
      const id = normalizeAgentId(raw);
      if (id) requested.add(id);
      else unknown.push(raw);
    }
  }

  if (unknown.length) {
    throw new Error(`未知 Agent：${unknown.join(', ')}。可选：all, ${AGENT_IDS.join(', ')}`);
  }

  const detected = await detectProjectAgents(cwd);
  if (includeDefaults) {
    requested.add('codex'); // writes AGENTS.md
    requested.add('cursor'); // writes .cursor/rules/nibbo.mdc
    for (const d of detected) requested.add(d);
  }

  const written = [];
  const writtenSet = new Set();

  // Always install the Agent Skill when present
  if (skillSrcPath && (await exists(skillSrcPath))) {
    const skillRel = path.join('.agents', 'skills', 'nibbo-taste', 'SKILL.md');
    const skillAbs = path.join(cwd, skillRel);
    await mkdir(path.dirname(skillAbs), { recursive: true });
    await writeFile(skillAbs, await readFile(skillSrcPath, 'utf8'), 'utf8');
    written.push(skillRel);
    writtenSet.add(skillRel);
  }

  const writeOne = async (relPath, format, header) => {
    const normRel = relPath.replace(/\\/g, '/');
    if (writtenSet.has(normRel)) return;
    const abs = path.join(cwd, normRel);
    await mkdir(path.dirname(abs), { recursive: true });
    let prev = '';
    if (format === 'block' && (await exists(abs))) {
      prev = await readFile(abs, 'utf8');
    }
    const next = renderRuleContent(format, { existingText: prev, styleId, header });
    await writeFile(abs, next, 'utf8');
    written.push(normRel);
    writtenSet.add(normRel);
  };

  for (const id of requested) {
    const spec = getAgentSpec(id);
    if (!spec) continue;
    const header =
      spec.rulePath === 'CLAUDE.md'
        ? '# Claude Code Instructions'
        : spec.rulePath === 'GEMINI.md'
          ? '# Gemini Instructions'
          : spec.rulePath.endsWith('copilot-instructions.md')
            ? '# GitHub Copilot Instructions'
            : '# Agent Instructions';
    await writeOne(spec.rulePath, spec.ruleFormat, header);

    // Emit extra companion rule/skill files (e.g. .codebuddy/rules/nibbo/RULE.mdc, .kimi/skills/nibbo-taste/SKILL.md)
    if (spec.extraRulePaths?.length) {
      for (const extraEntry of spec.extraRulePaths) {
        const extraPath = typeof extraEntry === 'string' ? extraEntry : extraEntry.path;
        const extraFormat = typeof extraEntry === 'string' ? spec.ruleFormat : (extraEntry.format || spec.ruleFormat);
        const triggers = typeof extraEntry === 'string' ? [spec.id] : (extraEntry.triggers || [spec.id]);
        const extraDir = extraPath.split('/')[0];
        const explicitHit = explicitRaw.includes('all') || triggers.some(t => explicitRaw.includes(t));
        if (explicitHit || (await exists(path.join(cwd, extraDir)))) {
          await writeOne(extraPath, extraFormat, header);
        }
      }
    }
  }

  const hooks = [];
  if (installHooks) {
    const hookRes = await installStopHook(cwd, { agent: 'claude' });
    hooks.push(hookRes);
    if (hookRes.path && !writtenSet.has(hookRes.path)) {
      written.push(hookRes.path);
      writtenSet.add(hookRes.path);
    }
  }

  return {
    agents: [...requested],
    detected,
    written,
    ...(installHooks ? { hooks } : {}),
  };
}

function padDisplay(str, width) {
  let w = 0;
  for (const ch of String(str)) w += /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe10-\ufe19\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]/.test(ch) ? 2 : 1;
  return String(str) + ' '.repeat(Math.max(0, width - w));
}

export function formatCompatibilityTable(lang = 'zh') {
  const zh = lang === 'zh';
  const rows = AGENT_MATRIX.map(a => {
    const st = a.status === 'verified'
      ? (zh ? `已实测 (${a.testedVersion})` : `Verified (${a.testedVersion})`)
      : (zh ? '官方规范适配' : 'Official spec');
    return [
      padDisplay(a.id, 12),
      padDisplay(a.name, 22),
      padDisplay(a.rulePath, 42),
      padDisplay(a.readsSkill ? '✓' : '·', 6),
      padDisplay('HTTP', 6),
      st,
    ].join(' ');
  });
  const header = zh
    ? `${padDisplay('ID', 12)} ${padDisplay('工具', 22)} ${padDisplay('规则文件', 42)} ${padDisplay('Skill', 6)} ${padDisplay('MCP', 6)} 状态`
    : `${padDisplay('ID', 12)} ${padDisplay('Tool', 22)} ${padDisplay('Rule file', 42)} ${padDisplay('Skill', 6)} ${padDisplay('MCP', 6)} Status`;
  const sep = '─'.repeat(98);
  const foot = zh
    ? '\n一键为指定工具生成规则：npx nibbo-cli agents sync --agents claude,copilot,windsurf --hooks（或 --agents all）\n所有工具都支持 AGENTS.md / 专属规则 + 远程 MCP（https://nibbo.jinglan.org/mcp）+ 交付前 npx nibbo-cli gate。'
    : '\nGenerate rule files & hooks: npx nibbo-cli agents sync --agents claude,copilot,windsurf --hooks (or --agents all)\nEvery tool works with its rule file + remote MCP (https://nibbo.jinglan.org/mcp) + `npx nibbo-cli gate`.';
  return `${header}\n${sep}\n${rows.join('\n')}\n${foot}`;
}
