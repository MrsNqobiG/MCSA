# Directory extraction — accuracy

**Method:** deterministic parsing only — no model, no external service, no per-run cost (`tools/extract-directory.mjs`, method `deterministic-v1`). No model reads user content, and no model output affects any decision about a person; this tool reads public organisation web pages and nothing else.

**Sources:** 4 in `config/directory-sources.v0.json` — operator approval: **approved by operator (MrsNqobiG), in session: "approved. use all four sources. go ahead and fetch" on 2026-09-22**. Records extracted: 3. Field/number rows verified by a human: 0. Reproduce: `node scripts/audit/extraction-accuracy.mjs`.

> **n = 0.** No human has verified anything yet, so there is **no accuracy figure of any kind** — not an estimate, not an expectation. This report fills itself in from `docs/extracted/directory/verify.csv` once numbers are dialled and fields checked.

## Per field

"Extracted" = the tool produced a value. "Correct / wrong" are human verdicts on those values. "Missing" = the tool produced nothing and the human found a value. Precision is the headline; coverage is reported separately and is a different thing.

| Field | Candidates extracted | Human-verified rows | Correct | Wrong | Missing (tool found nothing, human did) | Rightly empty |
|---|---|---|---|---|---|---|
| `province` | 1 | 0 | 0 | 0 | 0 | 0 |
| `languages` | 0 | 0 | 0 | 0 | 0 | 0 |
| `cost` | 0 | 0 | 0 | 0 | 0 | 0 |
| `hours` | 1 | 0 | 0 | 0 | 0 | 0 |
| `walkInOrReferral` | 0 | 0 | 0 | 0 | 0 | 0 |
| `number:voice` | 6 | 0 | 0 | 0 | 0 | 0 |
| `number:whatsapp` | 1 | 0 | 0 | 0 | 0 | 0 |

- **Precision (correct ÷ verified extracted values):** n = 0
- **Coverage (values found ÷ values a human says exist):** n = 0

## Correct, and dead anyway

Numbers the tool extracted **correctly** — the human confirmed it is the organisation's published number — **whose line was dead when dialled: 0 of 0 dialled-or-judged numbers.**

This column stays in the report whatever it shows. Extraction accuracy and real-world accuracy are different things: a perfectly extracted number can still fail a man at the moment he spends his airtime on it. It is the argument for the human dial, and the reason no confidence score ever publishes a number.

## Cost per verified record

- Extraction: R0 — no service is called.
- Human time: not recorded (the optional `seconds_spent` column is empty) — no figure is given.

## Limits

- The sample is whatever the operator approved and dialled; it is not random and not representative of South African services.
- A human verdict is one person's check on one day. "Verified on" dates are shown in the directory for that reason.
- "Confidence" is rule strength (an ordinal prior set by hand per rule), not a probability. See `extraction-routing.md`.
