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
    ['ALTER TABLE operational.member ALTER COLUMN handle TYPE varchar(80);', 'column type change'],
    ['ALTER TABLE operational.member ALTER COLUMN handle SET DATA TYPE text;', 'column type change'],
    ['CREATE INDEX member_handle_ix ON operational.member (handle);', 'CREATE INDEX'],
    ['CREATE UNIQUE INDEX member_handle_ux ON operational.member (handle);', 'CREATE INDEX'],
    ['ALTER TABLE clinical.ticket ADD CONSTRAINT t_fk FOREIGN KEY (m) REFERENCES operational.member (id);', 'NOT VALID'],
    ['ALTER TABLE clinical.ticket ADD CHECK (tier > 0);', 'NOT VALID'],
    ['ALTER TABLE clinical.ticket ALTER COLUMN tier SET NOT NULL;', 'SET NOT NULL'],
    ['ALTER TABLE clinical.ticket ADD COLUMN seen_at timestamptz DEFAULT now();', 'volatile default'],
    ['UPDATE clinical.ticket SET tier = 2;', 'no WHERE'],
    ['DELETE FROM operational.session;', 'no WHERE']
  ];
  for (const [sql, why] of bad) {
    it(`fails: ${sql}`, () => {
      const r = one(sql);
      expect(r.code, r.out).toBe(1);
      expect(r.out).toContain(why);
    });
  }

  it('passes the safe forms (CONCURRENTLY, NOT VALID then VALIDATE, constant default, a WHERE on the backfill)', () => {
    const r = one([
      'CREATE INDEX CONCURRENTLY member_handle_ix ON operational.member (handle);',
      'ALTER TABLE clinical.ticket ADD CONSTRAINT t_fk FOREIGN KEY (m) REFERENCES operational.member (id) NOT VALID;',
      'ALTER TABLE clinical.ticket VALIDATE CONSTRAINT t_fk;',
      'ALTER TABLE clinical.ticket ADD COLUMN note_kind text DEFAULT \'none\';',
      'UPDATE clinical.ticket SET tier = 2 WHERE id IN (SELECT id FROM clinical.ticket WHERE tier IS NULL LIMIT 1000);',
      '-- CREATE INDEX in a comment is not SQL'
    ].join('\n'));
    expect(r.code, r.out).toBe(0);
    expect(r.out).toContain('PASS migration-lint — 1 migration(s)');
  });

  it('a reviewed exception passes only with a reason of 20 characters or more', () => {
    expect(one('-- migration-lint: reviewed — too short\nCREATE INDEX i ON t (c);').code).toBe(1);
    expect(one('-- migration-lint: reviewed — new empty table, created in this same file\nCREATE INDEX i ON t (c);').code).toBe(0);
  });

  it('files up to the baseline (0045) are not read: they ran on empty or tiny tables', () => {
    fs.writeFileSync(path.join(dir, '0045_grootman.sql'), 'CREATE INDEX i ON t (c);');
    const r = lint();
    expect(r.code, r.out).toBe(0);
    expect(r.out).toContain('0 migration(s)');
  });

  it('the real migrations pass', () => {
    const r = (() => { try { return execFileSync(process.execPath, ['scripts/audit/migration-lint.mjs'], { encoding: 'utf8' }); } catch (e) { return (e as { stdout: string }).stdout; } })();
    expect(r).toMatch(/^PASS migration-lint/);
  });
});
