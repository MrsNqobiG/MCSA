import { describe, it, expect, vi } from 'vitest';

/**
 * L756: which urgency level each way of asking for help is given. In the real config two of these levels are equal, so a
 * route sent to the wrong setting could pass unseen. Here every setting has its own made-up number: only the right one
 * matches. F284 (operator, 8 Dec): one that nobody assessed has a setting too; a mood tap and a yes to a check-in have none. The numbers mean nothing clinically; the real ones are the clinician's (config/triage.v0.json, unsigned).
 */
vi.mock('../../config/triage.v0.json', () => ({
  default: { sourceDefaults: { help_not_safe: 11, help_other_danger: 12, checkin_heavy: 13, composer_lexicon_match: 14, unassessed: 15 } }
}));
const { defaultTier } = await import('../../src/lib/server/triage');

const SOURCES = ['help', 'checkin', 'composer', 'dm', 'manual'] as const;
const HINTS = ['not_safe', 'other_danger', 'heavy', 'okay', 'check_in_yes', undefined];
const expected = (source: string, hint?: string): number | null =>
  ({ 'help/not_safe': 11, 'help/other_danger': 12, 'checkin/heavy': 13 } as Record<string, number>)[`${source}/${hint}`] ?? (source === 'composer' ? 14 : (source === 'checkin' && hint && !['not_safe', 'other_danger'].includes(hint)) || hint === 'check_in_yes' ? null : 15);

describe('the urgency level each route is given (L756)', () => {
  for (const source of SOURCES) for (const hint of HINTS) {
    const want = expected(source, hint);
    it(`${source} / ${hint ?? 'no hint'}: ${want === null ? 'no level, a person decides' : `its own setting (${want})`}`, () => {
      expect(defaultTier(source, hint)).toBe(want);
    });
  }
});
