# What the full-features build needs from the Crisis & security builder

This branch does not change the crisis path, sign-in, stores or consent. Each need below blocks a feature here.

1. **Majita map (A13), its setting (ST-15) and "You're one of N majita" (ON-18).** They need a real count of today's check-ins.
   - Needed: when a check-in is stored, add 1 to a daily count by province in the analytics store, with no account id
     (design: `docs/plan/roles-walkthrough-2026-11-10.md`, "A13 map"). Decide how a man's second check-in that day avoids counting twice.
   - Needed: a setting to leave the map, and his province if he gives one.
   - For the operator: counted unless he opts out (19 Oct text) or only if he opts in (10 Nov design). Recommended: only if he opts in, because it is health information.
   - Until then the map stays labelled as demo data.
2. **Ask an expert (M5).** His questions and the answers can hold health information, so they belong in the clinical store, which needs a table there.
3. **`tests/e2e/expert-queue-paging.spec.ts`** counts a queue that other tests also fill, so it can be off by one in a full run.
4. **A consent record for showing a Plan to a brother (F12).** Today his yes, the time and the wording version are kept with the request, and in the audit log when he asks and when he takes it back.
   - Needed if the lawyer wants it: a `plan_backer` purpose in the consent records, as the grootman share has.
5. **`/recover`: a handle typed before the page is ready is wiped.** The field uses `value={...}`, which puts the starting value back when the page's script starts (proved on `/moderate` in F17, where the moderator's own words were lost).
   - Fix: `defaultValue={form?.handle ?? ''}` in `src/routes/recover/+page.svelte`. Guard to copy: "what the moderator types before the page is ready is kept" in `tests/e2e/fireside-weekly.spec.ts`.

## From F22 (22 Dec 2026)
- `/recover` should link to `/recover/cant-get-in` (ON-25): the page exists and nothing leads to it. Recommended: one line under the form.
- `/signin` should read `?next=` (checked with `buildSignInReturnHref` in `src/lib/welcome-recovery.js`), and a session that has ended should lead to `/session-expired` (N6), which already offers sign-in and Help.
- The joining path remembers, for that browser tab only (`mcsa.quiet` in session storage, removed when he has joined or logs out), that a man opened Help from the app before joining, so he gets no fanfare. It can't tell when he opened `/help` by its address or from the story page.

## From F34 (22 Dec 2026)
- **Downloading his data (N35) and deleting his account (N36) must ask for his passphrase or passkey first** (Δ199). Needed: `POST /api/me/export` and `POST /api/me/delete` that check it on the server, with the sign-in limiter. The two pages are ready for one more field.
- F34 added a `GET` to `/api/me/delete` (the day it becomes final) and two reads before the deletion for the goodbye page. If those fail, the deletion still goes through. Please look at them when you review the file.

## From F35 (22 Dec 2026): consent receipts
- **The app's own database login can change or delete a consent record and its wording.** Recommended: a migration that takes UPDATE and DELETE on `operational.consent_records` and `operational.consent_wordings` away from `mcsa_op_role`, as 0035 did elsewhere, with a Tier-1 test that both are refused and that deleting an account still works. Until then no screen says a receipt can't be changed.
- **A change made with no signal is dated when it arrives.** Send `queuedSeconds` for `/api/consent` from the offline queue, bound it on the server, and store it as `captured_at`. The receipt says "When we got it" until then.
- **The words kept are the server's words of that moment, not always the ones on his phone** (an old page, or a change that waited). Send the wording version with each answer and store that one if it is known.
- **The same answer can be kept twice** when the reply is lost. A reference per answer with a unique index, as 0030 does, stops it.
- `keptByPath` counts every man's kept items on a shared phone. A count for the signed-in man only would let the receipts page say whose change is waiting.

## From F40 and F41 (22 Dec 2026): after a check-in, and where he is signed in
- **`src/lib/server/checkin-today.ts` reads check-in times in the clinical store, never the feeling.** Please review it. `/api/me` now uses it too: "today" was counted from midnight UTC, so until 02:00 South African time yesterday's check-in counted as today's.
- **`clinical.checkins` has no index on the man or the time.** Recommended: `(account_ref, at)` and `(at)`. The question is asked every time the app opens.
- **How long a check-in waited on a phone is kept as text in `derived_from`.** A date column of its own would be safer than reading it back from the words.
- **A man who takes back his yes to health data still counts in that day's rounded number.** Taking him out needs his consent, in one store, compared with his check-in, in another. He is told no number himself.
- **A session holds no device name and no last use** (N39 asks for "Android phone, last used today"). Recommended: one word from a fixed list, set at sign-in, and the day it was last used. Never the browser's long line, an address or a place. The page tells him to go by the sign-in time until then.
- `src/lib/server/my-sessions.ts` ends a man's other sessions. Please review it with the rest of sign-in.
- **Please do this one first: a check-in can be lost on a phone that was signed out from elsewhere, or after the 12-hour session end.** `saveOrQueue` in `src/lib/MockupApp.svelte` treats a 401 as saved. Nothing is kept, the card says he checked in, and after the heaviest face no ticket reaches a person. The help numbers still show. The same goes for a consent change, a withdrawal included. The gap is older than F41, but signing out other phones makes it more likely.
  - Recommended: treat 401 like no answer, keep it under his handle as `/not-safe` already does, and say "You are signed out. Kept on this phone; it goes when you sign in again."
