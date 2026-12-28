// Better Man tools and solo challenges (better-man-tools.js; BM-35..BM-39, N94, N95). Reviewed 19 Dec 2026.
import { describe, it, expect } from 'vitest';
import {
  BETTER_MAN_TOOLS, toolById, toolHref, toolsByNeed, isSafeSourceUrl, afterToolNext, challengeById,
  soloStep, soloPhase, soloEnds, soloLength, sameFinish, patternsFrom, type Solo, TOOL_MINUTES
} from '../../src/lib/better-man-tools.js';

describe('tools (BM-35, BM-37)', () => {
  it('groups every tool by need, once', () => {
    const groups = toolsByNeed();
    expect(groups.flatMap((g) => g.tools).length).toBe(BETTER_MAN_TOOLS.tools.length);
    expect(new Set(groups.map((g) => g.need)).size).toBe(groups.length);
  });

  it('sends the breathing tools to the existing calm shell, the rest to the step card', () => {
    expect(toolHref(toolById('box-breathing')!)).toBe('/tools/box');
    expect(toolHref(toolById('cyclic-sighing')!)).toBe('/tools/sigh');
    expect(toolHref(toolById('grounding')!)).toBe('/better-man/tools/grounding');
    expect(toolById('nope')).toBeNull();
  });

  it('uses only the spec evidence levels and http(s) sources', () => {
    const levels = new Set(['Strong', 'Moderate', 'Early', 'Early (wellbeing only)', 'Common practice']);
    for (const t of BETTER_MAN_TOOLS.tools) {
      expect(levels.has(t.evidenceLevel), t.id).toBe(true);
      for (const s of t.sources) expect(isSafeSourceUrl(s.url), s.url).toBe(true);
      expect(t.evidenceText).not.toMatch(/\bproven\b/i);
    }
    expect(isSafeSourceUrl('[https://x](https://x)')).toBe(false);
    expect(isSafeSourceUrl('javascript:alert(1)')).toBe(false);
  });

  it('F420: the sleep tool is the comfort skill only (spec S6): no sleep window, no rule about getting up, and its mixed evidence is said', () => {
    const t = BETTER_MAN_TOOLS.tools.find((x) => x.id === 'sleep-wind-down')!;
    expect(JSON.stringify([t.how, t.steps])).not.toMatch(/get up|minutes awake|same time every|only when sleepy|stay up|hours/i);
    expect(t.evidenceLevel).toBe('Early'); expect(t.evidenceText).toMatch(/^Mixed\./); expect(t.how).toMatch(/professional/);
  });
  it('nothing here tells a man how to stop drinking: that needs a clinician (review, 19 Dec)', () => {
    expect(JSON.stringify(BETTER_MAN_TOOLS.drinkCard)).not.toMatch(/withdraw|stop drinking|quit|cut down|before you stop/i);
  });

  it('offers no time-out anger tool and no alcohol challenge (left out on review)', () => {
    const all = JSON.stringify(BETTER_MAN_TOOLS.tools) + JSON.stringify(BETTER_MAN_TOOLS.soloChallenges);
    expect(all).not.toMatch(/15 minutes to cool off|alcohol-free/);
    expect(TOOL_MINUTES).toEqual([1, 2, 5]);
  });
});

describe('after a tool (BM-38, spec §2b)', () => {
  it('after the heavy-day card: help options only, never a booking', () => {
    for (const helped of ['Yes', 'A bit', 'Not really', ''] as const) expect(afterToolNext({ helped, fromHeavy: true })).toBe('help_options');
  });
  it('"Not really" offers a pro; anything else just carries on (OPEN thresholds not invented)', () => {
    expect(afterToolNext({ helped: 'Not really' })).toBe('pro_offer');
    expect(afterToolNext({ helped: 'A bit' })).toBe('done');
    expect(afterToolNext({ helped: '' })).toBe('done');
  });
});

describe('solo challenges (N94, N95)', () => {
  const ch = { id: 'ch-dads', weeks: 2 }, at = (d: number, h = 9) => new Date(2026, 11, d, h).getTime();
  const begin = (d = 1): Solo => soloStep(null, 'start', ch, at(d))!;
  it('Done counts once a day, and only after he starts', () => {
    expect(soloStep(null, 'done', ch, at(1))).toBeNull();
    const a = soloStep(begin(), 'done', ch, at(1))!;
    expect(soloStep(a, 'done', ch, at(1, 22))!.days).toEqual(['2026-12-01']);
    expect(soloStep(a, 'done', ch, at(2))!.days).toHaveLength(2);
    expect(soloStep(a, 'start', ch, at(2))).toEqual(a); // a second tap on Start never wipes his days
  });
  it('leaving is silent and keeps his days; carrying on brings him back', () => {
    const left = soloStep(soloStep(begin(), 'done', ch, at(1)), 'leave', ch, at(2))!;
    expect(soloPhase(left, ch, at(3))).toBe('left');
    expect(soloStep(left, 'done', ch, at(3))!.days).toHaveLength(1);
    expect(soloPhase(soloStep(left, 'resume', ch, at(3)), ch, at(3))).toBe('active');
  });
  it('the weeks are up at midnight, two weeks after the day he started; starting again begins at nothing', () => {
    const c = soloStep(begin(), 'done', ch, at(1))!;
    expect(soloEnds(c, ch)).toBe(new Date(2026, 11, 15).getTime());
    expect(soloPhase(c, ch, at(14, 23))).toBe('active');
    expect(soloPhase(c, ch, at(15, 0))).toBe('over');
    expect(soloStep(c, 'done', ch, at(16))).toEqual(c);
    expect(soloStep(c, 'start', ch, at(16))!.days).toEqual([]);
    expect(soloPhase(null, ch, at(1))).toBe('new');
  });
  it('left, then the time runs out: over, still marked as left; a budget of 30 days runs 30 days', () => {
    const left = soloStep(begin(), 'leave', ch, at(2))!;
    expect(soloPhase(left, ch, at(16))).toBe('over');
    expect(left.left).toBe(true);
    const month = challengeById('ch-budget')!;
    expect(soloLength(month)).toBe('30 days');
    expect(soloPhase(begin(), month, at(30, 23))).toBe('active');
    expect(soloPhase(begin(), month, at(31, 0))).toBe('over');
  });
  it('the challenges on offer', () => {
    expect(challengeById('ch-budget')?.weeks).toBe(4);
    expect(challengeById('ch-alcohol')).toBeNull();
  });
});

describe('my patterns (BM-41)', () => {
  const use = (tool: string, helped: string | undefined, hour: number) => ({ tool, helped, at: new Date(2026, 11, 1, hour).getTime() });
  it('too few answers say nothing', () => expect(patternsFrom([use('worry-time', 'Yes', 9), use('worry-time', 'Yes', 9), use('worry-time', undefined, 9)])).toEqual([]));
  it('counts his own answers and gives the reason; a breathing tool is one tool under both its addresses', () => {
    expect(patternsFrom([use('box', 'Yes', 9), use('box-breathing', 'Yes', 13), use('box', 'A bit', 19)])).toEqual([{ text: 'Box breathing mostly helps you.', why: 'Because you answered 3 times: 2 yes, 1 a bit, 0 not really.' }]);
    expect(patternsFrom([use('worry-time', 'Not really', 9), use('worry-time', 'Not really', 13), use('worry-time', 'Yes', 19)])[0].text).toMatch(/mostly doesn't help you/);
  });
  it('a time of day shows only with enough uses and more than half of them', () => {
    const late = [23, 0, 2, 9, 13].map((h) => use('gone-tool', undefined, h));
    expect(patternsFrom(late)).toEqual([{ text: 'You mostly reach for a tool late at night.', why: 'Because 3 of the 5 times were late at night.' }]);
    expect(patternsFrom([23, 0, 9, 13, 19].map((h) => use('x', undefined, h)))).toEqual([]);
  });
  it('a reload or Back within a minute is the same finish; a minute later is a new one', () => {
    const a = { tool: 'box', at: 1_000_000 };
    expect(sameFinish(a, { tool: 'box', at: 1_059_999 })).toBe(true);
    expect(sameFinish(a, { tool: 'box', at: 1_060_000 })).toBe(false);
    expect(sameFinish(a, { tool: 'sigh', at: 1_000_001 })).toBe(false);
    expect(sameFinish(undefined, a)).toBe(false);
  });
});
