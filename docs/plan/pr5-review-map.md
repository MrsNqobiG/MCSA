# PR 5: what to review, riskiest first (23 Dec 2026)

**Limits of this page.** Counts are against `gemini/screens-build` after its commit `6bb8825` was merged in: about 640 files, 30,000 lines added, 9,900 removed. No mutation, coverage or Semgrep result exists for F17 to F49. The size totals fail (see 6).

| # | Area | Read first | What could go wrong |
|---|---|---|---|
| 1 | His data and rights | `src/lib/server/rights.ts`, `src/routes/api/me/delete/+server.ts`, `src/lib/server/goodbye.ts`, migrations 0079 and 0080 | Something left out of his download or deletion; the reference that finds a lost delete answer |
| 2 | Private messages | `src/lib/server/dm*`, `src/lib/server/talk*`, `src/lib/message-store.ts`, migrations 0073 to 0075 | A man learns he was blocked; a message goes twice or as the wrong man |
| 3 | What stays on the phone | `src/lib/private-store.js`, `private-wipe.js`, `log-out*`, `post-store.ts`, `week-store.js`, `src/service-worker.ts` | One man sees another's words on a shared phone |
| 4 | Consent-linked features | `src/lib/server/receipts.ts`, `checkin-today.ts`, private-theme crews, `week-store.js` | A health fact used without his yes |
| 5 | Moderator decisions | `src/lib/server/reports.ts`, `notices.ts`, `src/routes/moderate/`, migration 0064 | A removal without a reason he can read; abuse and distress mixed |
| 6 | Size | `.size-limit.cjs`, `docs/plan/size-proposal.md` | First visit passes; the totals do not |
| 7 | Crews, huddles, challenges | `src/lib/server/crew*`, `challenges*`, migrations 0066 to 0070 | A crew's numbers leaving the crew |
| 8 | Bookings and the brother's fund | `src/lib/server/booking*`, `fund*`, migrations 0072, 0076 | Staff totals that point to one man |
| 9 | Posts, wins, shoutouts, profile | `src/lib/server/posts.ts`, migrations 0060 to 0063, 0077, 0078 | Another man's post edited; a deleted post still shown |
| 10 | Pages with no server part | `src/routes/better-man/`, `welcome/`, `settings/` | Look, wording, access |

**Where it meets the Crisis queue (PRs 21, 26, 27, 24, 28).** The files both sides change are `src/hooks.server.ts`, `src/service-worker.ts`, `src/lib/server/rights.ts`, `src/lib/server/doors.ts`, `src/routes/api/me/+server.ts`, `src/routes/expert/`, `src/routes/admin/+page.svelte`, `src/lib/mockup-runtime/wire.js`, `src/lib/mockup/Phone.svelte`, `tools/convert-mockup.mjs`, `config/copy-overrides.v0.json`, the ledger, the grants list and four test files.

**Must hold when `main` comes in.** In `me/delete/+server.ts`: our GET, `ref`, `as`, the goodbye ticket and `too_late` stay; the `as` check runs before the passphrase check; the passphrase check runs before the deletion.
