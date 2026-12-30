import { describe, it, expect } from 'vitest';
import { blanksOk, fillGoal, goalSays, hasBlanks } from '../../src/lib/goal-blanks';

/** F448 (N120): a goal a professional wrote with blanks, filled by the man on his phone. */
describe('a goal with blanks', () => {
  const G = 'Walk [number] times by [day]', TODAY = '2027-01-05';
  it('takes only our three blanks, each once', () => {
    for (const ok of [G, 'Walk [number] times', 'By [day]', 'Towards [aim]', 'Walk today', '']) expect(blanksOk(ok), ok).toBe(true);
    for (const bad of ['[name]', '[number] or [number]', '[aim] and [aim]', '[Aim]', 'Walk [number', 'Walk number]', '[Number]', '[[day]]', '[]', '[toString]']) expect(blanksOk(bad), bad).toBe(false);
  });
  it('is filled only when every blank has a pick that can be: 1 to 99, and a day from today on', () => {
    expect(fillGoal(G, { number: '3', day: '2027-01-09', aim: '' }, TODAY)).toMatch(/^Walk 3 times by Saturday,? 0?9 January$/);
    expect(fillGoal(G, { number: '3', day: TODAY, aim: '' }, TODAY)).not.toBeNull();
    for (const [number, day] of [['', '2027-01-09'], ['0', '2027-01-09'], ['100', '2027-01-09'], ['1.5', '2027-01-09'], ['-1', '2027-01-09'], ['3', ''], ['3', '2027-01-04']]) expect(fillGoal(G, { number, day, aim: '' }, TODAY), `${number} ${day}`).toBeNull();
    expect(fillGoal('Walk [number] times', { number: '9', day: '', aim: '' }, TODAY)).toBe('Walk 9 times');
  });
  it('F453: takes what he works towards from the list, as part of the sentence', () => {
    const A = 'Take one step towards [aim] by [day]', pick = { number: '', day: '2027-01-09', aim: 'My own business' };
    expect(fillGoal(A, pick, TODAY)).toMatch(/^Take one step towards my own business by Saturday,? 0?9 January$/);
    expect(fillGoal(A, { ...pick, aim: '' }, TODAY)).toBeNull();
    expect(fillGoal('Walk today', { number: '', day: '', aim: '' }, TODAY)).toBe('Walk today');
    expect([hasBlanks('Towards [aim]'), goalSays('Towards [aim]')]).toEqual([true, 'Towards (something he works towards)']);
  });
  it('staff read what the man will pick; words with no blank stay as they are', () => {
    expect(goalSays(G)).toBe('Walk (a number he picks) times by (a day he picks)');
    expect([hasBlanks(G), hasBlanks('Walk today'), goalSays('Walk today')]).toEqual([true, false, 'Walk today']);
  });
});
