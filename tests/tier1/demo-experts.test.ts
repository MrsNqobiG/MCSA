import { describe, it, expect } from 'vitest';

/**
 * L626 (session C, found in the operator's screenshots, 11 Nov): the demo seed made its two experts verified but gave them
 * no professional profile, so A22 (/api/experts) listed nobody and the design's sample experts showed instead. The seed
 * (tools/seed-demo.mjs) runs in every test-database reset (scripts/dev/env.sh reset_db), so this reads the seeded state.
 * Synthetic only: a profession, a years band and languages; never a registration number.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL);
if (!HAVE_DB) console.error('TIER-1 demo-experts SKIPPED: database not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('demo experts are listed (A22)', () => {
  it('both seeded verified experts appear, with a profession and languages, and no registration', async () => {
    const ex = await import('../../src/lib/server/experts');
    const list = await ex.listVerifiedExperts();
    for (const h of ['Dr_Mokoena_demo', 'Dr_Ndlovu_demo']) {
      const e = list.find((x) => x.handle === h);
      expect(e, h + ' listed').toBeTruthy();
      expect(e!.profession.length).toBeGreaterThan(0);
      expect(e!.languages.length).toBeGreaterThan(0);
    }
    expect(JSON.stringify(list)).not.toMatch(/registration|HPCSA \d/i);
  });
});
