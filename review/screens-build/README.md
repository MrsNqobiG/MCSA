# Screens-topic review of the Gemini replies (gemini/screens-build, 19 Dec 2026)

What is here:
- `dispositions.md`: every one of the 684 files in the Gemini replies and what happened to it. 234 are in this branch, reviewed and fixed. 334 were dropped. 6 overwrites of tracked files were rejected, so the git version stays. 102 Crisis-topic and 8 CI-topic files were not taken.
- `review-group-A.md` … `review-group-H.md`: one report per review group. Each gives the reason, file by file, and the operator items for that area. Two values in group G that look like registration numbers (both invented by Gemini) are redacted.

## Read the reports with these corrections (they were written before the integration run)
- **"e2e NOT RUN" is out of date.** On 19 Dec every rewritten spec ran on chromium against the production build (`npm run build` + preview, CI env, Postgres 16), together with `early-tap`, `a11y`, `scan-steps`, the plans spec and the goals/grootman/journal regressions: **360 passed, 0 failed**.
- `tests/e2e/targets.ts` now lists the 93 new routes that take no id, so `a11y`, `early-tap` and `scan-steps` sweep them. Routes that take an id are covered only by their own specs.
- Group C §4 asked for `/posts/[id]` to pass `ref` to ReportSheet. Group B did this (`kind:'post', ref: post.id`).
- Group B §4 and the dead-code audit: `EVENT_RSVP_KEY` (better-man-more.js) and the `DEMO_POSTS` export (posts-rally-wins.js) were removed. So was a `Goal` type re-export in `src/lib/plans-client.ts`.
- Group D §4 "index oddity" (`src/routes/settings/+page.svelte`): false alarm. Nothing tracked is missing (`git status` is clean for tracked files).
- Group E BM-10: BM-09 (`/better-man/plans/[id]`) now links to `/better-man/plans/done?plan=<id>`.

## STOP item for the operator (§12.5)
Batches 23–28 replace the LOCKED four-stores-plus-one design with six stores and new roles, and rewrite `/api/checkin` without its consent gate, triage or dedupe. Group G found that batches 17–19 already assume the same six-store roles. **All of it is rejected.** The existing stores, migrations and `/api/checkin` are unchanged on this branch. Every file that carries the design is listed in `dispositions.md` as not taken or dropped.

## How the 612 tracker counts these screens
`config/screens-612.v0.json` sets a status by hand only for a screen that has a route AND a spec of its own that passed in the run above. Each row's evidence names both. "works" is set only where the behaviour itself is tested (BM-30). Screens covered only by the a11y/early-tap sweep are not set by hand (bookings, ask-expert, partners, webinars, events, milestones, directory/[id]). They keep the generator's own "unchecked" label.
