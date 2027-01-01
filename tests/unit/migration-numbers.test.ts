import { expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
/** Migrations run in the order of their names. Two with one number run in an order nobody chose, and a merge of two branches makes that without a conflict. */
it('no two migrations have the same number', () => {
  const files = readdirSync('db/migrations').filter((f) => f.endsWith('.sql')), by = Map.groupBy(files, (f) => f.slice(0, 4));
  expect(files.length).toBeGreaterThan(50); expect(files.filter((f) => !/^\d{4}_/.test(f))).toEqual([]);
  expect([...by.values()].filter((f) => f.length > 1)).toEqual([]);
});
/** A CHECK list that is written more than once. Each file that wrote it before the newest one did, and had run by then: nothing else may be numbered before the newest. */
const BEFORE: Record<string, string[]> = { ticket_events_kind_check: ['0021_claim_lease.sql', '0052_care_thread_closed.sql'], rooms_tier_known: ['0031_fireside_private_tier.sql'] };
it('a list of allowed words that a later migration writes again keeps every word; and one that lands later with a lower number has the newest words too', () => {
  const lists = new Map<string, { file: string; words: string[] }[]>();
  for (const file of readdirSync('db/migrations').filter((f) => f.endsWith('.sql')).sort()) for (const [, name, words] of readFileSync(`db/migrations/${file}`, 'utf8').replace(/--.*/g, '').matchAll(/ADD CONSTRAINT\s+(\w+)\s+CHECK\s*\(\s*\w+\s+IN\s*\(([^)]*)\)/g)) lists.set(name, [...(lists.get(name) ?? []), { file, words: [...words.matchAll(/'([^']*)'/g)].map((w) => w[1]) }]);
  expect(lists.get('ticket_events_kind_check')!.at(-1)!.words).toEqual(expect.arrayContaining(['pressed_again', 'reopened', 'handed_over']));
  for (const [name, all] of lists) { const last = all.at(-1)!; for (const one of all.slice(0, -1)) { expect(one.words.filter((w) => !last.words.includes(w)), `${last.file} drops a word of ${one.file}`).toEqual([]); if (!BEFORE[name]?.includes(one.file)) expect(last.words.filter((w) => !one.words.includes(w)), `${one.file} runs late on a live database and would take these away`).toEqual([]); } }
});
it('the demo script gives the USB backup at least as long as the longest gap between two tries', () => {
  const { attemptsAtSeconds: at, jitterFraction, attemptTimeoutMs } = JSON.parse(readFileSync('config/crisis-retry.v0.json', 'utf8')) as { attemptsAtSeconds: number[]; jitterFraction: number; attemptTimeoutMs: number };
  const most = Math.max(...at.slice(1).map((s, i) => s - at[i])) * (1 + jitterFraction) + attemptTimeoutMs / 1000, script = readFileSync('docs/submission/DEMO_SCRIPT.md', 'utf8');
  expect(script).toContain('On the USB backup: start the server again instead. That can take up to four minutes; if the server was off for more than five'); expect(most).toBeLessThanOrEqual(4 * 60); expect(at.at(-1)).toBe(300);
});
