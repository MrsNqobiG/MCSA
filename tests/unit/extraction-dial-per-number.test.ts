// CI-N1/N2 (corrector A, 19 Dec 2026): the "corrected" half of the per-number dial rule, which the attack file does not
// seed. When a human corrects a number, the published value must be the CORRECTED one; the wrong extracted value must
// not publish. Synthetic zeros only.
import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(__dirname, '..', '..');
const Z = (n: number) => '0'.repeat(n);
const WRONG = Z(10), RIGHT = `${Z(3)} ${Z(3)} ${Z(4)}`;
const empty = { value: null, confidence: null, rule: null, raw: null };
const records = [{ id: 'syn-c', organisation: 'Synthetic', contactNumbers: [{ kind: 'voice', value: WRONG, confidence: 0.9, rule: 'tel-link' }], province: empty, languages: empty, cost: empty, hours: empty, walkInOrReferral: empty }];
const verified = [{ recordId: 'syn-c', field: 'number:voice', extractedValue: WRONG, dialled: true, verdict: 'corrected', correctedValue: RIGHT, initials: 'AB', confidence: 0.9, secondsSpent: null }];
const pub = (value: string, dialledBy = 'AB') => [{ id: 'syn-c', status: 'human-verified', numberState: 'dialled', fields: {}, numbers: [{ value, kind: 'voice', dialledBy, dialledOn: '2026-12-01' }] }];

function run(published: unknown) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dial-per-number-'));
  try {
    fs.writeFileSync(path.join(dir, 'records.json'), JSON.stringify(records));
    fs.writeFileSync(path.join(dir, 'verified.json'), JSON.stringify(verified));
    fs.writeFileSync(path.join(dir, 'published.json'), JSON.stringify(published));
    const r = spawnSync(process.execPath, [path.join(root, 'scripts/audit/extraction-accuracy.mjs')], { cwd: root, encoding: 'utf8', env: { PATH: process.env.PATH ?? '', DIRECTORY_DATA_DIR: dir, DIRECTORY_REPORT_DIR: dir } });
    return { status: r.status, out: (r.stdout ?? '') + (r.stderr ?? '') };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

describe('extraction-accuracy — a corrected number', () => {
  it('publishing the corrected value passes', () => expect(run(pub(RIGHT)).status).toBe(0));
  it('publishing the wrong extracted value fails', () => {
    const r = run(pub(WRONG));
    expect(r.status, r.out).toBe(1);
    expect(r.out).toContain('syn-c: number published without a recorded human dial of that exact number');
  });
  it('a dial signed by other initials than the row records fails', () => expect(run(pub(RIGHT, 'XY')).status).toBe(1));
});
