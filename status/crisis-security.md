# Crisis and security: 16 Dec 2026 (cloud session) — L402 gate 8 = BLOCK; fixes written, pre-gate running
Operator, 15 Dec (relayed): "finish all remaining crisis path work... with a love progress tracker to show me how far you you", then "i meant the cloud session". Live tracker (operator's artifact; counts only gated-clean units as done): https://claude.ai/artifact/FZVF4RYrK1dxfGZiCPqfA9 — today 0 of 16 done.
- **L402 gate 8 result (15 Dec): BLOCK.** 90 findings (22 blocker, 40 major, 28 minor), 55 asks, 1 refuted. Journal: `audits/gates/l402-gate8-2026-12-15.md` and `.json`. Not recorded as clean anywhere.
- **Fixes (16 Dec, uncommitted until the pre-gate is green):** anonymous copy counts as sent only on the server's yes, and is retried; deletion request is one transaction; cancel after the purge mark is answered plainly; kept care thread readable by the claiming expert (posts refused); unassessed requests counted and named on the expert page; legacy unassessed requests adopted by the sweep; an expert's claims handed back and his on-call switch turned off when he asks for deletion; the account row goes only after a settle time (10 min, config); per-account purge failure counted; staff export lists staff work records and no longer says "everything"; Keep and delete wording corrected; goals page shows a grootman who is deleting; log-out re-checks for a new help request before sign-out; random anonymous reference; indexes (0049, 0050); test-database guard and CI no-skip guard for vitest; each e2e worker has its own moderator (TOTP flake); 4 STPA rows (UCA-33..36).
- **Checks so far:** unit + Tier 1: 168 files, 1710 passed; audits 25/25; type ratchet unchanged (196, any 18); Alloy, gen-alloy, STPA trace (34), clinician sheet, mutation-check --check: PASS. Chromium e2e: running. Still to run: semgrep, coverage, Stryker, then a fresh full gate.
- **Decisions I took where reviewers listed an operator ask (to confirm):** expert may read a kept thread; expert's claims go back at his deletion request; anonymous copy retried until the server says yes; legacy unassessed adopted by the sweep; unassessed shown as its own count; on-call off at a deletion request; vitest refuses a non-test database.
- **Open operator asks from gate 8 (not decided by me):** (a) may an admin close an urgent request as not reachable when no alert was ever delivered to a person; (b) log-out waits are 26 s / 89 s against the approved 19 s / 62 s; (c) the professional spec's 6-year record rule against deleting a man's closed help requests 30 days after he asks; (d) when a grootman cancels his deletion, do his men's shares become visible to him again (as built) or stay hidden until shared again.
- Commit author: the operator chose "MrsNqobiG" in this session when asked (see status/operator-answers.md, 15 Dec); the nqobile-arch relay is not applied in this lane.
- Order after L402: staff-deny-default, then the November chain rebased onto the current build branch, then L327/L328 and the rest.

## 8 Dec handover (superseded by the lines above where they differ)
# Crisis and security: HANDOVER (8 Dec 2026, evening) — PAUSED by the operator; nothing restarts without the operator's word
Operator, 8 Dec, word for word (relayed by the supervisor): "pause all the builds and prepare for gemini to take over until tomorrow". This lane has stopped. No new gate or build was started after that message.

## Branches (repo checkout used: a separate worktree; tips below are the truth)
| Branch | Tip | Pushed? | Gated? |
|---|---|---|---|
| `wip/delete-keeps-ticket` (the L402 unit: deletion + privacy, includes `wip/privacy-wipe-together`) | `03d4d84` | pushed as WIP 8 Dec (user's yes) | **NOT gated.** Gate 7 re-run was BLOCK; all its findings are now fixed or answered; gate 8 not run |
| `wip/privacy-wipe-together` | `322dfc2` | pushed as WIP 8 Dec; all of it is inside `wip/delete-keeps-ticket` | not gated on its own (merged into the L402 unit) |
| `wip/staff-deny-default` (staff refusal logging) | `e588c28` | pushed as WIP 8 Dec | NOT gated; pre-gate not run |
| other `wip/*` of this lane (checkin-helpurl, crisis-handle-error, ff-sw-proxy, l322-final, l324-copy, l326-gate-fixes, l328-sw-fallback, o6-queue-alert-3, ticket-lookup-glitch) | — | already on origin, nothing unpushed | as in "Earlier" below |

**Push:** the user said yes (8 Dec, "Push as WIP"): all three branches are on origin at the tips above, **as ungated WIP for the handover only**. Never merge any of them into a build branch: none is gated.

## Done since gate 7 (all on `wip/delete-keeps-ticket`, not gated)
- All 57 gate-7 re-run findings: fixed in code/tests/docs, or answered by the operator (8 Dec "Accept all four"; #18 "Alert, then closable"). Journal saved: `audits/gates/l402-gate7-rerun-2026-12-08.md` (+ `.json`, the full findings and asks).
- Built: cancel ("Keep my account" in Privacy until the purge starts); sign-in, recovery and new clinical writes refused once the purge starts; a help request made during deletion goes anonymously; kept ticket's care lines lose his id; shares withdrawn at deletion request (one withdrawal record); unassessed requests are URGENT everywhere (`src/lib/server/urgent.js`) — **more on-call alerts than before**; expert Close only after first contact; s23 export groups refused staff attempts by route/method/day; raised_by index is migration **0048** (0046 mine; 0047 is Screens').
- Gate 8 pre-gate: coverage on changed lines 100% statements / 97.6% branches (only miss `rowCount ?? 0` on a DELETE); semgrep 10/10 rule tests, 0 findings; audits 25/25; type ratchet unchanged (196, any 18); Alloy (12 properties), STPA trace, gen-alloy --check, clinician sheet all PASS; Stryker part A (triage, alert outbox, urgent, expert page) **100% (67/67)**; Stryker part B (rights, grootman, auth, identity, /api/me, goals): **92.94% (79/85)** — auth 100, goals route 100, grootman 96.3, rights 85.7, /api/me 60, identity 50 (small denominators). 6 survivors, not yet killed (paused): grootman.ts:195 (withdrawAllShares' advisory lock: needs a concurrency test), grootman.ts:198 (consent wording upsert: needs a fresh-wording test), identity.ts:157 (recovery query emptied: recovery-of-purging test must assert the refusal comes from this query), rights.ts:218 (failed-step name 'clinical_final' not asserted), api/me/+server.ts:41,44 (`acc?.` on a missing account row: test /api/me for a session whose account row is gone). Run took 65 min; config and runner in the session scratchpad (not kept).

## Exact next step (when the operator restarts this lane)
1. Kill Stryker B's 6 survivors listed above (whole-run score already 92.94 ≥ 91, but per-file identity/me/rights are lower), or prove them equivalent and list them.
2. Append the ledger entry for gate 8 (≤5 lines, GUARD lines incl. #13 "GUARD: none possible in e2e today — the path is not reachable in the UI; unit-level guard", the admin-gate TOTP flake, the pre-existing onboarding/staff-refusal test fixes).
3. Run the full quality gate (gate 8) on the L402 unit; push `wip/delete-keeps-ticket` only if clean; Integration merges.
4. Then: the opt-in unit (anonymised research data; wording from the operator or a lawyer); then the five-area audit + psychology pass on help/A7/A8/crisis card/delete/expert/staff (ranked, merged with Integration's N1–N6/S1–S5, to the supervisor before big rework); CLINICAL_FIELD_KEY rotation (now this lane's).

## Open asks
- Operator: the relay says "sign-in says the account is being deleted" and "Cancel deletion on sign-in". Built today: refused like a wrong passphrase (the user's own option text); cancel lives in Privacy. Confirm or ask for the change (if wanted: the message shows only after the right passphrase).
- Operator/lawyer/clinician asks from gate 7: see the journal's Asks table. Copy is marked ⟦COPY-UNREVIEWED⟧ / ⟦CLINICIAN⟧ / LAWYER.
- Integration: point me at the DATA_MODE=synthetic sign-up commit to review.

## What Gemini (or any agent) must NOT do on this lane
- No merges into any build branch; none of these branches is gated.
- No crisis-number edits, ever: numbers come only from `docs/extracted/crisis-lines.json` (+ its override file), and are unverified until a human re-dials them (CLAUDE.md §12.4).
- §12 stops: no deploy, no paid/cloud resource, no new dependency, nothing that weakens a [LOCKED] item; no AI/ML on the crisis path; the help path stays fail-open.
- Do not edit BUILD_LEDGER.md except by appending; do not weaken or skip a test to get green.
- Do not change the triage tiers, lexicon or wait values: they are ⟦CLINICIAN-UNSIGNED⟧ config.

## Earlier (gate 7 re-run)
# Crisis and security: status (8 Dec 2026) — GATE 7 RE-RUN BLOCK (deletion + privacy unit); waiting on operator answers
**Nothing pushed since 1 Dec** (push only after a clean gate). All work is committed locally on wip/delete-keeps-ticket (a665eae).
**Operator answers of 8 Dec ("Accept all four") are applied:**
1. Admin close of an unreachable request: never while it is held or after contact; an urgent one only after its alert and backup rounds; minimum wait `adminCloseMinWaitMinutes` (1440, CLINICIAN-UNSIGNED) in config/triage.v0.json; the typed reason is stored encrypted; a held admin is refused. Alloy: adminWaitsForAlerts, contactedNeverClosedByAdmin (12 UNSAT / 5 SAT, PASS).
2. Delete screen: honest lines, marked COPY-UNREVIEWED/LAWYER/CLINICIAN (config/copy-overrides.v0.json: deleteKeepsHelp, deleteHeadline, deleteButton "Delete my data", privacyDeleteSub, yourRights). **Screens: these copy keys changed; the S2 delete row now reads the `privacyDeleteSub` seam.**
3. Urgent lists paged 50, total always shown (expert queue and admin list).
4. Privacy branch merged into the deletion branch (00d1853), one gate.
**Gate-7 findings fixed:** all 16 blockers and the majors; minors incl. #55 (a failed queue read no longer hides an expert's own claimed tickets) and #45 (the paging line states the real order). Cancel/purge race closed in both orders (`purge_started_at`, migration 0046); purge is one statement per pass.
**Pre-gate DONE, all tools ≥91** (semgrep installed here per operator 8 Dec: 10/10 rule tests, 0 findings). **Gate 7 re-run: BLOCK** — 57 findings (17 blocker / 18 major / 22 minor), 36 asks. Main blockers: a help request started during the delete call is cancelled (log-out sends it anonymously); 'No, delete my data' skips a live request; a kept ticket's care-thread lines keep his account id; the delete screen promises a cancel that no screen offers; 'Try once more, then log out' drops a new tap; fallback tickets sort by a stale time; several config/doc notes are false. Asked the operator: sign-in once the purge has started, care-thread lines on a kept ticket, the cancel control, the scope of 'stop sharing'. Clinician/lawyer asks are listed in the gate journal (wf_3eb1973b-835). Not pushed.
**Open, listed (not fixed):** close buttons shown before first contact (server refuses); sign-in does not refuse an account marked for purge; moderator sign-in flake in long combined e2e runs (likely sign-in rate limit); mobile-safari e2e not run in this container.
**Next after this unit:** the backend systems-design audit requested by the supervisor (8 Dec) → docs/design/backend-audit-2026-12-08.md; report before any big rework.
**Other units unchanged:** staff refusal logging (wip/staff-deny-default) pre-gate not run; L323 waits for macOS WebKit CI; L324/L326 proofs held; L399, L379, L385, L382, L322 not gated.
