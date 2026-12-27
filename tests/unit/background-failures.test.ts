import { describe, it, expect } from 'vitest';
import cfg from '../../config/monitor.v0.json';
// @ts-expect-error plain JS core
import { runDetectors } from '../../src/lib/server/monitor-core.js';

/**
 * LF2 (resilience addendum v1) — the background fail-open paths that were counted but not watched:
 * a failed timeout sweep, a failed s24 deletion purge, a failed audit-queue drain, a failed room
 * bootstrap. The investigative detector reads the in-process counters only — numbers, never an
 * event — and a quiet window fires nothing. No database: the detector never queries one.
 */
const metrics = (failOpen: Record<string, number>) => ({ ticketEndpoint: { calls: 0, errors: 0 }, failOpen, auditQueue: {} });
const q = async (sql: string) => { if (!/^INSERT INTO monitor\.alerts/.test(sql)) throw new Error('the detector must not read the database'); return { rows: [] }; };

describe('background_failures (LF2)', () => {
  it('fires from the counters alone, with counts only', async () => {
    const alerts = await runDetectors({ q, now: new Date(), cfg, only: ['background_failures'],
      metrics: metrics({ sweep_failed: 2, deletion_sweep_failed: 1, audit_drain_failed: 0, ensure_rooms_failed: 0, audit_write_failed: 0 }) });
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ detector: 'background_failures', class: 'investigative', severity: 'review' });
    expect(alerts[0].summary).toEqual({ sweepFailures: 2, deletionSweepFailures: 1, auditDrainFailures: 0, roomBootstrapFailures: 0, dbConnectionsDropped: 0, limiterLocalFallbacks: 0, rateBucketPurgeFailures: 0, decryptGuardBlind: 0, expertQueueFailures: 0, expertPagePartFailures: 0 }); // L62, L95, L96 add three; L352 adds the blind decryption guard (counts only)
    expect(Object.values(alerts[0].summary).every((v) => typeof v === 'number')).toBe(true);
  });

  it('L352: a blind decryption guard alone, past the threshold, fires it (a person must see that reads went uncounted)', async () => {
    const alerts = await runDetectors({ q, now: new Date(), cfg, only: ['background_failures'], metrics: metrics({ decrypt_guard_unavailable: 50 }) });
    expect(alerts).toHaveLength(1);
    expect((alerts[0].summary as Record<string, number>).decryptGuardBlind).toBe(50);
  });

  it.each([['sweep_failed', 'sweepFailures'], ['deletion_sweep_failed', 'deletionSweepFailures'], ['audit_drain_failed', 'auditDrainFailures'], ['ensure_rooms_failed', 'roomBootstrapFailures'], ['db_connection_dropped', 'dbConnectionsDropped'], ['limiter_local_fallback', 'limiterLocalFallbacks'], ['rate_bucket_purge_failed', 'rateBucketPurgeFailures'], ['decrypt_guard_unavailable', 'decryptGuardBlind'], ['expert_queue_failed', 'expertQueueFailures'], ['expert_page_part_failed', 'expertPagePartFailures']])('%s alone is enough, and is shown under its own name only', async (counter, name) => {
    const alerts = await runDetectors({ q, now: new Date(), cfg, only: ['background_failures'], metrics: metrics({ [counter]: 50 }) });
    expect(Object.entries(alerts[0].summary).filter(([, n]) => n !== 0)).toEqual([[name, 50]]);
  });

  it('a quiet window fires nothing; missing counters fire nothing', async () => {
    expect(await runDetectors({ q, now: new Date(), cfg, only: ['background_failures'], metrics: metrics({ sweep_failed: 0 }) })).toEqual([]);
    expect(await runDetectors({ q, now: new Date(), cfg, only: ['background_failures'], metrics: undefined })).toEqual([]);
  });
});
