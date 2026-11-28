# WS6 security: handoff to the "Crisis and security" workstream (28 Nov 2026)

Written by WS6 (session A) under workflow v2 (`C:\Users\nqobi\Projects\mcsa-workflow-v2.md`). This file points to the records; it does not copy them. Records: `BUILD_LEDGER.md` L350–L376 on the branch; status lines prefixed `WS6:` in `C:\Users\nqobi\Projects\mcsa-sA-status.txt`; the operator's answers in `operator/OPERATOR_ANSWERS_2026-11-08.md` (last entry, 26 Nov).

## Branch and tips
- Branch `build/post-demo-security`, worktree `.claude/worktrees/post-demo-security`, tip `0ec9418`. The tree is clean and nothing is pushed.
- **Mergeable tip: `dcec050`** (L350–L373, regression FINAL GREEN on d7d820b; L371–L373 are test-only).
- **NOT FOR MERGE until their full gates are clean:** `683fca4` L374, `89d4d95` L375, `cf776fe` L376, `0ec9418` (a ledger fix). The Evidence session has been told to stop at dcec050.
- Test DB `mcsa_sa6_test`, port 4173. Heavy runs only under `Projects/mcsa-heavy.lock`, with a unique token label that does not start with "session A".

## Done, with evidence (the ledger IDs hold the RED/GREEN detail)
- L350–L370: access log, chain check, decryption guard, S1–S6, the /help CSP, one-at-a-time reveal, migrations 0035–0039, evidence checker page. Full regression GREEN on d7d820b (audits 24/24, Tier-1 632, Chromium 278).
- L371–L373: Tier-1 tests made merge-proof and clock-proof. `decryptMonitor({ at })`. lockdown.spec claims by id over a seeded backlog (RED reproduced the CI timeout).
- L374: the /admin role gate in `hooks.server.ts`. Full gate = BLOCK, 23 findings (`scratchpad\l374-gate.txt`, local to session A).
- L375: fixes for those findings (`src/lib/server/admin-gate.ts` gateResponse/normalisePath; `tests/unit/admin-handlers.test.ts`). A one-reviewer PRE-CHECK only (17 fixed, 6 partly, 3 new defects fixed); not a gate. Unit 15/15. E2E 69/70 on the code BEFORE the pre-check's 3 fixes; the 1 failure was a closed browser context in a11y staff.
- L376: the s24 sweep purges and audits each account on its own (`src/lib/server/rights.ts`; `tests/tier1/purge-atomic.test.ts`, RED from a real trigger failure). 16/16.

## Open, in priority order
1. **Full quality gates (args `full: true`) on L374, L375, L376**, then fix what they find. Also owed: the L375 e2e rerun on the final code (`admin-gate.spec.ts` + `a11y.spec.ts`; the queued run never got the lock).
2. **Staff-area deny-by-default** (operator: "Yes, all staff areas") for /verify, /expert, /moderate, /review. Session A's constraints for /expert are in the shared notes `WS6-security-session-A-handover.md`:
   - a pending expert's GET keeps its 303 to `/?screen=pro3`;
   - their POSTs stay 403;
   - /expert/stream may get 403;
   - a verified expert without MFA keeps the 303 to /mfa/enrol.
   Tell Session A before merging.
3. **The refusal page in the website look, 5 languages** (operator, 26 Nov): wording through the i18n files, ⟦UNREVIEWED⟧ / ⟦NEEDS-SOURCE⟧ rules; coordinate the look with the redesign session.
4. **An audit event for refused staff attempts** (operator: "Yes, audit event"): when, which route, a staff or pseudonymous reference only, no content; ⟦LAWYER⟧ s19/s22.
5. L375 gaps the pre-check left PARTLY:
   - an e2e for an unenrolled admin getting the hook's raw 303;
   - a test that the hook sets `lookupFailed`;
   - the refusal page in the a11y TARGETS sweep.
6. Human task: a 320 px TalkBack real-device check of the refusal page.

## Operator decisions pending (no code until answered)
- F2: a manual lockdown is still allowed with fewer than 2 admins, so it could never end.
- F4: a held expert can keep a NEWLY claimed, unread ticket for the lease. Refusing it changes the L352 rule that a hold stops reading only.
- SvelteKit 3.0 upgrade for the form-redirect advisory (§12.3 stop).
- The lockdown ceiling value (the auditor's).

## Key files
- Gate: `src/hooks.server.ts`, `src/lib/server/admin-gate.ts`, `src/lib/server/authz.ts`.
- Guard and lockdown: `src/lib/server/decrypt-guard.ts`, `src/lib/server/security/*`.
- Deletion and chain: `src/lib/server/rights.ts`, `db/migrations/0035–0039`.
- Docs: `docs/security/ws6-asvs-map.md`.
- Scanners: `C:\Users\nqobi\tools\security\` (gitleaks, osv-scanner, semgrep; notes `SECURITY-SCANNERS-installed-11Nov.md`).

## Suggested skills
- `mattpocock-skills:tdd` for RED-first units; `engineering-principles` before each unit (cross-store and concurrency).
- The `quality-gate` workflow with `full: true` before commit.
- `differential-review` for read-only security passes.
- Lessons from this workstream:
  - Python/JS heredocs turned `\b` into backspace bytes three times. Grep for `\x08` after any scripted edit.
  - Never edit src while a queued e2e build is pending.
