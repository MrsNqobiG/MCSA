# MCSA workflow v2: audit and operating manual (28 Nov 2026)

Replaces the "how we work" parts of mcsa-efficiency-plan.md (its next-round queue still stands). Locked rules, stop points and the full quality gate are unchanged.

## 1. Audit findings (measured 28 Nov)

| Area | Finding | Cost |
|---|---|---|
| Laptop | Intel Core 5 210H, 8 cores / 12 threads; **7.8 GB RAM, 1.3 GB free**; 187 GB disk free; Postgres 16 running | RAM is the hard limit; CPU and disk are fine |
| RAM users | Claude app 1.2 GB (13 processes), ChatGPT apps 0.4 GB, Defender 0.26 GB, WhatsApp/Teams 0.2 GB | ~0.6 GB recoverable by closing other apps |
| Sessions | 6 builder sessions with **2,450–4,120 messages each**; the supervisor at 61% context | every turn re-carries a huge history |
| Always-loaded text | **CLAUDE.md is 33 KB (~8,000 tokens)** in every turn of every session | the largest fixed token cost |
| Ledger | **~700 KB**, grepped or read by every session | repeated reading |
| Gates | a full gate is ~6 weekly points; most units needed 2–3 runs | the largest variable token cost |
| Worktrees | 14 (5–6 stale: hosted-oct20, showcase, tmp-preview-ui, unruffled-spence, wonderful-sinoussi, aws) | disk only; clutter |
| Lock | 5 incidents (2 races, 3 orphans), long queues | time and risk |
| Supervision | usage checks every 5 min for hours | steady waste |

## 2. The lock: still needed, but only for three things
Why it existed: RAM (Chromium plus a dev server), a shared test DB, and timing-sensitive latency tests.
- **Shared DB:** solved, since each session now has its own test DB (mcsa_sa1_test, mcsa_sa6_test, mcsa_sc_test). Postgres handles concurrent connections fine.
- **Full browser suites:** solved, since they run in CI (GitHub) and later on Oracle.
- **Remaining need:** local **Chromium/Playwright runs, production builds, and latency specs** only. These still compete for 1.3 GB of free RAM and CPU timing.

**Decision:** unit, Tier-1 and audit runs on a session's own DB need **no lock**. The lock covers only local Chromium, build or latency runs, using the exact-token helper (with the L644 fix after its gate). This removes most lock waits.

## 3. Workstreams: three fresh sessions
| Workstream | Owns |
|---|---|
| Crisis and security | crisis path, offline queue (O4–O9), expert/staff security, rights/s24, CI-only crisis failures |
| Screens and look | every member and staff screen, website look, consent UI, A5, L630, Better Man, Firesides |
| Integration and CI | merges onto build/evidence, pushes, CI triage, evidence pack |

Each starts **fresh** from a one-page handoff (Matt Pocock `handoff` skill format, max ~60 lines), not from a 3,000-message history. The supervisor also hands off to a fresh session.

## 4. The unit loop (every unit)
1. **Plan:** the design recipe (signature, purpose, examples incl. refusal/failure), then `grilling` on the plan, then the `engineering-principles` check.
2. **RED:** tests at the agreed seams (`tdd`), shown failing on the old code.
3. **Build:** the smallest change (ponytail).
4. **Mechanical checks (zero tokens):** audits, types, unit/Tier-1 on its own DB; Chromium only under the lock, or in CI.
5. **Pre-gate self-check:** `ponytail-review`, plus `sharp-edges` on crisis/consent/audit/store/auth; ledger claims re-read against the diff.
6. **Full 9-lens quality gate**, once. A BLOCK → fix → re-gate. Never record "clean" on a blocked gate.
7. **Ledger + GUARD**, commit, then the one-page handoff stays current.

## 5. Move checking from reviewers to tools (biggest token saving)
Reviewers judge; scripts verify (Missing Semester). Proposed, each a §12.3 approval:
- **Stryker** (mutation testing for JS/TS): proves tests can fail, automatically, replacing the gate's most common finding.
- **fast-check** (property-based testing): offline queue states, triage tiers, consent states.
- **Custom semgrep rules** for MCSA's own invariants: no limiter on /api/crisis; no raw HTML; consent read before any special-data write; no help gated by consent.
- **mattpocock/skills** plugin (official marketplace): handoff, grilling, tdd, diagnosing-bugs, retro, writing-for-agents.
- **repomix** (already adopted, unused): one packed file of a unit's context for the gate, instead of each reviewer re-reading files.

## 6. Fixed costs to cut
- **Slim CLAUDE.md** to ~8 KB of rules plus pointers (`writing-for-agents`), with every LOCKED line kept word for word and the history moved to a linked file. Saves ~6,000 tokens per turn per session. Needs the operator's approval of the exact diff.
- **Ledger index:** one line per entry (id, date, title, status, branch). Sessions read the index, then one entry.
- **Supervisor:** usage checks only within 5 points of a cap; no routine check-ins.
- **A `retro` after each round:** the next waste found and removed.

## 7. Laptop (operator's own choices)
- Close ChatGPT, WhatsApp and Teams while building (~0.6 GB).
- Archive the stale worktrees listed above (disk tidy; ui-refresh stays; never touched).
- Oracle Always Free ARM (24 GB) for local browser runs and long sessions, once the account exists (a §12.2 approval for the machine).
- A Defender exclusion for the project folder would cut CPU during installs and builds, but it weakens a security control. Your decision; not recommended unless builds are CPU-bound.

## 7b. Live progress board
https://claude.ai/artifact/UuBQhDpkWxiqkCDmiU6UdV ("MCSA Build Live"). The supervisor updates it on every workstream report via ArtifactData: `data/board/workstreams/<crisis|screens|integration>` (done, total, status, current, updated), `data/board/feed/eNNN` (at, who, text), and `data/board/overall/build` (pct, basis).

## 8. Limits, said plainly
Zero waste and zero defects can't be guaranteed. This removes the measured waste, and the gate plus CI remain the proof of quality.
