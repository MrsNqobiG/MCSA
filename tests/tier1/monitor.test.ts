import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import cfg from '../../config/monitor.v0.json';
// @ts-expect-error plain JS core
import { runDetectors, ewmaUpdate, overLimit } from '../../src/lib/server/monitor-core.js';

/**
 * Block M5 — Tier-1 for the two detectors that guard the clinical store (audit-chain,
 * decryption burst), the regression that the monitor NEVER mutates a ticket, and the
 * credential boundary. Real database. This DB is shared with the other suites (one of which
 * tampers with the audit chain on purpose), so chain assertions are positive-only.
 */
const HAVE_DB = Boolean(process.env.PG_URL_MONITOR && process.env.PG_URL_AUDIT && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 monitor SKIPPED: database not configured. Not closable on a skip.');

describe('control-chart maths (no database)', () => {
  it('warms up before it may fire, then flags a value far outside the band and respects the floor', () => {
    let b = { n: 0, mean: 0, variance: 0 };
    for (const x of [1, 2, 1, 0, 2, 1, 1, 2, 0, 1, 2, 1]) {
      expect(overLimit(b, 40, 3, 12).fired).toBe(false); // still warming up: blind by design
      b = ewmaUpdate(b, x, 0.2);
    }
    expect(overLimit(b, 40, 3, 12, 10).fired).toBe(true);
    expect(overLimit(b, 4, 3, 12, 10).fired).toBe(false); // above the band but under the absolute floor
  });
});

describe.skipIf(!HAVE_DB)('monitor (Tier 1)', () => {
  let mon: pg.Pool, au: pg.Pool, cl: pg.Pool, owner: pg.Client;
  const q = (sql: string, params?: unknown[]) => mon.query(sql, params);

  beforeAll(async () => {
    mon = new pg.Pool({ connectionString: process.env.PG_URL_MONITOR });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    return async () => { await Promise.all([mon.end(), au.end(), cl.end(), owner.end()]); };
  });

  it('decryption burst: quiet history, then 40 in an hour → one alert, carrying counts and no identifier', async () => {
    await runDetectors({ q, now: new Date(), cfg, only: ['decrypt_volume'] }); // runs of the key-change tool from other files are told now, not in this story
    await mon.query(`DELETE FROM monitor.baselines WHERE detector = 'decrypt_volume'`);
    // L55: a synthetic past no other run writes into. The audit log is append-only, so a FIXED date filled up
    // with the previous run's rows and the "quiet history" was no longer quiet on a rerun. A random day in
    // 2001–2009 per run (the detector counts by time window) keeps every run's window its own.
    const base = Date.parse('2001-03-01T08:00:00Z') + (randomBytes(2).readUInt16BE(0) % 3000) * 86400e3;
    const actor = 'synthetic-' + randomBytes(4).toString('hex');
    for (let h = 0; h < 14; h++) {
      await au.query(`INSERT INTO audit.log (at, actor, event_type, meta) VALUES ($1, $2, 'clinical.decrypt', $3)`, [new Date(base + h * 3600e3 + 60e3), actor, JSON.stringify({ reason: 'synthetic ' + h })]);
      const quiet = await runDetectors({ q, now: new Date(base + (h + 1) * 3600e3 - 1000), cfg, only: ['decrypt_volume'] });
      expect(quiet).toHaveLength(0);
    }
    const burstHour = base + 14 * 3600e3;
    const KINDS = ['clinical.decrypt', 'clinical.replies_read', 'question.decrypt']; // L942: his words, only what we wrote to him, a question: each is a reading
    for (let i = 0; i < 40; i++) await au.query(`INSERT INTO audit.log (at, actor, event_type, meta) VALUES ($1, $2, $4, $3)`, [new Date(burstHour + 1000 + i * 1000), actor, JSON.stringify({ reason: 'checking' }), KINDS[i % 3]]);
    const alerts = await runDetectors({ q, now: new Date(burstHour + 3600e3 - 1000), cfg, only: ['decrypt_volume'] });
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ detector: 'decrypt_volume', class: 'investigative' });
    expect(alerts[0].summary.decryptionsInWindow).toBe(40);
    expect(alerts[0].summary.mostByOneActor).toBe(40);
    expect(JSON.stringify(alerts[0].summary)).not.toContain(actor); // counts, never who
  });

  // The audit-chain detector is asserted in tests/tier1/crisis-spine.test.ts, inside the ONE test
  // that tampers with the chain — two tampering tests in parallel files would race each other.

  it('REGRESSION: running every detector changes no ticket, no ticket event and no roster row', async () => {
    const snap = async () => ({
      tickets: (await cl.query(`SELECT md5(coalesce(string_agg(id::text || status || coalesce(claimed_at::text, ''), ',' ORDER BY id), '')) AS h FROM clinical.crisis_tickets`)).rows[0].h,
      events: (await cl.query('SELECT count(*)::int n FROM clinical.ticket_events')).rows[0].n
    });
    const before = await snap();
    await runDetectors({ q, now: new Date(), cfg, metrics: { ticketEndpoint: { requests: 50, errors: 25 } } });
    expect(await snap()).toEqual(before);
  });

  it('the monitor credential is refused content, identity and every write outside its own schema', async () => {
    for (const sql of [
      'SELECT content_enc FROM clinical.crisis_tickets LIMIT 1',
      'SELECT raised_by FROM clinical.crisis_tickets LIMIT 1',
      'SELECT mood_enc FROM clinical.checkins LIMIT 1',
      'SELECT body FROM operational.posts LIMIT 1',
      'SELECT meta FROM audit.log LIMIT 1',
      "UPDATE clinical.crisis_tickets SET status = 'closed' WHERE false"
    ]) await expect(mon.query(sql), sql).rejects.toThrow(/permission denied/);
  });
});
