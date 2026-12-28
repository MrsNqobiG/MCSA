import { getPool } from './db';
import { auditEvent } from './audit';
import { tellAdmins } from './approvals';
import { lines, notify } from './notifications';

/**
 * N69 (F230) — the transparency report: how often staff stepped in, and what men asked for their own data, in one finished quarter. Totals only.
 * Every number passes the check below before anybody sees it, admins too. One admin sends it, another agrees; once agreed, anybody can read it on /transparency (N78; operator, 26 Dec).
 */
export const LEAST = 10, NOTE = 300; // Δ142: under ten is not shown
type Me = { accountId: string; role: string };
export interface Count { n: number; /** how many of them belong to the one person who has the most */ most: number }
export type Figures = Record<string, number | null>;
/** `sum`: the figure that the others in the group add up to, near enough. One hidden part and a shown sum would give the part away. */
export interface Group { id: string; name: string; sum: string | null; items: [string, string][]; /** men, not times: only those who said yes to research, rounded down to ten (F374) */ men?: true }
export const GROUPS: Group[] = [
  { id: 'reports', name: 'What men reported', sum: 'filed', items: [['filed', 'Reports men sent'], ['kept', 'Decided: it stays up'], ['removed', 'Decided: taken down']] },
  { id: 'steps', name: 'What a man was told', sum: null, items: [['warned', 'Warnings'], ['paused', 'Pauses in one room'], ['banned', 'Bans']] },
  { id: 'looks', name: 'Second looks', sum: 'asked', items: [['asked', 'Asked for'], ['changed', 'The decision was changed'], ['stayed', 'The decision stayed']] },
  { id: 'rights', name: 'What men did with their own data', sum: null, items: [['copies', 'Downloaded a copy'], ['deleted', 'Accounts deleted for good']] },
  // N74: what a man did in real life with somebody else, never how long he was in the app (Δ009)
  { id: 'people', name: 'What men did with other people', sum: null, men: true, items: [['asked_pro', 'Asked for a session with a professional'], ['met_pro', 'Of them, had the session'], ['got_grootman', 'Got a grootman'], ['did_task', 'Did a task with their grootman'], ['at_huddle', 'Were at a crew huddle']] }
];
export const PEOPLE = GROUPS.find((g) => g.id === 'people')!;
/** the groups a report has: one sent before a group was thought of never says "not shown" for it */
export const groupsIn = (f: Figures): Group[] => GROUPS.filter((g) => g.items.some(([k]) => k in f));
const KEYS = GROUPS.flatMap((g) => g.items.map(([k]) => k));

/** The disclosure check (Δ142): under ten, none included, is hidden; so is one that is mostly one person; and a sum whose parts are not all shown. */
export function safeFigures(c: Record<string, Count>): Figures {
  const out: Figures = Object.fromEntries(KEYS.map((k) => [k, c[k].n >= LEAST && c[k].most * 2 <= c[k].n ? c[k].n : null]));
  for (const g of GROUPS) if (g.men) for (const [k] of g.items) { const n = out[k]; if (n !== null) out[k] = Math.floor(n / 10) * 10; }
  for (const g of GROUPS) if (g.sum && g.items.some(([k]) => out[k] === null)) out[g.sum] = null;
  return out;
}

/** '2026-Q3' → its first day and the first day after it, in South Africa */
const bounds = (q: string): [string, string] => { const y = Number(q.slice(0, 4)), n = Number(q.slice(6)); return [`${y}-${String(n * 3 - 2).padStart(2, '0')}-01`, n === 4 ? `${y + 1}-01-01` : `${y}-${String(n * 3 + 1).padStart(2, '0')}-01`]; };
/** the last four quarters that are over, newest first */
export function quarters(now = new Date()): string[] {
  const sa = new Date(now.getTime() + 2 * 3_600_000); let y = sa.getUTCFullYear(), n = Math.floor(sa.getUTCMonth() / 3) + 1;
  return Array.from({ length: 4 }, () => { n -= 1; if (!n) { n = 4; y -= 1; } return `${y}-Q${n}`; });
}

async function count(q: string): Promise<Record<string, Count>> {
  const at = (col: string) => `${col} >= $1::timestamp AT TIME ZONE 'Africa/Johannesburg' AND ${col} < $2::timestamp AT TIME ZONE 'Africa/Johannesburg'`;
  const by = (k: string, from: string, when: string, who: string) => `SELECT '${k}' AS k, COALESCE(sum(n), 0)::int AS n, COALESCE(max(n), 0)::int AS most FROM (SELECT count(*) AS n FROM ${from} AND ${at(when)} GROUP BY ${who}) x`;
  // a report about a man counts by the man it is about; a post's own author is behind target_ref
  const about = `COALESCE((SELECT p.account_id::text FROM operational.posts p WHERE r.target_kind = 'post' AND p.id::text = r.target_ref), lower(r.target_ref))`, real = 'operational.reports r WHERE NOT r.is_demo_target';
  const op = [by('filed', real, 'r.created_at', 'r.reporter_account_id'), by('kept', `${real} AND r.status = 'kept'`, 'r.decided_at', about), by('removed', `${real} AND r.status = 'removed'`, 'r.decided_at', about),
    by('warned', `operational.staff_notices s WHERE s.kind = 'warning'`, 's.created_at', 's.account_id'), by('paused', `operational.staff_notices s WHERE s.kind = 'timeout'`, 's.created_at', 's.account_id'), by('banned', `operational.bans b WHERE b.outcome = 'agreed'`, 'b.decided_at', 'b.account_id'),
    by('asked', 'operational.second_looks l WHERE true', 'l.created_at', 'l.account_id'), by('changed', `operational.second_looks l WHERE l.outcome = 'changed'`, 'l.decided_at', 'l.account_id'), by('stayed', `operational.second_looks l WHERE l.outcome = 'kept'`, 'l.decided_at', 'l.account_id')];
  const au = [by('copies', `audit.log WHERE event_type = 'subject.access_export'`, 'at', 'actor'), by('deleted', `audit.log WHERE event_type = 'subject.deleted'`, 'at', `meta->>'accountRef'`)];
  // each man once, and only a man whose "Research" switch is on now
  const men = (k: string, from: string, who: string) => `SELECT '${k}' AS k, count(DISTINCT ${who})::int AS n, least(count(DISTINCT ${who}), 1)::int AS most FROM ${from} AND ${who} IN (SELECT id FROM yes)`, asked = `operational.bookings b WHERE ${at('b.created_at')}`;
  const people = `WITH yes AS (SELECT a.id FROM operational.accounts a WHERE a.role = 'member' AND a.deletion_requested_at IS NULL AND (SELECT c.granted FROM operational.consent_records c WHERE c.account_id = a.id AND c.purpose = 'research' ORDER BY c.id DESC LIMIT 1)) ` + [
    men('asked_pro', asked, 'b.member_account_id'), men('met_pro', `${asked} AND b.status = 'confirmed' AND b.not_met_at IS NULL AND b.starts_at < now()`, 'b.member_account_id'),
    men('got_grootman', `operational.mentorship m WHERE ${at('m.created')}`, 'm.member_id'), men('did_task', `operational.grootman_tasks t JOIN operational.mentorship m ON m.id = t.mentorship_id WHERE ${at('t.confirmed_at')}`, 'm.member_id'),
    men('at_huddle', `operational.crew_huddle_presence h WHERE ${at('h.first_at')}`, 'h.account_id')].join(' UNION ALL ');
  const [a, b, c] = await Promise.all([getPool('operational').query(op.join(' UNION ALL '), bounds(q)), getPool('audit').query(au.join(' UNION ALL '), bounds(q)), getPool('operational').query(people, bounds(q))]);
  return Object.fromEntries([...a.rows, ...b.rows, ...c.rows].map((r) => [r.k, { n: r.n, most: r.most }]));
}
const admin = (me: Me) => { if (me.role !== 'admin') throw new Error('forbidden'); };
export async function draft(me: Me, quarter: string): Promise<Figures> { admin(me); return safeFigures(await count(quarter)); }

export interface Report { id: string; quarter: string; figures: Figures; by: string | null; at: string; mine: boolean; state: 'waiting' | 'agreed' | 'refused' | 'withdrawn'; decidedBy: string | null; decidedAt: string | null; note: string | null }
export async function reports(me: Me): Promise<Report[]> {
  admin(me);
  return (await getPool('operational').query(`SELECT t.*, a.handle AS by, d.handle AS decider FROM operational.transparency_reports t LEFT JOIN operational.accounts a ON a.id = t.sent_by LEFT JOIN operational.accounts d ON d.id = t.decided_by ORDER BY t.sent_at DESC LIMIT 20`)).rows
    .map((r) => ({ id: r.id, quarter: r.quarter, figures: r.figures, by: r.by, at: r.sent_at.toISOString(), mine: r.sent_by === me.accountId, state: r.outcome ?? 'waiting', decidedBy: r.decider, decidedAt: r.decided_at?.toISOString() ?? null, note: r.note }));
}
/** N78 (F262): what anybody may read. Agreed ones only, and nothing about who sent or agreed them. */
export async function published(): Promise<{ quarter: string; figures: Figures; at: string }[]> {
  return (await getPool('operational').query(`SELECT quarter, figures, decided_at FROM operational.transparency_reports WHERE outcome = 'agreed' ORDER BY quarter DESC`)).rows
    .map((r) => ({ quarter: r.quarter, figures: Object.fromEntries(KEYS.filter((k) => k in r.figures).map((k) => [k, r.figures[k] ?? null])), at: r.decided_at.toISOString() }));
}
export async function reportsWaiting(): Promise<number> { return (await getPool('operational').query('SELECT count(*)::int AS n FROM operational.transparency_reports WHERE outcome IS NULL')).rows[0].n; }
export async function send(me: Me, quarter: string): Promise<'ok' | 'already' | 'not_yet'> {
  admin(me); if (!quarters().includes(quarter)) return 'not_yet';
  const r = (await getPool('operational').query(`INSERT INTO operational.transparency_reports (quarter, figures, sent_by) SELECT $1, $2, a.id FROM operational.accounts a WHERE a.id = $3 AND a.role = 'admin' ON CONFLICT DO NOTHING RETURNING id`, [quarter, JSON.stringify(await draft(me, quarter)), me.accountId])).rows[0];
  if (!r) return 'already';
  await auditEvent(me.accountId, 'transparency.sent', { report: r.id, quarter }); await tellAdmins(me.accountId); return 'ok';
}
/** a different admin agrees or says no; the one who sent it may only take it back */
export async function decide(me: Me, id: string, outcome: 'agreed' | 'refused' | 'withdrawn', note = ''): Promise<'ok' | 'gone' | 'own' | 'bad_request'> {
  admin(me); const why = note.trim(); if (outcome === 'refused' && (!why || why.length > NOTE)) return 'bad_request';
  const r = (await getPool('operational').query(`UPDATE operational.transparency_reports t SET outcome = $2, decided_by = $3, decided_at = now(), note = $4 WHERE t.id = $1 AND t.outcome IS NULL AND (t.sent_by IS NOT DISTINCT FROM $3) = ($2 = 'withdrawn')
      AND EXISTS (SELECT 1 FROM operational.accounts a WHERE a.id = $3 AND a.role = 'admin')
      AND ($2 <> 'agreed' OR EXISTS (SELECT 1 FROM operational.accounts a WHERE a.id = t.sent_by AND a.role = 'admin' AND a.deletion_requested_at IS NULL)) RETURNING t.sent_by`, [id, outcome, me.accountId, outcome === 'refused' ? why : null])).rows[0];
  if (!r) return outcome !== 'withdrawn' && (await getPool('operational').query('SELECT 1 FROM operational.transparency_reports WHERE id = $1 AND outcome IS NULL AND sent_by = $2', [id, me.accountId])).rowCount ? 'own' : 'gone';
  await auditEvent(me.accountId, `transparency.${outcome}`, { report: id });
  if (outcome !== 'withdrawn' && r.sent_by) void notify(r.sent_by, 'System', lines.approvalDone(), null, 'approvalDone').catch(() => {});
  return 'ok';
}
