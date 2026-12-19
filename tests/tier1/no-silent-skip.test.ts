// Corrector B (gemini/crisis-fix-tests, 19 Dec 2026): a Tier-1 suite that SKIPS must never look like a pass in CI.
// 66 of the 73 Tier-1 files run `describe.skipIf(!HAVE_DB …)`, where HAVE_DB is "these env vars are set". Vitest exits 0
// on skips, and nothing read its skip count: with PG_URL_AUDIT unset, crisis-spine + alert-outbox reported
// "2 skipped, exit 0" (proof in review/corrections-crisis-tests.md). The e2e side has scripts/audit/e2e-skips.mjs; the
// Tier-1 side had nothing. In CI (CI=true, as GitHub Actions sets it) every precondition any Tier-1 file skips on must
// hold, and every database URL must answer — so no Tier-1 suite can skip there. On a laptop with no database the
// suites still skip loudly, as before, and this file says so.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import pg from 'pg';

const DIR = 'tests/tier1';
const FILES = fs.readdirSync(DIR).filter((f) => f.endsWith('.test.ts') && f !== 'no-silent-skip.test.ts').map((f) => `${DIR}/${f}`);
const IN_CI = process.env.CI === 'true';

/** Env vars any Tier-1 file's skip condition depends on: `const HAVE_* = …` lines and `skipIf(…)` arguments. */
function skipPreconditions() {
  const vars = new Set<string>();
  const unknown: string[] = [];
  for (const f of FILES) {
    const src = fs.readFileSync(f, 'utf8');
    for (const line of src.split('\n')) {
      if (/^\s*const HAVE_\w+\s*=/.test(line)) for (const m of line.matchAll(/process\.env\.([A-Z0-9_]+)/g)) vars.add(m[1]);
    }
    for (const m of src.matchAll(/\.skipIf\(([^)]*)\)/g)) {
      const cond = m[1];
      for (const e of cond.matchAll(/process\.env\.([A-Z0-9_]+)/g)) vars.add(e[1]);
      // a condition we cannot read is a skip we cannot guard: only !HAVE_* and !process.env.X are understood
      const rest = cond.replace(/!?\s*HAVE_\w+/g, '').replace(/!?\s*process\.env\.[A-Z0-9_]+/g, '').replace(/[\s|&()]/g, '');
      if (rest) unknown.push(`${f}: skipIf(${cond})`);
    }
  }
  return { vars: [...vars].sort(), unknown };
}

describe('Tier 1 never skips silently in CI', () => {
  const { vars, unknown } = skipPreconditions();

  it('every Tier-1 skip condition is one this guard understands', () => {
    expect(vars.length, 'the scan found the skip preconditions').toBeGreaterThan(3);
    expect(unknown).toEqual([]);
  });

  it('in CI every skip precondition holds (so no Tier-1 suite can skip there)', () => {
    if (!IN_CI) {
      console.error(`TIER-1 skip guard: not in CI — suites missing any of ${vars.join(', ')} skip LOUDLY on this machine; CI may not.`);
      return;
    }
    const missing = vars.filter((v) => !process.env[v]);
    expect(missing, 'CI is missing env that Tier-1 suites skip without').toEqual([]);
    expect(process.env.CLINICAL_FIELD_KEY ?? '', 'HAVE_KEY needs a 64-hex CLINICAL_FIELD_KEY').toMatch(/^[0-9a-f]{64}$/i);
  });

  it('in CI every database URL the suites need actually answers (a set but dead URL fails later, not as a skip)', async () => {
    if (!IN_CI) return;
    const urls = vars.filter((v) => v.startsWith('PG_URL_'));
    const dead: string[] = [];
    for (const v of urls) {
      const c = new pg.Client({ connectionString: process.env[v], connectionTimeoutMillis: 5000 });
      try { await c.connect(); await c.query('SELECT 1'); } catch { dead.push(v); } finally { await c.end().catch(() => {}); }
    }
    expect(dead).toEqual([]);
  });
});
