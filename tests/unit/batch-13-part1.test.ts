// Better Man tools and solo challenges (better-man-tools.js; BM-35..BM-39, N94, N95). Reviewed 19 Dec 2026.
import { describe, it, expect } from 'vitest';
import {
  BETTER_MAN_TOOLS, toolById, toolHref, toolsByNeed, isSafeSourceUrl, afterToolNext, challengeById,
  soloChallengeStep, parseChallengeState, TOOL_MINUTES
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

  it('offers no time-out anger tool, no sleep-tips tool and no alcohol challenge (left out on review)', () => {
    const all = JSON.stringify(BETTER_MAN_TOOLS.tools) + JSON.stringify(BETTER_MAN_TOOLS.soloChallenges);
    expect(all).not.toMatch(/15 minutes to cool off|alcohol-free|Sleep wind-down/);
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
  const fresh = { status: 'active' as const, days: 0, lastDay: '' };
  it('Done counts once a day; Not today changes nothing', () => {
    const a = soloChallengeStep(fresh, 'done', '2026-12-19');
    expect(a).toEqual({ status: 'active', days: 1, lastDay: '2026-12-19' });
    expect(soloChallengeStep(a, 'done', '2026-12-19').days).toBe(1);
    expect(soloChallengeStep(a, 'not_today', '2026-12-20')).toEqual(a);
    expect(soloChallengeStep(a, 'done', '2026-12-20').days).toBe(2);
  });
  it('leaving is silent and keeps his days; resuming brings him back', () => {
    const left = soloChallengeStep({ ...fresh, days: 3 }, 'leave', 'x');
    expect(left).toMatchObject({ status: 'left', days: 3 });
    expect(soloChallengeStep(left, 'done', 'y').days).toBe(3);
    expect(soloChallengeStep(left, 'resume', 'y').status).toBe('active');
  });
  it('reads stored state defensively', () => {
    expect(parseChallengeState(null)).toEqual(fresh);
    expect(parseChallengeState('{bad')).toEqual(fresh);
    expect(parseChallengeState('{"status":"left","days":"4.7","lastDay":5}')).toEqual({ status: 'left', days: 4, lastDay: '' });
    expect(challengeById('ch-budget')?.weeks).toBe(4);
    expect(challengeById('ch-alcohol')).toBeNull();
  });
});
