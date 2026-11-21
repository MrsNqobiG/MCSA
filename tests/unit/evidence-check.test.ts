import { describe, it, expect } from 'vitest';
import { createHash, webcrypto } from 'node:crypto';
import { verifyEvidence } from '../../tools/verify-evidence.mjs';
import { checkEvidenceInBrowser } from '../../src/lib/evidence-check.js';

/**
 * L370 (operator 11 Nov, relayed by session B: "I wanna demo everything"): the evidence checker gets a screen. The admin
 * page checks the file in the browser with Web Crypto (the file never leaves his computer); the command line checks it
 * with Node's crypto. Both run the SAME rules (src/lib/evidence-check.js); this test holds the two to the same answer on
 * every kind of file: whole, capped, changed, cut in the middle, reordered, count edited, empty, not ours, bad hex.
 */
const ZERO = '0'.repeat(64);
function chain(n: number) {
  let prev = ZERO;
  return Array.from({ length: n }, (_, i) => {
    const e = { chainSeq: String(i + 1), actor: 'system', eventType: 'synthetic.event', meta: `{"i": ${i}, "word": "ngiyabonga"}`, at: '2026-11-11 08:00:00+02', prevHash: prev, hash: '' };
    e.hash = createHash('sha256').update(Buffer.from(prev, 'hex')).update(Buffer.from(`${e.actor}|${e.eventType}|${e.meta}|${e.at}`, 'utf8')).digest('hex');
    prev = e.hash;
    return e;
  });
}
const pack = (entries: any[], extra: Record<string, unknown> = {}) => ({ format: 'mcsa-audit-evidence/v1', count: entries.length, truncated: false, entries, ...extra });

const cases: [string, () => any][] = [
  ['whole', () => pack(chain(6))],
  ['capped export', () => pack(chain(4), { truncated: true })],
  ['an entry changed', () => { const p = pack(chain(6)); p.entries[3].meta = '{"changed": true}'; return p; }],
  ['an entry removed from the middle, count edited', () => { const e = chain(6); e.splice(2, 1); return pack(e); }],
  ['two entries swapped', () => { const e = chain(6); [e[1], e[2]] = [e[2], e[1]]; return pack(e); }],
  ['count left after a cut', () => ({ ...pack(chain(6)), entries: chain(6).slice(0, 4) })],
  ['empty', () => pack([])],
  ['not our format', () => ({ format: 'something-else', entries: chain(2), count: 2 })],
  ['bad hex in a hash', () => { const p = pack(chain(3)); p.entries[1].prevHash = 'zz' + p.entries[1].prevHash.slice(2); return p; }]
];

describe('the browser check and the command line give the same answer (L370)', () => {
  for (const [name, make] of cases) {
    it(name, async () => {
      const cli = verifyEvidence(make());
      const web = await checkEvidenceInBrowser(make(), webcrypto.subtle as unknown as SubtleCrypto);
      expect(web).toEqual(cli);
    });
  }
  it('the whole file verifies and names both ends', async () => {
    const r = await checkEvidenceInBrowser(pack(chain(3)), webcrypto.subtle as unknown as SubtleCrypto);
    expect(r).toMatchObject({ ok: true, checked: 3, truncated: false, first: { chainSeq: '1' }, last: { chainSeq: '3' } });
  });
});
