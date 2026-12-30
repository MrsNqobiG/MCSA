import { getPool } from './db';
import { auditEvent } from './audit';
import { lines, notify } from './notifications';
import { FIT, type Duty } from './rota';

/**
 * N45 (F342) — he asks a colleague to take a planned shift. A colleague says he will; the shift is still the first one's until an
 * admin says yes, so no hour is ever nobody's in between. No reason is asked. The plan itself is rota.ts; it alerts nobody.
 */
type Me = { accountId: string; role: string };
const op = () => getPool('operational'), UUID = /^[0-9a-f-]{36}$/i;
/** `s` is the shift: `who` ($n) has nothing else on the plan then */
const FREE = (who: string) => `NOT EXISTS (SELECT 1 FROM operational.rota_shifts o WHERE o.account_id = ${who} AND o.taken_off_at IS NULL AND o.answer IS DISTINCT FROM 'no' AND o.starts_at < s.ends_at AND o.ends_at > s.starts_at)`;
const LIVE = `w.ended_at IS NULL AND s.taken_off_at IS NULL AND s.starts_at > now()`;
const MOST = 50;

export interface Swap { id: string; shiftId: string; duty: Duty; from: string; to: string; by: string; taker: string | null }
const row = (r: Record<string, any>): Swap => ({ id: r.id, shiftId: r.shift_id, duty: r.duty, from: r.starts_at.toISOString(), to: r.ends_at.toISOString(), by: r.by, taker: r.taker });
const READ = `SELECT w.id, w.shift_id, s.duty, s.starts_at, s.ends_at, a.handle AS by, t.handle AS taker FROM operational.rota_swaps w
  JOIN operational.rota_shifts s ON s.id = w.shift_id JOIN operational.accounts a ON a.id = w.asked_by LEFT JOIN operational.accounts t ON t.id = w.taken_by`;

/** What he asked, what he said he would take, and what he could take. `more`: there are others than the ones listed. */
export async function swapsFor(me: Me): Promise<{ asked: Swap[]; taking: Swap[]; open: Swap[]; more: boolean }> {
  const q = async (where: string, args: unknown[]) => (await op().query(`${READ} WHERE ${LIVE} AND ${where} ORDER BY s.starts_at LIMIT ${MOST + 1}`, args)).rows.map(row);
  const mine = me.role === 'expert' ? `s.duty IN ('first', 'backup') AND EXISTS (SELECT 1 FROM operational.accounts m WHERE m.id = $1 AND m.expert_status = 'verified')` : `s.duty = 'moderator'`;
  const [asked, taking, open] = await Promise.all([q('w.asked_by = $1', [me.accountId]), q('w.taken_by = $1', [me.accountId]), q(`w.asked_by <> $1 AND w.taken_by IS NULL AND a.deletion_requested_at IS NULL AND ${mine} AND ${FREE('$1')}`, [me.accountId])]);
  return { asked, taking, open: open.slice(0, MOST), more: open.length > MOST };
}
/** Only his own shift, before it starts, and one he has not said no to (that one is already the team's to fill). */
export async function askSwap(me: Me, shiftId: string): Promise<boolean> {
  if (!UUID.test(shiftId)) return false;
  const r = (await op().query(`INSERT INTO operational.rota_swaps (shift_id, asked_by) SELECT s.id, $1 FROM operational.rota_shifts s
    WHERE s.id = $2 AND s.account_id = $1 AND s.taken_off_at IS NULL AND s.answer IS DISTINCT FROM 'no' AND s.starts_at > now() ON CONFLICT (shift_id) WHERE ended_at IS NULL DO NOTHING RETURNING id`, [me.accountId, shiftId])).rows[0];
  if (!r) return !!(await op().query('SELECT 1 FROM operational.rota_swaps WHERE shift_id = $1 AND asked_by = $2 AND ended_at IS NULL', [shiftId, me.accountId])).rowCount; // asked already: that is what he wanted
  await auditEvent(me.accountId, 'rota.swap_asked', { shift: shiftId }); return true;
}
/** He keeps his shift after all, until an admin has said yes. A colleague who had said he would is told. */
export async function keepShift(me: Me, id: string): Promise<boolean> {
  if (!UUID.test(id)) return false;
  const r = (await op().query(`UPDATE operational.rota_swaps SET ended_at = now(), outcome = 'taken_back' WHERE id = $1 AND asked_by = $2 AND ended_at IS NULL RETURNING shift_id, taken_by`, [id, me.accountId])).rows[0];
  if (!r) return false;
  await auditEvent(me.accountId, 'rota.swap_taken_back', { shift: r.shift_id }); if (r.taken_by) tell(r.taken_by, 'rotaSwapOver'); return true;
}
const tell = (who: string, line: 'rotaSwapOver' | 'rotaSwapDone' | 'rotaSwapNo' | 'rotaSwapOpen') => void notify(who, 'System', lines[line](), null, line).catch(() => {});
export type Took = 'ok' | 'gone' | 'busy';
/** He says he will take it. Asked again at the admin's yes, as his own plan may change. */
export async function takeSwap(me: Me, id: string): Promise<Took> {
  if (!UUID.test(id)) return 'gone';
  const r = (await op().query(`UPDATE operational.rota_swaps w SET taken_by = $1, taken_at = now() FROM operational.rota_shifts s WHERE w.id = $2 AND s.id = w.shift_id AND ${LIVE} AND w.taken_by IS NULL AND w.asked_by <> $1
    AND EXISTS (SELECT 1 FROM operational.accounts a WHERE a.id = $1 AND a.deletion_requested_at IS NULL AND CASE WHEN s.duty = 'moderator' THEN a.role IN ('moderator', 'admin') ELSE a.role = 'expert' AND a.expert_status = 'verified' END)
    AND ${FREE('$1')} RETURNING w.shift_id`, [me.accountId, id])).rows[0];
  if (r) { await auditEvent(me.accountId, 'rota.swap_offered', { shift: r.shift_id }); return 'ok'; }
  const now = (await op().query(`SELECT w.taken_by, ${FREE('$2')} AS free, w.asked_by = $2 AS own FROM operational.rota_swaps w JOIN operational.rota_shifts s ON s.id = w.shift_id WHERE w.id = $1 AND ${LIVE}`, [id, me.accountId])).rows[0];
  return now?.taken_by === me.accountId ? 'ok' : now && !now.taken_by && !now.free && !now.own ? 'busy' : 'gone';
}
/** He can't after all: it is open to the others again, and the one who asked is told (F473): he may think it is covered. */
export async function letSwapGo(me: Me, id: string): Promise<boolean> {
  if (!UUID.test(id)) return false;
  const r = (await op().query('UPDATE operational.rota_swaps SET taken_by = NULL, taken_at = NULL WHERE id = $1 AND taken_by = $2 AND ended_at IS NULL RETURNING shift_id, asked_by', [id, me.accountId])).rows[0];
  if (!r) return false;
  await auditEvent(me.accountId, 'rota.swap_let_go', { shift: r.shift_id }); tell(r.asked_by, 'rotaSwapOpen'); return true;
}

const admin = (me: Me) => { if (me.role !== 'admin') throw new Error('forbidden'); };
/** Swaps two people agreed on, waiting for an admin */
export async function swapsToDecide(me: Me): Promise<Swap[]> { admin(me); return (await op().query(`${READ} WHERE ${LIVE} AND w.taken_by IS NOT NULL ORDER BY s.starts_at`)).rows.map(row); }
export const swapsWaiting = async (): Promise<number> => (await op().query(`SELECT count(*)::int AS n FROM operational.rota_swaps w JOIN operational.rota_shifts s ON s.id = w.shift_id WHERE ${LIVE} AND w.taken_by IS NOT NULL`)).rows[0].n;
/** Yes: the first one's shift comes off the plan and the colleague's goes on, in one step. No: it stays as it was. */
export async function decideSwap(me: Me, id: string, yes: boolean): Promise<'ok' | 'gone' | 'busy'> {
  admin(me); if (!UUID.test(id)) return 'gone';
  const c = await op().connect(); let w: Record<string, any> | undefined;
  try {
    await c.query('BEGIN');
    w = (await c.query(`SELECT w.shift_id, w.asked_by, w.taken_by, s.duty, s.starts_at, s.ends_at FROM operational.rota_swaps w JOIN operational.rota_shifts s ON s.id = w.shift_id WHERE w.id = $1 AND ${LIVE} AND w.taken_by IS NOT NULL FOR UPDATE`, [id])).rows[0];
    if (!w) { await c.query('ROLLBACK'); return 'gone'; }
    if (yes) {
      // the same lock putOn and answerRota take: one plan for him at a time
      const fit = (await c.query(`SELECT 1 FROM operational.accounts a WHERE a.id = $1 AND ${FIT} FOR UPDATE`, [w.taken_by, w.duty])).rowCount;
      const free = fit && (await c.query(`SELECT 1 FROM operational.rota_shifts s WHERE s.id = $2 AND ${FREE('$1')}`, [w.taken_by, w.shift_id])).rowCount;
      if (!free) { await c.query('ROLLBACK'); return 'busy'; }
      await c.query('UPDATE operational.rota_shifts SET taken_off_at = now() WHERE id = $1', [w.shift_id]);
      await c.query(`INSERT INTO operational.rota_shifts (account_id, duty, starts_at, ends_at, put_by, answer, answered_at, derived_from) VALUES ($1, $2, $3, $4, $5, 'yes', now(), 'rota_swaps')`, [w.taken_by, w.duty, w.starts_at, w.ends_at, me.accountId]);
    }
    await c.query('UPDATE operational.rota_swaps SET ended_at = now(), outcome = $2 WHERE id = $1', [id, yes ? 'swapped' : 'refused']); await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(me.accountId, 'rota.swap_decided', { shift: w.shift_id, answer: yes ? 'yes' : 'no' });
  for (const who of [w.asked_by, w.taken_by]) tell(who, yes ? 'rotaSwapDone' : 'rotaSwapNo');
  return 'ok';
}
/** s23: his own part: what he asked, and what he said he would take. The other one is not named. */
export const swapsExport = async (me: string) => (await op().query(`SELECT s.duty, s.starts_at AS "from", s.ends_at AS "to", CASE WHEN w.asked_by = $1 THEN 'you asked' ELSE 'you would take it' END AS part, w.captured_at AS "askedAt", w.outcome
  FROM operational.rota_swaps w JOIN operational.rota_shifts s ON s.id = w.shift_id WHERE $1 IN (w.asked_by, w.taken_by) ORDER BY w.captured_at`, [me])).rows;
