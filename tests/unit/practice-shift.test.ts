import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import mod from '../../config/moderation.v0.json';
import practice from '../../config/practice-shift.v0.json';

/** MD-20 (L1155): practice never touches real work, and its suggestions point at real rules. */
describe('the practice shift', () => {
  it('imports nothing that can reach a store, a queue or the record', () => {
    const src = readFileSync('src/routes/moderate/practice/+page.server.ts', 'utf8');
    expect([...src.matchAll(/from '([^']+)'/g)].map((m) => m[1]).filter((m) => m.startsWith('$lib'))).toEqual(['$lib/server/authz']);
  });
  it('every item has a fair answer, a reason, and a rule exactly when it would be warned about or removed', () => {
    const picks = practice.choices.map((c) => c.id);
    for (const i of practice.items) {
      expect(i.fits.length, i.id).toBeGreaterThan(0); expect(i.fits.every((f) => picks.includes(f)), i.id).toBe(true); expect(i.why, i.id).toBeTruthy();
      expect(mod.rules.some((r) => r.id === i.rule), i.id).toBe(i.fits.some((f) => f === 'warn' || f === 'remove'));
      expect(i.handle, i.id).toMatch(/^Practice man \d$/);
    }
    expect(practice.items.filter((i) => 'clinician' in i).every((i) => i.fits.join() === 'keep')).toBe(true); // a man who is struggling is never punished
  });
});
