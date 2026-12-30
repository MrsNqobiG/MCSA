import { createHmac, randomBytes } from 'node:crypto';
import { getPool } from './db';
import { env } from './env';
import { auditEvent } from './audit';
import { askSecond, tellFirst } from './releases';
import { quarters } from './transparency';

/**
 * F368 (N75, SP-05): what a sponsor may read about its own men: three totals for one finished quarter, never who.
 * `joined`: men with its code. `sessions`: how many of them had a session with a professional after they joined.
 * `huddles` (F399): how many came to a crew huddle, only among men who read that before they typed the code (`told`). Goals and plans stay on his phone and
 * nobody writes down who came to a talk, so neither is in it. The server does not know how long a course is, so no course is called finished. The sponsor knows its own people, so a total is
 * shown only when at least ten men are in it AND at least ten are not: "everybody" would tell on every one of them. Then it is rounded down to ten.
 * One admin sends it, a different one agrees, and an admin makes a link. The link is kept as a keyed hash and runs out. The pool is never in it: a pool that
 * goes down by one would count one man's session. ⟦LAWYER-UNSIGNED⟧ docs/quality/signoff/items/lawyer/SP-05.md
 */
export const GROUP = 10, NOTE = 300, LINK_DAYS = 30; // ten: operator 19 Oct. The days are a stand-in
type Me = { accountId: string; role: string };
export interface Totals { joined: number | null; sessions: number | null; huddles: number | null }
export type No = 'forbidden' | 'gone' | 'own' | 'already' | 'not_yet' | 'small' | 'no_reason';
type Said = { ok: true } | { ok: false; reason: No };
const no = (reason: No) => ({ ok: false as const, reason }), op = () => getPool('operational');
const isAdmin = async (me: Me) => me.role === 'admin' && !!(await op().query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'admin' AND deletion_requested_at IS NULL`, [me.accountId])).rowCount;
const hashOf = (code: string) => createHmac('sha256', env().SESSION_SECRET).update('mcsa-sponsor-report:' + code).digest('hex');
const tens = (n: number) => Math.floor(n / GROUP) * GROUP;

/** The check. Two totals that round to the same ten would say "everybody" again, so the smaller group is hidden then too. `told`: the men huddles are counted among. */
export function safeTotals(men: number, sessions: number, told = 0, huddles = 0): Totals {
  const joined = men >= GROUP ? tens(men) : null, part = (n: number, of: number) => (joined !== null && n >= GROUP && of - n >= GROUP && tens(n) < joined ? tens(n) : null);
  return { joined, sessions: part(sessions, men), huddles: part(huddles, told) };
}
/** '2026-Q3' → the first moment of it and of the next one, in South Africa */
const START = `make_timestamptz(left($2, 4)::int, right($2, 1)::int * 3 - 2, 1, 0, 0, 0, 'Africa/Johannesburg')`, END = `((make_date(left($2, 4)::int, right($2, 1)::int * 3 - 2, 1) + interval '3 months') AT TIME ZONE 'Africa/Johannesburg')`;
async function totals(sponsor: string, quarter: string): Promise<Totals | null> {
  const r = (await op().query(`SELECT count(a.id)::int AS men, count(a.id) FILTER (WHERE EXISTS (SELECT 1 FROM operational.bookings b WHERE b.member_account_id = a.id AND b.status = 'confirmed' AND b.not_met_at IS NULL
        AND b.starts_at >= greatest(${START}, m.captured_at) AND b.starts_at < ${END}))::int AS sessions,
        count(a.id) FILTER (WHERE m.told = 2)::int AS told, count(a.id) FILTER (WHERE m.told = 2 AND EXISTS (SELECT 1 FROM operational.crew_huddle_presence h WHERE h.account_id = a.id AND h.first_at >= greatest(${START}, m.captured_at) AND h.first_at < ${END}))::int AS huddles
      FROM operational.sponsors s LEFT JOIN operational.sponsor_members m ON m.sponsor_id = s.id AND m.captured_at < ${END} LEFT JOIN operational.accounts a ON a.id = m.account_id AND a.deletion_requested_at IS NULL
      WHERE s.id = $1 GROUP BY s.id`, [sponsor, quarter])).rows[0];
  return r ? safeTotals(r.men, r.sessions, r.told, r.huddles) : null;
}
export async function draft(me: Me, sponsor: string, quarter: string): Promise<Totals | null> { if (!(await isAdmin(me))) throw new Error('forbidden'); return totals(sponsor, quarter); }

export interface Report extends Totals { id: string; sponsor: string; quarter: string; state: 'waiting' | 'agreed' | 'refused' | 'withdrawn'; by: string | null; at: string; mine: boolean; decidedBy: string | null; decidedAt: string | null; note: string | null; linkUntil: string | null }
export async function sponsorsList(me: Me): Promise<{ id: string; name: string }[]> { if (!(await isAdmin(me))) throw new Error('forbidden'); return (await op().query('SELECT id, name FROM operational.sponsors ORDER BY lower(name)')).rows; }
export async function reportsFor(me: Me, sponsor: string): Promise<Report[]> {
  if (!(await isAdmin(me))) throw new Error('forbidden');
  return (await op().query(`SELECT t.*, s.name, a.handle AS by, d.handle AS decider, CASE WHEN t.link_until > now() THEN t.link_until END AS live FROM operational.sponsor_reports t JOIN operational.sponsors s ON s.id = t.sponsor_id
      LEFT JOIN operational.accounts a ON a.id = t.sent_by LEFT JOIN operational.accounts d ON d.id = t.decided_by WHERE t.sponsor_id = $1 ORDER BY t.sent_at DESC`, [sponsor])).rows
    .map((r) => ({ id: r.id, sponsor: r.name, quarter: r.quarter, joined: r.joined, sessions: r.sessions, huddles: r.huddles, state: r.outcome ?? 'waiting', by: r.by, at: r.sent_at.toISOString(), mine: r.sent_by === me.accountId, decidedBy: r.decider, decidedAt: r.decided_at?.toISOString() ?? null, note: r.note, linkUntil: r.live?.toISOString() ?? null }));
}
/** The totals are worked out again here: nothing the page sends is believed. */
export async function sendReport(me: Me, sponsor: string, quarter: string): Promise<Said> {
  if (!(await isAdmin(me))) return no('forbidden'); if (!quarters().includes(quarter)) return no('not_yet'); const t = await totals(sponsor, quarter); if (!t) return no('gone'); if (t.joined === null) return no('small');
  const r = (await op().query('INSERT INTO operational.sponsor_reports (sponsor_id, quarter, joined, sessions, huddles, sent_by) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING RETURNING id', [sponsor, quarter, t.joined, t.sessions, t.huddles, me.accountId])).rows[0];
  if (!r) return no('already'); await auditEvent(me.accountId, 'sponsor.report_sent', { report: r.id }); await askSecond(me.accountId); return { ok: true };
}
/** a different admin agrees or says no; the one who sent it may only take it back */
export async function decideReport(me: Me, id: string, outcome: 'agreed' | 'refused' | 'withdrawn', note = ''): Promise<Said> {
  const why = note.trim(); if (!(await isAdmin(me))) return no('forbidden'); if (outcome === 'refused' && (!why || why.length > NOTE)) return no('no_reason');
  const r = (await op().query(`UPDATE operational.sponsor_reports SET outcome = $2, decided_by = $3, decided_at = now(), note = $4 WHERE id = $1 AND outcome IS NULL AND (sent_by IS NOT DISTINCT FROM $3) = ($2 = 'withdrawn') RETURNING sent_by`, [id, outcome, me.accountId, outcome === 'refused' ? why : null])).rows[0];
  if (!r) return no((await op().query('SELECT 1 FROM operational.sponsor_reports WHERE id = $1 AND outcome IS NULL AND sent_by = $2', [id, me.accountId])).rowCount ? 'own' : 'gone');
  await auditEvent(me.accountId, `sponsor.report_${outcome}`, { report: id }); tellFirst(r.sent_by, me.accountId); return { ok: true };
}
/** A new link, shown this once. The one before it stops working. */
export async function makeLink(me: Me, id: string): Promise<{ ok: true; code: string } | { ok: false; reason: No }> {
  if (!(await isAdmin(me))) return no('forbidden'); const code = randomBytes(24).toString('base64url');
  if (!(await op().query(`UPDATE operational.sponsor_reports SET code_hash = $2, link_until = now() + make_interval(days => $3) WHERE id = $1 AND outcome = 'agreed'`, [id, hashOf(code), LINK_DAYS])).rowCount) return no('gone');
  await auditEvent(me.accountId, 'sponsor.report_link', { report: id }); return { ok: true, code }; // never the link itself
}
/** one admin is enough to stop a link */
export async function endLink(me: Me, id: string): Promise<Said> {
  if (!(await isAdmin(me))) return no('forbidden'); if (!(await op().query('UPDATE operational.sponsor_reports SET code_hash = NULL, link_until = NULL WHERE id = $1 AND code_hash IS NOT NULL', [id])).rowCount) return no('gone');
  await auditEvent(me.accountId, 'sponsor.report_link_ended', { report: id }); return { ok: true };
}

/* ---- the sponsor's side: the link is all it has ---- */
export interface Seen extends Totals { sponsor: string; quarter: string; at: string; until: string }
/** null for a link that was never made, was stopped, or has run out: all three read the same */
export async function readReport(code: string): Promise<Seen | null> {
  const r = (await op().query(`SELECT t.quarter, t.joined, t.sessions, t.huddles, t.decided_at, t.link_until, s.name FROM operational.sponsor_reports t JOIN operational.sponsors s ON s.id = t.sponsor_id WHERE t.code_hash = $1 AND t.link_until > now() AND t.outcome = 'agreed'`, [hashOf(code)])).rows[0];
  return r ? { sponsor: r.name, quarter: r.quarter, joined: r.joined, sessions: r.sessions, huddles: r.huddles, at: r.decided_at.toISOString(), until: r.link_until.toISOString() } : null;
}
