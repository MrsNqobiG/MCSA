# Report F: grootman workspace, pro workspace, ask-expert, bookings, partners, sponsor, webinars, directory detail

**Limitations first.** 24 of the 91 files are kept (2 unchanged, 22 fixed) and 67 are dropped. The only screens with a
real backend are N29, HP-26 and HP-28, which call the existing `/api/bookings` from the client with a 12 s timeout and an
error state. Ask-expert and partners are demo data and say "not connected". Webinars are demo talks with no recordings.
HP-32 can never render today: `src/lib/generated/directory.json` has 0 records, so every id returns 404. No e2e test
covers any kept page, and I did not run playwright. The page checks inside the unit tests are greps of the source; they
are not evidence that a page renders.

Orchestrator's later message (files other reviewers dropped): none of my kept files imports or links any of them (grep
clean). The `/pro`, `/sponsor` and grootman-workspace pages are dropped here for the same reason the message gives: they
had client-side demo personas and no server-side authorisation.

## 1. Files

| File | Result |
|---|---|
| config/ask-expert.v0.json | FIXED. Removed Δ references from the copy. Marked the open-question cap and the "prefer a man" filter ⟦NEEDS-SOURCE⟧. Added `notConnected` copy. Removed the unused storage key. |
| config/bookings-flow.v0.json | FIXED (rewritten). Now holds only N29/HP-26/HP-28 copy for the real `/api/bookings`. Removed: sponsor pools, the Δ188 "reserved course", SMS and phone copy, the waitlist, first-questions, and Gemini's invented 48 h threshold and 50 min session. |
| config/partners.v0.json | FIXED. Gemini's real-sounding, place-named organisations are now "Demo …" names, with `verified:true` and suburbs removed. Dropped the traditional-healers category and its unsourced "Δ193 being researched" note. Category list marked ⟦NEEDS-SOURCE⟧. The report copy is now "not connected". |
| config/grootman-workspace.v0.json | DROPPED with the grootman workspace. It also named a real place ("Somerset West library") as an invented venue. |
| config/pro-workspace.v0.json | DROPPED with /pro. It also had an invented sponsor pool code and clinical-looking demo care tickets. |
| config/session-post.v0.json | DROPPED with its screens. It invented a "Deaf-led SASL partner" and cited "HPCSA Rule 3(2)", which is not in /docs. |
| src/lib/ask-expert.js | FIXED. Removed Δ comments. The demo answer (AI-written quasi-clinical advice) is replaced by "Demo answer, written for the prototype and not by a professional". The rules are unchanged. |
| src/lib/bookings-flow.js | FIXED (rewritten). Problems in Gemini's version: pages imported exports that did not exist; the maps URL was mangled into a markdown link and pointed at an unsourced third-party service; it validated SMS phone numbers. Now: `loadMyBookings` and `cancelMyBooking` over the existing `/api/bookings`, each with an AbortController timeout and ok / signed_out / error states; plus `cleanBookings` (boundary check), `statusLabel`, `canCancel`, and a neutral `buildCalendarIcs` (no name, no invented end time, UID sanitised against CRLF injection). |
| src/lib/directory-filter.js | KEPT unchanged. Pure, correct and capped at 64 characters. Nothing imports it yet (see §4). |
| src/lib/partners.js | FIXED. Matches the new config, adds `categoryLabel`, and the filters accept `unknown` input. |
| src/lib/grootman-workspace.js, pro-workspace.js | DROPPED with their pages. Both imported another group's untracked `onboarding-part2.js`, and pro-workspace cited the unsourced "HPCSA Rule 3(2)". |
| src/lib/session-post.js | DROPPED. HP-29, HP-30 and N110 are dropped. |
| src/routes/ask-expert/+page.svelte (HP-20) | FIXED (rewritten). Gemini's version imported another group's lib, ignored its own rules module, and toasted "Question sent" for nothing. Now: rules from the lib; Send is `disabled={!mounted}` (early-tap guard); a valid question gets an honest "not connected, nothing was sent" and the words stay in the box; plain help-out link. |
| src/routes/ask-expert/sent/+page.svelte (HP-21) | FIXED. PlainNumbersBlock replaced by the plain `/help` link. Shown as a labelled preview: "Nothing has been sent". |
| src/routes/ask-expert/[id]/+page.svelte (HP-22) | FIXED. PlainNumbersBlock replaced. An unknown id used to show question 1 silently; it now says "not here". Removed the `?state` override and the link to a dropped screen. |
| src/routes/ask-expert/mine/+page.svelte (HP-23) | FIXED. The Tabs had a props type error and are replaced by an `aria-pressed` segment. Data now comes from the lib. |
| src/routes/bookings/+page.svelte (N29) | FIXED (rewritten, wired). His real bookings via GET `/api/bookings`, with loading, signed-out, error+retry and empty states. An error is never shown as "no bookings". |
| src/routes/bookings/confirmation/+page.svelte (HP-26) | FIXED (rewritten, wired). Shows the status the server holds, so it never says "confirmed" early. Neutral .ics download. "Pick another time" when declined. |
| src/routes/bookings/change/+page.svelte (HP-28) | FIXED (rewritten, wired). Cancel goes through POST `{cancel}` after a ConfirmDialog and says "cancelled" only on server ok. The API has no reschedule, so the page says plainly that a new time means cancel and rebook. |
| bookings/confirm | DROPPED. Duplicate of HP-26 that used non-existent exports. |
| bookings/first-booking-check, first-questions (HP-31 ×2) | DROPPED. Duplicate pair; both showed a fake "Saved anonymously" with nothing stored. |
| bookings/reminders (HP-27) | DROPPED. Collects a phone number (§2 pseudonymity). Reminders are not built. |
| bookings/sessions (HP-24) | DROPPED. Sponsor codes and pools have no backend; it showed a fake "Applied" toast; its policy is unsourced Δ. |
| bookings/waitlist (HP-25) | DROPPED. No backend, a fake "joined", PlainNumbersBlock, and a missing export. |
| bookings/session (N30) | DROPPED. The in-app room is roadmap. Its text fallback was fake, and it invented a SASL partner. |
| bookings/thread (MS-23) | DROPPED. No member-side thread API, a fake "Sent", and it imported another group's `messages-notices.js`. |
| bookings/share-details (N28) | DROPPED. Collected real name, area and emergency contact, with a fake "consent receipt recorded". This is identity and consent work, so it is listed for the Crisis team. |
| bookings/feedback (HP-29), share (HP-30), refer (N110) | DROPPED. No API, fake "saved"/"shared". HP-30 imported another group's lib. N110 used `navigator.share` to send a synthetic professional's card, with an unsourced "free sponsor-funded" claim, to real people. |
| src/routes/directory/[id]/+page.svelte (HP-32) | FIXED (rewritten). Plain copy like `/directory`, with provenance per field (checked by a person / read by software), verified-on date, dial date and source link. Removed the third-party maps link and the fake "Thank you, flagged for a human re-check" report sheet. |
| src/routes/directory/[id]/+page.ts | FIXED. Gemini split `'https://' + 'wa.me/'`, which dodges a grep; it is now written as in the tracked `/directory/+page.server.ts`. Numbers are shown only when `numberState === 'dialled'`. Removed the maps query. |
| grootman/apply, availability, awards, crew-guide (+goal, handover, linkups, moves, reachout, rota), mentee/[handle] (+page.ts), request, support, tasks/new, training (17 files) | DROPPED. Reasons: (1) mentorship design beyond the approved grootman home and co-signing is a §12.6 hard stop — Gemini's own pages show a "DESIGN STOP §12.6" chip, and `config/grootman.v0.json` lists the roster and training as not built; (2) every GM code is wrong; (3) the success states were localStorage plus fake toasts; (4) `mentee/[handle]` showed mentee data from client config with no server authz, bypassing `/grootman/[id]/+page.server.ts`; (5) three pages used the Crisis-team `GrootmanWorryCard`. |
| src/routes/pro/** (19 files) | DROPPED. An expert surface with no server-side authorisation (§2): no `+page.server.ts` and outside the staff-authz prefixes. It duplicates `/expert` (E1–E5), and every PR code is wrong (e.g. PR-09 used for the care queue). The clinical pages (care-queue, care-queue/[id], sessions/[id]/notes, trends/[handle], access-requests, supervision) are listed for the Crisis team. The rest invented "HPCSA Rule 3(2)" and Δ policy. |
| src/routes/sponsor/** (4 files) | DROPPED. A partner surface with no authz, built on demo personas; it depended on another group's lib; its codes are wrong (SP-01 is "Sponsor sign-in"). |
| src/routes/webinars/+page.svelte (N5) | FIXED. Removed: the fake "Save audio for offline" (it saved nothing), the "Saved only" filter, the captions toggle (there is no stream), and the invented SASL-partner line. The "under 18" link (another group's route) is now a plain line plus the help link; the join link goes to `/`. Kept: the 18+ gate, the transcript and on-device read-aloud. It still imports `$lib/onboarding.js` and `config/onboarding.v0.json`, which another group owns. |
| src/routes/webinars/+page.server.ts | DROPPED. A no-op load. |
| src/routes/partners/+page.svelte (N121) | FIXED (rewritten). Demo label and note. Removed the unsourced healer note and the "Verified partner" claim. |
| src/routes/partners/[id]/+page.svelte (N122) | FIXED (rewritten). Two type errors. The fake "Report sent" is now an honest "not connected" with the help link. |
| src/routes/partners/[id]/+page.ts | KEPT unchanged. |
| tests/unit/batch-02-part1.test.ts | FIXED (rewritten). Removed the safety-plan half (a Crisis module not in this branch). Ask-expert behaviour plus page greps. |
| tests/unit/batch-02-part2.test.ts | FIXED (rewritten). It tested dropped helpers. Now tests bookings-flow with a fake fetch: ok, 401, 500, reject, timeout, the cancel body, server refusal, and the neutral ICS with no injection. |
| tests/unit/batch-02-part3.test.ts | FIXED (rewritten). Partners only. |
| tests/unit/directory-filter.test.ts | FIXED (rewritten). It imported a missing `filterDirectory` and put helpline numbers from `crisis-lines.json` into directory fixtures (read-only, but wrong). It also grepped `/directory` for controls the page does not have. Now: synthetic records with no numbers, testing the real API. |
| tests/unit/batch-15-part1/2, batch-16-part1/2; tests/e2e/grootman-batch-15-part1/2, pro-batch-16-part1/2 | DROPPED. They test dropped files. |

No `="{` prop quoting is left in the kept files.

## 2. Screens (612 codes)

| Code | Route | Test | Honest status |
|---|---|---|---|
| N29 | /bookings | unit batch-02-part2 (lib) | code-only. Real data via /api/bookings. No render or e2e test. |
| HP-26 | /bookings/confirmation?id= | batch-02-part2 | code-only. Real data. |
| HP-28 | /bookings/change?id= | batch-02-part2 | code-only. Real cancel; "change" means cancel and rebook. |
| HP-20 | /ask-expert | batch-02-part1 | code-only. Not connected, demo. |
| HP-21 | /ask-expert/sent | batch-02-part1 (grep) | code-only. Preview. |
| HP-22 | /ask-expert/[id] | batch-02-part1 (grep) | code-only. Demo. |
| HP-23 | /ask-expert/mine | batch-02-part1 (grep) | code-only. Demo. |
| N121 | /partners | batch-02-part3 | code-only. Demo. |
| N122 | /partners/[id] | batch-02-part3 | code-only. Demo; report not connected. |
| N5 | /webinars | none | code-only. Demo, no media. |
| HP-32 | /directory/[id] | none | code-only. 404 until directory records exist. |

None reaches `partly` until an e2e test visits it. GM-*, PR-*, SP-*, HP-24, HP-25, HP-27, HP-29, HP-30, HP-31, N28, N30,
N110 and MS-23 have no route here and should stay `not-found`.

## 3. Operator items
- Pseudonymity: SMS reminders (HP-27) are dropped. Decide whether reminders are in-app or push only.
- §12.6: Gemini's grootman workspace (apply, training, request, capacity, crew guide, awards, mentee view, tasks) needs a design proposal and your approval first.
- Should a pro workspace exist beside `/expert`? If so, it needs `$lib/server/authz` plus the existing `/api/expert/*`.
- ⟦NEEDS-SOURCE⟧ items:
  - the ask-expert cap (3 open, one per type) and the "prefer a man" filter (Δ202/Δ189 are not in /docs);
  - partner kinds and vetting, including whether traditional healers are listed;
  - sponsor pools, codes, "reserved course", the waitlist and the session length (none built, none invented in the kept files);
  - a maps or directions provider for the directory.
- Lawyer: "HPCSA Rule 3(2)" (touting) was cited by Gemini and removed. Counsel to supply it if it is needed.
- Clinician: the Ask-an-expert flow wording. Retention of questions and answers is open.
- Native speaker: none. No non-English strings were added.

## 4. Out of scope and other teams
- Crisis team:
  - N28 share-details needs a consent-gated route if it is wanted.
  - The clinical pro pages (Gemini's PR-07/09/10/11/14/52) need clinical-store routes plus authz.
  - Replacements made: PlainNumbersBlock → plain `/help` link on ask-expert HP-20, HP-21 and HP-22. The remaining PlainNumbersBlock and GrootmanWorryCard uses went with dropped files. No QuickExitButton was in the kept files.
- Other review groups:
  - `src/routes/shoutouts/new/+page.svelte:84` links to the dropped `/bookings/feedback`.
  - `tests/e2e/messages-batch-08-part3.spec.ts` visits the dropped `/bookings/thread` (MS-23).
  - `/webinars` needs `$lib/onboarding.js` (`DEMO_WEBINARS`, `formatDataMb`, `ONBOARDING_CONFIG.n5`) and `config/onboarding.v0.json` to stay.
  - `onboarding.v0.json` `n5.saslNote` invents a "Deaf-led SASL partner". I no longer render it.
- Not in my list:
  - `/directory/+page.svelte` neither links to `/directory/[id]` nor uses `directory-filter.js` (cost and walk-in filters). This is M3 directory-core work.
  - The existing `/grootman/[id]` could link to the new N117 co-sign page.
- CI / orchestrator: add `/bookings`, `/bookings/confirmation`, `/bookings/change`, the four `/ask-expert*` routes, `/partners`, `/partners/[id]`, `/webinars` and `/directory/[id]` to the e2e targets (early-tap, a11y, scan-steps). Only `/ask-expert` has a form; its Send waits for mount.
- `directory/[id]/+page.ts` builds `tel:` and `wa.me` hrefs from human-dialled records only, using the tracked list page's logic. Nothing is hand-typed.

## Checks
- svelte-check errors in my files: **0** (was 35).
- vitest on my 4 test files: **21 passed, 0 failed.**
- Forbidden-pattern grep on the kept files: clean, except the two derived tel/wa.me lines noted above.
- Not run, per the brief: git, build, playwright, audits.
