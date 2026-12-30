import cfg from '../../../config/crews-community.v0.json';
import type { PoolClient } from 'pg';
import { getPool } from './db';
import { approvedNames, giveAwards, monthOf } from './crew-huddles';
import { notBlocked } from './post-access';
import { paused } from './grootman-pause';

/**
 * F252 (GM-28; operator, 29 Oct: "one for every grootman, no winner", chosen the same way as a crew's awards). OPERATIONAL store.
 * The men he walks with and the other grootmen suggest in private, from names a person approved. On the first look of a month every
 * grootman gets exactly one, for him alone: no count, no place, never who suggested what. A suggestion counts only when at least four people
 * could have made it, so he can't work out who did; otherwise the app picks a name for him, and the page says that this can happen.
 * No AI, and nothing he did or wrote is read.
 */
const NEEDED = cfg.crews.awardNamesNeeded, COULD = cfg.crews.awardsMinMen;
/** SQL: walks with a man now, is not leaving and not paused. `a` is his account. */
const GROOT = `a.deletion_requested_at IS NULL AND NOT ${paused('a.id')} AND EXISTS (SELECT 1 FROM operational.mentorship g WHERE g.grootman_id = a.id AND g.status = 'active')`;
/** SQL: $1 may suggest for `a`: he walks with him, or is a grootman himself; never for himself, never past a block */
const MAY = `a.id <> $1 AND ${notBlocked('$1', 'a.id')} AND (EXISTS (SELECT 1 FROM operational.mentorship w WHERE w.grootman_id = a.id AND w.member_id = $1 AND w.status = 'active')
  OR EXISTS (SELECT 1 FROM operational.mentorship o JOIN operational.accounts me ON me.id = o.grootman_id WHERE o.grootman_id = $1 AND o.status = 'active' AND NOT ${paused('$1::uuid')}))`;
/** SQL: `s` could have suggested for `a` last month ($1 is the first day of this one): MAY's own rule, and he was there before the month ended. A block, a pause or
 *  leaving since then takes him off the count too, so it can come out too low and never too high for what we know. */
const COULD_HAVE = `s.id <> a.id AND s.deletion_requested_at IS NULL AND NOT EXISTS (SELECT 1 FROM operational.dm_blocks b WHERE (b.blocker_id = a.id AND b.blocked_id = s.id) OR (b.blocker_id = s.id AND b.blocked_id = a.id)) AND EXISTS (SELECT 1 FROM operational.mentorship w WHERE w.status = 'active' AND w.created < ($1::date::timestamp AT TIME ZONE 'Africa/Johannesburg')
  AND ((w.grootman_id = a.id AND w.member_id = s.id) OR (w.grootman_id = s.id AND NOT ${paused('s.id')})))`;
export interface GrootAwards { running: boolean; groot: boolean; mine: { month: string; name: string }[]; next: string; names: string[]; men: { handle: string; pick: string | null }[] }

async function give(c: PoolClient, now: Date, names: string[]): Promise<void> {
  const month = monthOf(now);
  await c.query(`SELECT pg_advisory_xact_lock(hashtextextended('grootman-awards', 0))`);
  // a name a person has taken back since is replaced, and nobody is left with none
  const had = (await c.query('SELECT account_id AS id, name FROM operational.grootman_awards WHERE month = $1', [month])).rows as { id: string; name: string }[], back = had.filter((h) => !names.includes(h.name)).map((h) => h.id);
  for (const [id, name] of giveAwards(back, [], names)) await c.query('UPDATE operational.grootman_awards SET name = $3 WHERE month = $1 AND account_id = $2', [month, id, name]);
  // every man who was a grootman before the month began and has none yet: one whose pause ended since is not left out
  const men = (await c.query(`SELECT a.id, (SELECT count(*)::int FROM operational.accounts s WHERE ${COULD_HAVE}) AS could
      FROM operational.accounts a WHERE ${GROOT} AND EXISTS (SELECT 1 FROM operational.mentorship b WHERE b.grootman_id = a.id AND b.created < ($1::date::timestamp AT TIME ZONE 'Africa/Johannesburg')) AND NOT EXISTS (SELECT 1 FROM operational.grootman_awards h WHERE h.month = $1 AND h.account_id = a.id) ORDER BY a.id`, [month])).rows as { id: string; could: number }[];
  const open = new Set(men.filter((m) => m.could >= COULD).map((m) => m.id));
  const picks = ((await c.query('SELECT to_id AS "to", name FROM operational.grootman_award_picks WHERE month = $1', [monthOf(now, -1)])).rows as { to: string; name: string }[]).filter((p) => open.has(p.to));
  for (const [id, name] of giveAwards(men.map((m) => m.id), picks, names)) await c.query('INSERT INTO operational.grootman_awards (month, account_id, name) VALUES ($1, $2, $3)', [month, id, name]);
}
async function inOne<T>(job: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await getPool('operational').connect();
  try { await c.query('BEGIN'); const r = await job(c); await c.query('COMMIT'); return r; } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
}

/** His page: his own awards, newest first, and the grootmen he may suggest for. */
export async function grootAwards(me: string, now = new Date()): Promise<GrootAwards> {
  const op = getPool('operational'), names = await approvedNames(), running = names.length >= NEEDED;
  const groot = Boolean((await op.query(`SELECT 1 FROM operational.accounts a WHERE a.id = $1 AND ${GROOT}`, [me])).rowCount);
  const men = running ? (await op.query(`SELECT a.handle, k.name AS pick FROM operational.accounts a LEFT JOIN operational.grootman_award_picks k ON k.to_id = a.id AND k.from_id = $1 AND k.month = $2 WHERE ${GROOT} AND ${MAY} ORDER BY lower(a.handle) LIMIT 100`, [me, monthOf(now)])).rows as GrootAwards['men'] : [];
  if (running && (groot || men.length)) await inOne((c) => give(c, now, names));
  const mine = (await op.query('SELECT month::text, name FROM operational.grootman_awards WHERE account_id = $1 AND name = ANY($2) ORDER BY month DESC LIMIT 24', [me, names])).rows as GrootAwards['mine'];
  return { running, groot, mine, next: monthOf(now, 1), names, men: men.map((m) => ({ handle: m.handle, pick: m.pick && names.includes(m.pick) ? m.pick : null })) };
}
/** All his suggestions at once; they replace this month's earlier ones. One that no longer fits is left out, and he is told how many. */
export async function suggestForGrootmen(me: string, picks: { handle: string; name: string }[], now = new Date()): Promise<{ ok: true; skipped: number } | { ok: false; reason: 'off' | 'nobody' | 'twice' }> {
  if (new Set(picks.map((p) => p.handle.toLowerCase())).size !== picks.length) return { ok: false, reason: 'twice' };
  const names = await approvedNames(); if (names.length < NEEDED) return { ok: false, reason: 'off' };
  return inOne(async (c) => {
    await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [`grootman-picks:${me}`]);
    if (!(await c.query(`SELECT 1 FROM operational.accounts a WHERE ${GROOT} AND ${MAY} LIMIT 1`, [me])).rowCount) return { ok: false, reason: 'nobody' };
    await c.query('DELETE FROM operational.grootman_award_picks WHERE month = $1 AND from_id = $2', [monthOf(now), me]); let saved = 0;
    for (const p of picks) if (names.includes(p.name)) saved += (await c.query(`INSERT INTO operational.grootman_award_picks (month, from_id, to_id, name) SELECT $2, $1, a.id, $4 FROM operational.accounts a WHERE lower(a.handle) = lower($3) AND ${GROOT} AND ${MAY}`, [me, monthOf(now), p.handle, p.name])).rowCount ?? 0;
    return { ok: true, skipped: picks.length - saved };
  });
}
/** s23: his own awards, and what he suggested (without the other man's name). */
export const grootAwardsExport = async (me: string) => ({
  given: (await getPool('operational').query('SELECT month::text, name FROM operational.grootman_awards WHERE account_id = $1 ORDER BY month', [me])).rows,
  youSuggested: (await getPool('operational').query('SELECT month::text, name FROM operational.grootman_award_picks WHERE from_id = $1 ORDER BY month', [me])).rows
});
