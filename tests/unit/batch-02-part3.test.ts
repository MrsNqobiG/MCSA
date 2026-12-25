// N121 / N122 Community partners: behaviour of the filter module (rewritten 19 Dec 2026 from Gemini's batch 02 part 3;
// the session-feedback, share and referral tests went with their dropped screens).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { DEMO_PARTNERS, PARTNERS_CONFIG, categoryLabel, filterCommunityPartners, partnerById } from '../../src/lib/partners.js';

describe('Community partners (N121, N122)', () => {
  it('lists A to Z and labels every partner "Not a health professional"', () => {
    const all = filterCommunityPartners(DEMO_PARTNERS);
    expect(all.total).toBe(DEMO_PARTNERS.length);
    const names = all.partners.map((p) => p.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    for (const p of all.partners) expect(p.notHealthProfessionalLabel).toBe('Not a health professional');
  });

  it('filters by kind, province and language, alone and combined', () => {
    expect(filterCommunityPartners(DEMO_PARTNERS, { category: 'fitness' }).partners.map((p) => p.id)).toEqual(['partner-fitness-1']);
    expect(filterCommunityPartners(DEMO_PARTNERS, { language: 'isiZulu' }).partners.map((p) => p.id).sort()).toEqual(['partner-coach-1', 'partner-faith-1']);
    const none = filterCommunityPartners(DEMO_PARTNERS, { category: 'fitness', province: 'Gauteng' });
    expect(none.partners).toEqual([]);
    expect(none.hasFilters).toBe(true);
  });

  it('resets hostile, unknown or over-long filter values', () => {
    const hostile = filterCommunityPartners(DEMO_PARTNERS, { category: 'x'.repeat(65), province: '<script>', language: 42 });
    expect(hostile.hasFilters).toBe(false);
    expect(hostile.partners).toHaveLength(DEMO_PARTNERS.length);
  });

  it('looks up by id and names the kind', () => {
    expect(partnerById('partner-faith-1')?.notHealthProfessionalLabel).toBe('Not a health professional');
    expect(partnerById('missing')).toBeNull();
    expect(categoryLabel('coach')).toBe('Life and work coaching');
    expect(categoryLabel('nope')).toBe('');
  });

  it('demo partners are visibly demo and none claims to be verified', () => {
    for (const p of PARTNERS_CONFIG.demoPartners) {
      expect(p.name).toMatch(/^Demo /);
      expect(p).not.toHaveProperty('verified');
    }
    for (const f of ['src/routes/partners/+page.svelte', 'src/routes/partners/[id]/+page.svelte']) {
      const src = fs.readFileSync(f, 'utf8');
      expect(src).toContain('Demo data');
      expect(src.indexOf('<HelpLink />')).toBeLessThan(src.indexOf('<LookPage>'));
      expect(src).not.toMatch(/toast\(/);
    }
  });
});
