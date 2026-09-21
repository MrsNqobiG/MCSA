# Roster optimisation — simulation report

**Everything in this report is synthetic.** The experts, the arrival pattern, the response times and the outage windows are invented inputs (`config/roster-sim.v0.json`, which states its own provenance). The outage windows are **not** a load-shedding schedule; none was fabricated or fetched. These figures are properties of that invented input. **They say nothing about a real service.**

Input `config/roster-sim.v0.json` sha256 `c640d8d3bd48e4e2…` · seed `20260922` · Tier-1 timeout 120 s read from `config/triage.v0.json` (clinician-unsigned) · synthetic backup delay 300 s. Reproduce: `node tools/roster-sim.mjs` — deterministic, byte-identical on every run; every figure below is computed or simulated by that command, none is estimated.

**This is not machine learning, and it is a heuristic.** Greedy marginal-gain assignment followed by a move local search. It carries no optimality guarantee. No model reads user content, and no model output affects any decision about a person. The output is a *proposal* (`docs/demo/roster-proposed.json`, status "PROPOSED — not loaded"): nothing in the app reads it, and the tool opens no database connection.

## The problem

- **Objective:** minimise the expected time-to-human for a Tier-1 broadcast — arrival-weighted over the 168 hour-slots of a week. Nothing behavioural (engagement, retention, time-in-app) is measured or optimised.
- **Model of a slot:** first-to-claim, so the wait is the minimum of the on-call experts' (exponential, synthetic) response times, counting only experts who speak the man's language. No compatible expert on call, or no claim inside the 120 s timeout → time-to-human = 120 s + 300 s backup delay.
- **Constraints:** availability windows; outage windows (an expert in an affected province is off for those hours); per-expert weekly hour cap; a mandatory backup per slot who is not a primary there, within a separate backup-hours cap. One session at a time per expert (45 min) is enforced **in the simulation only** — the optimiser's objective ignores busy experts, which is one reason simulated figures are worse than computed ones.
- **Supply vs demand:** 8 synthetic experts with 152 primary hours a week between them, for 168 slots. The week cannot be fully covered by any roster.
- **Baseline:** naive chronological round-robin — one primary per slot, next expert in rotation who is available and under his cap.

## Computed objective (expected seconds to a human, per Tier-1 broadcast)

| Roster | Expected time-to-human | Slots with nobody on call | Worst slot |
|---|---|---|---|
| Naive round-robin | 243.7 s | 27 of 168 | Sat 17:00 — 420.0 s |
| Optimised (heuristic) | 221.0 s | 47 of 168 | Tue 00:00 — 420.0 s |
| Lower bound (relaxed: hour caps ignored, everyone available is on call) | 130.6 s | 0 of 168 | — |

- Optimised vs naive: **22.7 s lower** (243.7 → 221.0).
- **Gap to the lower bound: 90.4 s.** The bound is loose — it lets every expert work every available hour (324 expert-hours against a real cap of 152) — so the gap overstates how far the heuristic is from the true optimum, by an amount this tool cannot state. No exact solver was run.
- Solver effort: 152 greedy assignments, 8 improving local-search moves.
- **The worst case did not improve.** Both rosters leave slots at the full 420 s, because 152 capped hours cannot cover 168 slots. The optimised roster in fact leaves **more** slots bare than naive (47 vs 27): it doubles up on busy hours instead. An arrival-weighted objective spends hours where arrivals are, and leaves quiet hours bare. Whether a quiet-hour man should wait longer so that a busy-hour man waits less is **not an engineering decision** — it is listed for the operator and clinician.

## Simulated on identical seeded arrivals

52 synthetic weeks, 1909 synthetic Tier-1 arrivals, the same arrivals and the same per-expert response draws replayed against each roster.

| Roster | n | Mean | Median | 95th pct | Max | Fell to backup | …because nobody compatible was on call | …because all compatible were busy |
|---|---|---|---|---|---|---|---|---|
| Naive round-robin | 1909 | 263.9 s | 420.0 s | 420.0 s | 420.0 s | 1129 of 1909 | 978 of 1909 | 76 of 1909 |
| Optimised (heuristic) | 1909 | 240.5 s | 420.0 s | 420.0 s | 420.0 s | 1018 of 1909 | 851 of 1909 | 80 of 1909 |
| Relaxed (not a feasible roster) | 1909 | 142.4 s | 39.5 s | 420.0 s | 420.0 s | 547 of 1909 | 382 of 1909 | 73 of 1909 |

Mean time-to-human by the man's language:

| Language | Naive | Optimised |
|---|---|---|
| English | 131.9 s (n = 537) | 148.4 s (n = 537) |
| isiZulu | 278.7 s (n = 582) | 229.1 s (n = 582) |
| isiXhosa | 310.3 s (n = 388) | 282.1 s (n = 388) |
| Setswana | 381.2 s (n = 196) | 331.9 s (n = 196) |
| Afrikaans | 367.5 s (n = 206) | 347.9 s (n = 206) |

**The optimised roster is worse for English.** The objective weights languages by their share of synthetic arrivals and pays for the gain elsewhere with hours that previously served those men. The overall mean improves; theirs does not. This is reported, not tuned away.

## Binding constraints (optimised roster)

- **Hour caps fully used:** 8 of 8 experts (S1, S2, S3, S4, S5, S6, S7, S8).
- **Availability:** 0 of 168 slots have no available expert under any roster.
- **Language cover no roster could provide** (slots with no available speaker): English 0 of 168 · isiZulu 28 of 168 · isiXhosa 87 of 168 · Setswana 95 of 168 · Afrikaans 83 of 168.
- **Outage windows:** GP Tue 18:00–22:00 removes S2 · KZN Fri 20:00–23:00 removes S3, S8 · WC Sat 2:00–5:00 removes S5.
- **Mandatory backup:** unfilled in 50 of 168 slots (naive: 54 of 168). The backup rule cannot be met across the week with this synthetic pool; the proposal marks those slots `"backup": null` rather than hiding them.
- **Province spread** is *reported, not enforced*: 94 of 121 covered slots have every primary in one province (naive: 141 of 141), so one outage there empties the slot. Only 103 of 168 slots have experts from two provinces available at all, which is why it is not a hard constraint here.

## Where the optimised roster does worse than naive

In **61 of 168 slots** the optimised roster's expected wait is longer than the naive one's — it took hours away from them. The largest, by arrival-weighted cost:

| Slot | Synthetic arrivals / hour | Naive | Optimised |
|---|---|---|---|
| Tue 00:00 | 0.216 | 204.0 s | 420.0 s |
| Wed 00:00 | 0.216 | 204.0 s | 420.0 s |
| Mon 03:00 | 0.189 | 204.0 s | 420.0 s |
| Tue 03:00 | 0.189 | 204.0 s | 420.0 s |
| Sun 11:00 | 0.176 | 205.6 s | 420.0 s |
| Sun 04:00 | 0.156 | 204.0 s | 420.0 s |
| Sun 08:00 | 0.156 | 205.6 s | 420.0 s |
| Sun 09:00 | 0.156 | 205.6 s | 420.0 s |

## Limits

- Synthetic input throughout; exponential response times and Poisson arrivals are modelling conveniences, not observations.
- Heuristic solver; the only optimality statement is the (loose) gap above.
- The objective treats "a human who speaks his language" as the finish line. A claim by an expert who does not share his language is counted as not reaching him — a deliberately strict assumption, unreviewed by a clinician.
- Backup experts are assumed always reachable after the synthetic 300 s delay, and never busy.
- The real on-call roster is demo-configured (CLAUDE.md Appendix #11). Using anything like this for a real roster needs real availability, measured arrivals, and an operations owner — and the fairness question above answered by people, not by this tool.
