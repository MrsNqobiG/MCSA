#!/usr/bin/env node
/**
 * migration-lint — L924 (re-gate): a migration that HOLDS a lock on a live table for long blocks the crisis path (tickets,
 * claims and sweeps on clinical.* / operational.* give up after their roles' 5 s lock_timeout, L925). The runner bounds
 * each file's run (MIGRATE_STATEMENT_TIMEOUT); this audit catches the known long-hold patterns before they ship:
 *   - a column type change (a table rewrite)
 *   - a plain CREATE INDEX (locks writes for the whole build; CONCURRENTLY cannot run in the runner's transaction)
 *   - ADD CONSTRAINT (FOREIGN KEY / CHECK) without NOT VALID (validates the whole table under the lock)
 *   - SET NOT NULL (scans the whole table under ACCESS EXCLUSIVE)
 *   - ADD COLUMN with a volatile default (now(), random(), gen_random_uuid(), clock_timestamp(): a rewrite)
 *   - an UPDATE or DELETE with no WHERE (a whole-table backfill inside the migration)
 * Only files AFTER the last one that existed when this audit was written are checked (BASELINE): the earlier ones ran on
 * empty or tiny tables. A reviewed exception carries, on its own line: `-- migration-lint: reviewed — <reason, ≥20 chars>`.
 * Static: it reads the SQL text (comments removed), so it catches what it greps for.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const DIR = process.env.MIGRATION_LINT_DIR || path.join(ROOT, 'db', 'migrations');
const BASELINE = '0045_grootman.sql';
const RULES = [
  [/\bALTER\s+COLUMN\s+\w+\s+(?:SET\s+DATA\s+)?TYPE\b/i, 'a column type change rewrites the table under ACCESS EXCLUSIVE'],
  [/\bCREATE\s+(?:UNIQUE\s+)?INDEX\b(?!\s+CONCURRENTLY)/i, 'a plain CREATE INDEX blocks writes for the whole build (build it CONCURRENTLY by hand; runbook)'],
  [/\bADD\s+(?:CONSTRAINT\s+\w+\s+)?(?:FOREIGN\s+KEY|CHECK)\b(?![^;]*\bNOT\s+VALID\b)/i, 'ADD CONSTRAINT without NOT VALID validates the whole table under the lock'],
  [/\bSET\s+NOT\s+NULL\b/i, 'SET NOT NULL scans the whole table under ACCESS EXCLUSIVE'],
  [/\bADD\s+(?:COLUMN\s+)?\w+[^;,]*\bDEFAULT\s+(?:now\(\)|random\(\)|gen_random_uuid\(\)|clock_timestamp\(\)|uuid_generate_v4\(\))/i, 'ADD COLUMN with a volatile default rewrites the table'],
  [/\b(?:UPDATE\s+[\w.]+\s+SET\b|DELETE\s+FROM\s+[\w.]+)(?![^;]*\bWHERE\b)[^;]*;/i, 'an UPDATE/DELETE with no WHERE is a whole-table backfill inside the migration (batch it)']
];
const REVIEWED = /^--\s*migration-lint:\s*reviewed\s+—\s+(.{20,})$/m;

const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.sql') && f > BASELINE).sort();
const fails = [];
for (const f of files) {
  const raw = fs.readFileSync(path.join(DIR, f), 'utf8');
  if (REVIEWED.test(raw)) continue;
  const sql = raw.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [re, why] of RULES) if (re.test(sql)) fails.push(`${f}: ${why}`);
}
if (fails.length) {
  console.log(`FAIL migration-lint — ${fails.length} long-hold pattern(s) (docs/runbooks/migrations.md; a reviewed exception needs "-- migration-lint: reviewed — <reason>"):`);
  for (const x of fails) console.log(`  ${x}`);
  process.exit(1);
}
console.log(`PASS migration-lint — ${files.length} migration(s) after ${BASELINE} checked; no long-hold pattern`);
