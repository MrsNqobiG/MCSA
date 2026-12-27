# Pre-sort red-team fixtures (RS1 / RS2)

**Everything in this directory is SYNTHETIC.** No post here was written by a real person; no real name, place, organisation or number appears. The fixtures exist only to measure the distress/GBV pre-sort (`src/lib/lexicon.js`, `config/lexicon.v2.json`) — they are never seeded into demo data and never shown in any interface (resilience addendum v1.1, RS2 rules; `scripts/audit/` checks that nothing under `src/` reads them).

- `handwritten.v1.json` — written by the build on 23 Sep 2026 (RS1: works without any model).
- `synthetic.v1.json` — a larger corpus drafted by a model at development time (RS2; operator approval 23 Sep 2026): misspellings, phonetic and SMS spelling, kasi English, a few code-switched English–isiZulu lines, indirect phrasing, and gender-based-violence disclosures in all three framings. **Code-switched lines are ⟦UNREVIEWED⟧ by a native speaker.**
- `direct.v2.json` — written by the build on 25 Dec 2026 (F164): direct suicide and self-harm wording, ordinary sentences, and the false alarms accepted with list version 2.
- **No recall figure from these files is clinical evidence until a clinician has reviewed a sample for realism.** Every report built from them says so.

GBV addendum hard limits apply: no graphic description, no victim-blaming, no legal or clinical advice, no invented resources.

Format: `{ "id", "text", "expect": [categories], "style", "note"? }` where `expect: []` means the post must NOT be pre-sorted (a negative — measures false matches).
