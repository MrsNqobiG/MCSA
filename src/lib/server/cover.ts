import { getPool } from './db';
import { auditEvent } from './audit';
import { hasConsent } from './identity';
import { drop, takenByOther } from './moderation-holds';

/**
 * L977 (the operator, 27 Dec 2026: "Yes, cover it"). The CARE side: a post the review queue has or had can hurt other men, so a moderator may cover
 * it. Other men don't see it (post-access.ts); he does, with a note and the help numbers. It is never a decision about him: no rule, no notice, no
 * pause, no line in the decisions list. The care item is never closed or lowered here, and one that was already read comes back for a person.
 */
export type Moderator = { accountId: string; role: string };
const STAFF = new Set(['moderator', 'admin']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** the report needs a note; this one says nothing about him */
const CLOSED = 'With the care queue.';

export type Covered = { ok: true } | { ok: false; reason: 'forbidden' | 'not_found' | 'not_with_care' | 'not_read_yet' | 'cannot_check' | 'own' | 'taken' };

export async function coverFromReport(mod: Moderator, reportId: string): Promise<Covered> {
  if (!STAFF.has(mod.role)) return { ok: false, reason: 'forbidden' };
  if (!UUID.test(reportId)) return { ok: false, reason: 'not_found' };
  const about = (await getPool('operational').query(
    `SELECT p.account_id FROM operational.reports q JOIN operational.posts p ON p.id::text = q.target_ref WHERE q.id = $1 AND q.target_kind = 'post' AND q.status = 'open'`, [reportId])).rows[0];
  if (!about) return { ok: false, reason: 'not_found' };
  if (about.account_id === mod.accountId) return { ok: false, reason: 'own' };
  const agrees = await hasConsent(about.account_id, 'crisis_features'); // he took back his yes: nothing new is written about how he is
  const client = await getPool('operational').connect();
  let postId = '';
  try {
    await client.query('BEGIN');
    // the report first, then the post, as decideReport does: two moderators at once wait for each other and never lock crosswise
    const r = (await client.query(
      `UPDATE operational.reports SET status = 'care', decided_by = $2, decided_at = now(), decision_note = $3 WHERE id = $1 AND status = 'open' RETURNING target_ref`, [reportId, mod.accountId, CLOSED])).rows[0];
    const p = r && (await client.query('SELECT id, presort_due FROM operational.posts WHERE id::text = $1 FOR UPDATE', [r.target_ref])).rows[0];
    const no = !p ? 'not_found' : (await takenByOther(mod.accountId, 'report', reportId, client)) ? 'taken' : p.presort_due ? 'not_read_yet' : await careGoesOn(p.id, agrees);
    if (no) { await client.query('ROLLBACK'); return { ok: false, reason: no }; }
    postId = p.id;
    await drop('report', reportId, client);
    await client.query('UPDATE operational.posts SET covered_at = COALESCE(covered_at, now()) WHERE id = $1', [postId]);
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  await auditEvent(mod.accountId, 'post.covered', { postId, reportId }); // who and when; never why, never the words
  return { ok: true };
}

/** L978: a post that waits for a person (MD-07, MD-27), and that the review queue has. The wait ends, and only he sees it, as from a report. He gets no line: nothing changed for him. */
export async function coverFromHeld(mod: Moderator, holdId: string): Promise<Covered> {
  if (!STAFF.has(mod.role)) return { ok: false, reason: 'forbidden' };
  if (!UUID.test(holdId)) return { ok: false, reason: 'not_found' };
  const about = (await getPool('operational').query(`SELECT p.account_id FROM operational.post_holds h JOIN operational.posts p ON p.id = h.post_id WHERE h.id = $1 AND h.state = 'waiting' AND p.deleted_at IS NULL`, [holdId])).rows[0];
  if (!about) return { ok: false, reason: 'not_found' };
  if (about.account_id === mod.accountId) return { ok: false, reason: 'own' };
  const agrees = await hasConsent(about.account_id, 'crisis_features'), client = await getPool('operational').connect();
  let postId = '';
  try {
    await client.query('BEGIN');
    // the post first, as decideHeld does
    const p = (await client.query('SELECT id, presort_due FROM operational.posts WHERE id = (SELECT post_id FROM operational.post_holds WHERE id = $1) AND deleted_at IS NULL FOR UPDATE', [holdId])).rows[0];
    const waits = p && (await client.query(`SELECT 1 FROM operational.post_holds WHERE id = $1 AND state = 'waiting'`, [holdId])).rowCount;
    const no = !waits ? 'not_found' : (await takenByOther(mod.accountId, 'post', holdId, client)) ? 'taken' : p.presort_due ? 'not_read_yet' : await careGoesOn(p.id, agrees);
    if (no) { await client.query('ROLLBACK'); return { ok: false, reason: no }; }
    postId = p.id;
    await drop('post', holdId, client);
    await client.query(`UPDATE operational.post_holds SET state = 'approved', decided_by = $2, decided_at = now() WHERE id = $1`, [holdId, mod.accountId]);
    await client.query('UPDATE operational.posts SET hidden = false, covered_at = COALESCE(covered_at, now()) WHERE id = $1', [postId]);
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  await auditEvent(mod.accountId, 'post.covered', { postId, holdId });
  return { ok: true };
}

/** null: a person has him, or has him again. A reason: this post was never with the review queue, or that queue can't be read. */
async function careGoesOn(postId: string, agrees: boolean): Promise<'not_with_care' | 'cannot_check' | null> {
  try {
    const cl = getPool('clinical');
    if (!(await cl.query(`SELECT 1 FROM clinical.review_items WHERE post_ref = $1 AND queue = 'distress' LIMIT 1`, [postId])).rowCount) return 'not_with_care';
    if (agrees) await cl.query(
      `INSERT INTO clinical.review_items (post_ref, account_ref, queue, categories, legal_open, lexicon_version, derived_from)
       SELECT i.post_ref, i.account_ref, i.queue, i.categories, i.legal_open, i.lexicon_version, 'covered' FROM clinical.review_items i
        WHERE i.post_ref = $1 AND i.queue = 'distress' AND NOT EXISTS (SELECT 1 FROM clinical.review_items o WHERE o.post_ref = $1 AND o.queue = 'distress' AND o.status = 'open')
        ORDER BY i.created_at DESC LIMIT 1`, [postId]);
    return null;
  } catch { return 'cannot_check'; }
}

export async function uncover(mod: Moderator, postId: string): Promise<{ ok: true } | { ok: false; reason: 'forbidden' | 'not_found' }> {
  if (!STAFF.has(mod.role)) return { ok: false, reason: 'forbidden' };
  if (!UUID.test(postId)) return { ok: false, reason: 'not_found' };
  const r = await getPool('operational').query(`UPDATE operational.posts SET covered_at = NULL WHERE id = $1 AND covered_at IS NOT NULL AND account_id <> $2`, [postId, mod.accountId]);
  if (!r.rowCount) return { ok: false, reason: 'not_found' };
  await auditEvent(mod.accountId, 'post.uncovered', { postId });
  return { ok: true };
}

/** Every covered post, so none is forgotten after its care item is read. `author` is for the access log only. */
export async function coveredPosts(limit = 50): Promise<{ id: string; handle: string; body: string; at: string; author: string }[]> {
  const { rows } = await getPool('operational').query(
    `SELECT p.id, a.handle, p.body, p.covered_at, p.account_id::text AS author FROM operational.posts p JOIN operational.accounts a ON a.id = p.account_id
      WHERE p.covered_at IS NOT NULL AND p.deleted_at IS NULL ORDER BY p.covered_at LIMIT $1`, [limit]);
  return rows.map((r) => ({ id: r.id, handle: r.handle, body: r.body, at: r.covered_at.toISOString(), author: r.author }));
}

/** what the moderator reads when it could not be covered. ⟦COPY-UNREVIEWED⟧ */
export const NOT_COVERED: Record<Exclude<Covered, { ok: true }>['reason'], string> = {
  forbidden: 'Moderator role needed.',
  not_found: 'That is not waiting any more. Another moderator may have just covered the post.',
  own: 'This is about you, so a different moderator decides. Nothing changed.',
  taken: 'Another moderator is reading this one now. Nothing changed.',
  not_with_care: 'This post is not with the review queue, so it is decided like any other: keep it, or remove it with a rule.',
  not_read_yet: 'The word list has not been through this post yet. Nothing was done. Try again in a minute.',
  cannot_check: "MCSA can't reach the review queue right now, so nothing was done. The report stays open. Try again in a moment."
};
