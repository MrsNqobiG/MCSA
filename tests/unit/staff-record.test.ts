import { expect, it } from 'vitest';
import fs from 'node:fs';
import { globSync } from 'node:fs';
import { NOT_WORK, WORK } from '../../src/lib/server/staff-record';

/** L1143: "My record" says it shows what is recorded about a staff member's work, so a new kind of entry needs words here or a place among the member ones. */
it('every kind of entry the app writes is either shown in words or named as not work', () => {
  const kinds = new Set<string>();
  for (const f of globSync('src/**/*.{ts,js}')) for (const m of fs.readFileSync(f, 'utf8').matchAll(/(?:auditEvent|event|audit|record|log)\w*\([^;\n]*?'([a-z_]+\.[a-z_]+)'/g)) kinds.add(m[1]);
  expect(kinds.size).toBeGreaterThan(60);
  expect([...kinds].filter((k) => !WORK[k] && !NOT_WORK.test(k)).sort()).toEqual([]);
  expect(Object.keys(WORK).filter((k) => NOT_WORK.test(k))).toEqual([]);
});
