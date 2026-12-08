import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';

/**
 * L930e (gate): the client_address_unknown review must reach monitor.alerts through the REAL tick (monitorTick ->
 * snapshotAndReset -> runDetectors), not only through the pieces. Real database, monitor credential. Counts only.
 */
const HAVE_DB = Boolean(process.env.PG_URL_MONITOR && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 address-detector-tick SKIPPED: database not configured. Not closable on a skip.');
if (!HAVE_DB && process.env.CI === 'true') throw new Error('TIER-1 address-detector-tick: CI=true but the database is not configured');

describe.skipIf(!HAVE_DB)('client_address_unknown through monitorTick (Tier 1)', () => {
  let mon: pg.Pool;
  beforeAll(() => {
    mon = new pg.Pool({ connectionString: process.env.PG_URL_MONITOR });
    return async () => { await mon.end(); };
  });

  it('one unknown read in a tick writes one review row with a count only; the next quiet tick writes none', async () => {
    const monitor = await import('../../src/lib/server/monitor');
    const { clientAddress } = await import('../../src/lib/server/client-address');
    const { _resetUnknownAddressState } = await import('../../src/lib/server/monitor-core.js');
    _resetUnknownAddressState();
    const at = new Date(Date.UTC(2031, 0, 1, 12, 0, 0)); // a fixed, future instant: no other test writes rows there
    await monitor.monitorTick(new Date(at.getTime() - 30_000)); // drain counters left by earlier work
    _resetUnknownAddressState();
    clientAddress({ getClientAddress: () => { throw new Error('absent'); } });
    await monitor.monitorTick(at);
    await monitor.monitorTick(new Date(at.getTime() + 30_000));
    const { rows } = await mon.query(
      `SELECT class, severity, summary FROM monitor.alerts WHERE detector = 'client_address_unknown' AND at >= $1 AND at <= $2 ORDER BY at`,
      [at, new Date(at.getTime() + 30_000)]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ class: 'investigative', severity: 'review', summary: { unknownClientAddresses: 1 } });
  });
});
