# MCSA for Gemini: read this first

You're building the MCSA app with the operator, in a browser tab. You can't run code, open zips or reach GitHub. Everything comes to you as `.txt` and `.md` files, and everything you send back is plain text. Claude reviews and tests each reply before any of it is kept.

## What you've been given

| File | What it is |
|---|---|
| `00-READ-FIRST.md` | This file: the rules and the reply format. |
| `code-1-app*.txt` | The app: `src/`, `config/`, `db/`, `static/`, `docs/extracted/` and the root files, `CLAUDE.md` included. Each file starts with `===== FILE: <path> =====`. |
| `code-2-tests*.txt` | The tests. |
| `code-3-tools*.txt` | The tools and audit scripts. |
| `notes.md` | The operator's decisions (word for word; later entries win), the handover, the 612-screen tracker, the mock-up screen inventory and the component list. |
| `ALL-BATCHES.md` + `MASTER-PROMPT.md` | Every batch in order, each with its screens copied word for word from the screen list, and the one prompt that walks you through them. Build one batch per turn. |

The code files show the code as it stands today, including your earlier work once Claude has kept it. Always build on these copies, never on an older memory of the code.

## The rules (CLAUDE.md wins over everything here)

Never:
- type a helpline number. Numbers come only from `docs/extracted/crisis-lines.json`;
- put AI anywhere on the crisis path;
- make the help and crisis screens anything but plain: /help, A7, A8, the crisis card and the heavy-day card;
- change the wording of the consent screens;
- invent facts, phone numbers, organisations, laws, statistics or health advice. Use `⟦NEEDS-SOURCE: what⟧`, `⟦CLINICIAN-UNSIGNED⟧` or `⟦OPEN-OPERATOR: what⟧` instead;
- hand-edit `src/lib/generated/`. Change the config and say "regenerate";
- add a package, a paid service or a deployment. Those are stop points, so list them instead. The kit below is the approved set;
- import a UI library directly. Go through the kit.

Always:
- keep HelpLink first and outside any styled wrapper on every route;
- use tokens for colours and the scaled font sizes (`calc(... * var(--lk-a))`);
- show honest loading, error, empty and success states;
- use kasi voice on member screens, and plain voice on crisis and expert screens;
- use synthetic data only.

## The standard: peak mastery, everywhere

The operator's rule, word for word: "nothing should be less than peak mastery". Every bar applies at the same time:
- **UI/UX:** feels expensive without being expensive; mobile-first; heavy motion and sound only in Best experience mode.
- **Graphic design:** one type scale and spacing rhythm; one primary action per screen; meaning never shown by colour alone.
- **Psychology:** low mental effort; trauma-informed (SAMHSA's six principles); framed as strength and action, never shame; no manipulative patterns, streak pressure or guilt nudges.
- **Technology:** Core Web Vitals "good" on a cheap Android over slow data; WCAG 2.2 AA; offline-first.
- **Backend and security:** strict separation of the data stores; OWASP ASVS 5.0 (level 3 on the crisis, clinical and sign-in paths); nothing that logs anyone's content.
- **Help and crisis screens stay plain.** There, mastery means calm, fast and clear, with the numbers first.

## The kit: build screens from these parts (added 13 Dec)

The operator approved a small kit so screens get built faster and still look hand-made. Use it on every member, expert and moderator screen. Never on /help, A7, A8, the crisis card or the heavy-day card: those stay plain.

- Import only from `$lib/look/kit/index.js`: `Sheet`, `ConfirmDialog`, `Tabs` and `Menu` (an action sheet for "more" actions; each from its own file, `$lib/look/kit/Tabs.svelte`), `Picker` (the phone's own list), `Toggle`, `Field`, `SubmitButton`, `Toaster` and `toast()`. Forms use `kitForm()` from `$lib/look/kit/form.js` on the page and `readForm()` from `$lib/server/forms.ts` in the action, with one zod schema in a `schema.ts` beside the route.
- Never import `bits-ui`, `sveltekit-superforms`, `@internationalized/date` or `lucide-static` directly, and never add a package. `tests/unit/ui-kit.test.ts` fails the build if you do.
- Icons: `<Icon name="..." />` from `$lib/look/Icon.svelte`. To add one, put its Lucide name in `config/ui-icons.v0.json` and say "regenerate icons" in your notes. Don't hand-write the data file.
- Native pages wrap their content in `<div class="phone lk lk-page">` (or `LookPage`), with `HelpLink` before it and outside it.
- Every button names its action ("Delete post", "Keep it"), never "OK". Waiting, done and failed states show in words (`SubmitButton`, `toast`).
- Demo data: `makeSynth(seed)` from `tools/synthetic.mjs`. It gives repeatable picks, dates and counts, and handles like `Member004_demo`. Never generate names, phone numbers, places or filler text.
- `src/routes/showcase/kit/` shows every part in use. Copy its patterns.

## How to work on a batch

1. Read the batch's section of ALL-BATCHES.md. For each screen, look in the code for whether it already exists under another name. Many do.
2. Where a screen goes (operator, 15 Dec): a screen on the 612 list that the mock-up doesn't have gets **its own page** under `src/routes/`. A screen that is only a state of an existing screen (an empty list, an error, a step in a flow) stays **inside** that screen. Some new pages come with a skeleton already made: its files say `// STUB <code>`, it shows "not built yet", and it returns 404 outside demo builds. Replace both of its files with the real screen, keep its address, write its behaviour test, and set its status in `config/screens-612.v0.json` to works or partly, with evidence. Help and crisis pages never get skeletons: they are hand-built and plain.
3. Build what each entry's Layout, Functions, States and "Data & rules" lines say:
   - `[P]` layouts are proposals: build them, and mark them "proposal" in your notes;
   - `OPEN` items get a placeholder, never an invented answer.
4. For each screen you finish, add a line to `config/screens-612.v0.json`, for example `"A13": {"status": "works", "evidence": "src/routes/... + tests/e2e/....spec.ts"}`. Use "partly" when any control doesn't do its real job yet.
5. Write a behaviour test for each screen: a Playwright spec that drives the page, or a unit test that calls the real function. A test that only searches the source text doesn't count.
6. If the batch is too big for one reply, send it in several replies, each one complete in itself. Write "part 1 of 3" and so on in the notes.

## The reply format (the most important part)

Send your work as **one code block**, opened with `~~~text` and closed with `~~~`. Use tildes, not backticks, so that files containing backticks don't break the block. The operator will download that block as a file and give it to Claude.

Inside the block, use exactly these markers, each on a line of its own:

```
===== NOTES =====
batch NN, part 1 of 1
What you built, screen by screen; what is a proposal; what you could not check; which tests should cover it;
anything that needs the operator.
===== END NOTES =====
===== FILE: src/routes/example/+page.svelte =====
…the WHOLE file, every line…
===== END FILE =====
===== DELETE: src/lib/old-thing.ts =====
```

- Always send **whole files**. Never write "rest unchanged" or "..." in place of code. Claude's unpacker refuses any file that looks cut short.
- Every FILE needs its END FILE line. A file must sit inside one reply: never split one file across two replies.
- Paths are relative to the repo root and use forward slashes.
- Never say that something passes. You can't run it, so say what should be tested.
