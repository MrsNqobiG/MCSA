# Crisis and security: status (6 Dec 2026, cloud session, resumed on the operator's "go")
**Gated clean:** nothing yet. Proofs that held: L326 help card (f14cf17, 5 engines, 35 checks), L324 queued-help (e008996).
**Gates cut by the spend cap (1 Dec):** staff unit full gate (71 findings, all fixed in L401, wip/staff-deny-default 7268a0b, local+pushed 1 Dec); deletion/close full gate (4 of 9 lenses, 33 findings) — fixed in L402 on wip/delete-keeps-ticket, LOCAL commits a6c2336..5f3bacb (not pushed: push only after a clean gate).
**Operator answered today (recorded word for word, built in L402):** kept tickets at deletion = only his own help requests; admin closes unreachable requests with a typed reason (new /admin/tickets); every urgent request shown, newest first; delete-screen line built + marked COPY-UNREVIEWED/LAWYER/CLINICIAN.
**L402 checks:** audits 24/24, vitest 711; mutation-check 22/22; Alloy 10 UNSAT/5 SAT; Chromium admin-gate/ticket-close/privacy-checkin/staff-authz pass; axe on /admin/tickets clean.
**Pre-gate score (new rule):** Stryker on L402's changed code RUNNING now; coverage CANNOT be measured until @vitest/coverage-v8 is installed (Integration, on the operator's OK); semgrep not in this container.
**Tips:** delete-keeps-ticket 5f3bacb (local; origin cc17986) · ff-sw-proxy e008996 · ticket-lookup-glitch 7531054 · l326-gate-fixes be008dc · staff-deny-default 7268a0b.
**Blocks me:** coverage tool; L323 proof not yet clean (WebKit flake, reruns cut by restarts). MERGE ORDER: delete-keeps-ticket must follow Screens' wip/privacy-wipe-together.
**Waiting on the operator:** ADDRESS_HEADER=Fly-Client-IP in fly.toml (per-address refusal bound is OFF until then); coverage install; clinician/lawyer lists in HONESTY_REPORT.
