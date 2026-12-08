# Crisis and security: status (8 Dec 2026) — WORKING (deletion + privacy combined unit, gate-7 fixes done; pre-gate running)
**Nothing pushed since 1 Dec** (push only after a clean gate). All work is committed locally on wip/delete-keeps-ticket (c602b11).
**Operator answers of 8 Dec ("Accept all four") are applied:**
1. Admin close of an unreachable request: never while it is held or after contact; an urgent one only after its alert and backup rounds; minimum wait `adminCloseMinWaitMinutes` (1440, CLINICIAN-UNSIGNED) in config/triage.v0.json; the typed reason is stored encrypted; a held admin is refused. Alloy: adminWaitsForAlerts, contactedNeverClosedByAdmin (12 UNSAT / 5 SAT, PASS).
2. Delete screen: honest lines, marked COPY-UNREVIEWED/LAWYER/CLINICIAN (config/copy-overrides.v0.json: deleteKeepsHelp, deleteHeadline, deleteButton "Delete my data", privacyDeleteSub, yourRights). **Screens: these copy keys changed; the S2 delete row now reads the `privacyDeleteSub` seam.**
3. Urgent lists paged 50, total always shown (expert queue and admin list).
4. Privacy branch merged into the deletion branch (00d1853), one gate.
**Gate-7 findings fixed:** all 16 blockers and the majors; minors incl. #55 (a failed queue read no longer hides an expert's own claimed tickets) and #45 (the paging line states the real order). Cancel/purge race closed in both orders (`purge_started_at`, migration 0046); purge is one statement per pass.
**Pre-gate (operator rule, 91–100):** coverage on changed lines 99.0% statements / 96.4% branches (2 race-only branches in triage.ts closeUnreachable fallback, 1 view-action line). Stryker on the changed lines: running now (518 mutants). Then private-store (78.3%) and grootman (89.4%) need raising to ≥91, then the full gate 7 re-run.
**Open, listed (not fixed):** close buttons shown before first contact (server refuses); sign-in does not refuse an account marked for purge; moderator sign-in flake in long combined e2e runs (likely sign-in rate limit); mobile-safari e2e not run in this container.
**Next after this unit:** the backend systems-design audit requested by the supervisor (8 Dec) → docs/design/backend-audit-2026-12-08.md; report before any big rework.
**Other units unchanged:** staff refusal logging (wip/staff-deny-default) pre-gate not run; L323 waits for macOS WebKit CI; L324/L326 proofs held; L399, L379, L385, L382, L322 not gated.
