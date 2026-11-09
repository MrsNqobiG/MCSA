# Before real users — the go-live gate checklist

**What this is:** the full list of what must be true before MCSA opens to **real people creating real accounts**, with who closes each gate and where it stands today (9 Nov 2026). It is drawn from CLAUDE.md (§2 LOCKED items, §5 POPIA, §12 stops, the Appendix) and the honesty report — nothing here is invented.

**The one principle:** real users will disclose real crisis and real health data (POPIA *special personal information*). Everything below protects a real man and your legal position. The gates in **Group A are non-negotiable** — the app must not take real crisis traffic until they are closed, because an unverified number or an unanswered alert can get someone hurt. A gate Claude can build is marked **[code]**; a gate only a person can close is marked **[person]** with the role.

Legend: ✅ done · ⚠️ partial · ❌ not started.

---

## Group A — crisis safety (non-negotiable; LOCKED)

| # | Gate | Who closes it | Status |
|---|---|---|---|
| A1 | **Crisis numbers verified by a person** — dial the voice lines, check police/ambulance against official sources (§12.4). Sheet: `docs/runbooks/crisis-number-dial-sheet.md`. | **[person]** operator (dials) | ❌ no line dialled yet |
| A2 | **A real on-call expert roster** — at least one real, verified responder who will receive and claim a Tier-1 alert. Today the roster is demo data, so a real alert reaches **no one**. | **[person]** operator / ops | ❌ demo only |
| A3 | **GBV Command Centre number sourced** — ⟦NEEDS-SOURCE⟧; not in `crisis-lines.json`. Obtain from an official source, then dial (A1). | **[person]** operator | ❌ missing |
| A4 | **Open crisis-path defects fixed** — the light gate's open blockers that bite under real traffic: a proxy error deleting a kept help request (`MockupApp.svelte`), an HTTP error reaching the man instead of the cached card (`service-worker.ts`), the expert ticket timing out into the help card (`expert/+page`), and the queue cut at 50 with no paging. | **[code]** (class A) | ❌ open |

> Group A is the product's core promise. Until A1–A4 are all ✅, real crisis users must not be onboarded. This is your own §12.4 standard, not an added hurdle.

## Group B — clinical sign-off (today all ⟦CLINICIAN-UNSIGNED⟧)

| # | Gate | Who closes it | Status |
|---|---|---|---|
| B1 | Distress **lexicon** (`config/lexicon.v1.json`) signed. | **[person]** clinician (+ GBV-sector reviewer) | ❌ |
| B2 | **Triage thresholds** (Axis A severity ladder), check-in scale, "Not okay" routing, the 600 s claim lease. | **[person]** clinician | ❌ |
| B3 | **GBV** demo threads + own-behaviour handling (`config/gbv.v0.json`). | **[person]** clinician + GBV-sector reviewer | ❌ |

> Sign-off tool for the build side: `tools/sign-clinical.mjs --check` shows each file's state; the app refuses a production start (`CLINICAL_RULES_MODE`) until every rule set is signed.

## Group C — legal / POPIA (lawyer + operator)

| # | Gate | Who closes it | Status |
|---|---|---|---|
| C1 | **Lawful basis** for processing (SC0), incl. special personal information (health/crisis) — s11/s26/s27. | **[person]** lawyer | ❌ open |
| C2 | **Consent wording** + **retention durations** (crisis / DM / clinical) signed; changing wording changes the stored wording hash. | **[person]** lawyer (+ clinician for retention) | ❌ durations OPEN |
| C3 | **Information Officer** registered with the Information Regulator (s22/s56). | **[person]** operator | ❌ |
| C4 | **Breach-notification** process live (Regulator eServices). Runbook exists: `docs/runbooks/breach.md`. | **[person]** operator | ⚠️ runbook only |
| C5 | **PIA** (privacy impact assessment) completed. | **[person]** operator / lawyer | ❌ |
| C6 | **Operator (processor) agreements** with any third party touching data. | **[person]** operator / lawyer | ❌ |
| C7 | **Cross-border** (s72) resolved for wherever it is hosted. | **[person]** lawyer | ❌ on the list |
| C8 | **Minors' lawful basis** — `AGE_POLICY=18_PLUS` is set; widening to 16–17 needs counsel. | **[person]** lawyer | ✅ (18+) / ❌ to widen |

## Group D — security

| # | Gate | Who closes it | Status |
|---|---|---|---|
| D1 | **Penetration test** of the live system. | **[person]** external | ❌ |
| D2 | **Dependency audit** pass (`npm audit`-equivalent) before launch. | **[code]** | ⚠️ run at hardening |
| D3 | Secrets in a real secret store, not laptop `.env`; credentials per store. | **[code]** | ⚠️ built; needs real host |

## Group E — hosting & operations

| # | Gate | Who closes it | Status |
|---|---|---|---|
| E1 | **A real persistent host** (not the laptop + tunnel). AWS free is blocked (Paid-upgrade gate); Oracle Cloud Always Free or Fly.io (paid, SA region) are the options. | **[person]** operator decides + **[code]** builds | ❌ parked |
| E2 | **Retention config** values set (today "retention policy pending sign-off" in the privacy centre) — follows C2. | **[code]** after C2 | ❌ |
| E3 | **Real monitoring / on-call ops** (roster, alerting) for live use. | **[person]** operator / ops | ❌ |

---

## Already built (so the gate is about sign-off, not code)

- ✅ Database schema and the **six separated stores** with DB-level role isolation (migrations `0001`–…, `scripts/audit/store-isolation.mjs`).
- ✅ **Consent capture / withdrawal** mechanism and consent records.
- ✅ **Append-only hash-chained audit log** with tamper detection.
- ✅ The **crisis card** (offline, ≤50 KB, cache-first) and the help path.
- ✅ Pseudonymous sign-in + recovery; rate limits; field-level clinical encryption.

**The shortest safe path to real users:** close **A1** (you dial the numbers — start today), **A2** (one real responder on call), then **C1/C2** with the lawyer. A1 + A2 are what stop a real man being harmed; C1/C2 are what keep you lawful. The rest can follow in parallel. Nothing here needs more code from Claude before you can start A1, A2 and the lawyer/clinician conversations.
