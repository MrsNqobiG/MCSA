import { getPool } from './db';
import { paused } from './grootman-pause';
import { openTo, account } from './dm';
import { detailsOf } from './profile-details';
import { winsWall } from './walls';

/**
 * N53 and GM-11 (F159) — what a grootman sees of a man he walks with, besides the goals shared with him: what that man already shows on
 * his own profile and on the Wins wall, and when they last wrote. Never a check-in, a mood, a journal line, a post in a Fireside, or how
 * active he is. OPERATIONAL store, read only. The pair is the authority; a block either way leaves only his handle and what is between them.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const WINS_SHOWN = 3;
export interface ManView { since: string; canWrite: boolean; province: string | null; languages: string[]; wins: { id: string; body: string; at: string }[] }

export async function manView(grootman: string, mentorshipId: string): Promise<ManView | null> {
  if (!UUID.test(mentorshipId)) return null;
  const m = (await getPool('operational').query(
    `SELECT m.member_id AS id, m.created, EXISTS (SELECT 1 FROM operational.dm_blocks b WHERE (b.blocker_id = $2 AND b.blocked_id = m.member_id) OR (b.blocker_id = m.member_id AND b.blocked_id = $2)) AS blocked
       FROM operational.mentorship m JOIN operational.accounts a ON a.id = m.member_id AND a.deletion_requested_at IS NULL
      WHERE m.id = $1 AND m.grootman_id = $2 AND m.status = 'active' AND NOT ${paused('$2::uuid')}`, [mentorshipId, grootman])).rows[0];
  if (!m) return null;
  const since = m.created.toISOString() as string;
  if (m.blocked) return { since, canWrite: false, province: null, languages: [], wins: [] };
  const him = await account('id', m.id);
  const [open, shown, wall] = await Promise.all([him ? openTo(grootman, him) : { ok: false }, detailsOf(m.id), winsWall(grootman, { by: m.id })]);
  return { since, canWrite: open.ok, province: shown.province, languages: shown.languages, wins: wall.items.slice(0, WINS_SHOWN).map(({ id, body, at }) => ({ id, body, at })) };
}

/** For his list: when the two last wrote (never who, or what), and how many of his tasks the man said yes to and has not told him are done. */
export async function menNow(grootman: string): Promise<Record<string, { wroteAt: string | null; tasks: number }>> {
  const { rows } = await getPool('operational').query(
    `SELECT m.id, l.at, (SELECT count(*)::int FROM operational.grootman_tasks k WHERE k.mentorship_id = m.id AND k.accepted_at IS NOT NULL AND k.told_at IS NULL) AS tasks
       FROM operational.mentorship m
       LEFT JOIN operational.dm_threads t ON t.a_id = LEAST(m.grootman_id, m.member_id) AND t.b_id = GREATEST(m.grootman_id, m.member_id)
         AND NOT EXISTS (SELECT 1 FROM operational.dm_blocks b WHERE (b.blocker_id = m.grootman_id AND b.blocked_id = m.member_id) OR (b.blocker_id = m.member_id AND b.blocked_id = m.grootman_id))
       LEFT JOIN operational.dm_removed d ON d.thread_id = t.id AND d.account_id = m.grootman_id
       LEFT JOIN LATERAL (SELECT max(x.created_at) AS at FROM operational.dm_messages x WHERE x.thread_id = t.id AND x.deleted_at IS NULL AND (d.removed_at IS NULL OR x.created_at > d.removed_at)) l ON true
      WHERE m.grootman_id = $1 AND m.status = 'active'`, [grootman]);
  return Object.fromEntries(rows.map((r) => [r.id, { wroteAt: r.at?.toISOString() ?? null, tasks: r.tasks }]));
}
