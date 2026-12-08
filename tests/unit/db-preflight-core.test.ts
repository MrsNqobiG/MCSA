import { describe, it, expect } from 'vitest';
import { decide, explain } from '../../tools/db-preflight-core.mjs';

/** L930b: the preflight's decisions as a table, no database. */
const ok = { v: 160004, canCreateRoles: true, ssl: true };
describe('db-preflight decide (L930b)', () => {
  it.each([
    ['16.4, roles, TLS', ok, false, []],
    ['15.9 stops', { ...ok, v: 150009 }, false, ['PostgreSQL 16']],
    ['16.0 passes', { ...ok, v: 160000 }, false, []],
    ['no CREATEROLE stops', { ...ok, canCreateRoles: false }, false, ['cannot create roles']],
    ['no TLS stops', { ...ok, ssl: false }, false, ['not encrypted']],
    ['no TLS with the allow flag passes', { ...ok, ssl: false }, true, []],
    ['a missing version stops', { ...ok, v: Number.NaN }, false, ['PostgreSQL 16']],
  ])('%s', (_n, facts, allowPlaintext, expected) => {
    const r = decide(facts, { allowPlaintext });
    expect(r).toHaveLength(expected.length);
    expected.forEach((e, i) => expect(r[i]).toContain(e));
  });
  it('explain prints a code or a fixed text, never the error message', () => {
    const e = Object.assign(new Error('password authentication failed for user "someone"'), { code: '28P01' });
    expect(explain(e)).toBe("could not check: the database refused the owner's login (28P01)");
    expect(explain(new Error('The server does not support SSL connections'))).toContain('refused an encrypted connection');
    expect(explain(Object.assign(new Error('connect ECONNREFUSED 10.0.0.5:5432'), { code: 'ECONNREFUSED' }))).toBe('could not check: connection failed (ECONNREFUSED)');
    expect(explain('weird')).toBe('could not check: connection failed (no code)');
  });
});
