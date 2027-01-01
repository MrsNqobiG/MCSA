import { finishing } from './shutdown';
import cfg from '../../../config/plans.v0.json';
import { auditEvent } from './audit';
import { getPool } from './db';
import { decryptField, encryptField } from './crypto';
import { lines, notify } from './notifications';
import { notBlocked } from './post-access';
import { clearEnded, endedOf } from './ended-shares';

/**
 * F12 — a brother from his crew backs a Plan (N116, N117, BM-07, BM-08). OPERATIONAL store. The Plan stays on his phone. The
 * man he picks sees its name, the next step and the days he showed up, and nothing else of his. The backer may co-sign,
 * suggest one line or pass; he can't change or stop a Plan. It lasts while the two are in a crew together and neither has
 * blocked the other: past that the backer sees nothing, and the owner is offered somebody else without being told why.
 */
const c = cfg.cosign;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** they share a crew, the other man (`a`) shows his row there, and neither has blocked the other; $1 is the man looking */
const MATE = `a.role = 'member' AND a.deletion_requested_at IS NULL AND ${notBlocked('$1', 'a.id')}
  AND EXISTS (SELECT 1 FROM operational.crew_members x JOIN operational.crew_members y ON y.crew_id = x.crew_id JOIN operational.crews w ON w.id = x.crew_id
               WHERE x.account_id = $1 AND y.account_id = a.id AND w.status = 'open'`;
// closed below: with his row showing (to be picked), or not (already picked)
const PICKABLE = `${MATE} AND NOT y.hide_row)`;
const STILL = `${MATE})`; // already picked: hiding his row later doesn't end it

/** N116: the brothers he may ask, by handle. */
export async function whoCanBack(ownerId: string): Promise<string[]> {
  const { rows } = await getPool('operational').query(`SELECT a.handle FROM operational.accounts a WHERE a.id <> $1 AND ${PICKABLE} ORDER BY lower(a.handle) LIMIT 100`, [ownerId]);
  return rows.map((r) => r.handle as string);
}

/** one notice of a kind a day from one man, however often he asks, cancels and asks again */
async function tellOnce(to: string, text: string, from: string): Promise<void> {
  const told = await getPool('operational').query(`SELECT 1 FROM operational.notifications WHERE account_id = $1 AND why = 'backAsked' AND text = $2 AND created_at > now() - interval '1 day' LIMIT 1`, [to, text]);
  if (!told.rowCount) await notify(to, 'Mentions', text, null, 'backAsked', from);
}

export type AskResult = { ok: true; id: string } | { ok: false; reason: 'empty' | 'not_allowed' | 'already_asked' | 'passed' | 'too_many' | 'leaving' };
/** N116 "Send". Every "no" about the other man is one answer. One live request per Plan; the same one sent twice is one. */
export async function askBrother(ownerId: string, p: { ref: string; to: string; title: string; step: string; days: number }): Promise<AskResult> {
  const title = p.title.trim(), step = p.step.trim();
  if (!title || !step) return { ok: false, reason: 'empty' };
  const client = await getPool('operational').connect();
  let id = '', to = '';
  try {
    await client.query('BEGIN');
    await client.query(`SELECT pg_advisory_xact_lock(hashtextextended('plan-backer:' || $1, 0))`, [ownerId]);
    // L833: both men's rows are held first, so a deletion asked for at this moment comes before (and is seen here) or waits and takes this copy too
    const held = (await client.query(`SELECT id, deletion_requested_at FROM operational.accounts WHERE id = $1 OR lower(handle) = lower($2) ORDER BY id FOR SHARE`, [ownerId, p.to.trim()])).rows;
    if (held.some((r) => r.id === ownerId && r.deletion_requested_at)) { await client.query('ROLLBACK'); return { ok: false, reason: 'leaving' }; }
    const him = (await client.query(`SELECT a.id FROM operational.accounts a WHERE lower(a.handle) = lower($2) AND a.id <> $1 AND ${PICKABLE}`, [ownerId, p.to.trim()])).rows[0];
    if (!him) { await client.query('ROLLBACK'); return { ok: false, reason: 'not_allowed' }; }
    to = him.id;
    const mine = (await client.query(`SELECT p.id, p.backer_id, p.plan_ref, p.answer, (${STILL}) AS still FROM operational.plan_backers p JOIN operational.accounts a ON a.id = p.backer_id WHERE p.owner_id = $1`, [ownerId])).rows;
    const same = mine.find((r) => r.plan_ref === p.ref);
    if (same && same.still && same.answer !== 'declined') {
      await client.query('ROLLBACK');
      return same.backer_id === to && !same.answer ? { ok: true, id: same.id } : { ok: false, reason: 'already_asked' };
    }
    if (same?.still && same.backer_id === to) { await client.query('ROLLBACK'); return { ok: false, reason: 'passed' }; }
    if (same) await client.query(`DELETE FROM operational.plan_backers WHERE id = $1`, [same.id]); // he passed, or can't answer any more: this one takes its place
    await client.query(`DELETE FROM operational.ended_shares WHERE owner_id = $1 AND plan_ref = $2`, [ownerId, p.ref]); // L835
    if (mine.filter((r) => r !== same && r.still && !r.answer).length >= c.maxOpen) { await client.query('ROLLBACK'); return { ok: false, reason: 'too_many' }; }
    id = (await client.query(
      `INSERT INTO operational.plan_backers (owner_id, backer_id, plan_ref, title_enc, step_enc, days_showed_up, wording_version) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [ownerId, to, p.ref, encryptField(title), encryptField(step), Math.max(0, Math.floor(p.days)), c.brother.version])).rows[0].id;
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  await auditEvent(ownerId, 'plan.backer_asked', { wording: c.brother.version }); // his yes and to which words; never whom, never the Plan
  void finishing((async () => {
    const h = (await getPool('operational').query(`SELECT handle FROM operational.accounts WHERE id = $1`, [ownerId])).rows[0];
    if (!h) return;
    await tellOnce(to, lines.backAsked(h.handle), ownerId);
  })()).catch(() => {});
  return { ok: true, id };
}

export interface Backing { shareId: string; ref: string; title: string; by: string | null; ended: boolean; seen: boolean; cosignedAt: string | null; declined: boolean; tweak: string | null; done: Done | null }
/** L1129: he told his co-signer that he finished, and what came back */
export type Done = 'told' | 'confirmed' | 'not_yet';
const doneOf = (r: Record<string, any>): Done | null => (r.done_at ? (r.done_answer ?? 'told') : null);
/** BM-07 and BM-08: his own requests. L835: one that ended without him says only that, answered or not, so a block, a crew left and a
 *  man who is leaving all look the same to him. */
export async function myBackers(ownerId: string): Promise<Backing[]> {
  const { rows } = await getPool('operational').query(
    `SELECT p.id, p.plan_ref, p.title_enc, p.tweak_enc, p.answer, p.answered_at, p.seen_at, p.captured_at, p.done_at, p.done_answer, a.handle, (${STILL}) AS still
       FROM operational.plan_backers p JOIN operational.accounts a ON a.id = p.backer_id WHERE p.owner_id = $1`, [ownerId]);
  const over = (shareId: string, ref: string, title: string): Backing => ({ shareId, ref, title, by: null, ended: true, seen: false, cosignedAt: null, declined: false, tweak: null, done: null });
  const all = rows.map((r) => ({ at: r.captured_at as Date, b: !r.still ? over(r.id, r.plan_ref, decryptField(r.title_enc)) : {
    shareId: r.id, ref: r.plan_ref, title: decryptField(r.title_enc), by: r.handle, ended: false, seen: !!r.seen_at,
    cosignedAt: r.answer === 'cosigned' ? r.answered_at.toISOString() : null, declined: r.answer === 'declined', tweak: r.tweak_enc ? decryptField(r.tweak_enc) : null, done: doneOf(r)
  } as Backing }));
  for (const e of await endedOf(ownerId, 'plan')) all.push({ at: e.at, b: over(e.id, e.ref!, e.title) });
  return all.sort((x, y) => +x.at - +y.at).map((x) => x.b);
}

/** BM-10 "Let him know": only his own tap says it, only to the brother who co-signed, and he can take it back until it is confirmed. A new one after "not yet" starts clean. */
export async function tellDone(ownerId: string, id: string, done: boolean): Promise<boolean> {
  if (!UUID.test(id)) return false;
  const r = await getPool('operational').query(
    `UPDATE operational.plan_backers p SET done_at = CASE WHEN $3 THEN now() END, done_answer = NULL, done_answered_at = NULL FROM operational.accounts a
      WHERE p.id = $2 AND p.owner_id = $1 AND a.id = p.backer_id AND p.answer = 'cosigned' AND p.done_answer IS DISTINCT FROM 'confirmed' AND ${STILL}
        AND (p.done_at IS NULL OR NOT $3 OR p.done_answer = 'not_yet') RETURNING p.backer_id, (SELECT handle FROM operational.accounts WHERE id = $1) AS handle`, [ownerId, id, done]);
  if (!r.rowCount) return done && !!(await getPool('operational').query(`SELECT 1 FROM operational.plan_backers WHERE id = $2 AND owner_id = $1 AND done_at IS NOT NULL`, [ownerId, id])).rowCount; // told already: the same tap twice is one
  await auditEvent(ownerId, done ? 'plan.done_told' : 'plan.done_untold', {}); // never whom, never the Plan
  if (done) void tellOnce(r.rows[0].backer_id, lines.backDone(r.rows[0].handle), ownerId).catch(() => {});
  return true;
}
/** BM-32: the co-signer's word on it, once for each time he is told. */
export async function answerDone(backerId: string, id: string, a: 'confirmed' | 'not_yet'): Promise<{ ok: true } | { ok: false; reason: 'not_found' | 'answered' }> {
  const ask = await openAsk(backerId, id);
  if (!ask?.done) return { ok: false, reason: 'not_found' };
  const r = await getPool('operational').query(
    `UPDATE operational.plan_backers SET done_answer = $3, done_answered_at = now() WHERE id = $2 AND backer_id = $1 AND done_at IS NOT NULL AND done_answer IS NULL RETURNING owner_id, (SELECT handle FROM operational.accounts WHERE id = $1) AS handle`, [backerId, id, a]);
  if (!r.rowCount) return { ok: false, reason: 'answered' };
  await auditEvent(backerId, 'plan.done_answered', {});
  void notify(r.rows[0].owner_id, 'Mentions', a === 'confirmed' ? lines.backConfirmed(r.rows[0].handle) : lines.backNotYet(r.rows[0].handle), null, 'backAnswer').catch(() => {});
  return { ok: true };
}

/** Cancel, or change co-signer: the copy the other man had is deleted. Only his own. */
export async function takeBackAsk(ownerId: string, id: string): Promise<boolean> {
  if (!UUID.test(id)) return false;
  const r = await getPool('operational').query(`DELETE FROM operational.plan_backers WHERE id = $2 AND owner_id = $1`, [ownerId, id]);
  if (r.rowCount) await auditEvent(ownerId, 'plan.backer_removed', { wording: c.brother.version });
  return !!r.rowCount || clearEnded(ownerId, id); // L835: or the line that says it ended
}

export interface Asked { id: string; handle: string; title: string; step: string; days: number; answer: 'cosigned' | 'tweak' | 'declined' | null; tweak: string | null; done: Done | null }
const asked = (r: Record<string, any>): Asked => ({ id: r.id, handle: r.handle, title: decryptField(r.title_enc), step: decryptField(r.step_enc), days: r.days_showed_up, answer: r.answer, tweak: r.tweak_enc ? decryptField(r.tweak_enc) : null, done: doneOf(r) });
const FOR_ME = `SELECT p.*, a.handle FROM operational.plan_backers p JOIN operational.accounts a ON a.id = p.owner_id WHERE p.backer_id = $1 AND ${STILL}
  AND NOT EXISTS (SELECT 1 FROM operational.accounts me WHERE me.id = $1 AND me.deletion_requested_at IS NOT NULL)`; // L833: nor once he is leaving himself
/** N117, all of them: what brothers have asked him to back, the unanswered first. One he passed on is gone from his list. */
export async function askedOfMe(backerId: string): Promise<Asked[]> {
  const { rows } = await getPool('operational').query(`${FOR_ME} AND p.answer IS DISTINCT FROM 'declined' ORDER BY (p.answer IS NULL OR (p.done_at IS NOT NULL AND p.done_answer IS NULL)) DESC, p.captured_at DESC LIMIT 100`, [backerId]);
  return rows.map(asked);
}
/** N117, one of them; opening it is what "Seen" means. */
export async function openAsk(backerId: string, id: string): Promise<Asked | null> {
  if (!UUID.test(id)) return null;
  const r = (await getPool('operational').query(`${FOR_ME} AND p.id = $2`, [backerId, id])).rows[0];
  if (!r) return null;
  if (!r.seen_at) await getPool('operational').query(`UPDATE operational.plan_backers SET seen_at = now() WHERE id = $1 AND seen_at IS NULL`, [id]);
  return asked(r);
}

export type Answer = { as: 'cosigned' } | { as: 'declined' } | { as: 'tweak'; line: string };
/** N117. A suggestion can still be followed by a co-sign; a co-sign or a pass is final. */
export async function answerAsk(backerId: string, id: string, a: Answer): Promise<{ ok: true } | { ok: false; reason: 'empty' | 'not_found' | 'answered' }> {
  const line = a.as === 'tweak' ? a.line.replace(/\s+/g, ' ').trim() : null;
  if (line === '') return { ok: false, reason: 'empty' };
  if (!(await openAsk(backerId, id))) return { ok: false, reason: 'not_found' };
  const r = await getPool('operational').query(
    `UPDATE operational.plan_backers p SET answer = $3, answered_at = now(), seen_at = coalesce(seen_at, now()), tweak_enc = coalesce($4, tweak_enc)
      WHERE p.id = $2 AND p.backer_id = $1 AND (p.answer IS NULL OR (p.answer = 'tweak' AND $3 <> 'tweak')) RETURNING owner_id, (SELECT handle FROM operational.accounts WHERE id = $1) AS handle`,
    [backerId, id, a.as, line ? encryptField(line) : null]);
  if (!r.rowCount) return { ok: false, reason: 'answered' };
  await auditEvent(backerId, 'plan.backer_answered', {}); // that he answered, never what or whose
  const say = a.as === 'cosigned' ? lines.backed(r.rows[0].handle) : a.as === 'tweak' ? lines.backTweak(r.rows[0].handle) : lines.backPassed(r.rows[0].handle);
  void notify(r.rows[0].owner_id, 'Mentions', say, null, 'backAnswer').catch(() => {});
  return { ok: true };
}

/** s23: both sides of it, his own words and the words sent to him. */
export async function backersExport(accountId: string) {
  const { rows } = await getPool('operational').query(
    `SELECT p.*, a.handle, (p.owner_id = $1) AS mine FROM operational.plan_backers p JOIN operational.accounts a ON a.id = CASE WHEN p.owner_id = $1 THEN p.backer_id ELSE p.owner_id END
      WHERE $1 IN (p.owner_id, p.backer_id) ORDER BY p.captured_at`, [accountId]);
  const ended = (await endedOf(accountId, 'plan')).map((e) => ({ direction: 'asked', title: e.title, at: e.at, noLongerShared: true })); // L835
  return [...rows.map((r) => ({
    direction: r.mine ? 'asked' : 'was asked', otherMan: r.handle, at: r.captured_at, answer: r.answer, answeredAt: r.answered_at, suggestion: r.tweak_enc ? decryptField(r.tweak_enc) : null, saidFinishedAt: r.done_at, finishedAnswer: r.done_answer, finishedAnsweredAt: r.done_answered_at,
    ...(r.mine ? { title: decryptField(r.title_enc), step: decryptField(r.step_enc), daysShowedUp: r.days_showed_up, agreedAt: r.agreed_at, seenAt: r.seen_at, wording: r.wording_version } : {})
  })), ...ended];
}
