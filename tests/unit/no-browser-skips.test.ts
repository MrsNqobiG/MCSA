import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/** F129: CI counts a skipped test as not passed. A test only one engine can run goes in its own file, listed in playwright.config.ts. */
describe('no test is skipped by browser name', () => {
  it('holds for every e2e spec', () => {
    const bad = fs.readdirSync('tests/e2e').filter((f) => f.endsWith('.spec.ts'))
      .filter((f) => /test\.(skip|fixme)\([^)]*browserName/.test(fs.readFileSync('tests/e2e/' + f, 'utf8')));
    expect(bad).toEqual([]);
  });
});
