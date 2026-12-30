import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';

/** F425 (AD-07) — the log's page says it when the monitor found the chain broken by itself, and stops when a person closed that. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER && process.env.PG_URL_MONITOR);
if (!HAVE_DB) console.error('TIER-1 chain-now SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('what is known about the log', () => {
  let c: typeof import('../../src/lib/server/chain-check'), db: pg.Client;
  beforeAll(async () => { c = await import('../../src/lib/server/chain-check'); db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); return async () => { await db.end(); }; });
  const open = async (detector: string) => (await db.query(`INSERT INTO monitor.incidents (opened_at, detector, class, severity, alert_summary) VALUES (now(), $1, 'critical', 'high', '{}') RETURNING id`, [detector])).rows[0].id;
  it('an open incident about the chain says broken, another one does not, and a closed one does not', async () => {
    const before = await c.chainNow(); expect(before.broken).toBe(before.last ? !before.last.intact : false);
    const other = await open('claim_latency_drift'); expect((await c.chainNow()).broken).toBe(before.broken);
    const id = await open('audit_chain_broken'); expect((await c.chainNow()).broken).toBe(true);
    await db.query('DELETE FROM monitor.incidents WHERE id = ANY($1)', [[id, other]]); expect((await c.chainNow()).broken).toBe(before.broken);
  });
});
