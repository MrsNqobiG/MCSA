OPERATOR: Showcase addendum — extraction, monitoring, optimisation · v2.3 · 21 Sept 2026
(v2.3: adds the objectives section below — each block's error to prefer is now stated and bound, and every reported figure carries its denominator. v2.2: ordering names the crisis-label fix and the language addendum. v2.1: published contact numbers are never auto-accepted — confidence routing applies to non-contact fields only; one note on the digit-pattern grep)

## Objectives — which error each block prefers [LOCKED]
An algorithm without a stated objective gets tuned toward whatever looks good in a demo. Each block below has one objective, and it is not the same objective, because the cost of being wrong is not the same.

**X — extraction: optimise precision.** A wrong field in a help directory is worse than a missing one: it sends a man somewhere that does not exist, at his own airtime cost. Never guess to fill a gap — `null` always beats a plausible value, and a low-confidence field is routed to a human, never softened into an answer. Report per-field precision as the headline; report coverage (how many fields were filled at all) separately and never blend the two into one number.

**M — monitoring: split by what a miss costs.** Two classes, tuned in opposite directions, and the class is declared for each detector in the M1 inventory.
- *Net-health detectors* — Tier-1 unclaimed past timeout, fallback fired, roster empty, service-worker cache-install failure, `/help` fetch failures, audit-chain verification failure: **optimise recall.** A miss is a man not reached. False positives are acceptable, are counted, and are managed by alert routing and severity — **never** by raising a threshold until the noise stops. Any threshold change on a net-health detector is recorded in the ledger with its measured effect on both rates.
- *Investigative detectors* — access-pattern anomalies, decryption-volume outliers, justification clustering, directory decay: **optimise precision**, because each alert spends human investigation time. A miss here is a delayed review, not an unreached man.

**R — roster: optimise the stated objective, and report the gap.** Expected time-to-human is the objective; worst-case coverage is reported alongside and never traded away silently. Do not claim optimality — report the objective value achieved, the bound if the method provides one, and the constraints that bind. A heuristic result is labelled a heuristic result.

**Reporting precision, everywhere [applies to all blocks].** Every rate carries its denominator: write "19 of 20 fields correct", not "95% precision". Below n = 30, give the count alone and state that the sample is too small for a rate to be meaningful — do not compute a percentage from a handful of records and let it travel into a slide. No figure is reported without the method that produced it and the date it was measured. A metric whose run cannot be reproduced from the repo is not reported at all.

Operator message, precedence 1 under CLAUDE.md §1. Supersedes `operator/OPERATOR_SHOWCASE_v1.md` in full — v1 is superseded, not amended; work from this file. Adds scope. Weakens no [LOCKED] item — if anything here appears to, STOP (§12.5).

## Why
The entry needs to show real algorithmic capability without putting a model anywhere near a man in distress. Four blocks qualify, and each already has a home in the architecture:

- **X — extraction:** the resource directory built from public sources, with accuracy measured against human dialling, and human verification effort routed by confidence.
- **M — monitoring:** anomaly detection over our own infrastructure and audit stream, never over user behaviour.
- **R — roster optimisation:** on-call coverage scheduled to minimise expected time-to-human, in simulation.

The sentence these must earn: **the model watches the system and the public record; a human watches the man.**

## Ordering and cut list
Nothing starts until CI is green and M0/M1 DoD are closed (L7/L8 remain open; L9 verified the card in a browser but not the suites). `operator/OPERATOR_GBV_v1.md` also awaits a go-ahead; if both are live, GBV runs first.

Full sequence across all addenda: **`OPERATOR_CRISIS_LABEL_v1` (immediately, it is an M1 fix) → GBV → `OPERATOR_LANGUAGES` G2–G5 → X → M → R.** The crisis-label fix is the one thing permitted to touch `tools/gen-crisis-card.mjs`. Within this file: **X → M → R.** If time runs short, cut in reverse: R first (it ships as a designed-and-simulated component with its report, which is still submittable), then M4–M5, then X5. Never cut X4 or M3 — the measurement and the boundary audit are what make the claims sayable. None of these blocks touches `src/lib/server/triage.ts`, `tools/gen-crisis-card.mjs`, `/crisis`, `/help` or `/expert`.

## Hard boundaries [LOCKED for this addendum]
1. No model, at any point, reads user-generated content, check-ins, tickets, DMs or clinical plaintext. Extraction reads public organisational sources only. Monitoring reads metadata, timings, counts and audit-log rows — never the content they refer to. Roster optimisation reads expert availability and operational timings only.
2. No model or optimiser output changes a tier, a queue position, or any decision about a person. Monitoring is observe-and-alert only; extraction writes candidate records a human confirms; the roster optimiser proposes staffing a human approves.
3. Crisis-tier directory entries are never published from extraction alone (Build Plan 2.4: crisis tier is human review only) and their numbers still go through §12.4 re-dial. Confidence routing (X4) never applies to crisis-tier entries — those are always human-verified, twice.
4. Abuse-pattern detection, if built, feeds the enforcement queue only and can never write to the distress queue (CLAUDE.md M6).
5. Nothing here optimises engagement, retention, time-in-app or any behavioural signal. That is locked in the Master Decision Record and is what makes the rest credible.
6. Every figure reported from any block is measured, not estimated. Synthetic traffic and synthetic rosters are labelled synthetic wherever they appear.

## Block X — directory extraction, measured and confidence-routed

**X0 — Approach and dependency proposal [STOP POINT §12.3, and §12.2 if it costs money].**
Propose how extraction runs: which model or service, invoked from a `tools/*.mjs` script at build/ops time — never in a request path — with the record schema, the source list, cost per run, and behaviour when the service is unavailable. Include the option of no external service if a deterministic parse gets close enough. Then STOP.

**X1 — Record schema and migration.**
One migration in `db/migrations/` following the 0001–0005 conventions, plus a zod schema. Fields: organisation, service type, province, languages, cost, hours, walk-in or referral, contact numbers, source URL, extracted-at, extraction-method, per-field confidence, verified-by, verified-at, verification-outcome, status (`extracted` | `auto-accepted` | `human-verified` | `dead`). Provenance columns are not optional — they are what makes the accuracy claim checkable later.

**X2 — Extraction tool, cascaded.**
`tools/extract-directory.mjs`, same shape as `tools/extract-mockup.mjs`: reads a source list, writes candidate records to `docs/extracted/directory/` as JSON with provenance, never writes to the database directly, never invents a field. Missing values are `null`, never guessed. Keep the raw source text beside each extracted field so a disputed value can be re-derived.

Cascade, cheapest first: deterministic parsing handles what it can (phone patterns, obvious headings); only fields it cannot resolve go to the model; output is constrained to the record schema so malformed responses cannot occur. Cache by source-content hash so a re-run costs nothing for unchanged pages. Emit per-field confidence.

**X3 — Human verification loop.**
A minimal ops view, or a generated CSV round-trip if that is faster, where a person marks each record dialled, correct, corrected or dead, with initials and timestamp. Nothing reaches the public directory without it, except records auto-accepted under X4 — and those carry that status visibly.

**X4 — Confidence routing, with the experiment that justifies it.**
One rule sits above the routing: **a phone number is published only after a human has dialled it.** The Build Plan's verified core promises every number dialled, and a wrong un-dialled number in a help directory costs a man airtime and trust at the exact moment he spent both. So confidence routing applies to the non-contact fields — hours, languages, cost, province, walk-in — and to prioritising which records humans process first; it never substitutes for the dial.

Within that rule: non-contact fields above a confidence threshold are auto-accepted; the rest are routed to a human. The threshold is chosen from data, not picked: run a calibration pass first, in which a human verifies **every** field including the high-confidence ones, and report the observed error rate at each confidence band. Choose the threshold against a stated error budget, then report what the routing saves.

The deliverable is `docs/demo/extraction-routing.md`: fields auto-accepted versus routed, human minutes spent under routing versus full verification, the error rate inside the auto-accepted band measured on a random sample, and the threshold with the reasoning behind it. Claiming "accuracy held while effort fell" without that sample is a fabrication — if the sample is too small to say anything, say that instead.

**X5 — Accuracy measurement.**
`scripts/audit/extraction-accuracy.mjs`, runnable standalone and in CI, producing `docs/demo/extraction-accuracy.md`: per field, records extracted, correct, wrong, missing; overall precision; cost per verified record; and separately the count of numbers extracted correctly whose line was dead anyway. That last column stays in the report — it is the evidence that extraction accuracy and real-world accuracy are different things, which is the argument for the human loop.

**X6 — Directory read path.**
Serve records with visible verified-on dates. Numbers appear only on dialled records; a record whose number is not yet dialled renders without a callable number, with its state explicit. Auto-accepted non-contact fields carry their state visibly. Tier-2 smoke test plus axe.

Note on the §6 digit grep: extraction output under `docs/extracted/directory/` is tool-generated data with provenance, the same convention as `docs/extracted/crisis-lines.json` — the "digits that look like phone numbers" check in the loop protocol applies to hand-written source and copy, not to these outputs. Never hand-edit an extracted file; corrections go through X3 so they carry verified-by.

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
`src/lib/server/monitor.ts`, alongside the existing Tier-1 sweeper in `src/hooks.server.ts` rather than replacing it. Reads counts, timings and audit metadata only. Emits structured alerts through the existing logger, which already forbids content, tokens and check-in values. A rolling baseline lives in its own table or config, with no user identifiers in it.

**M3 — Boundary audit.**
`scripts/audit/monitor-boundary.mjs`, wired into `run-all.mjs`: fails the build if the monitor module imports the crypto/decrypt path, reads any content-bearing column, writes to any crisis table, or emits a user identifier in an alert. This audit is what lets the claim be made out loud.

**M4 — Fault-injection demo.** (Tune to the objectives section: net-health detectors are tuned for recall and their false-positive count is reported, not minimised into silence; investigative detectors are tuned for precision.)
`tools/fault-inject.mjs` with named scenarios — empty roster, stalled claim, cache-install failure, bulk-decryption burst, tampered audit row — run against seeded synthetic traffic. Output `docs/demo/monitoring-report.md`: per scenario, detected yes or no, time-to-detect, and false positives over a clean baseline run. Thresholds are tuned per detector class, per the objectives section: investigative detectors against a stated false-positive budget; net-health detectors for recall first, with their false-positive count reported rather than minimised. The trade-off is reported in both cases, not hidden. If a net-health detector misses a scenario, that is a blocking defect; if it fires spuriously, that is a number in the report. The header states in one line that all traffic is synthetic and no real user data exists.

**M5 — Tests.**
Tier-1 for the audit-chain and decryption-burst detectors, since they guard the clinical store; Tier-2 smoke for the rest; a regression test asserting the monitor never mutates a ticket.

## Block R — on-call roster optimisation (simulation)

**R1 — Model the problem [CC-DECIDES → APPROVAL].**
State the objective and constraints before choosing a method. Objective: minimise expected time-to-human for Tier-1 broadcasts, with worst-case coverage as a reported secondary. Constraints: expert availability windows, language, province, maximum concurrent load per expert, mandatory backup cover, and scheduled outage windows. Propose the solver — a min-cost assignment, an integer programme, or a heuristic — with the strongest argument against it and the fallback. Prefer no new dependency; if one is needed, that is §12.3. Then STOP.

**R2 — Inputs, honestly sourced.**
Expert availability and rosters are synthetic for the prototype and labelled as such (Appendix #11 already says the roster is demo-configured). Outage windows are operator-supplied or synthetic — **do not fabricate a load-shedding schedule, and do not fetch one without approval**. The input file states its own provenance.

**R3 — Simulator.**
`tools/roster-sim.mjs`: generates arrival patterns, applies a roster, and measures expected and worst-case time-to-human, coverage gaps by language and province, and expert load spread. Deterministic under a seed so results reproduce.

**R4 — Comparison report.**
`docs/demo/roster-optimisation.md`: a naive roster versus the optimised one on identical seeded arrivals — expected time-to-human, worst case, gaps closed, load spread, and the constraints that bind. Report where the optimiser makes things worse, if it does.

**R5 — Boundary.**
The optimiser writes a proposed roster to a file for a human to approve. It never edits a live roster, never reads ticket content, and never influences a tier. One test asserts a proposed roster is inert until a human loads it.

## Reporting
Every block appends to `BUILD_LEDGER.md` in the existing L-format and updates `SESSION_STATE.md`. The final honesty report gains one section: what the algorithms do, what they measurably achieved, what data they touched, and this line verbatim — **"No model reads user content, and no model output affects any decision about a person."** If a block cannot be verified, it is reported as unverified, exactly as L8 was. A demo figure without a run behind it is a fabrication.

## Open questions for the operator (raise at X0, M1 and R1)
- Q1: Budget and approval for an extraction service, or deterministic-only?
- Q2: How many directory entries for the submission — a small, fully dialled set with a measured table, or a larger partly-verified one?
- Q3: What error rate is acceptable inside the auto-accepted band for non-contact fields, and who decides it?
- Q4: Who dials, and by when?
- Q5: Is abuse-pattern detection in scope, or infrastructure and audit only?
- Q6: Real expert availability for the roster model, or synthetic throughout?
- Q7: If CI is not green by 23 Sept, confirm the cut order above.
