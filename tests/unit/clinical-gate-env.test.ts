import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * ST3 — the gate is wired into the REAL startup check (src/lib/server/env.ts), beside AGE_POLICY:
 * with the shipped (unsigned) rules, enforce mode refuses to start and demo mode starts and says so.
 */
const BASE = { AGE_POLICY: '18_PLUS', SESSION_SECRET: 'unit-test-session-secret-32-chars-min-x' };

async function freshEnv(extra: Record<string, string | undefined>) {
  vi.resetModules();
  vi.doMock('$app/env/private', () => ({ ...BASE, ...extra })); // L916: Kit 3's module (a namespace of names)
  return import('../../src/lib/server/env');
}

describe('clinical-rules gate at startup (ST3)', () => {
  beforeEach(() => vi.doUnmock('$app/env/private'));

  it('enforce mode refuses to start while the clinical rules are unsigned', async () => {
    const m = await freshEnv({ CLINICAL_RULES_MODE: 'enforce' });
    expect(() => m.env()).toThrow(/REFUSING TO START: clinical rules are not signed/);
  });

  it('demo mode starts, and reports the rules unsigned for the staff banner', async () => {
    const m = await freshEnv({ CLINICAL_RULES_MODE: 'demo' });
    expect(m.env().AGE_POLICY).toBe('18_PLUS');
    const r = m.clinicalRules();
    expect(r.mode).toBe('demo');
    expect(r.unsigned).toBe(true);
    expect(r.report.map((x) => x.state)).toEqual(['unsigned', 'unsigned', 'unsigned']);
  });

  it('an unknown mode is refused like any invalid environment', async () => {
    const m = await freshEnv({ CLINICAL_RULES_MODE: 'off' });
    expect(() => m.env()).toThrow(/REFUSING TO START: invalid environment/);
  });
});
