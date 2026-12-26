import { describe, it, expect } from 'vitest';
import { runDetectors } from '../../src/lib/server/monitor-core.js';
import cfg from '../../config/monitor.v0.json';

/**
 * O6 detector, without a database: the rows the analytics query would give are handed in, so the ordering rules are
 * pinned exactly. Buckets sort by the one shared list (src/lib/help-queue-age.js); a bucket that list does not know
 * ('unknown', from a beacon without one) sorts first and is never named the oldest; the oldest is the latest known bucket.
 */
type Row = { age_bucket: string; device_class: string; n: number };
const run = async (rows: Row[]) => {
  const q = async (sql: string) => (sql.startsWith('INSERT') ? { rows: [] } : { rows });
  const alerts = await runDetectors({ q, now: new Date('2026-12-01T12:00:00Z'), cfg, only: ['help_queue_stuck'] });
  return alerts[0]?.summary as { stuck: { ageBucket: string; deviceClass: string; n: number }[]; oldestBucket: string } | undefined;
};

describe('the stuck-queue alert orders what it reports (O6)', () => {
  it('an unknown bucket sorts before every known one and is never the oldest; the oldest is the latest known bucket', async () => {
    const s = await run([
      { age_bucket: '5m', device_class: 'android', n: 1 },
      { age_bucket: 'unknown', device_class: 'unknown', n: 2 },
      { age_bucket: '2h', device_class: 'ios', n: 1 },
      { age_bucket: '30m', device_class: 'android', n: 3 }
    ]);
    expect(s!.stuck.map((x) => x.ageBucket)).toEqual(['unknown', '5m', '30m', '2h']);
    expect(s!.oldestBucket).toBe('2h');
  });
  it('a later row with a younger bucket never replaces an older one already found', async () => {
    const s = await run([
      { age_bucket: '1d', device_class: 'android', n: 1 },
      { age_bucket: '5m', device_class: 'ios', n: 1 }
    ]);
    expect(s!.oldestBucket).toBe('1d');
  });
  it('one bucket, two device classes: sorted by device class', async () => {
    const s = await run([
      { age_bucket: '30m', device_class: 'ios', n: 1 },
      { age_bucket: '30m', device_class: 'android', n: 1 }
    ]);
    expect(s!.stuck.map((x) => x.deviceClass)).toEqual(['android', 'ios']);
  });
  it('only unknown buckets: the oldest is unknown, never a guessed age', async () => {
    const s = await run([{ age_bucket: 'unknown', device_class: 'android', n: 1 }]);
    expect(s!.oldestBucket).toBe('unknown');
  });
  it('no rows: no alert', async () => {
    expect(await run([])).toBeUndefined();
  });
});
