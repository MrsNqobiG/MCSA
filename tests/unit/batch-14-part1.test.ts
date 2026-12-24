// better-man-more.js (BM-24, BM-45 copy; the synthetic events and link-ups the Events screens read). Reviewed 19 Dec 2026.
import { describe, it, expect } from 'vitest';
import { BETTER_MAN_MORE, filterEventsCatalogue, validateLinkupProposal } from '../../src/lib/better-man-more.js';

describe('Man Power terms and the brother\'s fund copy', () => {
  it('keeps the decided Man Power rules and leaves the legal and company facts open', () => {
    const t = BETTER_MAN_MORE.manPowerTerms;
    expect(t.clauses.join(' ')).toMatch(/At most 25 a day/);
    expect(t.clauses.join(' ')).toMatch(/challenge score/);
    expect(t.legalStatus).toMatch(/A lawyer has not checked/);
    expect(t.runBy).toMatch(/will be named here/);
  });
  it('says plainly that asking the fund is not connected', () => {
    expect(BETTER_MAN_MORE.brothersFund.notConnected).toMatch(/nothing was sent/);
  });
  it('carries no invented resources, demo pros or real-organisation links', () => {
    const all = JSON.stringify(BETTER_MAN_MORE);
    expect(all).not.toMatch(/ncr\.org\.za|heartlines|growthPros|"resources"/);
  });
});

describe('events (synthetic) and link-ups', () => {
  it('every event is marked synthetic', () => {
    for (const e of BETTER_MAN_MORE.events) expect(e.title).toMatch(/\(Synthetic\)/);
  });
  it('filters by province and keeps online events in every province', () => {
    const r = filterEventsCatalogue(BETTER_MAN_MORE.events, { province: 'Gauteng' });
    expect(r.items.every((e) => e.province === 'Gauteng' || e.province === 'National (Online)')).toBe(true);
    expect(r.hasFilters).toBe(true);
    expect(filterEventsCatalogue(BETTER_MAN_MORE.events).items.length).toBe(BETTER_MAN_MORE.events.length);
  });
  it('a link-up needs a public venue and sane lengths', () => {
    expect(validateLinkupProposal({ venue: 'Library steps', when: 'Sat 10:00', isPublicVenue: false })).toEqual({ ok: false, reason: 'public_venue_required' });
    expect(validateLinkupProposal({ venue: 'ab', when: 'Sat 10:00', isPublicVenue: true })).toEqual({ ok: false, reason: 'bad_venue' });
    const ok = validateLinkupProposal({ venue: 'Library steps', when: 'Sat 10:00', isPublicVenue: true });
    expect(ok).toMatchObject({ ok: true, requiresGuideApproval: true, usesGps: false, heavyWords: false });
  });
});
