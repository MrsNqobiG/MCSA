# Directory extraction — confidence routing

**Method:** deterministic parsing only — no model, no external service, no per-run cost (`tools/extract-directory.mjs`, method `deterministic-v1`). No model reads user content, and no model output affects any decision about a person; this tool reads public organisation web pages and nothing else.

**Sources:** 4 in `config/directory-sources.v0.json` — operator approval: **approved by operator (MrsNqobiG), in session: "approved. use all four sources. go ahead and fetch" on 2026-09-22**. Records extracted: 3. Field/number rows verified by a human: 0. Reproduce: `node scripts/audit/extraction-accuracy.mjs`.

> **n = 0.** No human has verified anything yet, so there is **no accuracy figure of any kind** — not an estimate, not an expectation. This report fills itself in from `docs/extracted/directory/verify.csv` once numbers are dialled and fields checked.

## The rule above the routing

**A phone number is published only after a human has dialled it.** Routing applies to non-contact fields only — `province`, `languages`, `cost`, `hours`, `walkInOrReferral` — and to the order in which a person works through records. It never substitutes for the dial. `scripts/audit/extraction-accuracy.mjs` fails the build if a published number lacks a recorded human dial.

## Calibration pass — observed error per confidence band

Every field human-verified, including the high-confidence ones. Non-contact fields with an extracted value only.

| Rule-strength band | Verified | Found wrong | |
|---|---|---|---|
| 0.00 – 0.35 | 0 | 0 | n = 0 |
| 0.35 – 0.55 | 0 | 0 | n = 0 |
| 0.55 – 0.75 | 0 | 0 | n = 0 |
| 0.75 – 1.00 | 0 | 0 | n = 0 |

## Threshold

- Error budget (operator-set): **not set — OPEN, operator decision**
- Auto-accept threshold: **none — nothing is auto-accepted**
- With 0 calibrated fields, **the sample is too small to choose a threshold from data.** Any threshold set now would be picked, not measured — so the honest setting is the current one: route everything to a human.

## What routing saves

- Fields auto-accepted: 0 · fields routed to a human: 15 (of 15).
- Human minutes under routing vs full verification: **identical — routing is off**, so it has saved nothing, and nothing is claimed.
- Error rate inside the auto-accepted band: not applicable — the band is empty.

"Accuracy held while effort fell" is **not** claimed anywhere in this project. It could only be claimed from a sample this report does not yet have.
