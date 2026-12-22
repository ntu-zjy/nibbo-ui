// CLI feedback client: submits categorized feedback from terminal or AI agents to Nibbo.
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { detectTargets } from './export.mjs';
import { detectProjectAgents } from './agents.mjs';
import { NS } from './tokens.mjs';

export const FEEDBACK_CATEGORIES = [
  { id: 'style', zh: '想要的风格 / 组件', en: 'Style or component request' },
  { id: 'export', zh: '框架导出 / 配色主题问题', en: 'Framework export or theme issue' },
  { id: 'check', zh: 'check 误报 / 漏报', en: 'Check false positive or miss' },
  { id: 'agent', zh: 'Agent 兼容 / MCP / 规则问题', en: 'Agent compatibility or MCP' },
  { id: 'mobile', zh: '手机端规则 / preview 预览问题', en: 'Mobile rules or preview' },
  { id: 'bug', zh: '显示错误 / Bug', en: 'Bug or display issue' },
  { id: 'idea', zh: '功能建议', en: 'Feature idea' },
  { id: 'billing', zh: '付款 / 账号', en: 'Payment or account' },
  { id: 'other', zh: '其他', en: 'Other' },
];

export const FEEDBACK_CATEGORY_IDS = FEEDBACK_CATEGORIES.map(c => c.id);

export async function collectProjectContext(cwd, { cliVersion = '' } = {}) {
  let styleId = '';
  let themeCount = 0;
  try {
    const doc = JSON.parse(await readFile(path.join(cwd, '.nibbo', 'tokens.json'), 'utf8'));
    styleId = doc?.$extensions?.[NS]?.styleId || '';
  } catch {}
  try {
    themeCount = (await readdir(path.join(cwd, '.nibbo', 'themes'))).filter(f => f.endsWith('.tokens.json')).length;
  } catch {}

  let frameworks = [];
  try {
    const files = await readdir(cwd);
    let pkg = {};
    try {
      pkg = JSON.parse(await readFile(path.join(cwd, 'package.json'), 'utf8'));
    } catch {}
    frameworks = detectTargets(files, pkg);
  } catch {}

  const agents = await detectProjectAgents(cwd).catch(() => []);
  return {
    styleId,
    themeCount,
    frameworks,
    agents,
    cliVersion,
    platform: `${process.platform}/${process.arch}`,
    nodeVersion: process.version,
  };
}

export async function buildFeedbackPayload({ pos = [], flags = {}, cwd, lang = 'zh', cliVersion = '' }) {
  const zh = lang === 'zh';
  let category = String(flags.category || flags.cat || '').trim().toLowerCase();
  let message = typeof flags.message === 'string' ? flags.message.trim() : typeof flags.m === 'string' ? flags.m.trim() : pos.slice(1).join(' ').trim();
  let contact = typeof flags.contact === 'string' ? flags.contact.trim() : '';
  let agent = typeof flags.agent === 'string' ? flags.agent.trim() : '';
  let framework = typeof flags.framework === 'string' ? flags.framework.trim() : '';

  if (!message && process.stdin.isTTY && !flags['non-interactive']) {
    const rl = readline.createInterface({ input, output });
    try {
      console.log(zh ? '\n选择反馈类型：' : '\nChoose a feedback category:');
      FEEDBACK_CATEGORIES.forEach((c, idx) => console.log(`  ${idx + 1}. ${c.id.padEnd(8)} ${zh ? c.zh : c.en}`));
      const pick = (await rl.question(zh ? '\n输入编号或类型名（默认 other）：' : '\nNumber or category id (default: other): ')).trim();
      const idx = Number(pick);
      if (Number.isInteger(idx) && idx >= 1 && idx <= FEEDBACK_CATEGORIES.length) {
        category = FEEDBACK_CATEGORIES[idx - 1].id;
      } else if (FEEDBACK_CATEGORY_IDS.includes(pick.toLowerCase())) {
        category = pick.toLowerCase();
      } else if (!category) {
        category = 'other';
      }
      message = (await rl.question(zh ? '请描述你遇到的问题或建议：' : 'Describe the issue or idea: ')).trim();
      if (!contact) contact = (await rl.question(zh ? '联系方式（选填，邮箱或微信，回车跳过）：' : 'Contact (optional email, Enter to skip): ')).trim();
    } finally {
      rl.close();
    }
  }

  if (!category) category = 'other';
  if (!FEEDBACK_CATEGORY_IDS.includes(category)) {
    throw new Error(
      zh
        ? `不支持的反馈类型 "${category}"。可选：${FEEDBACK_CATEGORY_IDS.join(', ')}`
        : `Unknown category "${category}". Choose from: ${FEEDBACK_CATEGORY_IDS.join(', ')}`
    );
  }
  if (message.length < 2) {
    throw new Error(
      zh
        ? '请提供反馈内容，例如：npx nibbo-cli feedback --category export --message "Flutter 导出缺少阴影"'
        : 'Please provide a message, e.g.: npx nibbo-cli feedback --category export --message "Flutter export missing shadow"'
    );
  }

  const ctx = await collectProjectContext(cwd, { cliVersion });
  return {
    source: 'cli',
    category,
    message: message.slice(0, 2000),
    contact: contact.slice(0, 120),
    lang,
    context: {
      tab: 'cli',
      path: 'nibbo-cli',
      styleId: typeof flags.style === 'string' ? flags.style : ctx.styleId,
      agent: agent || ctx.agents.join(','),
      framework: framework || ctx.frameworks.join(','),
      cliVersion: ctx.cliVersion,
      theme: ctx.themeCount ? `${ctx.themeCount} themes` : '',
      viewport: ctx.platform,
    },
  };
}
