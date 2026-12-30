import cfg from '../../../config/monitor.v0.json';
import { runOnce } from './run-once';
import { getPool, storeConfigured } from './db';
import { log } from './log';
import { putBack, snapshotAndReset, recordFailOpen, type MetricsSnapshot } from './metrics';
import { runDetectors, USUAL_LIMIT } from './monitor-core.js';

/**
 * Block M — the monitor (observe-and-alert ONLY).
 *
 * Runs beside the Tier-1 sweeper in hooks.server.ts; it does not replace it and it never
 * touches a ticket. It connects with the MONITOR credential, which the database restricts to
 * metadata columns (db/migrations/0011_monitor.sql) — so even a bug here cannot read a
 * message, a mood, or who a ticket belongs to. Alerts go to monitor.alerts and to the
 * whitelisted logger (which already refuses content, tokens and identifiers).
 *
 * AD5/AD6 (resilience addendum v1.1): the monitor also RECORDS — an incident per net-health
 * alert (kept open until a human names a guard), and an evidence pack with a visible clock on a
 * chain break or a decryption burst. It records; a person decides what it means. It never
 * changes a threshold, never contains anyone, never decides that a breach occurred.
 */
const EVIDENCE_TRIGGERS = new Set(['audit_chain_broken', 'decrypt_volume']);
/** rounds in a row that each detector could not run, in this process */
const blind = new Map<string, number>();
let lastTickAt: number | null = null; // LF2: the heartbeat an EXTERNAL check reads through /api/health

export async function monitorTick(now: Date = new Date()): Promise<number> {
  if (!storeConfigured('monitor')) return 0;
  // L96: one tick at a time across every process; its incident and evidence-pack writes are check-then-insert
  const taken: { counts?: MetricsSnapshot } = {};
  try {
    const run = await runOnce('monitor', 'monitor-tick', (client) => tickOnce(client, now, taken));
    return run.ran ? run.result : 0;
  } catch (e) {
    if (taken.counts) putBack(taken.counts); // nothing it raised was kept, so nobody has been told
    throw e;
  }
}

async function tickOnce(client: import('pg').PoolClient, now: Date, taken: { counts?: MetricsSnapshot }): Promise<number> {
  await client.query(USUAL_LIMIT);
  const metrics = taken.counts = snapshotAndReset();
  const q = (sql: string, params?: unknown[]) => client.query(sql, params);
  const alerts = await runDetectors({ q, now, cfg, metrics, smsOff: process.env.SMS_SENDER !== 'winsms', inTransaction: true, blind,
    onFail: (name: string) => { log.error('detector_failed', { name }); recordFailOpen('detector_failed'); } }); // counted now, seen by background_failures on the next tick
  lastTickAt = Date.now();
  for (const a of alerts) {
    // counts only: the logger whitelist would drop anything else anyway
    (a.class === 'net-health' ? log.error : log.warn)('monitor_alert', { name: a.detector, kind: a.class, count: 1 });
    if (a.class === 'net-health') await openIncident(q, a, now);
    if (EVIDENCE_TRIGGERS.has(a.detector)) await openEvidencePack(q, a.detector, now);
  }
  return alerts.length;
}

/** AD5: one open incident per detector; a second alert while it is open adds nothing (no duplicates, no noise). */
async function openIncident(q: (s: string, p?: unknown[]) => Promise<{ rowCount: number | null }>, a: { detector: string; class: string; severity: string; summary: unknown }, now: Date): Promise<void> {
  const open = await q(`SELECT 1 FROM monitor.incidents WHERE detector = $1 AND status = 'open'`, [a.detector]);
  if (open.rowCount) return;
  await q(`INSERT INTO monitor.incidents (opened_at, detector, class, severity, alert_summary) VALUES ($1, $2, $3, $4, $5)`, [now, a.detector, a.class, a.severity, JSON.stringify(a.summary)]);
  log.error('incident_opened', { name: a.detector, count: 1 });
}

/** AD6: one open evidence pack per trigger; carries the trigger's alert history and, for a chain break, the first broken row id. */
async function openEvidencePack(q: (s: string, p?: unknown[]) => Promise<{ rows: any[]; rowCount: number | null }>, trigger: string, now: Date): Promise<void> {
  const open = await q(`SELECT 1 FROM monitor.evidence_packs WHERE trigger = $1 AND status = 'open'`, [trigger]);
  if (open.rowCount) return;
  const history = (await q(`SELECT at, detector, severity, summary FROM monitor.alerts WHERE detector = $1 AND at > $2::timestamptz - interval '24 hours' ORDER BY at`, [trigger, now])).rows;
  const affected: unknown[] = [];
  if (trigger === 'audit_chain_broken') {
    // a second walk of the whole log: if this one is stopped for taking too long, the pack is still opened, without the row
    await q('SAVEPOINT walk');
    try {
      await q(`SET LOCAL statement_timeout = '${cfg.detectors.audit_chain_broken.maxSeconds}s'`);
      const b = (await q('SELECT monitor.audit_chain_broken_at() AS id')).rows[0]?.id;
      if (b != null) affected.push({ auditLogId: Number(b) }); // the row id, so the person can look — never the row
      await q(USUAL_LIMIT);
    } catch { await q('ROLLBACK TO SAVEPOINT walk'); log.error('evidence_walk_failed', {}); }
  }
  await q(`INSERT INTO monitor.evidence_packs (opened_at, trigger, alert_history, affected_record_ids) VALUES ($1, $2, $3, $4)`, [now, trigger, JSON.stringify(history), JSON.stringify(affected)]);
  log.error('evidence_pack_opened', { name: trigger, count: 1 });
}

/** Counts for /api/health (numbers only): what is open, and how long the oldest open pack has been waiting for a person. */
export async function monitorStatus(): Promise<{ incidentsOpen: number; evidencePacksOpen: number; oldestOpenPackSeconds: number | null; lastTickAgeSeconds: number | null }> {
  const lastTickAgeSeconds = lastTickAt === null ? null : Math.round((Date.now() - lastTickAt) / 1000);
  if (!storeConfigured('monitor')) return { incidentsOpen: 0, evidencePacksOpen: 0, oldestOpenPackSeconds: null, lastTickAgeSeconds };
  const pool = getPool('monitor');
  const i = await pool.query(`SELECT count(*)::int n FROM monitor.incidents WHERE status = 'open'`);
  const p = await pool.query(`SELECT count(*)::int n, extract(epoch FROM (now() - min(opened_at)))::int AS oldest FROM monitor.evidence_packs WHERE status = 'open'`);
  return { incidentsOpen: i.rows[0].n, evidencePacksOpen: p.rows[0].n, oldestOpenPackSeconds: p.rows[0].n ? p.rows[0].oldest : null, lastTickAgeSeconds };
}

export const monitorTickSeconds: number = cfg.tickSeconds;
