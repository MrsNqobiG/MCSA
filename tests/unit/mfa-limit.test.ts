import { describe, it, expect } from 'vitest';
import { limited, overLimit } from '../../src/lib/server/http';

/**
 * L51 — the code step's limit counts FAILED codes only. Before, every attempt counted, so a
 * moderator signing in honestly seven times in five minutes was locked out with a correct code.
 */
describe('failure-only limit (L51)', () => {
  it('reading the bucket never counts; six failures lock; other keys are untouched', () => {
    const k = 'mfa:test-' + Math.random();
    for (let i = 0; i < 50; i++) expect(overLimit(k, 6)).toBe(false); // honest sign-ins: read only
    for (let i = 0; i < 6; i++) { expect(overLimit(k, 6)).toBe(false); limited(k, 6, 60_000); } // six wrong codes
    expect(overLimit(k, 6)).toBe(true);
    expect(overLimit('mfa:someone-else-' + Math.random(), 6)).toBe(false);
  });
});
