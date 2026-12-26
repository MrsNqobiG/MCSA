import cfg from '../../../config/rota.v0.json';
import { getPool, inOne } from './db';
import { auditEvent } from './audit';
import { PROVINCES } from './profile-details';
import { lines, notifyIn } from './notifications';
import { NEEDS, gaps, type Duty, type Gap } from './rota';

/**
 * AD-15 (F243) — planned power cuts, typed in by an admin, and whether enough people are on the plan then. No schedule is fetched: that is a
 * later choice and may cost money (§12.2, §12.3). It changes nobody's alerts, like the plan itself.
 */
type Me = { accountId: string; role: string };
export const HEARD = { company: 'The power company', municipality: 'The municipality', person: 'Somebody told us' } as const, EXTRA = cfg.extraInACut, AHEAD = 30, LONG = 24;
export type Heard = keyof typeof HEARD;
export interface Cut { id: string; where: string; from: string; to: string; heard: Heard; people: { who: string; duty: Duty; answer: 'yes' | 'no' | null }[]; short: { duty: 'first' | 'backup'; gaps: Gap[] }[] }
const HOUR = 3_600_000, admin = (me: Me) => { if (me.role !== 'admin') throw new Error('forbidden'); }, where = (p: string | null) => p ?? 'The whole country';
/** in a cut we want this many: one more backup than on a normal hour, because the one on call may lose his signal */
export const wanted = { first: NEEDS.first, backup: NEEDS.backup + EXTRA };

export async function cuts(me: Me): Promise<Cut[]> {
  admin(me); const op = getPool('operational'), list = (await op.query('SELECT * FROM operational.power_cuts WHERE taken_off_at IS NULL AND ends_at > now() ORDER BY starts_at, province LIMIT 100')).rows; if (!list.length) return [];
  const on = (await op.query(`SELECT s.starts_at, s.ends_at, s.duty, s.answer, a.handle FROM operational.rota_shifts s JOIN operational.accounts a ON a.id = s.account_id WHERE s.taken_off_at IS NULL AND a.deletion_requested_at IS NULL AND s.ends_at > now() AND s.starts_at < $1 ORDER BY s.starts_at, lower(a.handle)`, [new Date(Math.max(...list.map((c) => c.ends_at.getTime())))])).rows;
  return list.map((c) => {
    const from = new Date(Math.max(c.starts_at.getTime(), Math.floor(Date.now() / HOUR) * HOUR)), then = on.filter((s) => s.starts_at < c.ends_at && s.ends_at > from);
    const short = (['first', 'backup'] as const).map((duty) => ({ duty, gaps: gaps(then.filter((s) => s.duty === duty).map((s) => ({ from: s.starts_at.toISOString(), to: s.ends_at.toISOString(), answer: s.answer })), wanted[duty], from, c.ends_at) })).filter((x) => x.gaps.length);
    return { id: c.id, where: where(c.province), from: c.starts_at.toISOString(), to: c.ends_at.toISOString(), heard: c.heard_from, people: then.map((s) => ({ who: s.handle, duty: s.duty, answer: s.answer })), short };
  });
}
/** Those on the plan then are told once, whatever their province: we don't ask staff where they live. */
export async function addCut(me: Me, province: string | null, from: Date, hours: number, heard: Heard): Promise<'ok' | 'bad_time' | 'bad_place' | 'there'> {
  admin(me); if (province !== null && !PROVINCES.includes(province)) return 'bad_place';
  const t = from.getTime(); if (Number.isNaN(t) || !(hours >= 0.5 && hours <= LONG) || t + hours * HOUR <= Date.now() || t > Date.now() + AHEAD * 24 * HOUR) return 'bad_time';
  const to = new Date(t + hours * HOUR), cut = await inOne(async (c) => {
    const r = (await c.query('INSERT INTO operational.power_cuts (province, starts_at, ends_at, heard_from, put_by) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING RETURNING id', [province, from, to, heard, me.accountId])).rows[0]; if (!r) return null;
    const on = (await c.query(`SELECT DISTINCT account_id FROM operational.rota_shifts WHERE taken_off_at IS NULL AND answer IS DISTINCT FROM 'no' AND starts_at < $2 AND ends_at > GREATEST($1, now())`, [from, to])).rows;
    await notifyIn(c, on.map((s) => s.account_id), 'System', lines.powerCut(), null, 'powerCut'); return r.id as string; // L847: with the cut, or not at all
  });
  if (!cut) return 'there';
  await auditEvent(me.accountId, 'power_cut.added', { cut });
  return 'ok';
}
export async function takeOffCut(me: Me, id: string): Promise<boolean> {
  admin(me); const r = await getPool('operational').query('UPDATE operational.power_cuts SET taken_off_at = now() WHERE id = $1 AND taken_off_at IS NULL AND ends_at > now()', [id]); if (!r.rowCount) return false;
  await auditEvent(me.accountId, 'power_cut.taken_off', { cut: id }); return true;
}
/** the cuts that touch his own shifts, for /staff/rota */
export async function cutsIn(shifts: { id: string; from: string; to: string }[]): Promise<Record<string, { where: string; from: string; to: string }[]>> {
  if (!shifts.length) return {}; const all = (await getPool('operational').query('SELECT province, starts_at, ends_at FROM operational.power_cuts WHERE taken_off_at IS NULL AND ends_at > now() ORDER BY starts_at, province')).rows;
  return Object.fromEntries(shifts.map((s) => [s.id, all.filter((c) => c.starts_at < new Date(s.to) && c.ends_at > new Date(s.from)).map((c) => ({ where: where(c.province), from: c.starts_at.toISOString(), to: c.ends_at.toISOString() }))]));
}
/** upcoming cuts with too few people on the plan */
export const cutsShort = async (): Promise<number> => (await cuts({ accountId: '', role: 'admin' })).filter((c) => c.short.length).length;
/** X-10 (F248): what men may know, for every province at once, so a phone never says which one is his. Only the next two days: a stand-in. */
export const SOON_HOURS = 48;
export interface SoonCut { province: string | null; from: string; to: string; heard: Heard }
export const cutsSoon = async (): Promise<SoonCut[]> => (await getPool('operational').query(`SELECT province, starts_at, ends_at, heard_from FROM operational.power_cuts WHERE taken_off_at IS NULL AND ends_at > now() AND starts_at < now() + make_interval(hours => $1) ORDER BY starts_at, province LIMIT 100`, [SOON_HOURS])).rows
  .map((c) => ({ province: c.province, from: c.starts_at.toISOString(), to: c.ends_at.toISOString(), heard: c.heard_from }));
