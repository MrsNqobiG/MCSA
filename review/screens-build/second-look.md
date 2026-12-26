# Second look at the dropped Gemini pages (21 Dec 2026)

**Recovered so far (batch 1, G28):** `settings/blocked`, `settings/blocked/unblock`, `settings/area`, `profile/pros`.

**Batch 2 (G34):** `messages/[id]/info`, `settings/notifications`, `welcome/ready`, `settings/backup`.

**Batch 3 (G36):** `profile/edit`, `settings/shared-phone`, `better-man/downloads`, `messages/lock-preview`, `settings/low-battery`.

**Batch 4 (G44):** `public/faq`, `public/glossary`, `public/guidelines`, `avatar/pick`, `messages/notifications-ask`.

**Batch 5 (G45):** `welcome/customise`, `settings/phone-mode/fine-tune`, `messages/read-receipts`, `settings/messages-privacy`, `profile/man-power/how`.

**Batch 6 (G49):** `avatar/making`, `avatar/do-over`, `avatar/do-over/vote`, `avatar/do-over/result`, `messages/mute`.

**Batch 7 (G51):** `bookings/sessions` (also `settings/sponsor-code` and `bookings/waitlist`), `bookings/session`, `bookings/share-details`, `bookings/refer`.

**Batch 8 (G58):** `welcome/invite`, `settings/dead-zone`, `better-man/courses/awards` (from `profile/awards/vote` and `results`), `expert/sessions` (from `pro/availability`).

**Batch 9 (G59), the mentor pages:** `grootman/become` (from `apply`), `request` (from `request` and `profile/grootman`), `training`, `support` (from `support`, `availability` and `crew-guide/handover`), `crews` (from `crew-guide`, `rota`, `goal` and `awards`), `tasks`. `mentee/[handle]` already exists as `grootman/[id]`. Left out: `crew-guide/moves`, `linkups` and `reachout`, which act on real men and have no server.

**Not recovered: `bookings/thread` and `welcome/notifications`.** A man can already message a professional, and `messages/notifications-ask` already covers the second.

**Not recovered, because PR 5 has built the real thing:** `bookings/reminders`, `first-questions`, `feedback` and `share`; `messages/edit`, `delete` and `delete-thread`; `safety/block/crew-mate`; `profile/awards` and `man-power`; `settings/contact` and `devices`; `welcome/first-crew`.

**Held back:** `welcome/pin-offer` and `welcome/phone-safety` until the app really asks for the PIN; `welcome/back` is a banner on the home feed (Δ055), not a page.

Every page marked "dropped" in `dispositions.md`, except those Crisis is rebuilding. The tables below are the plan; only the pages named above are built.

It was sorted from the review-group reports, the pages' headings, stored keys and network calls, the 612 list and the current routes and endpoints. Not every page was re-read in full; each is read again before it is rebuilt.

334 dropped files = 56 being rebuilt by Crisis + 165 pages + 113 supporting files (components, libraries, configs, loaders, tests). A supporting file comes back only if a recovered page needs it.

| Result | Pages |
|---|---|
| Recover | 68 |
| Duplicate: we already have it | 31 |
| Stays out for now: mentor pages (§12.6 proposal first) | 16 |
| Stays out for now: ask the Crisis builder first | 18 |
| Stays out | 32 |
| **Total** | **165** |

The 612 code is the list's own code for the screen. Gemini's codes were often wrong, so some differ from the page's label. "none" means the page is not on the list, or Gemini used a code that belongs to another screen.

Rules for every recovered page: keep the layout and wording, use our stores, endpoints and components, label demo data on the page, never show a success that did not happen, and add its own spec.

## Recover (68)

| Page | 612 | What has to change |
|---|---|---|
| `/avatar/do-over` | ON-21 | Demo. Use the real ReportSheet, not Gemini's |
| `/avatar/do-over/vote` | ON-22 | Demo. No vote endpoint; no invented counts |
| `/avatar/do-over/result` | ON-23 | Demo |
| `/avatar/making` | ON-10 | Demo. No generator exists; the wait must not be presented as real work |
| `/avatar/pick` | ON-11 | Demo. Connect to the existing avatar gallery and "Describe your avatar" |
| `/better-man/downloads` | BM-06 | Read what the service worker really holds; otherwise demo |
| `/better-man/tools/patterns` | BM-41 | Tool use must go in the encrypted private store, never plain localStorage; no share toggle |
| `/bookings/feedback` | HP-29 | Demo |
| `/bookings/first-questions` | HP-31 | Demo |
| `/bookings/refer` | N110 | Demo. No sharing of a synthetic professional with real people; no funding claim |
| `/bookings/session` | N30 | Demo. The in-app room is roadmap; no invented sign-language partner |
| `/bookings/sessions` | HP-24 | Demo. No invented pools or codes |
| `/bookings/share` | HP-30 | Demo |
| `/bookings/thread` | MS-23 | Demo. No member-side thread endpoint; nothing may say "Sent" |
| `/bookings/waitlist` | HP-25 | Demo |
| `/messages/[id]/info` | MS-05 | Real handle, "met in" and block from /api/dm; the rest demo |
| `/messages/[id]/edit` | MS-07 | Demo until there is an endpoint |
| `/messages/[id]/delete` | MS-08 | Demo until there is an endpoint |
| `/messages/[id]/delete-thread` | MS-25 | Demo until there is an endpoint |
| `/messages/lock-preview` | MS-27 | Show the app's one real lock-screen line; say plainly that push is not on |
| `/messages/mute` | MS-12 | Demo |
| `/messages/notifications-ask` | MS-26 | No permission prompt while push does not exist |
| `/messages/read-receipts` | MS-09 | Demo; the server always records reads |
| `/net` | N15 | Demo. Without the "Net members DM directly" rule |
| `/net/invite` | HP-16 | Demo. Same condition |
| `/net/invite/received` | N16 | Demo. Same condition |
| `/net/leave` | HP-18 | Demo |
| `/pro/ask-expert` | PR-20 | Demo behind a server-side expert check. Gemini's file was cut short |
| `/pro/authoring` | PR-37 | Demo behind a server-side expert check |
| `/pro/availability` | N45 | Behind a server-side expert check; on-call uses /api/expert/oncall, slots are demo |
| `/pro/sessions/[id]` | PR-25 | Demo behind a server-side expert check; no clinical content |
| `/pro/tasks/new` | PR-50 | Demo behind a server-side expert check |
| `/profile/awards` | BM-26 | Demo |
| `/profile/awards/vote` | BM-27 | Demo; no "saved secretly" |
| `/profile/awards/results` | BM-28 | Demo |
| `/profile/edit` | N14 | Avatar is real (/api/profile/avatar); other fields demo |
| `/profile/man-power` | PF-03 | Demo. Only rules in the 612 list |
| `/profile/man-power/how` | PF-05 | Without the invented legal citation |
| `/profile/pros` | PF-07 | Bookings are real (/api/bookings); no invented pool or professional body |
| `/public/faq` | none | Useful wording. Keep only answers the app can prove; not on the 612 list |
| `/public/glossary` | none | Useful wording. Remove grootman and "Net" promises; not on the 612 list |
| `/public/guidelines` | none | Useful house rules, matched to the real room rules; not on the 612 list |
| `/safety/block/crew-mate` | MS-13 | The block is real; crew effects are demo |
| `/settings/area` | ST-25 | The area is stored on the phone and read by /events |
| `/settings/backup` | ST-16 | Say plainly that no backup exists yet |
| `/settings/blocked` | N37 | Blocks are real; needs a small read of the existing block table |
| `/settings/blocked/unblock` | MS-14 | Real (/api/dm) |
| `/settings/contact` | ST-27 | Demo: no endpoint. Without the client-side word list |
| `/settings/dead-zone` | ST-17 | Demo |
| `/settings/devices` | N39 | Sessions are real, but the server part is sign-in code: agree it with Crisis first |
| `/settings/low-battery` | ST-03 | Switch through the real phone mode; no hard-coded battery level |
| `/settings/messages-privacy` | ST-06 | Demo for switches the server does not honour |
| `/settings/notifications` | N32 | Per-room switches are real; quiet hours demo |
| `/settings/passphrase` | N40 | New codes are real through /recover; changing the passphrase needs sign-in code: agree with Crisis first |
| `/settings/phone-mode/fine-tune` | ST-02 | Demo unless the real mode honours the choice |
| `/settings/shared-phone` | ST-22 | Checklist that links only to pages that work |
| `/settings/sponsor-code` | ST-20 | Demo. No invented sponsors or codes |
| `/sponsor` | N75 | Demo with synthetic totals; no sponsor sign-in exists |
| `/sponsor/impact` | SP-05 | Demo. Synthetic group totals only |
| `/sponsor/pool` | SP-04 | Demo |
| `/welcome/back` | ON-24 | Real sign-in state from /api/me; no "we missed you" pressure |
| `/welcome/customise` | ON-29 | Without the health and faith goals; only settings the app really uses |
| `/welcome/first-crew` | ON-15 | Demo |
| `/welcome/invite` | ON-31 | Demo. No codes in the page; no real organisations |
| `/welcome/notifications` | ON-19 | No permission prompt while push does not exist |
| `/welcome/phone-safety` | ON-09 | Without quick exit and the weather decoy (Crisis) |
| `/welcome/pin-offer` | ON-20 | Link to the existing /lock/pin and state exactly what it does |
| `/welcome/ready` | ON-03 | Use the real service-worker state |

## Duplicate: we already have it (31)

| Page | 612 | What we already have |
|---|---|---|
| `/better-man/journal` | N119 | /journal |
| `/better-man/journal/backup` | BM-15 | settings/backup (ST-16, recovered below) |
| `/better-man/journal/entry` | BM-11 | /journal |
| `/better-man/journal/export` | BM-14 | /journal (export and delete) |
| `/better-man/plans/cosign/choose` | N116 | /better-man/plans/cosign/choose (rebuilt in G12) |
| `/better-man/plans/starters` | none | /better-man/plans/new; its starter wording can be offered there |
| `/better-man/talks` | none | /webinars (N26) |
| `/bookings/confirm` | HP-26 | /bookings/confirmation |
| `/bookings/first-booking-check` | HP-31 | bookings/first-questions (recovered below) |
| `/hub` | none | The home screen and the role doors; not on the 612 list |
| `/messages/locked` | A21 | A21 in DmListScreen |
| `/messages/worried` | MS-16 | /worried |
| `/messages/worried/sent` | MS-17 | /worried |
| `/pro` | E4 | /expert |
| `/pro/apply` | E1 | E1 and E2 (ProOnboardScreen, ProVerifyScreen) |
| `/pro/bookings` | PR-22 | /expert (bookings, backed by /api/expert/bookings) |
| `/pro/profile` | E1 | The expert's public card (/api/expert/profile) |
| `/public/privacy` | none | The POPIA screen |
| `/safety/report-sent` | MS-15 | The report sheet's success state |
| `/settings/accessibility` | N31 | /access |
| `/settings/logout` | N38 | The tested log-out in Settings |
| `/settings/research/prompt` | ST-26 | none since 23 Dec: the unused sheet was removed (G46) |
| `/system/data-saver` | none | /settings/phone-mode |
| `/system/error` | none | +error.svelte |
| `/system/no-permission` | none | +error.svelte |
| `/system/not-found` | X-15 | +error.svelte |
| `/system/rate-limited` | none | +error.svelte |
| `/system/unsupported-browser` | X-34 | The no-JavaScript route to help |
| `/welcome/codes` | N3 | The recovery-codes step of the real sign-up |
| `/welcome/join` | N2 | The real sign-up, which asks for consent first |
| `/welcome/start` | N1 | The landing page "/" |

## Stays out for now: mentor pages (§12.6 proposal first) (16)

| Page | Nearest 612 screen |
|---|---|
| `/grootman/apply` | GM-02 |
| `/grootman/availability` | GM-34 |
| `/grootman/awards` | GM-28 |
| `/grootman/crew-guide` | GM-15 |
| `/grootman/crew-guide/goal` | GM-15 |
| `/grootman/crew-guide/handover` | GM-35 |
| `/grootman/crew-guide/linkups` | GM-15 |
| `/grootman/crew-guide/moves` | GM-15 |
| `/grootman/crew-guide/reachout` | GM-15 |
| `/grootman/crew-guide/rota` | GM-16 |
| `/grootman/mentee/[handle]` | GM-11 |
| `/grootman/request` | GM-10 |
| `/grootman/support` | GM-30 |
| `/grootman/tasks/new` | GM-47 |
| `/grootman/training` | GM-07 |
| `/profile/grootman` | A25 |

## Stays out for now: ask the Crisis builder first (18)

| Page | 612 | Why |
|---|---|---|
| `/better-man/journal/share-preview` | BM-34 | Shares journal (health) entries with a pro: consent receipt and clinical access |
| `/bookings/share-details` | N28 | Real name, area and emergency contact, with consent receipts |
| `/firesides/better-man-journey` | MJ-05 | Client-side GBV decision; must use the server pre-sort and the human queue |
| `/net/call` | N17 | Crisis path: a man may rely on it on a hard day |
| `/net/call/status` | HP-17 | Crisis path |
| `/net/incoming` | N18 | Crisis path |
| `/pro/access-requests` | none | Access to a member's clinical data |
| `/pro/care-queue` | E4 | Crisis queue |
| `/pro/care-queue/[id]` | E5 | Crisis ticket |
| `/pro/sessions/[id]/notes` | PR-26 | Clinical notes |
| `/pro/supervision` | none | Clinical supervision |
| `/pro/trends/[handle]` | PR-52 | A member's tool trends: health data and consent |
| `/settings/mood-map` | ST-15 | Mood data and consent |
| `/settings/pin-exit` | ST-21 | Quick exit is Crisis work |
| `/settings/research` | ST-10 | Research consent |
| `/settings/research/leave` | ST-13 | Research consent withdrawal |
| `/settings/shared-details` | ST-18 | Consent grants and access |
| `/system/offline-queue` | X-04 | Lists crisis tickets and check-ins |

## Stays out (32)

| Page | 612 | Why |
|---|---|---|
| `/better-man/brothers-fund/status` | none | Not on the 612 list ("BM-44" is not a code); status of requests that are never sent |
| `/better-man/resources` | none | Invented titles credited to real organisations; BM-25 is a different screen |
| `/bookings/reminders` | HP-27 | Collects a phone number |
| `/events/[id]/feedback` | none | Not on the 612 list; BM-20 was removed from it |
| `/messages/request` | MS-01 | DM request flow that weakens the locked DM design |
| `/messages/request/sent` | MS-02 | Same DM request flow |
| `/messages/request/received` | MS-03 | Same DM request flow |
| `/messages/request/outcome` | MS-04 | Same DM request flow |
| `/pro/payouts` | PR-35 | Removed from the 612 list; invented pool ledger |
| `/public/accessibility` | none | Claims about large text and sign language that are untested or untrue |
| `/public/clinical-boundaries` | none | Unsourced professional-rule citation |
| `/public/conference` | none | No sourced date, place or programme to show |
| `/public/for-partners` | none | Collects work contact details with nowhere to send them; listing promises unsourced |
| `/public/for-professionals` | none | Unsourced professional-body claims |
| `/public/for-sponsors` | none | Unsourced funding and reporting promises |
| `/public/funding` | none | Unsourced company and funding claims |
| `/public/impact` | none | Invented impact figures and disclosure rules |
| `/public/press` | none | Unsourced company facts |
| `/public/safety-charter` | none | Unsourced safety claims |
| `/public/security` | none | Unsourced claims, including the six-store design |
| `/public/terms` | none | Unsourced legal text; needs a lawyer |
| `/settings/app-icon` | ST-24 | An installed web app cannot change its own icon |
| `/settings/mood-ring` | ST-08 | Who sees the mood ring is an open operator decision |
| `/settings/research/impact` | ST-14 | Invents a research outcome |
| `/settings/sms-reminders` | ST-09 | Collects a phone number |
| `/sponsor/brothers-fund` | none | Not on the 612 list; invented fund impact |
| `/system/account-locked` | none | Not on the 612 list; unsourced lockout rule |
| `/system/cookies-storage` | none | Not on the 612 list; unproven storage claims |
| `/system/security-verify` | none | Fake identity re-check |
| `/system/service-status` | none | Not on the 612 list; no source for any status |
| `/system/sync-conflict` | X-11 | Marked roadmap on the 612 list |
| `/welcome/striving` | N98 | Health and faith data in plain browser storage; consent wording unsigned |

## Professional pages, 24 Dec 2026 (G61)

Built from the 612 list in the layouts the operator picked, not from a Gemini draft: `/expert/questions` (PR-20), `/expert/prepare` (PR-25), `/expert/task` (PR-50).

More pages on one address, `/expert/demo/` (G62): PR-21, PR-23, PR-24, PR-26, PR-36, PR-37, PR-43, PR-44, PR-45, PR-46, PR-52.
