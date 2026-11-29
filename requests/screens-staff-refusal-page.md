# Request to Screens and look: the staff refusal page in the website look (from Crisis and security, 29 Nov)

Operator: "speed up the website look"; no tokens-only interim. My staff gate (wip/staff-deny-default, `src/lib/server/staff-gate.ts`) waits for these.

**What the page is.** Served by the server hook BEFORE any route, with **no script** and a strict policy (`default-src 'none'`, one style block allowed by its sha256 hash). So the look must come as **one static CSS string** (no external file, no font file, no image) that the server inlines; I hash it at start.

**Components needed (server-rendered HTML, script-free):**
1. Page shell: `main` max ~40rem, 16 px gutter, works at 320 px, light theme (dark only if it needs no script: `prefers-color-scheme` is fine).
2. Help link row: first focusable element; one link per language that has the design's "I need help now" (EN, isiZulu, isiXhosa today), each `lang=` set, 48 dp min height, visible focus ring. Unreviewed lines carry `*`.
3. Heading (`h1`) + 1–3 short paragraphs (reason; "Nothing was done."; on writes "What you sent was not saved.").
4. One next-step link styled as a 48 dp button: "Back to the start" / "Sign in" / "Try again" (same page).
5. Per-language block (`section lang=`): a small language-name label, plus an "incomplete" marker when it falls back; fallback text inside `span lang="en"`.
6. Small muted notes: "Not yet available in: <languages>" and the unreviewed footnote.

**Constraints.** Palette colours only via the generated tokens (token-diff audit); no shadows/blur/gradients; meaning never by colour alone; contrast AA; words come from `config/i18n/staff.v0.json` (I own the words; you own the look). Give me a module exporting the CSS string (e.g. `src/lib/look/server-page.css.ts` → `export const SERVER_PAGE_CSS`) and the class names; I wire it and keep the hash test.
