import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import Review from '../../src/routes/review/+page.svelte';
import Verify from '../../src/routes/verify/+page.svelte';

/** L794: a staff list that is not all of it says so. */
const text = (page: unknown, data: object) => render(page as never, { props: { form: null, data } } as never).body.replace(/<!--.*?-->/g, '').replace(/\s+/g, ' ');
const review = (shown: number, total: number) => text(Review, { needsWhy: false, legalOpenBanner: '', why: 'x', total, before: 0, here: '', next: total > shown ? '1.a' : null, later: 0, choices: null, items: Array.from({ length: shown }, (_, i) => ({ id: `${i}`, at: '2026-12-25T10:00:00.000Z', categories: [], legalOpen: false, post: null })) });
const man = (i: number, status: string) => ({ accountId: `${i}`, handle: `exp_${i}`, status, profession: 'Counsellor', years: '3-5', languages: [], hasRegistration: false, submittedAt: '2026-12-25T10:00:00.000Z', documents: [] });
const verify = (shown: number, total: number, status = 'pending') => text(Verify, { needsWhy: false, why: 'x', total, items: Array.from({ length: shown }, (_, i) => man(i, status)) });

describe('the distress queue and the expert checks say when more are waiting', () => {
  it('the distress queue', () => {
    // F288: the rest are a page away; nobody is asked to clear men to see others
    expect(review(50, 73)).toContain('Showing 1 to 50 of 73 waiting, longest waiting first.');
    for (const n of [0, 3]) expect(review(n, n)).not.toContain('Showing');
  });
  it('the expert checks', () => {
    expect(verify(50, 73)).toContain('Showing 50 of 73. Those still waiting come first, then those declined before.');
    for (const n of [0, 3]) expect(verify(n, n)).not.toContain('Showing');
  });
  it('a declined man is not said to have applied again: one who does is waiting like anyone else', () => {
    expect(verify(1, 1, 'declined')).toContain('exp_0 (declined, has not applied again)');
    expect(verify(1, 1)).not.toMatch(/\(declined|applied again/);
  });
});
