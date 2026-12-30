import type { PoolClient } from 'pg';
import cfg from '../../../config/moderation.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { decryptField, encryptField } from './crypto';
import { tellPause } from './grootman-pause';
import { lines, notify } from './notifications';
import { MODERATORS } from './reports';

/**
 * F200 (MD-10) — a ban. A moderator asks, one admin agrees, and he gets one second look, answered by an admin who did not agree to it
 * (operator, 25 Dec 2026). OPERATIONAL store. Members only: staff lose their role first (F183). It closes the community and nothing else:
 * what stays open is OPEN_TO_ALL below, and Help is never asked about at all. Reasons are the house rules' own words; how long is OPEN
 * (moderation lead), so a ban has no end date until an admin lifts it, and he is told that.
 */
export const NOTE_MOST = 300, LOOK_MOST = 600;
type Me = { accountId: string; role: string };
type Why = 'forbidden' | 'bad_request' | 'not_found' | 'already' | 'staff' | 'own' | 'gone';
export type Answer = { ok: true } | { ok: false; reason: Why };
const no = (reason: Why): { ok: false; reason: Why } => ({ ok: false, reason });
const HOLDS = `b.outcome = 'agreed' AND b.lifted_at IS NULL AND (b.until_at IS NULL OR b.until_at > now())`;
const text = (s: string, most: number) => { const t = s.trim(); return t && t.length <= most ? t : null; };

/**
 * Deny by default: every path not named here is closed to a banned man, so a new community page is closed from its first day.
 * Open: help and his care, professionals, everything about himself and his own data, leaving, and what the app needs to run.
 */
const OPEN_API = ['auth', 'crisis', 'consent', 'me', 'checkin', 'health', 'telemetry', 'passkeys', 'notices', 'notifications', 'contact', 'bookings', 'experts', 'share-details', 'alerts', 'goodbye', 'learn', 'power-cuts', 'maintenance', 'reminders'];
const OPEN_PAGES = ['help', 'banned', 'care', 'safety', 'safety-plan', 'for-family', 'worried', 'directory', 'bookings', 'tools', 'journal', 'goals', 'better-man', 'privacy', 'settings', 'signin', 'recover', 'session-expired', 'mfa', 'goodbye',
  'appeals', 'access', 'lock', 'system', 'staff', 'numbers', 'transparency', 'indicators'];
const CLOSED_PARTS = ['/better-man/brothers-fund', '/better-man/tasks', '/better-man/plans/cosign', '/better-man/challenges'];
const COMMUNITY_SCREENS = new Set(['', 'landing', 'home', 'feed', 'rooms', 'room', 'map', 'dms', 'dm', 'rally', 'member', 'search', 'saved']);
export function openToBanned(url: URL): boolean {
  const path = url.pathname.replace(/\/__data\.json$/, '').replace(/\/+$/, ''), [, first = '', second = ''] = path.split('/');
  if (!first) return !COMMUNITY_SCREENS.has(url.searchParams.get('screen') ?? ''); // the app's own screens: help and triage are among them
  if (first === 'api') return OPEN_API.includes(second);
  if (CLOSED_PARTS.some((p) => path === p || path.startsWith(p + '/'))) return false;
  return OPEN_PAGES.includes(first) || first === '_app' || (!second && first.includes('.')); // the app's own files, at the root
}
/** F236: a professional nobody has checked yet reads nothing a man wrote (CLAUDE.md §4). The same list, and the staff pages, which each answer for themselves. */
const STAFF_PARTS = ['expert', 'verify', 'moderate', 'review', 'admin'];
export const openToApplicant = (url: URL): boolean => { const [, first = '', second = ''] = url.pathname.split('/'); return openToBanned(url) || STAFF_PARTS.includes(first === 'api' ? second : first); };
export async function bannedNow(accountId: string): Promise<boolean> {
  return !!(await getPool('operational').query(`SELECT 1 FROM operational.bans b WHERE b.account_id = $1 AND ${HOLDS} LIMIT 1`, [accountId])).rowCount;
}

async function locked<T>(run: (c: PoolClient) => Promise<T | { ok: false; reason: Why }>): Promise<T | { ok: false; reason: Why }> {
  const c = await getPool('operational').connect();
  try { await c.query('BEGIN'); const out = await run(c); await c.query('COMMIT'); return out; }
  catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
}
/** his role as it is at this moment, not as it was when his page opened */
const stillStaff = async (c: PoolClient, me: Me, roles: string[]) => roles.includes(me.role) && !!(await c.query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = ANY($2) AND deletion_requested_at IS NULL`, [me.accountId, roles])).rowCount;
const tellAdmins = async (line: string, why: 'banAsked' | 'banLook', but: (string | null)[]) => {
  for (const r of (await getPool('operational').query(`SELECT id FROM operational.accounts WHERE role = 'admin' AND deletion_requested_at IS NULL AND NOT (id = ANY($1::uuid[]))`, [but.filter(Boolean)])).rows) void notify(r.id, 'System', line, null, why).catch(() => {});
};

/** `man`: an account id the server found itself (the one a report is about), never one from a form. */
export async function askBan(me: Me, man: string, input: { rule: string; toHim?: string; note: string }, reportId: string | null = null): Promise<Answer> {
  const rule = cfg.rules.find((r) => r.id === input.rule), note = text(input.note, NOTE_MOST), toHim = input.toHim?.trim() || null;
  if (!rule || !note || (toHim?.length ?? 0) > NOTE_MOST || (rule.id === 'other' && !toHim)) return no('bad_request');
  const got = await locked(async (c) => {
    if (!(await stillStaff(c, me, [...MODERATORS]))) return no('forbidden');
    if (man === me.accountId) return no('own');
    const him = (await c.query('SELECT role FROM operational.accounts WHERE id = $1 AND deletion_requested_at IS NULL FOR UPDATE', [man])).rows[0];
    if (!him) return no('not_found');
    if (him.role !== 'member') return no('staff');
    await c.query(`UPDATE operational.bans SET lifted_at = until_at WHERE account_id = $1 AND outcome = 'agreed' AND lifted_at IS NULL AND until_at <= now()`, [man]); // one that ran out makes room
    const r = await c.query(`INSERT INTO operational.bans (account_id, reason, to_him, staff_note, asked_by, derived_from) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING RETURNING id`, [man, rule.words, toHim, note, me.accountId, reportId]);
    return r.rowCount ? { id: r.rows[0].id as string } : no('already');
  });
  if (!('id' in got)) return got;
  await auditEvent(me.accountId, 'ban.asked', { ban: got.id });
  await tellAdmins(lines.banAsked(), 'banAsked', [me.accountId, man]);
  return { ok: true };
}
/** One admin, never the one who asked. A yes signs him out everywhere, so his next page is the one that tells him why. */
export async function decideBan(me: Me, id: string, agree: boolean, note: string): Promise<Answer> {
  const why = text(note, NOTE_MOST); if (!agree && !why) return no('bad_request');
  const got = await locked(async (c) => {
    if (!(await stillStaff(c, me, ['admin']))) return no('forbidden');
    const b = (await c.query(`SELECT b.account_id, b.asked_by, a.role FROM operational.bans b JOIN operational.accounts a ON a.id = b.account_id WHERE b.id = $1 AND b.outcome IS NULL AND a.deletion_requested_at IS NULL FOR UPDATE OF a, b`, [id])).rows[0];
    if (!b) return no('gone');
    if (b.asked_by === me.accountId || b.account_id === me.accountId) return no('own');
    if (agree && b.role !== 'member') return no('staff');
    await c.query('UPDATE operational.bans SET outcome = $2, decided_by = $3, decided_at = now(), decision_note = $4 WHERE id = $1', [id, agree ? 'agreed' : 'refused', me.accountId, why]);
    if (agree) await c.query('DELETE FROM operational.sessions WHERE account_id = $1', [b.account_id]);
    return { man: b.account_id as string, by: b.asked_by as string | null };
  });
  if (!('man' in got)) return got;
  await auditEvent(me.accountId, agree ? 'ban.agreed' : 'ban.refused', { ban: id, accountId: got.man });
  if (agree) void notify(got.man, 'System', lines.banned(), null, 'ban').catch(() => {});
  if (got.by) void notify(got.by, 'System', lines.banDecided(), null, 'banDecided').catch(() => {});
  return { ok: true };
}
export async function withdrawBan(me: Me, id: string): Promise<Answer> {
  const r = await getPool('operational').query(`UPDATE operational.bans SET outcome = 'withdrawn', decided_at = now() WHERE id = $1 AND asked_by = $2 AND outcome IS NULL`, [id, me.accountId]);
  if (!r.rowCount) return no('gone');
  await auditEvent(me.accountId, 'ban.withdrawn', { ban: id }); return { ok: true };
}
/** F412: a ban pauses a grootman too (F200), so once he was told he is paused, the end of it is what opens his role again */
const openHisRole = async (man: string): Promise<void> => {
  const h = (await getPool('operational').query('SELECT handle FROM operational.accounts WHERE id = $1', [man])).rows[0]?.handle;
  if (h) await tellPause(h);
};
/** Any admin may end one early. It says who, in the log only. */
export async function liftBan(me: Me, id: string): Promise<Answer> {
  const got = await locked(async (c) => {
    if (!(await stillStaff(c, me, ['admin']))) return no('forbidden');
    const r = await c.query(`UPDATE operational.bans b SET lifted_at = now(), lifted_by = $2 WHERE b.id = $1 AND ${HOLDS} RETURNING b.account_id`, [id, me.accountId]);
    return r.rowCount ? { man: r.rows[0].account_id as string } : no('gone');
  });
  if (!('man' in got)) return got;
  await auditEvent(me.accountId, 'ban.lifted', { ban: id, accountId: got.man });
  void notify(got.man, 'System', lines.banOver(), null, 'ban').catch(() => {}); void openHisRole(got.man).catch(() => {});
  return { ok: true };
}
/** Once for each ban, by him alone. His words are encrypted. */
export async function askBanLook(me: string, words: string): Promise<Answer> {
  const t = text(words, LOOK_MOST); if (!t) return no('bad_request');
  const r = await getPool('operational').query(`UPDATE operational.bans b SET look_enc = $2, look_at = now() WHERE b.account_id = $1 AND ${HOLDS} AND b.look_at IS NULL RETURNING b.id, b.decided_by`, [me, encryptField(t)]);
  if (!r.rowCount) return no('gone');
  await auditEvent(me, 'ban.look_asked', { ban: r.rows[0].id }); // never his words
  await tellAdmins(lines.banLook(), 'banLook', [r.rows[0].decided_by]);
  return { ok: true };
}
export async function answerBanLook(me: Me, id: string, outcome: 'stays' | 'lifted', reason: string): Promise<Answer> {
  const why = text(reason, NOTE_MOST); if (!why || !['stays', 'lifted'].includes(outcome)) return no('bad_request');
  const got = await locked(async (c) => {
    if (!(await stillStaff(c, me, ['admin']))) return no('forbidden');
    const b = (await c.query(`SELECT b.account_id, b.decided_by, b.asked_by FROM operational.bans b WHERE b.id = $1 AND b.look_at IS NOT NULL AND b.look_outcome IS NULL AND b.lifted_at IS NULL FOR UPDATE`, [id])).rows[0];
    if (!b) return no('gone');
    if ([b.decided_by, b.asked_by, b.account_id].includes(me.accountId)) return no('own'); // neither the admin who agreed nor the one who asked
    await c.query(`UPDATE operational.bans SET look_outcome = $2, look_reason = $3, look_by = $4, look_decided_at = now(), lifted_at = CASE WHEN $2 = 'lifted' THEN now() END, lifted_by = CASE WHEN $2 = 'lifted' THEN $4::uuid END WHERE id = $1`, [id, outcome, why, me.accountId]);
    return { man: b.account_id as string };
  });
  if (!('man' in got)) return got;
  await auditEvent(me.accountId, 'ban.look_answered', { ban: id, outcome });
  void notify(got.man, 'System', lines.banLookAnswered(), null, 'ban').catch(() => {}); if (outcome === 'lifted') void openHisRole(got.man).catch(() => {});
  return { ok: true };
}

const iso = (d: Date | null) => (d ? d.toISOString() : null);
/** what he wrote; null when it can't be read just now */
const said = (b: Buffer | null) => { try { return b ? decryptField(b) : null; } catch { return null; } };
export interface MyBan { holds: boolean; since: string; until: string | null; reason: string; toHim: string | null; asked: { words: string | null; at: string } | null; answer: { outcome: 'stays' | 'lifted'; reason: string; at: string } | null; over: string | null }
/** His own, newest first, and his data copy. Who asked, who agreed and the staff note are not in it. A ban that was refused or taken back is not told to him. */
export async function myBans(me: string): Promise<MyBan[]> {
  return (await getPool('operational').query(`SELECT b.*, (${HOLDS}) AS holds FROM operational.bans b WHERE b.account_id = $1 AND b.outcome = 'agreed' ORDER BY b.decided_at DESC`, [me])).rows.map((b) => ({
    holds: b.holds, since: b.decided_at.toISOString(), until: iso(b.until_at), reason: b.reason, toHim: b.to_him, asked: b.look_at ? { words: said(b.look_enc), at: b.look_at.toISOString() } : null,
    answer: b.look_outcome ? { outcome: b.look_outcome, reason: b.look_reason, at: b.look_decided_at.toISOString() } : null, over: b.holds ? null : iso(b.lifted_at ?? b.until_at) }));
}
export interface StaffBan { id: string; handle: string; man: string; state: 'waiting' | 'holds' | 'over' | 'refused' | 'withdrawn'; reason: string; toHim: string | null; note: string; by: string | null; at: string; mine: boolean; decidedBy: string | null; decidedAt: string | null; decisionNote: string | null;
  told: number; look: { words: string | null; at: string; outcome: 'stays' | 'lifted' | null; reason: string | null; mayAnswer: boolean } | null }
export const BANS_PAGE = 100;
/** An admin sees every one; a moderator sees those he asked for, and never what the man wrote in his second look. */
export async function bansFor(me: Me, most = BANS_PAGE): Promise<StaffBan[]> {
  if (!MODERATORS.has(me.role)) throw new Error('forbidden');
  const admin = me.role === 'admin';
  return (await getPool('operational').query(
    `SELECT b.*, (${HOLDS}) AS holds, a.handle, q.handle AS by, d.handle AS decider, (SELECT count(*)::int FROM operational.staff_notices n WHERE n.account_id = b.account_id AND n.undone_at IS NULL) AS told
       FROM operational.bans b JOIN operational.accounts a ON a.id = b.account_id LEFT JOIN operational.accounts q ON q.id = b.asked_by LEFT JOIN operational.accounts d ON d.id = b.decided_by
      WHERE a.deletion_requested_at IS NULL AND ($2 OR b.asked_by = $1) AND b.account_id <> $1
      ORDER BY (b.outcome IS NULL OR (b.look_at IS NOT NULL AND b.look_outcome IS NULL AND b.lifted_at IS NULL)) DESC, (${HOLDS}) DESC, COALESCE(b.decided_at, b.asked_at) DESC, b.id LIMIT $3`, [me.accountId, admin, most])).rows.map((b) => ({
    id: b.id, handle: b.handle, man: b.account_id, state: !b.outcome ? 'waiting' : b.outcome !== 'agreed' ? b.outcome : b.holds ? 'holds' : 'over', reason: b.reason, toHim: b.to_him, note: b.staff_note, by: b.by, at: b.asked_at.toISOString(), mine: b.asked_by === me.accountId,
    decidedBy: b.decider, decidedAt: iso(b.decided_at), decisionNote: b.decision_note, told: b.told,
    look: b.look_at ? { words: admin ? said(b.look_enc) : null, at: b.look_at.toISOString(), outcome: b.look_outcome, reason: b.look_reason, mayAnswer: admin && b.holds && !b.look_outcome && ![b.decided_by, b.asked_by].includes(me.accountId) } : null }));
}
/** for the admin desk: asks and second looks nobody has answered */
export async function bansWaiting(): Promise<number> {
  return (await getPool('operational').query(`SELECT count(*)::int AS n FROM operational.bans b JOIN operational.accounts a ON a.id = b.account_id WHERE a.deletion_requested_at IS NULL AND (b.outcome IS NULL OR (${HOLDS} AND b.look_at IS NOT NULL AND b.look_outcome IS NULL))`)).rows[0].n;
}
