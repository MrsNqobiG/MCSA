OPERATOR: Language addendum — add Setswana and Afrikaans · v1.3 · 21 Sept 2026
(v1.3: adds ordering relative to the other addenda and a precondition on G3. v1.2 corrected the coverage premise after reading lang.json. v1.1 fixed a non-existent source path and a reference to an audit not yet built. Scope unchanged.)

## Ordering
`OPERATOR_CRISIS_LABEL_v1.md` runs first, before this and before everything else. G1 here is read-only and may run at any time. G2–G5 run after CI is green and M0/M1 DoD are closed, in this sequence across addenda: **GBV → this addendum → the showcase blocks (X → M → R)**. Languages sit before the showcase because they are user-facing and the mechanism (G2) is cheap; the strings themselves may land later. **G3 must not run until CRISIS_LABEL C2 is done** — otherwise the regenerated card re-propagates the mislabelled line into five languages. If time runs short, G2 ships and G3–G5 wait for strings, which they would anyway.

Operator message, precedence 1 under CLAUDE.md §1. This changes a [DOC] item deliberately: CLAUDE.md §9 says "three-language switcher as mocked". It is now **five**: English, isiZulu, isiXhosa, **Setswana**, **Afrikaans**. Nothing else in §9 changes. Deeper language coverage was already the roadmap in the Master Decision Record (Stage 4) — this pulls two of those languages forward.

## The rule that governs this block
No translation is written from memory, machine-translated, or inferred — by you or by any tool. A string exists in a language only if a source supplies it. Anything else is `⟦NEEDS-SOURCE: <string id> <language>⟧`, rendered as the English string with the language marked incomplete in the switcher. This is CLAUDE.md §0 rule 1, and it matters most on the crisis surfaces, where wrong words in a language nobody has reviewed is a safety defect, not a cosmetic one.

Three specific traps, operator-supplied from the sticker research (`claude/MCSA_Sticker_Research_v1.md` in the claude.ai project — it is NOT in this repo's `/docs`, so do not go looking for it or reconstruct it): Setswana, Sesotho and Sepedi are distinct languages that share phrases with different meanings — that research records the same phrase "Ke lapile" glossed "I am tired" in Setswana and Sepedi course materials but "I am hungry" in the Sesotho one. **Setswana here means Setswana**, not Sesotho or Sepedi. Second, do not assume there is a body of existing translation to extend: the extracted `lang.json` holds only five strings (headline, tag, the "enter" button, and the two crisis strings "I need help now" / "Talk to someone now") in isiXhosa and isiZulu, and everything else in the app is English-only. So this is not "add two languages to three" — it is near-total non-English coverage across the board, with all four non-English languages starting from the same near-zero baseline. The existing isiXhosa/isiZulu strings are `⟦UNREVIEWED⟧` too; the new two do not compound a debt so much as join it. Third, sticker phrases are *not* UI strings and must not be reused as such.

## Loops

**G1 — String inventory (read-only, no code).**
Start from `docs/extracted/lang.json` (the mock-up's extracted language strings — note its size before assuming full coverage) and every string in `src/`. Produce a table of every user-facing string, its id, and its status per language: present in the mock-up extraction, present elsewhere in `/docs`, or absent. Separate the crisis surfaces (`/help` card, `/crisis`, the help control, error states) from everything else. Report totals per language and where each existing translation came from. Then **STOP** and put Q1–Q3 to me.

**G2 — Switcher and i18n mechanism (structural change, travels alone).**
Extend the locale list to five. No string content changes in this loop. A missing translation falls back to English and the switcher shows that language as incomplete — silent fallback is forbidden, because a man must never be misled about which language he is reading. Tier-2 smoke tests run per locale; `screen-parity` does too once it exists — it is on the M2 list and is not yet built, so do not treat its absence as a blocker here.

**G3 — Crisis card, five languages.**
Regenerate `static/help/index.html` from extracted copy only. Card stays under the 50 KB budget (currently 4,911 B) and keeps zero `<script>`. Helpline numbers are unchanged and are never re-typed — they come from `docs/extracted/` as they do now. Untranslated crisis copy renders in English; it is never approximated. Re-run `crisis-path` and `bundle-budget`.

**G4 — Supplied strings.**
Load only translations I supply or that come from a named source, recording per string: language, source, supplied-by, date, review status. Mark everything `⟦UNREVIEWED⟧` until a native speaker signs it off. Never mix sources within one string.

**G5 — Audit.**
`scripts/audit/i18n-coverage.mjs`, wired into `run-all.mjs`: reports coverage per locale, fails the build on any string that claims a translation without a recorded source, and fails on any crisis-surface string marked translated but unreviewed being shown without its marker.

## Questions for me (at G1)
- Q1: Who supplies Setswana and Afrikaans copy, and by when? Native speaker, professional translator, or an existing document?
- Q2: Do the crisis surfaces ship in five languages, or stay at three until a speaker reviews the new two? My instinct is the second, and I want your call.
- Q3: Does the language switcher need to appear before sign-in, on the landing screen, so a man reads his own language from the first tap?

## Reporting
Ledger entry in the existing L-format, `SESSION_STATE.md` updated, and the final honesty report gains the coverage table: per language, strings translated, strings unreviewed, strings still English. Appendix blind spot #6 is amended to read: **isiZulu, isiXhosa, Setswana and Afrikaans strings are unreviewed by native speakers.**
