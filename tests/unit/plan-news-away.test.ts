import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { planNews } from '../../src/lib/plan-news';

/** F148: the co-signer page can say that his grootman is on a break. */
const answer = (more: object) => (async () => new Response(JSON.stringify({ signedIn: true, sharesFailed: false, grootman: 'Groot_A', brothers: [], shares: [], ...more }))) as unknown as typeof fetch;
describe('plan news: a grootman on a break', () => {
  it('is passed on only when the server says so', async () => {
    expect((await planNews(answer({ grootmanAway: true }))).grootmanAway).toBe(true);
    expect((await planNews(answer({}))).grootmanAway).toBeUndefined();
    expect((await planNews(answer({ grootmanAway: 'yes' }))).grootmanAway).toBeUndefined();
  });
  it('the page that asks him says it', () => {
    expect(fs.readFileSync('src/routes/better-man/plans/cosign/choose/+page.svelte', 'utf8')).toMatch(/\{#if data\.grootmanAway\}<small>He is on a break/);
  });
});
