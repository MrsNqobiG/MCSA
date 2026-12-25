# PR 5: what to review, riskiest first (23 Dec 2026)

**Limits of this page.** Compared with `gemini/screens-build` at `14e7343` (which holds `main` at `1d0dfd2`): 644 files, 30,180 lines added, 10,051 removed. A third of the added lines are tests. Mutation, coverage and Semgrep have not been run for F17 to F51. The size check passes since F52: the phone saves only Home and the no-signal pages (`docs/plan/size-proposal.md`).

| # | Area | Read these | What a mistake would do to a man |
|---|---|---|---|
| 1 | **Crisis** | `src/hooks.server.ts` (new timed jobs), `src/lib/MockupApp.svelte` (log-out and delete while he waits for a person), `src/service-worker.ts`, `src/lib/look/HeavyOffer.svelte`, `src/lib/server/one-post.ts` (`retryPresort`), `src/routes/+error.svelte` | The help numbers are covered or missing; his request for a person is dropped and he is not told; heavy words in a post never reach a reviewer |
| 2 | **Consent** | `src/lib/MockupApp.svelte` (`pushConsent`), `src/lib/server/receipts.ts`, `src/lib/server/checkin-today.ts`, `src/lib/week-store.js`, `src/routes/crews/` (private themes) | His feelings are used or kept after he took his yes back; a receipt shows words he did not agree to |
| 3 | **Data stores and roles** | migrations 0060 to 0081, `docs/audit/U4-db-grants.md`, `src/lib/server/rights.ts`, `src/lib/server/goodbye.ts` | His download leaves something out; something of his stays after deletion; health facts land outside the clinical store |
| 4 | **Sign-in, sessions and his phone** | `src/routes/api/me/delete/+server.ts`, `src/lib/leave-check.ts`, `src/lib/LeavePanel.svelte`, `src/lib/log-out*`, `src/lib/private-store.js`, `src/lib/private-wipe.js`, `src/routes/signin/next/+server.ts`, `src/lib/server/my-sessions.ts` | Another man on a shared phone reads his words, or deletes his account; he is told he is out when he is not |
| 5 | **Messages** | `src/lib/server/dm.ts`, `talk.ts`, `mutes.ts`, `src/lib/message-store.ts`, `src/routes/messages/`, migrations 0073 to 0075 | He learns he was blocked or muted; a man he blocked still reaches him; a message is sent twice or as someone else |
| 6 | **Grootman** | `src/lib/server/plan-backers.ts`, `src/routes/cosign/`, `src/routes/grootman/[id]/cosign/` | A mentor sees something clinical. The grootman role itself is not built: only the co-sign parts exist |
| 7 | **Moderation** | `src/lib/server/reports.ts`, `notices.ts`, `src/routes/moderate/`, `src/routes/appeals/`, migration 0064 | His post is removed with no reason he can read; the same moderator judges his appeal; a distress message is treated as rule-breaking |
| 8 | **Money** | `src/lib/server/brothers-fund.ts`, `src/routes/admin/fund/`, `src/lib/server/booking-followups.ts`, `src/lib/server/man-power.ts`, migrations 0068, 0072, 0076 | A brother learns he was named for help he did not ask for; a small staff total points to one man; Man Power reads as money. No payment exists in this build |
| 9 | Crews, huddles, challenges | `src/lib/server/crews.ts`, `crew-huddles.ts`, `challenges.ts`, migrations 0066 to 0071 | A crew's private facts leave the crew |
| 10 | Posts, wins, shoutouts, profile | `src/lib/server/posts.ts`, `one-post.ts`, `walls.ts`, `shoutouts.ts`, `profile-details.ts`, migrations 0060 to 0063, 0077, 0078 | A deleted post still shows; another man's post is changed |
| 11 | Pages with no server part | `src/routes/better-man/`, `welcome/`, `settings/` | Look, wording and access only |

**Rules that must hold in `me/delete/+server.ts`.** Who is signed in is checked before the passphrase, and the passphrase before anything is planned. Cancelling needs only the session.

**Can part of it land first?** No split is proposed. The features share `MockupApp.svelte`, `rights.ts`, `private-store.js` and one line of migrations, so a cut would be new, untested work. Reviewing row by row is safer.
