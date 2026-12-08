import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { isUrgent, URGENT } from '../../src/lib/server/urgent.js';

/** L402 gate 8 (#18; operator 8 Dec "Alert, then closable"): one rule for "urgent", and every place that needs it uses it. */
describe('urgent = Tier 1 or not yet assessed', () => {
  it('in JS', () => {
    expect([isUrgent(1), isUrgent(null), isUrgent(undefined), isUrgent(2), isUrgent(3), isUrgent(0)]).toEqual([true, true, true, false, false, false]);
  });
  it('in SQL: one unqualified text, which is safe only while crisis_tickets is the one table with a severity_tier column', () => {
    expect(URGENT()).toBe('(severity_tier IS NULL OR severity_tier = 1)');
    const dir = 'db/migrations';
    const adds = readdirSync(dir).filter((f) => f.endsWith('.sql')).flatMap((f) => readFileSync(`${dir}/${f}`, 'utf8').split('\n')
      .filter((l) => /\bseverity_tier\b\s+(int|integer|smallint|bigint|numeric|text)/i.test(l)).map((l) => `${f}: ${l.trim()}`));
    expect(adds, 'a second severity_tier column would make URGENT() ambiguous: qualify it first').toHaveLength(1);
    expect(adds[0]).toMatch(/^0004_clinical_crisis\.sql:/);
  });
  it('no routing query tests "Tier 1" alone any more; the dependency-free monitor carries the same text', () => {
    for (const f of ['src/lib/server/triage.ts', 'src/lib/server/alert-outbox.ts', 'src/lib/server/monitor-core.js']) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/severity_tier = 1(?! THEN)(?!\))/);
      expect(src, f).not.toMatch(/severity_tier IS DISTINCT FROM 1|severity_tier === 1/);
    }
    expect(readFileSync('src/lib/server/monitor-core.js', 'utf8')).toContain(URGENT());
  });
});
