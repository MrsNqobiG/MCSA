# MCSA Spacing System v1 (27 Oct 2026)

Source: the operator shared Chainlift's video "The Secret Science of Perfect Spacing". I transcribed its audio with a small speech-to-text model (base.en), so a few words may be wrong. The principles below are summarised in my own words. **We don't adopt LiftKit itself:** it's a Webflow project and our stack is SvelteKit, so we build our own scale (the video's "do it yourself" route).

## Limits
- **The current numbers come from the cloud copy of the code** (2 Oct plus the 17 Oct fix), not a fresh scan of the laptop.
- **The value mapping at the end is a starting point, not the answer.** The relationship rule below decides each gap, not "nearest value".
- **Text trimming only works on newer browsers:** Chrome 133+, Safari 18.2+ and Firefox 154+, Baseline since Aug 2026 ([web.dev, Aug 2026](https://web.dev/blog/web-platform-08-2026)). Older phones fall back to plain padding.

## Where we are today
- **28 different hand-picked spacing values** (1px to 100px) across **686** padding, margin and gap rules in the mock-up and app components.
- **No spacing tokens** in `src/lib/generated/tokens.css`.

## Decisions (operator, 27 Oct)
1. **Scale: golden ratio.** Each step is 1.618 times the last, with 1rem as the base. Units are rem, so spacing grows with his text-size setting (Any man, any phone).

   | Token | rem | ≈ px at 16px text |
   |---|---|---|
   | `--space-3xs` | 0.236 | 3.8 |
   | `--space-2xs` | 0.382 | 6.1 |
   | `--space-xs` | 0.618 | 9.9 |
   | `--space-sm` | 1.000 | 16 |
   | `--space-md` | 1.618 | 25.9 |
   | `--space-lg` | 2.618 | 41.9 |
   | `--space-xl` | 4.236 | 67.8 |
   | `--space-2xl` | 6.854 | 109.7 |

   1–3px values (borders, hairlines) are not spacing and stay as they are.
2. **Relationship rule (becomes Simplicity Standard R16):**
   - The closer two things are related, the closer they sit. Every gap on a screen is decided by the pair it separates, using four levels: **label** (a label and its value, a heading and its subheading) < **item** (things inside one card or list row) < **group** (cards or rows in one set) < **section** (unrelated blocks).
   - Each level uses a bigger step than the one inside it. At the small end (3xs to xs), skip a step so the difference is visible.
   - The space belongs to the larger element of a pair.
   - Gaps are set with real content, never placeholder text, because real content can change which things belong together.
3. **Optical correction:** use `text-box: trim-both cap alphabetic` as an enhancement, so padding around text looks even. On phones without support, nothing breaks.
4. **Where it's applied:**
   - **Design tokens:** the scale goes into the generated tokens file.
   - **Converter and audit:** today's values are mapped through the converter seams (never by hand-editing mock-up files), and a build check fails if a raw pixel spacing value appears.
   - **Redesign brief:** the rule goes into the operator's and Manus's brief, with before and after examples.
   - **Simplicity Standard:** the rule is added as R16.

## Build plan (each unit tested first; structural changes go alone)
- **S1:** add the scale to `tools/gen-tokens.mjs`, so it lands in `tokens.css` and `tokens.ts`.
- **S2:** map the converter seams onto the tokens, by relationship and not by nearest value. The table below is only a first guess.
- **S3:** an audit script that fails on raw pixel spacing (borders and 1–3px hairlines are allowed).
- **S4:** apply text-box trimming on text containers, then compare screenshots.
- **The crisis card (`/help`) is excluded from S2–S4** and gets its own reviewed unit, because it's the crisis path.

## Starting map (nearest step; the relationship rule overrides it)
4px → 3xs · 5–7px → 2xs · 8–12px → xs · 13–20px → sm · 22–30px → md · 40–48px → lg · 56–72px → xl · 100px → 2xl.

Large values like the 64–72px tops are probably safe-area or status-bar offsets in the mock-up. Those are layout, not relationship spacing, and get checked one by one.
