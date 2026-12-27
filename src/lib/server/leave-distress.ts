import type { PoolClient } from 'pg';
import { withReviewQueue } from './heavy-words';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/**
 * L976, the locked rule: enforcement never touches a distress disclosure. Ask this before anything that lands on the man who wrote a post (a removal
 * with a rule, a pause, a warning, a ban), inside the same transaction. The post is locked first, so his words can't change under the answer; a post the word list has
 * not been through counts as one the review queue has. A queue that can't be read is no answer, and no answer is a no.
 */
export async function mayLandOnHim(client: PoolClient, postId: string): Promise<'yes' | 'review_queue' | 'cannot_check'> {
  const left = await leaveAlone(client, [postId]);
  return left === 'cannot_check' ? left : left.size ? 'review_queue' : 'yes';
}
/** The same question about many posts at once (a burst): the ones to leave alone. Locked in one order, as every other writer does. */
export async function leaveAlone(client: PoolClient, postIds: readonly string[]): Promise<Set<string> | 'cannot_check'> {
  const { rows } = await client.query('SELECT id::text AS id, presort_due FROM operational.posts WHERE id = ANY($1::uuid[]) ORDER BY id FOR UPDATE', [postIds.filter((x) => UUID.test(x))]);
  try { const has = await withReviewQueue(rows.map((r) => r.id)); return new Set(rows.filter((r) => r.presort_due || has.has(r.id)).map((r) => r.id)); } catch { return 'cannot_check'; }
}
/** what the moderator reads. ⟦COPY-UNREVIEWED⟧ */
export const LEFT_ALONE = {
  review_queue: "This post is with the review queue: the man may not be okay, and a person looks after him first. So it can't be removed with a rule, and he gets no pause for it. Nothing changed. If other men should not see it, cover it for now.",
  cannot_check: "MCSA can't see right now if this post is with the review queue, so nothing was done. The report stays open. Try again in a moment."
};
/** L978: the same on the other roads. ⟦COPY-UNREVIEWED⟧ */
export const LEFT_ALONE_HERE = {
  review_queue: 'This is with the review queue: the man may not be okay, and a person looks after him first. So no rule, warning or ban lands on him for it. Nothing changed.',
  cannot_check: "MCSA can't see right now if this is with the review queue, so nothing was done. Try again in a moment."
};
