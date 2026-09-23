OPERATOR: Resilience addendum — loud failures, the ratchet, load, stress, red-teaming and adaptive response · v1.2 · 23 Sept 2026
(v1.2: every block now applies explicitly to members, experts and moderators; the staff side of the crisis path is protected from load-shedding, tested in game days, and load-tested. v1.1: the portal closes 25 Sept 23:59 SAST, so a small pre-submission subset is allowed; block AD added — the system adapts toward safety automatically and never away from it.)

Operator message, precedence 1 under CLAUDE.md §1. Adds scope; weakens no [LOCKED] item.

**Pre-submission subset, and only after the accessibility addendum's A1, E1, H1 and H2 are done:** LF1, AD1 and AD4 — in that order. They are small, they close a real gap in an accountability control, and each produces a measured result. Everything else in this file starts after submission. If the subset is not green in CI by the evening of 24 Sept, stop and report — a half-built safety mechanism does not go into the submission.

## Why
The goal is a system where every failure leaves it stronger than before. The build already does this informally, and three entries prove it:
- **L12/L13.** CI found seven screens with no route to the numbers. Now a test on every screen prevents it recurring.
- **L20.** A mislabelled crisis line was corrected through an override the build refuses to let change a phone number, enforced by `scripts/audit/crisis-override.mjs`.
- **L23.** The monitor's boundary is enforced by the database and by `scripts/audit/monitor-boundary.mjs`.

This addendum turns that habit into mechanism, makes silent failures loud, measures load instead of guessing it, and puts AI to work attacking our own system — never judging our users.

## Rules for every block [LOCKED for this addendum]
0. **Every block applies to all three roles — members, experts and moderators.** The crisis path has two ends: the man who raises a ticket and the expert who claims it. A block that protects one end and not the other has not protected the path. Wherever a block below says "the man's path", read it as the whole path: his route to the numbers **and** an on-call expert's ability to receive, claim and act on his ticket.
1. **No model reads user content or makes a decision about a person.** AI here is used only at development time: generating test inputs, reviewing code, drafting documents that a human approves. Nothing in this file runs a model in production.
2. **Every figure is measured, labelled and carries its denominator.** Synthetic data is marked synthetic wherever it appears. CI hardware is labelled as CI hardware — never presented as production capacity.
3. **Net-health signals are tuned for recall** (a miss is a man not reached); investigative signals for precision. Same objectives as `OPERATOR_SHOWCASE_v2.md`.
4. **New dependencies stop at §12.3; paid services stop at §12.2.** Say what, why, the strongest argument against, and the fallback.
5. Nothing here touches `triage.ts`, the card generator, `/crisis`, `/help` or `/expert` except where a block says so explicitly.

## Order and cut list
Pre-submission: **LF1 → AD1 → AD4.** After submission: **LF2–LF3 → RT → AD2–AD3, AD5–AD6 → LD → GD → RS → TM → HO → DV.** If time runs short, cut from the end. **Never cut LF1 or AD1.** Together they close a real gap in an accountability control.

---

## LF — Loud failures

**Background, verified in the code.** `src/lib/server/audit.ts` is fail-open by design: if an audit insert fails, it logs `audit_write_failed` and returns, so logging can never block a man's path. That is correct. But it means that under load or a database fault, audit entries can be lost silently, and `audit.verify_chain()` will still report the chain intact — it proves nothing written was altered, not that nothing is missing. "Intact" is not "complete".

**LF1 — Count audit-write failures as a net-health signal. [Tier-1, test first.]**
Every `audit_write_failed` increments a metadata-only counter that the monitor can read without reading the event itself. Add a `audit_write_failures` detector, net-health class, threshold one. Tier-1 tests, written first:
- force the audit store to fail during a Tier-1 ticket creation, and assert that the ticket is still created, the help path still answers, and the detector fires on its next tick;
- assert the counter carries no event content.

**LF2 — Inventory every fail-open path.** Find every place the code deliberately swallows an error so a man's path continues: the audit writer, telemetry, the ticket API's help fallback, and any others. For each, report what is lost when it fails and whether a detector would notice. Any path whose failure would go unnoticed gets a counter and a net-health detector, one per loop.

**LF3 — The chain verifier's cost. [Measure, then CC-DECIDES → APPROVAL.]**
`audit.verify_chain()` walks the entire log from the first row. If the `audit_chain_broken` detector calls it on every 30-second tick, its cost grows with the log until the check itself becomes load. Measure its runtime at 10k, 100k and 1M synthetic rows in CI. Then propose incremental verification — from the last verified id, with the full walk kept as a scheduled deep check. This is a structural change on a Tier-1 surface: propose it and get approval before building, and the existing tamper tests must pass unchanged.

## AD — Adaptive response: toward safety automatically, never away from it

**The boundary [LOCKED for this block].** The system may adapt automatically only where the action is reversible, bounded, logged, and makes it *more* conservative. It may contain automatically; it never decides anything about a person. It records lessons automatically; a human decides what they mean. Nothing in this block may:
- change a clinical threshold, a phrase list, a tier or a timeout;
- loosen any control — raising a net-health threshold to quiet noise is already forbidden;
- ban, hide, remove or delete anything belonging to a user;
- decide that a POPIA breach has occurred;
- reduce a man's access to help in any way.

**AD1 — Buffer audit writes instead of dropping them. [Pre-submission; Tier-1, test first.]**
When an audit insert fails (LF1 counts it), the event goes into a durable local queue instead of being lost, and is replayed in order once the audit store recovers. The man's path never waits on the queue. The event's original time travels in its metadata, since the chain orders entries by insertion. Tests, written first:
- the audit store fails, then recovers: every event is present afterwards, the chain verifies, and nothing was lost;
- the queue holds only what the audit log may hold — ids and reasons, never content;
- a queue that cannot drain within a stated limit fires a net-health alert.
Report: events buffered, replayed and lost, as counts, under the injected failure.

**AD4 — Absolute floors on every adaptive detector, and the slow-boil test. [Pre-submission.]**
The investigative detectors learn what "normal" looks like (EWMA control charts). That learning is an attack surface: an insider who raises decryption volume slowly enough teaches the monitor that the new level is normal. The fault-injection report shows `decrypt_volume` already has an absolute floor that learning cannot move. Give every adaptive detector one, set from config and changeable only by a human. Then add a **slow-boil** scenario to `tools/fault-inject.mjs`: an actor whose decryption rate rises gradually across many windows, and report whether each detector catches it with its floor and without. That comparison is the evidence.

**AD2 — Priority load-shedding. [After submission, validated by LD.]** Under strain, shed in a fixed, stated order: avatar images and decorative assets first, then feed and reactions, then everything else. **Never shed, under any load:** the crisis ticket API, the help path, Tier-1 alert delivery to on-call experts, the expert claim view and its claim action, the staff status strip, and the distress review queue. Shedding either end of the crisis path strands a man just as surely as losing the numbers. The shedding order is config; the trigger is measured load. It must be proven by the LD load test before it is described anywhere.

**AD3 — Account-level containment on investigative alerts [CC-DECIDES → APPROVAL, then operator + clinician].** When `decrypt_volume`, `justification_clustering` or `off_hours_privileged` fire, automatically pause *that one staff account's* ability to decrypt clinical records, require it to re-authenticate, and page the operator. The pause is logged and reversible, and it **expires unless a human confirms it**. The design question that stops here: **a pause must never prevent an on-call expert from claiming or acting on a live Tier-1 ticket.** Propose how to scope it — for example, the claim-and-contact path stays open while record views pause — and bring it to me and the clinician before building. Containment that blocks the rescue is worse than the breach.

**AD5 — Incident to draft guard, automatically. [After submission.]** When a net-health detector fires in production, automatically open an incident record carrying the alert's metadata — never content. A model may draft a timeline and a failing test for review; a human approves both. The ratchet (RT) then keeps the incident open until an approved guard exists. The system records the lesson; a person decides what it means.

**AD6 — Breach evidence pack and the s22 clock. [After submission.]** On `audit_chain_broken`, a decryption burst or a containment action, automatically assemble an evidence pack — alert history, affected record ids, containment actions taken, times — and start a visible clock for the operator. Your risk plan notes POPIA s22 requires notifying the Information Regulator and the affected people. The system prepares; a person decides whether a breach occurred and notifies. Draft the operator's checklist in `docs/runbooks/breach.md` for my review.

## RT — The ratchet: every failure leaves a guard

**RT1 — The rule, recorded in CLAUDE.md §6.** No defect, incident or near-miss closes in the ledger without a named guard — a test, audit or detector that would have caught it. A defect with no possible automated guard is recorded as `GUARD: none possible — <reason>`, and that line is reviewed by me.

**RT2 — Enforce it.** `scripts/audit/ratchet.mjs`, wired into `run-all.mjs`: parse `BUILD_LEDGER.md` and fail if any entry recording a `DEFECT` or `FINDING` lacks a `GUARD:` line, or if a `GUARD:` points to a file that does not exist. Backfill L12, L20 and L23 with their guards so the first run is green for the right reason.

**RT3 — Publish the count.** The final honesty report states how many defects the project has found, and how many left a permanent guard behind. Counts, not a percentage.

## LD — Load: measure it instead of guessing it

The system has never been load-tested, and CLAUDE.md §10 forbids stating capacity numbers until it has. What is already proven is the most important property: the crisis card survives a dead server (L9, and the offline leg in CI). Load can never remove the numbers from someone who has opened the app once.

**LD1 — Tool proposal [STOP POINT §12.3].** Propose a load-testing tool that runs in CI against the existing PostgreSQL service. The development machine has no database, so CI is the only place this can run.

**LD2 — Scenarios.** Each scenario is seeded, synthetic and reproducible:
- **Browse:** feed and room reads.
- **Sign-up rush:** argon2 hashing is deliberately CPU-heavy, so this is a known ceiling.
- **Tier-1 burst:** many tickets in a minute.
- **Audit-heavy burst:** every audit write in the app is serialised by one database-wide advisory lock (`pg_advisory_xact_lock` in `0002_audit_chain.sql`). That lock is required for a linear chain, and it is the first ceiling to find.
- **Staff side:** many experts on the claim view at once, simultaneous claims on a Tier-1 burst (exactly one must win each ticket, as the Tier-1 test already proves at small scale), and the moderator review queue under a posting surge.
- **Crisis day:** a sudden many-fold surge in help-page and ticket traffic, the pattern a news event can cause.

**LD3 — Report.** `docs/demo/load-report.md`. For each scenario, report p50 and p95 latency, the error rate, the `audit_write_failed` count (from LF1), and the load at which each first degrades. The header says in one line that this is CI hardware, not production, and that production capacity is unknown until hosting exists (§12.2). Report where things broke. Do not tune the scenarios until nothing breaks.

## GD — Game days: small, frequent, deliberate stress

**GD1 — Extend fault injection to infrastructure.** `tools/fault-inject.mjs` already injects data faults. Add infrastructure faults, each run against a production build in CI:
- server process killed mid-request;
- database unreachable;
- audit store unreachable;
- on-call roster emptied;
- **load-shedding**: server and on-call roster down together.

For every scenario, the pass condition is the whole crisis path: the help card and the numbers remain reachable; an on-call expert can still receive and claim a Tier-1 ticket, or the backup roster is alerted; and no Tier-1 ticket is lost without a fallback firing. Report both ends per scenario. Report per scenario.

**GD2 — Run it often.** The data-fault and infrastructure-fault suites run on every CI build, not only when asked. Stress that happens often is what makes a system stronger; a drill that happens once a year only proves it worked that day.

**GD3 — The human game day [operator process, not code].** Write `docs/runbooks/game-day.md`: a monthly drill I run, including a load-shedding window with a real on-call person unavailable, and the s22 breach-notification path. Draft only; I review it.

## RS — Red-team the safety net (AI as attacker, never as judge)

**RS1 — The measurement harness first, with no model.** `tools/redteam-presort.mjs` runs `presortWith()` from `src/lib/lexicon.js` over a fixtures file of labelled synthetic posts. It reports, per category, how many were caught and how many were missed, with counts. It works on hand-written or clinician-supplied fixtures alone. The measurement does not depend on AI; AI only scales the corpus.

**RS2 — AI-generated fixtures [STOP POINT §12.2/§12.3, then clinician].** Propose using a model at development time to generate synthetic posts that stress the pre-sort: misspellings, phonetic and SMS spelling, kasi English, code-switched English–isiZulu, indirect phrasing, and gender-based-violence disclosures in all three framings. Rules:
- fixtures are labelled synthetic;
- they live only under `tests/fixtures/`;
- they are never seeded into demo data or shown in any interface;
- a clinician reviews a sample for realism before any recall figure is reported.

The result is the measured evidence for the spelling-tolerance decision in the accessibility addendum's G1.

**RS3 — Adversarial API inputs.** Generate hostile and malformed payloads against every endpoint's zod validation: injection strings, oversized fields, wrong types, missing CSRF, replayed sessions. A property-based testing library would be a new dependency (§12.3). Report what broke and what was fixed, and every fix gets a guard under RT.

**RS4 — Independent security review of sensitive changes.** CLAUDE.md §11 names an ECC `security-reviewer` for commits touching crisis, consent, audit or store code. Detect whether it is installed. If it is, run it on those commits and record each finding in the ledger with a human verdict: real, or dismissed with a reason. If it is not installed, record "not available" and install nothing without approval. Self-review by the same session that wrote the code does not count as independent review, so do not report it as such.

## TM — Threat model

**TM1 — Draft `docs/security/threat-model.md`** from the architecture: five stores, roles, sessions, the WhatsApp boundary, the expert claim path, the monitor, the extraction tool. Use STRIDE per component. Every threat maps either to an existing control *and the test or audit that proves it*, or to `GAP`. Every `GAP` becomes a ledger item. Draft only; I review it, and ideally so does the independent penetration tester later.

## HO — Handover: reduce the bus factor

**HO1 — `docs/HANDOVER.md`:** how a competent developer who has never seen this project goes from a fresh clone to green CI, regenerates the UI from the mock-up, adds a language, rotates a secret, and runs the fault-injection suite. **Test it:** every command in it must be one CI already runs, and a CI step fails if a documented command no longer exists. Documentation that cannot drift is the only kind worth writing for a solo-founder project.

## DV — Directory verification that learns

**DV1 — Re-verification ordered by observed decay.** The extraction tool and the decay detector already record when entries change or die. Order the human re-verification queue by observed decay rate and by how often an entry is shown, so limited dialling hours go where numbers actually go stale. Crisis-tier entries keep their fixed, human-set schedule regardless. The ordering is a proposal to a human, never an automatic unpublish.

## Operator decisions this addendum does not make
- A second failure domain inside South Africa for hosting, if a provider offers one (§12.2).
- A second named technical maintainer and a named clinical advisor — the biggest single point of failure in the project, and not something code can fix.
- Whether a pre-sort miss rate measured by RS2 is acceptable, and what changes if it is not.

## Reporting
Every block writes a ledger entry in the L-format, with a `GUARD:` line where RT applies, and updates `SESSION_STATE.md`. The final honesty report gains a resilience section with three parts: the ratchet count; load results labelled as CI hardware; and the red-team recall per category with counts and the clinician's realism note.
