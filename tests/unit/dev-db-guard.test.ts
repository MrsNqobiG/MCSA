import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';

/**
 * L141 — demo safety (operator, 8 Nov: "never touch the demo database"). scripts/dev/env.sh is sourced by every
 * test helper, and its reset_db drops whatever DB names. These run the real file through a real shell, so a
 * helper can never be pointed at a database that is not plainly a test one.
 *
 * THIS TEST MUST BE SAFE WITH THE GUARD MISSING (its own RED state, and every mutation check): an earlier draft
 * called the real reset_db and would have dropped the database it was protecting; the tool's safety check stopped
 * it before it ran. So the refusal cases never call reset_db, and the one case that does replaces every command
 * reset_db runs (node, npm, rm) with a shell function, so no connection can be made whatever env.sh says.
 */
const STUBS = 'node() { echo STUB_CALLED; }; npm() { echo STUB_CALLED; }; rm() { echo STUB_CALLED; };';
const source = (db: string | undefined, then = 'echo "$PG_URL_OWNER"') => {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env.DB;
  if (db !== undefined) env.DB = db;
  return spawnSync('sh', ['-c', `. scripts/dev/env.sh; ${then}`], { env, encoding: 'utf8' });
};

describe('the test helpers refuse any database that is not plainly a test one', () => {
  for (const name of ['mcsa', 'mcsa_demo', 'postgres', 'demo', 'production', 'mcsa_prod']) {
    it(`refuses ${name} as soon as env.sh is sourced`, () => {
      const r = source(name, 'echo REACHED');
      expect(r.status).not.toBe(0);
      expect(r.stdout).not.toContain('REACHED');
      expect(r.stderr).toContain('REFUSED');
    });
  }

  it('with no DB set it uses a test database, never mcsa', () => {
    const r = source(undefined);
    expect(r.status).toBe(0);
    expect(r.stdout.trim()).toMatch(/\/mcsa_test$/);
  });

  it('accepts a named test database', () => {
    const r = source('mcsa_v2_test');
    expect(r.status).toBe(0);
    expect(r.stdout.trim()).toMatch(/\/mcsa_v2_test$/);
  });

  it('reset_db re-checks, so changing DB after sourcing cannot get past the guard (commands stubbed: no connection is possible)', () => {
    const r = source('mcsa_v2_test', `${STUBS} DB=mcsa_demo; reset_db; echo "exit $?"`);
    expect(r.stderr).toContain('REFUSED');
    expect(r.stdout).toContain('exit 1');
    expect(r.stdout).not.toContain('STUB_CALLED');
  });
});
