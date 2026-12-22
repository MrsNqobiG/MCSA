// The parallel mutation worker (tools/mutation-worker.mjs) must refuse a database that is not a test one, and bad
// arguments, before it touches anything: it copies and drops databases by name.
import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';

const run = (...a: string[]) => spawnSync('node', ['tools/mutation-worker.mjs', ...a], { encoding: 'utf8' });

describe('mutation-worker', () => {
  it('refuses a database whose name does not say test', () => {
    const r = run('mcsa_demo', '3', 'tests/unit/x.test.ts');
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/refused/);
  });
  it('refuses fewer than two slots and a run with no test files', () => {
    expect(run('mcsa_test', '1', 'tests/unit/x.test.ts').status).toBe(2);
    expect(run('mcsa_test', '3').status).toBe(2);
  });
});
