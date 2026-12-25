import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';

// F49: a page without JavaScript was handed the whole storageState(). Playwright fills localStorage by running a script, and
// Firefox never answers one with JavaScript off, so the test hung for its full time in every Firefox run. Cookies are enough.
describe('e2e: a context without JavaScript is given cookies only', () => {
  it('no newContext() takes both javaScriptEnabled: false and a whole storageState()', () => {
    const bad = readdirSync('tests/e2e').filter((f) => f.endsWith('.ts')).flatMap((f) =>
      [...readFileSync('tests/e2e/' + f, 'utf8').matchAll(/newContext\(\{[^;]*?\}\)/gs)].filter(([c]) => /javaScriptEnabled:\s*false/.test(c) && /storageState\(\)/.test(c)).map(() => f));
    expect(bad).toEqual([]);
  });
});
