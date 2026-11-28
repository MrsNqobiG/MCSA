# Supervisor handoff, 28 Nov 2026 ~14:25 UTC

**Role:** coordinate the three MCSA workstreams for the operator: relay operator decisions WORD FOR WORD (never invent one), route failures to their owner, keep the live board current, watch usage. Don't build.

**Read first:** `C:\Users\nqobi\Projects\mcsa-workflow-v2.md` (operating manual), `C:\Users\nqobi\Projects\mcsa-efficiency-plan.md` (queue incl. Priority 0), memory files in `~/.claude/projects/C--Users-nqobi-Projects-MCSA-v2/memory/`.

## Workstreams (all fresh 28 Nov; report to the supervisor by SendMessage)
| Name | Session id | Now |
|---|---|---|
| Crisis and security | local_098071b6-d428-4b3b-972a-a648d97bbbb5 | FF1 Firefox sw-proxy fix on wip/ff-sw-proxy 9b7d870 (gate running); queued-help 'ask' unit (unit-green 19/19), browser test next, operator said "Take him to help"; then L322, L374–L376 gates, staff deny-by-default, O6/O3/O9; plus two showcase faults (decrypt-guard via L432 admin page; alert-outbox test isolation). It owes a list of which earlier Firefox offline claims are unproven (worker may have stayed online since L130); pass it to Integration. |
| Screens and look | local_52ab3a5c-13d3-4c2d-99ba-38ee076b2387 | P0 /goals privacy fix L436 on wip/goals-privacy 4ed83b4 (gate running); L630 wipe incl. deletion keeping crisis card + app shell; L709 closed (operator: re-grant in privacy centre); then CI failures (text-spacing, theme-switch, recovery-feed), A5, lock guard L644, #160, session B's 33 findings, pro home, E5, D1/D3, A17 |
| Integration and CI | local_ba1adaf2-d4c9-4daf-9a35-66704358f1d5 | build/evidence: L901 + L901a slim CLAUDE.md (meaning-checked, PASSED), L902 Stryker-changed, L903 semgrep rules, L904 CI screen captures (evidence pack only) committed locally; running full gates on L902–L904, then ONE push |

## Operator decisions today (word for word)
- "sign out keeps crisis card"; "options 1 & 2"; "yes go ahead" (slim CLAUDE.md)
- Staff areas: "Yes, all staff areas"; refusal page "Website look, 5 languages"; refused attempts "Yes, audit event" (26 Nov)
- Queued help refused at flush: "Take him to help"
- Feelings re-grant: "Privacy centre"
- Banner reload: "Top of queue"; full quality gate on EVERY unit (non-negotiable; a BLOCK is never recorded as clean)
- Open: F2, F4, SvelteKit 3.0 (§12.3), lockdown ceiling; Oracle account (operator creating; machine needs §12.2 OK); photos from the new website in Best mode

## Tools in place
- Live board: https://claude.ai/artifact/UuBQhDpkWxiqkCDmiU6UdV. Update with ArtifactData on every report: `data/board/workstreams/<crisis|screens|integration>` (done/total/status/current/updated, pin if_version), feed `data/board/feed/sup-HHMM` (workstreams also write the board, so use the sup- prefix and always pin to the version you read), `data/board/overall/build`.
- Live app: `.claude/launch.json` configs live-screens (5180), live-showcase (5181, running now), live-crisis (5182) via `C:\Users\nqobi\Projects\mcsa-live\live-dev.mjs`; one at a time (RAM ~0.8 GB free). The operator wants to watch the real app and code, NOT screenshots.
- Live code: terminal tab "live code" running `C:\Users\nqobi\Projects\mcsa-live\live-code.sh`.
- Skills: mattpocock-skills plugin, `engineering-principles` (user-level).
- Usage: no cap set by the operator right now; a safety warn at 90% weekly. Warn 2 points before any cap the operator sets.

## Old sessions
Archived: WS6 (f5d31bbf), evidence (5aa51e47). Still open: screens 941eec07 (operator archives from the sidebar), redesign 0d483086, session B c7dd96be and Session A 678861c1. Archiving those could delete the worktrees distracted-volhard and post-demo-b that Screens and look uses; archive only after their work is merged.

## Added at stand-down (~14:40 UTC)
- Sent to Crisis and security after this handoff was written: (a) a small unit to add mutation-run modules for the crisis-route imports alert-outbox, flood, crisis-consent and queued-by, coordinated with Integration; (b) the two pre-existing showcase faults (decrypt-guard via the L432 admin page; alert-outbox Tier-1 not owning its data).
- Sent to Screens and look: deletion must keep the offline crisis card and app shell (check the L630 deletion path, test first).
- L901 + L901a: meaning check PASSED (independent review; 6 fixes applied in 9032388). Cleared to push with L902–L904 once their FULL re-gates are clean.
- The live preview server "live-showcase" (port 5181) and the "live code" terminal tab are still running from the old supervisor; keep them, or stop them with preview_stop / stop_terminal_tab.
