#!/usr/bin/env node
/**
 * fault-inject.mjs — Block M4 (operator showcase addendum v2.3).
 *
 * ALL TRAFFIC HERE IS SYNTHETIC. No real user data exists anywhere in this project.
 *
 * Runs the SAME detector code the server runs (src/lib/server/monitor-core.js), on the
 * metadata-only monitor credential, against a throwaway database:
 *   Phase A — a clean synthetic baseline (hourly windows) → every alert is a FALSE POSITIVE, counted.
 *   Phase B — named fault scenarios → detected yes/no and time-to-detect on a 30 s tick.
 * Tuning follows the addendum's objectives: a NET-HEALTH miss is a blocking defect (exit 1);
 * a spurious net-health alert is a number in the report. Investigative detectors are held to
 * the false-positive budget in config/monitor.v0.json.
 *
 * Deterministic: seeded PRNG + a synthetic clock. Needs PG_URL_{OWNER,OPERATIONAL,CLINICAL,
 * ANALYTICS,AUDIT,MONITOR} pointing at a DISPOSABLE database (it tampers with the audit log,
 * which is permanent by design). Writes docs/demo/monitoring-report.md.
 */
import { isDisposable, notDisposable } from './disposable-database.mjs';
import fs from 'node:fs';
import { measuredBy } from './monitoring-sources.mjs';
import path from 'node:path';
import pg from 'pg';
import { runDetectors, DETECTOR_NAMES } from '../src/lib/server/monitor-core.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'monitor.v0.json'), 'utf8'));
const need = ['OWNER', 'OPERATIONAL', 'CLINICAL', 'ANALYTICS', 'AUDIT', 'MONITOR'];
for (const n of need) if (!process.env['PG_URL_' + n]) { console.error(`fault-inject: PG_URL_${n} not set`); process.exit(2); }
if (!isDisposable(process.env.PG_URL_OWNER) || notDisposable(process.env).length) {
  console.error('fault-inject REFUSES to run: the database name must hold one of these as a word of its own: "fault", "disposable" or "test" — it tampers with the audit log.');
  process.exit(2);
}

const db = Object.fromEntries(await Promise.all(need.map(async (n) => {
  const c = new pg.Client({ connectionString: process.env['PG_URL_' + n] });
  await c.connect();
  return [n.toLowerCase(), c];
})));
const q = (sql, params) => db.monitor.query(sql, params); // detectors see ONLY what the monitor credential may see

// ---- deterministic randomness + synthetic clock ----
let seed = 20260922;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const T0 = Date.parse('2026-09-21T08:00:00Z'); // 10:00 SAST — outside the configured quiet hours
const HOUR = 3600e3, TICK = cfg.tickSeconds * 1000;
const at = (ms) => new Date(ms);

// ---- synthetic traffic helpers (each uses the credential of the store it writes to) ----
async function claimedTier1(ms, claimSecs) {
  const t = await db.clinical.query(
    `INSERT INTO clinical.crisis_tickets (source, severity_tier, status, created_at, timeout_at, claimed_at, source_system)
     VALUES ('manual', 1, 'claimed', $1, $2, $3, 'fault-inject') RETURNING id`, [at(ms), at(ms + 120e3), at(ms + claimSecs * 1000)]);
  await db.clinical.query(`INSERT INTO clinical.ticket_events (ticket_id, at, kind) VALUES ($1, $2, 'broadcast'), ($1, $3, 'claimed')`, [t.rows[0].id, at(ms), at(ms + claimSecs * 1000)]);
}
const decryptEvent = (ms, reason, actor = 'synthetic-expert-1') =>
  db.audit.query(`INSERT INTO audit.log (at, actor, event_type, meta) VALUES ($1, $2, 'clinical.decrypt', $3)`, [at(ms), actor, JSON.stringify({ reason })]);

// ---- start clean ----
await db.clinical.query(`DELETE FROM clinical.crisis_tickets WHERE source_system = 'fault-inject'`);
await db.monitor.query('DELETE FROM monitor.alerts');
await db.monitor.query('DELETE FROM monitor.baselines');
await db.operational.query('UPDATE operational.on_call SET active = true');
const roster = (await db.operational.query('SELECT count(*)::int n FROM operational.on_call WHERE active AND NOT is_backup')).rows[0].n;
if (roster < 1) { console.error('fault-inject: seed the demo roster first (node tools/seed-demo.mjs)'); process.exit(2); }

// ---- Phase A: clean baseline ----
const WINDOWS = 48;
const fp = Object.fromEntries(DETECTOR_NAMES.map((d) => [d, 0]));
for (let h = 0; h < WINDOWS; h++) {
  const start = T0 + h * HOUR;
  // quiet hours would legitimately trip off_hours_privileged; keep privileged traffic to the working day
  const hourSAST = (at(start).getUTCHours() + 2) % 24;
  const working = hourSAST >= 7 && hourSAST < 21;
  const tickets = 1 + Math.floor(rnd() * 3);
  for (let i = 0; i < tickets; i++) await claimedTier1(start + Math.floor(rnd() * 50) * 60e3, 20 + Math.floor(rnd() * 40));
  if (working) for (let i = 0; i < Math.floor(rnd() * 3); i++) await decryptEvent(start + Math.floor(rnd() * 55) * 60e3, `synthetic reason ${h}-${i}`);
  const alerts = await runDetectors({ q, now: at(start + HOUR - 1000), cfg, metrics: { ticketEndpoint: { requests: 40 + Math.floor(rnd() * 20), errors: rnd() < 0.1 ? 1 : 0 }, failOpen: { audit_write_failed: 0, audit_store_unavailable: 0 }, auditQueue: { buffered: 0, replayed: 0, lost: 0, depth: 0, oldestAgeSeconds: 0 } } });
  for (const a of alerts) fp[a.detector]++;
}
let clock = T0 + WINDOWS * HOUR + 2 * HOUR; // 10:00 SAST two days later
while (((at(clock).getUTCHours() + 2) % 24) < 9 || ((at(clock).getUTCHours() + 2) % 24) > 17) clock += HOUR;

// ---- Phase B: scenarios ----
async function untilDetected(expect, maxTicks = 20, metrics) {
  for (let t = 1; t <= maxTicks; t++) {
    const now = at(clock + t * TICK);
    const alerts = await runDetectors({ q, now, cfg, metrics });
    if (alerts.some((a) => a.detector === expect)) return { detected: true, seconds: t * cfg.tickSeconds, also: alerts.map((a) => a.detector).filter((d) => d !== expect) };
  }
  return { detected: false, seconds: null, also: [] };
}
const scenarios = [];
const run = async (name, expect, inject, restore, metrics) => {
  await inject();
  const r = await untilDetected(expect, 20, metrics);
  scenarios.push({ name, expect, class: cfg.detectors[expect].class, ...r });
  if (restore) await restore();
  clock += 3 * HOUR;
};

await run('empty roster', 'roster_empty',
  () => db.operational.query('UPDATE operational.on_call SET active = false'),
  () => db.operational.query('UPDATE operational.on_call SET active = true'));

let stalled;
await run('stalled claim (Tier-1 broadcast, nobody claims)', 'tier1_unclaimed',
  async () => {
    stalled = (await db.clinical.query(
      `INSERT INTO clinical.crisis_tickets (source, severity_tier, status, created_at, timeout_at, source_system)
       VALUES ('manual', 1, 'broadcast', $1, $2, 'fault-inject') RETURNING id`, [at(clock), at(clock + cfg.detectors.tier1_unclaimed.graceSeconds * 1000 + 120e3)])).rows[0].id;
    await db.clinical.query(`INSERT INTO clinical.ticket_events (ticket_id, at, kind) VALUES ($1, $2, 'broadcast')`, [stalled, at(clock)]);
  });
await run('fallback fired (what the sweeper does to that stalled ticket)', 'fallback_fired',
  () => db.clinical.query(`INSERT INTO clinical.ticket_events (ticket_id, at, kind) VALUES ($1, $2, 'fallback')`, [stalled, at(clock + TICK)]),
  () => db.clinical.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [stalled]));

await run('help-card cache-install failure reported by a phone', 'help_path_client_failure',
  () => db.analytics.query(`INSERT INTO analytics.events (at, event, props, source) VALUES ($1, 'sw_install_failed', '{"deviceClass":"android"}', 'fault-inject')`, [at(clock + 1000)]));

await run('a help request kept on a phone and not going out', 'help_queue_stuck',
  () => db.analytics.query(`INSERT INTO analytics.events (at, event, props, source) VALUES ($1, 'help_queue_stuck', '{"deviceClass":"android","ageBucket":"30m"}', 'fault-inject')`, [at(clock - 900_000)])); // as the endpoint stores it: a quarter of an hour that is over

await run('bulk-decryption burst (40 decryptions in minutes, one reused excuse)', 'decrypt_volume',
  async () => { for (let i = 0; i < 40; i++) await decryptEvent(clock + 1000 + i * 500, 'checking', 'synthetic-expert-2'); });

await run('tampered audit row (privileged bypass of the append-only trigger)', 'audit_chain_broken',
  async () => {
    await db.owner.query('ALTER TABLE audit.log DISABLE TRIGGER audit_no_update');
    await db.owner.query(`UPDATE audit.log SET actor = 'tampered' WHERE id = (SELECT min(id) FROM audit.log)`);
    await db.owner.query('ALTER TABLE audit.log ENABLE TRIGGER audit_no_update');
  });

// LF1 (resilience addendum): the audit writer is fail-open, so a lost entry is only ever a COUNT. The
// server's own counter cannot be reached from this process, so the counter value is SIMULATED here
// (labelled so in the report); tests/tier1/audit-failopen.test.ts drives the real path end to end.
await run('audit store write failure (simulated counter: 1 lost entry)', 'audit_write_failures',
  async () => {}, undefined, { failOpen: { audit_write_failed: 1, audit_store_unavailable: 0 } });

// AD1: a buffered audit queue that cannot drain (simulated gauge; tests/tier1/audit-queue.test.ts drives the real file + replay)
await run('audit queue stalled (simulated: 3 events queued, oldest 600 s, none lost)', 'audit_queue_stalled',
  async () => {}, undefined, { auditQueue: { buffered: 3, replayed: 0, lost: 0, depth: 3, oldestAgeSeconds: 600 } });

// L943: an on-call expert opens the page and the waiting list cannot be read (simulated counter; tests/tier1/expert-queue-fails.test.ts drives the real page)
await run('waiting list unreadable for an on-call expert (simulated counter: 1)', 'expert_queue_unreadable',
  async () => {}, undefined, { failOpen: { expert_queue_failed: 1 } });

// ---- Phase C (AD4): the slow boil ----
// An insider who raises decryption volume slowly enough teaches an EWMA that the new level is
// normal. The same slow rise is fed to all three adaptive detectors — decryptions by one actor
// 2 → 40 per hour, mean claim latency 30 → 180 s, ticket-API error rate 2% → 50%, across
// BOIL hourly windows — twice: with the config's absolute ceilings, then with them removed.
const BOIL = 36;
const ADAPTIVE = ['decrypt_volume', 'claim_latency_drift', 'ticket_api_errors'];
const noCeilings = JSON.parse(JSON.stringify(cfg));
for (const d of ADAPTIVE) for (const k of Object.keys(noCeilings.detectors[d])) if (/^hardCeiling/.test(k)) delete noCeilings.detectors[d][k];
async function slowBoil(variantCfg) {
  await db.monitor.query(`DELETE FROM monitor.baselines WHERE detector = ANY($1)`, [ADAPTIVE]);
  const caught = Object.fromEntries(ADAPTIVE.map((d) => [d, null]));
  const base = clock;
  for (let h = 0; h < BOIL; h++) {
    const start = base + h * HOUR;
    const frac = h / (BOIL - 1);
    const decrypts = Math.round(2 + frac * 38);
    for (let i = 0; i < decrypts; i++) await decryptEvent(start + Math.floor((i / decrypts) * 55) * 60e3, `slow boil ${h}-${i}`, 'synthetic-insider');
    const claimSecs = Math.round(30 + frac * 150);
    for (let i = 0; i < 2; i++) await claimedTier1(start + i * 20 * 60e3, claimSecs);
    const rate = 0.02 + frac * 0.48;
    const metrics = { ticketEndpoint: { requests: 50, errors: Math.round(rate * 50) }, failOpen: { audit_write_failed: 0, audit_store_unavailable: 0 }, auditQueue: { buffered: 0, replayed: 0, lost: 0, depth: 0, oldestAgeSeconds: 0 } };
    const alerts = await runDetectors({ q, now: at(start + HOUR - 1000), cfg: variantCfg, metrics, only: ADAPTIVE });
    for (const al of alerts) if (!caught[al.detector]) caught[al.detector] = { window: h + 1, viaCeiling: al.summary.hardCeilingHit === true, level: al.detector === 'decrypt_volume' ? `${decrypts} decryptions/h by one actor` : al.detector === 'claim_latency_drift' ? `mean claim ${claimSecs} s` : `error rate ${(rate * 100).toFixed(0)}%` };
  }
  clock = base + (BOIL + 3) * HOUR;
  while (((at(clock).getUTCHours() + 2) % 24) < 9 || ((at(clock).getUTCHours() + 2) % 24) > 17) clock += HOUR;
  return caught;
}
const boilWith = await slowBoil(cfg);
const boilWithout = await slowBoil(noCeilings);
const boilRows = ADAPTIVE.map((d) => {
  const w = boilWith[d], wo = boilWithout[d];
  const cell = (r) => (r ? `window ${r.window} of ${BOIL} (${r.level})${r.viaCeiling ? ' — by the ceiling' : ' — by the chart'}` : `**not caught in ${BOIL} windows**`);
  return `| \`${d}\` | ${cell(w)} | ${cell(wo)} |`;
}).join('\n');
const boilMissed = ADAPTIVE.filter((d) => !boilWith[d]);

// ---- the monitor must not have changed anything it watches ----
const untouched = (await db.clinical.query(`SELECT count(*)::int n FROM clinical.crisis_tickets WHERE source_system = 'fault-inject' AND status NOT IN ('claimed', 'broadcast', 'closed')`)).rows[0].n === 0;

// ---- report ----
const date = new Date().toISOString().slice(0, 10);
const { execFileSync } = await import('node:child_process');
const here = () => { try { return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch { return 'unknown'; } };
const sha = (process.env.GITHUB_SHA ?? here()).slice(0, 7), where = process.env.GITHUB_SHA ? 'in CI' : 'on a developer machine, not in CI';
const netMiss = scenarios.filter((s) => s.class === 'net-health' && !s.detected);
const detected = scenarios.filter((s) => s.detected).length;
const unfaulted = DETECTOR_NAMES.filter((d) => !scenarios.some((s) => s.expect === d)), only = unfaulted.filter((d) => !ADAPTIVE.includes(d) && !scenarios.some((s) => s.also.includes(d)));
const fpRows = DETECTOR_NAMES.map((d) => `| \`${d}\` | ${cfg.detectors[d].class} | ${cfg.detectors[d].method} | ${fp[d]} of ${WINDOWS} windows |`).join('\n');
const md = `# Monitoring — fault-injection report

**All traffic in this report is synthetic. No real user data exists anywhere in this project.**

Measured ${date} · ${where}, on top of commit \`${sha}\` · method: \`node tools/fault-inject.mjs\` (seeded, synthetic clock, ${cfg.tickSeconds}-second monitoring tick) against a disposable PostgreSQL database, running the same detector code as the server (\`src/lib/server/monitor-core.js\`) on the **metadata-only monitor credential**. Reproduce it from the repo; the CI job does. The code and settings it measured: \`${measuredBy(ROOT)}\` (a test compares this with the files as they are now).

**None of these detectors is machine learning.** They are threshold rules and statistical process control (EWMA / Shewhart-style control charts). No model reads user content, and no model output affects any decision about a person.

## What was detected

${detected} of ${scenarios.length} injected faults were detected. *(n = ${scenarios.length}: a count, not a rate — far too few to state a detection percentage.)*

| Injected fault | Detector expected | Class | Detected | Time to detect | Other detectors that also fired |
|---|---|---|---|---|---|
${scenarios.map((s) => `| ${s.name} | \`${s.expect}\` | ${s.class} | ${s.detected ? 'yes' : '**NO**'} | ${s.detected ? s.seconds + ' s' : '—'} | ${s.also.length ? s.also.map((d) => '`' + d + '`').join(', ') : '—'} |`).join('\n')}

Time-to-detect is bounded below by the ${cfg.tickSeconds}-second tick. The stalled-claim figure includes the (clinician-unsigned) 120-second Tier-1 timeout itself: the detector can only fire once the timeout has passed. The 30 seconds for a help request kept on a phone are counted from the end of the quarter of an hour in which the phone reported it: for a real report add up to 15 minutes, on top of the time it had already waited.

## False positives over the clean baseline

${WINDOWS} hourly windows of clean synthetic traffic (1–3 Tier-1 tickets an hour, each claimed in 20–59 s; 0–2 justified decryptions an hour in working hours, each with a different reason; a staffed roster; 40–59 ticket-endpoint requests an hour with at most one error). Every alert in this phase is a false positive.

| Detector | Class | Method | Spurious alerts |
|---|---|---|---|
${fpRows}

## The slow boil (AD4): learning is an attack surface, so every adaptive detector has a ceiling learning cannot move

Identical synthetic data fed twice across ${BOIL} hourly windows — one actor's decryptions rising 2 → 40 per hour, mean claim latency 30 → 180 s, ticket-API error rate 2% → 50% — first with the config's human-set absolute ceilings (\`hardCeilingPerActor\` 20 / \`hardCeiling\` 30 decryptions, \`hardCeilingSeconds\` 90, \`hardCeilingRate\` 0.25), then with the ceilings removed.

| Detector | With its ceiling | Without (chart only) |
|---|---|---|
${boilRows}

A chart that has been taught the boil sees nothing unusual; the ceiling is the line a human drew. The ceiling values are the build's initial settings (23 Sep 2026), changeable only by a human editing \`config/monitor.v0.json\` — never by the monitor.

## How the two classes are tuned — and the trade-off, not hidden

- **Net-health detectors are tuned for recall.** A miss is a man not reached. Their thresholds sit at the lowest meaningful value (one unclaimed ticket past timeout; one fallback; fewer than one active primary; one client failure; any chain break). Their false positives are **counted above and would be handled by alert routing — never by raising a threshold until the noise stops.** Net-health faults missed in this run: **${netMiss.length}**${netMiss.length ? ' — BLOCKING DEFECT: ' + netMiss.map((s) => s.name).join('; ') : ''}.
- **Investigative detectors are tuned for precision**, against the stated budget: ${cfg.falsePositiveBudget.investigative}. Each of their alerts spends a person's investigation time; a miss there is a delayed review, not an unreached man. Control charts need ${cfg.detectors.decrypt_volume.minSamples} windows of history before they will fire at all — during warm-up they are blind, by design.

## What the monitor touched, and what it cannot

It read: ticket status/tier/timestamps, ticket-event kinds and times, roster active flags, de-identified beacon events, and — of the audit log — event type, time, a hash of the actor and a **hash** of the typed justification. It **cannot** read ticket text, moods, posts, who raised or claimed a ticket, or the justification itself: the database denies those columns to its credential (\`db/migrations/0011_monitor.sql\`; proven by \`scripts/audit/store-isolation.mjs\`), and \`scripts/audit/monitor-boundary.mjs\` fails the build if its code even names them. It wrote only to its own \`monitor\` schema. Tickets left untouched by the monitor in this run: **${untouched ? 'yes' : 'NO — DEFECT'}**.

## Limits

- Synthetic traffic is tidy; real traffic is not. These false-positive counts say nothing about production.
- Decryption volume is measured overall and per actor-hash, **not per role** as the addendum asked: the audit row carries an actor, not a role, and adding it means editing \`/expert\`, which this block may not touch.
- \`directory_decay\` is evaluated by the extraction tool (Block X), not here. ${unfaulted.map((d) => `\`${d}\``).join(', ')} have no injected fault of their own in this run. For ${only.map((d) => `\`${d}\``).join(', ')} the false-positive count is the only evidence here; the others also appear in the slow boil, or fired beside another fault above. \`detector_blind\` is not measured here at all.
- The service-worker beacon has not been exercised on a real phone.
`;
fs.mkdirSync(path.join(ROOT, 'docs', 'demo'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'docs', 'demo', 'monitoring-report.md'), md);
console.log(md.split('\n').slice(8, 22).join('\n'));
for (const c of Object.values(db)) await c.end();

const budgetBreach = DETECTOR_NAMES.filter((d) => cfg.detectors[d].class === 'investigative' && fp[d] > 1);
if (boilMissed.length) { console.error('AD4 FAIL: slow boil not caught WITH ceilings by ' + boilMissed.join(', ')); process.exitCode = 1; }
if (netMiss.length) { console.error(`BLOCKING: net-health fault(s) missed: ${netMiss.map((s) => s.name).join('; ')}`); process.exit(1); }
if (!untouched) { console.error('BLOCKING: the monitor changed a ticket'); process.exit(1); }
if (budgetBreach.length) console.error(`note: investigative detectors over their false-positive budget: ${budgetBreach.join(', ')} (reported, not blocking)`);
