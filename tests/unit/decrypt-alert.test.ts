import { describe, it, expect } from 'vitest';
import cfg from '../../config/monitor.v0.json';
import { runDetectors } from '../../src/lib/server/monitor-core.js';

/** The alert for many values opened in an hour, and for each run of the key-change tool (L942): exactly what it says. A stand-in database. */
const c = cfg.detectors.decrypt_volume;
async function look(o: { total: number; one?: number; base?: { n: number; mean: number; variance: number }; runs?: string[]; own?: object }) {
  const q = async (sql: string) => {
    if (sql.includes('max_one_actor')) return { rows: [{ max_one_actor: o.one ?? 1 }] };
    if (sql.includes('field.reseal_started')) return { rows: (o.runs ?? []).map((id) => ({ id })) };
    if (sql.includes('FROM monitor.baselines')) return { rows: o.base ? [o.base] : [] };
    if (sql.includes('count(*)')) return { rows: [{ n: o.total }] };
    return { rows: [] };
  };
  const set = { ...cfg, detectors: { ...cfg.detectors, decrypt_volume: { ...c, ...o.own } } };
  return (await runDetectors({ q, now: new Date(), cfg: set, only: ['decrypt_volume'] })).map((a) => a.summary);
}
const warm = { n: 50, mean: 4, variance: 1 };

describe('many values opened in an hour', () => {
  it('quiet: nothing', async () => { expect(await look({ total: 5, base: warm })).toEqual([]); expect(await look({ total: 5 })).toEqual([]); });
  it('more than is usual, under the ceilings', async () => {
    expect(await look({ total: 12, base: warm })).toEqual([{ decryptionsInWindow: 12, mostByOneActor: 1, upperLimit: 10, windowSeconds: 3600, hardCeilingHit: false, hardCeiling: 20 }]);
  });
  it('a ceiling, before anybody knows what is usual: no limit is made up', async () => {
    expect(await look({ total: 30 })).toEqual([{ decryptionsInWindow: 30, mostByOneActor: 1, upperLimit: null, windowSeconds: 3600, hardCeilingHit: true, hardCeiling: 20 }]);
    expect(await look({ total: 20, one: 20 })).toHaveLength(1);
  });
  it('the ceiling it names: for one person, else for all, else none', async () => {
    const named = async (own: object) => (await look({ total: 12, base: warm, own })).map((s) => (s as { hardCeiling: unknown }).hardCeiling);
    expect([await named({ hardCeilingPerActor: undefined }), await named({ hardCeilingPerActor: undefined, hardCeiling: undefined })]).toEqual([[30], [null]]);
  });
  it('each run of the key-change tool is an alert of its own, beside a burst', async () => {
    const runs = [{ keyRotationRuns: 1, keyRotationUpTo: 7 }, { keyRotationRuns: 1, keyRotationUpTo: 9 }];
    expect(await look({ total: 5, base: warm, runs: ['7', '9'] })).toEqual(runs);
    expect((await look({ total: 12, base: warm, runs: ['7', '9'] })).slice(1)).toEqual(runs);
  });
});
