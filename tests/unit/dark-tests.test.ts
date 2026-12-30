import { expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';

/** F416: the app turns dark by its own switch, not by the phone's. A browser test that sets the phone's colour scheme checks light twice. */
it('no browser test asks for dark through the phone\'s own setting', () => {
  const at = readdirSync('tests/e2e').filter((f) => f.endsWith('.ts') && f !== 'targets.ts' && /colorScheme/.test(readFileSync(`tests/e2e/${f}`, 'utf8')));
  expect(at, 'use turn(page, "dark") from tests/e2e/targets.ts').toEqual([]);
  const app = ['src/app.html', 'static/theme-boot.js'].filter((f) => /prefers-color-scheme/.test(readFileSync(f, 'utf8')));
  expect(app, 'the app follows the phone now: this rule no longer holds').toEqual([]);
});
