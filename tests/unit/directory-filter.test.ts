// Directory filtering module (src/lib/directory-filter.js): province, language, cost, walk-in/referral and a text query;
// dead records excluded; inputs trimmed and capped at 64 characters. Rewritten 19 Dec 2026: Gemini's test imported a
// function the module does not export, read crisis-line numbers into fixtures, and grepped the /directory page for
// controls it does not have. Fixtures are synthetic and carry no phone numbers.
import { describe, it, expect } from 'vitest';
import {
  clearDirectoryFilters,
  directoryFilterOptions,
  filterDirectoryRecords,
  hasActiveDirectoryFilters,
  normaliseDirectoryFilters
} from '../../src/lib/directory-filter.js';

const RECORDS: import('../../src/lib/directory-filter.js').DirectoryRecord[] = [
  {
    id: 'org-a',
    organisation: 'Synthetic Service A',
    serviceType: 'Counselling',
    status: 'human-verified',
    fields: {
      province: { value: ['Gauteng'] },
      languages: { value: ['English', 'isiZulu'] },
      cost: { value: 'free' },
      walkInOrReferral: { value: 'walk-in' }
    }
  },
  {
    id: 'org-b',
    organisation: 'Synthetic Service B',
    serviceType: 'Legal aid',
    status: 'auto-accepted',
    fields: {
      province: { value: ['Western Cape'] },
      languages: { value: ['English', 'Afrikaans'] },
      cost: { value: 'sliding-scale' },
      walkInOrReferral: { value: 'referral' }
    }
  },
  { id: 'org-dead', organisation: 'Closed Service', status: 'dead', fields: { province: { value: ['Gauteng'] } } }
];

describe('directory filter', () => {
  it('excludes dead records and builds the option lists from live ones', () => {
    const out = filterDirectoryRecords(RECORDS);
    expect(out.totalLive).toBe(2);
    expect(out.items.map((r) => r.id)).toEqual(['org-a', 'org-b']);
    expect(out.hasFilters).toBe(false);
    expect(directoryFilterOptions(RECORDS)).toEqual({
      provinces: ['Gauteng', 'Western Cape'],
      languages: ['Afrikaans', 'English', 'isiZulu'],
      costs: ['free', 'sliding-scale'],
      walkInOrReferral: ['referral', 'walk-in']
    });
  });

  it('filters by cost and walk-in, alone and with province and language', () => {
    expect(filterDirectoryRecords(RECORDS, { cost: 'free' }).items.map((r) => r.id)).toEqual(['org-a']);
    expect(filterDirectoryRecords(RECORDS, { walkInOrReferral: 'referral' }).items.map((r) => r.id)).toEqual(['org-b']);
    expect(filterDirectoryRecords(RECORDS, { province: 'Gauteng', language: 'isiZulu', cost: 'free', walkInOrReferral: 'walk-in' }).items.map((r) => r.id)).toEqual(['org-a']);
    const none = filterDirectoryRecords(RECORDS, { province: 'Gauteng', cost: 'sliding-scale' });
    expect(none.items).toEqual([]);
    expect(none.activeCount).toBe(2);
  });

  it('text query matches organisation, type and fields, case-insensitively', () => {
    expect(filterDirectoryRecords(RECORDS, { query: 'legal' }).items.map((r) => r.id)).toEqual(['org-b']);
    expect(filterDirectoryRecords(RECORDS, { query: 'ISIZULU' }).items.map((r) => r.id)).toEqual(['org-a']);
    expect(filterDirectoryRecords(RECORDS, { query: 'closed' }).items).toEqual([]);
  });

  it('trims and caps inputs at 64 characters; non-strings become empty', () => {
    const f = normaliseDirectoryFilters({ province: '  Gauteng  ', query: 'q'.repeat(80), cost: 42 as unknown as string });
    expect(f.province).toBe('Gauteng');
    expect(f.query).toHaveLength(64);
    expect(f.cost).toBe('');
    expect(hasActiveDirectoryFilters({})).toBe(false);
    expect(hasActiveDirectoryFilters({ language: 'English' })).toBe(true);
    expect(clearDirectoryFilters()).toEqual({ province: '', language: '', cost: '', walkInOrReferral: '', query: '' });
  });
});
