import { describe, it, expect } from 'vitest';
import hand from '../../config/screens-612.v0.json' with { type: 'json' };
import tracker from '../../docs/plan/screens-612-tracker.json' with { type: 'json' };

/** L1402: the tracker once stood still for eight days while rows were set by hand, and built screens read as "not found". */
describe('the 612 list and the rows set by hand', () => {
  it('the written list says what each hand-set row says (else run: node tools/screens-612.mjs)', () => {
    const now = new Map(tracker.rows.map((r) => [r.code, `${r.status}: ${r.note}`]));
    const rows = Object.entries(hand.entries as Record<string, { status: string; note?: string }>);
    expect(rows.length).toBeGreaterThan(100);
    expect(rows.filter(([code, r]) => now.get(code) !== `${r.status}: ${r.note ?? ''}`).map(([code]) => code)).toEqual([]);
  });
});
