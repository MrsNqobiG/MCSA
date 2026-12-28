#!/usr/bin/env node
/**
 * monitor-boundary (operator showcase addendum v2.3, M3 — never cut).
 *
 * The claim this audit lets us make out loud: THE MONITOR WATCHES THE SYSTEM, NEVER THE MAN.
 * It fails the build if the monitor's code
 *   1. imports the decrypt path (crypto.ts / decryptField) or any module that holds user content;
 *   2. names a content-bearing or identifying column;
 *   3. issues INSERT / UPDATE / DELETE against anything outside its own `monitor` schema;
 *   4. connects with any credential other than the metadata-only `monitor` one;
 *   5. puts a non-whitelisted key (or anything id-shaped) into an alert.
 * This is a static check: it catches what it greps for. The DATABASE is the second, stronger
 * wall — the monitor credential is denied those columns outright, and store-isolation proves it.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const FILES = ['src/lib/server/monitor.ts', 'src/lib/server/monitor-core.js', 'src/lib/server/metrics.ts'];
const failures = [];

// Any path spelling: './x', '$lib/server/x', '../server/x'. 'node:crypto' has no slash, so it does not match.
const FORBIDDEN_IMPORTS = [/['"](?:[^'"]*\/)crypto(\.[jt]s)?['"]/, /decryptField|encryptField|parseFieldKeys|FIELD_KEYS|CLINICAL_FIELD_KEY/, /['"](?:[^'"]*\/)(triage|identity|posts|feed|reactions|rights|checkin|auth)(\.[jt]s)?['"]/];
const FORBIDDEN_COLUMNS = ['content_enc', 'mood_enc', 'pass_hash', 'code_hash', 'recovery_email_enc', 'raised_by', 'claimed_by', 'account_id', 'account_ref', 'post_ref', 'handle', 'avatar_recipe'];
// `body` and `meta` and `actor` are judged in SQL context only (they are ordinary English words elsewhere)
const FORBIDDEN_SQL_TOKENS = [/\bbody\b/i, /\bl\.meta\b|\bmeta\s*->|SELECT[^;`]*\bmeta\b/i, /\bactor\b(?!_hash)/i];
const ALLOWED_ALERT_KEYS = new Set([
  'unclaimedPastTimeout', 'fallbacksInWindow', 'windowSeconds', 'activePrimary', 'activeBackup', 'required', 'failures', 'event',
  'deviceClass', 'n', 'chainIntact', 'meanClaimSeconds', 'upperLimitSeconds', 'claimsInWindow', 'errors', 'requests', 'upperLimitRate',
  'decryptionsInWindow', 'mostByOneActor', 'upperLimit', 'justifiedAccesses', 'distinctReasons', 'maxDistinctRatio',
  'privilegedEventsInQuietHours', 'quietHoursSAST',
  'undeliveredAlerts', 'smsSwitchedOff', // L101 + SG4: waiting alerts, counts only
  'auditWriteFailures', 'auditStoreUnavailable', // LF1: counts of lost audit entries, never the entries
  'queuedEvents', 'oldestAgeSeconds', 'lostEvents', 'maxAgeSeconds', // AD1: queue depth/age/lost — counts
  'sweepFailures', 'deletionSweepFailures', 'auditDrainFailures', 'roomBootstrapFailures', 'dbConnectionsDropped', 'limiterLocalFallbacks', 'rateBucketPurgeFailures', 'decryptGuardBlind', 'valuesNotReadable', 'fieldKeyChecksFailed', 'keyRotationRuns', 'keyRotationUpTo', 'keysMissing', 'keysWrong', 'oldFormatUnreadable', // LF2 + L62 + L95/L96 + L352: background fail-open counts
  'shedDecorative', 'shedFeedReactions', 'shedEverythingElse', 'eventLoopLagMs', // AD2: shed counts per tier + measured lag
  'hardCeilingHit', 'hardCeiling' // AD4: the human-set absolute limit, and whether it was what fired
]);

/**
 * alert payload keys: every `{ key: … }` a detector can give, alone or in a list. A detector whose literals this can't find fails too: it would go unchecked.
 * @param {string} code
 */
export function alertKeys(code, rel = 'monitor-core.js') {
  const found = [], start = code.indexOf('const DETECTORS = {'), block = start < 0 ? '' : code.slice(start, code.indexOf('\n};', start));
  const parts = block.split(/\n  async (?=\w+\()/).slice(1);
  if (!parts.length) found.push(`${rel}: no detector could be read`);
  for (const part of parts) {
    const name = part.split('(')[0], literals = [...part.matchAll(/(?:[?:]\s*\[?|=>\s*\()\s*\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g)];
    if (!literals.length) found.push(`${rel}: the alert keys of "${name}" could not be read`);
    for (const m of literals) for (const k of m[1].matchAll(/(?:^\s*|[,{(]\s*)([A-Za-z_]\w*)\s*:/g)) {
      if (!ALLOWED_ALERT_KEYS.has(k[1])) found.push(`${rel}: alert key "${k[1]}" is not on the whitelist`);
      if (/id$|Id$|handle|account|ticket/i.test(k[1]) && k[1] !== 'distinctReasons') found.push(`${rel}: alert key "${k[1]}" looks like an identifier`);
    }
  }
  return found;
}

for (const rel of FILES) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) { failures.push(`${rel} is missing`); continue; }
  const raw = fs.readFileSync(p, 'utf8');
  const code = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''); // comments may DISCUSS the boundary
  for (const re of FORBIDDEN_IMPORTS) if (re.test(code)) failures.push(`${rel}: forbidden import/reference ${re}`);
  for (const col of FORBIDDEN_COLUMNS) if (new RegExp(`\\b${col}\\b`).test(code)) failures.push(`${rel}: names the content/identity column "${col}"`);

  const sqls = [...code.matchAll(/`([^`]*\b(?:SELECT|INSERT|UPDATE|DELETE)\b[^`]*)`|'((?:SELECT|INSERT|UPDATE|DELETE)\b[^']*)'/gi)].map((m) => m[1] ?? m[2]);
  for (const sql of sqls) {
    for (const re of FORBIDDEN_SQL_TOKENS) if (re.test(sql)) failures.push(`${rel}: SQL touches a content-bearing column (${re}): ${sql.replace(/\s+/g, ' ').slice(0, 90)}…`);
    const write = sql.match(/\b(INSERT\s+INTO|UPDATE|DELETE\s+FROM)\s+([a-z_]+)\.([a-z_]+)/i);
    if (write && write[2].toLowerCase() !== 'monitor') failures.push(`${rel}: WRITES outside its own schema → ${write[2]}.${write[3]}`);
    if (/\bTRUNCATE\b|\bALTER\b|\bDROP\b/i.test(sql)) failures.push(`${rel}: DDL in the monitor`);
  }
  for (const m of code.matchAll(/getPool\(\s*['"]([a-z]+)['"]\s*\)/g)) if (m[1] !== 'monitor') failures.push(`${rel}: connects with the "${m[1]}" credential — only "monitor" is allowed`);

  if (rel.endsWith('monitor-core.js')) failures.push(...alertKeys(code, rel));
}

if (failures.length) {
  console.error('monitor-boundary FAIL:\n  ' + [...new Set(failures)].join('\n  '));
  process.exit(1);
}
console.log(`monitor-boundary OK (${FILES.length} files: no decrypt path, no content/identity columns, writes only to its own schema, monitor credential only, alert keys whitelisted)`);
