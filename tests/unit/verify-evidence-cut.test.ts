import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyEvidence } from '../../tools/verify-evidence.mjs';

/**
 * L365 (security review F5, 11 Nov): the evidence checker said "no entry removed" for a file whose entries had been cut
 * from the start or the end, and for an export the app itself had capped. A file alone cannot prove nothing was cut at
 * its ends, so the checker now: refuses a file whose stated count does not match its entries; says PARTIAL for a
 * capped export; prints the first and last chain position and hash to compare with the live chain; and no longer
 * claims "removed" for the ends. Synthetic entries, hashed exactly as the database does (0002/0029).
 */
const ZERO = '0'.repeat(64);
function chain(n: number, start = 1, prev = ZERO) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const e = { chainSeq: String(start + i), actor: 'system', eventType: 'synthetic.event', meta: `{"i": ${i}}`, at: '2026-11-11 08:00:00+02', prevHash: prev, hash: '' };
    e.hash = createHash('sha256').update(Buffer.from(prev, 'hex')).update(Buffer.from(`${e.actor}|${e.eventType}|${e.meta}|${e.at}`, 'utf8')).digest('hex');
    prev = e.hash;
    out.push(e);
  }
  return out;
}
const pack = (entries: any[], extra: Record<string, unknown> = {}) => ({ format: 'mcsa-audit-evidence/v1', count: entries.length, truncated: false, entries, ...extra });

describe('evidence checker: a cut file is never called complete (L365)', () => {
  it('a whole, consistent file verifies, and the result names its first and last position and hash', () => {
    const e = chain(5);
    const r = verifyEvidence(pack(e));
    expect(r).toMatchObject({ ok: true, checked: 5, truncated: false, first: { chainSeq: '1', hash: e[0].hash }, last: { chainSeq: '5', hash: e[4].hash } });
  });

  it('entries removed from the end while the stated count was left: refused', () => {
    const e = chain(5);
    const r = verifyEvidence({ ...pack(e), entries: e.slice(0, 3) });
    expect(r.ok).toBe(false);
    expect(r.why).toMatch(/count/);
  });

  it('entries removed from the start while the stated count was left: refused', () => {
    const e = chain(5);
    expect(verifyEvidence({ ...pack(e), entries: e.slice(2) }).ok).toBe(false);
  });

  it('a file with no stated count is refused', () => {
    const e = chain(3);
    const p: any = pack(e);
    delete p.count;
    expect(verifyEvidence(p).ok).toBe(false);
  });

  it('a count written as text is refused', () => {
    expect(verifyEvidence(pack(chain(3), { count: '3' })).ok).toBe(false);
  });

  it('known limit, pinned: entries cut from the end WITH the count edited verify, but the printed last hash differs', () => {
    const e = chain(5);
    const cut = pack(e.slice(0, 3));
    const r = verifyEvidence(cut);
    expect(r.ok).toBe(true); // a file alone cannot show it: compare the ends with the live chain
    expect(r.last?.hash).not.toBe(e[4].hash);
  });

  it('an export the app capped is consistent but flagged truncated', () => {
    const r = verifyEvidence(pack(chain(4), { truncated: true }));
    expect(r).toMatchObject({ ok: true, truncated: true });
  });

  it('the command line says PARTIAL for a capped export, prints the ends, and never claims nothing was removed', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcsa-evidence-'));
    try {
      const whole = path.join(dir, 'whole.json');
      const capped = path.join(dir, 'capped.json');
      const e = chain(3);
      fs.writeFileSync(whole, JSON.stringify(pack(e)));
      fs.writeFileSync(capped, JSON.stringify(pack(chain(3), { truncated: true })));
      const tool = fileURLToPath(new URL('../../tools/verify-evidence.mjs', import.meta.url));
      const out = execFileSync(process.execPath, [tool, whole], { encoding: 'utf8' });
      expect(out).toMatch(/^VERIFIED 3 entries/);
      expect(out).toContain(e[0].hash);
      expect(out).toContain(e[2].hash);
      expect(out).not.toMatch(/removed/);
      const outCapped = execFileSync(process.execPath, [tool, capped], { encoding: 'utf8' });
      expect(outCapped).toMatch(/PARTIAL/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
