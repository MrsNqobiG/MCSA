import { describe, it, expect } from 'vitest';
import { wordings } from '../../src/lib/server/consent-wording';
import copyOverrides from '../../config/copy-overrides.v0.json';
import { Component } from '../../src/lib/mockup/logic.js';
import { effectivePopiaSections, SECTION_OVERRIDE_KEYS } from '../../src/lib/popia-sections.js';

/**
 * L122: the "I read the notice" consent covers the notice's own words (its lead and footer), so when those words change
 * — as they did in L122, removing "NPC", "all three languages" and an unchecked promise — new consent records carry a
 * new content-derived version and old records still point at the words that were shown then.
 */
describe('consent: the notice he acknowledges', () => {
  it('notice_read covers the notice lead and footer as shown (the override), and not the removed lines', () => {
    const w = wordings().get('notice_read')!;
    expect(w.wording).toContain(copyOverrides.overrides.popiaFooter.value);
    expect(w.wording).toContain(copyOverrides.overrides.popiaLead.value);
    expect(w.wording).not.toMatch(/\bNPC\b|three languages|can be used against you/);
    expect(w.version).toMatch(/^[0-9a-f]{16}$/);
  });
  it('L402 gate 7: notice_read holds every section exactly as the screen shows it, the overrides put in (one shared function)', () => {
    const w = wordings().get('notice_read')!.wording;
    const design = new Component({ startScreen: 'popia' }).renderVals().popiaSections as { title: string; body: string }[];
    const shown = effectivePopiaSections(design, copyOverrides.overrides);
    expect(shown.length).toBeGreaterThan(3);
    for (const ps of shown) expect(w, ps.title).toContain(`${ps.title}: ${ps.body}`);
    for (const [title, key] of Object.entries(SECTION_OVERRIDE_KEYS)) {
      const body = shown.find((ps) => ps.title === title)?.body;
      expect(body, title).toBe((copyOverrides.overrides as Record<string, { value: string }>)[key].value);
    }
    expect(w, 'he is told a help request outlives his deletion').toContain('a help request you already sent stays with the on-call team without your name');
    expect(w).not.toMatch(/our hosting is in South Africa|12 months after your last visit/);
    // a section without an override, and an override key with no value, keep the design's words
    expect(effectivePopiaSections([{ title: 'Why', body: 'x' }, { title: 'Who we are', body: 'y' }], {})).toEqual([{ title: 'Why', body: 'x' }, { title: 'Who we are', body: 'y' }]);
  });
  it('the other acknowledgements are unchanged (their versions depend only on their own labels)', () => {
    expect(wordings().get('attest_18_plus')!.wording).not.toContain('Responsible party');
  });
});
