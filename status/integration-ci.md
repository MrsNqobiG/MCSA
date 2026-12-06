# Integration and CI: status (6 Dec 2026, night)
- **Pushed:** build/evidence bc82a6f..e315bce (operator: "Push now", after re-gate 11). CI run on e315bce pending; triage next (fixing failures only).
- **L909 crisis-card worker:** re-gates 8–11 done. Re-gate 10's 3 majors fixed (L909af no-cache card fetch, L909ag X-MCSA-App marker, L909ah storage-error e2e). Re-gate 11: 1 blocker (a false ledger sentence) corrected and guarded (L909ai); 0 majors.
- **Open minors (recorded in ledger L909ah, L909ai):** kept /help served without the card check; install keeps pages without the marker check; /help has no ETag; marker check is text/html only; STPA rows for the card and marker checks; shell-asset branch lacks a numbers fallback.
- **Asks for the operator (from re-gate 11):** does anything (CDN/edge) sit in front of Fly and pass X-MCSA-App through? How many Fly machines in a rolling deploy? Real-device check: fetch with cache 'no-cache' in a worker on Chrome 55–63 / Safari 11.1.
- **Installed (operator, in session):** @vitest/coverage-v8 5.1.2 (dev); cross-spawn 7.1.2.
- **Merge order (operator 6 Dec, via supervisor):** foundations → mock-up screens → directory → screens → hardening. **Screens paused:** merge foundations units only; wip/screens-combined held.
- **Merges:** none yet — no foundations branch reported gated clean.
- **Queued:** 91% pre-gate wired into CI; loop-isolation guard; Render (Frankfurt) config + HONESTY_REPORT lawyer line. No Render resource created (§12.2).
