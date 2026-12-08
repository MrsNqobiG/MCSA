import { describe, it, expect } from 'vitest';
import cfg from '../../config/monitor.v0.json';
import { runDetectors } from '../../src/lib/server/monitor-core.js';

/** L930c: 'unknown' client addresses have their own investigative detector, a count only, with a threshold above one. */
const q = async (sql: string) => { if (!/^INSERT INTO monitor\.alerts/.test(sql)) throw new Error('the detector must not read the database'); return { rows: [] }; };
const run = (n: number) => runDetectors({ q, now: new Date(), cfg, only: ['client_address_unknown'], metrics: { ticketEndpoint: {}, failOpen: { client_address_unknown: n }, auditQueue: {} } });

describe('client_address_unknown (L930c)', () => {
  it('fires at the threshold with a count only, as a review', async () => {
    const t = cfg.detectors.client_address_unknown.threshold;
    expect(t).toBeGreaterThan(1);
    const alerts = await run(t);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ detector: 'client_address_unknown', class: 'investigative', severity: 'review', summary: { unknownClientAddresses: t } });
  });
  it('an occasional miss below the threshold fires nothing', async () => {
    expect(await run(cfg.detectors.client_address_unknown.threshold - 1)).toEqual([]);
  });
});
