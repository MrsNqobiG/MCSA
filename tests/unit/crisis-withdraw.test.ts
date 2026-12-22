// L132 (worklist #22, S-153; operator 8 Nov, decision 9): a wrong crisis row is withdrawn at once — only on a recorded
// failed check by a person; the other rows stay; the card can never be empty. Written first. The generator runs into a
// temporary directory (CRISIS_OUT_DIR) so the real card is never touched. Numbers are read from the extracted file,
// never typed here.
import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..', '..');
const GEN = path.join(ROOT, 'tools', 'gen-crisis-card.mjs');
// label corrections only: the fixture never inherits a real withdrawal
const REAL = (JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'extracted', 'overrides', 'crisis-lines.override.json'), 'utf8')).overrides as { withdraw?: boolean }[]).filter((o) => o.withdraw !== true);
const LINES = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'extracted', 'crisis-lines.json'), 'utf8')) as { href: string; name: string }[];
const target = LINES[2].href; // any one row; read, never typed
const hrefsOf = (html: string | null) => [...(html ?? '').matchAll(/<a class="line" href="([^"]+)"/g)].map((m) => m[1]);

const withdraw = (href: string, extra: Record<string, unknown> = {}) => ({ match: { href }, withdraw: true, failedCheckBy: 'synthetic tester', failedCheckOn: '2026-11-08', source: 'test fixture', reason: 'test', ...extra });

const run = (overrides: object[]) => runFile([...REAL, ...overrides]);
function runFile(entries: object[]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcsa-withdraw-'));
  const file = path.join(dir, 'overrides.json');
  fs.writeFileSync(file, JSON.stringify({ overrides: entries }));
  const out = path.join(dir, 'out');
  const r = spawnSync(process.execPath, [GEN], { env: { ...process.env, CRISIS_OVERRIDES_PATH: file, CRISIS_OUT_DIR: out }, encoding: 'utf8' });
  const read = (p: string) => (fs.existsSync(path.join(out, p)) ? fs.readFileSync(path.join(out, p), 'utf8') : null);
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, card: read('src/lib/generated/crisis-card.html'), ts: read('src/lib/generated/crisis-lines.ts'), staticCard: read('static/help-card.html') };
}

describe('withdrawing a wrong crisis row (S-153)', () => {
  it('a recorded failed check withdraws exactly that row; every other row stays; the operator is told', () => {
    const r = run([withdraw(target)]);
    expect(r.status, r.stderr).toBe(0);
    expect(r.card).not.toContain(`href="${target}"`);
    for (const l of LINES) if (l.href !== target) expect(r.card, l.href).toContain(`href="${l.href}"`);
    expect(r.staticCard).toBe(r.card);
    expect(r.ts).toMatch(/export const withdrawnLines/);
    expect(r.ts).toContain(JSON.stringify(target));
    expect(r.stdout).toMatch(/WITHDRAWN.*tell the operator/i);
  });
  it('without a full record of the failed check it refuses and writes nothing', () => {
    for (const k of ['failedCheckBy', 'failedCheckOn', 'source', 'reason']) {
      const r = run([withdraw(target, { [k]: '' })]);
      expect(r.status, k).not.toBe(0);
      expect(r.card, k).toBeNull();
    }
    for (const day of ['yesterday', '2026-99-99', '2026-02-30', '2999-01-01']) expect(run([withdraw(target, { failedCheckOn: day })]).status, day).not.toBe(0);
  });
  it('a row that does not exist, or the same row withdrawn twice, is refused', () => {
    const none = run([withdraw('tel:not-a-row')]);
    expect(none.status).not.toBe(0);
    expect(none.stderr).toMatch(/matches no/i);
    const twice = run([withdraw(target), withdraw(target)]);
    expect(twice.status).not.toBe(0);
    expect(twice.stderr).toMatch(/twice/i);
  });
  it('the card can never be empty: withdrawing every row is refused', () => {
    // every row on a card generated with no withdrawal, the operator-approved GBV row included
    const CARD_HREFS = hrefsOf(run([]).card);
    expect(CARD_HREFS.length, 'the card rows were read').toBe(LINES.length + 1);
    const all = run(CARD_HREFS.map((h) => withdraw(h)));
    expect(all.status).not.toBe(0);
    expect(all.stderr).toMatch(/never be empty/i);
    expect(all.card).toBeNull();
    // all but one: allowed, and that one row is on the card
    const one = run(CARD_HREFS.slice(1).map((h) => withdraw(h)));
    expect(one.status, one.stderr).toBe(0);
    expect(hrefsOf(one.card)).toEqual([CARD_HREFS[0]]);
    // a card left with no phone number is refused too (the offline text lists phone rows only)
    const textOnly = CARD_HREFS.filter((h) => !h.startsWith('tel:'));
    if (textOnly.length) {
      const noTel = run(CARD_HREFS.filter((h) => h.startsWith('tel:')).map((h) => withdraw(h)));
      expect(noTel.status).not.toBe(0);
      expect(noTel.stderr).toMatch(/no phone number would remain/i);
    }
  });
  it('the real override file, run as it is, gives exactly the pinned card (withdrawals included, once re-pinned)', () => {
    const r = runFile(JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'extracted', 'overrides', 'crisis-lines.override.json'), 'utf8')).overrides);
    expect(r.status, r.stderr).toBe(0);
    expect(r.card).toBe(fs.readFileSync(path.join(ROOT, 'src', 'lib', 'generated', 'crisis-card.html'), 'utf8'));
  });
});
