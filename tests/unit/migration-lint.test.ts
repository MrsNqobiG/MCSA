import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * L924b — scripts/audit/migration-lint.mjs, against fixture migrations: each long-hold pattern, alone, fails the audit;
 * the safe forms pass; a reviewed exception passes only with a real reason; files up to the baseline are not read.
 */
let dir: string;
const lint = () => {
  try {
    return { code: 0, out: execFileSync(process.execPath, ['scripts/audit/migration-lint.mjs'], { env: { ...process.env, MIGRATION_LINT_DIR: dir }, encoding: 'utf8' }) };
  } catch (e) {
    const err = e as { status: number; stdout: string };
    return { code: err.status, out: err.stdout };
  }
};
const one = (sql: string) => { fs.writeFileSync(path.join(dir, '0900_x.sql'), sql); return lint(); };

describe('migration-lint (L924b)', () => {
  beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'miglint-')); });
  afterEach(() => { fs.rmSync(dir, { recursive: true, force: true }); });

  const bad: [string, string][] = [
    ['ALTER TABLE operational.member ALTER COLUMN handle TYPE varchar(80);', 'type-change'],
    ['ALTER TABLE operational.member ALTER COLUMN handle SET DATA TYPE text;', 'type-change'],
    ['ALTER TABLE operational.member ALTER handle TYPE text;', 'type-change'],
    ['ALTER TABLE operational.member ALTER COLUMN "Handle" TYPE text;', 'type-change'],
    ['CREATE INDEX member_handle_ix ON operational.member (handle);', 'index'],
    ['CREATE UNIQUE INDEX member_handle_ux ON operational.member (handle);', 'index'],
    ['CREATE INDEX CONCURRENTLY member_handle_ix ON operational.member (handle);', 'index'],
    ['ALTER TABLE clinical.ticket ADD CONSTRAINT t_fk FOREIGN KEY (m) REFERENCES operational.member (id);', 'constraint-validate'],
    ['ALTER TABLE clinical.ticket ADD CHECK (tier > 0);', 'constraint-validate'],
    ['ALTER TABLE clinical.ticket ADD CONSTRAINT a CHECK (tier > 0), ADD CONSTRAINT b CHECK (tier < 4) NOT VALID;', 'constraint-validate'],
    ['ALTER TABLE clinical.ticket ADD CONSTRAINT "Odd Name" CHECK (tier > 0);', 'constraint-validate'],
    ['ALTER TABLE clinical.ticket ADD CONSTRAINT u UNIQUE (ref);', 'constraint-index'],
    ['ALTER TABLE clinical.ticket ADD PRIMARY KEY (id);', 'constraint-index'],
    ['ALTER TABLE clinical.ticket ADD COLUMN ref text UNIQUE;', 'constraint-index'],
    ['ALTER TABLE clinical.ticket ALTER COLUMN tier SET NOT NULL;', 'set-not-null'],
    ['ALTER TABLE clinical.ticket ADD COLUMN k uuid DEFAULT gen_random_uuid();', 'rewrite-default'],
    ['ALTER TABLE clinical.ticket ADD COLUMN k uuid DEFAULT (public.gen_random_uuid());', 'rewrite-default'],
    ["ALTER TABLE clinical.ticket ADD COLUMN k bigint DEFAULT nextval('s');", 'rewrite-default'],
    ['ALTER TABLE clinical.ticket ADD COLUMN amt numeric(10,2) DEFAULT random();', 'rewrite-default'],
    ['ALTER TABLE clinical.ticket ADD COLUMN a int, ADD COLUMN b uuid DEFAULT gen_random_uuid();', 'rewrite-default'],
    ['ALTER TABLE clinical.ticket ADD COLUMN n bigserial;', 'rewrite-default'],
    ['ALTER TABLE clinical.ticket ADD COLUMN x int GENERATED ALWAYS AS (tier + 1) STORED;', 'rewrite-default'],
    ['ALTER TABLE clinical.ticket ADD COLUMN x int GENERATED ALWAYS AS IDENTITY;', 'rewrite-default'],
    ['UPDATE clinical.ticket SET tier = 2;', 'whole-table-write'],
    ['UPDATE clinical.crisis_tickets t SET tier = 2;', 'whole-table-write'],
    ['UPDATE ONLY clinical.ticket SET tier = 2;', 'whole-table-write'],
    ['UPDATE "clinical"."ticket" SET tier = 2;', 'whole-table-write'],
    ['UPDATE clinical.ticket SET tier = (SELECT tier FROM x WHERE x.id = 1);', 'whole-table-write'],
    ['WITH s AS (SELECT 1) DELETE FROM operational.session;', 'whole-table-write'],
    ['DELETE FROM operational.session', 'whole-table-write'],
    ['TRUNCATE operational.session;', 'heavy-lock'],
    ['LOCK TABLE clinical.ticket IN ACCESS EXCLUSIVE MODE;', 'heavy-lock'],
    ['CREATE TABLE t_x (id int);\nCOMMIT;', 'txn-control'],
    // L924d (re-gate): the forms a line-anchored regex missed
    ['CREATE TABLE t_x (id int); END;', 'txn-control'],
    ['CREATE TABLE t_x (id int);\nCOMMIT AND CHAIN;', 'txn-control'],
    ['/* note */ COMMIT', 'txn-control'],
    ["PREPARE TRANSACTION 'x';", 'txn-control'],
    ['SAVEPOINT s1;', 'txn-control'],
    ["SELECT E'it\\'s; not the end';\nCREATE INDEX i ON t (c);", 'index'],
    ['ALTER TABLE clinical.ticket ADD COLUMN k uuid DEFAULT coalesce(NULL, gen_random_uuid());', 'rewrite-default'],
    ["ALTER TABLE clinical.ticket ADD COLUMN k bytea DEFAULT gen_random_bytes(16);", 'rewrite-default'],
    // L924e (re-gate): $ continues an identifier (a$b$ opens no quote); block comments nest; BEGIN ATOMIC is refused
    ['CREATE TABLE a$b$ (id int); COMMIT;', 'txn-control'],
    ['CREATE TABLE t_x (x$y$ int);\nCREATE INDEX i ON t_x (x$y$);', 'index'],
    ['/* a /* nested */ still a comment */ COMMIT;', 'txn-control'],
    ['CREATE FUNCTION f() RETURNS int LANGUAGE sql BEGIN ATOMIC SELECT 1; END;', 'txn-control'],
    // L924f: lifting the runner's own bounds
    ['SET lock_timeout = 0;', 'bounds-reset'],
    ["SET LOCAL statement_timeout TO '0';", 'bounds-reset'],
    ['RESET idle_in_transaction_session_timeout;', 'bounds-reset'],
    ['RESET ALL;', 'bounds-reset'],
    ["SELECT set_config('lock_timeout', '0', false);", 'bounds-reset'],
    // L928c (gate): quoted name, E-string and dollar-quoted set_config, nested set_config, pg_settings, transaction_timeout
    ['SET "lock_timeout" = 0;', 'bounds-reset'],
    ["SELECT set_config(E'lock_timeout', '0', true);", 'bounds-reset'],
    ["SELECT pg_catalog.set_config($$statement_timeout$$, '0', true);", 'bounds-reset'],
    ["SELECT (SELECT set_config('lock_timeout', '0', true));", 'bounds-reset'],
    ["UPDATE pg_settings SET setting = '0' WHERE name = 'lock_timeout';", 'bounds-reset'],
    ['SET transaction_timeout = 0;', 'bounds-reset'],
    // L928d: quoted function and table names
    [`SELECT "set_config"('lock_timeout', '0', true);`, 'bounds-reset'],
    [`SELECT pg_catalog."set_config"('lock_timeout', '0', true);`, 'bounds-reset'],
    [`UPDATE "pg_settings" SET setting = '0' WHERE name = 'lock_timeout';`, 'bounds-reset'],
    ["UPDATE ONLY pg_settings SET setting = '0' WHERE name = 'lock_timeout';", 'bounds-reset'],
    // L928e: Unicode-escaped names
    [`SELECT U&"set\\005fconfig"('lock_timeout', '0', true);`, 'bounds-reset'],
    [`SET LOCAL U&"lock\\005ftimeout" = 0;`, 'bounds-reset']
  ];
  for (const [sql, rule] of bad) {
    it(`fails [${rule}]: ${sql}`, () => {
      const r = one(sql);
      expect(r.code, r.out).toBe(1);
      expect(r.out).toContain(`[${rule}]`);
    });
  }

  it('passes the safe forms (NOT VALID then VALIDATE, USING INDEX, constant/STABLE default, a top-level WHERE, a DO body)', () => {
    const r = one([
      'ALTER TABLE clinical.ticket ADD CONSTRAINT t_fk FOREIGN KEY (m) REFERENCES operational.member (id) NOT VALID;',
      'ALTER TABLE clinical.ticket VALIDATE CONSTRAINT t_fk;',
      'ALTER TABLE clinical.ticket ADD CONSTRAINT u UNIQUE USING INDEX ticket_ref_ux;',
      "ALTER TABLE clinical.ticket ADD COLUMN note_kind text DEFAULT 'random()';",
      'ALTER TABLE clinical.ticket ADD COLUMN seen_at timestamptz DEFAULT now();',
      'ALTER TABLE clinical.ticket ADD COLUMN amt numeric(10,2) DEFAULT 0;',
      'UPDATE clinical.ticket SET tier = 2 WHERE id IN (SELECT id FROM clinical.ticket WHERE tier IS NULL LIMIT 1000);',
      'UPDATE clinical.ticket t SET tier = w.tier FROM w WHERE t.id = w.id;',
      "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid WHERE c.relname = 'x' AND i.indisvalid) THEN RAISE EXCEPTION 'build it by hand'; END IF; END $$;",
      'CREATE TABLE t_new (id bigserial PRIMARY KEY, k uuid DEFAULT gen_random_uuid());',
      'WITH s AS (SELECT 1 AS id) INSERT INTO t_new (id) SELECT id FROM s ON CONFLICT (id) DO UPDATE SET k = EXCLUDED.k;',
      'CREATE FUNCTION f() RETURNS int LANGUAGE plpgsql AS $$\nBEGIN\n  RETURN 1;\nEND;\n$$;',
      'CREATE RULE r_x AS ON INSERT TO t_new DO ALSO (SELECT 1; DELETE FROM t_old);',
      '/* outer /* inner */ COMMIT; still the outer comment */',
      '-- CREATE INDEX in a comment is not SQL',
      '/* UPDATE x SET y = 1; */'
    ].join('\n'));
    expect(r.code, r.out).toBe(0);
    expect(r.out).toContain('PASS migration-lint — 1 migration(s) checked');
  });

  it('a reviewed exception covers one statement and the named rules only, with a real reason, from a -- line', () => {
    const marker = '-- migration-lint: reviewed[index] — t_y is created empty in this same file';
    expect(one(`CREATE TABLE t_y (id int);\n${marker}\nCREATE INDEX i ON t_y (id);`).code).toBe(0);
    expect(one('-- migration-lint: reviewed[index] — too short\nCREATE INDEX i ON t (c);').code, 'reason under 20').toBe(1);
    expect(one(`${marker}\nCREATE INDEX i ON t_y (id);\nCREATE INDEX j ON clinical.ticket (tier);`).code, 'the next statement is not covered').toBe(1);
    expect(one(`${marker.replace('[index]', '[set-not-null]')}\nCREATE INDEX i ON t (c);`).code, 'another rule is not covered').toBe(1);
    expect(one(`/*\n${marker}\n*/\nCREATE INDEX i ON t (c);`).code, 'a marker inside a block comment does not count').toBe(1);
    const unknown = one('-- migration-lint: reviewed[everything] — this names no rule at all, so it fails\nSELECT 1;');
    expect(unknown.code).toBe(1);
    expect(unknown.out).toContain('unknown rule "everything"');
    // L924d: transaction control is never excusable (the runner would refuse the file anyway)
    const txn = one('-- migration-lint: reviewed[txn-control] — I really do want a commit in here\nCOMMIT;');
    expect(txn.code).toBe(1);
    expect(txn.out).toContain('[txn-control]');
    // a failing exception case fails for the rule it names, not by accident
    const next = one(`${marker}\nCREATE INDEX i ON t_y (id);\nCREATE INDEX j ON clinical.ticket (tier);`);
    expect(next.out).toMatch(/\[index\] CREATE INDEX j/);
    expect(next.out).not.toMatch(/\[index\] CREATE INDEX i/);
  });

  it('only files named in the baseline list are skipped, not every name that sorts before the last one', () => {
    fs.writeFileSync(path.join(dir, '0045_grootman.sql'), 'CREATE INDEX i ON t (c);');
    expect(lint().code, 'a baselined name is not read').toBe(0);
    fs.writeFileSync(path.join(dir, '0045_add_x.sql'), 'CREATE INDEX i ON t (c);');
    const r = lint();
    expect(r.code, 'a new 0045_* from a parallel branch IS read').toBe(1);
    expect(r.out).toContain('0045_add_x.sql: [index]');
  });

  it('the real directory: every migration is either baselined or checked, and they pass', () => {
    const r = execFileSync(process.execPath, ['scripts/audit/migration-lint.mjs'], { encoding: 'utf8' });
    const n = fs.readdirSync('db/migrations').filter((f) => f.endsWith('.sql')).length;
    const m = /PASS migration-lint — (\d+) migration\(s\) checked; (\d+) baselined/.exec(r);
    expect(m, r).toBeTruthy();
    expect(Number(m![1]) + Number(m![2]), 'the lint read the real db/migrations').toBe(n);
    expect(Number(m![2])).toBe(42); // the list is frozen at 42: a file added to it to dodge the lint changes this
  });
});
