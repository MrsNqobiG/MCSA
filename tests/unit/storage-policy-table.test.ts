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
it('the row about an early press says what he reads above the question, as the app says it (gate 19: 11, 14, 17)', () => {
  const { additions } = JSON.parse(fs.readFileSync('config/copy-overrides.v0.json', 'utf8')), early = rows.filter((c) => /An early "I'm not safe" press/.test(c[0])); expect(early).toHaveLength(1);
  expect(additions.askNowEarly.value).toContain('has not been sent'); expect(additions.askNowGone.value).toContain('Nobody is signed in');
  const row = early[0].join(' | '); expect(row).toContain('has not been sent'); expect(row).toContain('nobody is signed in'); expect(row).not.toMatch(/nobody has been told/i);
});
it('what the operator decided about a kept request is not called a proposal of the build (gate 19: 3)', () => {
  for (const f of ['src/lib/kept-ask.js', 'docs/quality/signoff/clinician-crisis-path.md', 'docs/safety/stpa-crisis-path.md', 'docs/gate0/05-device-storage-policy.md']) { const s = fs.readFileSync(f, 'utf8'); expect(s, f).toContain('Take him to help'); expect(s, f).not.toMatch(/ask(ed|ing)[^.]{0,80}is the build's (own )?proposal/i); }
});
