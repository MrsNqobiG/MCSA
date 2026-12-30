import { notMuted } from './post-access';
import cfg from '../../../config/walls.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { earn } from './man-power';
import { notify, lines } from './notifications';

/**
 * F2 — shoutouts (N102, N103). OPERATIONAL store. One line from a man who may send it, private to the man who gets it until
 * HE shows it on his profile or the Wins wall. Who may send (612 list, N102): a grootman, to any member or grootman; a member,
 * to his own grootman or a crew mate (F7). Pros get none and send none. No counts, no "top" anybody.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type ShownOn = 'private' | 'profile' | 'wall';
export interface Shoutout { id: string; from: string; line: string; reason: string | null; shownOn: ShownOn; at: string }

/** neither man may have blocked the other, and both must still be here */
const BETWEEN = (x: string, y: string) => `NOT EXISTS (SELECT 1 FROM operational.dm_blocks b WHERE (b.blocker_id = ${x} AND b.blocked_id = ${y}) OR (b.blocker_id = ${y} AND b.blocked_id = ${x}))`;

/** a man in one of his crews who shows his row there; `a` is the other man, $1 the sender */
const CREW_MATE = `EXISTS (SELECT 1 FROM operational.crew_members x JOIN operational.crew_members y ON y.crew_id = x.crew_id WHERE x.account_id = $1 AND y.account_id = a.id AND NOT y.hide_row)`;

/** Every "no" about the other man is one answer, so a handle, a block or a role can't be found out by trying. */
export async function sendShoutout(
  me: { accountId: string; role: string }, input: { to: string; line: string; reason?: string | null; clientRef?: string }
): Promise<{ ok: true } | { ok: false; reason: 'empty' | 'not_allowed' | 'daily_cap' }> {
  const line = input.line.trim();
  if (!line) return { ok: false, reason: 'empty' };
  if (me.role !== 'member') return { ok: false, reason: 'not_allowed' };
  const op = getPool('operational');
  // the cap is answered first, so a man at his cap can't test handles with it
  const spent = `(SELECT count(*) FROM operational.shoutout_sends WHERE from_id = $1 AND at > now() - interval '1 day') >= ${Number(cfg.shoutouts.dailyCap)}`;
  const again = `SELECT 1 FROM operational.shoutout_sends WHERE from_id = $1 AND client_ref = $2`; // the same one, sent again after a lost answer
  const before = (await op.query(`SELECT EXISTS (${again}) AS again, ${spent} AS spent`, [me.accountId, input.clientRef ?? null])).rows[0];
  if (before.again) return { ok: true };
  if (before.spent) return { ok: false, reason: 'daily_cap' };
  const to = (await op.query(
    `SELECT a.id FROM operational.accounts a
      WHERE lower(a.handle) = lower($2) AND a.id <> $1 AND a.role = 'member' AND a.deletion_requested_at IS NULL AND ${BETWEEN('a.id', '$1')}
        AND (${CREW_MATE} OR EXISTS (SELECT 1 FROM operational.mentorship g WHERE g.status = 'active' AND (g.grootman_id = $1 OR (g.member_id = $1 AND g.grootman_id = a.id))))`,
    [me.accountId, input.to.trim()])).rows[0];
  if (!to) return { ok: false, reason: 'not_allowed' };
  // one statement, serialised per sender, so two taps at once can't pass the cap together
  const client = await op.connect();
  let sent: 'yes' | 'again' | 'spent' = 'yes';
  try {
    await client.query('BEGIN');
    await client.query(`SELECT pg_advisory_xact_lock(hashtextextended('shoutout:' || $1, 0))`, [me.accountId]);
    const now = (await client.query(`SELECT EXISTS (${again}) AS again, ${spent} AS spent`, [me.accountId, input.clientRef ?? null])).rows[0];
    sent = now.again ? 'again' : now.spent ? 'spent' : 'yes';
    if (sent === 'yes') {
      await client.query(`INSERT INTO operational.shoutout_sends (from_id, client_ref) VALUES ($1, $2)`, [me.accountId, input.clientRef ?? null]);
      await client.query(`INSERT INTO operational.shoutouts (from_id, to_id, line, reason) VALUES ($1, $2, $3, $4)`, [me.accountId, to.id, line, input.reason ?? null]);
    }
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  if (sent === 'spent') return { ok: false, reason: 'daily_cap' };
  if (sent === 'again') return { ok: true };
  void earn(to.id, 'backed');
  await auditEvent(me.accountId, 'shoutout.sent', {}); // never to whom, never the line
  void (async () => {
    const h = (await op.query(`SELECT handle FROM operational.accounts WHERE id = $1`, [me.accountId])).rows[0];
    if (h) await notify(to.id, 'Mentions', lines.shoutout(h.handle), null, 'shoutout', me.accountId);
  })().catch(() => {});
  return { ok: true };
}

/** N102: the men he may send one to, so he picks instead of guessing. A grootman may also type any member's handle. */
export async function whoCanIThank(accountId: string): Promise<{ people: string[]; anyone: boolean }> {
  const op = getPool('operational');
  const { rows } = await op.query(
    `SELECT a.handle FROM operational.accounts a
      WHERE a.id <> $1 AND (${CREW_MATE} OR EXISTS (SELECT 1 FROM operational.mentorship g WHERE g.status = 'active' AND ((g.grootman_id = $1 AND g.member_id = a.id) OR (g.member_id = $1 AND g.grootman_id = a.id)))) AND a.role = 'member' AND a.deletion_requested_at IS NULL AND ${BETWEEN('a.id', '$1')}
      ORDER BY a.handle LIMIT 100`, [accountId]);
  // asked on its own: were it read from the list above, a mentee who blocked him would show by its absence
  const anyone = !!(await op.query(`SELECT 1 FROM operational.mentorship WHERE grootman_id = $1 AND status = 'active' LIMIT 1`, [accountId])).rowCount;
  return { people: [...new Set(rows.map((r) => r.handle as string))], anyone };
}

const SHAPE = `s.id, a.handle AS "from", s.line, s.reason, s.shown_on AS "shownOn", s.created_at AS at`;
const shape = (r: Record<string, any>): Shoutout => ({ id: r.id, from: r.from, line: r.line, reason: r.reason, shownOn: r.shownOn, at: r.at.toISOString() });

/** N103, F487: this many of a list at a time. One row more than he sees is read, so the page knows that there are older ones. */
export const SHOUTS_PAGE = 50;
/** his own, newest first */
export async function myShoutouts(accountId: string, limit = SHOUTS_PAGE): Promise<Shoutout[]> {
  const { rows } = await getPool('operational').query(
    `SELECT ${SHAPE} FROM operational.shoutouts s JOIN operational.accounts a ON a.id = s.from_id
      WHERE s.to_id = $1 AND NOT s.removed AND s.deleted_at IS NULL AND a.deletion_requested_at IS NULL AND ${BETWEEN('s.from_id', '$1')}
      ORDER BY s.created_at DESC, s.id LIMIT $2`, [accountId, limit]);
  return rows.map(shape);
}

/** Only the man who received it decides where it shows. */
export async function showShoutout(accountId: string, id: string, on: ShownOn): Promise<{ ok: true; shownOn: ShownOn } | { ok: false; reason: 'not_found' }> {
  if (!UUID.test(id)) return { ok: false, reason: 'not_found' };
  const r = await getPool('operational').query(
    `UPDATE operational.shoutouts SET shown_on = $3, shown_at = CASE WHEN $3 = 'private' THEN NULL WHEN shown_on = $3 THEN shown_at ELSE now() END
      WHERE id = $2 AND to_id = $1 AND NOT removed AND deleted_at IS NULL`, [accountId, id, on]);
  return r.rowCount ? { ok: true, shownOn: on } : { ok: false, reason: 'not_found' };
}

/** Either man can take it away for good, at any time. While a report on it is open it is only out of sight, until that ends. */
export async function removeShoutout(accountId: string, id: string): Promise<{ ok: true } | { ok: false; reason: 'not_found' }> {
  if (!UUID.test(id)) return { ok: false, reason: 'not_found' };
  const r = await getPool('operational').query(
    `UPDATE operational.shoutouts SET deleted_at = now(), shown_on = 'private', shown_at = NULL WHERE id = $1 AND $2 IN (to_id, from_id) AND deleted_at IS NULL`, [id, accountId]);
  if (!r.rowCount) return { ok: false, reason: 'not_found' };
  await sweepShoutouts(id);
  return { ok: true };
}

/** Hourly, and at each removal: the ones taken away whose report (if any) has ended are deleted. */
export async function sweepShoutouts(only: string | null = null): Promise<number> {
  if (!only) await getPool('operational').query(`DELETE FROM operational.shoutout_sends WHERE at < now() - interval '1 day'`);
  return (await getPool('operational').query(
    `DELETE FROM operational.shoutouts s WHERE s.deleted_at IS NOT NULL AND ($1::uuid IS NULL OR s.id = $1)
        AND NOT EXISTS (SELECT 1 FROM operational.reports q WHERE q.target_kind = 'shoutout' AND q.target_ref = s.id::text AND q.status = 'open')`, [only])).rowCount ?? 0;
}

/** The ones he sent, so he can take his words back. */
export async function sentShoutouts(accountId: string, limit = SHOUTS_PAGE): Promise<{ id: string; to: string; line: string; at: string }[]> {
  const { rows } = await getPool('operational').query(
    `SELECT s.id, a.handle AS "to", s.line, s.created_at AS at FROM operational.shoutouts s JOIN operational.accounts a ON a.id = s.to_id
      WHERE s.from_id = $1 AND NOT s.removed AND s.deleted_at IS NULL AND a.deletion_requested_at IS NULL ORDER BY s.created_at DESC, s.id LIMIT $2`, [accountId, limit]);
  return rows.map((r) => ({ ...r, at: r.at.toISOString() }));
}

export interface WallShoutout { id: string; from: string; to: string; line: string; reason: string | null; at: string; mine: boolean }

/** N96: the ones a man chose to show there. Neither man may be blocked from the viewer, either way. */
export async function wallShoutouts(viewer: string, limit = 20): Promise<WallShoutout[]> {
  const { rows } = await getPool('operational').query(
    `SELECT s.id, f.handle AS "from", t.handle AS "to", s.line, s.reason, s.shown_at AS at, (s.to_id = $1) AS mine
       FROM operational.shoutouts s JOIN operational.accounts f ON f.id = s.from_id JOIN operational.accounts t ON t.id = s.to_id
      WHERE s.shown_on = 'wall' AND NOT s.removed AND s.deleted_at IS NULL AND f.deletion_requested_at IS NULL AND t.deletion_requested_at IS NULL
        AND ${BETWEEN('s.from_id', '$1')} AND ${BETWEEN('s.to_id', '$1')} AND ${BETWEEN('s.from_id', 's.to_id')}
        AND (s.to_id = $1 OR (${notMuted('$1', 's.from_id')} AND ${notMuted('$1', 's.to_id')})) -- F19; one he chose to show himself stays, so he can take it down
      ORDER BY s.shown_at DESC LIMIT $2`, [viewer, limit]);
  return rows.map((r) => ({ ...r, at: r.at.toISOString() }));
}

/** A15: the ones he chose to show on his profile. */
export async function profileShoutouts(viewer: string, handle: string): Promise<{ id: string; from: string; line: string; reason: string | null }[]> {
  return (await getPool('operational').query(
    `SELECT s.id, a.handle AS "from", s.line, s.reason FROM operational.shoutouts s JOIN operational.accounts a ON a.id = s.from_id JOIN operational.accounts t ON t.id = s.to_id
      WHERE lower(t.handle) = lower($2) AND t.deletion_requested_at IS NULL AND s.shown_on = 'profile' AND NOT s.removed AND s.deleted_at IS NULL AND a.deletion_requested_at IS NULL
        AND ${BETWEEN('s.from_id', '$1')} AND ${BETWEEN('s.to_id', '$1')} AND ${BETWEEN('s.from_id', 's.to_id')} AND (s.to_id = $1 OR ${notMuted('$1', 's.from_id')}) ORDER BY s.shown_at DESC LIMIT 20`, [viewer, handle])).rows;
}
