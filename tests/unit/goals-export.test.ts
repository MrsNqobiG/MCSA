import { describe, it, expect } from 'vitest';
import { goalsText } from '../../src/lib/goals-export.js';
import { newGoal, tick, setPaused } from '../../src/lib/goals.js';
import { JOURNAL_FIELDS } from '../../src/lib/plans.js';

/** ST-16 (L1121): nothing he wrote is missing from the file. */
describe('his goals as text', () => {
  const at = new Date(2026, 11, 20, 12).getTime();
  const goal = setPaused(tick(tick(newGoal({ theme: 'family', title: 'Walk with my son', when: 'on Sunday', will: 'put my shoes at the door.' }, at), 'done', at), 'not_today', at + 86_400_000), true);
  it('has the goal, its step, every day and every answer in its Plan journal', () => {
    const entry = { ...Object.fromEntries(JOURNAL_FIELDS.map((f) => [f, `my words for ${f}`])), at } as never;
    const t = goalsText([{ goal, journals: [entry] }], at);
    for (const w of ['1 goal.', 'Walk with my son (paused)', 'When on Sunday, I will put my shoes at the door.', '2026-12-20: done', '2026-12-21: not today', ...JOURNAL_FIELDS.map((f) => `my words for ${f}`)]) expect(t).toContain(w);
  });
  it('leaves out questions he did not answer', () => {
    const t = goalsText([{ goal, journals: [{ ...Object.fromEntries(JOURNAL_FIELDS.map((f) => [f, ''])), wish: 'time', at } as never] }], at);
    expect(t).toContain('time'); expect(t).not.toMatch(/undefined|Grateful|…/);
  });
});
