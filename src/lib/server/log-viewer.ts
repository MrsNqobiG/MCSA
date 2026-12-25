import { createHash } from 'node:crypto';
import { getPool } from './db';
import { auditEvent } from './audit';
import { DID } from './staff-record';

/**
 * F177 (AD-07) — admins read the audit log. AUDIT store, never changed from here. Staff and system entries only: put side by side, a
 * man's own entries could show that he asked for help, so they are not listed and only the fact that they are left out is said.
 * No name and no id: a staff member is a role and a short mark that stays the same. Turning a mark into a name needs two people (AD-02).
 */
export const LOG_ROLES = { admin: 'Admin', moderator: 'Moderator', expert: 'Professional', system: 'The system' } as const;
export type LogRole = keyof typeof LOG_ROLES;
export interface LogRow { place: string; at: string; what: string; role: string; mark: string | null; reason: string | null }
const PAGE = 50;
export const markOf = (id: string) => createHash('sha256').update('mcsa-log-mark:' + id).digest('hex').slice(0, 6);
/** the kinds of entry he can pick: those staff can cause, in the words staff read about themselves */
export const LOG_TYPES: [string, string][] = Object.entries(DID).map(([k, w]) => [k, w.replace(/^You(r)? /, (_, r) => (r ? 'Their ' : '')).replace(/\byour\b/g, 'their').replace(/\byou\b/g, 'them').replace(/^./, (c) => c.toUpperCase())] as [string, string]).sort((a, b) => a[1].localeCompare(b[1]));
const WORDS = new Map(LOG_TYPES);
/** what a staff member caused as staff; anything else he did in the app is his own */
const AS_STAFF = [...WORDS.keys(), 'record.read'];
/** a reason typed to open a man's words can be about his health */
const ABOUT_A_MAN = /^(?:clinical|question|details|ticket)\./;

export async function readLog(admin: { accountId: string; role: string }, f: { type: string | null; role: LogRole | null; day: string | null; before: string | null }, why: string): Promise<{ rows: LogRow[]; older: string | null }> {
  if (admin.role !== 'admin') throw new Error('forbidden');
  if (!why.trim()) throw new Error('reason_required');
  await auditEvent(admin.accountId, 'audit.log_viewed', { reason: why.trim().slice(0, 200) }); // first: no reading that is not written down
  const staff = new Map((await getPool('operational').query(`SELECT id::text, role FROM operational.accounts WHERE role IN ('admin', 'moderator', 'expert')`)).rows.map((r) => [r.id as string, r.role as LogRole]));
  const ids = [...staff].filter(([, r]) => !f.role || r === f.role).map(([id]) => id);
  const { rows } = await getPool('audit').query(
    `SELECT l.id::text AS place, l.at, l.event_type AS type, l.actor, l.meta->>'reason' AS reason FROM audit.log l
      WHERE ((l.actor = ANY($1) AND l.event_type = ANY($6)) OR ($2 AND l.actor !~ '^[0-9a-f]{8}-[0-9a-f-]{27}$')) AND ($3::text IS NULL OR l.event_type = $3)
        AND ($4::date IS NULL OR (l.at >= $4::date::timestamp AT TIME ZONE 'Africa/Johannesburg' AND l.at < ($4::date + 1)::timestamp AT TIME ZONE 'Africa/Johannesburg'))
        AND ($5::bigint IS NULL OR l.id < $5::bigint)
      ORDER BY l.id DESC LIMIT ${PAGE + 1}`, [ids, !f.role || f.role === 'system', f.type, f.day, f.before, AS_STAFF]);
  const page = rows.slice(0, PAGE);
  return {
    rows: page.map((r) => {
      const role = staff.get(r.actor);
      return { place: r.place, at: r.at.toISOString(), what: WORDS.get(r.type) ?? (r.type === 'record.read' ? "Opened a page with other people's details" : `Recorded as "${r.type}"`),
        role: role ? LOG_ROLES[role] : LOG_ROLES.system, mark: role ? markOf(r.actor) : null, reason: !role || !r.reason ? null : ABOUT_A_MAN.test(r.type) ? 'Written down, not shown here: it can be about a man.' : String(r.reason).slice(0, 300) };
    }), older: rows.length > PAGE ? page[PAGE - 1].place : null };
}
