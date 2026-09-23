# Game day — a monthly drill (DRAFT for operator review)

*Resilience addendum v1, GD3. Drafted by the build on 23 Sep 2026; an operator process, not code. Nothing in this runbook has been run. Times, names and contact routes are placeholders until the operator fills them in.*

**Purpose.** Stress that happens often is what makes a system stronger. Once a month, on a day you choose in advance, break one thing on purpose with a real person watching, and write down what the man on the other end would have experienced.

**Ground rule.** Every drill is measured against one question: *could a man still reach the numbers, and did any Tier-1 ticket go unanswered without the fallback firing?* Everything else is secondary.

## Before the day

- [ ] Pick the scenario (one per month; rotate through the list below).
- [ ] Name the observer (you or the second maintainer, when there is one) and the on-call person who will be "unavailable".
- [ ] Confirm the monitoring report from the most recent CI run is green (`docs/demo/monitoring-report.md`) — a drill on a broken baseline teaches nothing.
- [ ] Open a ledger entry in advance: `## Lxx · Game day <date> — <scenario>` with the pass condition written first.

## Scenarios (rotate)

1. **Load-shedding window.** Server process stopped for a scheduled 2-hour window *and* the primary on-call person marked unavailable. Observer, on a real low-end Android that has opened the app once before: open the app from the home screen; reach the numbers; note the seconds. Then raise a synthetic Tier-1 ticket the moment the server returns: confirm the fallback fires within the configured timeout (currently 120 s, `config/triage.v0.json`, clinician-unsigned) when nobody claims.
2. **Database unreachable.** Point the server at a dead database port. Observer: the help card loads; posting fails *loudly* (the app says so and still offers the numbers); the monitor's alerts show what it should.
3. **Audit store unwritable.** Revoke the audit role's INSERT for ten minutes. Confirm `audit_write_failures` fires on the next tick and that tickets are still created (LF1).
4. **Roster empty.** Mark every on-call row inactive. Confirm `roster_empty` pages within one tick and a Tier-1 ticket falls back.
5. **s22 breach-notification path (tabletop).** No system change. Walk the notification route on paper: who decides, who writes to the Information Regulator through eServices, what the affected men are told and how, within what time. Time the walk. Record every step that needed a fact nobody had to hand.

## During

- Keep a timestamped log: what was broken, when; what each observer saw, when; when each alert fired (from `monitor.alerts`); when the fallback fired.
- Do not fix anything mid-drill unless a real man is at risk. A drill that is rescued proves nothing.

## After (same day)

- [ ] Restore everything; confirm the next CI run is green.
- [ ] Close the ledger entry: what failed, what was slower than expected, and **a `GUARD:` line for every failure** — the test, audit or detector that would have caught it next time (the ratchet, CLAUDE.md §6). "None possible" needs a reason and your initials.
- [ ] Update `docs/submission/HONESTY_REPORT.md`'s resilience section with the counts.

## Not covered by any drill

The phone's own dialler, the network operator, and whether a real crisis line answers — those are dialled by a person under §12.4, never simulated.
