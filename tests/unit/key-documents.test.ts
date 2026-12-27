import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/** L942: after a key leak a person opens these pages. Two of them still said keys can't be changed, after the tool existed. */
const read = (p: string) => fs.readFileSync(p, 'utf8');
const RUNBOOK = 'docs/runbooks/field-key-rotation.md';

describe('what the documents say about changing the encryption key is true', () => {
  it.each(['docs/HANDOVER.md', 'docs/runbooks/backup-restore.md'])('%s leads to the runbook and never says it is not built', (p) => {
    expect(read(p)).toContain(RUNBOOK);
    expect(read(p)).not.toMatch(/rotation is not built|no re-encryption tool/i);
  });
  it('the security map and the summary do not call the new format unused', () => {
    for (const p of ['docs/standards/asvs-5.0-map.md', 'docs/submission/TECHNICAL_SUMMARY.md']) expect(read(p)).not.toMatch(/no call site uses it|does not record which key|rotation is not built/i);
  });
  it('no document claims more than is true: which values are tied to their row, and what a check of the keys can see', () => {
    expect(read('docs/standards/asvs-5.0-map.md')).not.toMatch(/no purpose binding|carry no type or purpose/i);
    expect(read('docs/submission/TECHNICAL_SUMMARY.md')).toMatch(/Values written by earlier versions get both only when a tool re-seals them/);
    expect(read(RUNBOOK)).toMatch(/It can't see a wrong key when no staff/);
    expect(read('docs/runbooks/breach.md')).toContain('field.reseal_started');
  });
  it('the deploy guide says how far back a rollback may go', () => expect(read('docs/DEPLOY.md')).toMatch(/do not roll back to a version from before the sealed field format/));
  it('the runbook names every setting and option that exists, keeps retired keys for old backups, and adds a key everywhere before using it', () => {
    const book = read(RUNBOOK), tool = read('tools/rekey-fields.mjs');
    for (const option of book.match(/--[a-z]+/g) ?? []) expect(tool, option).toContain(option.slice(2));
    expect(book).toMatch(/Keep a retired key offline until the last backup/);
    expect(book.indexOf('FIELD_ACTIVE_KEY_ID=1`')).toBeGreaterThan(0);
    expect(book.indexOf('FIELD_ACTIVE_KEY_ID=1`')).toBeLessThan(book.indexOf('FIELD_ACTIVE_KEY_ID=2`'));
  });
});
