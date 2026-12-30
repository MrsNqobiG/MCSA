import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F220 (PR-06, X-24) — the counts are the real ones, read with each store's own login, and nothing in them points at a person. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 staff-status SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('the staff status counts', () => {
  let st: typeof import('../../src/lib/server/staff-status'), owner: pg.Client;
  beforeAll(async () => { st = await import('../../src/lib/server/staff-status'); owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); return async () => { await owner.end(); }; });

  it('a verified professional who goes on call counts, one who waits for his check does not; an urgent request counts until it is closed', async () => {
    const pro = async (status: string) => (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, 'expert', 'x', $2) RETURNING id`, ['ss_' + randomBytes(5).toString('hex'), status])).rows[0].id as string;
    const [a, b] = [await pro('verified'), await pro('pending')], before = await st.facts(); expect(Object.values(before).filter((x) => x === null)).toEqual([]);
    for (const id of [a, b]) await owner.query('INSERT INTO operational.on_call (account_id, active, is_backup) VALUES ($1, true, false)', [id]);
    const t = (await owner.query(`INSERT INTO clinical.crisis_tickets (source, severity_tier, status, created_at) VALUES ('manual', 1, 'broadcast', now() - interval '3 hours') RETURNING id`)).rows[0].id;
    const now = await st.facts(); expect(now.roster!.first).toBe(before.roster!.first + 1); expect(now.requests!.waiting).toBe(before.requests!.waiting + 1); expect(now.requests!.oldestSeconds).toBeGreaterThanOrEqual(3 * 3600);
    await owner.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [t]); expect((await st.facts()).requests!.waiting).toBe(before.requests!.waiting);
    const shown = JSON.stringify(await st.staffStatus()); expect(shown).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}|ss_/);
    await owner.query('DELETE FROM clinical.crisis_tickets WHERE id = $1', [t]); await owner.query('DELETE FROM operational.accounts WHERE id = ANY($1)', [[a, b]]);
  });
});
