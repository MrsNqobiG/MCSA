# Proposal: every distress review ends with an outcome (fixes F-008) · STOP for approval

*The source is the moderator spec M5 (`operator/SPEC_MODERATOR_v1.md`), its risk 4 and both calibration probes, and audit plan v3 finding F-008 (`operator/AUDIT_PLAN_v3.md`). F-008 was re-checked in code on 30 Sep 2026. This changes an existing staff page, `/review`, and adds actions, so it is proposed before it is built, like the staff-trust screens. Nothing here is built. All copy is `⟦COPY-UNREVIEWED⟧`.*

## The problem, in code
- A pre-sort hit creates **one** review item and nothing else (`src/lib/server/posts.ts:116-128`).
- On `/review` the only action is **Mark reviewed**: `src/routes/review/+page.svelte:31-34`, action `reviewed` in `+page.server.ts`, which sets `status = 'reviewed'`.
- No action raises a ticket, reaches out, refers, or records what the reviewer decided. So a man whose post showed distress can be "reviewed" with no trace of what happened next.
- **A wrong sentence on the page.** It says "The only action here is to offer help and mark this reviewed", but there is no offer-help action. The man does see a help card when he posts (`offeredHelp`); the moderator offers nothing.

## The change
Replace **Mark reviewed** with **Close with an outcome**. The reviewer picks exactly one outcome; the item closes only with one. Every outcome records who decided and when, in the clinical store, audited with ids only, as today.

| Outcome | What happens | Built now? | Who decides before build |
|---|---|---|---|
| **Bring in a professional** | Raises a crisis ticket through the existing `raiseTicket` (`src/lib/server/triage.ts:29`) with a new source `review` (not the man's own `help`), linked to the item by id. The existing broadcast, claim, lease and fallback apply unchanged | Mechanism yes, **tier no** | **[CLINICIAN]** which tier (1 = broadcast now, or 2 = next on-call). **[CLINICIAN + LAWYER]** whether his `crisis_features` consent covers a ticket raised *about* him by someone else (spec M5 open decision 1). Until answered, the button isn't shown |
| **Reach out** | Sends him one message from a fixed list of approved lines, through the staff thread rules (`dm.ts`: staff never initiate today, so this needs that rule widened for this one case) | No | **[CLINICIAN]** the wording (safe messaging). **[OPERATOR]** the exception to "staff never initiate" |
| **Refer out** | Shows directory entries (by province, language and category, including GBV services) to send him | No | Nothing to decide, but the directory has **0 published records**, so it would show "No verified services yet" until entries are dialled |
| **Suggest a grootman** | — | No | Behind the §12.6 stop (bigbro proposal); not offered |
| **Waiting — follow up at [time]** | The item stays open with a follow-up time. It moves to the top of the queue when that time passes | Yes | — (probe F) |
| **No action needed** | Closes. **A typed reason is required** (≥ 10 characters, stored in the clinical store, never in the audit log). These are sampled for second review (spec M13) | Yes | — (probe G) |

**What never changes:**
- **No enforcement verb in this queue.** There is no hide, remove, warn, mute or ban. `scripts/audit/two-queues.mjs` gains a check that fails if the review route or its server file names any of them, or any outcome not in the list above.
- The man's own help path (A7) and Tier-1 broadcast are untouched. An outcome can raise a ticket; nothing here can delay, lower or cancel one.
- Opening the queue still needs a typed reason (unchanged).

## Storage (one migration, travels alone, rollback noted)
`clinical.review_items` gains these columns:
- `outcome text CHECK (outcome IN ('professional','reached_out','referred','waiting','no_action'))`, NULL while open;
- `outcome_note text` (the required reason for `no_action`; the chosen line id for `reached_out`);
- `follow_up_at timestamptz` (for `waiting`);
- `ticket_ref uuid` (for `professional`; by value, no foreign key, as with the other cross-references).

`status` gains `'waiting'`. A CHECK makes `status = 'reviewed'` require a non-null outcome, so the database itself refuses a bare "reviewed". Existing reviewed rows keep a NULL outcome and are labelled `legacy` in reports.
- **Rollback:** drop the four columns and restore the old status CHECK.

## The page (same idiom as today: plain voice, help link first, one heading, targets ≥ 48 px, works without JS)
- Each item keeps its text, categories and GBV legal-open banner. Below them is a fieldset, "What happens next?", with one radio per available outcome, a reason field that becomes required for "No action needed", a time field for "Waiting", and a **Close** button.
- The wrong sentence is replaced with: "Choose what happens next. This queue cannot hide, remove or penalise a post."

## Tests (Tier 1, written first)
1. An item can't be closed without an outcome (form and database CHECK both refuse).
2. `no_action` without a reason is refused.
3. `professional` creates exactly one ticket through `raiseTicket`, linked by `ticket_ref`. When it's Tier 1, it broadcasts, and the existing claim/lease/fallback tests still pass unchanged.
4. `waiting` keeps the item open and re-surfaces it after `follow_up_at`.
5. No outcome touches `operational.posts` (`hidden`, `deleted_at`) or `operational.reports`: the two-queues audit, and a direct database read.
6. Every outcome records `reviewed_by`, and the audit entry carries ids only, with no reason text.
7. A member gets 403; a pending expert gets 403 (existing staff-authz).

## Questions for the operator
1. Approve this change to `/review`, with "Bring in a professional" and "Reach out" hidden until their clinician and lawyer answers arrive?
2. For "Reach out", may staff send the first message in this one case? (Today `dm.ts:68-70` never allows it.)
3. Should the `no_action` second-review sample be a fixed share (e.g. 1 in 5) or every one, until volumes are known? (A number the operator sets; empty until set.)
