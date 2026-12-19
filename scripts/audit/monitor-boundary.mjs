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
 * CI-R2 (corrector A, 19 Dec 2026): rule 1 now follows the monitor's own imports TRANSITIVELY (relative and $lib paths,
 * static, dynamic and require), so a helper file cannot carry the decrypt path in; and SQL in double-quoted strings
 * is parsed as well as `…` and '…'. Files reached through imports get rule 1 only (shared infrastructure such as
 * env.ts validates the key's format, which is not decryption); the three monitor files get every rule.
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
  'auditWriteFailures', 'auditStoreUnavailable', // LF1: counts of lost audit entries, never the entries
  'queuedEvents', 'oldestAgeSeconds', 'lostEvents', 'maxAgeSeconds', // AD1: queue depth/age/lost — counts
  'sweepFailures', 'deletionSweepFailures', 'auditDrainFailures', 'roomBootstrapFailures', 'dbConnectionsDropped', 'limiterLocalFallbacks', 'rateBucketPurgeFailures', 'decryptGuardBlind', // LF2 + L62 + L95/L96 + L352: background fail-open counts
  'shedDecorative', 'shedFeedReactions', 'shedEverythingElse', 'eventLoopLagMs', // AD2: shed counts per tier + measured lag
  'hardCeilingHit', 'hardCeiling' // AD4: the human-set absolute limit, and whether it was what fired
]);

// rule 1, transitively: every local module the monitor reaches
const SPEC_RE = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)['"`]([^'"`]+)['"`]/g;
const resolveLocal = (/** @type {string} */ from, /** @type {string} */ spec) => {
  const base = spec.startsWith('$lib/') ? path.join('src/lib', spec.slice(5)) : spec.startsWith('.') ? path.join(path.dirname(from), spec) : null;
  if (!base) return null;
  for (const c of [base, base + '.ts', base + '.js', base + '.mjs', base + '/index.ts', base + '/index.js'])
    if (fs.existsSync(path.join(ROOT, c)) && fs.statSync(path.join(ROOT, c)).isFile()) return c.replace(/\\/g, '/');
  return null;
};
// importing crypto.ts or a content module, or CALLING decrypt/encrypt. (env.ts defines parseFieldKeys to validate the
// key ring at start-up; db.ts imports env.ts, so every server module reaches it. Defining it is not decrypting.)
const DECRYPT_PATH = [/['"`](?:[^'"`]*\/)crypto(\.[jt]s)?['"`]/, /\b(?:decryptField|encryptField)\s*\(/, FORBIDDEN_IMPORTS[2]];
{
  const seen = new Set(), queue = [...FILES], via = new Map();
  while (queue.length) {
    const f = queue.shift();
    if (seen.has(f) || !fs.existsSync(path.join(ROOT, f))) continue;
    seen.add(f);
    const code = fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    if (!FILES.includes(f)) for (const re of DECRYPT_PATH) if (re.test(code)) failures.push(`${f} (imported by the monitor via ${via.get(f)}): reaches the decrypt path or a content module ${re}`);
    for (const m of code.matchAll(SPEC_RE)) { const r = resolveLocal(f, m[1]); if (r && /\.(ts|js|mjs)$/.test(r) && !seen.has(r)) { if (!via.has(r)) via.set(r, f); queue.push(r); } }
  }
}

for (const rel of FILES) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) { failures.push(`${rel} is missing`); continue; }
  const raw = fs.readFileSync(p, 'utf8');
  const code = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''); // comments may DISCUSS the boundary
  for (const re of FORBIDDEN_IMPORTS) if (re.test(code)) failures.push(`${rel}: forbidden import/reference ${re}`);
  for (const col of FORBIDDEN_COLUMNS) if (new RegExp(`\\b${col}\\b`).test(code)) failures.push(`${rel}: names the content/identity column "${col}"`);

  const sqls = [...code.matchAll(/`([^`]*\b(?:SELECT|INSERT|UPDATE|DELETE)\b[^`]*)`|'((?:SELECT|INSERT|UPDATE|DELETE)\b[^']*)'|"((?:SELECT|INSERT|UPDATE|DELETE)\b[^"]*)"/gi)].map((m) => m[1] ?? m[2] ?? m[3]);
  for (const sql of sqls) {
    for (const re of FORBIDDEN_SQL_TOKENS) if (re.test(sql)) failures.push(`${rel}: SQL touches a content-bearing column (${re}): ${sql.replace(/\s+/g, ' ').slice(0, 90)}…`);
    const write = sql.match(/\b(INSERT\s+INTO|UPDATE|DELETE\s+FROM)\s+([a-z_]+)\.([a-z_]+)/i);
    if (write && write[2].toLowerCase() !== 'monitor') failures.push(`${rel}: WRITES outside its own schema → ${write[2]}.${write[3]}`);
    if (/\bTRUNCATE\b|\bALTER\b|\bDROP\b/i.test(sql)) failures.push(`${rel}: DDL in the monitor`);
  }
  for (const m of code.matchAll(/getPool\(\s*([^)]*?)\s*\)/g)) { // CI-R2: any quote style; a non-literal name fails
    const lit = m[1].match(/^(['"`])([a-z]+)\1$/);
    if (!lit || lit[2] !== 'monitor') failures.push(`${rel}: connects with the "${lit ? lit[2] : m[1]}" credential — only "monitor" is allowed`);
  }

  // alert payload keys: every `return … { key: … }` summary literal in the core
  if (rel.endsWith('monitor-core.js')) {
    for (const m of code.matchAll(/\?\s*\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}\s*:\s*null|:\s*\{([^{}]*chainIntact[^{}]*)\}/g)) {
      for (const k of (m[1] ?? m[2]).matchAll(/(?:^|[,{(]\s*)([A-Za-z_]\w*)\s*:/g)) {
        if (!ALLOWED_ALERT_KEYS.has(k[1])) failures.push(`${rel}: alert key "${k[1]}" is not on the whitelist`);
        if (/id$|Id$|handle|account|ticket/i.test(k[1]) && k[1] !== 'distinctReasons') failures.push(`${rel}: alert key "${k[1]}" looks like an identifier`);
      }
    }
  }
}

if (failures.length) {
  console.error('monitor-boundary FAIL:\n  ' + [...new Set(failures)].join('\n  '));
  process.exit(1);
}
console.log(`monitor-boundary OK (${FILES.length} files: no decrypt path, no content/identity columns, writes only to its own schema, monitor credential only, alert keys whitelisted)`);
