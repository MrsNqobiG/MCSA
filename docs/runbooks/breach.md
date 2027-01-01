# Breach evidence pack and the s22 clock — operator checklist (DRAFT for operator review)

*Resilience addendum v1.1, AD6. Drafted by the build on 23 Sep 2026. Sourced to `MCSA_Data-Lifecycle.docx` ("Breach response & accountability": an Information Officer registered with the Regulator; breach-notification procedures under POPIA s22 via the eServices portal; operator agreements with any processor; a Personal Information Impact Assessment; a one-page incident runbook rehearsed before it is needed). **This is a reasoned engineering reading, not legal advice.** The system prepares and times; **a person decides whether a breach occurred and a person notifies.** No deadline is invented here: s22 says "as soon as reasonably possible" — the clock shows elapsed time, nothing more.*

## What the system does on its own

When `audit_chain_broken` fires, or `decrypt_volume` fires (a burst, or the human-set ceiling), or — when AD3 exists — a containment action is taken, the monitor opens an **evidence pack** (`monitor.evidence_packs`): the trigger, that detector's alerts over the preceding 24 hours, the affected record ids (for a chain break, the first broken `audit.log` row id — the id, never the row), the containment actions taken (none today), and `opened_at` — the clock. `/api/health` shows how many packs are open and how long the oldest has waited (`monitor.oldestOpenPackSeconds`).

It never: decides that a breach occurred, notifies anyone, hides or deletes anything, or changes a threshold.

## What you do — in this order

1. **Look at the pack.** `SELECT * FROM monitor.evidence_packs WHERE status = 'open'` (owner or monitor credential). Note the clock.
2. **Contain, by hand, only if needed.** Rotate the affected credential (`docs/HANDOVER.md` §5). Do not touch the audit log; its append-only triggers and chain are the evidence.
3. **Establish the facts.** For a chain break: which row, when, which credential could have done it (`monitor.audit_events` shows actor hashes and times around it). For a decryption burst: which actor hash, how many, over what window, with what justification pattern (`justification_clustering` alerts). Write the timeline down — times, not guesses.
4. **Decide: breach or not.** Under POPIA s22 the question is whether there are **reasonable grounds to believe** that personal information was accessed or acquired by an unauthorised person. That is less than proof: "we can't show that anything was opened" is not a no. When you can't tell, treat it as possible, and ask the lawyer the same day. ⟦LAWYER to confirm: the Act's own text was not opened by the build⟧ If yes:
   - notify the **Information Regulator** through the eServices portal (the Information Officer does this — the person named in your registration);
   - notify the **affected data subjects** in a way that lets them protect themselves, as soon as reasonably possible; no evidence pack says who they are. `affected_record_ids` never names a man: after a broken audit chain it holds the number of one line of the audit log, and nothing else (for a leaked key there is no pack: see "If an encryption key leaked" below). **After `decrypt_volume` that list is always empty: the app does not work out who was read.** Who is affected has to be worked out by a person. See `docs/legal/s22-breach-notice-template.md`, "Whose information may be affected" (the clinical store is the most protected; a chain break alone does not mean clinical content was read — say what is known and what is not).
   A planned change of encryption key also fires `decrypt_volume`, once for each run of the tool. Match every run to the audit log (`field.reseal_started`: who, why) before you write "no breach" (`docs/runbooks/field-key-rotation.md`). **A real burst can hide behind it.** While a run's pack is open a real burst opens a pack of its own, but a second burst does not while the first burst's pack is open. So read every `decrypt_volume` row in `monitor.alerts` from 24 hours before the pack's `opened_at` until now, and look at `decryptionsInWindow`, `mostByOneActor` and `hardCeilingHit` in each, apart from the rows that have `keyRotationRuns`: each of those is one run of the tool and holds no other figure.
5. **Record the decision** on the pack: `UPDATE monitor.evidence_packs SET status = 'assessed', decision = '<breach | no breach — reason>', decided_by = '<initials>', decided_at = now() WHERE id = …`. The database refuses an assessment without a person and a decision.
6. **The ratchet.** Open a ledger entry: what happened, and a `GUARD:` line naming the test, audit or detector that catches it next time. The incident (`monitor.incidents`) stays open until that guard exists.
7. **Rehearse this before it is needed** — `docs/runbooks/game-day.md`, scenario 5, is the tabletop.

## If an encryption key leaked

Nothing in the app notices this, so **no pack and no clock will be there**. The time you found the leak is the start. ⟦LAWYER: drafted by the build, unread⟧

1. Write down when and how it was found, who may have the key, and which key id it is, in a private record. **Not in the ledger or anywhere in the repository: it is public.**
2. Follow "If a key leaked" in `docs/runbooks/field-key-rotation.md`. A new key does not close what was already copied, or old backups, **or the questions men sent to professionals and the answers in the live database**: those can't be sealed again and stay under the leaked key. Tell the lawyer that too (`docs/quality/signoff/lawyer-lost-words.md`, row 7).
3. Ask who could have had both the key and a copy of the database or of a backup. It can almost never be shown whether anything was read, so do not wait for proof: if somebody could have had both, treat it as possible and ask the lawyer the same day. Then decide as in step 4 above, and write the decision, who took it and when in the same private record.
4. **Who is affected.** No list of affected people exists. Count everybody who had a value sealed under that key at any time from the leak until now, also if it has since been moved to a new key, and everybody in any backup made while the key was in use: men, men who have left since, and staff (second factor, alert subscription, alert phone, registration number). If a copy of the database went too, what is not encrypted in it was readable as well. Ask the lawyer who must be told, and how someone who has left can be reached.
5. The ledger gets the outcome and the `GUARD:` line only.

## During any incident — three rules (folded 19 Dec 2026, L714, from Gemini batch 28's draft runbook; each sourced or marked)

- **Help stays open.** Do not take `/help`, the crisis card or the crisis endpoints down, and do not throttle them, while you contain anything else: "no limiter, outage or error may ever stand between a man and the numbers" (CLAUDE.md §4, "fail-open on the crisis path").
- **Scope by store.** Say which store a finding touches (operational, clinical, analytics, audit, channel): the stores are separate so that "A breach of one is not a breach of all, and the audit log never contains health data" (`MCSA_Data-Lifecycle.docx`, the single most important control). Do not assume one store's breach reached another; establish it (step 3).
- **A notice to members says nothing private on a lock screen.** Any alert that points a man to a breach notice names no health, crisis or breach detail where a shared phone shows it (`docs/security/lock-screen-matrix.md`, "nothing private on the lock screen"). Today nothing reaches a lock screen at all: no sender exists (§12.3).

Gemini's draft also said: copy the whole audit log to write-once storage before any repair ⟦NEEDS-SOURCE: no project document names a write-once copy step; breach.md step 2 says only "Do not touch the audit log"⟧; and drain queued crisis items first when writes resume ⟦NEEDS-SOURCE: no offline-queue priority rule found in Data-Lifecycle⟧. Neither is a step here until a source or the operator says so.

## What is not in place (say so if asked)

- No named Information Officer, no PIA, no operator agreements, no penetration test — the organisational list in the honesty report §6.
- AD3 containment is not built: no account is ever paused automatically.
- Notification wording for data subjects does not exist and is a lawyer + clinician item (a frightened man reading it is the audience).
