import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import { letters } from '../e2e/made-up';

/** F367: a random name typed into a box that refuses phone numbers must never look like one. */
it('a made-up name has letters only, and the tests that type names on the study and partner pages use it', () => {
  for (let i = 0; i < 200; i++) expect(letters()).toMatch(/^[a-z]{8}$/);
  const typed = readdirSync('tests/e2e').filter((f) => f.endsWith('.spec.ts')).map((f) => [f, readFileSync(`tests/e2e/${f}`, 'utf8')] as const).filter(([, s]) => /getByLabel\('(Name men will see|Name of the)/.test(s));
  expect(typed.length).toBeGreaterThan(1); for (const [f, s] of typed) expect(s, f).not.toMatch(/randomBytes\(\d\)\.toString\('hex'\)/);
});
