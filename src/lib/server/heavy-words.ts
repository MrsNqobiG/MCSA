import { getPool } from './db';

/**
 * L975 (MD-13): which of these posts the review queue has, or had. It answers with ids and nothing else: no words, no reason, no man.
 * It exists so that the enforcement side can LEAVE THEM ALONE: a man who may not be okay is never punished for saying so. Only ever used to
 * take things off a moderator's list and to refuse a decision, never to put anything on one.
 */
export async function withReviewQueue(postIds: readonly string[]): Promise<Set<string>> {
  if (!postIds.length) return new Set();
  return new Set((await getPool('clinical').query(`SELECT DISTINCT post_ref::text AS id FROM clinical.review_items WHERE queue = 'distress' AND post_ref = ANY($1::uuid[])`, [postIds])).rows.map((r) => r.id));
}
