# Screens-612 tracker (generated — do not edit; set statuses in config/screens-612.v0.json)

Source: `handoff/docs/claude/MCSA_Screens_List_v1.md` (612 entries). Generator: `tools/screens-612.mjs`. Operator, 12 Dec 2026: "set up the 612 tracker".

**Honest limit:** rows marked "unchecked" were found by a text search for the screen's code in `src/` and `tests/`. A code in a comment is not proof the screen works, and a screen built without naming its code shows as "not found". Only rows "works (checked)" have been checked by a person, a test or the mock-up inventory. To move a row, add it to `config/screens-612.v0.json` with evidence.

## Totals

| Status | Entries |
|---|---|
| works (checked) | 37 |
| partly works | 105 |
| demo only | 263 |
| built per the list on 1 Nov (unchecked since) | 16 |
| named in code and tests (unchecked) | 18 |
| named in code, no test (unchecked) | 26 |
| named in a test only | 10 |
| not found in code | 90 |
| skeleton only: hidden, not built (still to do) | 9 |
| roadmap, not in scope now | 11 |
| removed or merged | 27 |
| **all** | **612** |

## By journey

| Journey | works (checked) | partly works | demo only | built per the list on 1 Nov (unchecked since) | named in code and tests (unchecked) | named in code, no test (unchecked) | named in a test only | not found in code | skeleton only: hidden, not built (still to do) | roadmap, not in scope now | removed or merged |
|---|---|---|---|---|---|---|---|---|---|---|---|
| §1 A man's first visit: install, welcome and onboarding | 4 | 21 | 5 | 2 | 3 | 3 | 5 | 0 | 1 | 0 | 5 |
| §2 Majita: the brotherhood | 7 | 7 | 37 | 1 | 2 | 1 | 0 | 3 | 1 | 0 | 1 |
| §3 Better Man: growth, learning and Man Power | 3 | 23 | 8 | 0 | 0 | 8 | 0 | 6 | 4 | 0 | 6 |
| §4 Help: the human safety net | 5 | 4 | 4 | 0 | 8 | 4 | 1 | 27 | 0 | 0 | 2 |
| §5 Messages and safety tools | 4 | 8 | 5 | 2 | 1 | 0 | 2 | 10 | 1 | 0 | 2 |
| §6 Profile and Settings | 5 | 17 | 19 | 2 | 2 | 1 | 1 | 8 | 0 | 2 | 2 |
| §7 Grootman (mentor) journey | 0 | 5 | 42 | 0 | 0 | 2 | 0 | 4 | 0 | 1 | 0 |
| §8 Professional (pro) journey | 4 | 4 | 45 | 2 | 0 | 4 | 0 | 13 | 0 | 2 | 2 |
| §9 Moderators | 1 | 2 | 31 | 0 | 0 | 1 | 0 | 2 | 0 | 0 | 3 |
| §10 Admin, partners, sponsors and research | 1 | 1 | 41 | 0 | 1 | 1 | 1 | 4 | 0 | 5 | 3 |
| §11 Screens and states that cut across every journey | 3 | 13 | 16 | 7 | 1 | 1 | 0 | 6 | 2 | 1 | 1 |
| §12 Channels outside the app: WhatsApp and USSD | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 7 | 0 | 0 | 0 |

## §1 A man's first visit: install, welcome and onboarding

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| ON-01 | Install prompt | [D] changed | partly works | set by hand | /welcome/install — tests/e2e/onboarding-batch-03-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) |
| ON-02 | Add to home screen on iPhone | [P] changed | partly works | set by hand | /welcome/install/iphone — tests/e2e/onboarding-batch-03-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) |
| ON-03 | Getting your phone ready | [P] keep | partly works | set by hand | /welcome/ready — tests/e2e/recovered-batch-2.spec.ts (chromium and mobile-chrome pass 22 Dec 2026, Postgres 16) — reads what is really kept on the phone; the first-visit banner on Landing is not built |
| N1 | Splash / app start | [P] changed | partly works | set by hand | static/manifest.webmanifest — the phone shows its own start picture from the app name and icon; no splash page of ours, so nothing delays help |
| A0 | Landing | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| ON-27 | 18+ confirmation | [D] NEW | partly works | set by hand | /welcome/age — tests/e2e/onboarding-batch-03-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) — 18+ gate page; help first, 320 px, axe |
| ON-28 | Welcome story (skippable) | [D] NEW | partly works | set by hand | /welcome/story — tests/e2e/onboarding-batch-03-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) |
| ON-31 | Invite code entry (founding cohort) | [P] NEW | demo only | set by hand | /welcome/invite — tests/e2e/recovered-batch-8.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — no code checker, so no code box; a link that fills a one-use code (operator, 24 Dec) |
| ON-04 | Choose your language | [-] MERGED into ST-04 | removed or merged | list disposition | MERGED into ST-04 |
| ON-05 | What is MCSA? | [P] keep | partly works | set by hand | /welcome/about — tests/e2e/onboarding-batch-03-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) — no audio/video; read-aloud uses the phone voice |
| N5 | Free webinars, no account | [D] changed | named in code and tests (unchecked) | text search | src/routes/webinars/+page.svelte, tests/e2e/onboarding-batch-03-part1.spec.ts |
| A1 | Staff paths (from "Joining as a grootman, pro or moderator?") | [B] renamed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| ON-06 | Here for someone else | [P] changed | partly works | set by hand | /welcome/someone-else — tests/e2e/onboarding-batch-03-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) — guidance copy CLINICIAN-UNSIGNED |
| ON-32 | For the people who love him (public page) | [D] NEW | partly works | set by hand | /for-family — tests/e2e/messages-batch-08-part2.spec.ts (chromium pass 19 Dec 2026, production build) — family guidance removed until a clinician signs it |
| A2 | The deal (consent) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| ON-29 | Make it work better for me | [D] NEW | partly works | set by hand | /welcome/customise — tests/e2e/recovered-batch-5.spec.ts (chromium pass 23 Dec 2026, Postgres 16) — text size, movement, light or dark and phone mode, all real; goals, pace and interests left out because nothing reads them |
| ON-30 | Show me around (offer and stops) | [D] NEW | partly works | set by hand | /welcome/tour — tests/e2e/onboarding-batch-03-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) — stop 3 copy CLINICIAN-UNSIGNED |
| ON-07 | Under 18: help for you | [D] changed | partly works | set by hand | /welcome/under-18 — tests/e2e/onboarding-batch-03-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) — plain help page; no form, no storage, works with JS off |
| A2b | Your data, your call | [-] MERGED into A2 | removed or merged | list disposition | MERGED into A2 |
| ON-08 | Make it easier to read and hear | [D] changed | partly works | set by hand | /welcome/access — tests/e2e/onboarding-batch-03-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) — reuses AccessSettings |
| ON-09 | Privacy and safety on this phone | [D] changed | named in a test only | text search | tests/e2e/onboarding-batch-04-part2.spec.ts |
| A3 | Describe your avatar | [D] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| ON-10 | Making your avatar | [P] keep | demo only | set by hand | /avatar/making — tests/e2e/recovered-batch-6.spec.ts (chromium pass 23 Dec 2026, Postgres 16) — says plainly that nothing is drawn; no picture maker exists (section 12.3) |
| ON-11 | Pick your avatar | [D] keep | partly works | set by hand | /avatar/pick — tests/e2e/recovered-batch-4.spec.ts (chromium and mobile-chrome pass 23 Dec 2026, Postgres 16) — ready-made pictures matched to his words, three sizes, a real save; no picture is made for him, so no attempts and no 'Try once more' |
| ON-12 | Ready-made avatars | [D] keep | partly works | set by hand | /avatar/gallery — tests/e2e/onboarding-batch-03-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) — real save via /api/profile/avatar (e2e mocks 401/500); placeholder art |
| ON-13 | Pick your scene | [D] keep | partly works | set by hand | /avatar/scene — tests/e2e/onboarding-batch-03-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) — scene kept on the phone only; no server field |
| N2 | Pick your handle and passphrase | [B] changed | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) | tests/e2e/onboarding-batch-04-part1.spec.ts |
| N3 | Your spare keys (recovery codes) | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) | tests/e2e/onboarding-batch-04-part1.spec.ts |
| ON-14 | Pick your phone mode | [-] REMOVED | removed or merged | list disposition | REMOVED |
| N98 | What are you working towards? | [D] changed | named in a test only | text search | tests/e2e/onboarding-batch-04-part1.spec.ts |
| ON-15 | Your first crew | [D] changed | named in a test only | text search | tests/e2e/onboarding-batch-04-part1.spec.ts |
| N99 | The walk-out | [D] changed | partly works | set by hand | /welcome/walkout — tests/e2e/onboarding-batch-04-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) |
| N100 | Welcome card ("New Bruuuuu!!") | [D] renamed | partly works | set by hand | /welcome/card + /majita/new-brothers — tests/e2e/onboarding-batch-04-part1..3.spec.ts + tests/e2e/majita-batch-05-part1.spec.ts (chromium pass 19 Dec 2026, production build) — strip posting not connected; strip data is demo |
| ON-16 | Quick tour | [-] REMOVED | removed or merged | list disposition | REMOVED |
| ON-17 | Your first check-in: how it works | [-] MERGED into MJ-01 | removed or merged | list disposition | MERGED into MJ-01 |
| ON-18 | You're one of N majita (first map reveal) | [D] changed | named in a test only | text search | tests/unit/batch-04-part1.test.ts |
| ON-19 | Can we let you know? | [P] changed | named in code and tests (unchecked) | text search | src/lib/do-over-milestones.js, tests/unit/batch-04-part2.test.ts |
| ON-20 | Lock MCSA with a PIN? | [P] changed | named in a test only | text search | tests/e2e/onboarding-batch-04-part2.spec.ts |
| N4 | PIN set / PIN unlock | [D] changed | skeleton only: hidden, not built (still to do) | set by hand | /lock/pin, /lock/unlock — tests/e2e/onboarding-batch-04-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) — PIN lock NOT switched on (operator item) |
| N101 | First milestone | [D] changed | named in code, no test (unchecked) | text search | src/routes/milestones/[id]/+page.svelte |
| ON-21 | Ask the brothers for a new avatar | [D] changed | demo only | set by hand | /avatar/do-over — tests/e2e/recovered-batch-6.spec.ts (chromium pass 23 Dec 2026, Postgres 16) — no request can be posted; his own picture is real; five yes votes in 7 days, no vote on the server |
| ON-22 | Do-over vote card | [D] changed | demo only | set by hand | /avatar/do-over/vote — tests/e2e/recovered-batch-6.spec.ts (chromium pass 23 Dec 2026, Postgres 16) — made-up man; a yes is never counted |
| ON-23 | Do-over result | [P] keep | demo only | set by hand | /avatar/do-over/result — tests/e2e/recovered-batch-6.spec.ts (chromium pass 23 Dec 2026, Postgres 16) — both answers shown as examples; nobody can have one |
| ON-24 | Welcome back | [D] keep | named in code and tests (unchecked) | text search | src/lib/onboarding-part2.js, tests/e2e/onboarding-batch-04-part3.spec.ts |
| /signin | Sign in | [B] keep | named in code, no test (unchecked) | route exists | src/routes/signin/+page.svelte |
| /recover | Get back in | [B] changed | named in code, no test (unchecked) | route exists | src/routes/recover/+page.svelte |
| ON-25 | Can't get back in | [P] keep | partly works | set by hand | /recover/cant-get-in — tests/e2e/onboarding-batch-04-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) |
| N6 | Signed out (session expired or elsewhere) | [P] changed | partly works | set by hand | /session-expired — tests/e2e/onboarding-batch-04-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) — nothing links to it yet |
| ON-26 | First visit, no signal | [P] changed | partly works | set by hand | /welcome/no-signal — tests/e2e/onboarding-batch-04-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) |

## §2 Majita: the brotherhood

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| A4 | Majita home (feed) | [B] changed | partly works | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N100 | New majita strip / welcome card | [D] changed | partly works | set by hand | /welcome/card + /majita/new-brothers — tests/e2e/onboarding-batch-04-part1..3.spec.ts + tests/e2e/majita-batch-05-part1.spec.ts (chromium pass 19 Dec 2026, production build) — strip posting not connected; strip data is demo |
| A16 | Search | [B] changed | partly works | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| A26 | Notifications | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| A9 | Daily check-in (overlay) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MJ-01 | First check-in: what happens to your face | [D] changed | named in code and tests (unchecked) | text search | src/lib/majita.js, tests/e2e/majita-batch-05-part1.spec.ts |
| MJ-02 | Checked in | [D] changed | not found in code | text search |  |
| MJ-22 | Want to talk about it? (after a check-in) | [D] NEW | not found in code | text search |  |
| MJ-23 | Your week | [D] NEW | demo only | set by hand | /majita/week — tests/e2e/majita-batch-05-part1.spec.ts (chromium pass 19 Dec 2026, production build) |
| MJ-24 | Your week in check-ins (opt-in) | [D] NEW | named in code, no test (unchecked) | text search | src/routes/majita/week/+page.svelte |
| MJ-03 | Heavy-day help card (heaviest face) | [D] changed | not found in code | text search |  |
| A13 | Majita map | [B] changed | demo only | set by hand | /majita/map — tests/e2e/majita-batch-05-part1.spec.ts (chromium pass 19 Dec 2026, production build) — synthetic aggregates; mood layer is the open mood-ring question |
| A11 | Find a Fireside | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N7 | Start a Fireside (request) [B as a button; flow P] | [-] changed | partly works | set by hand | /firesides/request — tests/e2e/majita-batch-05-part2.spec.ts (chromium pass 19 Dec 2026, production build) — real requestFireside action; e2e covers the signed-out state only |
| A10 | Fireside (room view) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MJ-04 | Fireside rules and pins | [D] keep | partly works | set by hand | /firesides/rules — tests/e2e/majita-batch-05-part2.spec.ts (chromium pass 19 Dec 2026, production build) |
| MJ-05 | Better Man Journey (the sensitive Fireside) | [D] changed | named in code and tests (unchecked) | text search | src/lib/firesides-challenges.js, tests/e2e/majita-batch-05-part2.spec.ts |
| A18 | Fireside settings | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MJ-25 | Fireside challenge: pick a rival | [D] NEW | demo only | set by hand | /challenges/* — tests/e2e/majita-batch-05-part2.spec.ts (chromium pass 19 Dec 2026, production build) |
| MJ-26 | Challenge invite (rival Fireside) | [D] NEW | demo only | set by hand | /challenges/* — tests/e2e/majita-batch-05-part2.spec.ts (chromium pass 19 Dec 2026, production build) |
| MJ-27 | Play or cheer | [D] NEW | demo only | set by hand | /challenges/* — tests/e2e/majita-batch-05-part2.spec.ts (chromium pass 19 Dec 2026, production build) |
| MJ-28 | Challenge in progress | [D] NEW | demo only | set by hand | /challenges/* — tests/e2e/majita-batch-05-part2.spec.ts (chromium pass 19 Dec 2026, production build) |
| MJ-29 | How scoring works | [D] NEW | demo only | set by hand | /challenges/* — tests/e2e/majita-batch-05-part2.spec.ts (chromium pass 19 Dec 2026, production build) |
| MJ-30 | Challenge result card | [D] NEW | demo only | set by hand | /challenges/result, leaderboard, walkthrough — tests/e2e/majita-batch-06-part1.spec.ts (chromium pass 19 Dec 2026, production build) |
| MJ-31 | Fireside leaderboard | [D] NEW | demo only | set by hand | /challenges/result, leaderboard, walkthrough — tests/e2e/majita-batch-06-part1.spec.ts (chromium pass 19 Dec 2026, production build) |
| MJ-32 | Challenge walkthrough | [D] NEW | demo only | set by hand | /challenges/result, leaderboard, walkthrough — tests/e2e/majita-batch-06-part1.spec.ts (chromium pass 19 Dec 2026, production build) |
| N11 | Weekly Fireside ritual | [P] keep | demo only | set by hand | /firesides/ritual — tests/e2e/majita-batch-06-part1.spec.ts (chromium pass 19 Dec 2026, production build) — ritual time NEEDS-SOURCE |
| MJ-06 | Timeout notice | [D] keep | demo only | set by hand | /firesides/timeout — tests/e2e/majita-batch-06-part1.spec.ts (chromium pass 19 Dec 2026, production build) |
| A5 | Post composer | [B] changed | partly works | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MJ-07 | Heavy-words card (on-phone pre-sort) | [B] changed | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) | src/lib/majita-part2.js, tests/e2e/majita-batch-06-part1.spec.ts |
| A6 | Sticker picker | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MJ-08 | Voice input: first-use notice | [-] MERGED into X-18 | removed or merged | list disposition | MERGED into X-18 |
| MJ-09 | Post held for a moderator | [D] changed | demo only | set by hand | /posts/held — tests/e2e/majita-batch-06-part1.spec.ts (chromium pass 19 Dec 2026, production build) — copy CLINICIAN-UNSIGNED |
| N8 | Post view and replies [P screen; replies D] | [-] changed | demo only | set by hand | /posts/[id] (+ actions sheet) — tests/e2e/majita-batch-06-part2.spec.ts (chromium pass 19 Dec 2026, production build) — demo post; Report and Block go to the real endpoints |
| MJ-10 | Post actions (someone else's post) | [D] keep | demo only | set by hand | /posts/[id] (+ actions sheet) — tests/e2e/majita-batch-06-part2.spec.ts (chromium pass 19 Dec 2026, production build) — demo post; Report and Block go to the real endpoints |
| MJ-11 | Your post: options | [D] changed | demo only | set by hand | /posts/[id] (+ actions sheet) — tests/e2e/majita-batch-06-part2.spec.ts (chromium pass 19 Dec 2026, production build) — demo post; Report and Block go to the real endpoints |
| MJ-12 | Edit post | [D] keep | demo only | set by hand | /posts/[id]/edit, delete — tests/e2e/majita-batch-06-part2.spec.ts (chromium pass 19 Dec 2026, production build) — no author edit/delete API exists |
| MJ-13 | Delete post | [D] keep | demo only | set by hand | /posts/[id]/edit, delete — tests/e2e/majita-batch-06-part2.spec.ts (chromium pass 19 Dec 2026, production build) — no author edit/delete API exists |
| N9 | Report a post [B text; flow P] | [-] keep | partly works | set by hand | /posts/report — tests/e2e/majita-batch-06-part2.spec.ts (chromium pass 19 Dec 2026, production build) — real POST /api/reports with timeout; e2e covers the no-post panel |
| MJ-14 | "I'm worried about him" | [D] keep | skeleton only: hidden, not built (still to do) | set by hand | /worried — tests/e2e/messages-batch-08-part2.spec.ts (chromium pass 19 Dec 2026, production build) — plain page; sending a worry is NOT connected |
| MJ-15 | Ask for a rally | [D] changed | demo only | set by hand | /rally/request, confirm — tests/e2e/majita-batch-06-part2.spec.ts (chromium pass 19 Dec 2026, production build) |
| MJ-16 | "Brothers want to back you | [-] open a rally?" [D] — keep | demo only | set by hand | /rally/request, confirm — tests/e2e/majita-batch-06-part2.spec.ts (chromium pass 19 Dec 2026, production build) |
| A12 | Rally moment | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N96 | Wins wall | [D] changed | demo only | set by hand | /wins — tests/e2e/majita-batch-06-part2.spec.ts (chromium pass 19 Dec 2026, production build) |
| MJ-17 | Post a win | [D] changed | demo only | set by hand | /wins/new, /pass-it-down, /shoutouts(/new), /crews, join, browse, charter — tests/e2e/majita-batch-07-part1.spec.ts (chromium pass 19 Dec 2026, production build) |
| N97 | Pass it down (ask / answer) | [D] changed | demo only | set by hand | /wins/new, /pass-it-down, /shoutouts(/new), /crews, join, browse, charter — tests/e2e/majita-batch-07-part1.spec.ts (chromium pass 19 Dec 2026, production build) |
| N102 | Shoutout compose | [D] changed | demo only | set by hand | /wins/new, /pass-it-down, /shoutouts(/new), /crews, join, browse, charter — tests/e2e/majita-batch-07-part1.spec.ts (chromium pass 19 Dec 2026, production build) |
| N103 | Shoutouts received | [D] keep | demo only | set by hand | /wins/new, /pass-it-down, /shoutouts(/new), /crews, join, browse, charter — tests/e2e/majita-batch-07-part1.spec.ts (chromium pass 19 Dec 2026, production build) |
| N86 | Crews home | [D] changed | demo only | set by hand | /wins/new, /pass-it-down, /shoutouts(/new), /crews, join, browse, charter — tests/e2e/majita-batch-07-part1.spec.ts (chromium pass 19 Dec 2026, production build) |
| N87 | Join a crew: theme → language → time | [D] changed | demo only | set by hand | /wins/new, /pass-it-down, /shoutouts(/new), /crews, join, browse, charter — tests/e2e/majita-batch-07-part1.spec.ts (chromium pass 19 Dec 2026, production build) |
| MJ-18 | Browse open crews / join by code | [D] changed | demo only | set by hand | /wins/new, /pass-it-down, /shoutouts(/new), /crews, join, browse, charter — tests/e2e/majita-batch-07-part1.spec.ts (chromium pass 19 Dec 2026, production build) |
| MJ-19 | Crew charter and small-group privacy [D charter; P privacy note] | [-] changed | demo only | set by hand | /wins/new, /pass-it-down, /shoutouts(/new), /crews, join, browse, charter — tests/e2e/majita-batch-07-part1.spec.ts (chromium pass 19 Dec 2026, production build) |
| N88 | Start a crew | [D] changed | demo only | set by hand | /crews/start, [id], huddle, goal, awards, suggest, merge, leave — tests/e2e/majita-batch-07-part2.spec.ts (chromium pass 19 Dec 2026, production build) — crew chat has no per-message report control |
| N89 | Crew page | [D] changed | demo only | set by hand | /crews/start, [id], huddle, goal, awards, suggest, merge, leave — tests/e2e/majita-batch-07-part2.spec.ts (chromium pass 19 Dec 2026, production build) — crew chat has no per-message report control |
| MJ-33 | Crew goal | [D] NEW | demo only | set by hand | /crews/start, [id], huddle, goal, awards, suggest, merge, leave — tests/e2e/majita-batch-07-part2.spec.ts (chromium pass 19 Dec 2026, production build) — crew chat has no per-message report control |
| N90 | Crew huddle | [D] changed | demo only | set by hand | /crews/start, [id], huddle, goal, awards, suggest, merge, leave — tests/e2e/majita-batch-07-part2.spec.ts (chromium pass 19 Dec 2026, production build) — crew chat has no per-message report control |
| MJ-34 | Huddle awards | [D] NEW | demo only | set by hand | /crews/start, [id], huddle, goal, awards, suggest, merge, leave — tests/e2e/majita-batch-07-part2.spec.ts (chromium pass 19 Dec 2026, production build) — crew chat has no per-message report control |
| MJ-35 | Suggest an award (private) | [D] NEW | demo only | set by hand | /crews/start, [id], huddle, goal, awards, suggest, merge, leave — tests/e2e/majita-batch-07-part2.spec.ts (chromium pass 19 Dec 2026, production build) — crew chat has no per-message report control |
| MJ-20 | Crew merge offer | [D] keep | demo only | set by hand | /crews/start, [id], huddle, goal, awards, suggest, merge, leave — tests/e2e/majita-batch-07-part2.spec.ts (chromium pass 19 Dec 2026, production build) — crew chat has no per-message report control |
| MJ-21 | Leave or move crew | [D] keep | demo only | set by hand | /crews/start, [id], huddle, goal, awards, suggest, merge, leave — tests/e2e/majita-batch-07-part2.spec.ts (chromium pass 19 Dec 2026, production build) — crew chat has no per-message report control |

## §3 Better Man: growth, learning and Man Power

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| N114 | Better Man home (five parts) | [D] renamed | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — courses and templates are build-written DEMO copy; tool steps CLINICIAN-UNSIGNED; BM-38 answers not kept |
| BM-01 | First visit: what Better Man is | [P] changed | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — courses and templates are build-written DEMO copy; tool steps CLINICIAN-UNSIGNED; BM-38 answers not kept |
| L1 | Courses (Learn) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| BM-02 | Course page (lessons list) | [P] changed | demo only | set by hand | /better-man/courses/[id], complete, finished — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — demo course; Man Power not connected |
| L2 | Lesson player (read-aloud) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| BM-03 | Lesson complete | [D] changed | demo only | set by hand | /better-man/courses/[id], complete, finished — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — demo course; Man Power not connected |
| BM-04 | Course finished | [P] changed | demo only | set by hand | /better-man/courses/[id], complete, finished — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — demo course; Man Power not connected |
| BM-05 | Optional extra (premium course or ebook) | [D] changed | skeleton only: hidden, not built (still to do) | set by hand | /better-man/courses/extra, tasks/confirm, brothers-fund — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — "coming soon" / not connected |
| BM-06 | Downloads for offline | [P] keep | partly works | set by hand | /better-man/downloads — tests/e2e/recovered-batch-3.spec.ts (chromium and mobile-chrome pass 22 Dec 2026, Postgres 16) — the pictures really kept on the phone, measured and removable; courses and talks cannot be downloaded |
| N115 | Start a Plan from a lesson | [D] renamed | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — courses and templates are build-written DEMO copy; tool steps CLINICIAN-UNSIGNED; BM-38 answers not kept |
| N116 | Choose a co-signer | [D] changed | partly works | set by hand | /better-man/plans/cosign/* + /grootman/[id]/cosign/[shareId] — tests/e2e/plans-batch-12-part2.spec.ts + tests/unit/plans.test.ts (DB co-sign loop) (chromium pass 19 Dec 2026, production build) — only a grootman can co-sign; no Seen / decline / change co-signer |
| BM-07 | Co-sign request sent (his waiting view) | [P] changed | partly works | set by hand | /better-man/plans/cosign/* + /grootman/[id]/cosign/[shareId] — tests/e2e/plans-batch-12-part2.spec.ts + tests/unit/plans.test.ts (DB co-sign loop) (chromium pass 19 Dec 2026, production build) — only a grootman can co-sign; no Seen / decline / change co-signer |
| N117 | Co-sign request (co-signer's view) | [D] changed | partly works | set by hand | /better-man/plans/cosign/* + /grootman/[id]/cosign/[shareId] — tests/e2e/plans-batch-12-part2.spec.ts + tests/unit/plans.test.ts (DB co-sign loop) (chromium pass 19 Dec 2026, production build) — only a grootman can co-sign; no Seen / decline / change co-signer |
| BM-08 | Co-sign answer (his view) | [P] keep | partly works | set by hand | /better-man/plans/cosign/* + /grootman/[id]/cosign/[shareId] — tests/e2e/plans-batch-12-part2.spec.ts + tests/unit/plans.test.ts (DB co-sign loop) (chromium pass 19 Dec 2026, production build) — only a grootman can co-sign; no Seen / decline / change co-signer |
| N91 | My plans | [D] renamed | partly works | set by hand | /better-man/plans, new, [id] — tests/e2e/plans-batch-12-part2.spec.ts + tests/unit/plans.test.ts (chromium pass 19 Dec 2026, production build) — reminders, Stuck?, share-to-crew not built |
| N92 | Start a Plan (goal + if-then step) | [D] renamed | partly works | set by hand | /better-man/plans, new, [id] — tests/e2e/plans-batch-12-part2.spec.ts + tests/unit/plans.test.ts (chromium pass 19 Dec 2026, production build) — reminders, Stuck?, share-to-crew not built |
| BM-09 | Plan detail and progress | [D] renamed | partly works | set by hand | /better-man/plans, new, [id] — tests/e2e/plans-batch-12-part2.spec.ts + tests/unit/plans.test.ts (chromium pass 19 Dec 2026, production build) — reminders, Stuck?, share-to-crew not built |
| BM-30 | Guided goal journal (WOOP + if-then) | [D] NEW | works (checked) | set by hand | /better-man/plans/[id]/journal — tests/e2e/plans-batch-12-part2.spec.ts + tests/unit/plans.test.ts (chromium pass 19 Dec 2026, production build) — saved encrypted on the phone; prompts PRO-UNREVIEWED |
| BM-31 | Task offer (accept or decline) | [D] NEW | skeleton only: hidden, not built (still to do) | set by hand | /better-man/tasks/offer — tests/e2e/plans-batch-12-part2.spec.ts + tests/unit/plans.test.ts (chromium pass 19 Dec 2026, production build) — no source of offers: empty state; demo build shows a synthetic offer |
| BM-32 | Confirm a finished task (setter or co-signer) | [D] NEW | skeleton only: hidden, not built (still to do) | set by hand | /better-man/courses/extra, tasks/confirm, brothers-fund — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — "coming soon" / not connected |
| BM-35 | Tools home | [D] NEW | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — courses and templates are build-written DEMO copy; tool steps CLINICIAN-UNSIGNED; BM-38 answers not kept |
| BM-36 | Tool player (calm shell) | [D] NEW | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — courses and templates are build-written DEMO copy; tool steps CLINICIAN-UNSIGNED; BM-38 answers not kept |
| BM-37 | Tool evidence and source | [D] NEW | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — courses and templates are build-written DEMO copy; tool steps CLINICIAN-UNSIGNED; BM-38 answers not kept |
| BM-38 | After a tool (three short questions) | [D] NEW | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — courses and templates are build-written DEMO copy; tool steps CLINICIAN-UNSIGNED; BM-38 answers not kept |
| BM-39 | "Is this normal?" cards | [D] NEW | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — courses and templates are build-written DEMO copy; tool steps CLINICIAN-UNSIGNED; BM-38 answers not kept |
| BM-41 | My patterns (on his phone) | [D] NEW | named in code, no test (unchecked) | text search | src/routes/better-man/tools/+page.svelte |
| N118 | Goal reflection | [-] MERGED into BM-30 | removed or merged | list disposition | MERGED into BM-30 |
| BM-10 | Plan done | [P] changed | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — courses and templates are build-written DEMO copy; tool steps CLINICIAN-UNSIGNED; BM-38 answers not kept |
| N93 | Weekly look-back | [D] changed | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — courses and templates are build-written DEMO copy; tool steps CLINICIAN-UNSIGNED; BM-38 answers not kept |
| N94 | Challenge library | [D] changed | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — courses and templates are build-written DEMO copy; tool steps CLINICIAN-UNSIGNED; BM-38 answers not kept |
| N95 | Challenge in progress (solo) | [D] changed | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — courses and templates are build-written DEMO copy; tool steps CLINICIAN-UNSIGNED; BM-38 answers not kept |
| N119 | Journal list | [D] changed | not found in code | text search |  |
| BM-11 | Journal entry (write and read) | [D] changed | not found in code | text search |  |
| BM-12 | Quiet help card (journal) | [D] changed | not found in code | text search |  |
| BM-13 | Journal privacy (first-use notice and privacy page) | [D] changed | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — courses and templates are build-written DEMO copy; tool steps CLINICIAN-UNSIGNED; BM-38 answers not kept |
| BM-14 | Export or delete journal | [D] keep | not found in code | text search |  |
| BM-15 | Backup choice (journal and goals) | [D] keep | demo only | set by hand | /demo/journal-backup — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| BM-33 | Journal request received | [D] NEW | demo only | set by hand | /demo/journal-asked — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| BM-34 | Choose entries to send | [D] NEW | demo only | set by hand | /demo/journal-choose — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| BM-42 | Share into my journal (from another app) | [D] NEW | demo only | set by hand | /demo/journal-save — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| BM-43 | Share my story (lived-experience consent) | [D] NEW | named in code, no test (unchecked) | text search | src/routes/better-man/courses/[id]/lesson/[lessonId]/+page.svelte |
| N26 | Indaba: live talks and webinars | [D] changed | demo only | set by hand | /webinars — tests/e2e/onboarding-batch-03-part1.spec.ts — demo talks only; no recordings exist |
| BM-16 | Talk detail and sign-up | [P] changed | named in code, no test (unchecked) | text search | src/routes/events/+page.svelte |
| BM-17 | Live talk | [D] changed | named in code, no test (unchecked) | text search | src/routes/events/[id]/+page.svelte |
| BM-18 | Recorded talk player | [D] keep | named in code, no test (unchecked) | text search | src/lib/better-man-more.js, src/routes/events/[id]/rsvp/+page.svelte |
| BM-40 | Better Man: Pros | [D] NEW | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — courses and templates are build-written DEMO copy; tool steps CLINICIAN-UNSIGNED; BM-38 answers not kept |
| N12 | Events and conferences | [P] changed | named in code, no test (unchecked) | text search | src/routes/events/+page.svelte, src/routes/events/[id]/+page.svelte |
| BM-45 | Ask the brother's fund (private) | [D] NEW | skeleton only: hidden, not built (still to do) | set by hand | /better-man/courses/extra, tasks/confirm, brothers-fund — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — "coming soon" / not connected |
| BM-46 | Nominate a brother (private) | [D] NEW | not found in code | text search |  |
| BM-19 | Event check-in (Man Power) | [P] changed | named in code, no test (unchecked) | text search | src/routes/events/+page.svelte |
| BM-20 | Man Power wallet | [-] REMOVED | removed or merged | list disposition | REMOVED |
| BM-21 | How Man Power works | [-] REMOVED | removed or merged | list disposition | REMOVED |
| BM-22 | Rewards catalogue | [-] REMOVED | removed or merged | list disposition | REMOVED |
| BM-23 | Redeem: your one-time code | [-] REMOVED | removed or merged | list disposition | REMOVED |
| BM-24 | Man Power terms | [P] changed | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — courses and templates are build-written DEMO copy; tool steps CLINICIAN-UNSIGNED; BM-38 answers not kept |
| BM-25 | Man Power earned notice | [P] changed | not found in code | text search |  |
| N101 | Milestone card + share | [D] changed | named in code, no test (unchecked) | text search | src/routes/milestones/[id]/+page.svelte |
| BM-29 | My milestones | [-] MERGED into PF-06 | removed or merged | list disposition | MERGED into PF-06 |

## §4 Help: the human safety net

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| A8 | Help tab (home of Help) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| /help | Offline crisis card | [B] changed | named in code, no test (unchecked) | route exists | src/routes/help/+page.svelte |
| HP-01 | All numbers (the verified numbers list) | [P] changed | named in code and tests (unchecked) | text search | src/routes/help/numbers/+page.svelte, tests/e2e/gc1-help-adversarial.spec.ts |
| HP-02 | Tap-to-call confirmation | [-] REMOVED | removed or merged | list disposition | REMOVED |
| A7 | Crisis routing: "What do you need right now?" | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N20 | "Is this you?" (merged with the counsellor ask) | [D] changed | not found in code | text search |  |
| N21 | Request status | [D] changed | not found in code | text search |  |
| HP-03 | No counsellor free | [D] changed | named in a test only | text search | tests/unit/screen-stubs.test.ts |
| HP-04 | Saved on this phone (offline request) | [D] changed | not found in code | text search |  |
| HP-05 | Care thread | [D] changed | not found in code | text search |  |
| HP-06 | Ask-first notice: "Someone from MCSA would like to check in" | [D] changed | not found in code | text search |  |
| HP-07 | Call-back number for this request | [D] changed | not found in code | text search |  |
| HP-08 | One-time location share request | [D] changed | not found in code | text search |  |
| HP-09 | Location shared / not shared | [P] keep | not found in code | text search |  |
| HP-10 | Next-morning follow-up | [D] keep | not found in code | text search |  |
| HP-11 | Gentle follow-up, then "door open" | [D] keep | not found in code | text search |  |
| HP-12 | Close this conversation | [P] keep | not found in code | text search |  |
| N22 | Someone else is in danger [B as option; flow P] | [-] changed | named in code and tests (unchecked) | text search | src/routes/help/someone-else/+page.svelte, tests/e2e/gc1-help-adversarial.spec.ts |
| N23 | Text instead of calling [B as option] | [-] keep | not found in code | text search |  |
| HP-13 | Heavy check-in help card [D card; B escalation] | [-] changed | not found in code | text search |  |
| HP-14 | GBV help-first card | [D] keep | not found in code | text search |  |
| HP-15 | "Your post is waiting for a person" | [D] changed | not found in code | text search |  |
| N15 | His Net: manage | [D] changed | not found in code | text search |  |
| HP-16 | Invite to my Net | [D] changed | not found in code | text search |  |
| N16 | Net invite received | [D] changed | not found in code | text search |  |
| N17 | Call my net | [D] keep | not found in code | text search |  |
| HP-17 | Net call: sent / not sent yet | [D] changed | not found in code | text search |  |
| N18 | Incoming Net call (member side) | [D] changed | not found in code | text search |  |
| HP-18 | Remove from Net / leave a Net | [D] keep | not found in code | text search |  |
| N24 | My safety plan (view) | [D] keep | not found in code | text search |  |
| HP-19 | Safety plan: create or edit a step | [D] keep | not found in code | text search |  |
| HP-20 | Ask an expert: write a question | [D] changed | named in code and tests (unchecked) | text search | src/lib/ask-expert.js, src/lib/server/ask-expert.ts, tests/unit/batch-02-part1.test.ts |
| HP-21 | Question sent | [D] keep | named in code and tests (unchecked) | text search | src/routes/ask-expert/sent/+page.svelte, tests/unit/batch-02-part1.test.ts |
| HP-22 | The expert's answer | [D] changed | named in code and tests (unchecked) | text search | src/routes/ask-expert/[id]/+page.svelte, tests/unit/batch-02-part1.test.ts |
| HP-23 | My questions | [P] changed | named in code and tests (unchecked) | text search | src/lib/ask-expert.js, src/lib/server/ask-expert.ts, tests/unit/batch-02-part1.test.ts |
| A22 | Find an expert (directory) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| A23 | Expert profile | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| HP-24 | Your free sessions and sponsor code | [D] changed | demo only | set by hand | /bookings/sessions — tests/e2e/recovered-batch-7.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — no count, limit or code on the server; says what works today |
| HP-25 | No sessions left: waitlist | [D] changed | demo only | set by hand | /bookings/sessions — tests/e2e/recovered-batch-7.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — section of the free sessions page; no waitlist exists, so no Join |
| A24 | Book a session (slots) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N28 | Share my details with this professional | [D] keep | demo only | set by hand | /bookings/share-details — tests/e2e/recovered-batch-7.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — lists what a professional really sees; nothing can take or withdraw his details |
| HP-26 | Booking confirmation | [P] changed | partly works | set by hand | /bookings/confirmation?id= — tests/e2e/bookings-native.spec.ts (chromium pass 20 Dec 2026, Postgres 16) — real booking read; calendar download untested |
| HP-31 | Two quick questions (after the first booking) | [D] NEW | not found in code | text search |  |
| HP-27 | Reminders: push and SMS opt-in | [D] changed | not found in code | text search |  |
| N29 | My bookings | [P] changed | partly works | set by hand | /bookings — tests/e2e/bookings-native.spec.ts (chromium pass 20 Dec 2026, Postgres 16) — real GET /api/bookings; signed-out line; lists his bookings |
| HP-28 | Reschedule or cancel | [P] keep | partly works | set by hand | /bookings/change?id= — tests/e2e/bookings-native.spec.ts (chromium pass 20 Dec 2026, Postgres 16) — real cancel via POST /api/bookings; change = cancel and rebook |
| N30 | Session (member side) [D hybrid; R in-app] | [-] changed | partly works | set by hand | /bookings/session — tests/e2e/recovered-batch-7.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — his next confirmed session is real; nothing in the app carries a call (section 12.3), so no Join |
| HP-29 | After the session ("How was it?") | [P] changed | not found in code | text search |  |
| HP-30 | Share how it went | [D] NEW | named in code, no test (unchecked) | text search | src/routes/better-man/tools/[id]/+page.svelte |
| N111 | Rate a professional | [-] MERGED into HP-29 | removed or merged | list disposition | MERGED into HP-29 |
| N110 | Refer a brother to this professional | [D] keep | demo only | set by hand | /bookings/refer — tests/e2e/recovered-batch-7.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — nothing can be sent until a lawyer clears referrals; example card is made up |
| /directory | Free services directory | [B] changed | named in code, no test (unchecked) | route exists | src/routes/directory/+page.svelte |
| HP-32 | Directory entry detail | [P] NEW | named in code, no test (unchecked) | text search | src/routes/directory/[id]/+page.svelte, src/routes/directory/[id]/+page.ts |
| N121 | Community partners directory | [D] moved | named in code and tests (unchecked) | text search | src/lib/partners.js, src/routes/partners/+page.svelte, tests/unit/batch-02-part3.test.ts |
| N122 | Partner profile | [D] moved | named in code and tests (unchecked) | text search | src/lib/partners.js, src/routes/partners/[id]/+page.svelte, tests/unit/batch-02-part3.test.ts |

## §5 Messages and safety tools

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| A19 | Inbox | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| A21 | Inbox locked | [B] changed | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) | src/routes/api/dm/+server.ts, tests/evidence/screens.spec.ts |
| MS-01 | "Can we talk?" request: send | [D] changed | not found in code | text search |  |
| MS-02 | Request sent | [D] keep | not found in code | text search |  |
| MS-03 | "Can we talk?" received | [D] changed | not found in code | text search |  |
| MS-04 | Request outcome (sender's view) [D accepted; P otherwise] | [-] keep | not found in code | text search |  |
| A20 | DM thread (conversation) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MS-05 | Conversation info | [P] changed | partly works | set by hand | /messages/[id]/info — tests/e2e/recovered-batch-2.spec.ts (chromium and mobile-chrome pass 22 Dec 2026, Postgres 16) — real thread, block and report; no mute, read receipts, delete, profile link or offline queue; the worried page it links to is a demo |
| MS-06 | Message actions sheet | [D] keep | not found in code | text search |  |
| MS-07 | Edit a message | [D] keep | not found in code | text search |  |
| MS-08 | Delete a message | [D] keep | not found in code | text search |  |
| MS-09 | Read receipts switch | [D] keep | partly works | set by hand | /messages/read-receipts — tests/e2e/recovered-batch-5.spec.ts (chromium pass 23 Dec 2026, Postgres 16) — says plainly that no read time is shown to the other man; no switch until the server honours one |
| A6 | Sticker picker in a DM [B picker; D in DMs] | [-] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MS-10 | Voice input: first-use notice | [-] MERGED into X-18 | removed or merged | list disposition | MERGED into X-18 |
| MS-11 | Heavy-words nudge (writer's side) | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| MS-12 | Mute | [D] keep | demo only | set by hand | /messages/mute — tests/e2e/recovered-batch-6.spec.ts (chromium pass 23 Dec 2026, Postgres 16) — no mute on the server, so no button; says what works today |
| N10 | Block confirm [B in A15] | [-] changed | partly works | set by hand | /safety/block — tests/e2e/messages-batch-08-part2.spec.ts (chromium pass 19 Dec 2026, production build) — real POST /api/dm block; e2e mocks 200/401/500/abort; not run against the DB |
| MS-13 | Blocked a crew mate | [D] keep | not found in code | text search |  |
| N37 | Blocked list | [B] changed | partly works | set by hand | /settings/blocked — tests/e2e/recovered-batch-1.spec.ts (chromium pass 21 Dec 2026, Postgres 16) — his real list; no offline queue; blocks cover posts and DMs |
| MS-14 | Unblock confirm | [P] changed | partly works | set by hand | /settings/blocked/unblock?handle= — tests/e2e/recovered-batch-1.spec.ts (chromium pass 21 Dec 2026, Postgres 16) — real unblock; the old conversation comes back for both men (operator, 22 Dec 2026; replaces the list's 'don't reopen'); no offline queue |
| N9 | Report sheet [B text; flow P] | [-] keep | partly works | set by hand | /posts/report — tests/e2e/majita-batch-06-part2.spec.ts (chromium pass 19 Dec 2026, production build) — real POST /api/reports with timeout; e2e covers the no-post panel |
| MS-15 | Report sent | [D] keep | named in code and tests (unchecked) | text search | src/lib/components/ReportSheet.svelte, tests/unit/batch-08-part2.test.ts |
| MS-16 | "I'm worried about him" | [D] keep | not found in code | text search |  |
| MS-17 | Worried: sent | [D] keep | not found in code | text search |  |
| MS-18 | Staff notices | [D] keep | demo only | set by hand | /messages/notices, /notices/decision, /why — tests/e2e/messages-batch-08-part3.spec.ts (chromium pass 19 Dec 2026, production build) |
| MS-19 | Decision notice (removal or timeout) | [D] keep | demo only | set by hand | /messages/notices, /notices/decision, /why — tests/e2e/messages-batch-08-part3.spec.ts (chromium pass 19 Dec 2026, production build) |
| MS-20 | "Ask for a second look" | [D] keep | skeleton only: hidden, not built (still to do) | set by hand | /appeals/new — tests/e2e/system-batch-20-part1.spec.ts (chromium pass 19 Dec 2026, production build) — no appeals API; Send always disabled |
| MS-21 | Appeal outcome | [D] keep | demo only | set by hand | /appeals/outcome — tests/e2e/system-batch-20-part1.spec.ts (chromium pass 19 Dec 2026, production build) |
| MS-22 | Ask-an-expert thread | [-] MERGED into HP-22 | removed or merged | list disposition | MERGED into HP-22 |
| MS-23 | Booking thread (member side) | [P] keep | named in a test only | text search | tests/e2e/messages-batch-08-part3.spec.ts |
| MS-24 | "Why am I seeing this?" | [P] changed | demo only | set by hand | /messages/notices, /notices/decision, /why — tests/e2e/messages-batch-08-part3.spec.ts (chromium pass 19 Dec 2026, production build) |
| MS-25 | Delete a conversation | [P] keep | named in a test only | text search | tests/e2e/messages-batch-08-part3.spec.ts |
| A26 | Notification centre | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MS-26 | Notification permission ask | [P] keep | partly works | set by hand | /messages/notifications-ask — tests/e2e/recovered-batch-4.spec.ts (chromium and mobile-chrome pass 23 Dec 2026, Postgres 16) — shows the browser's real permission and says nothing is sent; no Allow button or time picker until a sender exists |
| MS-27 | Neutral lock-screen preview | [D] changed | partly works | set by hand | /messages/lock-preview — tests/e2e/recovered-batch-3.spec.ts (chromium and mobile-chrome pass 22 Dec 2026, Postgres 16) — shows the server's one lock-screen line; no push or SMS sender exists |

## §6 Profile and Settings

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| A14 | My profile | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N27 | Days you showed up (history) | [D] NEW | demo only | set by hand | /profile/days, preview, avatar, milestones — tests/e2e/profile-batch-09-part1.spec.ts (chromium pass 19 Dec 2026, production build) |
| PF-01 | How others see me | [P] keep | demo only | set by hand | /profile/days, preview, avatar, milestones — tests/e2e/profile-batch-09-part1.spec.ts (chromium pass 19 Dec 2026, production build) |
| A15 | Member profile | [B] NEW (in the mock-up; no Inventory v2 entry) | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N14 | Edit profile | [P] keep | partly works | set by hand | /profile/edit — tests/e2e/recovered-batch-3.spec.ts (chromium and mobile-chrome pass 22 Dec 2026, Postgres 16) — avatar and which rooms show on his profile are real; bio, languages and province have no server field |
| PF-02 | My avatar | [D] keep | demo only | set by hand | /profile/days, preview, avatar, milestones — tests/e2e/profile-batch-09-part1.spec.ts (chromium pass 19 Dec 2026, production build) |
| PF-03 | My Man Power | [D] changed | named in a test only | text search | tests/e2e/profile-batch-09-part1.spec.ts |
| PF-04 | Use my Man Power | [-] REMOVED | removed or merged | list disposition | REMOVED |
| PF-05 | How Man Power works | [D] changed | partly works | set by hand | /profile/man-power/how — tests/e2e/recovered-batch-5.spec.ts (chromium pass 23 Dec 2026, Postgres 16) — planned rules with read-aloud; nothing awards Man Power yet |
| PF-06 | My milestones | [D] changed | demo only | set by hand | /profile/days, preview, avatar, milestones — tests/e2e/profile-batch-09-part1.spec.ts (chromium pass 19 Dec 2026, production build) |
| N103 | Shoutouts received | [D] keep | demo only | set by hand | /wins/new, /pass-it-down, /shoutouts(/new), /crews, join, browse, charter — tests/e2e/majita-batch-07-part1.spec.ts (chromium pass 19 Dec 2026, production build) |
| PF-07 | My pros and bookings | [D] keep | partly works | set by hand | /profile/pros — tests/e2e/recovered-batch-1.spec.ts (chromium pass 21 Dec 2026, Postgres 16) — bookings real; Ask an expert is demo; sponsor code, refer, How was it? and ratings not built |
| A17 | Saved | [B] NEW (in the mock-up; no Inventory v2 entry) | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| A25 | My grootman | [B] NEW (in the mock-up; no Inventory v2 entry) | demo only | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| S1 | Settings | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N113 | Phone mode | [D] changed | partly works | set by hand | /settings/phone-mode — tests/e2e/settings-batch-11-part1.spec.ts (chromium pass 19 Dec 2026, production build) — uses $lib/phone-mode.js; offline/saver behaviours "Coming" |
| ST-01 | Switch mode: what changes | [D] keep | not found in code | text search |  |
| ST-02 | Fine-tune my mode | [P] keep | partly works | set by hand | /settings/phone-mode/fine-tune — tests/e2e/recovered-batch-5.spec.ts (chromium pass 23 Dec 2026, Postgres 16) — photos, sounds and calm are real; celebrations, save-ahead and sync switches not built |
| ST-03 | Low battery: switch to saver? | [P] keep | partly works | set by hand | /settings/low-battery — tests/e2e/recovered-batch-3.spec.ts (chromium and mobile-chrome pass 22 Dec 2026, Postgres 16) — real battery level where the browser shares it, real phone mode; the sheet offered from any screen is not built |
| ST-04 | Language | [D] changed | partly works | set by hand | /settings/language — tests/e2e/settings-batch-11-part1.spec.ts (chromium pass 19 Dec 2026, production build) — translations unreviewed; Setswana/Afrikaans show English |
| ST-25 | Pick your area ("Near you") | [D] NEW | partly works | set by hand | /settings/area — tests/e2e/recovered-batch-1.spec.ts (chromium pass 21 Dec 2026, Postgres 16) — province only, kept on the phone; only /events reads it |
| N31 | Accessibility and read-aloud | [D] changed | named in code, no test (unchecked) | text search | src/lib/access-prefs.js |
| ST-05 | Voice input: first-time notice | [-] MERGED into X-18 | removed or merged | list disposition | MERGED into X-18 |
| ST-06 | Messages and privacy | [D] changed | partly works | set by hand | /settings/messages-privacy — tests/e2e/recovered-batch-5.spec.ts (chromium pass 23 Dec 2026, Postgres 16) — says what the server does today; no switches for receipts, mood or counts |
| ST-07 | Turn off read receipts? | [D] keep | not found in code | text search |  |
| ST-08 | Who sees my mood ring | [D] changed | demo only | set by hand | /demo/mood-ring — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| N32 | Notifications and quiet hours | [D] changed | partly works | set by hand | /settings/notifications — tests/e2e/recovered-batch-2.spec.ts (chromium and mobile-chrome pass 22 Dec 2026, Postgres 16) — per-room switches are real (the same Notify me as Room settings); quiet hours, push, supportive messages and SMS are named on the page as not built |
| ST-09 | SMS reminders | [D] keep | not found in code | text search |  |
| S2 | Privacy centre | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| ST-10 | Research: your say | [D] changed | demo only | set by hand | /demo/research — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| ST-11 | Join a study (Tier B) | [R] changed | roadmap, not in scope now | list tag [R] |  |
| ST-12 | Interview or group consent (Tier C) | [R] keep | roadmap, not in scope now | list tag [R] |  |
| ST-13 | Leave a study | [D] changed | demo only | set by hand | /demo/research-leave — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| ST-26 | Research prompt (micro-survey) | [D] NEW | demo only | set by hand | /demo/research-question — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| ST-14 | Your data helped | [P] keep | demo only | set by hand | /demo/research-helped — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| ST-15 | Today's mood on the map | [D] changed | demo only | set by hand | /demo/mood-map — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| ST-16 | Back up my journal and goals | [D] keep | partly works | set by hand | /settings/backup — tests/e2e/recovered-batch-2.spec.ts (chromium and mobile-chrome pass 22 Dec 2026, Postgres 16) — says there is no backup and points to the journal export; no backup service exists and goals cannot be exported |
| ST-17 | Dead-zone forecast | [D] keep | demo only | set by hand | /settings/dead-zone — tests/e2e/recovered-batch-8.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — nothing records sync times, so no switch; says what works now |
| ST-18 | Who can see my details | [P] keep | demo only | set by hand | /demo/my-details — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| N33 | Access log | [P] changed | not found in code | text search |  |
| N34 | Consent receipts | [P] keep | named in code and tests (unchecked) | text search | src/lib/server/receipts.ts, src/routes/privacy/receipts/+page.server.ts, tests/e2e/consent-receipts.spec.ts |
| ST-19 | Receipt detail | [P] keep | named in code and tests (unchecked) | text search | src/lib/server/receipts.ts, src/routes/privacy/receipts/+page.server.ts, tests/e2e/consent-receipts.spec.ts |
| N37 | Blocked list | [B] changed | partly works | set by hand | /settings/blocked — tests/e2e/recovered-batch-1.spec.ts (chromium pass 21 Dec 2026, Postgres 16) — his real list; no offline queue; blocks cover posts and DMs |
| N35 | Download my data | [B] changed | partly works | set by hand | /settings/download-data — tests/e2e/settings-batch-11-part1.spec.ts (chromium pass 19 Dec 2026, production build) — real /api/me/export; no re-confirm step |
| ST-20 | Sponsor code | [D] changed | demo only | set by hand | /bookings/sessions — tests/e2e/recovered-batch-7.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — section of the free sessions page; no code checker, so no code box |
| ST-21 | PIN and quick exit | [D] changed | demo only | set by hand | /demo/pin-and-exit — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| ST-22 | Shared phone check-up | [P] changed | partly works | set by hand | /settings/shared-phone — tests/e2e/recovered-batch-3.spec.ts (chromium and mobile-chrome pass 22 Dec 2026, Postgres 16) — real state per row; the PIN is not asked for, and quick exit, neutral icon and leave-no-trace are not built, so no 'all done' line |
| ST-24 | Choose an app icon | [D] NEW | demo only | set by hand | /demo/app-icon — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| N39 | Devices and sessions | [P] keep | not found in code | text search |  |
| N40 | Change passphrase / new recovery codes | [P] changed | partly works | set by hand | /recover — tests/e2e/recover-early-words.spec.ts, tests/tier1/identity-consent.test.ts — a new passphrase and five new codes work with a recovery code; not from Settings with the old passphrase |
| N41 | About and legal | [B] keep | partly works | set by hand | /settings/about — tests/e2e/settings-batch-11-part1.spec.ts (chromium pass 19 Dec 2026, production build) — company and IO details NEEDS-SOURCE |
| ST-27 | Contact us | [P] NEW | not found in code | text search |  |
| N38 | Log out | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| N36 | Delete my account | [B] changed | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| ST-23 | Deletion pending | [D] changed | not found in code | text search |  |
| N104 | Goodbye | [D] changed | partly works | set by hand | /goodbye — tests/e2e/onboarding-batch-04-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) |
| BM-26 | Awards (in Profile) | [D] moved from §3; renamed | not found in code | text search |  |
| BM-27 | Cast a vote | [P] moved from §3 | demo only | set by hand | /better-man/courses/awards — tests/e2e/recovered-batch-8.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — no vote on the server, so no ballot; finishers vote once a year (operator, 24 Dec) |
| BM-28 | Vote saved and results | [P] moved from §3 | demo only | set by hand | /better-man/courses/awards — tests/e2e/recovered-batch-8.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — section of the course awards page; no winner shown, none exists |

## §7 Grootman (mentor) journey

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| GM-01 | Become a grootman | [P] changed | demo only | set by hand | /grootman/become — tests/e2e/grootman-demo.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — what a grootman is and what it asks; nothing stored |
| GM-49 | Become a grootman later (pay-it-forward card) | [D] NEW | demo only | set by hand | /grootman/demo/later — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| GM-02 | Grootman application | [P] changed | demo only | set by hand | /grootman/become — tests/e2e/grootman-demo.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — form works on the page only; nothing is sent or kept, and it says so |
| GM-03 | Invitation from the coordinator | [P] keep | demo only | set by hand | /grootman/demo/invited — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| GM-04 | Application status | [P] changed | demo only | set by hand | /grootman/become — tests/e2e/grootman-demo.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — shows the steps after applying; no application exists |
| GM-05 | Vetting steps | [P] keep | named in code, no test (unchecked) | text search | src/routes/grootman/become/+page.svelte |
| GM-06 | Grootman notice and agreement (role consents) | [P] changed | demo only | set by hand | /grootman/demo/agree — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| N54 | Grootman onboarding and training | [P] changed | demo only | set by hand | /grootman/training — tests/e2e/grootman-demo.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — lesson titles only; content waits for a clinician |
| GM-07 | Training module | [P] keep | named in code, no test (unchecked) | text search | src/routes/grootman/training/+page.svelte |
| GM-08 | Training check | [P] keep | demo only | set by hand | /grootman/training — tests/e2e/grootman-demo.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — one example question; nobody reads the answer, and it says so |
| GM-09 | You're a grootman | [P] keep | demo only | set by hand | /grootman/demo/youre-in — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| N52 | Grootman home | [P] changed | partly works | set by hand | /grootman — tests/e2e/grootman.spec.ts, tests/tier1/grootman.test.ts — his men by handle, goals to co-sign and the help card; no check-in dates |
| GM-10 | Match suggestion | [D] changed | demo only | set by hand | /grootman/request — tests/e2e/grootman-demo.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — the man's side: theme and language only; no coordinator receives it |
| GM-11 | My men | [P] changed | partly works | set by hand | /grootman — tests/e2e/grootman.spec.ts, tests/tier1/grootman.test.ts — same page as N52; a row per man with goals shared; no last message or next check-in |
| N53 | Mentee view (limited) | [P] changed | partly works | set by hand | /grootman — tests/e2e/grootman.spec.ts, tests/tier1/grootman.test.ts — /grootman/[id]: only the goals he shared; no message, task or check-in buttons |
| GM-12 | Mentee conversation | [D] changed | demo only | set by hand | /grootman/demo/talk — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| GM-13 | Plan a check-in | [P] keep | demo only | set by hand | /grootman/demo/check-in — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| GM-47 | Set a task (grootman) | [D] NEW | demo only | set by hand | /grootman/tasks — tests/e2e/grootman-demo.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — shows what he would get; nothing is sent; the fixed task list is not written |
| GM-14 | Voice call | [R] keep | roadmap, not in scope now | list tag [R] |  |
| GM-15 | Crews I guide | [D] keep | demo only | set by hand | /grootman/crews — tests/e2e/grootman-demo.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — one made-up crew |
| GM-16 | Crew huddle: guide view | [D] changed | demo only | set by hand | /grootman/crews — tests/e2e/grootman-demo.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — the three questions; no huddle to open or close |
| GM-17 | Crew reports (guide view) | [P] changed | demo only | set by hand | /grootman/demo/crew-reports — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| GM-18 | Rally words waiting (grootman on duty) | [D] keep | demo only | set by hand | /grootman/demo/rally-words — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| GM-19 | Co-sign requests | [P] keep | partly works | set by hand | /grootman — tests/e2e/grootman.spec.ts, tests/tier1/grootman.test.ts — co-sign from /grootman/[id]; no separate list |
| N117 | Co-sign request (co-signer's view) | [D] changed | partly works | set by hand | /better-man/plans/cosign/* + /grootman/[id]/cosign/[shareId] — tests/e2e/plans-batch-12-part2.spec.ts + tests/unit/plans.test.ts (DB co-sign loop) (chromium pass 19 Dec 2026, production build) — only a grootman can co-sign; no Seen / decline / change co-signer |
| GM-20 | Suggest a tweak | [D] keep | demo only | set by hand | /grootman/demo/tweak — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| GM-21 | I can't co-sign this one | [P] keep | demo only | set by hand | /grootman/demo/cant-cosign — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| GM-22 | Co-signed goal progress | [P] keep | demo only | set by hand | /grootman/demo/progress — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| GM-23 | "I'm worried about him" (grootman) | [D] keep | not found in code | text search |  |
| GM-24 | Worried flag sent | [D] keep | not found in code | text search |  |
| GM-25 | If he's in danger: hand-off card | [P] changed | not found in code | text search |  |
| GM-26 | After a hand-off: support offer | [P] changed | not found in code | text search |  |
| GM-27 | Grootman rules | [P] changed | demo only | set by hand | /grootman/training — tests/e2e/grootman-demo.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — the decided rules (612 list); nothing to sign yet |
| GM-28 | Grootman awards ("most likely to") | [P] changed | demo only | set by hand | /grootman/crews — tests/e2e/grootman-demo.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — one example award; suggestions cannot be sent |
| GM-29 | My pay | [P] keep | demo only | set by hand | /grootman/demo/pay — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| GM-30 | My support | [P] changed | demo only | set by hand | /grootman/support — tests/e2e/grootman-demo.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — links to help and the professionals; no coordinator messages |
| GM-48 | Grootman huddle | [D] NEW | demo only | set by hand | /grootman/demo/huddle — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| GM-31 | What's recorded about me | [P] changed | demo only | set by hand | /grootman/demo/your-record — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| GM-32 | Pairing ended or he asked for another | [P] changed | demo only | set by hand | /grootman/demo/pairing-ended — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| GM-33 | Paused while a report is reviewed | [P] changed | demo only | set by hand | /grootman/demo/paused — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| GM-34 | Take a break | [P] keep | demo only | set by hand | /grootman/support — tests/e2e/grootman-demo.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — shows what would happen; nothing changes |
| GM-35 | Step back | [P] changed | demo only | set by hand | /grootman/support — tests/e2e/grootman-demo.spec.ts (chromium pass 24 Dec 2026, Postgres 16) — section of the break choice; nothing changes |
| N106 | Goodbye (grootman) | [P] changed | demo only | set by hand | /moderate/demo/goodbye, /grootman/demo/goodbye — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check and open page; nothing is sent or kept |
| GM-36 | Coordinator home | [P] changed | demo only | set by hand | /admin/demo/grootman-home — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| GM-37 | Applications queue | [P] keep | demo only | set by hand | /admin/demo/grootman-applications — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| GM-38 | Applicant review and decision | [P] keep | demo only | set by hand | /admin/demo/grootman-applicant — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| GM-39 | Training progress | [P] keep | demo only | set by hand | /admin/demo/grootman-training — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| GM-40 | Match a man with a grootman | [D] changed | demo only | set by hand | /admin/demo/grootman-match — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| GM-41 | Caseloads and waitlist | [D] changed | demo only | set by hand | /admin/demo/grootman-places — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| GM-42 | "Ask for another" requests | [D] keep | demo only | set by hand | /admin/demo/grootman-another — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| GM-43 | Grootman support log | [P] keep | demo only | set by hand | /admin/demo/grootman-support — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| GM-44 | Reports about grootmen | [P] changed | demo only | set by hand | /admin/demo/grootman-reports — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| GM-45 | Breaks and step-back handovers | [P] keep | demo only | set by hand | /admin/demo/grootman-breaks — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| GM-46 | Grootman settings (open values) | [P] changed | demo only | set by hand | /admin/demo/grootman-settings — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |

## §8 Professional (pro) journey

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| PR-01 | Professional notice | [P] changed | demo only | set by hand | /expert/demo/notice — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| N42 | Professional agreement and ethics | [P] changed | demo only | set by hand | /expert/demo/agreement — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| E1 | Professional onboarding (your practice) | [B] keep | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| E2 | Verify credentials | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| PR-02 | Prove it's you: ID, live selfie, reference | [D] keep | demo only | set by hand | /expert/demo/prove — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| /mfa/enrol | Set up your second factor | [B] keep | named in code, no test (unchecked) | route exists | src/routes/mfa/enrol/+page.svelte |
| /mfa | Second-factor sign-in | [B] changed | named in code, no test (unchecked) | route exists | src/routes/mfa/+page.svelte |
| E3 | Verification status | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| PR-03 | More information needed | [P] keep | demo only | set by hand | /expert/demo/more-needed — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-04 | Not verified, and appeal | [P] keep | demo only | set by hand | /expert/demo/declined — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| N107 | Professional walk-out (verified welcome) | [P] changed | demo only | set by hand | /expert/demo/welcome — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| N49 | Professional profile editor | [P] changed | demo only | set by hand | /expert/demo/profile — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| N45 | Availability and on-call rota | [P] changed | partly works | set by hand | /expert/sessions — tests/e2e/recovered-batch-8.spec.ts (chromium pass 24 Dec 2026, Postgres 16); on-call switch on /expert — shows the times men can really ask for; a professional cannot set hours yet; no rota, shifts, caps or swaps |
| N44 | Alert settings | [D] changed | demo only | set by hand | /expert/demo/alert-settings — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| N51 | My pay | [D] changed | demo only | set by hand | /expert/demo/pay — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| E4 | Today (expert dashboard) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| PR-05 | Registration re-check | [D] keep | demo only | set by hand | /expert/demo/recheck — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-06 | Status strip and status page | [D] keep | demo only | set by hand | /expert/demo/system-status — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-07 | Incoming on-call alert | [D] changed | not found in code | text search |  |
| /expert | On-call queue | [B] changed | named in code, no test (unchecked) | route exists | src/routes/expert/+page.svelte |
| PR-08 | Why are you opening this? | [B] changed | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| N43 | Ticket detail | [D] keep | not found in code | text search |  |
| PR-09 | Lease reminder and "returned to the queue" | [D] changed | not found in code | text search |  |
| /review | Distress queue | [B] changed | named in code, no test (unchecked) | route exists | src/routes/review/+page.svelte |
| PR-10 | Distress item outcome | [D] changed | not found in code | text search |  |
| PR-11 | Worried flag check-in | [D] changed | not found in code | text search |  |
| PR-12 | Ask-first notice status | [D] changed | not found in code | text search |  |
| PR-13 | Care thread (professional side) | [D] changed | not found in code | text search |  |
| PR-14 | Ask him to share his location | [D] keep | not found in code | text search |  |
| PR-15 | Location received | [D] changed | not found in code | text search |  |
| PR-16 | Quiet after a reply | [D] keep | not found in code | text search |  |
| PR-17 | Next-morning follow-ups | [D] keep | not found in code | text search |  |
| PR-18 | Close or hand over | [D] changed | not found in code | text search |  |
| PR-51 | Shift summary | [D] NEW | demo only | set by hand | /expert/demo/shift-summary — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-19 | Practice shift | [D] keep | not found in code | text search |  |
| PR-20 | Ask an expert inbox | [D] changed | demo only | set by hand | /expert/questions — tests/e2e/expert-demo.spec.ts, tests/tier1/expert-sessions.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up questions; no question can be sent, so no Answer button |
| PR-21 | Answer a question | [D] keep | demo only | set by hand | /expert/demo/answer — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| N46 | Bookings list | [P] changed | partly works | set by hand | /expert/sessions — tests/e2e/recovered-batch-8.spec.ts, tests/tier1/expert-sessions.test.ts (chromium pass 24 Dec 2026, Postgres 16) — requests, confirmed and past from the server, confirm and decline work; no filter, funded or waitlist tag, or calendar |
| PR-22 | Booking request detail | [P] keep | partly works | set by hand | /expert/sessions — tests/tier1/expert-sessions.test.ts, tests/e2e/recovered-batch-8.spec.ts — the request, its mode, day and time, Confirm and Decline are real there; no page of its own, and no "Propose another time" |
| PR-23 | Reschedule, cancel or no-show | [P] keep | demo only | set by hand | /expert/demo/booking-change — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-24 | Details he shared with you | [D] changed | demo only | set by hand | /expert/demo/his-details — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-48 | Request journal entries | [D] NEW | demo only | set by hand | /expert/demo/ask-journal — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-49 | Shared journal entries | [D] NEW | demo only | set by hand | /expert/demo/shared-journal — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-50 | Set a task (pro) | [D] NEW | demo only | set by hand | /expert/task — tests/e2e/expert-demo.spec.ts, tests/tier1/expert-sessions.test.ts (chromium pass 24 Dec 2026, Postgres 16) — shows his card as the professional types; nothing is sent |
| PR-52 | His tool use and trends (with consent) | [D] NEW | demo only | set by hand | /expert/demo/his-tools — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-25 | Before the session | [P] changed | demo only | set by hand | /expert/prepare — tests/e2e/expert-demo.spec.ts, tests/tier1/expert-sessions.test.ts (chromium pass 24 Dec 2026, Postgres 16) — four checks in order; nothing recorded and no session starts; words clinician-unsigned |
| E5 | Session thread | [B] keep | partly works | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N47 | Session room | [R] keep | roadmap, not in scope now | list tag [R] |  |
| PR-26 | Session notes | [D] keep | demo only | set by hand | /expert/demo/notes — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-27 | AI transcript and summary sign-off | [R] changed | roadmap, not in scope now | list tag [R] |  |
| PR-28 | Export notes to my practice system | [D] keep | demo only | set by hand | /expert/demo/export-notes — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-29 | His request for his notes | [D] keep | demo only | set by hand | /expert/demo/notes-request — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-30 | Correction request from him | [P] keep | demo only | set by hand | /expert/demo/correction — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-31 | Ask for edit history | [D] keep | demo only | set by hand | /expert/demo/edit-history-ask — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-32 | Edit history received | [D] keep | demo only | set by hand | /expert/demo/edit-history — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-33 | Refer out | [D] keep | demo only | set by hand | /expert/demo/refer — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-34 | My referrals | [D] keep | demo only | set by hand | /expert/demo/referrals — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-35 | Sponsor-funded sessions | [-] REMOVED | removed or merged | list disposition | REMOVED |
| PR-36 | My lessons | [P] keep | demo only | set by hand | /expert/demo/lessons — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| N120 | Lesson authoring: SMART templates | [D] changed | demo only | set by hand | /expert/demo/lesson-steps — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-37 | Second-expert review | [P] keep | demo only | set by hand | /expert/demo/review-lesson — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-38 | Course outline drafting help | [P] changed | demo only | set by hand | /expert/demo/course-outline — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-39 | Host a live talk (Indaba) | [P] keep | demo only | set by hand | /expert/demo/host-talk — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-40 | Rally moments and pinned resources | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| N48 | Supervision | [P] keep | demo only | set by hand | /expert/demo/supervision — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-53 | Pro huddle | [D] NEW | demo only | set by hand | /expert/demo/huddle — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-41 | What the system watches | [-] MERGED into MD-21 | removed or merged | list disposition | MERGED into MD-21 |
| PR-42 | My record | [D] changed | demo only | set by hand | /expert/demo/your-record — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-43 | Exposure and breaks | [D] keep | demo only | set by hand | /expert/demo/breaks — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-44 | Awards and ratings (professional view) | [P] changed | demo only | set by hand | /expert/demo/ratings — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| N50 | CPD course | [D] changed | demo only | set by hand | /expert/demo/course-for-pros — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-45 | Pause or step back | [P] changed | demo only | set by hand | /expert/demo/pause — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-46 | Hand over open work | [P] keep | demo only | set by hand | /expert/demo/hand-over — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| N105 | Goodbye (professional) | [P] changed | demo only | set by hand | /expert/demo/goodbye — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-47 | Suspended, lapsed or removed | [P] keep | demo only | set by hand | /expert/demo/status-changed — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |
| PR-54 | A report about you | [P] NEW | demo only | set by hand | /expert/demo/report-about-you — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the professional check; nothing is sent or kept |

## §9 Moderators

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| N61 | Moderator onboarding and training [D/P] | [-] changed | demo only | set by hand | /moderate/demo/training — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| MD-26 | Join by invite link | [D] NEW | demo only | set by hand | /moderate/demo/invited — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| MD-01 | Staff notice (read and acknowledge) | [P] changed | demo only | set by hand | /moderate/demo/notice — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| MD-02 | Optional staff consents | [P] changed | demo only | set by hand | /moderate/demo/choices — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| MD-03 | Shift hub (Today) | [P] changed | demo only | set by hand | /moderate/demo/today — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| D1 | Room health | [B] keep | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MD-04 | Room rules, pins and auto-rules | [D] changed | demo only | set by hand | /moderate/demo/room-rules — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| MD-05 | Pinned posts manager | [-] MERGED into MD-04 | removed or merged | list disposition | MERGED into MD-04 |
| MD-06 | Room auto-rules | [-] MERGED into MD-04 | removed or merged | list disposition | MERGED into MD-04 |
| MD-07 | Held posts (approve or remove) | [D] changed | demo only | set by hand | /moderate/demo/held — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| MD-27 | Spam burst: hold all | [D] NEW | demo only | set by hand | /moderate/demo/burst — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| N60 | Room requests approval | [P] changed | demo only | set by hand | /moderate/demo/room-request — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| D2 | Moderator queue (mock-up) | [-] MERGED into /moderate | removed or merged | list disposition | MERGED into /moderate |
| /moderate | Reports queue | [B] changed | named in code, no test (unchecked) | route exists | src/routes/moderate/+page.svelte |
| MD-08 | Report detail | [D] changed | demo only | set by hand | /moderate/demo/report — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| MD-09 | Decision sheet (keep or remove, with reason) | [D] changed | demo only | set by hand | /moderate/demo/decide — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| MD-10 | Member actions panel [D/P] | [-] keep | demo only | set by hand | /moderate/demo/member-actions — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| MD-11 | Timeout sheet | [D] changed | demo only | set by hand | /moderate/demo/timeout — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| MD-12 | Rally requests | [D] changed | demo only | set by hand | /moderate/demo/rally — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| MD-28 | Live talk moderation | [P] NEW | demo only | set by hand | /moderate/demo/live-talk — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| MD-13 | Next-shift review of auto-opened words | [D] keep | demo only | set by hand | /moderate/demo/auto-opened — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| MD-14 | Worried-flag marker (staff view) | [D] keep | not found in code | text search |  |
| MD-15 | Edit history (staff only) | [D] keep | demo only | set by hand | /moderate/demo/earlier-versions — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| MD-16 | Send edit history to a professional | [D] changed | demo only | set by hand | /moderate/demo/send-versions — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| N56 | Appeals queue ("Ask for a second look") | [D] changed | not found in code | text search |  |
| N57 | QA second review | [D] changed | demo only | set by hand | /moderate/demo/second-review — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| D3 | Escalation | [B] changed | partly works | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N55 | Statutory report | [D] changed | demo only | set by hand | /moderate/demo/law-report — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| MD-17 | Request-abuse queue ("Something feels off") | [P] keep | demo only | set by hand | /moderate/demo/feels-off — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| N58 | Shift wellbeing: exposure counter, break prompt, end-of-shift check-in | [D] changed | demo only | set by hand | /moderate/demo/how-you-are — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| MD-18 | Shift handover | [P] changed | demo only | set by hand | /moderate/demo/handover — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| N59 | Moderators' room (private peer space) | [D] changed | demo only | set by hand | /moderate/demo/room — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| MD-19 | Policy library and runbook | [P] keep | demo only | set by hand | /moderate/demo/rules-library — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| MD-20 | Practice shift | [P] keep | demo only | set by hand | /moderate/demo/practice — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| MD-21 | What the system watches you for | [P] changed | demo only | set by hand | /moderate/demo/what-we-watch — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| MD-22 | My record | [P] changed | demo only | set by hand | /moderate/demo/your-record — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| MD-23 | Moderation log (audit trail view) | [P] keep | partly works | set by hand | /moderate/decisions — tests/e2e/moderate-decisions.spec.ts — decisions on reports, with who, why and when; not yet split by room |
| MD-24 | Moderator alert settings | [P] changed | demo only | set by hand | /moderate/demo/alerts — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| MD-25 | Access paused or removed | [P] keep | demo only | set by hand | /moderate/demo/access-changed — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| N106 | Goodbye (moderator) | [P] changed | demo only | set by hand | /moderate/demo/goodbye, /grootman/demo/goodbye — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check and open page; nothing is sent or kept |

## §10 Admin, partners, sponsors and research

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| N62 | Admin cockpit | [D] changed | partly works | set by hand | /admin — tests/e2e/staff-look.spec.ts, src/routes/admin/+page.server.ts — links and live counts; no incident or rights-request queue yet |
| N72 | Staff and roles | [P] keep | demo only | set by hand | /admin/demo/staff — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| AD-01 | Role permissions matrix | [P] changed | demo only | set by hand | /admin/demo/who-sees-what — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| AD-02 | Two-person approvals | [P] keep | demo only | set by hand | /admin/demo/two-people — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| AD-03 | Access review (join, move, leave) | [P] keep | demo only | set by hand | /admin/demo/access-review — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| AD-04 | Break-glass record | [P] changed | demo only | set by hand | /admin/demo/sealed-account — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| /verify | Verify professionals | [B] changed | named in code, no test (unchecked) | route exists | src/routes/verify/+page.svelte |
| AD-05 | Credential re-check queue | [P] keep | demo only | set by hand | /admin/demo/registration-checks — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| N112 | Professional ratings oversight | [D] changed | demo only | set by hand | /admin/demo/ratings — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| AD-06 | Grootman coordination | [-] MERGED into GM-36 | removed or merged | list disposition | MERGED into GM-36 |
| AD-07 | Audit log viewer | [P] keep | named in a test only | text search | tests/unit/prelaunch-gates-audit.test.ts |
| N73 | Audit chain verify [B tool; P screen] | [-] keep | works (checked) | set by hand | /admin/chain — tests/e2e/admin-chain.spec.ts |
| AD-18 | Decryption monitor | [P] NEW | named in code and tests (unchecked) | text search | src/lib/server/decrypt-guard.ts, src/routes/admin/decrypt/+page.server.ts, tests/e2e/admin-decrypt.spec.ts |
| N63 | Incident doc | [D] keep | demo only | set by hand | /admin/demo/incident — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| N64 | Breach flow | [D] keep | demo only | set by hand | /admin/demo/data-leak — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| N65 | Rights requests | [D] changed | demo only | set by hand | /admin/demo/rights — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| N69 | Transparency report builder | [D] changed | demo only | set by hand | /admin/demo/open-report — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| AD-08 | Verified numbers list [P screen; D rule] | [-] changed | not found in code | text search |  |
| AD-09 | Record a dial check | [P] changed | not found in code | text search |  |
| AD-19 | Dial-check audit sample | [P] NEW | demo only | set by hand | /admin/demo/number-recheck — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| N71 | Clinical rules status [B banner; P screen] | [-] keep | demo only | set by hand | /admin/demo/clinical-rules — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| N70 | Content management | [P] changed | demo only | set by hand | /admin/demo/content — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| AD-10 | Content and course sign-off [D rule; P screen] | [-] changed | demo only | set by hand | /admin/demo/sign-off — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| AD-11 | Man Power catalogue | [-] REMOVED | removed or merged | list disposition | REMOVED |
| AD-12 | Man Power code issuance | [-] REMOVED | removed or merged | list disposition | REMOVED |
| AD-13 | Man Power earn rules [D rules] | [-] changed | demo only | set by hand | /admin/demo/man-power-rules — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| AD-14 | Config | [P] changed | demo only | set by hand | /admin/demo/settings — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| N67 | System health [B monitors; D views] | [-] keep | demo only | set by hand | /admin/demo/health — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| N66 | Roster and staffing | [D] changed | demo only | set by hand | /admin/demo/roster — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| AD-15 | Load-shedding plan [D design; R build] | [-] keep | demo only | set by hand | /admin/demo/power-cuts — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| AD-16 | Demo and hallway-test controls | [D] changed | demo only | set by hand | /admin/demo/demo-switch — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| CP-01 | Partner verification review [D role; R screen] | [-] keep | demo only | set by hand | /admin/demo/partner-check — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| CP-02 | Partner listing editor | [P] changed | demo only | set by hand | /admin/demo/partner-listing — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| N123 | Partner onboarding and verification | [R] keep | roadmap, not in scope now | list tag [R] |  |
| CP-03 | Partner agreement | [R] keep | roadmap, not in scope now | list tag [R] |  |
| CP-04 | Partner webinar submission | [D] keep | demo only | set by hand | /admin/demo/partner-talk — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| CP-05 | Partner dashboard | [R] keep | roadmap, not in scope now | list tag [R] |  |
| SP-01 | Sponsor sign-in | [P] keep | demo only | set by hand | /admin/demo/sponsor-signin — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| SP-02 | Sponsor contract and pool setup | [P] keep | demo only | set by hand | /admin/demo/sponsor-setup — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| N75 | Sponsor dashboard (Tier 1) | [D] changed | demo only | set by hand | /admin/demo/sponsor-home — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| SP-03 | Sponsor codes [D codes; P screen] | [-] keep | demo only | set by hand | /admin/demo/sponsor-codes — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| SP-04 | Session pool counts | [D] changed | demo only | set by hand | /admin/demo/sponsor-sessions — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| SP-05 | Group-total report download | [P] changed | demo only | set by hand | /admin/demo/sponsor-report — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| SP-06 | General pool (CSR and grants) [D pool; P screen] | [-] keep | demo only | set by hand | /admin/demo/general-pool — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| AD-17 | Brother's fund requests | [D] NEW | not found in code | text search |  |
| RS-01 | Research console home | [D] changed | demo only | set by hand | /admin/demo/research-home — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| RS-02 | Study register and ethics gate | [D] changed | demo only | set by hand | /admin/demo/studies — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| RS-03 | Synthetic twin workspace | [D] changed | demo only | set by hand | /admin/demo/made-up-data — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| RS-08 | Coding workspace (codebook suggestions) | [R] NEW | roadmap, not in scope now | list tag [R] |  |
| RS-04 | Run on real data and disclosure check [D design; R real data] | [-] changed | demo only | set by hand | /admin/demo/check-output — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| N68 | Data releases | [D] changed | demo only | set by hand | /admin/demo/releases — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| N78 | Public release register and transparency report | [D] changed | demo only | set by hand | /demo/what-we-shared — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| N74 | Open indicators (Tier 0) | [D] changed | demo only | set by hand | /demo/open-numbers — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| N77 | Methodology and disclosure policy | [D] keep | demo only | set by hand | /demo/how-we-count — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| RS-05 | Consent tiers overview | [P] keep | demo only | set by hand | /admin/demo/who-said-yes — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| RS-06 | Research ID custodian [D separation; P screen] | [-] keep | not found in code | text search |  |
| RS-07 | R9 sub-study governance | [D] changed | demo only | set by hand | /admin/demo/health-study — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| N76 | Research request (Tier 2) | [R] keep | roadmap, not in scope now | list tag [R] |  |

## §11 Screens and states that cut across every journey

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| X-01 | Help route on every screen | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| X-02 | Back control | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| X-03 | Status line | [D] keep | not found in code | text search |  |
| N79 | Offline, queued, not sent | [D] changed | not found in code | text search |  |
| X-04 | Encrypted offline queue and sync | [D] changed | partly works | set by hand | src/lib/offline-queue.js — tests/e2e/offline-queue.spec.ts, tests/tier1/offline-queue.test.ts — check-ins and consent only; posts, reactions, messages and reports are not queued |
| N80 | Needs signal | [D] keep | partly works | set by hand | tests/e2e/sync-honest-states.spec.ts — said on each screen that needs signal; no page of its own |
| X-05 | Connected but nothing gets through ("lie-fi") | [P] keep | partly works | set by hand | tests/e2e/slow-network.spec.ts, tests/e2e/stalled-files.spec.ts — help and Home checked on a stuck line; not every screen |
| X-06 | Cold open with no signal [D fix] | [-] changed | works (checked) | set by hand | src/service-worker.ts — tests/e2e/offline-cold-open.spec.ts — G63 changed the worker; review pending. No real phone used |
| X-07 | Phone mode indicator | [D] keep | not found in code | text search |  |
| X-08 | Low-battery offer | [D] keep | not found in code | text search |  |
| X-09 | Dead-zone forecast and "get ready" [D forecast; P prefetch] | [-] keep | skeleton only: hidden, not built (still to do) | set by hand | /settings/dead-zone — src/routes/settings/dead-zone/+page.svelte, tests/e2e/a11y.spec.ts — says plainly that nothing learns his signal times yet |
| X-10 | Power cut (load-shedding) state [D design; R build] | [-] changed | demo only | set by hand | /demo/power-cut — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| N81 | Busy page (server under strain) | [B] changed | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| N82 | Update available | [P] keep | partly works | set by hand | /system/update-available, storage-cleared, maintenance — tests/e2e/system-batch-20-part1.spec.ts (chromium pass 19 Dec 2026, production build) — pages work; nothing detects the condition yet |
| N83 | Storage cleared by the phone | [P] keep | partly works | set by hand | /system/update-available, storage-cleared, maintenance — tests/e2e/system-batch-20-part1.spec.ts (chromium pass 19 Dec 2026, production build) — pages work; nothing detects the condition yet |
| X-11 | Edited on two phones | [R] keep | roadmap, not in scope now | list tag [R] |  |
| X-32 | Install to home screen | [-] MERGED into ON-01 | removed or merged | list disposition | MERGED into ON-01 |
| N6 | Session expired or signed out elsewhere | [P] changed | partly works | set by hand | /session-expired — tests/e2e/onboarding-batch-04-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) — nothing links to it yet |
| X-12 | Staff idle sign-out | [D] keep | demo only | set by hand | /moderate/demo/still-there — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| +error | Something went wrong | [B] keep | named in code, no test (unchecked) | route exists | src/routes/+error.svelte |
| X-13 | Notification permission prompt | [P] keep | demo only | set by hand | /demo/message-ask — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| X-14 | Lock-screen notification text | [D] changed | demo only | set by hand | /demo/locked-phone — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| X-15 | Page not found (404) | [P] keep | named in code and tests (unchecked) | text search | src/routes/+error.svelte, tests/e2e/saved-pages.spec.ts |
| N84 | Maintenance | [P] keep | partly works | set by hand | /system/update-available, storage-cleared, maintenance — tests/e2e/system-batch-20-part1.spec.ts (chromium pass 19 Dec 2026, production build) — pages work; nothing detects the condition yet |
| N85 | Empty states for every list [B some; D all] | [-] keep | partly works | set by hand | tests/e2e/empty-states.spec.ts — main member screens; not every list checked |
| X-16 | Language switcher and its effects [B/D] | [-] changed | partly works | set by hand | /settings/language — tests/e2e/languages.spec.ts — five languages listed, missing words marked; no native speaker has checked any |
| X-17 | Read-aloud control | [D] keep | partly works | set by hand | src/lib/access-prefs.js — tests/e2e/access-settings.spec.ts — reads aloud with the phone's own voice; no speed or pause control checked |
| X-18 | Voice input and first-use notice [D voice; P notice] | [-] changed | demo only | set by hand | /demo/voice — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| X-19 | Accessibility baseline [B/D] | [-] changed | partly works | set by hand | tests/e2e/a11y.spec.ts, tests/e2e/scan-steps.spec.ts — automated checks only; TalkBack and a real phone are human tasks |
| X-33 | Offline placeholder art | [D] keep | demo only | set by hand | /demo/no-picture — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| X-20 | Notification badge (batched) | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| X-21 | Toasts and confirmations | [D] changed | not found in code | text search |  |
| X-22 | "Did that help?" sheet | [D] changed | demo only | set by hand | /demo/did-it-help — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| X-25 | Consent receipt | [P] keep | partly works | set by hand | /privacy/receipts — tests/e2e/consent-receipts.spec.ts — a page of receipts; no receipt at the moment of the change, no download |
| X-36 | Role consents (staff) | [D] NEW | demo only | set by hand | /moderate/demo/choices — tests/e2e/demo-pages.spec.ts — same page as MD-02 |
| X-37 | Make it work for me (staff customisation) | [D] NEW | demo only | set by hand | /demo/make-it-yours — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| X-38 | Applicant waiting room | [D] NEW | demo only | set by hand | /demo/waiting-room — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| X-39 | Demo tour (applicants) | [D] NEW | demo only | set by hand | /demo/look-around — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| X-40 | Public Majita wall (read-only, applicants) | [D] NEW | demo only | set by hand | /demo/read-the-wall — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, open page; nothing is sent or kept |
| X-41 | Flexes (team board, opt-in) | [D] NEW | demo only | set by hand | /moderate/demo/flexes — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| X-42 | Cross-role huddle | [D] NEW | demo only | set by hand | /moderate/demo/team-huddle — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the moderator check; nothing is sent or kept |
| X-26 | "Not an emergency service" notice [P app; D website] | [-] changed | partly works | set by hand | /settings/about — tests/e2e/settings-batch-11-part1.spec.ts — the line is on the About page; beside the help numbers it belongs to the Crisis builder |
| X-27 | Who runs this app [D fix] | [-] keep | works (checked) | set by hand | /settings/about — tests/e2e/settings-batch-11-part1.spec.ts — company name and number left out until known |
| X-28 | DEMO DATA badge and synthetic-data banner | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| X-29 | Demo crisis ticket label | [D] keep | not found in code | text search |  |
| X-30 | Practice marker (staff) | [P] keep | demo only | set by hand | /moderate/demo/practice — tests/e2e/demo-pages.spec.ts — the marker shows on the practice page only; not on every practice item |
| X-23 | Unsigned clinical rules banner (staff) | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| X-24 | Staff status strip | [P] keep | demo only | set by hand | /expert/demo/system-status, /admin/demo/health — tests/e2e/demo-pages.spec.ts — made-up answers; no live strip |
| X-31 | PIN lock and quick exit | [D] keep | skeleton only: hidden, not built (still to do) | set by hand | /lock/pin, /lock/unlock — tests/e2e/onboarding-batch-04-part2.spec.ts — PIN lock not switched on (operator item); no quick-exit button |
| X-34 | No-JavaScript route to help | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| X-35 | Known defect: the false "numbers re-checked" notification [B · defect, to remove] | [-] changed | works (checked) | set by hand | src/lib/mockup-runtime/wire.js — tests/e2e/honest-copy.spec.ts — the false line is removed before it is shown |

## §12 Channels outside the app: WhatsApp and USSD

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| CH-W1 | WhatsApp menu (front door) [D surface; P screen] | [-] NEW | demo only | set by hand | /admin/demo/wa-menu — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| CH-W2 | WhatsApp: what is MCSA + install link [D surface; P screen] | [-] NEW | demo only | set by hand | /admin/demo/wa-about — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| CH-W3 | WhatsApp: distress message in → fixed help block only [D surface; P screen] | [-] NEW | not found in code | text search |  |
| CH-W4 | WhatsApp: event notice and opt-out [D surface; P screen] | [-] NEW | demo only | set by hand | /admin/demo/wa-event — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| CH-U00 | USSD start [D draft; R build] | [-] NEW | demo only | set by hand | /admin/demo/ussd-start — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| CH-U01 | USSD 1 Help now [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U02 | USSD 1.1 Show help numbers [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U03 | USSD 1.2 A counsellor calls me (+ done) [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U04 | USSD 1.3 Someone else is in danger [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U05 | USSD 1.4 Things are hard at home [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U06 | USSD 2 Meet-ups: pick province [D draft; R build] | [-] NEW | demo only | set by hand | /admin/demo/ussd-province — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| CH-U07 | USSD 2 Meet-ups: town and events + SMS reminder [D draft; R build] | [-] NEW | demo only | set by hand | /admin/demo/ussd-meetups — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| CH-U08 | USSD 3 A small step today [D draft; R build] | [-] NEW | demo only | set by hand | /admin/demo/ussd-step — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| CH-U09 | USSD 4 Talk to a grootman [D draft; R build] | [-] NEW | demo only | set by hand | /admin/demo/ussd-grootman — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| CH-U10 | USSD 4.1 Ask a grootman to call me [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U11 | USSD 4.2 Crews that meet near me [D draft; R build] | [-] NEW | demo only | set by hand | /admin/demo/ussd-crews — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
| CH-U12 | USSD 5 Language [D draft; R build] | [-] NEW | demo only | set by hand | /admin/demo/ussd-language — tests/e2e/demo-pages.spec.ts, tests/unit/demo-pages.test.ts (chromium pass 24 Dec 2026, Postgres 16) — made-up content, behind the admin check; nothing is sent or kept |
