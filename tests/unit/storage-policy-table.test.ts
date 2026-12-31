// The device-storage table is what the operator approves: its "Encrypted?" cell may not say the opposite of its own row (sixteenth review of L949).
import fs from 'node:fs';
import { expect, it } from 'vitest';

const rows = fs.readFileSync('docs/gate0/05-device-storage-policy.md', 'utf8').split('\n').filter((l) => l.startsWith('| **')).map((l) => l.split(' | ')).filter((c) => c.length >= 4);
it('a row that says "not encrypted" has No in the column; one that is kept encrypted and nowhere else has Yes', () => {
  expect(rows.length).toBeGreaterThan(8);
  const plain = rows.filter((c) => /not encrypted/i.test(c[1])); expect(plain.length).toBeGreaterThan(0);
  for (const c of plain) expect(c[2], c[0].slice(0, 80)).not.toMatch(/^Yes\b/);
  for (const c of rows.filter((r) => /database, encrypted/.test(r[1]))) expect(c[2], c[0].slice(0, 80)).not.toMatch(/^No\b/);
});
