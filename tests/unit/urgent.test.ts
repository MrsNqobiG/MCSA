import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { isUrgent, URGENT } from '../../src/lib/server/urgent.js';

/** L402 gate 8 (#18; operator 8 Dec "Alert, then closable"): one rule for "urgent", and every place that needs it uses it. */
describe('urgent = Tier 1 or not yet assessed', () => {
  it('in JS', () => {
    expect([isUrgent(1), isUrgent(null), isUrgent(undefined), isUrgent(2), isUrgent(3), isUrgent(0)]).toEqual([true, true, true, false, false, false]);
  });
  it('in SQL, with and without an alias', () => {
    expect(URGENT()).toBe('(severity_tier IS NULL OR severity_tier = 1)');
    expect(URGENT('t.')).toBe('(t.severity_tier IS NULL OR t.severity_tier = 1)');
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
