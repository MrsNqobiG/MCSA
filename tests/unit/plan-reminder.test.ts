import { describe, it, expect } from 'vitest';
import { useTweak } from '../../src/lib/plans.js';
import { changeStep, newGoal, reminderToday, setPaused, setReminder, tick } from '../../src/lib/goals.js';

// F48: a reminder is off until he sets one, and goes quiet the moment he has answered, paused, or turned it off
describe('his own reminder for a Plan', () => {
  const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).getTime(); // 23 Dec 2026 is a Wednesday
  const plain = () => newGoal({ theme: 'body', title: 'Walk', when: 'x', will: 'y' }, at(1, 9));
  const g = () => setReminder(plain(), { days: [3, 1, 3], at: '18:05' });
  it('is off by default, and off again when he says so', () => {
    expect(plain()).not.toHaveProperty('remind');
    expect(reminderToday(plain(), at(23, 19))).toBeNull();
    expect(setReminder(g(), null)).toEqual(plain());
  });
  it('shows on his days at his time, to the minute', () => {
    expect(g().remind).toEqual({ days: [1, 3], at: '18:05' });
    expect(reminderToday(g(), at(23, 7))).toBe(at(23, 18, 5));
    expect(reminderToday(g(), at(24, 19))).toBeNull(); // a Thursday
    expect(reminderToday(setReminder(plain(), { days: [0], at: '00:00' }), at(27, 0))).toBe(at(27, 0)); // a Sunday, midnight
  });
  it('is quiet once he has answered today, either way, and while the Plan is paused', () => {
    expect(reminderToday(tick(g(), 'done', at(23, 8)), at(23, 19))).toBeNull();
    expect(reminderToday(tick(g(), 'not_today', at(23, 8)), at(23, 19))).toBeNull();
    expect(reminderToday(tick(g(), 'done', at(22, 8)), at(23, 19))).toBe(at(23, 18, 5));
    expect(reminderToday(setPaused(g(), true), at(23, 19))).toBeNull();
    expect(reminderToday(setPaused(setPaused(g(), true), false), at(23, 19))).toBe(at(23, 18, 5));
  });
  it('stays when the step changes or a co-signer’s tweak is used', () => {
    expect(changeStep(g(), { when: 'a', will: 'b' }).remind).toEqual(g().remind);
    expect(useTweak(g(), 'c').remind).toEqual(g().remind);
  });
  it('refuses no day and a time that is not one', () => {
    expect(() => setReminder(plain(), { days: [], at: '18:05' })).toThrow('Pick at least one day.');
    expect(() => setReminder(plain(), { days: [7, -1, 1.5], at: '18:05' })).toThrow('Pick at least one day.');
    for (const t of ['', '24:00', '9:00', '12:60', '12:30:00']) expect(() => setReminder(plain(), { days: [1], at: t })).toThrow('Pick a time.');
  });
});
