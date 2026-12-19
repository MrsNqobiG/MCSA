// CI tester (gemini/ci-tests, 19 Dec 2026): store-isolation and db-grants attacked with seeded cross-store reads,
// in a THROWAWAY database (mcsa_gates_<pid>) so no seeded grant can leak into the shared test database. Roles are
// cluster-wide, so no seed here changes a role or a membership; only per-database objects and grants.
// Findings: review/findings-ci.md. A failing test is a finding: fix the gate, never this test.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import pg from 'pg';

const root = path.resolve(__dirname, '..', '..');
const HAVE_DB = Boolean(process.env.PG_URL_OWNER);
const DB = `mcsa_gates_${process.pid}`;
const VARS = ['OWNER', 'OPERATIONAL', 'CLINICAL', 'ANALYTICS', 'AUDIT', 'CHANNEL', 'MONITOR'];

function envFor(db: string) {
  const env: Record<string, string> = { ...(process.env as Record<string, string>) };
  for (const v of VARS) {
    const u = process.env[`PG_URL_${v}`];
    if (!u) continue;
    const url = new URL(u);
    url.pathname = `/${db}`;
    env[`PG_URL_${v}`] = url.toString();
  }
  return env;
}
const node = (script: string, env: Record<string, string>) => {
  const r = spawnSync(process.execPath, [path.join(root, script)], { cwd: root, env, encoding: 'utf8' });
  return { status: r.status, out: (r.stdout ?? '') + (r.stderr ?? '') };
};

// Corrector B (gemini/ci-fix-tests): without PG_URL_OWNER the block below skips, and vitest reports a skipped file green.
// That is fine on a laptop with no database; under CI it would mean the store-isolation attacks never ran. Fail it there.
describe('the database attacks ran', () => {
  it('under CI a missing database is a failure, not a skip', () => {
    if (process.env.CI) expect(HAVE_DB, 'CI=true but PG_URL_OWNER is unset: the store attacks below did not run').toBe(true);
  });
});

describe.skipIf(!HAVE_DB)('store-isolation + db-grants — seeded cross-store reads', () => {
  const env = envFor(DB);
  let owner: pg.Client;
  // db-grants rewrites docs/audit/U4-db-grants.md; it runs here against the throwaway database, so keep the committed copy
  const reportPath = path.join(root, 'docs', 'audit', 'U4-db-grants.md');
  let report = '';
  const both = () => ({ si: node('scripts/audit/store-isolation.mjs', env), dg: node('scripts/audit/db-grants.mjs', env) });

  beforeAll(async () => {
    const fs = await import('node:fs');
    report = fs.existsSync(reportPath) ? fs.readFileSync(reportPath, 'utf8') : '';
    const admin = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await admin.connect();
    await admin.query(`DROP DATABASE IF EXISTS ${DB}`);
    await admin.query(`CREATE DATABASE ${DB}`);
    await admin.end();
    for (const s of ['tools/migrate.mjs', 'tools/provision-db.mjs']) {
      const r = node(s, env);
      expect(r.status, r.out).toBe(0);
    }
    owner = new pg.Client({ connectionString: env.PG_URL_OWNER });
    await owner.connect();
  }, 180_000);

  afterAll(async () => {
    await owner?.end();
    const admin = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await admin.connect();
    await admin.query(`DROP DATABASE IF EXISTS ${DB} WITH (FORCE)`);
    await admin.end();
    const fs = await import('node:fs');
    if (report) fs.writeFileSync(reportPath, report);
  }, 60_000);

  it('CONTROL: both pass on the freshly provisioned database', () => {
    const { si, dg } = both();
    expect(si.status, si.out).toBe(0);
    expect(dg.status, dg.out).toBe(0);
  }, 120_000);

  it('CONTROL: a direct GRANT of operational.posts to the clinical login is caught (db-grants)', async () => {
    await owner.query('GRANT USAGE ON SCHEMA operational TO mcsa_cl; GRANT SELECT ON operational.posts TO mcsa_cl');
    try {
      const { dg } = both();
      expect(dg.status, dg.out).toBe(1);
    } finally {
      await owner.query('REVOKE SELECT ON operational.posts FROM mcsa_cl; REVOKE USAGE ON SCHEMA operational FROM mcsa_cl');
    }
  }, 120_000);

  it('store-isolation itself catches a direct cross-store GRANT on a table other than its one probe table', async () => {
    await owner.query('GRANT USAGE ON SCHEMA operational TO mcsa_cl; GRANT SELECT ON operational.posts TO mcsa_cl');
    try {
      const { si } = both();
      expect(si.status, si.out).toBe(1);
    } finally {
      await owner.query('REVOKE SELECT ON operational.posts FROM mcsa_cl; REVOKE USAGE ON SCHEMA operational FROM mcsa_cl');
    }
  }, 120_000);

  it('a view in the clinical schema that reads operational.accounts is caught (the clinical login reads identity through it)', async () => {
    await owner.query('CREATE VIEW clinical.zz_handles AS SELECT handle FROM operational.accounts; GRANT SELECT ON clinical.zz_handles TO mcsa_cl');
    try {
      // the breach is real: the clinical credential reads operational identity
      const cl = new pg.Client({ connectionString: env.PG_URL_CLINICAL });
      await cl.connect();
      await expect(cl.query('SELECT handle FROM clinical.zz_handles LIMIT 1')).resolves.toBeDefined();
      await cl.end();
      const { si, dg } = both();
      expect(si.status === 1 || dg.status === 1, `store-isolation:\n${si.out}\ndb-grants:\n${dg.out}`).toBe(true);
    } finally {
      await owner.query('DROP VIEW clinical.zz_handles');
    }
  }, 120_000);

  it('CONTROL: a SECURITY DEFINER function crossing stores is caught (db-grants)', async () => {
    await owner.query(`CREATE FUNCTION clinical.zz_handles() RETURNS SETOF text LANGUAGE sql SECURITY DEFINER AS 'SELECT handle FROM operational.accounts';
                       REVOKE ALL ON FUNCTION clinical.zz_handles() FROM PUBLIC; GRANT EXECUTE ON FUNCTION clinical.zz_handles() TO mcsa_cl`);
    try {
      const { dg } = both();
      expect(dg.status, dg.out).toBe(1);
    } finally {
      await owner.query('DROP FUNCTION clinical.zz_handles()');
    }
  }, 120_000);
});
