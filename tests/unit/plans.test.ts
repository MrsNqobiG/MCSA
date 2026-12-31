// Batch 12 part 2 (N91, N92, BM-09, BM-30, N116, BM-07, BM-08, BM-31): the pure Plan rules in src/lib/plans.js.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { planJournal, cosignState, stillAsked, useTweak, planFromOffer, planIdOf, PLANS_COPY, JOURNAL_FIELDS } from '../../src/lib/plans.js';
import { newGoal, ifThen } from '../../src/lib/goals.js';

const plan = () => newGoal({ theme: 'body', title: 'Walk every morning', when: 'before work', will: 'walk to the taxi rank' }, 0);

describe('BM-30 guided journal entry', () => {
  it('keeps every answer, trims, and stamps the time', () => {
    const e = planJournal({ wish: ' feel fitter ', ifPart: 'it rains', thenPart: 'walk the passage' }, 42);
    expect(e.wish).toBe('feel fitter');
    expect(e.ifPart).toBe('it rains');
    expect(e.learned).toBe('');
    expect(e.at).toBe(42);
    expect(Object.keys(e).sort()).toEqual([...JOURNAL_FIELDS, 'at'].sort());
  });
  it('refuses an entry with nothing written, so an empty Save never pretends', () => {
    expect(() => planJournal({ wish: '   ' })).toThrow(/at least one/);
  });
  it('refuses an essay (same 300-character cap as a goal)', () => {
    expect(() => planJournal({ wish: 'x'.repeat(301) })).toThrow(/300/);
  });
});

describe('co-sign state from the server shares (matched by title, as /goals does)', () => {
  const base = { shareId: '00000000-0000-4000-8000-000000000001', title: 'Walk every morning' };
  it('none / waiting / tweak / cosigned', () => {
    expect(cosignState(plan(), []).state).toBe('none');
    expect(cosignState(plan(), [{ ...base, cosignedAt: null, tweak: null }]).state).toBe('waiting');
    expect(cosignState(plan(), [{ ...base, cosignedAt: null, tweak: 'walk with a mate' }]).state).toBe('tweak');
    expect(cosignState(plan(), [{ ...base, cosignedAt: '2026-12-19T00:00:00Z', tweak: 'x' }]).state).toBe('cosigned');
  });
  it('F12: a brother is found by the Plan\'s own number, never by its name; one that ended says only that, answered or not (L835)', () => {
    const g = { ...plan(), ref: 'r1' }, b = { ...base, ref: 'r1', brother: true, cosignedAt: null, tweak: null };
    expect(cosignState(plan(), [{ ...b, by: 'Thabo', cosignedAt: 'x' }]).state).toBe('none'); // a new Plan with an old name
    expect(cosignState(g, [{ ...b, by: 'Thabo', declined: true }]).state).toBe('declined');
    expect(cosignState(g, [{ ...b, by: null, ended: true }]).state).toBe('gone');
    expect(cosignState(g, [{ ...b, by: 'Thabo' }]).state).toBe('waiting');
    expect(cosignState(g, [{ ...b, by: null, ended: true, tweak: 'x', cosignedAt: 'x' }]).state).toBe('gone');
    expect(stillAsked(cosignState(g, [{ ...b, by: null, ended: true, tweak: 'x' }]))).toBe(false);
    expect(stillAsked(cosignState(g, [{ ...b, by: 'Thabo' }]))).toBe(true);
    // both asked: the one that got furthest, whichever comes first
    const groot = { ...base, cosignedAt: null, tweak: null };
    expect(cosignState(g, [groot, { ...b, by: 'Thabo', cosignedAt: 'x' }]).state).toBe('cosigned');
    expect(cosignState(g, [{ ...b, by: null }, groot]).state).toBe('waiting');
  });
  it('another Plan\'s share does not count', () => {
    expect(cosignState(plan(), [{ ...base, title: 'Something else', cosignedAt: 'x', tweak: null }]).state).toBe('none');
  });
});

describe('BM-08 Use it', () => {
  it('replaces only the "I will" part; his "when" stays; nothing else changes', () => {
    const g = useTweak(plan(), 'walk with a mate');
    expect(ifThen(g.step)).toBe('When before work, I will walk with a mate.');
    expect(g.title).toBe('Walk every morning');
    expect(g.log).toEqual([]);
  });
  it('an empty tweak is refused', () => {
    expect(() => useTweak(plan(), '  ')).toThrow();
  });
});

describe('BM-31 accept', () => {
  it('a task offer becomes an active Plan with its line as the step', () => {
    const g = planFromOffer(PLANS_COPY.taskOffer.demo, 5);
    expect(g.status).toBe('active');
    expect(g.step.will).toBe(PLANS_COPY.taskOffer.demo.line);
    expect(g.title.startsWith(PLANS_COPY.taskOffer.demo.type)).toBe(true);
  });
});

describe('plan ids from the URL', () => {
  it('accepts positive whole numbers only', () => {
    expect(planIdOf('12')).toBe(12);
    expect(planIdOf('1798675200000')).toBe(1798675200000); // F326: a store made anew numbers from the time
    expect(planIdOf('9007199254740991')).toBe(Number.MAX_SAFE_INTEGER);
    // past that a number is rounded, and could open another record
    for (const bad of [null, '', '0', '-1', '1.5', '01', 'abc', '1e3', ' 12', '12 ', '9007199254740992', '9'.repeat(400)]) expect(planIdOf(bad)).toBeNull();
  });
});

describe('honesty of the copy', () => {
  it('copy is marked unreviewed, and no screen claims "proven" or "treatment"', () => {
    const raw = fs.readFileSync('config/plans.v0.json', 'utf8');
    expect(raw).toMatch(/COPY-UNREVIEWED/);
    expect(raw).not.toMatch(/\bproven\b|\btreatment\b/i);
  });
  it('the demo offer is synthetic', () => {
    expect(PLANS_COPY.taskOffer.demo.fromHandle).toMatch(/^demo_/);
  });
});
