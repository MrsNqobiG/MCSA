// ST-16 (F69): his Plans as plain text for a file he keeps.
import { describe, it, expect } from 'vitest';
import { plansText } from '../../src/lib/plans-export';
import type { Goal } from '../../src/lib/goals.js';
import type { PlanJournal } from '../../src/lib/plans.js';

const at = new Date(2026, 11, 20, 8, 5).getTime();
const goal = (over: Partial<Goal> = {}): Goal => ({ theme: 'body', title: 'Walk every morning', step: { when: 'before work', will: 'walk to the rank' }, status: 'active', created: at, log: [], ...over });
const blank: PlanJournal = { wish: '', outcome: '', obstacle: '', ifPart: '', thenPart: '', did: '', happened: '', learned: '', next: '', gratitude: '', at };

describe('plansText', () => {
  it('says how many Plans, and "1 Plan" for one', () => {
    expect(plansText([], at)).not.toContain('NOT COMPLETE');
    expect(plansText([], at).split('\n')[1]).toBe('Not in this file: who you asked to back a Plan.');
    expect(plansText([], at).split('\n')[0]).toBe("My Plans (Men's Conference SA), exported 2026-12-20 08:05. 0 Plans. Only you have this file.");
    expect(plansText([{ goal: goal(), journals: [] }], at)).toContain('1 Plan. Only you');
  });

  it('carries the title, theme by its name, the step, and each day by its answer', () => {
    const g = goal({ log: [{ day: '2026-12-22', outcome: 'done', at }, { day: '2026-12-21', outcome: 'done', at }, { day: '2026-12-23', outcome: 'not_today', at }] });
    const t = plansText([{ goal: g, journals: [] }], at);
    expect(t).toContain('=== Walk every morning');
    expect(t).toContain('Theme: Body & fitness');
    expect(t).toContain('Step: When before work, I will walk to the rank');
    expect(t).toContain('Days I showed up: 2 (2026-12-21, 2026-12-22)');
    expect(t).toContain('Days I said "not today": 1 (2026-12-23)');
    expect(t).not.toContain('paused');
  });

  it('a Plan with no days says 0 and leaves the "not today" line out; a paused Plan says so', () => {
    const t = plansText([{ goal: goal({ status: 'paused' }), journals: [] }], at);
    expect(t).toContain('Days I showed up: 0\n');
    expect(t).not.toContain('not today');
    expect(t).toContain('Started: 2026-12-20 08:05 · paused');
  });

  it('journal entries come oldest first, with only the questions he answered', () => {
    const later = { ...blank, at: at + 86_400_000, did: 'Walked twice.', gratitude: 'My brother.' };
    const first = { ...blank, wish: 'To breathe easier.', ifPart: 'it rains', thenPart: 'walk the passage' };
    const t = plansText([{ goal: goal(), journals: [later, first] }], at);
    expect(t.indexOf('To breathe easier.')).toBeLessThan(t.indexOf('Walked twice.'));
    expect(t).toContain('What do you want from this Plan?\n  To breathe easier.');
    expect(t).toContain('If…\n  it rains');
    expect(t).toContain('then I…\n  walk the passage');
    expect(t).toContain('One thing I was grateful for\n  My brother.');
    expect(t).not.toContain('What happened?');
    expect(t.match(/--- Journal, /g)).toHaveLength(2);
  });

  it('says so at the top when the phone could not open something', () => {
    expect(plansText([], at, { unreadable: 1 }).split('\n')[1]).toBe('NOT COMPLETE: 1 saved item on the phone could not be opened, so it is not in this file.');
    expect(plansText([], at, { unreadable: 3 })).toContain('3 saved items on the phone could not be opened, so they are not in this file.');
  });

  it('nothing he typed can pass for a heading: answers are indented on every line, titles and steps stay on one', () => {
    const g = goal({ title: 'Walk\n=== Fake', step: { when: 'before\nwork', will: 'walk' } });
    const t = plansText([{ goal: g, journals: [{ ...blank, did: 'One.\n--- Journal, fake\r\n=== Fake too' }] }], at);
    expect(t).toContain('=== Walk === Fake\n');
    expect(t).toContain('Step: When before work, I will walk');
    expect(t).toContain('What did you do?\n  One.\n  --- Journal, fake\n  === Fake too');
    expect(t.match(/^=== /gm)).toHaveLength(1);
    expect(t.match(/^--- /gm)).toHaveLength(1);
  });

  it('the reminder he set is there, by day name and time; none set, no line', () => {
    expect(plansText([{ goal: goal({ remind: { days: [1, 3, 5], at: '06:30' } }), journals: [] }], at)).toContain('Reminder: Mon, Wed, Fri at 06:30');
    expect(plansText([{ goal: goal(), journals: [] }], at)).not.toContain('Reminder');
  });

  it('look-back words kept from before they moved to the journal come last, oldest first', () => {
    const t = plansText([{ goal: goal(), journals: [] }], at, { oldWords: [{ day: '2026-09-13', next: 'Sleep earlier.' }, { day: '2026-09-06', worked: 'Mornings.\nReally.' }] });
    expect(t.indexOf('=== Older look-backs')).toBeGreaterThan(t.indexOf('=== Walk every morning'));
    expect(t).toContain('--- 2026-09-06\nWhat worked\n  Mornings.\n  Really.');
    expect(t).toContain('--- 2026-09-13\nNext week\n  Sleep earlier.');
    expect(t.indexOf('2026-09-06')).toBeLessThan(t.indexOf('2026-09-13'));
    expect(plansText([], at)).not.toContain('Older look-backs');
  });

  it('every Plan is there, each with its own journal', () => {
    const t = plansText([{ goal: goal(), journals: [{ ...blank, did: 'A' }] }, { goal: goal({ title: 'Save R50' }), journals: [] }], at);
    expect(t.indexOf('=== Walk every morning')).toBeLessThan(t.indexOf('=== Save R50'));
    expect(t.slice(t.indexOf('=== Save R50'))).not.toContain('Journal');
    expect(t.endsWith('\n')).toBe(true);
  });
});
