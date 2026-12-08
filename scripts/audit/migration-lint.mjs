#!/usr/bin/env node
/**
 * migration-lint — L924b/L924c: a migration that HOLDS a lock on a live table for long blocks the crisis path (tickets,
 * claims and sweeps on clinical.* / operational.* give up after their roles' 5 s lock_timeout, L925). The runner cuts
 * each file at MIGRATE_TXN_TIMEOUT (a watchdog); this audit catches the known long-hold patterns before they ship, so a
 * release does not fail on them at deploy time. Rule ids (used in a reviewed exception):
 *   type-change          ALTER [COLUMN] c [SET DATA] TYPE (a table rewrite)
 *   index                CREATE [UNIQUE] INDEX — plain (blocks writes for the build) or CONCURRENTLY (cannot run inside
 *                        the runner's transaction): build it by hand and record it (docs/runbooks/migrations.md)
 *   constraint-validate  ADD [CONSTRAINT x] FOREIGN KEY / CHECK without NOT VALID, checked per ALTER TABLE clause
 *   constraint-index     ADD [CONSTRAINT x] PRIMARY KEY / UNIQUE / EXCLUDE without USING INDEX, or ADD COLUMN … UNIQUE
 *   set-not-null         SET NOT NULL (a whole-table scan under ACCESS EXCLUSIVE)
 *   rewrite-default      ADD COLUMN with a volatile default (random(), gen_random_uuid(), clock_timestamp(), nextval(),
 *                        …, anywhere in the DEFAULT), a serial type, GENERATED … STORED or an identity column (a rewrite). now() is STABLE, not
 *                        volatile: PostgreSQL 11+ adds it without a rewrite, so it is allowed.
 *   whole-table-write    an UPDATE / DELETE with no WHERE at its top level (a WHERE inside a subquery does not count)
 *   heavy-lock           TRUNCATE, LOCK, VACUUM, CLUSTER, REINDEX
 *   txn-control          BEGIN / COMMIT / END / ROLLBACK / ABORT / SAVEPOINT / RELEASE / START or PREPARE TRANSACTION at
 *                        the top level; never excusable (the runner refuses these too, with the same scanner)
 *   bounds-reset         SET / RESET of lock_timeout, statement_timeout, idle_in_transaction_session_timeout,
 *                        transaction_timeout (quoted or not), RESET ALL, any set_config(), a pg_settings write
 *                        or set_config() of them (L924f); never excusable, refused by the runner too
 * The SQL is scanned (tools/sql-scan.mjs, shared with the runner): comments are removed, quoted strings (E'…' escapes too) and $$ bodies are not read as SQL
 * (so a DO block's contents are NOT checked), and parentheses are tracked so clauses split at the top level.
 * Files in migration-lint.baseline.json (those that existed when this was written) are not linted.
 * A reviewed exception covers ONE statement and the named rules only, as a `--` line directly above it:
 *   -- migration-lint: reviewed[index,set-not-null] — <reason, ≥20 chars>
 * Static: it catches what it scans for (`WHERE true` still passes as a WHERE), not every long hold.
 */
import fs from 'node:fs';
import path from 'node:path';
import { statements, blank, txnControl, boundsReset } from '../../tools/sql-scan.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const DIR = process.env.MIGRATION_LINT_DIR || path.join(ROOT, 'db', 'migrations');
const BASELINE = new Set(JSON.parse(fs.readFileSync(new URL('./migration-lint.baseline.json', import.meta.url), 'utf8')).files);

const ID = '(?:"[^"]+"|\\w+)';
// L924d: a volatile call ANYWHERE in the DEFAULT expression (not only first) forces the rewrite
const VOLATILE = /\bDEFAULT\b[\s\S]*\b(?:random|gen_random_uuid|gen_random_bytes|clock_timestamp|uuid_generate_v1|uuid_generate_v1mc|uuid_generate_v4|uuid_generate_v7|uuidv4|uuidv7|nextval|timeofday|txid_current|statement_timestamp|setseed)\s*\(/i;

/** The rule ids one statement breaks. */
function check(code) {
  const flat = blank(code, true);
  const strs = blank(code, false);
  const hits = new Set();
  const isAlter = /^\s*ALTER\s+TABLE\b/i.test(flat);
  if (isAlter && new RegExp(`\\bALTER\\s+(?:COLUMN\\s+)?${ID}\\s+(?:SET\\s+DATA\\s+)?TYPE\\b`, 'i').test(flat)) hits.add('type-change');
  if (/^\s*CREATE\s+(?:UNIQUE\s+)?INDEX\b/i.test(flat)) hits.add('index');
  if (isAlter) {
    // clauses split on top-level commas; `flat` keeps every offset, so each clause is sliced from `strs` the same way
    let from = 0;
    const clauses = [];
    for (let i = 0; i <= flat.length; i++) if (i === flat.length || flat[i] === ',') { clauses.push([flat.slice(from, i), strs.slice(from, i)]); from = i + 1; }
    for (const [f, s] of clauses) {
      if (new RegExp(`\\bADD\\s+(?:CONSTRAINT\\s+${ID}\\s+)?(?:FOREIGN\\s+KEY|CHECK)\\b`, 'i').test(f) && !/\bNOT\s+VALID\b/i.test(f)) hits.add('constraint-validate');
      if (new RegExp(`\\bADD\\s+(?:CONSTRAINT\\s+${ID}\\s+)?(?:PRIMARY\\s+KEY|UNIQUE|EXCLUDE)\\b`, 'i').test(f) && !/\bUSING\s+INDEX\b/i.test(f)) hits.add('constraint-index');
      const addCol = new RegExp(`\\bADD\\s+(?:COLUMN\\s+)?(?:IF\\s+NOT\\s+EXISTS\\s+)?(?!CONSTRAINT\\b|PRIMARY\\b|UNIQUE\\b|CHECK\\b|FOREIGN\\b|EXCLUDE\\b)${ID}`, 'i').test(f);
      if (addCol && /\b(?:UNIQUE|PRIMARY\s+KEY)\b/i.test(f)) hits.add('constraint-index');
      if (addCol && (VOLATILE.test(s) || /\b(?:small|big)?serial[248]?\b/i.test(f) || /\bGENERATED\b[\s\S]*\bSTORED\b/i.test(f) || /\bGENERATED\s+(?:ALWAYS|BY\s+DEFAULT)\s+AS\s+IDENTITY\b/i.test(f))) hits.add('rewrite-default');
    }
  }
  if (/\bSET\s+NOT\s+NULL\b/i.test(flat)) hits.add('set-not-null');
  // after an optional WITH list (its bodies blanked), the statement itself must BE an UPDATE/DELETE: an
  // INSERT … ON CONFLICT DO UPDATE is not a whole-table write
  const main = flat.replace(/^\s*WITH\s+(?:RECURSIVE\s+)?(?:(?:"[^"]+"|\w+)(?:\s*\([^)]*\))?\s+AS\s+(?:(?:NOT\s+)?MATERIALIZED\s+)?\(\s*\)\s*,?\s*)+/i, '');
  if (/^\s*(?:UPDATE|DELETE)\b/i.test(main) && !/\bWHERE\b/i.test(main)) hits.add('whole-table-write');
  if (/^\s*(?:TRUNCATE|LOCK|VACUUM|CLUSTER|REINDEX)\b/i.test(flat)) hits.add('heavy-lock');
  if (txnControl(code)) hits.add('txn-control'); // the runner refuses these too, from the same scanner
  if (boundsReset(code)) hits.add('bounds-reset'); // L924f: likewise refused by the runner
  return hits;
}

// txn-control and bounds-reset are NOT here: they cannot be excused (the runner would refuse the file anyway)
const RULES = ['type-change', 'index', 'constraint-validate', 'constraint-index', 'set-not-null', 'rewrite-default', 'whole-table-write', 'heavy-lock'];
const MARKER = /^--\s*migration-lint:\s*reviewed\[([a-z-]+(?:\s*,\s*[a-z-]+)*)\]\s+—\s+(.{20,})$/;

const all = fs.readdirSync(DIR).filter((f) => f.endsWith('.sql')).sort();
const files = all.filter((f) => !BASELINE.has(f));
const fails = [];
for (const f of files) {
  for (const { lead, code } of statements(fs.readFileSync(path.join(DIR, f), 'utf8'))) {
    const excused = new Set();
    for (const l of lead) {
      const m = MARKER.exec(l);
      if (!m) continue;
      for (const id of m[1].split(',').map((x) => x.trim())) {
        if (RULES.includes(id)) excused.add(id); else fails.push(`${f}: a reviewed exception names an unknown rule "${id}"`);
      }
    }
    for (const id of check(code)) if (!excused.has(id)) fails.push(`${f}: [${id}] ${code.replace(/\s+/g, ' ').slice(0, 90)}`);
  }
}
if (fails.length) {
  console.log(`FAIL migration-lint — ${fails.length} long-hold pattern(s) (docs/runbooks/migrations.md; a reviewed exception: "-- migration-lint: reviewed[<rule>] — <reason>" directly above the statement):`);
  for (const x of fails) console.log(`  ${x}`);
  process.exit(1);
}
console.log(`PASS migration-lint — ${files.length} migration(s) checked; ${all.length - files.length} baselined; no long-hold pattern`);
