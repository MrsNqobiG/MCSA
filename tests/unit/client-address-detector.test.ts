import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import cfg from '../../config/monitor.v0.json';
import { runDetectors, _resetUnknownAddressState } from '../../src/lib/server/monitor-core.js';
import { clientAddress } from '../../src/lib/server/client-address';
import { snapshotAndReset } from '../../src/lib/server/metrics';

/**
 * L930c-e: 'unknown' client addresses have their own investigative detector, a count only. Threshold 1, so demo traffic
 * (one or two reads per 30 s tick) is never silent; repeats suppressed to one review per repeatSeconds while it continues.
 */
const q = async (sql: string) => { if (!/^INSERT INTO monitor\.alerts/.test(sql)) throw new Error('the detector must not read the database'); return { rows: [] }; };
const c = cfg.detectors.client_address_unknown;
const missing = () => { throw new Error('absent'); };
const tick = (at: number) => runDetectors({ q, now: new Date(at), cfg, only: ['client_address_unknown'], metrics: snapshotAndReset() });
beforeEach(() => { _resetUnknownAddressState(); snapshotAndReset(); });

describe('client_address_unknown (L930c-e)', () => {
  it('threshold 1: the first unknown read raises a review at once, with a count only', async () => {
    expect(c.threshold).toBe(1);
    clientAddress({ getClientAddress: missing });
    const alerts = await tick(0);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ detector: 'client_address_unknown', class: 'investigative', severity: 'review', summary: { unknownClientAddresses: 1 } });
  });
  it('a header that never arrives, at demo traffic: one review, then one per repeatSeconds carrying the count since', async () => {
    const step = cfg.tickSeconds * 1000;
    const per = c.repeatSeconds * 1000 / step;
    let fired = 0; let carried = 0;
    for (let i = 0; i <= per; i++) {
      clientAddress({ getClientAddress: missing });
      const a = await tick(i * step);
      if (a.length) { fired++; carried = (a[0].summary as { unknownClientAddresses: number }).unknownClientAddresses; }
    }
    expect(fired).toBe(2); // tick 0, and tick `per` (repeatSeconds later)
    expect(carried).toBe(per); // every unknown since the first review is counted in the second
  });
  it('a tick with only real addresses fires nothing', async () => {
    clientAddress({ getClientAddress: () => '198.51.100.7' });
    expect(await tick(0)).toEqual([]);
  });
  it('the threshold assumes exactly these callers: a new one must make a person revisit it', () => {
    const hits: string[] = [];
    const walk = (d: string) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.(ts|js|svelte)$/.test(e.name) && /\bclientAddress\(/.test(fs.readFileSync(p, 'utf8'))) hits.push(p.split(path.sep).join('/'));
      }
    };
    walk('src/routes');
    expect(hits.sort()).toEqual(['src/routes/api/auth/signup/+server.ts', 'src/routes/api/crisis/tickets/+server.ts', 'src/routes/api/telemetry/net/+server.ts']);
  });
});
