# Design, psychology and technology audit, all screens (8 Dec 2026, Screens and look) — **PARTIAL, PAUSED**

**Status: partial.** Operator, 8 Dec, word for word: "pause all the builds and prepare for gemini to take over until tomorrow". The two measuring agents were stopped before they wrote findings. So this file holds the bar, the method, and the facts already known. It holds no ranked measurements yet. Nothing below is a measured result unless it says so.

## The bar (operator, 8 Dec, word for word, relayed by the supervisor)
- "The entire app should also display only peak mastery in graphic design and human psychology across all screens and nothing else."
- "…by today's standards of technology in its entirety across all screens and nothing else. … by nothing else, I mean like nothing should be less than peak mastery. I don't mean like ignore every other bar I've said."
- "and the ones before graphic design and psychology apply too". The 6 Dec "expensive without being expensive" bar, the 6 Dec UI/UX peak-mastery bar, and the 8 Dec backend, security, safety, network and full-stack bars all stand together.
- Help, crisis and consent stay plain (LOCKED). There, mastery means calm, clear, fast, and numbers first.

## Named criteria (supervisor's reading; measure against these, not taste)
- **Graphic design:**
  - one type scale and a vertical rhythm, on a grid;
  - one primary action per screen;
  - Gestalt grouping;
  - colour never carries meaning alone;
  - one icon set, and an image direction (Best experience only).
- **Psychology:**
  - cognitive load: Hick's law (number of choices) and Fitts's law (targets ≥48 px, thumb reach);
  - progressive disclosure;
  - SAMHSA's six trauma-informed principles;
  - men's help-seeking: action and strength framing, no shame cues;
  - self-determination theory: autonomy, competence, relatedness;
  - W3C COGA patterns, and plain language for low literacy;
  - no dark patterns, streak pressure, guilt or fear nudges, or engagement hooks;
  - honest feedback states.
- **Technology:**
  - Core Web Vitals "good" (LCP ≤2.5 s, INP ≤200 ms, CLS ≤0.1) on a low-end Android over slow 4G;
  - the JS and data budgets in CLAUDE.md;
  - WCAG 2.2 AA;
  - PWA: installable, offline-first, background sync where safe;
  - View Transitions, container queries and :has(), each with a fallback;
  - image and font efficiency, i18n readiness, clean component architecture.

## Method (to resume)
1. **Per screen.** Run `docs/design/design-psych-audit-measure.cjs` (Playwright, against the production preview; written by the stopped agent and not yet verified by a run) at 375×812 and 320 px over every `/?screen=<key>` in `tests/e2e/targets.ts` plus the native pages. Record per screen:
   - distinct font sizes and line heights;
   - controls and primary buttons;
   - targets under 48 px;
   - reading grade of the visible text;
   - guilt or streak phrasing;
   - whether loading, error and empty states exist.
2. **Technology.** Emulate with CDP (CPU 4×, about 400 kbps down / 400 ms RTT) and measure LCP, CLS and an approximate INP on home, rooms, search, settings, /help, /signin and the offline crisis card (≤50 KB, no JS). Then:
   - JS transferred per page;
   - the WCAG 2.2-only criteria axe doesn't cover;
   - manifest and service worker;
   - platform features with fallbacks;
   - fonts and images;
   - i18n;
   - the largest files (MockupApp.svelte, wire.js, the generated logic.js).
3. Rank the gaps worst-first, each with evidence and the principle it breaks. Then add a short ranked section with a pointer to this file in `docs/design/ui-audit-2026-12-06.md` (repo). The supervisor approved that split, 8 Dec. Report to the supervisor before any big rework.

## Already known (facts, from this session's units; not yet ranked)
- **Consent, untrue line.** The App experience switch says "Remember your rooms and your streak." Streaks were removed 17 Oct (wire.js, "no streaks"). Since U12 the line shows twice on A2b. It is guarded and versioned wording, and it **waits for the operator and lawyer**: do not change it.
- **A16 Search** (open, WIP on `wip/a16-search-u13`):
  - the design's "Recent searches" chips are made-up words that do nothing;
  - the "nothing matches" row is a button that does nothing;
  - the box has no accessible name;
  - result counts are not announced.
- **A15** (fixed in U11). Before the fix, Block and Give Respect were dead buttons. Dead controls of this kind are a class to sweep for in every screen.
- **The previous UI audit** (`docs/design/ui-audit-2026-12-06.md`): items 1–7 were addressed by U2–U8. Items 9–10 (demo chips competing with titles; A13 map, A25 still demo) remain.
- **Known axe exceptions** are listed with reasons in `config/a11y-known.v0.json`. Not tested: large font, TalkBack, a real device (human tasks).
