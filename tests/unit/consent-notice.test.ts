import { describe, it, expect, vi } from 'vitest';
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
    expect(w, 'he is told a help request outlives his deletion').toContain('a help request of yours that is still open when your data is removed stays with the on-call team without your name');
    expect(w).not.toMatch(/our hosting is in South Africa|12 months after your last visit/);
    // a section without an override, and an override key with no value, keep the design's words
    expect(effectivePopiaSections([{ title: 'Why', body: 'x' }, { title: 'Who we are', body: 'y' }], {})).toEqual([{ title: 'Why', body: 'x' }, { title: 'Who we are', body: 'y' }]);
  });
  it('the other acknowledgements are unchanged (their versions depend only on their own labels)', () => {
    expect(wordings().get('attest_18_plus')!.wording).not.toContain('Responsible party');
  });
  it('with no lead or footer override, notice_read carries the design\'s own lead and footer (never an empty line)', async () => {
    vi.resetModules();
    const { popiaLead: _l, popiaFooter: _f, ...rest } = copyOverrides.overrides as Record<string, unknown>;
    vi.doMock('../../config/copy-overrides.v0.json', () => ({ default: { ...copyOverrides, overrides: rest } }));
    try {
      const fresh = await import('../../src/lib/server/consent-wording');
      const defaults = (await import('../../src/lib/mockup/copy-defaults.json')).default as Record<string, string>;
      const w = fresh.wordings().get('notice_read')!.wording;
      expect(w).toContain(defaults.popiaLead);
      expect(w).toContain(defaults.popiaFooter);
      expect(w).not.toContain(copyOverrides.overrides.popiaFooter.value);
    } finally {
      vi.doUnmock('../../config/copy-overrides.v0.json');
      vi.resetModules();
    }
  });
});

/** L402 pre-gate (mutation testing on consent-wording.ts): the exact recorded words, separators included. */
describe('consent: the exact words recorded', () => {
  it('every purpose, in its order, and each one has a wording', async () => {
    const m = await import('../../src/lib/server/consent-wording');
    expect(m.ALL_PURPOSES).toEqual(['attest_18_plus', 'notice_read', 'special_info_feelings', 'app_experience', 'crisis_features', 'research', 'messages',
      'crisis_request_once', 'fireside_private', 'grootman_share']);
    expect([...wordings().keys()].sort()).toEqual([...m.ALL_PURPOSES].sort());
  });
  it('the notice is its lead, each section and its footer, one per line', () => {
    const v = new Component({ startScreen: 'popia' }).renderVals();
    const ov = copyOverrides.overrides as Record<string, { value: string }>;
    const lines = effectivePopiaSections(v.popiaSections, ov).map((ps: { title: string; body: string }) => `${ps.title}: ${ps.body}`);
    const w = wordings().get('notice_read')!.wording;
    expect(w.endsWith(['', ...lines, ov.popiaFooter.value].join('\n'))).toBe(true);
    expect(w).toContain(`\n${ov.popiaLead.value}\n${lines[0]}\n`);
  });
  it('the Fireside and grootman consents are the words shown, then the button pressed, on its own line', async () => {
    const fs = (await import('../../config/firesides.v0.json')).default as { consent: { wording: string; yes: string } };
    const gm = (await import('../../config/grootman.v0.json')).default as { consent: { wording: string; yes: string } };
    expect(wordings().get('fireside_private')!.wording).toBe(`${fs.consent.wording}\n${fs.consent.yes}`);
    expect(wordings().get('grootman_share')!.wording).toBe(`${gm.consent.wording}\n${gm.consent.yes}`);
  });
});
