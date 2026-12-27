---
name: nibbo
description: Takes a website from one sentence to a finished build. Asks the owner what matters, settles one picture and a brand, finds matching parts in a library of components, icons, sounds, typefaces and textures, then reviews screenshots until it is ready. Use when someone wants a new site or landing page.
homepage: https://nibbo.jinglan.org
---

# From one sentence to a finished site

This is for the coding agent. Talk to the owner in their own language. Run every command inside the project folder as `npx -y nibbo-cli@latest <command>`; below it is shortened to `nib`.

Keep the order: **ask, choose one picture and a brand, match parts from the library, build the whole site.** If a step isn’t finished, the next command stops and tells you what is missing.

Nibbo’s art director makes the visual decisions, and the layout it writes is already in the code. Your job is to ask well, connect the parts and interactions, and keep improving the page from its feedback.

## 0. Sign in

`nib login` prints a code and opens https://nibbo.jinglan.org/link/ in the browser. The owner signs in there and approves. If the command stops before they have, run it again: it waits for the same code. A new account gets 15 free credits. You need Node 22 or newer.

## 1. Ask

`nib start` creates the project. Ask these five, and skip whatever the owner has already told you:

- Who comes here, when, and what for?
- What should they feel in the first second?
- Why would someone pick you over the shop next door?
- What do you really not want it to look like?
- What is the one thing you want people to do, and does that button have somewhere to go today?

Ask them the way you would in person, in everyday words, one or two at a time. Don’t translate these lines word for word. In Chinese, say: 「谁会来，来干什么？」「第一眼想让人觉得怎么样？」「客人为什么买你的，不买隔壁的？」「最不想做成什么样？」「看完想让人家做什么？点了按钮去哪儿？」 If the owner has to ask what a question means, the question was wrong: ask something smaller.

Then ask whether they have photos of their own. Put them in `.nibbo/mine/` with file names that say what is in them, in English or pinyin. Real photos beat generated ones, and they save credits.

Write the owner’s words and answers into `.nibbo/story.md`, then run `nib ask`. It tells you what is still unclear. Ask the owner, add the answers and run it again until it gives you a brief. Read the brief to the owner, and go on only when they agree.

Leave out any number, review or client name you don’t have. Never invent one.

## 2. Choose one picture

- They have a photo good enough to lead the site: `nib pick .nibbo/mine/<photo>.jpg`.
- They don’t: `nib ideas` gives three directions, each with a picture. Show the owner all three pictures and texts and wait for a choice, then run `nib pick <number>`. Choose for them only if they asked you to, and write the reason in `story.md`.

`nib pick` does three things at once:

1. It sets the brand from the picture: colours, typefaces, tone of voice, the material behind large areas, the sound of a press, the style of icons.
2. It lays out every screen and lists what each one needs.
3. It searches the library for each need, compares about ten candidates, picks the best, and puts them in the page already recoloured to match.

What it chose and why is in `.nibbo/taste.md`. Read that to the owner.

```
nib draw            draws every picture that is still missing; skip it if the photos are enough
npm install
```

## 3. Connect the parts

- `src/Act.tsx` is the one place on the site people will want to tell a friend about. The pictures and controls are already in place; write what they do. Spend your time here.
- `src/pieces/*.tsx` are the parts from the library. Each file starts with what it has to do, its props and what to change. Replace the author’s sample content with content from `story.md`.

Each unfinished file has a line with `TODO(nib)` in it. Delete the line when the thing works.

The draft is where you start, not a cage. The plan settles the pictures, the colours, the typefaces and what the page has to show. Merge, split or rewrite any screen in `src/scenes.*` when this owner is better served by it, and rewrite any line that sounds like a slogan or that nobody would say aloud. What each kind of site needs:

- **A shop.** Pick an item and the thing in the picture turns into it, in place, without the hand or the person jumping. Every item gets its own large picture, name and price. The bag shows what was picked, how many and the total, and lets people change or remove it. If customers put together their own, build that as a tool that really works, with the price counting along.
- **A company or a factory.** Lay it out as a company website, never as a poster: logo and a real menu at the top (about, services, prices, questions, enquiry), the phone number on the right, a menu that works on phones. The record (since when, how many people, how large, which licences) sits in one tidy strip under the first screen. Plain headings, full official sentences, headlines of ordinary size, no sound. Show how they work step by step. A look-up starts with an answer already on screen and hands what was chosen over to the enquiry form.
- **A person.** The work comes first and can be read or seen right there, set for comfortable reading. Quiet type, a lot of space, no walls of statistics, no buttons that shout.
- **An event.** What, when, where and how much are on the first screen. Let people move through the programme hour by hour with the photographs changing. Signing up gives them something at once: their name printed on a ticket.
- **A place.** What a guest sees, then each room or dish with its picture and price, then dates and a total that counts itself, then how to get there.
- **Software.** Show it doing its job once, start to finish, with real-sounding content, and the result it leaves behind. No glowing data, no robots.

Whenever you leave the plan (a screen dropped, merged or replaced, a control done differently), write one line about it in `.nibbo/changes.md`. The art director reads it in the next step and won’t ask for the old version back.

If a part turns out wrong, the top of the file lists alternatives, and `nib take <id>` swaps one in. For anything else you need, `nib find "<what it should do>"` searches again. Icons, sounds and textures are in there too: `--kind icon|sound|surface`.

## 4. Look and fix

Build it (`npx vite build`), start a preview (`npx vite preview`), then:

```
nib shot <url> --do "click Start; wait 3; drag 60"
```

It captures every screen and really performs the steps in `--do`. If a part isn’t connected or isn’t used, a picture doesn’t load, the page is wider than the screen or a step can’t be done, it says so first and charges nothing. Once that is clean, the art director looks and tells you what to fix first.

If you can see images, look at the screenshots yourself too. If you can’t, use `nib see <image> "<question>"`. Fix, then run it again, until it says the site is ready. Three rounds at most. The art director sees the pictures at half size and can be mistaken: open the picture a comment names, and only change what you can see is wrong.

Some things only you can check, on a phone (390 wide), a tablet, a small laptop (1280×720) and a desktop:

- Someone who sees only the first screen knows what is sold here or who this is, and can reach the main button without scrolling.
- Words never sit on a face, a hand or the goods, or on anything too busy to read them on.
- The act has something to see before it is touched, answers within a second, and survives quick repeated clicks and keyboard only.
- Everything the brief says can be done on the page can be done from start to end, and says honestly at the end what isn't connected yet. Every calculated number is right.
- Two neighbouring screens never show the same photograph in the same crop, and no screen is mostly empty for no reason.
- Controls look like they belong to this brand, not to the browser and not to an admin panel.
- Every sentence on the page has a source in `story.md`.
- Nothing scrolls sideways, the console is clean, pictures have descriptions, and people who ask for less motion get less.

## 5. A public design note, if they want one

Ask the owner. The default is no. If yes, fill in `public` in `look.json` for visitors to read, run `nib card` to make `public/colophon.html`, and link to it from the footer. If not, keep `src/atoms/LICENSES.txt` with the code.

## Credits

| Step | Credits |
| --- | --- |
| Talking the idea through | free |
| Searching the library | free |
| Taking one part, sound or texture | 1 |
| Looking at one picture for you | 4 |
| Drawing one picture | 10 |
| Three directions, in words | 15 |
| One round of review | 15 |
| Brand, page plan and matched parts | 25 |

A whole site takes about 220 credits, or about 100 with the owner’s own photos. Say this before you start. A step that fails gives its credits back, and running the same command again after a dropped connection is not charged twice. `--again` asks for a new version of `ideas`, `pick` or `draw` and is charged; `nib draw --again=<name>` redraws one picture. If there aren’t enough, the command stops and says how many are missing: tell the owner exactly that, with the link https://nibbo.jinglan.org/#pricing, and don’t work around it.

## Privacy & telemetry

Your source code stays on your computer. To improve reliability and library recall, Nibbo logs de-identified structural metrics only by default (step, duration, status/error code, site kind, library IDs, CLI version — never interview text, prompts, photos, screenshots, or email). Set `NIBBO_TELEMETRY=0` to turn it off. Raw content is deleted within 30 days and is never used for product tuning unless the owner opts in. See https://nibbo.jinglan.org/privacy/.
