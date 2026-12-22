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
