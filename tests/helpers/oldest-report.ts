import type { ClientBase, Pool } from 'pg';

/**
 * L1601: the moderators' list shows the oldest report first and only so many. This makes the one open report about `ref` the
 * oldest one waiting, so a test finds it however many others a used database holds. It changes one report's time, nothing else.
 */
export async function oldestReport(owner: Pool | ClientBase, ref: string): Promise<void> {
  const r = await owner.query(`UPDATE operational.reports SET created_at = (SELECT min(created_at) FROM operational.reports) - interval '1 second' WHERE lower(target_ref) = lower($1) AND status = 'open'`, [ref]);
  if (r.rowCount !== 1) throw new Error(`oldestReport: ${r.rowCount} open reports about it, expected one`);
}
