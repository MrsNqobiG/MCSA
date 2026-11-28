# MCSA efficiency plan: rolls out at the start of the next round (operator approved 26 Nov 2026: "yes roll out 1-4")

Goal: fewer tokens and less time per unit, with quality unchanged or higher. The full 9-lens quality gate stays on EVERY unit.

## 1. Pre-gate self-check (before every full gate)
Before asking for the 9-lens gate, the session:
- shows its new or changed tests RED on the code before the fix (paste the failing line);
- runs one `ponytail-review` pass on the diff, plus `sharp-edges` on crisis, consent, audit, store or auth diffs, and fixes what they find;
- rereads its own ledger claims against the diff: no "nothing relaxed" or "all green" without the command output that proves it.
Then the full gate. Purpose: the gate passes first time. Re-gates (L320, L630, A5, lock guard this week) cost about 6 weekly points each.

## 2. Smaller units
One behaviour change per unit, with its tests. Split anything that touches two concerns (e.g. a fix plus a refactor, or two screens). Gate cost grows with diff size.

## 3. Fresh sessions with a one-page handoff
Each continuing workstream starts a FRESH session from a one-page handoff (max ~60 lines): branch and tip; what's done (with evidence paths); open items in order; open operator decisions; known flakes; where to look (file paths, ledger IDs). No re-reading whole ledgers or long transcripts.

## 4. Three sessions instead of six
| Workstream | Owns | Replaces |
|---|---|---|
| Crisis and security | crisis path, expert/staff security, rights/s24, offline queue (O4–O9) | Session A, post-demo A (WS6) |
| Screens and look | all member and staff screens, website look, consent UI, A5, L630, Better Man | redesign, screens (C), session B |
| Integration and CI | merges onto build/evidence, pushes, CI triage, evidence pack | evidence |
One lock holder at a time; full suites only in CI.

## Next round's queue: PRIORITY 0 (privacy defect already on showcase and evidence)
- **/goals renders decrypted shared-goal words into HTML that the service worker caches, and log-out doesn't clear those caches** (session B's 25 Nov gate on L433–L434, 33 findings). This breaks the device-storage policy (logout wipes all caches; nothing clinical beyond the encrypted queue). Owner: Screens and look, test first, before any other screen work. Also wire wipeAllPrivate into wipeDevice (the L630 line). Integration: flag build/evidence as carrying this defect until fixed.

## Next round's queue (from CI run 45895776517, 26 Nov)
1. **Crisis and security:** sw-proxy-errors.spec.ts fails 21× in Firefox only (lines 45, 55, 64, 83, 96, 107, 116). The service worker's handling of proxy errors (L164) must work in every browser. Top priority.
2. **Crisis and security:** the full gates on L321, L374 (and its 23 fixes) and L376 (s24 purge); the review findings (queued help request dropped on consent_required; flush left:0; deletion batch).
3. **Screens and look:** the L709 RE-gate (first gate BLOCKED; fixed in 275c0fe; the operator hasn't answered re-grant in S2 vs A2 only); the #160/E-126 saveOrQueue swallowing a 4xx on a live send (a refused withdrawal shows no error); recovery-feed.spec.ts:107 (all 4 browsers, timeout); text-spacing.spec.ts:19 (all 4 browsers); theme-switch.spec.ts:11 (WebKit and mobile Safari); A5 and L630 open items; the lock guard re-gate.
4. **Integration and CI:** the bc82a6f reseed fix result; depaudit (qs via typed-rest-client: runtime or dev-only?); scorecard.

## Not changed
Locked rules, stop points, test-first on Tier-1, the full quality gate, the usage watch.
