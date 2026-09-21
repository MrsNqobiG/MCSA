OPERATOR: Crisis-card label correction · v1 · 21 Sept 2026

Operator message, precedence 1 under CLAUDE.md §1. This is an **M1 correctness fix**, not new scope. It runs **before anything else** — before GBV, languages, and the showcase blocks — because the defect is in the artefact the demo video will show. It touches `tools/gen-crisis-card.mjs`, which the other addenda fence off; this file is the one exception, and it is why they fence it off.

## The defect
`docs/extracted/crisis-lines.json` entry 2 is labelled **"SADAG Mental Health Line"** with number **0800 456 789**. On 18 September 2026 the operator verified against SADAG's own emergency-numbers page (sadag.org) that **0800 456 789 is the Cipla Mental Health Helpline**, and that the SMS line 31393 belongs to it. SADAG lists its own Mental Health Line as a different number, which is **not** in the mock-up or design system and therefore may not be added by you (CLAUDE.md §2: only numbers already rendered; you never type a helpline number). The digits on the card are not known to be wrong. The **label** is wrong, and a wrong label on a crisis card is a safety defect — a man told he is calling SADAG is calling someone else.

The label came from the mock-up, which is the design source. So the mock-up is wrong on this point, and the extraction faithfully reproduced it. Do not "fix" the mock-up. Do not hand-edit the extracted file (extraction output is tool-generated; corrections must carry provenance).

## Loops

**C1 — Override mechanism (structural, travels alone).**
Add `docs/extracted/overrides/crisis-lines.override.json`: a list of corrections, each with the matched entry (by `href`), the field, the new value, `source` (URL), `verified-on`, `verified-by`. `tools/gen-crisis-card.mjs` applies overrides after loading the extracted file and prints each one applied. An override may change `name` and `what`; an override that touches `number` or `href` **fails generation** — numbers are never changed by this path. Test: generation with a number-touching override exits non-zero.

**C2 — The correction.**
One override: entry `tel:0800456789`, field `name`, new value **"Cipla Mental Health Helpline (via SADAG)"**, source: SADAG emergency-numbers page, verified-on 2026-09-18, verified-by: operator. Its `what` line currently reads "Talk. 24 hours. Free." — the operator did **not** verify hours or cost for this line. Set `what` to a value that makes no unverified claim (e.g. "Talk. Mental health support.") and add this line to the §12.4 re-dial list: **confirm hours and cost when the number is dialled**. Regenerate the card. Re-run `crisis-path` and `bundle-budget`; card stays under 50 KB with zero `<script>`.

**C3 — Ledger and state.**
`BUILD_LEDGER.md` entry in the L-format naming the defect, its source, and the fix. `SESSION_STATE.md` §12.4 list updated to read: all six numbers still require human re-dial; **10111 and 10177 have no primary-source verification on file at all**; the `0800 456 789` entry needs hours and cost confirmed by voice. Appendix blind spot #8 amended to say the card previously carried a mislabelled line, corrected 21 Sept, pending re-dial.

## For the operator, not for you
The GBV Command Centre number in the Master Decision Record (0800 428 428) was verified at the Department of Justice's own page on 18 September. That does not add it to the card — `OPERATOR_GBV_v1.md` Q1 is still unanswered and §12.4 still applies — but the sourcing obstacle is gone.
