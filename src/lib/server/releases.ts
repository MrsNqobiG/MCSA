import { getPool } from './db';
import { lines, notify } from './notifications';

/**
 * F366 (N68): every number or finding that leaves the team, of every kind, in one list: what waits for a second admin, and what went out or was refused, and by whom.
 * It only reads. The yes or no is given on the release's own page, where its checks run again.
 */
type Me = { accountId: string; role: string };
export type Kind = 'report' | 'table' | 'finding' | 'sponsor';
export interface Release { kind: Kind; id: string; /** the study, or the sponsor */ study: string | null; name: string; state: 'waiting' | 'out' | 'refused'; first: string | null; second: string | null; at: string; mine: boolean }
export const PAGE = 20;
/** a refused table keeps no name for who refused it: the log has that */
const ALL = `(SELECT 'report' AS kind, t.id, NULL::uuid AS study, t.quarter AS name, CASE t.outcome WHEN 'agreed' THEN 'out' WHEN 'refused' THEN 'refused' ELSE 'waiting' END AS state, t.sent_by AS first, t.decided_by AS second, COALESCE(t.decided_at, t.sent_at) AS at
    FROM operational.transparency_reports t WHERE t.outcome IS DISTINCT FROM 'withdrawn'
  UNION ALL SELECT 'table', r.id, r.study_id, s.title || ', for ' || r.team, CASE r.state WHEN 'released' THEN 'out' WHEN 'refused' THEN 'refused' ELSE 'waiting' END, r.checked_by, r.released_by, COALESCE(r.released_at, r.sent_at, r.captured_at)
    FROM operational.research_requests r JOIN operational.studies s ON s.id = r.study_id WHERE r.state IN ('checking', 'released', 'refused')
  UNION ALL SELECT 'finding', f.id, f.study_id, s.title || ', ' || f.quarter, CASE WHEN f.shown_at IS NULL THEN 'waiting' ELSE 'out' END, f.made_by, f.shown_by, COALESCE(f.shown_at, f.captured_at)
    FROM operational.study_findings f JOIN operational.studies s ON s.id = f.study_id
  UNION ALL SELECT 'sponsor', p.id, p.sponsor_id, s.name || ', ' || p.quarter, CASE p.outcome WHEN 'agreed' THEN 'out' WHEN 'refused' THEN 'refused' ELSE 'waiting' END, p.sent_by, p.decided_by, COALESCE(p.decided_at, p.sent_at)
    FROM operational.sponsor_reports p JOIN operational.sponsors s ON s.id = p.sponsor_id WHERE p.outcome IS DISTINCT FROM 'withdrawn') x`;
const op = () => getPool('operational');
const isAdmin = async (me: Me) => me.role === 'admin' && !!(await op().query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'admin' AND deletion_requested_at IS NULL`, [me.accountId])).rowCount;
const READ = `SELECT x.*, a.handle AS first_name, b.handle AS second_name, x.first IS NOT DISTINCT FROM $1 AS mine FROM ${ALL} LEFT JOIN operational.accounts a ON a.id = x.first LEFT JOIN operational.accounts b ON b.id = x.second`;
const shape = (r: Record<string, never> & { at: Date }): Release => ({ kind: r.kind, id: r.id, study: r.study, name: r.name, state: r.state, first: r.first_name, second: r.second_name, at: r.at.toISOString(), mine: r.mine });

/** everything that waits, the oldest first; and one page of what is decided, the newest first, with how many there are in all */
export async function releases(me: Me, page = 1): Promise<{ waiting: Release[]; decided: Release[]; total: number }> {
  if (!(await isAdmin(me))) throw new Error('forbidden');
  const [w, d, n] = await Promise.all([op().query(`${READ} WHERE x.state = 'waiting' ORDER BY x.at, x.id`, [me.accountId]),
    op().query(`${READ} WHERE x.state <> 'waiting' ORDER BY x.at DESC, x.id LIMIT ${PAGE} OFFSET $2`, [me.accountId, (page - 1) * PAGE]), op().query(`SELECT count(*)::int AS n FROM ${ALL} WHERE x.state <> 'waiting'`)]);
  return { waiting: w.rows.map(shape), decided: d.rows.map(shape), total: n.rows[0].n };
}
export const releasesWaiting = async (): Promise<number> => (await op().query(`SELECT count(*)::int AS n FROM ${ALL} WHERE x.state = 'waiting'`)).rows[0].n;

/** F479: one admin put a number or a finding forward: the others are told, and led to this list. Not the transparency report: it has its own notice. */
export async function askSecond(first: string): Promise<void> {
  for (const r of (await op().query(`SELECT id FROM operational.accounts WHERE role = 'admin' AND id <> $1 AND deletion_requested_at IS NULL`, [first])).rows) void notify(r.id, 'System', lines.releaseAsked(), null, 'releaseAsked').catch(() => {});
}
/** and the one who put it forward hears that somebody else decided */
export const tellFirst = (first: string | null, by: string): void => { if (first && first !== by) void notify(first, 'System', lines.releaseDone(), null, 'releaseDone').catch(() => {}); };

/** N78: what went out that is not itself public, for anybody to read: which kind, when, and for a sponsor which months. Never whose: who sponsors is that sponsor's to say. */
export async function wentOut(): Promise<{ kind: 'table' | 'sponsor'; at: string; quarter: string | null }[]> {
  return (await op().query(`SELECT 'table' AS kind, released_at AS at, NULL AS quarter FROM operational.research_requests WHERE state = 'released' UNION ALL SELECT 'sponsor', decided_at, quarter FROM operational.sponsor_reports WHERE outcome = 'agreed' ORDER BY at DESC`)).rows
    .map((r) => ({ kind: r.kind, at: r.at.toISOString(), quarter: r.quarter }));
}
