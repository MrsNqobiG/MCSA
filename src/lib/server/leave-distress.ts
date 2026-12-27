import type { PoolClient } from 'pg';
import { withReviewQueue } from './heavy-words';

/**
 * L976, the locked rule: enforcement never touches a distress disclosure. Ask this before anything that lands on the man who wrote a post (a removal
 * with a rule, a pause, a warning, a ban), inside the same transaction. The post is locked first, so his words can't change under the answer; a post the word list has
 * not been through counts as one the review queue has. A queue that can't be read is no answer, and no answer is a no.
 */
export async function mayLandOnHim(client: PoolClient, postId: string): Promise<'yes' | 'review_queue' | 'cannot_check'> {
  const p = (await client.query('SELECT presort_due FROM operational.posts WHERE id::text = $1 FOR UPDATE', [postId])).rows[0];
  if (p?.presort_due) return 'review_queue';
  try { return p && (await withReviewQueue([postId])).size ? 'review_queue' : 'yes'; } catch { return 'cannot_check'; }
}
/** what the moderator reads. ⟦COPY-UNREVIEWED⟧ */
export const LEFT_ALONE = {
  review_queue: "This post is with the review queue: the man may not be okay, and a person looks after him first. So it can't be removed with a rule, and he gets no pause for it. Nothing changed. If other men should not see it, cover it for now.",
  cannot_check: "MCSA can't see right now if this post is with the review queue, so nothing was done. The report stays open. Try again in a moment."
};
