import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { summarise } from '../../scripts/audit/summary.mjs';

/**
 * L156 — worklist #55 (A2-12/13). A skipped audit is not a passed one, and the count must come from the audit list, so
 * nobody writes a count from memory. L148 reported "23 of 23" when the log said 22: the line now prints itself.
 */
const R = (...s: string[]) => s.map((x, i) => [`a${i}`, x] as [string, string]);

describe('the audit summary', () => {
  it('counts from the full list', () => {
    expect(summarise(R('PASS', 'PASS', 'PASS'), {}).line).toBe('3 of 3 audits PASS');
    expect(summarise(R('PASS', 'FAIL', 'SKIP'), {}).line).toBe('1 of 3 audits PASS, 1 FAIL, 1 SKIP');
  });
  it('a failure always fails', () => {
    expect(summarise(R('PASS', 'FAIL'), {}).exit).toBe(1);
    expect(summarise(R('PASS', 'FAIL'), { strict: true }).exit).toBe(1);
  });
  it('a skip fails under strict', () => { expect(summarise(R('PASS', 'SKIP'), { strict: true }).exit).toBe(1); });
  it('a skip does not fail a plain local run, and is still named as not run', () => {
    const s = summarise(R('PASS', 'SKIP'), {});
    expect(s.exit).toBe(0);
    expect(s.line).toContain('1 of 2');
    expect(s.line).toContain('1 SKIP');
  });
  it('all passing is exit 0 under strict', () => { expect(summarise(R('PASS', 'PASS'), { strict: true }).exit).toBe(0); });
  it('an empty list is never a pass', () => {
    expect(summarise([], { strict: true }).exit).toBe(1);
    expect(summarise([], {}).exit).toBe(1);
  });
});

describe('it is wired in', () => {
  const run = fs.readFileSync('scripts/audit/run-all.mjs', 'utf8');
  const regress = fs.readFileSync('scripts/dev/regress.sh', 'utf8');
  it('run-all is strict under CI or --strict, and prints the line', () => {
    expect(run).toMatch(/process\.env\.CI/);
    expect(run).toMatch(/--strict/);
    expect(run).toMatch(/summarise\(/);
    expect(run).toMatch(/process\.exit\(exit\)/);
  });
  it('the regression runs strict and shows the printed line, not its own count', () => {
    expect(regress).toMatch(/run-all\.mjs --strict/);
    expect(regress).toMatch(/audits PASS/);
    expect(regress).not.toMatch(/grep -cE '\^PASS/);
    expect(regress).toMatch(/\[ \$a -eq 0 \]/);
  });
  it('a skipped browser test is not green, and not green exits non-zero', () => {
    expect(regress).toMatch(/node scripts\/audit\/e2e-skips\.mjs/);
    expect(regress).toMatch(/\[ \$s -eq 0 \]/);
    expect(regress).toMatch(/REGRESSION NOT GREEN"; exit 1/);
  });
});

describe('the regression measures this code', () => {
  const regress = fs.readFileSync('scripts/dev/regress.sh', 'utf8');
  it('builds before the audits, so bundle-budget never measures a leftover build', () => {
    const build = regress.indexOf('npm run build');
    expect(build).toBeGreaterThan(-1);
    expect(build).toBeLessThan(regress.indexOf('run-all.mjs --strict'));
  });
  it('does not build again for the browser tests', () => { expect(regress).toMatch(/NOBUILD=1 [^\n]*e2e\.sh/); });
});
