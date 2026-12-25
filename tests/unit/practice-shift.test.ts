import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { STEPS } from '../../src/routes/expert/practice/steps';

/** PR-19: a practice shift can't reach the real queue or a man, because it has nothing to reach them with. The one thing kept is the
 * practice record (operator, 25 Dec: "keep records"), and what he types can't get into it. */
const files = fs.readdirSync('src/routes/expert/practice').map((f) => [f, fs.readFileSync(`src/routes/expert/practice/${f}`, 'utf8')] as const);
describe('practice shift', () => {
  it('writes to its own record only: no other store, and no field he types in is sent', () => {
    for (const [f, t] of files) {
      expect(t, f).not.toMatch(/\$lib\/server\/(?!authz'|practice')/);
      expect(t, f).not.toMatch(/fetch\(|localStorage|sessionStorage/);
      for (const field of (t.match(/<(textarea|input|select)[^>]*>/g) ?? []).filter((x) => !/type="hidden"/.test(x))) expect(field, f).not.toMatch(/\bname=/);
    }
  });
  it('the record itself reaches its own table and nothing else', () => {
    const src = fs.readFileSync('src/lib/server/practice.ts', 'utf8');
    expect(new Set(src.match(/(?:operational|clinical|analytics|audit)\.\w+/g))).toEqual(new Set(['operational.practice_runs', 'operational.accounts']));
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
