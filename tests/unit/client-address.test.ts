import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { clientAddress } from '../../src/lib/server/client-address';
import { snapshotAndReset } from '../../src/lib/server/metrics';

/** L930: with ADDRESS_HEADER set, a request without the header must never fail a route (adapter-node throws). */
describe('clientAddress (L930)', () => {
  it('returns the address when there is one', () => {
    expect(clientAddress({ getClientAddress: () => '198.51.100.7' })).toBe('198.51.100.7');
  });
  it("a missing header (adapter-node throws) or an odd value becomes 'unknown', never an error", () => {
    expect(clientAddress({ getClientAddress: () => { throw new Error('Address header was specified with ADDRESS_HEADER=cf-connecting-ip but is absent from request'); } })).toBe('unknown');
    expect(clientAddress({ getClientAddress: () => '' })).toBe('unknown');
    expect(clientAddress({ getClientAddress: () => 'x'.repeat(65) })).toBe('unknown');
  });
  it('L930b: a missing header is counted (a number, never the address); a present one is not', () => {
    snapshotAndReset();
    clientAddress({ getClientAddress: () => '198.51.100.7' });
    clientAddress({ getClientAddress: () => { throw new Error('absent'); } });
    clientAddress({ getClientAddress: () => { throw new Error('absent'); } });
    const snap = snapshotAndReset();
    expect(snap.failOpen.address_header_missing).toBe(2);
    expect(JSON.stringify(snap)).not.toContain('198.51.100.7');
  });
  it('no route or server module reads getClientAddress() directly', () => {
    const hits: string[] = [];
    const walk = (d: string) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.(ts|js|svelte)$/.test(e.name) && !p.endsWith(path.join('server', 'client-address.ts')) && /getClientAddress\s*\(\s*\)/.test(fs.readFileSync(p, 'utf8'))) hits.push(p);
      }
    };
    walk('src');
    expect(hits).toEqual([]);
  });
});
