// L431 — Better Man → My goals (N91/N92, Brotherhood Growth spec §3): the pure rules. No streaks, no loss, no "failed".
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import cfg from '../../config/goals.v0.json';
import { THEMES, MAX_WORDS, newGoal, ifThen, tick, changeStep, setPaused, reach, daysShowedUp, doneOn, lookBackDue, lookedBack, weekStart } from '../../src/lib/goals.js';

const day = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();
const g0 = () => newGoal({ theme: 'family', title: 'One honest conversation', when: 'after supper on Sunday', will: 'ask my son how school is going' }, day(2026, 11, 9));

describe('setting a goal', () => {
  it('the four themes from the spec, each with its starter goals', () => {
    expect(THEMES.map((t) => t.name)).toEqual(['Money & hustle', 'Fatherhood & relationships', 'Body & fitness', 'Skills & purpose']);
    expect(THEMES.every((t) => t.starters.length >= 4)).toBe(true);
  });
  it('a goal has a theme, his words, and a next tiny step as an if-then plan', () => {
    const g = g0();
    expect(g.status).toBe('active');
    expect(ifThen(g.step)).toBe('When after supper on Sunday, I will ask my son how school is going.');
  });
  it('refuses an unknown theme or an empty goal or step, with a plain reason', () => {
    expect(() => newGoal({ theme: 'x', title: 'a', when: 'b', will: 'c' })).toThrow(/theme/);
    expect(() => newGoal({ theme: 'body', title: ' ', when: 'b', will: 'c' })).toThrow(/goal/);
    expect(() => newGoal({ theme: 'body', title: 'a', when: '', will: 'c' })).toThrow(/when/);
    expect(() => newGoal({ theme: 'body', title: 'a', when: 'b', will: ' ' })).toThrow(/step/);
  });
});

describe('ticking it off: no streaks, no loss', () => {
  it('done and not today are both just recorded; nothing resets', () => {
    let g = tick(g0(), 'done', day(2026, 11, 9));
    g = tick(g, 'not_today', day(2026, 11, 10));
    g = tick(g, 'done', day(2026, 11, 12));
    expect(g.log.map((l) => l.outcome)).toEqual(['done', 'not_today', 'done']);
    expect(daysShowedUp([g])).toBe(2);
  });
  it('days you showed up counts each day once, across goals, and never goes down', () => {
    const a = tick(tick(g0(), 'done', day(2026, 11, 9, 8)), 'done', day(2026, 11, 9, 20));
    const b = tick(newGoal({ theme: 'body', title: 'Walk 20 minutes', when: 'before work', will: 'walk to the taxi rank' }), 'done', day(2026, 11, 9));
    const c = tick(b, 'not_today', day(2026, 11, 10));
    expect(daysShowedUp([a, b])).toBe(1);
    expect(daysShowedUp([a, c])).toBe(1);
  });
  it('one answer per goal per day: a second tick the same day replaces the first', () => {
    const g = tick(tick(g0(), 'not_today', day(2026, 11, 9, 8)), 'done', day(2026, 11, 9, 21));
    expect(g.log).toHaveLength(1);
    expect(doneOn(g, day(2026, 11, 9))).toBe(true);
  });
  it('a paused goal takes no ticks and is resumed with nothing lost', () => {
    const g = setPaused(tick(g0(), 'done', day(2026, 11, 9)), true);
    expect(() => tick(g, 'done', day(2026, 11, 10))).toThrow(/paused/);
    expect(setPaused(g, false).log).toHaveLength(1);
  });
  it('F418: a reached goal keeps its day and its history, rests, and can be picked up again', () => {
    const g = reach(tick(g0(), 'done', day(2026, 11, 9)), day(2026, 11, 12));
    expect(g).toMatchObject({ reached: '2026-11-12', status: 'paused' }); expect(g.log).toHaveLength(1);
    expect(reach(g, day(2026, 11, 20)).reached, 'the first day stays').toBe('2026-11-12');
    expect(setPaused(g, true).reached).toBe('2026-11-12');
    const again = setPaused(g, false); expect(again.status).toBe('active'); expect(again.reached).toBeUndefined(); expect(again.log).toHaveLength(1);
  });
  it('changing the step keeps the history', () => {
    const g = changeStep(tick(g0(), 'done', day(2026, 11, 9)), { when: 'on the way home', will: 'call him' });
    expect(ifThen(g.step)).toBe('When on the way home, I will call him.');
    expect(g.log).toHaveLength(1);
  });
});

describe('the Sunday look-back', () => {
  it('due on a Sunday unless he already looked back that week (Monday to Sunday)', () => {
    const sunday = day(2026, 11, 15);
    expect(new Date(sunday).getDay()).toBe(0);
    expect(new Date(weekStart(sunday)).getDate()).toBe(9);
    expect(weekStart(day(2026, 11, 9, 0))).toBe(new Date(2026, 10, 9).getTime());
    expect(lookBackDue(null, sunday)).toBe(true);
    expect(lookBackDue(null, day(2026, 11, 14))).toBe(false);
    expect(lookBackDue({ day: '2026-11-15' }, sunday)).toBe(false);
    expect(lookBackDue({ day: '2026-11-11' }, sunday)).toBe(false); // midweek counts
    expect(lookBackDue({ day: '2026-11-08' }, sunday)).toBe(true);
    expect(lookedBack({ day: '2026-11-15' }, day(2026, 11, 16))).toBe(false);
  });
});

describe('L431 review fixes', () => {
  it('a goal, a when or a step longer than the cap is refused with a plain reason', () => {
    expect(() => newGoal({ theme: 'body', title: 'x'.repeat(MAX_WORDS + 1), when: 'b', will: 'c' })).toThrow(/under/);
  });
  it('Money & hustle carries "Not financial advice" (Brotherhood spec §9); the alcohol starter is marked clinician-unsigned', () => {
    expect(THEMES.find((t) => t.id === 'money')?.note).toBe('Not financial advice.');
    expect(Object.keys(cfg.sensitiveStarters)).toEqual(['One alcohol-free day a week']);
    expect(Object.values(cfg.sensitiveStarters)[0]).toContain('⟦CLINICIAN-UNSIGNED⟧');
    expect(THEMES.find((t) => t.id === 'body')?.starters).toContain('One alcohol-free day a week');
  });
});

describe('words', () => {
  it('no streak, fail or loss language anywhere in goals', () => {
    const src = fs.readFileSync('src/lib/goals.js', 'utf8') + JSON.stringify(cfg);
    expect(src).not.toMatch(/streak|failed|you lost|broke your/i);
  });
  it('the config lists what is not built, so nothing claims it', () => {
    expect(cfg.notBuilt.join(' ')).toMatch(/Make it smaller/);
  });
});
