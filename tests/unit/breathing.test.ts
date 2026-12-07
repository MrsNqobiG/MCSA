// L406 — the calm tools shell (Coping Toolkit spec §2; worklist CT-SHELL, CT-T1-T2). Pure timing engine.
import { describe, it, expect } from 'vitest';
import tools from '../../config/tools.v0.json';
import { cycleSeconds, phaseAt, rounds, TOOLS, toolById } from '../../src/lib/breathing.js';

describe('the tools come from config, as written there', () => {
  it('box breathing is 4-4-4-4 and cyclic sighing two in, one long out', () => {
    expect(toolById('box')?.steps.map((s) => s.seconds)).toEqual([4, 4, 4, 4]);
    expect(toolById('sigh')?.steps.map((s) => s.say)).toEqual(['Breathe in', 'A little more in', 'Long breath out']);
    expect(TOOLS).toHaveLength(tools.tools.length);
  });
  it('every tool is 1 to 5 minutes (spec §2: short)', () => {
    for (const t of TOOLS) for (const m of t.minutes) expect(m >= 1 && m <= 5).toBe(true);
  });
  it('no fast breathing: no step under a second, no long breath-hold (spec §1 "left out on purpose")', () => {
    for (const t of TOOLS) for (const s of t.steps) {
      expect(s.seconds).toBeGreaterThanOrEqual(1);
      if (/hold/i.test(s.say)) expect(s.seconds).toBeLessThanOrEqual(4);
    }
  });
  it('the wording never says "proven" (spec §0)', () => {
    const shown = JSON.stringify({ t: tools.tools, s: tools.safety, n: tools.notHelp, a: tools.afterwards }); // what a man sees
    expect(shown).not.toMatch(/\bproven\b/i);
  });
  it('an unknown id is null', () => expect(toolById('nope')).toBeNull());
});

describe('phaseAt', () => {
  const box = toolById('box')!;
  it('walks the steps in order and counts down whole seconds', () => {
    expect(cycleSeconds(box)).toBe(16);
    expect(phaseAt(box, 0)).toMatchObject({ say: 'Breathe in', left: 4, step: 0 });
    expect(phaseAt(box, 3_999)).toMatchObject({ say: 'Breathe in', left: 1 });
    expect(phaseAt(box, 4_000)).toMatchObject({ say: 'Hold', left: 4, step: 1 });
    expect(phaseAt(box, 15_999)).toMatchObject({ say: 'Hold', step: 3, left: 1 });
    expect(phaseAt(box, 16_000)).toMatchObject({ say: 'Breathe in', step: 0, round: 1 });
  });
  it('a chosen length becomes whole rounds, never cut mid-breath', () => {
    expect(rounds(box, 1)).toBe(4); // 60 s / 16 s, rounded up to finish the breath
    expect(cycleSeconds(toolById('sigh')!)).toBe(9);
    expect(rounds(toolById('sigh')!, 5)).toBe(34);
  });
  it('done after the last round', () => {
    expect(phaseAt(box, rounds(box, 1) * 16_000, 1)).toMatchObject({ done: true });
    expect(phaseAt(box, rounds(box, 1) * 16_000 - 1, 1)).toMatchObject({ done: false });
  });
  it('negative or broken time starts at the beginning', () => {
    expect(phaseAt(box, -5)).toMatchObject({ step: 0, left: 4 });
    expect(phaseAt(box, Number.NaN)).toMatchObject({ step: 0, left: 4 });
  });
});
