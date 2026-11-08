# Claude Code brief: F-008, every distress review ends in a recorded next step

**Repo:** `C:\Users\nqobi\Projects\MCSA`, branch `build/st5`.
**Written against:** a snapshot of commit `0b0dd837`. **Before you change anything, re-verify every file:line below.** Lines may have moved. If a fact doesn't match, stop and report it.
**Size:** one unit (moderator spec M5). One migration, one server module change, one route, tests. No new dependencies.

## 1. The defect (verified in the snapshot)
- The pre-sort creates one distress review item and nothing else. See `src/lib/server/posts.ts` near line 116 (comment: "a hit → one human-review item, nothing else"). It runs only when the man has the `crisis_features` consent (`hasConsent(…, 'crisis_features')`).
- On `/review`, the only action is "Mark reviewed". See `src/routes/review/+page.svelte` (form `?/reviewed`) and `src/routes/review/+page.server.ts` (`actions.reviewed` sets `status='reviewed'`).
- **Result:** a moderator can read a man's distress and close it with **no next step and no record of what was decided.**

## 2. What must not change (LOCKED; CLAUDE.md §12.5)
1. **The crisis path stays human.** No automated decision. `clinical.review_items.automated_action` stays `CHECK (automated_action = 'none')`.
2. **The two queues stay separate.** `/review` never hides, removes, warns or reports a post. `scripts/audit/two-queues.mjs` must still pass unchanged, or be made stricter, never looser.
3. **Staff never initiate a DM with a member** (`src/lib/server/dm.ts` `mayOpen`, reason `staff_never_initiates`). Do **not** open a thread from `/review`.
4. **The man is never told he was "flagged".** No notification may mention his post, distress, a review, or any lexicon word.
5. **The audit log carries ids only.** It must not reveal a man's health state. This follows the `raiseTicket` precedent: `ticket.created` carries `{ ticketId }` only.
6. **The crisis numbers** come only from `docs/extracted/crisis-lines.json`. Never type a number.

## 3. The change

### 3a. Migration `db/migrations/0022_review_outcomes.sql` (clinical store)
Add to `clinical.review_items`:
- `outcome text` with CHECK `outcome IN ('professional','invited','referred','waiting','no_action','legacy')`.
- `outcome_reason text`.
- `follow_up_at timestamptz`.
- `ticket_ref uuid` (by value, no foreign key; same pattern as `post_ref`).
- `referral_ref text` (the directory record id).

Widen `status` to `('open','waiting','reviewed')`.

Backfill existing rows with `status='reviewed'` to `outcome='legacy'`.

Constraints:
- `status='reviewed'` ⇒ `outcome IS NOT NULL AND outcome <> 'waiting'`.
- `outcome='no_action'` ⇒ `outcome_reason` has at least 10 characters after trimming.
- `status='waiting'` ⇒ `follow_up_at IS NOT NULL`.

Code must **never** write `'legacy'`. Add a test for that.

### 3b. Five outcomes replace "Mark reviewed" (`src/routes/review/+page.server.ts`)
All actions:
- use the existing `requireStaff(locals, REVIEWERS, …)`;
- act only on `queue='distress'`;
- use `WHERE status IN ('open','waiting')`, so two moderators can't both close the same item (check `rowCount`);
- write one audit event, `review.outcome_recorded`, with `{ itemId }` only.

1. **"Bring in a professional"** (`?/professional`)
   - Re-check `hasConsent(account_ref, 'crisis_features')` **at action time**, because he may have withdrawn consent since posting.
     - If consent was withdrawn: refuse, leave the item open, and show "He has withdrawn crisis consent. Invite him to talk instead."
   - The moderator picks urgency: **"He may be in danger now"** → tier 1, or **"Needs a professional soon"** → tier 2.
   - Call `raiseTicket({ raisedBy: account_ref, source: 'manual', tier })`.
     - `raiseTicket` currently derives the tier only from `defaultTier()`, which returns `null` for `'manual'`. Add an optional `tier?: 1|2|3` to its options, **honoured only when `source === 'manual'`**, and validated against the keys of `config/triage.v0.json` `tiers`.
     - Everything else in `raiseTicket` stays as is: a tier-1 ticket still broadcasts, the timeout still applies, the lease still applies.
   - **Pass no text.** The professional sees the post through a justified, audited view. Put `{ reviewItem: id }` in the `ticket_events` meta on the clinical store only.
   - Set `outcome='professional'`, `ticket_ref=<ticketId>`, `status='reviewed'`.
   - Tag: `⟦CLINICIAN-UNSIGNED⟧`. Who may choose tier 1, and the button wording, need clinician sign-off.
2. **"Invite him to talk"** (`?/invite`)
   - Send `notify(account_ref, 'System', <line>, null)` with a **content-free** line that links to where **he** chooses to open a conversation. That's the existing help path; do not open a thread.
   - Put the line in one config file, `config/review-outcomes.v0.json`, marked `COPY-UNREVIEWED`, with a neutral placeholder along the lines of "If you ever want to talk to someone, we're here. Tap to see your options."
   - The line must not contain his post, a lexicon word, or "flag", "review" or "worried about you".
   - Set `outcome='invited'`, `status='reviewed'`.
   - **Open question for the operator, not you:** whether a system nudge counts as "staff initiating" under the Decision Record's OPEN item. Build it behind a config switch `inviteEnabled`, default **false**, and report it.
3. **"Refer to a service"** (`?/refer`)
   - The moderator picks a directory record from `$lib/generated/directory.json`. **Only** records with `numberState='dialled'` and `status='human-verified'` are selectable.
   - **The directory can be empty.** In the `0b0dd837` snapshot, `directory.json` has 0 records. When no record qualifies, hide this button and show "No verified services yet. Bring in a professional or set a follow-up." A test must cover the empty case.
   - For `legal_open` items, show the GBV routing from `config/gbv.v0.json` first.
   - Send a content-free `System` notification linking to that directory entry, with its wording in the same config file, also `COPY-UNREVIEWED`, and behind the same `inviteEnabled` switch.
   - Set `outcome='referred'`, `referral_ref=<id>`, `status='reviewed'`.
4. **"Waiting, follow up at…"** (`?/wait`)
   - The moderator picks a time between 1 hour and 72 hours ahead. Set `status='waiting'`, `follow_up_at`.
   - The queue loader shows `waiting` items again once `follow_up_at <= now()`, sorted **above** new items.
5. **"No action needed"** (`?/noaction`)
   - Requires a typed reason of at least 10 characters.
   - Set `outcome='no_action'`, `outcome_reason`, `status='reviewed'`.
   - Do **not** make this the first or default button. Order the buttons as listed here.

**Not built in this brief:** "Suggest a grootman". There is no grootman role yet; the bigbro proposal awaits approval under CLAUDE.md §12.6. Do not add it.

### 3c. UI (`src/routes/review/+page.svelte`)
- Plain copy; this is a reviewer surface with no kasi voice. Each outcome is a real `<button>` in its own `<form>`, at least 48px tall. **No gesture-only handlers**; the two-queues audit enforces this.
- Replace the line "The only action here is to offer help and mark this reviewed." with: "Choose what happens next. This queue cannot hide, remove or penalise a post."
- Confirmation dialogs must be in-page, **not** `alert` or `confirm`.
- Keep the demo and unsigned banner.

## 4. Tests (all must pass; none may be skipped)
Tier-1 tests (`tests/tier1/review-outcomes.test.ts`):
1. Setting `status='reviewed'` with no outcome is rejected by the database.
2. `no_action` with a short or empty reason is rejected.
3. `professional` with consent → one ticket; with tier 1 there's a `broadcast` event; `ticket_ref` is set.
4. `professional` after consent is withdrawn → no ticket, and the item stays open.
5. `tier` is ignored for any source other than `manual`, and `raiseTicket` behaves exactly as before for every existing caller.
6. The invite and refer notification text contains no word from `config/lexicon.v1.json`, none of flag/review/distress, and no post text.
7. With `inviteEnabled=false`, invite and refer send nothing.
8. A `waiting` item reappears after `follow_up_at` and sorts first.
9. No code path writes `outcome='legacy'`.
10. Race: two parallel outcomes on one item → exactly one succeeds.
11. Audit events for outcomes contain `itemId` and no outcome kind, category or text.

End-to-end (`tests/e2e/review-outcomes.spec.ts`): moderator signs in → gives a reason → opens the queue → brings in a professional at tier 1 → an on-call expert sees the broadcast.

Audits: `two-queues`, `staff-authz`, `store-isolation` and `log-scan` all pass. Add to `two-queues.mjs`: `/review` must not import `dm.ts` or call `openThread`.

## 5. Stop and report to the operator if
- a fact in §1 doesn't match the repo;
- any LOCKED item in §2 would have to change;
- you want a new dependency (CLAUDE.md §12.3);
- `raiseTicket`'s existing behaviour changes for any current caller.

## 6. Report back
Say which of the five outcomes are REAL, STUBBED or NOT BUILT. List every `⟦CLINICIAN-UNSIGNED⟧` and `COPY-UNREVIEWED` item added, give the test counts before and after, and confirm the four audits pass.
