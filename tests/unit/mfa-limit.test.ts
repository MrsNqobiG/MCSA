import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { storeAlwaysAnswers } from '../helpers/store-answers';

/**
 * L51 — the code step's limit counts FAILED codes only. Before, every attempt counted, so a
 * moderator signing in honestly seven times in five minutes was locked out with a correct code.
 * L95: the limiter is shared and async (src/lib/server/ratelimit.ts); the same rules hold.
 */
describe('failure-only limit (L51)', () => {
  let limited: typeof import('../../src/lib/server/ratelimit').limited;
  let overLimit: typeof import('../../src/lib/server/ratelimit').overLimit;
  beforeAll(async () => {
    // the real limits, whatever the test runner's scale (L95): the SvelteKit env module is mocked, not process.env
    vi.resetModules();
    vi.doMock('$lib/server/private-env.js', () => ({ env: { ...process.env, RATE_LIMIT_MULTIPLIER: '1' } }));
    ({ limited, overLimit } = await import('../../src/lib/server/ratelimit'));
  });
  beforeEach(async () => storeAlwaysAnswers((await import('../../src/lib/server/ratelimit')).LIMIT_BUDGET_MS)); // L750: with a database here, six is the shared count's limit
  it('reading the bucket never counts; six failures lock; other keys are untouched', async () => {
    const k = 'mfa:test-' + Math.random();
    for (let i = 0; i < 50; i++) expect(await overLimit(k, 6)).toBe(false); // honest sign-ins: read only
    for (let i = 0; i < 6; i++) { expect(await overLimit(k, 6)).toBe(false); await limited(k, 6, 60_000); } // six wrong codes
    expect(await overLimit(k, 6)).toBe(true);
    expect(await overLimit('mfa:someone-else-' + Math.random(), 6)).toBe(false);
  });
});
