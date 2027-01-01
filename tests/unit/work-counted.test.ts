import { it, expect } from 'vitest';
import fs from 'node:fs';

/** L1002: work that is started and not waited for must be counted (finishing or background, shutdown.ts), or a server that stops cuts it off unseen. */
it('no server file starts uncounted work', () => {
  const files = fs.readdirSync('src/lib/server', { recursive: true }).map(String).filter((f) => /\.(ts|js)$/.test(f) && f !== 'shutdown.ts');
  expect(files.length).toBeGreaterThan(50);
  expect(files.filter((f) => /void \(async/.test(fs.readFileSync('src/lib/server/' + f, 'utf8')))).toEqual([]);
});
