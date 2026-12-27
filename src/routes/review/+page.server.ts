import { fail } from '@sveltejs/kit';
import { requireStaff, type StaffRole } from '$lib/server/authz';
import type { Actions, PageServerLoad } from './$types';
import { getPool } from '$lib/server/db';
import { auditEvent } from '$lib/server/audit';
import { recordStaffRead } from '$lib/server/staff-read';
import { reviewClosed } from '$lib/server/review-gate';
import gbv from '../../../config/gbv.v0.json';

/**
 * The DISTRESS review queue (NODE A6; GBV addendum G2). Separate from enforcement by
 * construction: this page reads only queue = 'distress' and offers no enforcement action
 * at all — there is no hide, no remove, no warn here (M6: enforcement logic never touches
 * a distress disclosure). Server-side role check; opening the queue is a logged,
 * justified privileged view (NODE C1).
 */
const REVIEWERS: readonly StaffRole[] = ['moderator', 'expert', 'admin']; // experts only once verified (authz.ts)

export const load: PageServerLoad = async ({ locals, url }) => {
  const me = requireStaff(locals, REVIEWERS, 'reviewer role');
  const closed = await reviewClosed(me.accountId); // L973: only while a colleague who may open it is on
  if (closed) return { closed, needsWhy: false, items: [], legalOpenBanner: gbv.reviewerBanner.legalOpen };
  const why = (url.searchParams.get('why') ?? '').trim();
  if (!why) return { needsWhy: true, items: [], legalOpenBanner: gbv.reviewerBanner.legalOpen };
  await auditEvent(me.accountId, 'review.queue_viewed', { reason: why.slice(0, 200) });

  const items = (
    await getPool('clinical').query(
      `SELECT id, created_at, post_ref, categories, legal_open, status FROM clinical.review_items
        WHERE queue = 'distress' AND status = 'open' ORDER BY created_at LIMIT 50`
    )
  ).rows;
  const posts = items.length
    ? (
        await getPool('operational').query(
          `SELECT p.id, p.body, p.deleted_at IS NOT NULL AS deleted, ARRAY(SELECT e.old_body FROM operational.post_edits e WHERE e.post_id = p.id ORDER BY e.edited_at) AS before, p.room_id, p.is_demo, a.handle, p.account_id::text AS author FROM operational.posts p
             JOIN operational.accounts a ON a.id = p.account_id WHERE p.id = ANY($1)`,
          [items.map((i) => i.post_ref)]
        )
      ).rows
    : [];
  // L350: each man whose post is on this screen sees this read in "Who has seen my record" (N33)
  await recordStaffRead(me, posts.map((p) => p.author as string), 'distress_review');
  // F1: what the post said before he changed it can be the very words that raised the item. Staff moderators read them here
  // (operator: edit history is staff-only); a verified expert is told there is an earlier version and to ask a moderator.
  const byId = new Map(posts.map((p) => [p.id, { body: p.body as string, handle: p.handle as string, is_demo: p.is_demo as boolean, deleted: p.deleted as boolean, changed: p.before.length > 0,
    before: me.role === 'expert' ? [] : (p.before as string[]) }])); // never the author's id
  return {
    needsWhy: false,
    legalOpenBanner: gbv.reviewerBanner.legalOpen,
    items: items.map((i) => ({
      id: i.id as string,
      at: (i.created_at as Date).toISOString(),
      categories: i.categories as string[],
      legalOpen: i.legal_open as boolean,
      post: (byId.get(i.post_ref) ?? null) as { body: string; handle: string; is_demo: boolean; deleted: boolean; changed: boolean; before: string[] } | null
    }))
  };
};

export const actions: Actions = {
  reviewed: async ({ locals, request }) => {
    const me = requireStaff(locals, REVIEWERS, 'reviewer role');
    if ((await reviewClosed(me.accountId)) === 'course') return fail(409, { message: 'A colleague is on shift and has this queue now. Nothing changed.' });
    const id = String((await request.formData()).get('id') ?? '');
    if (!id) return fail(400, { message: 'missing id' });
    await getPool('clinical').query(
      `UPDATE clinical.review_items SET status = 'reviewed', reviewed_by = $2, reviewed_at = now() WHERE id = $1 AND status = 'open'`,
      [id, me.accountId]
    );
    await auditEvent(me.accountId, 'review.marked_reviewed', { itemId: id });
    return { done: id };
  }
};
