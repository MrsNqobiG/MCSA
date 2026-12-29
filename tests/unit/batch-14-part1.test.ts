// better-man-more.js (BM-24, BM-45 copy; the synthetic events and link-ups the Events screens read). Reviewed 19 Dec 2026.
import { describe, it, expect } from 'vitest';
import manPower from '../../config/man-power.v0.json';
import seed from '../../docs/extracted/seed-data.json';
import fund from '../../config/brothers-fund.v0.json';
import TERMS from '../../config/man-power-terms.v0.json';
import { BETTER_MAN_MORE, filterEventsCatalogue, validateLinkupProposal } from '../../src/lib/better-man-more.js';

describe('Man Power config', () => {
  it('knows how many steps each Learn track has (a finished track earns, a step does not)', () => {
    expect(manPower.learnTracks).toEqual(Object.fromEntries(seed.TRACKS.map((t) => [t.id, t.steps.length])));
  });
});

describe('Man Power terms and the brother\'s fund copy', () => {
  it('keeps the decided Man Power rules and leaves the legal and company facts open', () => {
    const t = TERMS.manPowerTerms;
    expect(t.clauses.join(' ')).toMatch(/At most 25 a day/);
    expect(t.clauses.join(' ')).toMatch(/challenge score/);
    expect((TERMS as { _refs: Record<string, string> })._refs.manPowerTermsNote).toMatch(/LEGAL-UNSIGNED.*NEEDS-SOURCE/); // the marks are for us
    expect(JSON.stringify(t)).not.toMatch(/⟦|UNSIGNED|NEEDS-SOURCE/); // and never on a man's screen
  });
  it('the fund says when it is empty, who sees a request, and what a named brother is told (F15)', () => {
    const f = fund;
    expect(f.empty).toMatch(/asking is closed/);
    expect(f.privacyNote).toBe('Only staff see who asked.');
    expect(f.named).toMatch(/hears only of a yes, and we never tell him who named him/);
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
