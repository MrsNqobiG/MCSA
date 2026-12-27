import { fail } from '@sveltejs/kit';
import { requireStaff, type StaffRole } from '$lib/server/authz';
import type { Actions, PageServerLoad } from './$types';
import { getPool } from '$lib/server/db';
import { auditEvent } from '$lib/server/audit';
import { decideReview, openReviewNote, services } from '$lib/server/desk';
import { recordStaffRead } from '$lib/server/staff-read';
import desk from '../../../config/crisis-desk.v0.json';
import worried from '../../../config/worried.v0.json';
import gbv from '../../../config/gbv.v0.json';

/**
 * The DISTRESS review queue (NODE A6; GBV addendum G2). Separate from enforcement by
 * construction: this page reads only queue = 'distress' and offers no enforcement action
 * at all — there is no hide, no remove, no warn here (M6: enforcement logic never touches
 * a distress disclosure). Server-side role check; opening the queue is a logged,
 * justified privileged view (NODE C1).
 */
const REVIEWERS: readonly StaffRole[] = ['moderator', 'expert', 'admin']; // experts only once verified (authz.ts)

const PAGE_SIZE = 50;
/** F288: the place after the last post he saw, "<its time in microseconds>.<its id>": it still holds once that post is decided. Anything else is the start */
const PLACE = /^(\d{1,17})\.([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/;

export const load: PageServerLoad = async ({ locals, url }) => {
  const me = requireStaff(locals, REVIEWERS, 'reviewer role');
  const why = (url.searchParams.get('why') ?? '').trim();
  if (!why) return { needsWhy: true, why, total: 0, before: 0, here: '', next: null, later: 0, choices: null, items: [], legalOpenBanner: gbv.reviewerBanner.legalOpen };
  await auditEvent(me.accountId, 'review.queue_viewed', { reason: why.slice(0, 200) });

  // F288: longest waiting first (operator), and every one that waits can be reached. The list and the number are one statement, so they never disagree
  const from = async (place: RegExpExecArray | null) => (await getPool('clinical').query(
    `SELECT * FROM (SELECT id, created_at, (extract(epoch FROM created_at) * 1000000)::bigint AS at_us, post_ref, categories, legal_open, status, follow_up_at, outcome_note_enc IS NOT NULL AS has_note,
            (count(*) OVER ())::int AS total, (row_number() OVER (ORDER BY created_at, id))::int AS nth FROM clinical.review_items
        WHERE queue = 'distress' AND status = 'open' AND (follow_up_at IS NULL OR follow_up_at <= now())) q
      WHERE $1::bigint IS NULL OR (at_us, id) > ($1::bigint, $2::uuid) ORDER BY nth LIMIT ${PAGE_SIZE}`, [place?.[1] ?? null, place?.[2] ?? null])).rows;
  let place = PLACE.exec(url.searchParams.get('after') ?? ''), items = await from(place);
  if (place && !items.length) { place = null; items = await from(null); } // the rest were decided meanwhile: the longest waiting, never an empty page
  const last = items.at(-1), total = (last?.total ?? 0) as number, before = items.length ? (items[0].nth as number) - 1 : 0;
  // PR-10: put off by a reviewer, back when it is time
  const later = (await getPool('clinical').query(`SELECT count(*)::int AS n FROM clinical.review_items WHERE queue = 'distress' AND status = 'open' AND follow_up_at > now()`)).rows[0].n as number;
  const posts = items.length
    ? (
        await getPool('operational').query(
          `SELECT p.id, p.body, p.deleted_at IS NOT NULL AS deleted, p.derived_from IS NOT DISTINCT FROM 'held_unpublished' AS held, ARRAY(SELECT e.old_body FROM operational.post_edits e WHERE e.post_id = p.id ORDER BY e.edited_at) AS before, p.room_id, p.is_demo, a.handle, p.account_id::text AS author FROM operational.posts p
             JOIN operational.accounts a ON a.id = p.account_id WHERE p.id = ANY($1)`,
          [items.map((i) => i.post_ref)]
        )
      ).rows
    : [];
  // L350: each man whose post is on this screen sees this read in "Who has seen my record" (N33)
  await recordStaffRead(me, posts.map((p) => p.author as string), 'distress_review');
  // F1: what the post said before he changed it can be the very words that raised the item. Staff moderators read them here
  // (operator: edit history is staff-only); a verified expert is told there is an earlier version and to ask a moderator.
  const byId = new Map(posts.map((p) => [p.id, { body: p.body as string, handle: p.handle as string, is_demo: p.is_demo as boolean, deleted: p.deleted as boolean, held: p.held as boolean, changed: p.before.length > 0,
    before: me.role === 'expert' ? [] : (p.before as string[]) }])); // never the author's id
  return {
    needsWhy: false, why, total, before, here: place?.[0] ?? '', next: last && last.nth < total ? `${last.at_us}.${last.id}` : null, later, choices: { services: services(), hours: desk.followUpHours, invite: worried.askOn, maxLetters: desk.maxLetters },
    legalOpenBanner: gbv.reviewerBanner.legalOpen,
    items: items.map((i) => ({
      id: i.id as string,
      at: (i.created_at as Date).toISOString(),
      categories: i.categories as string[],
      legalOpen: i.legal_open as boolean,
      back: (i.follow_up_at as Date | null) !== null,
      hasNote: i.has_note as boolean,
      post: (byId.get(i.post_ref) ?? null) as { body: string; handle: string; is_demo: boolean; deleted: boolean; held: boolean; changed: boolean; before: string[] } | null
    }))
  };
};

const NOT = {
  no_outcome: 'Pick one of the choices.', gone: 'Another reviewer already decided this one.', own_post: 'This is your own post. Another reviewer must decide.',
  pick_tier: 'Pick how urgent it is.', bad_hours: `Pick ${desk.followUpHours.min} to ${desk.followUpHours.max} hours.`, no_service: 'Pick a listed service.',
  off: 'Inviting him is switched off until a clinician and a lawyer have signed it.', note_required: 'Write why no action is needed.', too_long: `That is over ${desk.maxLetters} letters.`
};
const noConsent = () => 'He has not said yes to crisis features, so his name cannot go to a professional. '
  + (worried.askOn ? 'Invite him to talk instead.' : 'Inviting him to talk is switched off for now. If someone must look again, pick Waiting: it comes back to the reviewers.');
const text = (f: FormData, k: string) => String(f.get(k) ?? '');

export const actions: Actions = {
  note: async ({ locals, request, url }) => {
    const me = requireStaff(locals, REVIEWERS, 'reviewer role');
    const itemId = text(await request.formData(), 'id');
    const r = await openReviewNote({ itemId, reviewer: me, reason: url.searchParams.get('why') ?? '' });
    return r.ok ? { noteOf: itemId, note: r.text } : fail(r.reason === 'refused' ? 403 : 400, { message: r.reason === 'reason_required' ? 'Say why you are opening this queue first. It is logged.'
      : r.reason === 'gone' ? 'That one has been decided.' : 'You cannot read that note now: reading is paused, or your reads are held for review.' });
  },
  // PR-10. A staff moderator may pick any of the five (operator, 25 Dec); whether that holds for "No action needed" is ⟦CLINICIAN-UNSIGNED⟧
  decide: async ({ locals, request }) => {
    const me = requireStaff(locals, REVIEWERS, 'reviewer role');
    const f = await request.formData();
    const itemId = text(f, 'id'), outcome = text(f, 'outcome');
    const r = await decideReview({ itemId, reviewer: me, outcome, tier: Number(text(f, 'tier')), hours: Number(text(f, 'hours')), service: text(f, 'service'), reason: text(f, 'reason') });
    return r.ok ? { done: outcome } : fail(400, { failed: itemId, outcome, reason: text(f, 'reason'), message: `Not recorded. ${r.reason === 'no_consent' ? noConsent() : NOT[r.reason]}` });
  }
};
