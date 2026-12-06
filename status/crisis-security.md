# Crisis and security: status (6 Dec 2026, cloud session, resumed on the operator's "go")
**FOUNDATIONS LEFT (my lane, in the operator's 6 Dec order; nothing gated clean yet):**
1. Deletion + ticket close (L381-L402, wip/delete-keeps-ticket, local): Stryker rerun on changed code in progress (first 69.5%); coverage after the install; then FULL gate. Must merge AFTER Screens' wip/privacy-wipe-together.
2. Staff refusal logging + staff deny-by-default (L374-L401, wip/staff-deny-default): pre-gate scores, then FULL gate (last one cut by the spend cap; its 71 findings fixed).
3. Help card worker fixes (L323/L326/L328/L396, wip/l326-gate-fixes): L326 proof held; L323 proof NOT clean (WebKit "no connection" test); then FULL gate.
4. Queued help ask + unsaved-refusal line (L324/L397, wip/ff-sw-proxy): proof held; FULL gate.
5. Sign-in fault never blocks help (L399, wip/ticket-lookup-glitch): FULL gate.
6. Never gated yet: L379 check-in helpUrl (wip/checkin-helpurl), L385 crisis handleError (wip/crisis-handle-error), L382 O6 queue alert (wip/o6-queue-alert-3), L322 expert queue (wip/l322-final, proof held).
7. Deploy: ADDRESS_HEADER=CF-Connecting-IP on the Render service (confirmed from Render's guide).
**Gated clean:** nothing yet. Proofs that held: L326 help card (f14cf17, 5 engines, 35 checks), L324 queued-help (e008996).
**Gates cut by the spend cap (1 Dec):** staff unit full gate (71 findings, all fixed in L401, wip/staff-deny-default 7268a0b, local+pushed 1 Dec); deletion/close full gate (4 of 9 lenses, 33 findings) — fixed in L402 on wip/delete-keeps-ticket, LOCAL commits a6c2336..5f3bacb (not pushed: push only after a clean gate).
**Operator answered today (recorded word for word, built in L402):** kept tickets at deletion = only his own help requests; admin closes unreachable requests with a typed reason (new /admin/tickets); every urgent request shown, newest first; delete-screen line built + marked COPY-UNREVIEWED/LAWYER/CLINICIAN.
**L402 checks:** audits 24/24, vitest 711; mutation-check 22/22; Alloy 10 UNSAT/5 SAT; Chromium admin-gate/ticket-close/privacy-checkin/staff-authz pass; axe on /admin/tickets clean.
**Pre-gate score (new rule):** Stryker on L402's changed code = 69.5% (triage.ts 82.9%, rights.ts 46.2%): UNDER 91, tests being added. Coverage: the operator typed in THIS session (6 Dec): "I approve the coverage-tool install in the Integration and CI session" — for Integration to act on. Semgrep not in this container.
**Tips:** delete-keeps-ticket 5f3bacb (local; origin cc17986) · ff-sw-proxy e008996 · ticket-lookup-glitch 7531054 · l326-gate-fixes be008dc · staff-deny-default 7268a0b.
**Blocks me:** coverage tool; L323 proof NOT clean: WebKit/mobile-safari fail the "no kept card, NO connection" and "cut line then signal back" tests (green run and M1/M3), investigating. MERGE ORDER: delete-keeps-ticket must follow Screens' wip/privacy-wipe-together.
**Hosting moved to Render:** the per-address refusal bound needs ADDRESS_HEADER=CF-Connecting-IP on the Render service (confirmed from Render's own guide, quoted on wip/staff-deny-default 754bd4d, local); OFF until set. **Waiting on the operator:** coverage install; clinician/lawyer lists in HONESTY_REPORT.
