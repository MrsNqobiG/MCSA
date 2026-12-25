import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { STEPS } from '../../src/routes/expert/practice/steps';

/** PR-19: a practice shift can't reach the real queue, a man, or any log, because it has nothing to reach them with. */
const files = fs.readdirSync('src/routes/expert/practice').map((f) => [f, fs.readFileSync(`src/routes/expert/practice/${f}`, 'utf8')] as const);
describe('practice shift', () => {
  it('reads and writes nothing: no store, no log, no form that posts, no field that is sent', () => {
    for (const [f, t] of files) {
      expect(t, f).not.toMatch(/\$lib\/server\/(?!authz')/);
      expect(t, f).not.toMatch(/actions|method="POST"|fetch\(|localStorage|sessionStorage/);
      for (const field of t.match(/<(textarea|input|select)[^>]*>/g) ?? []) expect(field, f).not.toMatch(/\bname=/);
    }
  });
  it('every step says it is practice, and one step leads to the next, to the end', () => {
    const body = files.find(([f]) => f === 'Body.svelte')![1];
    expect(body.indexOf('PRACTICE: not a real person')).toBeGreaterThan(-1);
    expect(STEPS.length).toBeGreaterThanOrEqual(6);
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length);
    expect(STEPS.some((s) => s.id === 'returned')).toBe(true);
    for (const s of STEPS.slice(0, -1)) expect(s.next, s.id).toBeTruthy();
    expect(STEPS.at(-1)!.next).toBeNull();
  });
});
