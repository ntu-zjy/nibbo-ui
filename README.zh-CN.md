# Nibbo

> **用 AI 做网站，也能做得这么好看。**  
> 跟 Nibbo 说一句想做什么，它先问清楚你的生意卖点，再给你三张视觉方向图挑（或直接用你的产品实拍图），由此定下专属配色、字体、排版和语气，从 **1,722 件组件与动效**、**13,451 个图标**、**570 个音效**、**52 种字体**、**56 种材质** 里挑出合适零件并按品牌重着色，最后在六种屏幕尺寸下截图、真点击、给修改建议，直到能交付。

> **名称消歧**：**Nibbo**（`https://nibbo.jinglan.org/zh/`）是由独立开发者 **静澜PlayAI**（`https://jinglan.org`）制作的 AI 建站工作流与素材库工具，与同名巧克力品牌及 `nibbo.org` 无任何关联。

[English README](./README.md) · [中文官网](https://nibbo.jinglan.org/zh/) · [31 个可交互示例站](https://nibbo.jinglan.org/zh/works/) · [行业与风格模板](https://nibbo.jinglan.org/zh/templates/) · [逛素材库](https://nibbo.jinglan.org/zh/library/) · [文档与 API](https://nibbo.jinglan.org/zh/docs/) · [MCP 服务](https://nibbo.jinglan.org/zh/mcp-tools/) · [实测基准](https://nibbo.jinglan.org/zh/benchmark/) · [SKILL.md](./SKILL.md) · [npm `nibbo-cli`](https://www.npmjs.com/package/nibbo-cli)

---

<p align="center">
  <img src="assets/nibbo-zh.jpg" alt="Nibbo v1.0 — 用 AI 做网站，也能做得这么好看" width="96%" />
</p>

---

## 10 秒上手

兼容 **18 款国内外 AI 编程工具**：**Claude Code**、**Cursor**、**Codex**、**WorkBuddy**、**Trae**、**Antigravity**、**通义灵码**、**Qoder**、**文心快码**、**Kimi Code**、**OpenClaw**、**OpenCode**、**Kiro**、**Windsurf**、**GitHub Copilot**、**Gemini CLI**、**Cline**、**Roo Code**。

### 方式一：直接发给你的 AI 编程工具（推荐）

```text
读一遍 https://nibbo.jinglan.org/SKILL.md，给我的<生意或项目>做一个网站。
```

### 方式二：通过 `skills.sh` 安装 Agent Skill

```bash
npx skills add ntu-zjy/nibbo-ui
```

### 方式三：直接运行 `nibbo-cli`（`v1.0.0`，MIT 开源，需 Node 22+）

```bash
npx -y nibbo-cli@latest login
npx -y nibbo-cli@latest start
```

### 方式四：接入远程 MCP 服务（`https://nibbo.jinglan.org/mcp`）

```json
{
  "mcpServers": {
    "nibbo": {
      "type": "http",
      "url": "https://nibbo.jinglan.org/mcp"
    }
  }
}
```

默认公开暴露 `make_a_website` 与 `send_feedback`（Streamable HTTP JSON-RPC 2.0，协议 `2025-06-18`）。详情见 [MCP 服务文档](https://nibbo.jinglan.org/zh/mcp-tools/) 与 [API / CLI 文档](https://nibbo.jinglan.org/zh/docs/)。

需要 **Node 22 或更新版本**，以及本机安装 **Chrome、Edge 或 Chromium**（用于无头浏览器截图与交互验收）。新账户注册即送 **15 点**。

---

## 两种用法

1. **免费 · 复制现成模板**（[去逛 31 个可交互示例站](https://nibbo.jinglan.org/zh/works/) · [按行业与风格浏览](https://nibbo.jinglan.org/zh/templates/)）
   - 31 个示例站覆盖 **电商（13）**、**软件服务（7）**、**企业服务（4）**、**实体门店（3）**、**内容与活动（4）**，全部可以直接点开交互体验并免费复制同款提示词给 AI。
2. **做一套只属于你的设计系统**（**新手版 ¥59 起**）
   - 从一句话和你的实拍图（或 Nibbo 生成的 3 张视觉方向图）出发，自动派生专属配色、字体、动效、配图与页面分镜，导出干净的 **React + Tailwind** 源代码，完全归你所有、无任何云端绑定。

---

## 5 步建站工作流

| 步骤 | 命令 | 作用 |
| --- | --- | --- |
| **0. 登录** | `npx -y nibbo-cli@latest login` | 打开浏览器在 `nibbo.jinglan.org/link/` 授权，新账户送 **15 点** |
| **1. 说想法** | `start` → `ask` | 初始化 React + Tailwind 项目，用 5 个大白话问题把卖点、受众与禁忌写进 `.nibbo/story.md` |
| **2. 挑一张图** | `ideas` → `pick <编号或照片>` | 出 3 个视觉方向图二选一/三选一（或用 `.nibbo/mine/<照片>.jpg`），一键定品牌规范、排每一屏并匹配重着色零件 |
| **3. 补图与组装** | `draw` | 按锚点图统一光线与机位补齐缺图（用自己的实拍图可跳过省点），AI 接好交互与文案 |
| **4. 六尺寸看着改** | `shot <url> --do "..."` | 无头 Chrome 六尺寸截图 + 真实点击拖拽，先免费拦截坏图/溢出/死交互，再给美术指导修改意见 |
| **5. 可选设计说明** | `card` | 按需生成公开设计说明页 `public/colophon.html` |

辅助命令：`find`（免费语义搜素材库，支持 `--kind icon|sound|surface`）、`take <id>`（取零件并按品牌重着色）、`see <图> "<问题>"`（替不支持看图的工具读图）、`balance`（查余点与步费）。

---

## 素材库规模

全部支持按意思免费检索（[在线逛素材库](https://nibbo.jinglan.org/zh/library/)）：

- **1,722** 件组件与动效（精选开源 React / Tailwind 组件库，授权清单自动保留在 `src/atoms/LICENSES.txt`）
- **13,451** 个图标
- **570** 个交互音效（CC0）
- **52** 种字体
- **56** 种页面材质
- **31** 个可交互示例站（[在线试玩](https://nibbo.jinglan.org/zh/works/) · [行业与风格专题](https://nibbo.jinglan.org/zh/templates/)）
- **可复现基准与对比**：[DeepSeek vs Claude Opus 5.6 实测与库校验](https://nibbo.jinglan.org/zh/benchmark/) · [方案对比](https://nibbo.jinglan.org/zh/alternatives/)

---

## 价格与点数（无月费订阅）

买的点数 **365 天内有效**，未用完的付费点数可申请退款，步骤执行失败自动退点。中英文页面均支持 **支付宝** 与 **Creem（海外卡 / Apple Pay）**。

| 方案 | 价格 | 包含点数 | 适用场景 |
| --- | --- | --- | --- |
| **免费体验** | `¥0` / `$0` | **15 点**（注册即送） | 浏览全部 31 个示例站并复制提示词、无限次 `nib find` 搜库、2 轮 `nib ask`、1 次 `nib ideas` 出方向（文字） |
| **新手版（Starter）** | `¥59` / `$12` | **300 点**（一次性） | 约够做 **1 个完整网站**（用自己实拍图约够做 3 个站），含全部建站与自审步骤 |
| **工作室版（Studio）** | `¥169` / `$34` | **1,000 点**（一次性） | 约够做 **4 个完整网站**（单点省 14%），多个项目共用点数 |

### 每一步消耗点数

| 步骤 | 点数 |
| --- | --- |
| 把想法问清楚（`ask`） | 免费 |
| 语义搜素材库（`find`） | 免费 |
| 取一件零件、音效或材质（`take`） | 1 点 |
| 替你看一张图（`see`） | 4 点 |
| 画一张统一风格的配图（`draw`） | 10 点 |
| 出三个视觉方向（文字，`ideas`） | 15 点 |
| 一轮六尺寸截图 + 交互点评（`shot`） | 15 点 |
| 定品牌、排页面、配好零件（`pick`） | 25 点 |

> 做完一个完整网站大约消耗 **220 点**，使用自己的产品照片大约 **100 点**。完整权益对比表见 [nibbo.jinglan.org/zh/#pricing](https://nibbo.jinglan.org/zh/#pricing)。

---

## 隐私与遥测

你的网站源代码始终留在本地电脑上。采访内容、页面方案及缩小后的图片/截图仅用于完成当前步骤。默认仅记录去标识化的结构指标（步骤、耗时、状态/错误码、站型、召回与选中的素材编号、CLI 版本，不含采访原文、提示词、图片或邮箱），设置 `NIBBO_TELEMETRY=0` 可随时关闭。原始内容默认 30 天内删除。详情见 [隐私政策](https://nibbo.jinglan.org/zh/privacy/)。

---

## 老用户（原终身版）与 v0.8 兼容

此前购买过终身版的老用户：原有的 **51 套设计规范** 永久保留，可通过 `npx nibbo-cli@latest specs` 获取，账户里已额外补发 **300 点**（登录即可查看）。上一代 v0.8 命令继续保留在 `npx nibbo-cli@0.8.0`。

---

## 仓库范围与开源协议

本公开仓库包含官方 Agent Skill（`SKILL.md`）、MIT 开源的 `nibbo-cli`（`packages/cli/`）及中英文文档；服务端美术指导流程、支付回调与托管素材后端维护在私有仓库中。

采用 [MIT](./LICENSE) 协议开源。支持邮箱：`support@jinglan.org` · [关于我们](https://nibbo.jinglan.org/zh/about/) · [联系我们](https://nibbo.jinglan.org/zh/contact/) · [服务条款](https://nibbo.jinglan.org/zh/terms/) · [隐私政策](https://nibbo.jinglan.org/zh/privacy/) · [退款说明](https://nibbo.jinglan.org/zh/refund/) · [`llms.txt`](https://nibbo.jinglan.org/llms.txt) · [`llms-full.txt`](https://nibbo.jinglan.org/llms-full.txt)
