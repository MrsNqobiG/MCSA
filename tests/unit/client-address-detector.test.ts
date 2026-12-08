import { describe, it, expect } from 'vitest';
import cfg from '../../config/monitor.v0.json';
import { runDetectors } from '../../src/lib/server/monitor-core.js';
import { clientAddress } from '../../src/lib/server/client-address';
import { snapshotAndReset } from '../../src/lib/server/metrics';

/** L930c/d: 'unknown' client addresses have their own investigative detector, a count only; threshold 1 so demo traffic (one or two reads per 30 s tick) is never silent. */
const q = async (sql: string) => { if (!/^INSERT INTO monitor\.alerts/.test(sql)) throw new Error('the detector must not read the database'); return { rows: [] }; };
const run = (n: number) => runDetectors({ q, now: new Date(), cfg, only: ['client_address_unknown'], metrics: { ticketEndpoint: {}, failOpen: { client_address_unknown: n }, auditQueue: {} } });

describe('client_address_unknown (L930c)', () => {
  it('threshold is 1: one unknown read in a tick raises a review, with a count only', async () => {
    expect(cfg.detectors.client_address_unknown.threshold).toBe(1);
    const alerts = await run(1);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ detector: 'client_address_unknown', class: 'investigative', severity: 'review', summary: { unknownClientAddresses: 1 } });
  });
  it('through the real counter: a header that never arrives, at demo traffic (1 read per tick), fires every tick', async () => {
    snapshotAndReset();
    for (let tick = 0; tick < 5; tick++) {
      clientAddress({ getClientAddress: () => { throw new Error('absent'); } });
      const alerts = await runDetectors({ q, now: new Date(), cfg, only: ['client_address_unknown'], metrics: snapshotAndReset() });
      expect(alerts, `tick ${tick}`).toHaveLength(1);
    }
  });
  it('a tick with only real addresses fires nothing', async () => {
    snapshotAndReset();
    clientAddress({ getClientAddress: () => '198.51.100.7' });
    expect(await runDetectors({ q, now: new Date(), cfg, only: ['client_address_unknown'], metrics: snapshotAndReset() })).toEqual([]);
  });
});
