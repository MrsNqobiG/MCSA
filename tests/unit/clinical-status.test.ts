import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import cfg from '../../config/clinical-rules.v0.json';
import { clinicalStatus, markOf } from '../../src/lib/server/clinical-status';

/** F229 (N71) — no unsigned rule is missing from the list, and nothing reads as signed unless the exact words were. */
describe('what a clinician must sign', () => {
  const read = (f: string) => JSON.parse(readFileSync(`config/${f}`, 'utf8')), one = 'triage.v0.json';
  it('every file that waits for a clinician is on the page', () => {
    const waits = readdirSync('config').filter((f) => f.endsWith('.json') && !f.endsWith('.superseded.json') && readFileSync(`config/${f}`, 'utf8').includes('CLINICIAN-UNSIGNED') && !cfg.notRules.includes(f)), shown = clinicalStatus().map((s) => s.file);
    expect(waits.filter((f) => !shown.includes(f))).toEqual([]); expect(shown.filter((f) => !waits.includes(f))).toEqual([]);
  });
  it('nothing is signed today, because nobody has signed', () => { expect(cfg.signed).toEqual([]); expect(clinicalStatus().filter((s) => s.state !== 'unsigned')).toEqual([]); });
  it('a signature holds for those exact words in that version, and no others', () => {
    const files = Object.fromEntries(cfg.sets.map((s) => [`/config/${s.file}.v1.json`, { a: s.file }])), sig = { file: 'triage.v1.json', by: 'Synthetic Name, psychologist', on: '2026-12-25', words: markOf({ a: 'triage' }) };
    const state = (f: Record<string, unknown>, s = sig) => clinicalStatus(f, [s]).find((x) => x.name.startsWith('How urgent'))!.state;
    expect(state(files)).toBe('signed'); expect(clinicalStatus(files, [sig]).filter((x) => x.state === 'signed')).toHaveLength(1);
    expect(state({ ...files, '/config/triage.v1.json': { a: 'other' } })).toBe('changed'); expect(state({ ...files, '/config/triage.v2.json': { a: 'triage' } })).toBe('changed'); // a newer version is a new thing to sign
    expect(clinicalStatus({ ...files, '/config/triage.v10.json': {}, '/config/triage.v9.json': {} }).find((x) => x.name.startsWith('How urgent'))!.file).toBe('triage.v10.json');
    expect(() => clinicalStatus({})).toThrow('no file for');
  });
  it('the mark on the page is of the file the app runs on', () => { expect(clinicalStatus().find((s) => s.file === one)!.mark).toBe(markOf(read(one))); });
});
