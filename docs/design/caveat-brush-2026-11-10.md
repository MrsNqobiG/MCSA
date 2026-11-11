# Caveat Brush in the app: where it could go (session B, L424, 10 Nov 2026)

The website sets the second line of a headline in Caveat Brush ("Every headline is two beats: a plain line, then the
handwritten `<em>` line in ember", DESIGN.md §3). The operator's rule for the app (WEBSITE_LOOK_PROMPT step 3): use it
**only where a screen's existing copy already has a second, emphasised line; never write new copy to create one**.

**Licence read in full** before any use: `Projects/mcsaworld/public/fonts/CaveatBrush-OFL.txt`: SIL Open Font License 1.1,
"Copyright 2015 Google Inc. All Rights Reserved.", no Reserved Font Name. File `caveat-brush-latin.woff2`, 67,460 bytes,
sha256 `1e1ef30f8b69c21206603097ad0ba68591539af68214f7cfb2fbd23991accd48`.

**Counted in the generated screens:** 0 headlines with a second line (no `<br>`, no `<em>` in any level-1 heading).
So the font is **not added**: it would carry no text, and its 67 KB would exceed the app's 80 KB font budget
(`config/fonts.v0.json`; about 79 KB in use), all precached for prepaid data.

**For the operator: screens where the existing words already have two beats** (a line break, no new words):

| Screen | Today | As two beats (existing words only) |
|---|---|---|
| A0 Landing | Majita. Real talk. Real backup. | Majita. Real talk. / *Real backup.* |
| A2b Your data, your call (consent) | Your data. Your call. | Your data. / *Your call.* (consent wording: class A, layout only) |

Every other title (e.g. "Find your room", "Settings", "Learn") is one beat: a second line would need new words, which
the build does not write. If the operator approves A0 and A2b, the font is added (licence above) and the font budget is
raised in `config/fonts.v0.json` by his decision, or only a subset of its glyphs is shipped.
