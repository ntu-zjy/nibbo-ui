# nibbo-cli

From one sentence to a finished website, driven by your coding agent.

Most AI-built sites look alike because the design is never decided: the agent starts coding from a sentence. Nibbo does the deciding first. It asks the owner what matters, sets one anchor picture and a brand from it, finds matching parts, icons, sounds, typefaces and textures in a library, writes the first draft, and reviews screenshots until the page is ready.

It works with any agent that can run a command: Claude Code, Cursor, Codex and others.

## Start

Tell your agent:

```
Read https://nibbo.jinglan.org/SKILL.md and build me a website for <your business>.
```

It signs in through your browser the first time. New accounts get free credits to try it.

You need Node 22 or newer, and Chrome, Edge or Chromium for the screenshots.

## The steps

```bash
npx -y nibbo-cli@latest login
```

| Command | What it does |
| --- | --- |
| `start` | sets up a React + Tailwind project in an empty folder |
| `ask` | reads the interview in `.nibbo/story.md` and says what is still unclear, or gives a brief |
| `ideas` | three directions, each with a picture |
| `pick <number or photo>` | sets the brand and layout, matches the library to it, writes the first draft |
| `draw` | draws the pictures the plan needs |
| `shot <url>` | photographs every screen, tries the page out, says what to fix first |
| `card` | makes a public page on how the site was designed, if the owner wants one |
| `find`, `take` | search the library and bring items in, repainted in the brand |
| `see` | describes a picture to an agent that can’t see |
| `balance` | credits left, and what each step takes |

`npx -y nibbo-cli@latest help` lists every option. Add `--lang zh` for Chinese; otherwise it follows the language of the interview.

The code it writes is yours. Library items keep their authors’ licences, listed in `src/atoms/LICENSES.txt`.

Prices: https://nibbo.jinglan.org/#pricing

## What it sends

The interview, the plan, and reduced copies of the pictures and screenshots go to Nibbo so the art director can work. Your source code stays on your computer. The project is identified by a random number, never by its name.

By default, Nibbo also records de-identified structural metrics (step, duration, status/error code, site kind, recalled/picked library IDs, CLI version — never interview text, prompts, photos, screenshots, or email) to improve reliability and recall. Set `NIBBO_TELEMETRY=0` to opt out. Raw content is deleted within 30 days unless you explicitly opt in when sending feedback. Details: https://nibbo.jinglan.org/privacy/

## If you bought the lifetime plan

Your design specs are still yours: `npx nibbo-cli@latest specs`. The commands of the previous version keep working at `npx nibbo-cli@0.8.0`.

---

# 中文

从一句话到做好的网站，由你的 AI 编程工具来做。

AI 做的网站大多长得差不多，因为没有人先定设计，一上来就写代码。Nibbo 先把该定的定下来：问清楚店主在意什么，用一张参考图定下样子，从素材库里找出合适的零件、图标、声音、字体和材质，写出首页初稿，再看截图提意见，直到能交。

跟你的 AI 工具说：

```
读一遍 https://nibbo.jinglan.org/SKILL.md，给我的<生意>做一个网站。
```

第一次用会打开浏览器让你登录，新账户送点数。要 Node 22 以上，截图要用电脑上的 Chrome、Edge 或 Chromium。

采访、分镜、缩小过的照片和截图会发给 Nibbo，美术指导要看；源代码留在你的电脑上。默认仅记录去标识化结构指标（步骤、耗时、状态/错误码、站型、召回与选中的素材编号、CLI 版本，不含采访原文、提示词、图片或邮箱），设 `NIBBO_TELEMETRY=0` 可关闭。原始内容默认 30 天内删除，除非你在反馈时主动同意附带。详情：https://nibbo.jinglan.org/zh/privacy/

买过终身版的：设计规范用 `npx nibbo-cli@latest specs` 取，上一版的命令还在 `npx nibbo-cli@0.8.0`。
