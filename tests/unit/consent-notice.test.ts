import { describe, it, expect } from 'vitest';
import { wordings } from '../../src/lib/server/consent-wording';
import copyOverrides from '../../config/copy-overrides.v0.json';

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
  it('the other acknowledgements are unchanged (their versions depend only on their own labels)', () => {
    expect(wordings().get('attest_18_plus')!.wording).not.toContain('Responsible party');
  });
});
