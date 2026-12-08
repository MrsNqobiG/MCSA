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
  it('L930c: only a real IPv4 or IPv6 address is used; anything else is unknown', () => {
    expect(clientAddress({ getClientAddress: () => '2001:db8::7' })).toBe('2001:db8::7');
    for (const v of ['not-an-ip', '198.51.100.7:443', '198.51.100.7, 203.0.113.1', ' 198.51.100.7', '::1%a1', 'fe80::1%eth0']) expect(clientAddress({ getClientAddress: () => v }), v).toBe('unknown');
  });
  it('L930e: one IPv6 address is one bucket however it is written', () => {
    for (const v of ['2001:db8::1', '2001:0DB8::1', '2001:db8:0:0:0:0:0:1']) expect(clientAddress({ getClientAddress: () => v }), v).toBe('2001:db8::1');
  });
  it('L930e: NOT a spoofing defence — two different forged valid addresses are two buckets (the first-deploy probe checks the edge)', () => {
    expect(clientAddress({ getClientAddress: () => '203.0.113.5' })).not.toBe(clientAddress({ getClientAddress: () => '203.0.113.6' }));
  });
  it('L930c: every unknown is counted (missing, empty, too long, not an IP); a real address is not; never the value', () => {
    snapshotAndReset();
    clientAddress({ getClientAddress: () => '198.51.100.7' });
    clientAddress({ getClientAddress: () => { throw new Error('absent'); } });
    clientAddress({ getClientAddress: () => '' });
    clientAddress({ getClientAddress: () => 'x'.repeat(65) });
    clientAddress({ getClientAddress: () => 'forged-value-xyz' });
    const snap = snapshotAndReset();
    expect(snap.failOpen.client_address_unknown).toBe(4);
    expect(JSON.stringify(snap)).not.toMatch(/198\.51\.100\.7|forged-value-xyz/);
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
