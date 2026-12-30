import cfg from '../../../config/plans.v0.json';
import { auditEvent } from './audit';
import { getPool } from './db';
import { decryptField, encryptField } from './crypto';
import { earn } from './man-power';
import { lines, notify } from './notifications';
import { notBlocked } from './post-access';

/**
 * F12 — a brother from his crew backs a Plan (N116, N117, BM-07, BM-08). OPERATIONAL store. The Plan stays on his phone. The
 * man he picks sees its name, the next step and the days he showed up, and nothing else of his. The backer may co-sign,
 * suggest one line or pass; he can't change or stop a Plan. It lasts while the two are in a crew together and neither has
 * blocked the other: past that the backer sees nothing, and the owner is offered somebody else without being told why.
 * F402 (BM-32): once he co-signed, the owner may say he did the step, and only this brother can confirm it.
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

export type AskResult = { ok: true; id: string } | { ok: false; reason: 'empty' | 'not_allowed' | 'already_asked' | 'passed' | 'too_many' };
/** N116 "Send". Every "no" about the other man is one answer. One live request per Plan; the same one sent twice is one. */
export async function askBrother(ownerId: string, p: { ref: string; to: string; title: string; step: string; days: number }): Promise<AskResult> {
  const title = p.title.trim(), step = p.step.trim();
  if (!title || !step) return { ok: false, reason: 'empty' };
  const client = await getPool('operational').connect();
  let id = '', to = '';
  try {
    await client.query('BEGIN');
    await client.query(`SELECT pg_advisory_xact_lock(hashtextextended('plan-backer:' || $1, 0))`, [ownerId]);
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
  void (async () => {
    const h = (await getPool('operational').query(`SELECT handle FROM operational.accounts WHERE id = $1`, [ownerId])).rows[0];
    if (!h) return;
    // one notice a day from one man, however often he asks, cancels and asks again
    const told = await getPool('operational').query(`SELECT 1 FROM operational.notifications WHERE account_id = $1 AND why = 'backAsked' AND text = $2 AND created_at > now() - interval '1 day' LIMIT 1`, [to, lines.backAsked(h.handle)]);
    if (!told.rowCount) await notify(to, 'Mentions', lines.backAsked(h.handle), null, 'backAsked', ownerId);
  })().catch(() => {});
  return { ok: true, id };
}

export interface Backing { shareId: string; ref: string; title: string; by: string | null; seen: boolean; cosignedAt: string | null; declined: boolean; tweak: string | null; /** F402: he said he did it; `confirmed` until the day is over, then he may say it again */ did: Did }
type Did = 'told' | 'confirmed' | null;
/** a step can be told again once it was confirmed on an earlier South African day: a real-life action counts once a day */
const EARLIER = `(p.done_confirmed_at AT TIME ZONE 'Africa/Johannesburg')::date < (now() AT TIME ZONE 'Africa/Johannesburg')::date`;
const DID = `CASE WHEN p.done_confirmed_at IS NULL AND p.done_told_at IS NOT NULL THEN 'told' WHEN p.done_confirmed_at IS NOT NULL AND NOT ${EARLIER} THEN 'confirmed' END AS did`;
/** BM-07 and BM-08: his own requests. `by` is null once that brother can't answer any more. */
export async function myBackers(ownerId: string): Promise<Backing[]> {
  const { rows } = await getPool('operational').query(
    `SELECT p.id, p.plan_ref, p.title_enc, p.tweak_enc, p.answer, p.answered_at, p.seen_at, ${DID}, a.handle, (${STILL}) AS still
       FROM operational.plan_backers p JOIN operational.accounts a ON a.id = p.backer_id WHERE p.owner_id = $1 ORDER BY p.captured_at`, [ownerId]);
  return rows.map((r) => ({
    shareId: r.id, ref: r.plan_ref, title: decryptField(r.title_enc), by: r.still ? r.handle : null, seen: !!r.seen_at,
    cosignedAt: r.answer === 'cosigned' ? r.answered_at.toISOString() : null, declined: r.answer === 'declined', tweak: r.tweak_enc ? decryptField(r.tweak_enc) : null, did: r.did
  }));
}

/** Cancel, or change co-signer: the copy the other man had is deleted. Only his own. */
export async function takeBackAsk(ownerId: string, id: string): Promise<boolean> {
  if (!UUID.test(id)) return false;
  const r = await getPool('operational').query(`DELETE FROM operational.plan_backers WHERE id = $2 AND owner_id = $1`, [ownerId, id]);
  if (r.rowCount) await auditEvent(ownerId, 'plan.backer_removed', { wording: c.brother.version });
  return !!r.rowCount;
}

export interface Asked { id: string; handle: string; title: string; step: string; days: number; answer: 'cosigned' | 'tweak' | 'declined' | null; tweak: string | null; did: Did }
const asked = (r: Record<string, any>): Asked => ({ id: r.id, handle: r.handle, title: decryptField(r.title_enc), step: decryptField(r.step_enc), days: r.days_showed_up, answer: r.answer, tweak: r.tweak_enc ? decryptField(r.tweak_enc) : null, did: r.did });
const FOR_ME = `SELECT p.*, ${DID}, a.handle FROM operational.plan_backers p JOIN operational.accounts a ON a.id = p.owner_id WHERE p.backer_id = $1 AND ${STILL}`;
/** N117, all of them: what brothers have asked him to back, the unanswered first. One he passed on is gone from his list. */
export async function askedOfMe(backerId: string): Promise<Asked[]> {
  const { rows } = await getPool('operational').query(`${FOR_ME} AND p.answer IS DISTINCT FROM 'declined' ORDER BY (p.answer IS NULL OR (p.done_told_at IS NOT NULL AND p.done_confirmed_at IS NULL)) DESC, p.captured_at DESC LIMIT 100`, [backerId]);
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

/** BM-08 → BM-32: he says he did the step this brother co-signed. His own tap each time, and it tells only that; never on its own. */
export async function tellDone(ownerId: string, id: string): Promise<boolean> {
  if (!UUID.test(id)) return false;
  const r = await getPool('operational').query(
    `UPDATE operational.plan_backers p SET done_told_at = now(), done_confirmed_at = NULL FROM operational.accounts a
      WHERE p.id = $2 AND p.owner_id = $1 AND a.id = p.backer_id AND p.answer = 'cosigned' AND (p.done_told_at IS NULL OR ${EARLIER}) AND ${STILL}
      RETURNING p.backer_id, (SELECT handle FROM operational.accounts WHERE id = $1) AS handle`, [ownerId, id]);
  if (!r.rowCount) return false;
  await auditEvent(ownerId, 'plan.step_told', {});
  void notify(r.rows[0].backer_id, 'Mentions', lines.stepDone(r.rows[0].handle), id, 'stepDone', ownerId).catch(() => {});
  return true;
}
/** BM-32: only the brother he told, only once. The owner earns it if his own Man Power is on; the brother is never told whether it is. */
export async function confirmDone(backerId: string, id: string): Promise<boolean> {
  if (!UUID.test(id)) return false;
  const r = await getPool('operational').query(
    `UPDATE operational.plan_backers p SET done_confirmed_at = now() FROM operational.accounts a
      WHERE p.id = $2 AND p.backer_id = $1 AND a.id = p.owner_id AND p.done_told_at IS NOT NULL AND p.done_confirmed_at IS NULL AND ${STILL}
      RETURNING p.owner_id, (SELECT handle FROM operational.accounts WHERE id = $1) AS handle`, [backerId, id]);
  if (!r.rowCount) return false;
  await auditEvent(backerId, 'plan.step_confirmed', {});
  await earn(r.rows[0].owner_id, 'action');
  void notify(r.rows[0].owner_id, 'Mentions', lines.taskConfirmed(r.rows[0].handle), null, 'stepConfirmed', backerId).catch(() => {});
  return true;
}
/** BM-32's list: steps brothers told him about that he has not confirmed. */
export const stepsToConfirm = async (backerId: string) => (await askedOfMe(backerId)).filter((x) => x.did === 'told').map(({ id, handle, title, step }) => ({ id, handle, title, step }));

/** s23: both sides of it, his own words and the words sent to him. */
export async function backersExport(accountId: string) {
  const { rows } = await getPool('operational').query(
    `SELECT p.*, a.handle, (p.owner_id = $1) AS mine FROM operational.plan_backers p JOIN operational.accounts a ON a.id = CASE WHEN p.owner_id = $1 THEN p.backer_id ELSE p.owner_id END
      WHERE $1 IN (p.owner_id, p.backer_id) ORDER BY p.captured_at`, [accountId]);
  return rows.map((r) => ({
    direction: r.mine ? 'asked' : 'was asked', otherMan: r.handle, at: r.captured_at, answer: r.answer, answeredAt: r.answered_at, suggestion: r.tweak_enc ? decryptField(r.tweak_enc) : null, toldHeDidIt: r.done_told_at, confirmed: r.done_confirmed_at,
    ...(r.mine ? { title: decryptField(r.title_enc), step: decryptField(r.step_enc), daysShowedUp: r.days_showed_up, agreedAt: r.agreed_at, seenAt: r.seen_at, wording: r.wording_version } : {})
  }));
}
