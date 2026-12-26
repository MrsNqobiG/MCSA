# Build prompt: MCSA front end, every screen (v1, 6 Nov 2026)

> Paste everything below the line into the build agent. Attach the files listed in "What you are given". Fill in the two [OPERATOR] blanks first.

---

## Your job

Build the **complete front end (UI and UX) of every screen** of MCSA, a mobile-first app, so that a backend can be attached later **without changing the screens**.

You build the screens, their states and their data contracts. You do **not** build the backend: every screen reads and writes through a typed adapter, and for now that adapter returns **synthetic data only**.

MCSA (Men's Conference SA) is a pseudonymous brotherhood app for South African men. It has a human safety net and a referral rail into care, and it must work on any phone, with or without data. Its loop: **Show up → Back-up → Grow → Step up (a person steps up for him) → he comes back.**

## What you are given (read all of it before writing code)

1. **`MCSA_Screens_List_v1.md`**: the screen list of record, with **612 entries in 12 journeys**. Each entry gives:
   - the code, name, status and disposition;
   - who uses it;
   - From → to (routing);
   - the layout (what is on screen, in order);
   - the components (ids C01–C46, T1–T4);
   - the functions, states, data and rules;
   - the decisions applied since 20 Oct.

   Entries marked REMOVED or MERGED, and pointer entries ("Same screen as …"), are **not** built separately. Read its "Read this first" section before anything else.
2. **`MCSA_Screens_U2_Components.md`**: the component list (C01–C46) and design tokens (T1–T4).
3. **`MCSA_CANONICAL_DECISIONS.md`**: the decisions file. **Where anything disagrees with it, it wins.** The **"6 Nov — Front-end look"** entry is the visual brief for this job.
4. **`MCSA_Spacing_System_v1.md`**: the spacing scale (golden ratio, rem-based) and rule R16.
5. **The visual reference:** https://mcsa-preview.netlify.app and https://mcsa-preview.netlify.app/podcast. **Use the mobile view (390 px) as the reference**, not the desktop one.
6. **The repo:** [OPERATOR: attach a zip of the repo **without `.env` or any secrets**, or give access to the GitHub repo and branch]. Its `CLAUDE.md` holds the build rules. Where its visual bullet (white + brown, no shadows, system fonts) conflicts with the 6 Nov decision, **the 6 Nov decision wins**. Every other rule in `CLAUDE.md` stands.

## How to work: method and helper skills

- **Test first.** Follow the TDD approach in the `superpowers` test-driven-development skill (github.com/obra/superpowers, `skills/test-driven-development/SKILL.md`). Write the failing test for a screen's states and contract, then build until it passes.
- **Read these ECC skills as written guidance** (github.com/affaan-m/ECC, MIT). They are guidance only: do **not** run its installers, hooks, plugins or scripts, and do not add it as a dependency.
  - `skills/frontend-design-direction/SKILL.md`: the design direction and the **state table** (loading, empty, error, partial, success, permission). Use it for every screen.
  - `skills/design-system/SKILL.md`: building the token and component system.
  - `skills/frontend-a11y/SKILL.md` and `skills/accessibility/SKILL.md`: accessibility.
  - `skills/e2e-testing/SKILL.md`: Playwright journeys.
  - `skills/loop-design-check/SKILL.md`: rendered review loops.
  - `agents/a11y-architect.md`, `agents/typescript-reviewer.md`, `agents/security-reviewer.md` and `agents/healthcare-reviewer.md`: use as review checklists at the end of each journey.
- **Small steps.** Do one screen or one shared component at a time, and test each before moving on. Do structural changes (tokens, the converter, routing) alone.
- **Never fill gaps.** If a screen entry says OPEN, UNSIGNED, [P] proposed or "Claude proposal", build it **as marked**: show the placeholder state or the labelled draft. Do not invent the missing decision, copy, number or rule. List every such place in your report.

## Stack (do not change it)

- **SvelteKit + Svelte 5 + TypeScript**, as in the repo. Do **not** rewrite in another framework or language (that includes React, Rust/WASM and Flutter).
- **No new runtime dependencies** without written approval. That means no UI kit, no CSS framework and no icon package. Use plain CSS with **CSS custom properties generated from the tokens module**. Inline SVG icons are fine. If you believe a dependency is needed, stop and ask.
- **Fonts:** the website's typefaces, **self-hosted** as woff2.
  - In use on the website: **Cormorant Garamond** (display serif), **DM Sans** (body), **Montserrat** (small labels), plus a script accent on phrases like "Pull up a chair." **Identify that accent font from the website's own CSS; do not guess it.**
  - Before adding any font file, read its licence and record it (expected: SIL Open Font License; confirm per file).
  - Subset each font to the characters the five app languages need.
  - Use `font-display: swap` and preload only the body font.
- **Mock-up files are generated, not hand-edited.** `src/lib/mockup/Phone.svelte` comes from `tools/convert-mockup.mjs`, and today it carries ~597 inline styles with fixed hex colours. **First change the converter so it emits token variables (CSS custom properties) instead of hex values**, and prove the rendered screens are unchanged (screenshot diff). Only then restyle anything.

## The visual system (6 Nov decision)

- **The look:** the website's visual language. That means a **dark warm theme**, an editorial serif paired with a clean sans, generous spacing, depth (soft shadows, gradients, especially over photos), and photography.
- **Themes:** **dark by default, with a light option** in Settings (the choice is remembered on the phone). Both themes are first-class. Each colour token gets a dark and a light value.
- **Colours:** take them from the website's actual CSS. **Record the source of each token value**; do not invent a palette. Every text/background pair must meet **WCAG 2.2 AA contrast** (4.5:1 body, 3:1 large text and UI); **compute the ratios** and list them. Keep the avatar and mood-colour exceptions (mood colours always come with a word or face).
- **Effects:** gradients and shadows are allowed. Use blur sparingly or not at all (it is costly on cheap phones). Respect `prefers-reduced-motion`. **Nothing flashes more than 3 times a second.**
- **Photos:**
  - Shown in **Best experience** phone mode only. Offline-ready and Battery saver use plain tonal backgrounds; the layout must still look finished without photos.
  - Use AVIF or WebP, sized for phones (`srcset`), lazy-loaded below the fold, with a reserved aspect ratio.
  - Use AI-made concept images or the operator's own images only, **labelled as such** (the website does: "Images are AI-made concept scenes"). Never show fake "real members".
  - Convert the 12 avatar PNGs in `static/avatars` (6.4 MB today) the same way.
- **Spacing:** the existing golden-ratio scale (rem-based); no raw pixel spacing (the build audit fails on it).
- **Type:** one type scale defined in tokens. Today the code has 22 font sizes, 21 radii and 5 families; reduce these to the tokens.

## Mobile-first rules

- Design and test each screen at **390 px and 360 px first**; it must also work at **320 px with no horizontal scroll**. Wider layouts are an enhancement. Staff screens (moderator, admin, pro) also need a usable laptop layout.
- **Tap targets at least 44 × 44 px.** Put main actions and the bottom menu within thumb reach.
- It must work at large text sizes (200% zoom) without overlap or clipping.
- **Proposed budgets (the operator may change them):** under 60 KB of JavaScript per route (gzip, excluding shared chunks); fonts under 100 KB total, cached after the first visit; under 150 KB of images on a screen's first view in Best experience, and **0 KB in Battery saver**. Measure and report the real figures per screen on a throttled "Slow 3G" profile. Do not just state them.

## Hard rules (never break; these are not style choices)

1. **The Help route is the first focusable element on every screen** (`.help-first`, component C03), and help is reachable **in 3 taps or fewer, offline**. Its visual position may follow the layout; its focus order may not.
2. **The help and crisis screens stay plain:** `/help`, A7, A8, the crisis card, and the heavy-day help card. They use the phone's own fonts, high contrast, **numbers first**, no photos, and the static help card stays **under 50 KB and works with JavaScript off**. They may take the new colours only if contrast is computed and still AA or better.
3. **Never type a phone number.** Helplines, police and ambulance come only from `crisis-lines.json` (the verified list), shown by label. Unchecked lines are shown labelled **"not yet checked"**, never hidden and never shown as checked.
4. **No AI, ML or classifier anywhere on the crisis path.** No AI in this front end at all (AI features are off until legally cleared).
5. **Crisis and clinical copy is CLINICIAN-UNSIGNED.** Keep the existing wording and mark it unsigned. Do not rewrite it.
6. **Synthetic data only.** No real names, no real people, and no sample data copied from the website or the 4 Sep design as if it were real. Men appear by **handle** (pseudonymous). The DEMO DATA badge (C08) shows wherever seeded data appears.
7. **Nothing posts, sends or shares in a man's name without his tap.** No dark patterns, no guilt or pressure copy, no streak-loss copy, and no countdowns on care.
8. **Courtesy (H17):** every line asks rather than orders and thanks him when he gives time. **No learning curve (R17):** a first-time man completes each top task without help text.
9. **Five languages:** English, isiZulu, isiXhosa, Setswana and Afrikaans. All copy goes through the i18n keys. Write English only; **no machine translation**. Other languages fall back to English and are marked incomplete ("· EN").
10. **Offline states are honest:** "saved on this phone, not sent yet" until the server confirms. Nothing queued is ever shown as sent. Use the status line (C07).
11. **Stickers are text-only** (the phrase alone) until the art arrives. Reaction counts are hidden by default.
12. **Commits:** author every commit and PR as **MrsNqobiG <131915232+MrsNqobiG@users.noreply.github.com>**, with no AI co-author lines. Do not push to the main branch; work on a new branch and open one PR.

## Details that leave no doubt (7 Nov decision)

The canonical decisions file ("7 Nov — Details that leave no doubt") wins where this summary is shorter.

1. **Send status uses the WhatsApp tick model** (C07):
   - clock = saved on this phone, not sent yet;
   - one tick = sent (the server has it);
   - two ticks = delivered (only where we can know);
   - two ticks plus a "Read" label = read (only where read receipts apply).

   Colour never carries the meaning alone. Check-ins, the journal and Plans show only "Saved on this phone" or "Sent". A crisis help request shows "Sent to the on-call team" only after the server confirms it. "Seen by a counsellor" is OPEN for the clinician, so don't build it. The numbers stay on top whatever the status.
2. **Every action gets a short, honest success state.** Only Block gets an after-action confirmation dialog (C19).
3. **Errors** (C48) say what failed, whether his words and data are safe, and one next step. Never "Something went wrong" alone. On the help path, fall back to the static help card.
4. **Waiting:** honest status text or skeletons that match the real layout. No spinner without words, no staged or fake progress (staged loaders only on celebrations), and **no loader on Help**.
5. **Empty states** (C17) always offer one way out.
6. **Helper text** only says who will see something or what happens next. It never explains how to use a screen (R17).
7. **Icons** (T5): one set, one stroke width, outline; filled only for the active tab. Every icon has a label or accessible name, with no tinted blobs behind icons.
8. **Buttons** name the action they take (C15). Warmth lives in headings and body text. "Call now" on the help path stands.
9. **Filters:** two or more filters on a screen means a one-tap "Clear filters".
10. **Never cut off:** crisis lines and numbers, a pro's council and registration number, consent and privacy text, the phone-mode trade-off, and "Free to you". Previews may be shortened, with "Show more".
11. **Legal line at joining** (C47): "By continuing you agree to our Terms of use and Privacy notice" on the 18+ and POPIA consent step, marked UNSIGNED. Never on Help or crisis screens, and never in front of a Help route.
12. **Permissions** are asked only at the moment they help him.

## Better Man screens (7 Nov proposal; read `MCSA_Better_Man_Excellence_Spec_v1.md`)

These are proposals awaiting the operator. Build them as labelled drafts, and list them in your report.

1. **Every Plan offers a person, once and opt-in:** his grootman, a crew-mate or a co-signer to check in. Man Power never appears in Plans.
2. **"Make it smaller?"** When he misses steps, offer a smaller step. Never show a broken streak or a lost Plan.
3. **Day 3, 7 and 14 touchpoints:** placeholder screens and states only. Grootman parts are a §12.6 design stop.
4. **Every suggestion explains itself** ("Because you…") and can be dismissed. A "Reset what the app learned" control lives in Settings.
5. **Progress is about actions** ("Your week", Plan steps done). Celebrations are for real wins only. No scores of his mind.
6. **No AI anywhere in these screens.** AI personalisation is OPEN, so build no hooks that assume it.

## Make it backend-ready

For **every screen** that is not REMOVED, MERGED or a pointer:

- **Route or component:** a SvelteKit route (or a component inside its parent screen for sheets and cards), named after its code in a comment at the top (`<!-- SCREEN: MJ-01 · … -->`).
- **Data contract:** a TypeScript type in `src/lib/contracts/<journey>.ts` for exactly what the screen reads (its `load`) and what each user action sends and gets back. Derive the fields from the entry's Layout, Functions and Data & rules. Do not add fields the entry doesn't support; if you need one, mark it `// PROPOSED` and list it.
- **Adapter:** all reads and writes go through one interface, `src/lib/adapters/index.ts`. A mock implementation in `src/lib/adapters/mock/` returns synthetic fixtures. The real backend will implement the same interface later. **No screen calls `fetch` directly.**
- **Actions** return a result type: `{ ok: true, data } | { ok: false, error: { code, message } }`, plus a `queued` state for offline writes.
- **States:** implement every state the entry lists (loading, empty, error, offline/queued, demo, and so on), plus the six in ECC's state table where they apply. Each state is reachable in the mock adapter with a fixture switch, so it can be tested.
- **Screen registry:** `src/lib/screens/registry.json`, one row per screen, holding:
  - the code, route and journey;
  - the contract type names;
  - the actions;
  - the states, and which are implemented;
  - the status tags ([B], [D], [P], [R]);
  - any OPEN items.

  The backend team works from this file.

## Order of work

1. **Read** the inputs. Then write a one-page plan: the token list, the component list, and the screen order by journey. **Stop and post it** before coding.
2. **Converter:** it emits token variables. Prove "no visual change" with a screenshot diff.
3. **Tokens:** dark and light colour, type, spacing, radius, shadow and motion. Post the computed contrast table.
4. **Shared components** C01–C46, each with its states and its own test.
5. **Journeys** in this order:
   1. §4 Help, kept plain.
   2. §1 First visit.
   3. §2 Majita.
   4. §3 Better Man.
   5. §5 Messages.
   6. §6 Profile and Settings.
   7. §7 Grootman.
   8. §8 Pro.
   9. §9 Moderators.
   10. §10 Admin and research.
   11. §11 Cross-cutting states.

   §12 WhatsApp/USSD is **not** an app screen; skip it.
6. **Checks per journey**, then a final full run.

## Definition of done, per screen

- [ ] It renders at 320, 360 and 390 px, in both themes, with no overflow.
- [ ] The Help route is first in focus order; help is ≤3 taps away.
- [ ] axe passes with zero serious or critical issues (or each one is listed with a reason).
- [ ] Every listed state is implemented and reachable from the mock adapter.
- [ ] The contract type exists; the screen calls the adapter only.
- [ ] All copy uses i18n keys; no typed phone numbers; unsigned copy is marked.
- [ ] Data per screen is measured and reported (JS, fonts, images; Best experience vs Battery saver).
- [ ] Its registry row is complete.

**Full checks on the demo paths:** about 5 screens per role plus the help path, with a Playwright journey each. Every other screen gets the per-screen smoke check above.

## What you report back

1. A link to the PR.
2. The screen registry and a count: built / not built / blocked, by journey.
3. The token table with sources and the computed contrast ratios.
4. The data budget table per screen (measured).
5. **Every gap you hit:** each OPEN, UNSIGNED or missing decision, the screen it blocks, and what you showed instead.
6. Anything you could not test. Say "not tested", and never write "looks fine".

Do not claim the app is "accessible", "secure" or "production-ready". Report which checks ran and what they found.
