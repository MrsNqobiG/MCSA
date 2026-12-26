# MCSA — files for the UI build (pack of 6 Nov 2026)

Your plan.md said these inputs were missing. They are all here now. Read this page first, then `00_MCSA_UI_Build_Prompt_v1.md`.

## What is in this pack

| File | What it is |
|---|---|
| `00_MCSA_UI_Build_Prompt_v1.md` | The build brief you already had (same text). Its attachment 6 (the repo) is now attached: see `06_`. |
| `01_MCSA_Screens_List_v1.md` | The screen list of record: 612 entries in 12 journeys. Read its "Read this first" section before anything else. |
| `02_MCSA_Screens_U2_Components.md` | Components C01–C46 and tokens T1–T4. |
| `03_MCSA_CANONICAL_DECISIONS.md` | The decisions file. Where anything disagrees with it, it wins. The "6 Nov — Front-end look" entry is the visual brief. |
| `04_MCSA_Spacing_System_v1.md` | The spacing scale (golden ratio, rem) and rule R16. |
| `05_crisis-lines.json` | The app's crisis-line file, copied byte for byte from the repo (`docs/extracted/crisis-lines.json`). |
| `05_crisis-lines.override.json` | Label corrections for that file, with sources (`docs/extracted/overrides/`). Numbers are never changed by this path. |
| `07_MCSA_Better_Man_Excellence_Spec_v1.md` | (Added 7 Nov) The proposal for Better Man screens. The build prompt section "Better Man screens" summarises what to build. |
| `06_MCSA_repo_b467b27.zip` | The repo at commit b467b27 (branch build/st5), tracked files only. |

## Read these with care

- **Older lines in `02_` are superseded.** T1 ("white + brown, light only") and T2 ("one font family") were overruled for the app by the 6 Nov decision in `03_`. Follow `03_` (dark by default with a light option, the website's typefaces). Keep the Help and crisis screens plain.
- **The repo's `CLAUDE.md` visual bullet is also superseded** by the same 6 Nov entry. Every other rule in `CLAUDE.md` stands.
- **Crisis numbers:**
  - Use `05_crisis-lines.json` through the repo's generator (`tools/gen-crisis-card.mjs`, `src/lib/generated/crisis-lines.ts`).
  - Never type a number by hand, and never edit the extracted file.
  - The helplines have not all been dialled by a person yet, so keep the "not yet checked" label wherever the screens list says so.
- **Build inside the repo, not a new project.** Use its routes, tests, converter (`tools/convert-mockup.mjs`), token pipeline (`tools/gen-tokens.mjs`) and adapter-node. Don't build a separate "mcsa-app".
- **What the repo zip leaves out:** `.env` (never shared), untracked folders, and one uncommitted change the operator has not committed yet. `.env.example` in the zip holds placeholders only.

## Fix these in what you already built (measured 6 Nov)

1. Every page is wider than the phone: 438 px content at a 390 px screen. On Messages it's 503 px, and the rows spill out of their card.
2. The bottom menu covers content (on Home, it sits over the Heavy and Stretched buttons and the next card).
3. /help says "OFFLINE READY", but there is no service worker. With the connection cut, reloading /help fails. Make it work offline, or remove the claim.
4. /help loads the decorative fonts (about 98 KB; page about 212 KB). The rule is phone fonts only, high contrast, under 50 KB, working with no data.
5. Fonts on Home are 165 KB against a 100 KB budget. Caveat alone is 67 KB, used for one line.
6. Tap targets: the header "Need help?" button is 35 px tall (the minimum is 44 px), and the theme button is 43 px wide at 320 px.
7. Ship the full SIL Open Font License text with the font files, and record each file's source.
8. The check-in is five faces with no default (C39). Your version has four moods and pre-selects one. The heaviest face must open the heavy-day help card (C31: numbers first, then his Net, then "Breathe with me").
9. The main menu is Majita · Better Man · Help · Settings · Profile (`03_`, Members). "Step up" means a person stepping up for him; it is not a menu name.
10. Grootman screens and threads are still a §12.6 design stop. Mark them as placeholders; don't design them.
11. The logo URL in `app.config.ts` points at the website. Use a local file.

## New rules (7 Nov): details that leave no doubt

The full text is in `00_MCSA_UI_Build_Prompt_v1.md`, section "Details that leave no doubt", and in `03_` under "7 Nov". The changed components are C07, C15, C17 and C19; the new ones are T5, C47 and C48 (in `02_`). In short:

- **Send status follows the WhatsApp tick model:**
  - clock = saved on this phone, not sent yet;
  - one tick = sent;
  - two ticks = delivered (where we can know);
  - two ticks plus a "Read" label = read (DMs only).

  Never colour alone. A crisis request shows "Sent to the on-call team" only after the server confirms it. "Seen by a counsellor" is OPEN, so don't build it.
- **Every action gets an honest success state.** Only Block gets a confirmation dialog.
- **Errors** say what failed, whether his data is safe, and one next step. "We could not load this moment" is too generic.
- **No spinner without words, no fake progress, no loader on Help** (your /help showed "Opening help…").
- **Buttons name the action.** "Make it small ↗" is too vague. "Call now" on Help stands.
- **Icons:** one icon set, one stroke width, outline, filled only when active, always labelled.
- **Never a dead-end empty state.** "Clear filters" wherever there are two or more filters.
- **Never cut off** crisis lines, a pro's council and registration number, consent text, or "Free to you".
- **Legal line at joining:** "By continuing you agree to our Terms of use and Privacy notice", marked UNSIGNED. Never in front of Help.

## Rules that do not change

- No AI on the crisis path.
- Synthetic data only.
- Never fill gaps: OPEN and UNSIGNED items are built as marked, and listed in your report.
- Commits are made as MrsNqobiG (131915232+MrsNqobiG@users.noreply.github.com) on a new branch, with no AI co-author lines, and only when the operator asks.
