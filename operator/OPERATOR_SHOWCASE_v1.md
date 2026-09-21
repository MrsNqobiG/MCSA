OPERATOR: Showcase addendum — extraction + monitoring · v1 · 21 Sept 2026

Operator message, precedence 1 under CLAUDE.md §1. Adds scope. Weakens no [LOCKED] item — if anything here appears to, STOP (§12.5).

## Why
The entry needs to show real algorithmic capability without putting a model anywhere near a man in distress. Two places qualify, and both already have a home in the architecture:

- **X — extraction:** building the resource directory from public sources, with accuracy measured against human dialling.
- **M — monitoring:** anomaly detection over our own infrastructure and audit stream, never over user behaviour.

The sentence these must earn: **the model watches the system and the public record; a human watches the man.**

## Ordering
Neither block starts until CI is green and M0/M1 DoD are closed (L7/L8 are still open). `operator/OPERATOR_GBV_v1.md` also awaits a go-ahead; if both are live, GBV runs first. X and M do not touch `src/lib/server/triage.ts`, the card generator, or anything under `/crisis`, `/help`, `/expert`.

## Hard boundaries [LOCKED for this addendum]
1. No model, at any point, reads user-generated content, check-ins, tickets, DMs or clinical plaintext. Extraction reads public organisational sources only. Monitoring reads metadata, timings, counts and audit-log rows — never the content they refer to.
2. No model output changes a tier, a queue position, or any decision about a person. Monitoring is observe-and-alert only; extraction writes candidate records that a human confirms.
3. Crisis-tier directory entries are never published from extraction alone (Build Plan 2.4: crisis tier is human review only) and their numbers still go through §12.4 re-dial.
4. Abuse-pattern detection, if built, feeds the enforcement queue only and can never write to the distress queue (CLAUDE.md M6).
5. Every figure reported from either block is measured, not estimated. Synthetic traffic is labelled synthetic wherever it appears.

## Block X — directory extraction with measured accuracy

**X0 — Approach and dependency proposal [STOP POINT §12.3, and §12.2 if it costs money].**
Propose how extraction runs: which model or service, invoked from a `tools/*.mjs` script at build/ops time — never in a request path — with the record schema, the source list, cost per run, and what happens when the service is unavailable. Include the option of no external service if a deterministic parse gets close enough. Then STOP.

**X1 — Record schema and migration.**
One migration in `db/migrations/` following the 0001–0005 conventions, plus a zod schema. Fields: organisation, service type, province, languages, cost, hours, walk-in or referral, contact numbers, source URL, extracted-at, extraction-method, verified-by, verified-at, verification-outcome, status (`extracted` | `human-verified` | `dead`). Provenance columns are not optional — they are what makes the accuracy claim checkable later.

**X2 — Extraction tool.**
`tools/extract-directory.mjs`, same shape as `tools/extract-mockup.mjs`: reads a source list, writes candidate records to `docs/extracted/directory/` as JSON with provenance, never writes to the database directly, never invents a field. Missing values are `null`, never guessed. Record raw source text alongside each field so a disputed extraction can be re-derived.

**X3 — Human verification loop.**
A minimal ops view (or a generated CSV round-trip if that is faster) where a person marks each record dialled, correct, corrected or dead, with their initials and timestamp. Nothing reaches the public directory without it. Crisis-tier records require it twice.

**X4 — Accuracy measurement.**
`scripts/audit/extraction-accuracy.mjs`, runnable standalone and in CI, producing `docs/demo/extraction-accuracy.md`: per field, records extracted, correct, wrong, missing; overall precision; and separately the count of numbers extracted correctly whose line was dead anyway. That last column stays in the report — it is the evidence that extraction accuracy and real-world accuracy are different things, which is the argument for the human loop.

**X5 — Directory read path.**
Serve verified records with visible verified-on dates and an explicit unverified state for anything not yet dialled. Tier-2 smoke test plus axe.

## Block M — anomaly detection on our own infrastructure

**M1 — Detector inventory [CC-DECIDES → APPROVAL].**
Propose the detector set with, for each: the signal, the method (threshold, control chart, or an unsupervised model — name it honestly, and if it is not machine learning, say so), the data it reads, why that data contains nothing about a person's mental state, and the alert it raises. Start from these candidates:
- Tier-1 tickets unclaimed past `tier1TimeoutSeconds`; fallback fired; roster empty for a window.
- Broadcast-to-claim latency drift; API error-rate and timeout spikes on the ticket endpoint.
- Service-worker cache-install failures; `/help` fetch failures by device class.
- Audit-chain verification failure; decryption volume per role per hour; justification checkpoints clustering abnormally; off-hours privileged access.
- Directory decay: entries whose source content changed since extraction.
Then STOP for approval before building.

**M2 — Monitor module.**
`src/lib/server/monitor.ts`, alongside the existing Tier-1 sweeper in `src/hooks.server.ts` rather than replacing it. Reads counts, timings and audit metadata only. Emits structured alerts through the existing logger — which already forbids content, tokens and check-in values in logs. A rolling baseline lives in its own table or config; no user identifiers in it.

**M3 — Boundary audit.**
`scripts/audit/monitor-boundary.mjs`, wired into `run-all.mjs`: fails the build if the monitor module imports the crypto/decrypt path, reads any content-bearing column, writes to any crisis table, or emits a user identifier in an alert. This audit is what lets you make the claim out loud.

**M4 — Fault-injection demo.**
`tools/fault-inject.mjs` with named scenarios — empty roster, stalled claim, cache-install failure, bulk-decryption burst, tampered audit row — run against seeded synthetic traffic. Output `docs/demo/monitoring-report.md`: per scenario, detected yes/no, time-to-detect, plus false positives over a clean baseline run. Header states in one line that all traffic is synthetic and no real user data exists.

**M5 — Tests.**
Tier-1 for the audit-chain and decryption-burst detectors (they guard the clinical store); Tier-2 smoke for the rest. A regression test asserting the monitor never mutates a ticket.

## Reporting
Both blocks append to `BUILD_LEDGER.md` in the existing L-format and update `SESSION_STATE.md`. The final honesty report gains one section: what the algorithms do, what they measurably achieved, what data they touched, and this line verbatim — **"No model reads user content, and no model output affects any decision about a person."** If either block cannot be verified, it is reported as unverified in the ledger, exactly as L8 was; a demo figure without a run behind it is a fabrication.

## Open questions for the operator (raise at X0 and M1)
- Q1: Budget and approval for an extraction service, or deterministic-only?
- Q2: How many directory entries for the submission — a small, fully dialled set with a measured table, or a larger partly-verified one?
- Q3: Who dials, and by when?
- Q4: Is abuse-pattern detection in scope, or infrastructure and audit only?
- Q5: If CI is not green by 23 Sept, which of X and M is cut first?
