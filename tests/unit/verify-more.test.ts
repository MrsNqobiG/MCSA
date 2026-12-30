import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import Page from '../../src/routes/verify/+page.svelte';

/** F273: the verification list shows 50 at most. It says how many more men wait, so nobody behind them is forgotten. */
const item = { accountId: '00000000-0000-4000-8000-000000000001', handle: 'synthetic_one', status: 'pending', profession: 'Psychologist', years: '3–5', languages: [], hasRegistration: false, submittedAt: null, seen: 'x', documents: [], before: [], look: null };
const page = (more: number) => render(Page as never, { props: { data: { needsWhy: false, why: 'x', more, items: [item] }, form: null } as never }).body;
describe('the verification list', () => {
  it('says how many more wait, and nothing when that is everybody', () => {
    expect(page(7)).toContain('7 more wait after them'); expect(page(1)).toContain('One more waits after them'); expect(page(0)).not.toContain('data-more');
  });
});
