import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getPool } from '$lib/server/db';
import { auditEvent } from '$lib/server/audit';
import gbv from '../../../config/gbv.v0.json';

/**
 * The DISTRESS review queue (NODE A6; GBV addendum G2). Separate from enforcement by
 * construction: this page reads only queue = 'distress' and offers no enforcement action
 * at all — there is no hide, no remove, no warn here (M6: enforcement logic never touches
 * a distress disclosure). Server-side role check; opening the queue is a logged,
 * justified privileged view (NODE C1).
 */
const REVIEWERS = new Set(['moderator', 'expert', 'admin']);

export const load: PageServerLoad = async ({ locals, url }) => {
  if (!locals.session || !REVIEWERS.has(locals.session.role)) throw error(403, 'reviewer role required');
  const why = (url.searchParams.get('why') ?? '').trim();
  if (!why) return { needsWhy: true, items: [], legalOpenBanner: gbv.reviewerBanner.legalOpen };
  await auditEvent(locals.session.accountId, 'review.queue_viewed', { reason: why.slice(0, 200) });

  const items = (
    await getPool('clinical').query(
      `SELECT id, created_at, post_ref, categories, legal_open, status FROM clinical.review_items
        WHERE queue = 'distress' AND status = 'open' ORDER BY created_at LIMIT 50`
    )
  ).rows;
  const posts = items.length
    ? (
        await getPool('operational').query(
          `SELECT p.id, p.body, p.room_id, p.is_demo, a.handle FROM operational.posts p
             JOIN operational.accounts a ON a.id = p.account_id WHERE p.id = ANY($1)`,
          [items.map((i) => i.post_ref)]
        )
      ).rows
    : [];
  const byId = new Map(posts.map((p) => [p.id, p]));
  return {
    needsWhy: false,
    legalOpenBanner: gbv.reviewerBanner.legalOpen,
    items: items.map((i) => ({
      id: i.id as string,
      at: (i.created_at as Date).toISOString(),
      categories: i.categories as string[],
      legalOpen: i.legal_open as boolean,
      post: (byId.get(i.post_ref) ?? null) as { body: string; handle: string; is_demo: boolean } | null
    }))
  };
};

export const actions: Actions = {
  reviewed: async ({ locals, request }) => {
    if (!locals.session || !REVIEWERS.has(locals.session.role)) throw error(403, 'reviewer role required');
    const id = String((await request.formData()).get('id') ?? '');
    if (!id) return fail(400, { message: 'missing id' });
    await getPool('clinical').query(
      `UPDATE clinical.review_items SET status = 'reviewed', reviewed_by = $2, reviewed_at = now() WHERE id = $1 AND status = 'open'`,
      [id, locals.session.accountId]
    );
    await auditEvent(locals.session.accountId, 'review.marked_reviewed', { itemId: id });
    return { done: id };
  }
};
