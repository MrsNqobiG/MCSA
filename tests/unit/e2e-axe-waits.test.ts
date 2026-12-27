import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

// main's in-page patch (L761) and the tests of that patch use the plain check on purpose
const PLAIN = ['tests/e2e/axe-in-page.spec.ts', 'tests/e2e/axe-in-page.ts', 'tests/e2e/axe-waits.spec.ts'];

/** G66: an axe check that skips the wait measures a button half-way through its fade and fails at random on mobile Safari. */
describe('G66: axe checks', () => {
  it('every browser test uses the one that waits for fades', () => {
    const specs = fs.globSync('tests/e2e/**/*.ts').filter((f) => !f.endsWith('axe.ts')).map((f) => [f, fs.readFileSync(f, 'utf8')]);
    expect(specs.filter(([, s]) => s.includes('@axe-core/playwright')).map(([f]) => f).sort()).toEqual(PLAIN);
    expect(specs.filter(([, s]) => s.includes("from './axe'")).length).toBeGreaterThan(30);
  });
  it('it waits first, then measures', () => {
    expect(fs.readFileSync('tests/e2e/axe.ts', 'utf8')).toMatch(/CSSTransition[\s\S]*finished[\s\S]*super\.analyze\(\)/);
  });
});
