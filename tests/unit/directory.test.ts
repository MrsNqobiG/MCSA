import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import lines from '../../docs/extracted/crisis-lines.json';
// @ts-expect-error plain JS tool
import { parsePage } from '../../tools/extract-directory.mjs';
// @ts-expect-error plain JS schema
import { extractedRecord } from '../../src/lib/directory-schema.js';

/**
 * Block X — the deterministic extractor and the human verification loop, on a SYNTHETIC page.
 * No number is typed here: the fixture borrows number SHAPES from docs/extracted/crisis-lines.json
 * (CLAUDE.md: never type a helpline number). Nothing is fetched.
 */
const ROOT = path.resolve(__dirname, '..', '..');
const voice = lines.find((l) => l.href.startsWith('tel:'))!;
const wa = lines.find((l) => l.href.includes('wa.me'))!;
const [, other, decoy] = lines.filter((l) => l.href.startsWith('tel:') && l.number.length > 8);
const PAGE = `<html><head><title>Synthetic Support Centre</title><style>.x{}</style><script>var n="${decoy.number}"</script></head><body>
<h1>Synthetic Support Centre</h1><p>Call us: <a href="${voice.href}">${voice.number}</a> or WhatsApp <a href="${wa.href}">chat</a>.</p>
<p>Our other office: ${other.number}</p>
<p>Monday to Friday 8am – 4:30pm. Walk-ins welcome. Counselling is free of charge.</p>
<p>Services available in English, isiZulu and Sesotho. We are based in Gauteng.</p></body></html>`;

describe('deterministic directory extraction', () => {
  const out = parsePage(PAGE);

  it('reads numbers from links and text, ranks them by rule strength, and ignores script content', () => {
    const byValue = Object.fromEntries(out.contactNumbers.map((n: { value: string }) => [n.value.replace(/\D/g, ''), n]));
    expect(byValue[voice.number.replace(/\D/g, '')]).toMatchObject({ kind: 'voice', rule: 'tel-link+text-pattern', confidence: 0.95 });
    expect(byValue[other.number.replace(/\D/g, '')]).toMatchObject({ kind: 'voice', rule: 'text-pattern', confidence: 0.6 });
    expect(out.contactNumbers.some((n: { kind: string }) => n.kind === 'whatsapp')).toBe(true);
    expect(byValue[decoy.number.replace(/\D/g, '')]).toBeUndefined(); // it appeared only inside a <script>
  });

  it('extracts the non-contact fields with the raw text beside each', () => {
    expect(out.hours.value).toMatch(/Monday to Friday 8am/);
    expect(out.cost).toMatchObject({ value: 'free', rule: 'free-phrase' });
    expect(out.walkInOrReferral.value).toBe('walk-in');
    expect(out.languages).toMatchObject({ value: ['English', 'Sesotho', 'isiZulu'], rule: 'language-list-with-cue' });
    expect(out.province.value).toEqual(['Gauteng']);
    for (const f of ['hours', 'cost', 'walkInOrReferral', 'languages', 'province']) expect(out[f].raw.length).toBeGreaterThan(0);
  });

  it('never guesses: a page that says nothing yields nulls, and a contradictory page yields null', () => {
    const empty = parsePage('<html><title>x</title><body><p>Welcome.</p></body></html>');
    for (const f of ['hours', 'cost', 'walkInOrReferral', 'languages', 'province']) expect(empty[f]).toEqual({ value: null, confidence: null, rule: null, raw: null });
    expect(empty.contactNumbers).toEqual([]);
    expect(parsePage('<p>Walk-ins welcome. Referral required for psychiatry.</p>').walkInOrReferral.value).toBeNull();
  });
});

describe('verification loop and publication rules', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcsa-dir-'));
  const env = { PATH: process.env.PATH ?? '', DIRECTORY_DATA_DIR: dir, DIRECTORY_GEN_PATH: path.join(dir, 'gen.json'), DIRECTORY_REPORT_DIR: dir };
  const tool = (...args: string[]) => execFileSync(process.execPath, args, { cwd: ROOT, env, stdio: 'pipe' }).toString();
  const record = extractedRecord.parse({ id: 'synthetic-centre', organisation: 'Synthetic Support Centre', serviceType: 'synthetic', ...parsePage(PAGE), sourceUrl: 'https://example.invalid/', sourceContentHash: 'a'.repeat(64), extractedAt: '2026-09-22T10:00:00.000Z', extractionMethod: 'deterministic-v1', status: 'extracted' });
  fs.writeFileSync(path.join(dir, 'records.json'), JSON.stringify([record]));
  const csv = () => fs.readFileSync(path.join(dir, 'verify.csv'), 'utf8').trimEnd().split('\n');
  const fill = (fn: (cols: string[], field: string) => string[] | null) => {
    const [head, ...rows] = csv();
    fs.writeFileSync(path.join(dir, 'verify.csv'), [head, ...rows.map((r) => { const cols = r.match(/("([^"]|"")*"|[^,]*)(,|$)/g)!.slice(0, 14).map((c) => c.replace(/,$/, '')); const next = fn(cols, cols[2]); return (next ?? cols).join(','); })].join('\n') + '\n');
  };

  it('publishes nothing before a human has verified anything', () => {
    tool('tools/directory-verify.mjs', 'export');
    tool('tools/directory-verify.mjs', 'import');
    expect(JSON.parse(fs.readFileSync(path.join(dir, 'published.json'), 'utf8'))).toEqual([]);
    expect(tool('scripts/audit/extraction-accuracy.mjs')).toMatch(/PASS/);
    expect(fs.readFileSync(path.join(dir, 'extraction-accuracy.md'), 'utf8')).toContain('**n = 0.**');
  });

  it('refuses a number marked correct that was never dialled, and refuses edited machine columns', () => {
    fill((c, f) => (f === 'number:voice' ? [...c.slice(0, 8), 'n', 'correct', '', 'ab', '2026-09-23T09:00:00Z', ''] : null));
    expect(() => tool('tools/directory-verify.mjs', 'import')).toThrow(/only be marked correct after it was dialled/);
    tool('tools/directory-verify.mjs', 'export');
    fill((c, f) => (f === 'cost' ? ['synthetic-centre', c[1], 'cost', 'R5', ...c.slice(4, 8), '', 'correct', '', 'ab', '2026-09-23T09:00:00Z', ''] : [...c.slice(0, 8), '', '', '', '', '', '']));
    expect(() => tool('tools/directory-verify.mjs', 'import')).toThrow(/machine column/);
  });

  it('fully verified: only dialled numbers are published, a dead line is counted as correct-but-dead', () => {
    fs.rmSync(path.join(dir, 'verify.csv'));
    tool('tools/directory-verify.mjs', 'export');
    let seenVoice = 0;
    fill((c, f) => {
      const human = f === 'number:voice' ? (seenVoice++ === 0 ? ['y', 'correct', ''] : ['y', 'dead', '']) : f === 'number:whatsapp' ? ['n', 'wrong', ''] : ['', 'correct', ''];
      return [...c.slice(0, 8), ...human, 'ab', '2026-09-23T09:00:00Z', '60'];
    });
    tool('tools/directory-verify.mjs', 'import');
    const [pub] = JSON.parse(fs.readFileSync(path.join(dir, 'published.json'), 'utf8'));
    expect(pub).toMatchObject({ status: 'human-verified', numberState: 'dialled', verifiedBy: 'AB' });
    expect(pub.numbers).toHaveLength(1);
    expect(pub.numbers[0]).toMatchObject({ dialledBy: 'AB' });
    expect(Object.values(pub.fields).every((x) => (x as { state: string }).state === 'human-verified')).toBe(true);
    expect(tool('scripts/audit/extraction-accuracy.mjs')).toMatch(/PASS/);
    const report = fs.readFileSync(path.join(dir, 'extraction-accuracy.md'), 'utf8');
    expect(report).toContain('line was dead when dialled: 1 of 3');
    expect(report).toContain('too few for a rate');
    expect(report).not.toMatch(/\d%\)/);
  });

  it('the audit fails a hand-made published number', () => {
    const p = JSON.parse(fs.readFileSync(path.join(dir, 'published.json'), 'utf8'));
    fs.writeFileSync(path.join(dir, 'verified.json'), '[]');
    fs.writeFileSync(path.join(dir, 'published.json'), JSON.stringify(p));
    expect(() => tool('scripts/audit/extraction-accuracy.mjs')).toThrow(/without a recorded human dial/);
  });
});
