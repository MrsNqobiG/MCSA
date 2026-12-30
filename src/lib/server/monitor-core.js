/**
 * monitor-core.js — the detectors (operator showcase addendum v2.3, Block M).
 *
 * "The model watches the system and the public record; a human watches the man." There is no
 * model here at all: these are threshold rules and statistical process control, and the
 * reports say so. Observe-and-alert ONLY — nothing in this file can change a tier, a queue
 * position, or anything about a person.
 *
 * Plain JS with everything injected (query function, clock, config, request counters) so the
 * running server (monitor.ts) and the fault-injection tool (tools/fault-inject.mjs) execute
 * the SAME code. The query function must be bound to the MONITOR credential, which the
 * database restricts to metadata columns (db/migrations/0011_monitor.sql); the static
 * boundary audit (scripts/audit/monitor-boundary.mjs) checks this file as well.
 *
 * Alert summaries carry counts, rates and thresholds. Never a person, never a ticket id.
 */

/** Exponentially-weighted mean/variance update (West's incremental form). */
export function ewmaUpdate(b, x, lambda) {
  if (b.n === 0) return { n: 1, mean: x, variance: 0 };
  const diff = x - b.mean;
  const incr = lambda * diff;
  return { n: b.n + 1, mean: b.mean + incr, variance: (1 - lambda) * (b.variance + diff * incr) };
}

/** Upper control limit test. Returns the limit so the alert can state it. */
export function overLimit(b, x, sigma, minSamples, floor = -Infinity) {
  if (b.n < minSamples) return { fired: false, limit: null, warmingUp: true };
  const limit = Math.max(b.mean + sigma * Math.sqrt(b.variance), floor);
  return { fired: x > limit, limit, warmingUp: false };
}

/** AD4: a human-set absolute ceiling (config, never learned). Fires whatever the baseline has drifted to. */
const overCeiling = (c, key, x) => c[key] != null && x >= c[key];

async function baseline(q, detector, series = '') {
  const { rows } = await q('SELECT n, mean, variance FROM monitor.baselines WHERE detector = $1 AND series = $2', [detector, series]);
  return rows[0] ?? { n: 0, mean: 0, variance: 0 };
}
async function saveBaseline(q, detector, series, b, now) {
  await q(
    `INSERT INTO monitor.baselines (detector, series, n, mean, variance, updated_at) VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (detector, series) DO UPDATE SET n = EXCLUDED.n, mean = EXCLUDED.mean, variance = EXCLUDED.variance, updated_at = EXCLUDED.updated_at`,
    [detector, series, b.n, b.mean, b.variance, now]
  );
}

const DETECTORS = {
  // ---------- net-health: tuned for RECALL ----------
  async tier1_unclaimed({ q, now, c }) {
    const { rows } = await q(
      `SELECT count(*)::int AS n FROM clinical.crisis_tickets
        WHERE severity_tier = 1 AND status IN ('broadcast', 'fallback') AND timeout_at IS NOT NULL
          AND timeout_at + make_interval(secs => $2) < $1`, [now, c.graceSeconds]);
    return rows[0].n > 0 ? { unclaimedPastTimeout: rows[0].n } : null;
  },
  // L101: a Tier-1 alert still undelivered after the grace period means no person may have been told (pre-mortem A5).
  // Counts only. Fires while no sender is set (ALERT_SENDER=none) — that is the honest state, and it pages.
  // SG4: an SMS step waiting only because SMS is switched off is counted apart and never pages by itself.
  async alerts_undelivered({ q, now, c, smsOff = false }) {
    const { rows } = await q(
      `SELECT (count(*) FILTER (WHERE NOT ($3 AND step = 'sms')))::int AS n, (count(*) FILTER (WHERE $3 AND step = 'sms'))::int AS off
         FROM clinical.alert_outbox WHERE status = 'pending' AND created_at + make_interval(secs => $2) < $1`, [now, c.graceSeconds, smsOff === true]);
    if (!rows[0].n) return null;
    return rows[0].off ? { undeliveredAlerts: rows[0].n, smsSwitchedOff: rows[0].off } : { undeliveredAlerts: rows[0].n };
  },
  async fallback_fired({ q, now, c }) {
    const { rows } = await q(
      `SELECT count(*)::int AS n FROM clinical.ticket_events WHERE kind = 'fallback' AND at > $1::timestamptz - make_interval(secs => $2) AND at <= $1`,
      [now, c.windowSeconds]);
    return rows[0].n > 0 ? { fallbacksInWindow: rows[0].n, windowSeconds: c.windowSeconds } : null;
  },
  async roster_empty({ q, c }) {
    const { rows } = await q(`SELECT count(*) FILTER (WHERE active AND NOT is_backup)::int AS primary_n, count(*) FILTER (WHERE active AND is_backup)::int AS backup_n FROM operational.on_call`);
    return rows[0].primary_n < c.minActive ? { activePrimary: rows[0].primary_n, activeBackup: rows[0].backup_n, required: c.minActive } : null;
  },
  // LF1 (resilience addendum): the audit writer is fail-open by design, so a lost entry is silent
  // unless counted. This reads the process's fail-open counters — numbers, never the event.
  async audit_write_failures({ c, metrics }) {
    const f = metrics?.failOpen;
    if (!f) return null;
    const n = (f.audit_write_failed ?? 0) + (f.audit_store_unavailable ?? 0);
    return n >= c.threshold ? { auditWriteFailures: f.audit_write_failed ?? 0, auditStoreUnavailable: f.audit_store_unavailable ?? 0 } : null;
  },
  // AD1: buffered audit events must drain. A queue older than the limit, or any event the disk
  // itself refused (lost), is a net-health page — the record is incomplete and nobody would know.
  async audit_queue_stalled({ c, metrics }) {
    const a = metrics?.auditQueue;
    if (!a) return null;
    const stalled = a.depth > 0 && a.oldestAgeSeconds > c.maxAgeSeconds;
    return stalled || a.lost > 0 ? { queuedEvents: a.depth, oldestAgeSeconds: a.oldestAgeSeconds, lostEvents: a.lost, maxAgeSeconds: c.maxAgeSeconds } : null;
  },
  // L942: stored words this server can't read, because a key is missing, wrong, or reading the old format is off. It fires
  // until the keys are right: nobody can read a waiting man's words meanwhile, so it is net-health and opens an incident.
  async field_keys({ metrics }) {
    const k = metrics?.fieldKeys;
    return k && k.missing + k.wrong + k.oldFormat > 0 ? { keysMissing: k.missing, keysWrong: k.wrong, oldFormatUnreadable: k.oldFormat } : null;
  },
  // LF2: the fail-open paths that are counted but were not watched — a failed sweep, deletion purge,
  // audit-queue drain or room bootstrap. Investigative: a person looks; nothing is decided.
  async background_failures({ c, metrics }) {
    const f = metrics?.failOpen;
    if (!f) return null;
    // L62: + dropped database connections (a restart/failover the pool survived — a person should know)
    // L95/L96: + the shared limiter falling back to per-process counts, and a failed rate-bucket purge
    const n = (f.sweep_failed ?? 0) + (f.deletion_sweep_failed ?? 0) + (f.audit_drain_failed ?? 0) + (f.ensure_rooms_failed ?? 0) + (f.db_connection_dropped ?? 0) + (f.limiter_local_fallback ?? 0) + (f.rate_bucket_purge_failed ?? 0) + (f.decrypt_guard_unavailable ?? 0) + (f.field_unreadable ?? 0) + (f.field_key_check_failed ?? 0); // L942: words that do not open, or a key check that could not run; L352: a blind decryption guard is a failure a person must see
    return n >= c.threshold ? { sweepFailures: f.sweep_failed ?? 0, deletionSweepFailures: f.deletion_sweep_failed ?? 0, auditDrainFailures: f.audit_drain_failed ?? 0, roomBootstrapFailures: f.ensure_rooms_failed ?? 0, dbConnectionsDropped: f.db_connection_dropped ?? 0, limiterLocalFallbacks: f.limiter_local_fallback ?? 0, rateBucketPurgeFailures: f.rate_bucket_purge_failed ?? 0, decryptGuardBlind: f.decrypt_guard_unavailable ?? 0, valuesNotReadable: f.field_unreadable ?? 0, fieldKeyChecksFailed: f.field_key_check_failed ?? 0 } : null;
  },
  // AD2: load shedding happened this window. Two detectors, two classes: shedding art or the feed
  // is a degradation a person reviews; shedding the app itself means men could not open it — page.
  // (The help card, the ticket API and the service worker are never shed, by code, not config.)
  async load_shedding({ c, metrics }) {
    const l = metrics?.load; if (!l?.shed) return null;
    const n = (l.shed.decorative ?? 0) + (l.shed.feed_reactions ?? 0);
    return n >= c.threshold ? { shedDecorative: l.shed.decorative ?? 0, shedFeedReactions: l.shed.feed_reactions ?? 0, eventLoopLagMs: l.eventLoopLagMs ?? 0 } : null;
  },
  async app_shed({ c, metrics }) {
    const l = metrics?.load; if (!l?.shed) return null;
    return (l.shed.everything_else ?? 0) >= c.threshold ? { shedEverythingElse: l.shed.everything_else, eventLoopLagMs: l.eventLoopLagMs ?? 0 } : null;
  },
  async help_path_client_failure({ q, now, c }) {
    const { rows } = await q(
      `SELECT event, coalesce(props->>'deviceClass', 'unknown') AS device_class, count(*)::int AS n FROM analytics.events
        WHERE event = ANY($3) AND at > $1::timestamptz - make_interval(secs => $2) AND at <= $1 GROUP BY 1, 2 ORDER BY 3 DESC`,
      [now, c.windowSeconds, c.events]);
    return rows.length ? { failures: rows.map((r) => ({ event: r.event, deviceClass: r.device_class, n: r.n })), windowSeconds: c.windowSeconds } : null;
  },
  async audit_chain_broken({ q }) {
    const { rows } = await q('SELECT monitor.audit_chain_broken_at() AS broken');
    return rows[0].broken === null ? null : { chainIntact: false }; // the entry id is deliberately not emitted
  },

  // ---------- investigative: tuned for PRECISION ----------
  async claim_latency_drift({ q, now, c }) {
    const { rows } = await q(
      `SELECT avg(extract(epoch FROM (cl.at - br.at)))::float AS secs, count(*)::int AS n
         FROM clinical.ticket_events br JOIN clinical.ticket_events cl ON cl.ticket_id = br.ticket_id AND cl.kind = 'claimed'
        WHERE br.kind = 'broadcast' AND cl.at > $1::timestamptz - make_interval(secs => $2) AND cl.at <= $1`, [now, c.windowSeconds]);
    if (!rows[0].n) return null;
    const b = await baseline(q, 'claim_latency_drift');
    const test = overLimit(b, rows[0].secs, c.sigma, c.minSamples);
    const hard = overCeiling(c, 'hardCeilingSeconds', rows[0].secs);
    await saveBaseline(q, 'claim_latency_drift', '', ewmaUpdate(b, rows[0].secs, c.lambda), now);
    return test.fired || hard ? { meanClaimSeconds: Math.round(rows[0].secs), upperLimitSeconds: test.limit == null ? null : Math.round(test.limit), claimsInWindow: rows[0].n, hardCeilingHit: hard, hardCeiling: c.hardCeilingSeconds ?? null } : null;
  },
  async ticket_api_errors({ q, now, c, metrics }) {
    const m = metrics?.ticketEndpoint;
    if (!m || m.requests < c.minRequests) return null;
    const rate = m.errors / m.requests;
    const b = await baseline(q, 'ticket_api_errors');
    const test = overLimit(b, rate, c.sigma, c.minSamples, c.floorRate);
    const hard = overCeiling(c, 'hardCeilingRate', rate);
    await saveBaseline(q, 'ticket_api_errors', '', ewmaUpdate(b, rate, c.lambda ?? 0.2), now);
    return test.fired || hard ? { errors: m.errors, requests: m.requests, upperLimitRate: test.limit == null ? null : Number(test.limit.toFixed(3)), hardCeilingHit: hard, hardCeiling: c.hardCeilingRate ?? null } : null;
  },
  async decrypt_volume({ q, now, c }) {
    const { rows } = await q(
      `SELECT coalesce(max(per_actor), 0)::int AS max_one_actor FROM (
         SELECT count(*) AS per_actor FROM monitor.audit_events
          WHERE event_type IN ('clinical.decrypt', 'clinical.replies_read', 'question.decrypt') AND at > $1::timestamptz - make_interval(secs => $2) AND at <= $1
          GROUP BY actor_hash) t`, [now, c.windowSeconds]);
    const total = (await q(
      `SELECT count(*)::int AS n FROM monitor.audit_events WHERE event_type IN ('clinical.decrypt', 'clinical.replies_read', 'question.decrypt') AND at > $1::timestamptz - make_interval(secs => $2) AND at <= $1`,
      [now, c.windowSeconds])).rows[0].n;
    const b = await baseline(q, 'decrypt_volume');
    const test = overLimit(b, total, c.sigma, c.minSamples, c.floor);
    const one = rows[0]?.max_one_actor ?? 0;
    const hard = overCeiling(c, 'hardCeiling', total) || overCeiling(c, 'hardCeilingPerActor', one);
    await saveBaseline(q, 'decrypt_volume', '', ewmaUpdate(b, total, c.lambda), now);
    const burst = test.fired || hard ? [{ decryptionsInWindow: total, mostByOneActor: one, upperLimit: test.limit == null ? null : Math.round(test.limit), windowSeconds: c.windowSeconds, hardCeilingHit: hard, hardCeiling: c.hardCeilingPerActor ?? c.hardCeiling ?? null }] : [];
    // L942: the key-change tool opens every stored value, so each run is an alert of its own (operator, 27 Dec: "an alert each time"),
    // however many start between two ticks and however long the app was down. Told apart by the log's own number, never by a clock:
    // the app's and the database's may differ, and runs start one at a time. It never counts towards the lockdown (0196 keeps this quick).
    const runs = (await q(`SELECT e.id::text AS id FROM monitor.audit_events e WHERE e.event_type = 'field.reseal_started'
      AND e.id > coalesce((SELECT max((a.summary->>'keyRotationUpTo')::bigint) FROM monitor.alerts a WHERE a.detector = 'decrypt_volume' AND a.summary ? 'keyRotationUpTo'), 0) ORDER BY e.id LIMIT 200`)).rows;
    const all = [...burst, ...runs.map((r) => ({ keyRotationRuns: 1, keyRotationUpTo: Number(r.id) }))];
    return all.length ? all : null;
  },
  async justification_clustering({ q, now, c }) {
    const { rows } = await q(
      `SELECT count(*)::int AS n, count(DISTINCT reason_hash)::int AS distinct_n FROM monitor.audit_events
        WHERE has_reason AND at > $1::timestamptz - make_interval(secs => $2) AND at <= $1`, [now, c.windowSeconds]);
    const { n, distinct_n } = rows[0];
    if (n < c.minEvents) return null;
    const ratio = distinct_n / n;
    return ratio <= c.maxDistinctRatio ? { justifiedAccesses: n, distinctReasons: distinct_n, maxDistinctRatio: c.maxDistinctRatio } : null;
  },
  async off_hours_privileged({ q, now, c }) {
    const hourSAST = (new Date(now).getUTCHours() + 2) % 24;
    const [from, to] = c.quietHoursSAST;
    const quiet = from > to ? hourSAST >= from || hourSAST < to : hourSAST >= from && hourSAST < to;
    if (!quiet) return null;
    const { rows } = await q(
      `SELECT count(*)::int AS n FROM monitor.audit_events WHERE event_type = ANY($3) AND at > $1::timestamptz - make_interval(secs => $2) AND at <= $1`,
      [now, c.windowSeconds, c.privilegedEvents]);
    return rows[0].n >= c.minEvents ? { privilegedEventsInQuietHours: rows[0].n, quietHoursSAST: c.quietHoursSAST } : null;
  }
};

/**
 * One monitoring tick. @returns the alerts raised (also written to monitor.alerts).
 * @param {{ q: (sql: string, params?: any[]) => Promise<{rows: any[]}>, now: Date, cfg: any, metrics?: any, only?: string[], smsOff?: boolean }} ctx
 */
export async function runDetectors({ q, now, cfg, metrics, only, smsOff }) {
  const alerts = [];
  for (const [name, fn] of Object.entries(DETECTORS)) {
    if (only && !only.includes(name)) continue;
    const c = cfg.detectors[name];
    if (!c) continue;
    const summary = await fn({ q, now, c, metrics, smsOff });
    // a detector may have more than one thing to tell at once (decrypt_volume: a burst, and each run of the key-change tool)
    for (const one of Array.isArray(summary) ? summary : summary ? [summary] : []) {
      await q('INSERT INTO monitor.alerts (at, detector, class, severity, summary) VALUES ($1, $2, $3, $4, $5)', [now, name, c.class, c.severity, JSON.stringify(one)]);
      alerts.push({ detector: name, class: c.class, severity: c.severity, summary: one });
    }
  }
  return alerts;
}

export const DETECTOR_NAMES = Object.keys(DETECTORS);
