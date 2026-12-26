import { getPool } from './db';

/** a man who blocked him is not found, exactly like a handle nobody has */
const SEEN = `NOT EXISTS (SELECT 1 FROM operational.dm_blocks b WHERE b.blocker_id = a.id AND b.blocked_id = $1)`;

/**
 * F19, MS-12 — a man mutes another. OPERATIONAL store. What it does is in two places: notifications.ts (`from`: no notice he
 * causes) and post-access.ts `notMuted` (his posts, replies, faces and shoutouts stay out of the feed, the Firesides, the walls, rallies and the new-men strip). Not in a
 * crew's own talk, where a missing voice would mislead the man himself. Never told to the other man, never in the audit log:
 * it changes nothing for anyone else.
 */
export async function setMute(meId: string, handle: string, on: boolean): Promise<{ ok: true; on: boolean } | { ok: false; reason: 'not_found' }> {
  const op = getPool('operational');
  if (!on) {
    await op.query(`DELETE FROM operational.mutes USING operational.accounts a WHERE muter_id = $1 AND muted_id = a.id AND lower(a.handle) = lower($2)`, [meId, handle]);
    return { ok: true, on }; // also for a man who has left: nothing of his is muted now
  }
  const r = await op.query( // L836: a man who is leaving too, so a refusal never tells that he is
    `INSERT INTO operational.mutes (muter_id, muted_id) SELECT $1, a.id FROM operational.accounts a WHERE lower(a.handle) = lower($2) AND a.id <> $1 AND ${SEEN}
     ON CONFLICT (muter_id, muted_id) DO UPDATE SET muter_id = EXCLUDED.muter_id RETURNING 1`, [meId, handle]);
  if (!r.rowCount) return { ok: false, reason: 'not_found' };
  await op.query( // what is still waiting in his list from this man, where the line says whose it is
    `DELETE FROM operational.notifications n USING operational.accounts a WHERE n.account_id = $1 AND lower(a.handle) = lower($2) AND n.read_at IS NULL
        AND ((n.why = 'message' AND n.ref = (SELECT t.id::text FROM operational.dm_threads t WHERE t.a_id = LEAST($1::uuid, a.id) AND t.b_id = GREATEST($1::uuid, a.id)))
          OR (n.why = 'talk_ask' AND n.ref IN (SELECT q.id::text FROM operational.talk_requests q WHERE q.from_id = a.id AND q.to_id = $1)))`, [meId, handle]);
  return { ok: true, on };
}

export async function mutedMen(meId: string): Promise<string[]> {
  return (await getPool('operational').query(
    `SELECT a.handle FROM operational.mutes m JOIN operational.accounts a ON a.id = m.muted_id WHERE m.muter_id = $1 ORDER BY lower(a.handle) LIMIT 500`, [meId])).rows.map((r) => r.handle as string);
}

/** ST-06: whether the reaction counts on his NEW posts start out shown to everyone. Off until he says so (operator, 25 Oct). */
export async function countsDefault(meId: string): Promise<boolean> {
  return (await getPool('operational').query(`SELECT show_counts FROM operational.message_settings WHERE account_id = $1`, [meId])).rows[0]?.show_counts ?? false;
}
export async function setCountsDefault(meId: string, on: boolean): Promise<void> {
  await getPool('operational').query(
    `INSERT INTO operational.message_settings (account_id, show_counts) VALUES ($1, $2) ON CONFLICT (account_id) DO UPDATE SET show_counts = EXCLUDED.show_counts, changed_at = now()`, [meId, on]);
}
