# Session B handoff → "Screens and look" workstream (28 Nov 2026)

## Branch
- `build/showcase` tip **d6dd66f** (L434), clean. DONE BUILDING for the evidence pack = d6dd66f (`mcsa-sB-status.txt`).
- WIP, not on showcase: `wip/b-pro-home` **5c9214c** (L435 pro home, untested, not gated).
- Worktree: `MCSA-v2/.claude/worktrees/post-demo-b-16af3e`. Ledger range L400–L434 in `BUILD_LEDGER.md`.

## Done, with evidence (details in the ledger, not repeated here)
- L430–L431 `/journal`, `/goals` (encrypted on the phone, offline). L432 `/admin` home. L433 grootman (migration **0045**, `/grootman`, `/grootman/[id]`, share from `/goals`). L434 `GET /api/staff/summary`.
- Local run 20 Nov 22:45: unit 53/53, audits 25/25, Chromium e2e 81/82. Evidence regression at 66b532b: none of my specs in its failure list (`EVIDENCE.md` on `build/evidence`); `identity-seams.test.ts` (L428) fails there because the redesign removed the A14 label. Routed to redesign.

## BLOCKER first: the quality gate on L433+L434 said BLOCK (25 Nov)
- 33 findings, 23 blocking, light gate (3 of 9 lenses). Full list: `side-session-notes/local_1a997169…/session-B-gate-L433-L434-25Nov.txt`. Fix plan in order: `session-B-notes.md`, section "25 Nov — quality gate".
- Worst, a privacy defect already on showcase and evidence:
  - `/goals` server-renders decrypted share words and his handle into HTML that the service worker keeps (KEPT_PAGE).
  - Log-out keeps caches, so the next man on a shared phone could read them offline.
  - Fix: no personal data in the `/goals` load; serve shares from a no-store `/api` GET after mount.
- Also blocking:
  - Withdrawal only works when the goal still exists on this phone: list every share with Stop sharing.
  - Default share must be **"ticks only"** (operator 19 Oct, `OPERATOR_DECISIONS_2026-10-19.md:459`).
  - The grootman's one-line suggestion must be "checked like any message" (same file, :410): lexicon pre-sort, a report control, and an audit event.
  - Untrue copy "never carry a crisis alone" / "You check in" on `/grootman` and its showcase card.
- Re-gate after fixing. Pro home reads `staffSummary`, so land it only after the summary fixes (#9, #10, #17, #18, #27, #28, #29).

## Open items, priority order
1. Gate fixes above, then re-gate L433–L434.
2. **Log-out wipe missing:** `wipeAllPrivate()` is not in `MockupApp.svelte` wipeDevice (session C's file; asked 25 Nov). Both pages promise it.
3. Pro home `/expert/home`: rebase `wip/b-pro-home` after the fixes. It sits under `/expert/` because `/expert/+page.svelte` is session A's (L313 live banner); no claim controls, links to `/expert`.
4. **E5 session thread.** Operator, 25 Nov: "PRO MAY ASK PERMISSION TO CONTACT". Ask-first and booking-scoped: the thread opens only if he allows (`dm.ts` `staff_never_initiates` stays). Needs a migration (0046+; check every branch). Session A's #44 care thread (0044) is the crisis thread, not this.
5. Restyles: `/moderate` (for session C; keep `act()`, input names, button words, role=status, `article.item`); `/expert` is presentation-only (session A's conditions in `mcsa-sA-status.txt`). Use the look kit once `look.css` is on the base. Look reference: https://6b017415fdc7377d67a0e665--mcsa-preview-655.netlify.app/
6. Journal/goals/grootman e2e: in-browser co-sign/stop steps never ran locally (locator fixed, un-run); confirm in CI.
7. Offline O1, O2, O3, O7, O8: `mcsa-offline-lessons-2026-11-21.md`.
8. Ending a mentorship should delete its shares (roster job). Also one shared "experts waiting" count for `/verify`, `/admin` and `staffSummary`.
9. `/admin` lacks the "Check an evidence file" row (`/admin/security/verify`, L370 on `build/post-demo-security`).

## Operator decisions pending
- Record in `operator/`, where the gate couldn't find them in writing:
  - 11 Nov: "Yes, build all incl. grootman"; goal sharing "Build it (opt-in only)".
  - 20 Nov: the on-call button opens /help.
- Show a declined expert his decline reason? (not built)
- Board answers from 20 Nov (relayed): A17 Saved private, A5 feeling pending clinician, mood colour opt-in. Session C builds these.

## Key files
- `src/lib/server/grootman.ts`, `db/migrations/0045_grootman.sql`, `config/grootman.v0.json`
- `src/lib/server/staff-summary.ts`, `src/lib/private-store.js`, `src/routes/{goals,journal,grootman,admin}/`, `src/routes/api/staff/summary/`
- Tests: `tests/tier1/{grootman,staff-summary}.test.ts`, `tests/e2e/{grootman,goals,journal}.spec.ts`
- In-phone staff seam agreed with the redesign session: `session-B-notes.md`, and `mcsa-sB-status.txt` (21 Nov).

## Suggested skills
- `quality-gate`: re-gate L433–L434 after the fixes.
- `mattpocock-skills:tdd`: RED first on the Tier-1 fixes.
- `engineering-principles`: pre-gate self-check.
- `mattpocock-skills:codebase-design`: the shared count helpers.
- `frontend-design`: the restyles.
- `superpowers:verification-before-completion`

## Rules that bit this session
- Bash strips backslashes in heredocs and `node -e`: write scripts to files.
- Heavy runs only under `mcsa-heavy.lock`; commit as MrsNqobiG, no co-author lines.
- Weekly usage cap and the 2-point warning: `memory/usage-cap-watch.md`.
