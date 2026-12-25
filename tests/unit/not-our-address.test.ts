import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { wordings } from '../../src/lib/server/consent-wording';
import copyDefaults from '../../src/lib/mockup/copy-defaults.json';

/**
 * F72 (operator, 25 Dec 2026): the design gave men a privacy address on a domain that belongs to another organisation.
 * Nothing we show or send a man may name it. The design's own files under docs/ keep it: they are the record, never served.
 */
const NOT_OURS = /mcsa\.org\.za/i;
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const naming = (dir: string) => walk(dir).filter((f) => NOT_OURS.test(fs.readFileSync(f, 'utf8')));

describe('an address that is not ours', () => {
  it('is in nothing the app, its settings or its static files are made from', () => {
    expect(['src', 'config', 'static'].flatMap(naming)).toEqual([]);
  });
  it('is in no built file (when a build exists)', () => {
    expect(fs.existsSync('build') ? naming('build') : []).toEqual([]);
  });
  it('is in no consent wording, and the notice still tells him where he can complain', () => {
    for (const w of wordings().values()) expect(w.wording, w.purpose).not.toMatch(NOT_OURS);
    const notice = wordings().get('notice_read')!.wording;
    expect(notice).toContain('You can complain to the Information Regulator (South Africa) at any time.');
    expect(notice).toContain("Our privacy contact isn't set up yet.");
    expect(notice, 'no address, link or number stands in its place').not.toMatch(/@|https?:|www\.|\.(org|com|co)\b|\d{3}/);
  });
  it('the design\'s words, used if ours are ever missing, keep the Regulator and lose the address', () => {
    expect(copyDefaults.popiaFooter).toContain('Information Regulator (South Africa)');
    expect(copyDefaults.popiaFooter).not.toMatch(/@|Information Officer|Full notice/);
  });
});
