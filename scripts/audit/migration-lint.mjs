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
 *                        …), a serial type, GENERATED … STORED or an identity column (a rewrite). now() is STABLE, not
 *                        volatile: PostgreSQL 11+ adds it without a rewrite, so it is allowed.
 *   whole-table-write    an UPDATE / DELETE with no WHERE at its top level (a WHERE inside a subquery does not count)
 *   heavy-lock           TRUNCATE, LOCK, VACUUM, CLUSTER, REINDEX
 *   txn-control          BEGIN / COMMIT / ROLLBACK / END / SAVEPOINT at the top level (the runner refuses these too)
 * The SQL is scanned, not regex-matched whole: comments are removed, quoted strings and $$ bodies are not read as SQL
 * (so a DO block's contents are NOT checked), and parentheses are tracked so clauses split at the top level.
 * Files in migration-lint.baseline.json (those that existed when this was written) are not linted.
 * A reviewed exception covers ONE statement and the named rules only, as a `--` line directly above it:
 *   -- migration-lint: reviewed[index,set-not-null] — <reason, ≥20 chars>
 * Static: it catches what it scans for (`WHERE true` still passes as a WHERE), not every long hold.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const DIR = process.env.MIGRATION_LINT_DIR || path.join(ROOT, 'db', 'migrations');
const BASELINE = new Set(JSON.parse(fs.readFileSync(new URL('./migration-lint.baseline.json', import.meta.url), 'utf8')).files);

/** Split SQL into statements: [{ lead: leading `--` lines, code: the statement with comments removed }]. */
function statements(text) {
  const out = [];
  let code = '';
  let lead = [];
  let atStart = true;
  for (let i = 0; i < text.length;) {
    const c = text[i];
    const n = text[i + 1];
    if (c === '-' && n === '-') {
      const e = text.indexOf('\n', i);
      const end = e < 0 ? text.length : e;
      if (atStart) lead.push(text.slice(i, end).trim());
      i = end;
      continue;
    }
    if (c === '/' && n === '*') { const e = text.indexOf('*/', i + 2); i = e < 0 ? text.length : e + 2; code += ' '; continue; }
    if (c === "'" || c === '"') {
      let j = i + 1;
      while (j < text.length) { if (text[j] === c) { if (text[j + 1] === c) { j += 2; continue; } break; } j++; }
      code += text.slice(i, j + 1); i = j + 1; atStart = false; continue;
    }
    if (c === '$') {
      const m = /^\$(?:[A-Za-z_]\w*)?\$/.exec(text.slice(i, i + 64));
      if (m) {
        const e = text.indexOf(m[0], i + m[0].length);
        const end = e < 0 ? text.length : e + m[0].length;
        code += text.slice(i, end); i = end; atStart = false; continue;
      }
    }
    if (c === ';') { if (code.trim()) out.push({ lead, code: code.trim() }); code = ''; lead = []; atStart = true; i++; continue; }
    if (!/\s/.test(c)) atStart = false;
    code += c; i++;
  }
  if (code.trim()) out.push({ lead, code: code.trim() });
  return out;
}

/** Same length as `code`: string literals and $$ bodies blanked; with `parens`, everything inside (…) blanked too. */
function blank(code, parens) {
  let o = '';
  let depth = 0;
  for (let i = 0; i < code.length;) {
    const c = code[i];
    if (c === "'" || (c === '$' && /^\$(?:[A-Za-z_]\w*)?\$/.test(code.slice(i, i + 64)))) {
      let end;
      if (c === "'") { let j = i + 1; while (j < code.length) { if (code[j] === "'") { if (code[j + 1] === "'") { j += 2; continue; } break; } j++; } end = Math.min(j + 1, code.length); }
      else { const tag = /^\$(?:[A-Za-z_]\w*)?\$/.exec(code.slice(i, i + 64))[0]; const e = code.indexOf(tag, i + tag.length); end = e < 0 ? code.length : e + tag.length; }
      o += ' '.repeat(end - i); i = end; continue;
    }
    if (c === '"') { const e = code.indexOf('"', i + 1); const end = e < 0 ? code.length : e + 1; o += depth && parens ? ' '.repeat(end - i) : code.slice(i, end); i = end; continue; }
    if (c === '(') { depth++; o += parens && depth > 1 ? ' ' : '('; i++; continue; }
    if (c === ')') { o += parens && depth > 1 ? ' ' : ')'; depth = Math.max(0, depth - 1); i++; continue; }
    o += parens && depth ? ' ' : c; i++;
  }
  return o;
}

const ID = '(?:"[^"]+"|\\w+)';
const VOLATILE = /\bDEFAULT\b[\s(]*(?:\w+\.)?(?:random|gen_random_uuid|clock_timestamp|uuid_generate_v4|uuid_generate_v1|nextval|timeofday|txid_current|statement_timestamp)\s*\(/i;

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
  if (/^\s*(?:WITH\b[\s\S]*?\s)?(?:UPDATE|DELETE)\b/i.test(flat) && !/\bWHERE\b/i.test(flat)) hits.add('whole-table-write');
  if (/^\s*(?:TRUNCATE|LOCK|VACUUM|CLUSTER|REINDEX)\b/i.test(flat)) hits.add('heavy-lock');
  if (/^\s*(?:BEGIN|COMMIT|ROLLBACK|END|ABORT|SAVEPOINT|RELEASE|START\s+TRANSACTION)\b/i.test(flat)) hits.add('txn-control');
  return hits;
}

const RULES = ['type-change', 'index', 'constraint-validate', 'constraint-index', 'set-not-null', 'rewrite-default', 'whole-table-write', 'heavy-lock', 'txn-control'];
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
