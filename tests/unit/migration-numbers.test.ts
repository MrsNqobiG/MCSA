import { expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
/** Migrations run in the order of their names. Two with one number run in an order nobody chose, and a merge of two branches makes that without a conflict. */
it('no two migrations have the same number', () => {
  const files = readdirSync('db/migrations').filter((f) => f.endsWith('.sql')), by = Map.groupBy(files, (f) => f.slice(0, 4));
  expect(files.length).toBeGreaterThan(50); expect(files.filter((f) => !/^\d{4}_/.test(f))).toEqual([]);
  expect([...by.values()].filter((f) => f.length > 1)).toEqual([]);
});
it('the demo script gives the USB backup at least as long as the longest gap between two tries', () => {
  const { attemptsAtSeconds: at, jitterFraction, attemptTimeoutMs } = JSON.parse(readFileSync('config/crisis-retry.v0.json', 'utf8')) as { attemptsAtSeconds: number[]; jitterFraction: number; attemptTimeoutMs: number };
  const most = Math.max(...at.slice(1).map((s, i) => s - at[i])) * (1 + jitterFraction) + attemptTimeoutMs / 1000, script = readFileSync('docs/submission/DEMO_SCRIPT.md', 'utf8');
  expect(script).toContain('On the USB backup: start the server again instead. That can take up to four minutes; if the server was off for more than five'); expect(most).toBeLessThanOrEqual(4 * 60); expect(at.at(-1)).toBe(300);
});
