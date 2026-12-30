import cfg from '../../../config/plans.v0.json';
import { auditEvent } from './audit';
import { getPool } from './db';
import { lines, notify } from './notifications';

/**
 * F435 (BM-09, GM-11; Δ135 "opt-in, grootman sees only start and ticks") — a man asks his grootman to check in with him every week on a Plan.
 * OPERATIONAL store. The grootman sees the day the Plan started and how many days the man ticked: never its name, a step, or a "not today".
 * It lasts while the two walk together, until the man stops it, or until he deletes the Plan.
 */
/** which words he said yes to: the ones in src/lib/WeeklyAsk.svelte. A change there needs a new version here. ⟦COPY-UNREVIEWED⟧ */
const W = 'weekly-ask-v0', MOST = cfg.cosign.maxOpen;
export interface Weekly { id: string; ref: string; startedOn: string; days: number; /** null: that grootman is not his grootman now, and can't see it */ by: string | null }

/** `first`: his own tap. Without it only the number is brought up to date, so one he stopped on another phone doesn't start again by itself. */
export async function askWeekly(me: string, p: { ref: string; started: string; days: number; first: boolean }): Promise<'ok' | 'no_grootman' | 'too_many' | 'not_asked'> {
  const op = getPool('operational');
  if (!p.first) {
    const r = await op.query(`UPDATE operational.weekly_asks w SET days_ticked = $3, ticked_at = now() FROM operational.mentorship m
      WHERE w.owner_id = $1 AND w.plan_ref = $2 AND m.id = w.mentorship_id AND m.status = 'active'`, [me, p.ref, p.days]);
    return r.rowCount ? 'ok' : 'not_asked';
  }
  const c = await op.connect(); let to = '', his = '', fresh = false;
  try {
    await c.query('BEGIN'); await c.query(`SELECT pg_advisory_xact_lock(hashtextextended('weekly-ask:' || $1, 0))`, [me]);
    const m = (await c.query(`SELECT m.id, m.grootman_id, a.handle FROM operational.mentorship m JOIN operational.accounts a ON a.id = m.member_id JOIN operational.accounts g ON g.id = m.grootman_id AND g.deletion_requested_at IS NULL
      WHERE m.member_id = $1 AND m.status = 'active' ORDER BY m.created LIMIT 1 FOR SHARE OF m`, [me])).rows[0];
    if (!m) { await c.query('ROLLBACK'); return 'no_grootman'; }
    if ((await c.query('SELECT count(*)::int AS n FROM operational.weekly_asks WHERE mentorship_id = $1 AND plan_ref <> $2', [m.id, p.ref])).rows[0].n >= MOST) { await c.query('ROLLBACK'); return 'too_many'; }
    const was = (await c.query('SELECT mentorship_id FROM operational.weekly_asks WHERE owner_id = $1 AND plan_ref = $2', [me, p.ref])).rows[0];
    fresh = was?.mentorship_id !== m.id; to = m.grootman_id; his = m.handle;
    await c.query(
      `INSERT INTO operational.weekly_asks (owner_id, mentorship_id, plan_ref, started_on, days_ticked, wording_version) VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (owner_id, plan_ref) DO UPDATE SET mentorship_id = $2, days_ticked = $5, ticked_at = now(), wording_version = $6`, [me, m.id, p.ref, p.started, p.days, W]);
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  if (!fresh) return 'ok';
  await auditEvent(me, 'plan.weekly_asked', { wording: W }); // his yes and to which words; never whom
  void (async () => {
    // one notice a day from one man, however often he asks and stops
    const told = await op.query(`SELECT 1 FROM operational.notifications WHERE account_id = $1 AND why = 'weeklyAsked' AND text = $2 AND created_at > now() - interval '1 day' LIMIT 1`, [to, lines.weeklyAsked(his)]);
    if (!told.rowCount) await notify(to, 'Mentions', lines.weeklyAsked(his), null, 'weeklyAsked', me);
  })().catch(() => {});
  return 'ok';
}

export async function myWeekly(me: string): Promise<Weekly[]> {
  const { rows } = await getPool('operational').query(
    `SELECT w.id, w.plan_ref, to_char(w.started_on, 'YYYY-MM-DD') AS started, w.days_ticked, CASE WHEN m.status = 'active' THEN g.handle END AS by
       FROM operational.weekly_asks w JOIN operational.mentorship m ON m.id = w.mentorship_id JOIN operational.accounts g ON g.id = m.grootman_id WHERE w.owner_id = $1 ORDER BY w.captured_at`, [me]);
  return rows.map((r) => ({ id: r.id, ref: r.plan_ref, startedOn: r.started, days: r.days_ticked, by: r.by }));
}

/** What the grootman had is deleted. Only the man's own. */
export async function stopWeekly(me: string, id: string): Promise<boolean> {
  const r = await getPool('operational').query('DELETE FROM operational.weekly_asks WHERE id::text = lower($2) AND owner_id = $1', [me, id]);
  if (r.rowCount) await auditEvent(me, 'plan.weekly_stopped', {});
  return !!r.rowCount;
}

/** GM-11 and N53: by pairing. Only the start and the ticks. The pages ask this only while his role is not paused. */
export async function weeklyFor(grootman: string): Promise<Record<string, { startedOn: string; days: number }[]>> {
  const { rows } = await getPool('operational').query(
    `SELECT w.mentorship_id AS pair, to_char(w.started_on, 'YYYY-MM-DD') AS started, w.days_ticked FROM operational.weekly_asks w JOIN operational.mentorship m ON m.id = w.mentorship_id
      WHERE m.grootman_id = $1 AND m.status = 'active' ORDER BY w.started_on, w.captured_at`, [grootman]);
  const by: Record<string, { startedOn: string; days: number }[]> = {};
  for (const r of rows) (by[r.pair] ??= []).push({ startedOn: r.started, days: r.days_ticked });
  return by;
}
