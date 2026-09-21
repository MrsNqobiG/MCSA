import cfg from '../../../config/monitor.v0.json';
import { getPool, storeConfigured } from './db';
import { log } from './log';
import { snapshotAndReset } from './metrics';
// @ts-expect-error plain JS core shared with tools/fault-inject.mjs
import { runDetectors } from './monitor-core.js';

/**
 * Block M — the monitor (observe-and-alert ONLY).
 *
 * Runs beside the Tier-1 sweeper in hooks.server.ts; it does not replace it and it never
 * touches a ticket. It connects with the MONITOR credential, which the database restricts to
 * metadata columns (db/migrations/0011_monitor.sql) — so even a bug here cannot read a
 * message, a mood, or who a ticket belongs to. Alerts go to monitor.alerts and to the
 * whitelisted logger (which already refuses content, tokens and identifiers).
 */
export async function monitorTick(now: Date = new Date()): Promise<number> {
  if (!storeConfigured('monitor')) return 0;
  const pool = getPool('monitor');
  const alerts = await runDetectors({
    q: (sql: string, params?: unknown[]) => pool.query(sql, params),
    now,
    cfg,
    metrics: snapshotAndReset()
  });
  for (const a of alerts) {
    // counts only: the logger whitelist would drop anything else anyway
    (a.class === 'net-health' ? log.error : log.warn)('monitor_alert', { name: a.detector, kind: a.class, count: 1 });
  }
  return alerts.length;
}

export const monitorTickSeconds: number = cfg.tickSeconds;
