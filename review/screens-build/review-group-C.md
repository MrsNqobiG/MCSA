# Report — group C (messages, safety tools, worried, net, profile, for-family; batches 08–09)

Limitations first: I did not run e2e tests, the build or audits (per the brief). Every kept screen except N10 Block and the N9 report sheet is **demo only**: there is no server store behind it. N10 and N9 now call real APIs (`/api/dm`, `/api/reports`), but only Playwright with mocked responses exercises that. Nothing was tested against a real database. I removed copy rather than source it wherever it carried Gemini's "Δ" decision numbers or invented facts.

## 1. File table

| File | Result |
|---|---|
| config/messages-safety.v0.json | FIXED: now holds only ms18/ms19/ms24 copy (+ `unknownSource`). Δ refs gone. Removed the false "Logged in the audit chain" line, the Net source, and copy for every dropped screen. The ms20/21/23 appeal and booking copy went once those pages stopped importing it. |
| config/net.v0.json | DROPPED: rule 4/5 (His Net has no backend). Also a §12.5 item: its "Net members DM directly" rule contradicts the DM safety design in dm.ts. |
| config/profile-settings.v0.json | FIXED: only n27/pf01/pf02/pf06 remain. Removed the Man Power points scheme (invented values), pf07 (named a real professional body on a demo person, plus a "free sponsor-funded pool") and the phone-mode copy. Δ refs gone. "What counts" is now ⟦OPEN-OPERATOR⟧. |
| config/safety-tools.v0.json | DROPPED: imported by nothing. Its copy also promised a clinician on-call rota would get worry flags (not built). |
| config/session-thread.v0.json | DROPPED: no app user. Claimed clinical-store encryption that nothing does. |
| src/lib/block-filter.js | FIXED: removed Gemini's duplicate SQL predicate (the server keeps its own in post-access.ts). `filterBlockedItems`/`isBlockedBetween` kept (majita.js uses them). |
| src/lib/components/MessageActionsSheet.svelte | DROPPED: its only user (MS-05) was dropped, and its edit/delete targets were fake. |
| src/lib/components/PostActionsSheet.svelte | FIXED: the "care team" promise was removed and the worried link goes to `/worried`. It is a menu only; the mounting page decides what is real. |
| src/lib/components/ReadReceiptsOffSheet.svelte | DROPPED: no user left (my MS-09 page and settings/messages-privacy are both gone). No read-receipt setting exists on the server. |
| src/lib/components/ReportSheet.svelte | FIXED and now real: POST `/api/reports` {kind, ref, reason} with a 12 s timeout. It shows "sent" (MS-15 inline) only on `{ok:true}`. Signed out, not found, rate-limited and offline each say nothing was sent. With no `ref` it says "not connected on this screen" and Send stays disabled. Self-contained (no longer imports posts-rally-wins). The worry split goes to /worried. |
| src/lib/components/SessionThreadPanel.svelte | DROPPED (after an honest rewrite): its only user `/pro/sessions/[id]` was dropped. Gemini's version faked "Sent" and "Flag for supervision". |
| src/lib/messages-notices.js | FIXED: only `MESSAGES_NOTICES` and `buildWhySeeingExplanation` remain. An unknown source now says so instead of defaulting to a made-up reason. The appeal, booking, delete, notification-ask and lock-screen helpers were removed (no users left; the appeal one claimed an audit entry). |
| src/lib/messages-safety.js | DROPPED: every user was dropped. It also used another group's heavy-words list on DM notes. |
| src/lib/net.js | DROPPED: no backend for His Net. |
| src/lib/profile-settings.js | FIXED, **stays**: `PROFILE_SETTINGS`, `AREA_STORAGE_KEY` (events page), `buildDaysShowedUpSummary`, `buildPublicProfilePreview`, `filterReachedMilestones`. Removed the second phone-mode store and the low-battery, area, autoplay, profile-edit (heavy-words import) and Man Power helpers. |
| src/lib/safety-tools.js | REWRITTEN: `cleanBlockHandle`, `blockOutcome`, `REPORT_CATEGORIES`, `buildReportReason`, `reportOutcome`. Pure helpers behind the real block and report. Removed: mute, DM heavy-words nudge, the worried flag, and the demo blocked-list key/handles. |
| src/lib/session-thread.js | DROPPED: no app user, no backend. |
| src/routes/for-family/+page.server.ts | DROPPED: empty load, no purpose. |
| src/routes/for-family/+page.svelte | REWRITTEN (ON-32): PlainNumbersBlock is replaced by the plain `/help` block. The clinician-unsigned "how to notice/talk" guidance and its read-aloud were removed. Unsourced claims removed ("free sponsor-funded", "never reports on him"). Share reports what actually happened and is disabled until mount. Copy is inline and marked ⟦COPY-UNREVIEWED⟧. |
| src/routes/messages/[id]/delete-thread, delete, edit, info | DROPPED: rule 4/5. They toasted fake success with no API. Info was a hub to dropped pages and had a dev "preview sheet" button. |
| src/routes/messages/lock-preview | DROPPED: no push or SMS exists, and the page made claims about both (rule 2/5). |
| src/routes/messages/locked (A21) | DROPPED: duplicate of the real A21 in DmListScreen. Its invented copy contradicted dm.ts (Net/crew/grootman bypass, a "Can we talk?" step). |
| src/routes/messages/mute | DROPPED: no mute backend; fake toast. |
| src/routes/messages/notices (MS-18) | FIXED: demo label made explicit. Removed the false "showing cached notices offline" line. Links only where a target exists. |
| src/routes/messages/notices/decision (MS-19) | FIXED: demo label added. The reason and length are no longer read from the URL (a crafted link could have shown any words as an official notice). The room must match a name pattern. |
| src/routes/messages/notifications-ask | DROPPED: no push backend. It showed "Notifications enabled" even when permission was denied. |
| src/routes/messages/read-receipts | DROPPED: no server setting; fake toggle. |
| src/routes/messages/request, /sent, /received, /outcome (MS-01..04) | DROPPED: §2 DMs ship with their safety design or not at all. These faked sending and accepting a DM request ("Conversation opened for both of you") with no backend, and invented a request flow that is not in dm.ts. |
| src/routes/messages/why (MS-24) | FIXED: demo label. The settings link pointed to a missing route (now `/?screen=settings`). Δ removed. |
| src/routes/messages/worried, /worried/sent (MS-16/17) | DROPPED: they faked sending to a "care team" and imported PlainNumbersBlock and the missing /help/someone-else. Merged into the honest /worried. |
| src/routes/net/* (7 pages) | DROPPED: no backend. "Call my net" showed "saved, will send" when nothing is saved or sent. That is a dangerous fake for a man on a hard day. PlainNumbersBlock imported. |
| src/routes/profile/avatar (PF-02) | FIXED: three-size preview of a sample preset, labelled as not his. Removed the URL-driven do-over/generation states, the "40 portraits" and Man Power claims, and links to other groups' routes. |
| src/routes/profile/awards, /results, /vote | DROPPED: an invented awards feature full of Δ refs. The vote faked "saved secretly" via localStorage. |
| src/routes/profile/days (N27) | FIXED: comment/Δ only; demo-labelled. |
| src/routes/profile/edit (N14) | DROPPED: fake save, no profile-edit API. |
| src/routes/profile/grootman (A25) | DROPPED: imported GrootmanWorryCard (Crisis team). A25 is a §12.6 stop, and the real /grootman already exists. Fake toasts. |
| src/routes/profile/man-power, /how (PF-03/05) | DROPPED: an invented points system and an invented legal citation ("CPA s35") (rule 3). |
| src/routes/profile/milestones (PF-06) | FIXED: comment/Δ only; demo-labelled. |
| src/routes/profile/preview (PF-01) | FIXED: links to the dropped edit page and settings removed; demo-labelled. |
| src/routes/profile/pros (PF-07) | DROPPED: invented facts (a free sponsor-funded pool, an "up to 3 questions" rule, a named professional body on a demo person) and many links to missing routes. |
| src/routes/safety/block (N10) | REWRITTEN and real: POST `/api/dm` {block, on:true} with timeout. Says "blocked" only on ok; signed out, not found, error and timeout each say "nothing was changed". Disabled until mount. Copy limited to what the server does (DMs + two-way post filter). Undo is via the profile's real Unblock. |
| src/routes/safety/block/crew-mate (MS-13) | DROPPED: described crew behaviour after a block that isn't built. "Ask the guide to move me" linked to the leave page. |
| src/routes/safety/report-sent (MS-15) | DROPPED as a page: MS-15 is now the report sheet's real success state. The old page's "saved encrypted on this phone" was false. |
| src/routes/worried (MJ-14) | REWRITTEN: plain (no kit, no kasi, system fonts), HelpLink first. It says honestly "not connected yet — nothing is sent". Only the `/help` link block remains (PlainNumbersBlock replaced). Never routed into the report queue. No form, no decisions. |
| tests/e2e/messages-batch-08-part1.spec.ts | DROPPED: every route it covered was dropped. |
| tests/e2e/messages-batch-08-part2.spec.ts | REWRITTEN: N10 (mocked 200 / 401 / 500 / network abort; request body checked; bad handle sends nothing), MJ-14 (no writes, no form), ON-32 (share fallback, no writes), plus 320 px / axe / HelpLink-first for each. |
| tests/e2e/messages-batch-08-part3.spec.ts | REWRITTEN: MS-18/19/24 only. The appeals and /bookings/thread parts are gone. New checks: the MS-19 URL-injection guard and the MS-24 unknown source. |
| tests/e2e/profile-batch-09-part1.spec.ts | REWRITTEN: N27/PF-01/PF-02/PF-06 plus empty states. |
| tests/e2e/profile-batch-09-part2.spec.ts | DROPPED: tested only Settings pages outside this group, several of them now dropped. |
| tests/unit/batch-08-part1.test.ts | DROPPED: tested messages-safety.js (dropped). |
| tests/unit/batch-08-part2.test.ts | REWRITTEN: behaviour tests for safety-tools (handle cleaning, block/report outcome mapping, reason building, a worry is never a report) + static guards. |
| tests/unit/batch-08-part3.test.ts | FIXED: MS-24 explanation tests (incl. unknown) + static guards on MS-18/19/24 (now also require DEMO DATA). |
| tests/unit/batch-09-part1.test.ts | REWRITTEN: N27/PF-01/PF-06 behaviour + static guards (demo label; no storage or fetch). |
| tests/unit/batch-09-part2.test.ts | DROPPED: tested only other groups' Settings files and the dropped grootman page. |
| tests/unit/block-filter.test.ts | FIXED: removed the test of the deleted SQL constant. |
| tests/unit/net.test.ts, session-thread.test.ts | DROPPED with their libs. |

Replacements: PlainNumbersBlock was replaced by the plain `/help` block in /worried and /for-family. /messages/worried, /worried/sent and the net/* pages were dropped. No QuickExitButton use was found in my files. GrootmanWorryCard was dropped with profile/grootman.

Orchestrator messages handled: (1) the part3 spec has no appeals or bookings tests. (2) The ms20 copy is gone entirely, including "audit chain". (3) profile-settings.js has no phone-mode code, and it **stays** (events uses `AREA_STORAGE_KEY`). (4) None of my files import or link a dropped page or lib; I re-checked by grep.

## 2. Screens (612 codes)

| code | route | test(s) | honest status |
|---|---|---|---|
| N10 | /safety/block | e2e messages-batch-08-part2; unit batch-08-part2 | partly (real API; e2e uses mocks; never run against a real DB here) |
| N9 | ReportSheet (mounted by /posts/[id], other group) | unit batch-08-part2 (outcome mapping) | code-only for this group (no route of mine mounts it). /posts/[id] does not pass `ref`, so there it shows "not connected". |
| MS-15 | ReportSheet success state | unit batch-08-part2 | code-only (same reason) |
| MJ-14 | /worried | e2e part2; unit part2 | partly: honest stub. Sending a worry is NOT connected. |
| ON-32 | /for-family | e2e part2 | partly (static info + share) |
| MS-18 | /messages/notices | e2e part3; unit part3 | partly: demo only (no notice store) |
| MS-19 | /messages/notices/decision | e2e part3; unit part3 | partly: demo only |
| MS-24 | /messages/why | e2e part3; unit part3 | partly: demo only (notifications carry no source) |
| N27 | /profile/days | e2e profile-09-part1; unit 09-part1 | partly: demo only |
| PF-01 | /profile/preview | e2e; unit | partly: demo only |
| PF-02 | /profile/avatar | e2e | partly: demo only (sample preset, not his avatar) |
| PF-06 | /profile/milestones | e2e; unit | partly: demo only |
| MJ-10/11 | PostActionsSheet (mounted by /posts/[id]) | none of mine | code-only |

Not built (dropped): A21 duplicate (the real one exists), MS-01..09, MS-11, MS-12, MS-13, MS-16, MS-17, MS-25, MS-26, MS-27, N14, PF-03, PF-05, PF-07, A25 profile copy, BM-26/27/28, N15/N16/N17/HP-16/HP-17 (His Net), E5 panel, ST-07.

## 3. Operator items
- **§12.5 / design:** Gemini's "Can we talk?" request flow and the "Net members / crew mates / grootman pair DM directly" rule contradict the locked DM safety design (dm.ts: earned unlock + met in a room). Both were rejected. If wanted, they need an operator decision plus server work.
- His Net ("Call my net" peer alert on a hard day) needs a backend and a safety design, crisis-adjacent, before any screen.
- "I'm worried about him" needs a real care route, separate from the report queue, with clinician sign-off on what happens next. Right now /worried says it is not connected.
- ⟦OPEN-OPERATOR: which actions count as showing up⟧ (N27); ⟦OPEN-OPERATOR: default timeout length⟧ (MS-19).
- ⟦CLINICIAN-UNSIGNED⟧ family guidance ("how to notice and how to talk", in config/onboarding.v0.json on32): removed from the public page until a clinician signs it.
- ON-32 public description of MCSA is ⟦COPY-UNREVIEWED⟧. "Free, sponsor-funded sessions" was not sourced and was removed: ⟦NEEDS-SOURCE: approved public description⟧.
- Man Power points, course awards, the sponsor pool and the "3 open questions" rule: all invented by Gemini and dropped. They need an operator spec if wanted.
- A25 grootman profile is a §12.6 stop; Gemini's version was dropped (the real /grootman exists).

## 4. Out-of-scope needs (other groups)
- `src/routes/posts/[id]/+page.svelte`: pass `kind: 'post', ref: post.id` to ReportSheet, or the sheet stays "not connected". Its `blockAuthor` only toasts: it should call `/api/dm` {block} or link to `/safety/block?handle=`. Its `onReportSubmitted` toast is now redundant (the sheet shows MS-15 itself).
- `tests/e2e/majita-batch-06-part2.spec.ts` (~l.59–67): expects /worried to show numbers, a `#mj14-note` form and "sent to care team". These fail by design now; rewrite to the not-connected state. `tests/unit/batch-06-part2.test.ts` /worried checks still pass.
- `tests/e2e/onboarding-batch-03-part1.spec.ts` (~l.91–105): expects numbers on /for-family and the "Public link ready to share" text. Rewrite: /for-family has a `/help` link block and a share result line.
- `tests/unit/batch-03-part1.test.ts` lists /for-family in its static checks; it should still pass.
- `config/onboarding.v0.json` on32 block: now unused by /for-family. The owning group should drop it or flag its claims.
- `src/lib/settings-privacy.js` st07 copy was kept "for ReadReceiptsOffSheet", which is now dropped. It may be dead.
- `src/lib/avatar-flow.js` (other group): PF-02 imports `AVATAR_PRESETS`. If that lib goes, PF-02 needs another sample image.
- Settings: there is no real blocked-list screen now (N37). A real one needs a GET for blocks (none exists in /api/dm). Crisis/API team.
- Tracker: update the codes above as listed. Only N10, MJ-14 and ON-32 do anything real or honest beyond demo display.

Checks: svelte-check errors in my files = **0** (warnings 0; 274 errors repo-wide, none in my files). vitest on my 4 unit files: **14 passed, 0 failed**. Grep over my files for quoted props, @html, innerHTML, console, storage, tel:/wa.me, 7+ digit runs, hex, gradient, blur: clean.
