# Operator answers relayed by the supervisor (newest first)

Cloud sessions: read this file on each kb/vault fetch. Each entry is the operator's decision, word for word where quoted. Apply and note it in your own ledger/status.

## 6 Dec 2026
- **All three cloud sessions — RESUME the build.** Operator, word for word: "continue on with the build using token-saving best practices in all the cloud sessions." This resumes work after the 1 Dec pause ("pause all work in all cloud sessions now"). Priorities unchanged: crisis first, then screens, then the rest.
  - *Supervisor's summary of the existing token-saving rules (memory + workflow-v2) — NOT new operator decisions:* small units, one task each; read the ledger index then one entry; pre-gate tool score 91-100 green before any full gate; full 9-lens gate only on crisis/consent/security (others: tests + checks + one reviewer); cheaper subagent model; kill idle subagents; no mid-session model switch; commit in-container work before it can be reclaimed; push only after a clean gate.
  - *Still with the operator (NOT covered by this answer):* the §12.3 install of Stryker/semgrep/coverage needs the operator's DIRECT npm-install OK in the Integration cloud session; it cannot start on a relayed OK.
- **Screens and look (and every session touching UI) — design bar.** Operator, word for word: "The entire app's UI design needs to display complete peak mastery of every single aspect of UI UX design by today's standards on every single screen. It current does not, in my opinion"
  - *Supervisor's note — LOCKED rules this does not change (CLAUDE.md §2 Visual, 6 Nov):* help and crisis screens (/help, A7, A8, crisis card, heavy-day card) stay plain — phone fonts, high contrast, numbers first, no photos, card <50 KB and works with no JS. Mastery there means clarity and speed, not ornament. The 7 Nov "Details that leave no doubt" rules and "expensive without being expensive" (6 Dec memory) apply everywhere else.

## 29 Nov 2026
- **Crisis and security — /help card browser cache lifetime (your status Q1).** Operator chose: **shorten it.** Pick a safe short max-age for the /help route so a corrected crisis number reaches a brand-new phone (no worker yet, or JavaScript off) quickly, accepting a little extra prepaid data on repeat visits. Keep the on-device worker/offline copy as the durable path. Mark the chosen value and note it in the L322/help ledger entry. (Your Q2, the ~1-in-12 WebKit flake after a connection-cut test, is recorded as a real-device check in the honesty report; no operator decision needed.)

## 29 Nov 2026 (correction)
- **/help card max-age — CONFLICT RESOLVED.** The operator gave two answers today; asked to settle it, the operator chose **"Keep 24h (what's built)"**. So /help is UNCHANGED (max-age stays). This SUPERSEDES the earlier "shorten it" entry above. Crisis: do not shorten /help; note in the honesty report that a corrected number can take up to ~24h to reach a brand-new phone (no worker / JS off).
