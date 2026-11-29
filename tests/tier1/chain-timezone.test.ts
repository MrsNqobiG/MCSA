import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';

/**
 * L366 (security review F6, 11 Nov; operator: "recommend and assume my agreement"): the audit chain hashes `at::text`,
 * and Postgres renders a timestamptz in the SESSION's TimeZone. So an entry written by a session with another TimeZone
 * (a psql window, a tool with PGTZ set) was hashed with different text, and a check from a third setting called an
 * intact chain BROKEN. The fix pins TimeZone and DateStyle on the hashing function, the check and the export to the
 * zone the database's app sessions have always used (read when migration 0038 runs), so every row already chained
 * still verifies. Written before the fix. Real database: each case changes only its own session's TimeZone.
 */
const HAVE_DB = Boolean(process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 chain-timezone SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('the audit chain does not depend on a session\'s time zone (Tier 1, L366)', () => {
  let ev: typeof import('../../src/lib/server/security/evidence');
  let verify: (p: unknown) => { ok: boolean };
  const session = async (tz: string) => {
    const c = new pg.Client({ connectionString: process.env.PG_URL_AUDIT });
    await c.connect();
    await c.query(`SET TimeZone = '${tz}'`); // test-chosen constants only
    return c;
  };
  beforeAll(async () => {
    ev = await import('../../src/lib/server/security/evidence');
    verify = (await import('../../tools/verify-evidence.mjs')).verifyEvidence;
  });

  it('an entry written from a UTC session still verifies from the default session and from a third zone', async () => {
    // written from two zones, one of them far from any default, so the pin is proved whatever the server's default is
    for (const tz of ['UTC', 'Pacific/Kiritimati']) {
      const w = await session(tz);
      try { await w.query(`INSERT INTO audit.log (actor, event_type, meta) VALUES ('system', 'test.tz_write', '{}')`); } finally { await w.end(); }
    }
    for (const tz of ['Africa/Johannesburg', 'America/New_York', 'UTC', 'Pacific/Kiritimati']) {
      const r = await session(tz);
      try {
        expect((await r.query(`SELECT audit.verify_chain()::text AS id`)).rows[0].id, `checked from ${tz}`).toBeNull();
      } finally { await r.end(); }
    }
  });

  it('an evidence export over the entry written from UTC verifies offline', async () => {
    const admin = { accountId: '00000000-0000-4000-8000-0000000000aa', role: 'admin' };
    const now = new Date();
    const pack = await ev.exportEvidence(admin, { from: new Date(+now - 3600_000), to: new Date(+now + 60_000), why: 'L366 drill (synthetic)' });
    expect(pack.entries.length).toBeGreaterThan(0);
    expect(verify(pack).ok).toBe(true);
  });

  it("the export's text form of a time is the same from any session zone", async () => {
    const texts: string[] = [];
    for (const tz of ['UTC', 'Pacific/Kiritimati', 'America/New_York']) {
      const s = await session(tz);
      try { texts.push((await s.query(`SELECT audit.chain_at_text(at) AS t FROM audit.log ORDER BY chain_seq DESC NULLS LAST LIMIT 1`)).rows[0].t); } finally { await s.end(); }
    }
    expect(new Set(texts).size).toBe(1);
  });

  it('the hashing function, the check and the export helper each carry the pinned zone (catalogue check)', async () => {
    const o = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await o.connect();
    try {
      const rows = (await o.query(`SELECT p.proname, p.proconfig FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
                                    WHERE n.nspname = 'audit' AND p.proname IN ('compute_chain', 'verify_chain', 'chain_at_text') ORDER BY 1`)).rows;
      expect(rows.map((r) => r.proname)).toEqual(['chain_at_text', 'compute_chain', 'verify_chain']);
      const zones = rows.map((r) => (r.proconfig ?? []).find((c: string) => c.startsWith('TimeZone=')));
      expect(zones.every((z) => z && z === zones[0]), 'one zone for all three').toBe(true);
      for (const r of rows) expect((r.proconfig ?? []).includes('DateStyle=ISO'), r.proname).toBe(true);
    } finally { await o.end(); }
  });
});
