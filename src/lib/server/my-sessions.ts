import { getPool } from './db';
import { auditEvent } from './audit';
import { LIMIT_SQL } from './staff-idle';

/** F41 (N39): where he is signed in now, and signing out everywhere else. A session's id is its key, so it never leaves the server. */
export async function mySessions(accountId: string, current: string): Promise<{ since: string; here: boolean }[]> {
  const { rows } = await getPool('operational').query(
    `SELECT s.created_at, s.id = $2 AS here FROM operational.sessions s JOIN operational.accounts a ON a.id = s.account_id
      WHERE s.account_id = $1 AND s.expires_at > now() AND coalesce(s.seen_at > now() - make_interval(secs => (${LIMIT_SQL})), true) ORDER BY s.id = $2 DESC, s.created_at DESC LIMIT 50`, [accountId, current]);
  return rows.map((r) => ({ since: (r.created_at as Date).toISOString(), here: r.here as boolean }));
}
/** every session of his but this one; how many still counted */
export async function signOutOthers(accountId: string, current: string): Promise<number> {
  const { rows } = await getPool('operational').query('DELETE FROM operational.sessions WHERE account_id = $1 AND id <> $2 RETURNING expires_at > now() AS live', [accountId, current]);
  const live = rows.filter((r) => r.live).length;
  if (live) await auditEvent(accountId, 'auth.signout_others', { sessions: live });
  return live;
}
