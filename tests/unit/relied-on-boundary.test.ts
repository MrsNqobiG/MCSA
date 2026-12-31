// L1012 — planted faults in what a man relies on: directory numbers, typed numbers, and the words on the help card.
// No number is typed here (the check would stop it, rightly): each is made of zeros.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { afterAll, describe, expect, it } from 'vitest';
import { caught, clean, sandbox, type Run } from './gate-sandbox';

const root = path.resolve(__dirname, '..', '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'relied-on-'));
afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));
const run = (file: string, env: Record<string, string> = {}): Run => {
  const r = spawnSync(process.execPath, [path.join(root, file)], { cwd: root, encoding: 'utf8', env: { ...process.env, ...env } });
  return { status: r.status, out: r.stdout + r.stderr };
};
const zeros = (...n: number[]) => n.map((x) => '0'.repeat(x)).join(' ');

describe('extraction-accuracy: a directory number is published only after a person dialled that number', () => {
  const ONE = zeros(3, 3, 4), TWO = zeros(4, 3, 3);
  const dial = (over = {}) => ({ recordId: 'r1', field: 'number:voice', extractedValue: ONE, confidence: null, rule: null, dialled: true, verdict: 'correct', correctedValue: null, initials: 'AB', verifiedAt: '2026-01-01T00:00:00Z', secondsSpent: null, ...over });
  const shown = (over = {}) => ({ value: ONE, kind: 'voice', dialledOn: '2026-01-01T00:00:00Z', dialledBy: 'AB', ...over });
  let n = 0;
  const audit = (verified: unknown[], numbers: unknown[]) => {
    const dir = path.join(tmp, `d${n++}`);
    fs.mkdirSync(dir);
    const put = (f: string, x: unknown) => fs.writeFileSync(path.join(dir, f), JSON.stringify(x));
    put('records.json', [{ id: 'r1', contactNumbers: [], ...Object.fromEntries(['province', 'languages', 'cost', 'hours', 'walkInOrReferral'].map((f) => [f, { value: null }])) }]);
    put('verified.json', verified);
    put('published.json', [{ id: 'r1', status: 'human-verified', numberState: 'dialled', numbers, fields: {} }]);
    return run('scripts/audit/extraction-accuracy.mjs', { DIRECTORY_DATA_DIR: dir, DIRECTORY_REPORT_DIR: path.join(dir, 'out') });
  };
  it('passes the number that was dialled, and one the person corrected', () => {
    clean(audit([dial()], [shown()]));
    clean(audit([dial({ verdict: 'corrected', correctedValue: TWO })], [shown({ value: TWO })]));
  });
  it.each<[string, unknown[], unknown[]]>([
    ['a second number that nobody dialled', [dial()], [shown(), shown({ value: TWO })]],
    ['other digits than the ones dialled', [dial()], [shown({ value: TWO })]],
    ['the old number after a correction', [dial({ verdict: 'corrected', correctedValue: TWO })], [shown()]],
    ['a call line that was only tried as WhatsApp', [dial({ field: 'number:whatsapp' })], [shown()]],
    ['the name of somebody who did not dial it', [dial()], [shown({ dialledBy: 'CD' })]],
    ['another day than the day it was dialled', [dial()], [shown({ dialledOn: '2026-02-01T00:00:00Z' })]]
  ])('catches %s, and does not print it', (_, verified, numbers) => {
    const r = audit(verified, numbers);
    caught(r, 'r1');
    expect(r.out).not.toContain(ONE);
    expect(r.out).not.toContain(TWO);
  });
});

describe('no-typed-numbers', () => {
  const scan = (text: string, file = 'src/lib/a.ts') => sandbox('no-typed-numbers', { [file]: text });
  it('passes counts, dates, ids and codes', () => clean(scan(`export const a = [1000, 2026, '2026-01-01', 'L1012', 0.${'0'.repeat(9)}1, '00000000-0000-4000-8000-${'0'.repeat(12)}', 60_000];\n`)));
  it.each<[string, string, string?]>([
    ['ten digits in one piece', `export const a = '${'0'.repeat(10)}';`],
    ['the international form', `export const a = '+27 ${zeros(2, 3, 4)}';`],
    ['the international form in one piece', `export const a = '+27${'0'.repeat(9)}';`],
    ['dots between the digits', `export const a = '${zeros(3, 3, 4).replace(/ /g, '.')}';`],
    ['brackets round the code', `export const a = '(${zeros(3)}) ${zeros(3, 4)}';`],
    ['a short code under the name of a number', `export const line = { number: '${zeros(5)}' };`],
    ['a settings file', `line: ${zeros(3, 3, 4)}\n`, 'config/a.yml'],
    ['a hand-written file beside the made ones', `export const a = '${zeros(3, 3, 4)}';`, 'src/lib/mockup/extra.ts']
  ])('catches %s', (_, text, file = 'src/lib/a.ts') => caught(scan(text, file), file));
});

describe('the words on the help card carry no number', () => {
  const href = (JSON.parse(fs.readFileSync(path.join(root, 'docs/extracted/crisis-lines.json'), 'utf8')) as { href: string }[])[0].href;
  const make = (value: string) => {
    const file = path.join(tmp, 'o.json');
    fs.writeFileSync(file, JSON.stringify({ overrides: [{ match: { href }, field: 'what', value, source: 's', verifiedOn: '2026-01-01', verifiedBy: 'b' }] }));
    return run('tools/gen-crisis-card.mjs', { CRISIS_OVERRIDES_PATH: file, CRISIS_OUT_DIR: path.join(tmp, 'out') });
  };
  it('takes words, with an hour or a day in them', () => { clean(make('Open 24/7, every day.')); clean(make('Open 08:00 to 17:00.')); });
  it.each([
    ['dots', `Call ${Array(5).fill('0').join('.')} instead.`],
    ['other signs', 'Call (0)0/0(0)0.'],
    ['digits of another script', `Call ${'\u0660'.repeat(5)} instead.`]
  ])('refuses a number with %s', (_, words) => caught(make(words), 'no number in the text'));
});

describe('i18n-coverage: the words of the help button in other languages', () => {
  const DATA = 'src/lib/generated/i18n.data.json', CARD = 'src/lib/generated/crisis-card.html';
  const read = (f: string) => fs.readFileSync(path.join(root, f), 'utf8');
  const scan = (change: (s: Record<string, unknown>) => void, card = read(CARD)) => {
    const d = JSON.parse(read(DATA));
    change(d.strings.isiZulu.help);
    return sandbox('i18n-coverage', { [DATA]: JSON.stringify(d), [CARD]: card + `<i>${d.strings.isiZulu.help.display}</i>` });
  };
  it('passes the words as they are, and words a named person reviewed', () => {
    clean(scan(() => {}));
    clean(scan((s) => Object.assign(s, { review: 'REVIEWED', reviewedBy: 'A Reviewer', reviewedOn: '2026-01-01', display: s.value })));
  });
  it.each<[string, (s: Record<string, unknown>) => void]>([
    ['reviewed by nobody', (s) => Object.assign(s, { review: 'REVIEWED', display: s.value })],
    ['reviewed on no real day', (s) => Object.assign(s, { review: 'REVIEWED', reviewedBy: 'A Reviewer', reviewedOn: '2026-02-31', display: s.value })],
    ['reviewed in a month that does not exist', (s) => Object.assign(s, { review: 'REVIEWED', reviewedBy: 'A Reviewer', reviewedOn: '2026-13-01', display: s.value })],
    ['another sentence with the mark', (s) => Object.assign(s, { display: 'Something else*' })]
  ])('catches words %s', (_, change) => caught(scan(change), 'isiZulu.help'));
});
