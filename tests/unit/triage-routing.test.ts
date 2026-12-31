import { describe, it, expect, vi } from 'vitest';

/**
 * L756: which urgency level each way of asking for help is given. In the real config two of these levels are equal, so a
 * route sent to the wrong setting could pass unseen. Here every setting has its own made-up number: only the right one
 * matches. The numbers mean nothing clinically; the real ones are the clinician's (config/triage.v0.json, unsigned).
 */
vi.mock('../../config/triage.v0.json', () => ({
  default: { sourceDefaults: { help_not_safe: 11, help_other_danger: 12, checkin_heavy: 13, composer_lexicon_match: 14 } }
}));
const { defaultTier, insertTicket } = await import('../../src/lib/server/triage');

const SOURCES = ['help', 'checkin', 'composer', 'dm', 'manual'] as const;
const HINTS = ['not_safe', 'other_danger', 'heavy', 'okay', undefined];
const expected = (source: string, hint?: string): number | null =>
  ({ 'help/not_safe': 11, 'help/other_danger': 12, 'checkin/heavy': 13 } as Record<string, number>)[`${source}/${hint}`] ?? (source === 'composer' ? 14 : null);

describe('the urgency level each route is given (L756)', () => {
  for (const source of SOURCES) for (const hint of HINTS) {
    const want = expected(source, hint);
    it(`${source} / ${hint ?? 'no hint'}: ${want === null ? 'no level, a person decides' : `its own setting (${want})`}`, () => {
      expect(defaultTier(source, hint)).toBe(want);
    });
  }
});

describe('what the first line of a request keeps, in the clear (L942)', () => {
  const kept = async (o: object) => { const q = vi.fn(async (sql: string, _p?: unknown[]) => ({ rows: sql.includes('INSERT INTO clinical.crisis_tickets') ? [{ id: 't' }] : [] })); await insertTicket({ query: q } as never, { raisedBy: 'me', ...o } as never); return JSON.parse(String(q.mock.calls.find(([s]) => s.includes("'created'"))![1]![1])); };
  it('never the mood of a check-in, which is stored encrypted only; the button of a help request, because the messages open by it', async () => {
    for (const hint of ['heavy', 'okay']) expect(await kept({ source: 'checkin', hint })).toEqual({ source: 'checkin', tier: hint === 'heavy' ? 13 : null });
    for (const hint of ['not_safe', 'other_danger']) expect(await kept({ source: 'help', hint })).toMatchObject({ source: 'help', hint });
  });
});
