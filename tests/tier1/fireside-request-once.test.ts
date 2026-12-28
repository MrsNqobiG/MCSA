import { beforeAll, describe, expect, it } from 'vitest';
import { randomBytes } from 'node:crypto';

/** F414 — asking for a new Fireside: taps at the same moment make one request, and never pass the limit. Real database, synthetic men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 fireside-request-once SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('asking for a new Fireside', () => {
  let id: typeof import('../../src/lib/server/identity'), f: typeof import('../../src/lib/server/fireside-community');
  const man = async (): Promise<string> => { const r = await id.signUp({ handle: 'fq_' + randomBytes(4).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }); if (!r.ok) throw new Error('signup'); return r.accountId; };
  const ask = (name: string) => ({ name, purpose: 'A made-up place to talk about fixing old cars', language: 'en' });
  beforeAll(async () => { [id, f] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/fireside-community')]); });

  it('the same words five times at once are one request', async () => {
    for (let i = 0; i < 4; i++) { // the first round opens the connections one by one, so only the later ones really come together
      const me = await man(), all = await Promise.all(Array.from({ length: 5 }, () => f.requestFireside(me, ask('Old cars'))));
      expect(all.every((r) => r.ok)).toBe(true); expect(new Set(all.map((r) => (r.ok ? r.id : ''))).size).toBe(1);
    }
  });
  it('six different ones at once: three wait, three are told there are too many', async () => {
    const me = await man(), all = await Promise.all(Array.from({ length: 6 }, (_, i) => f.requestFireside(me, ask('Old cars ' + 'abcdef'[i]))));
    expect(all.map((r) => (r.ok ? 'ok' : r.reason)).sort()).toEqual(['ok', 'ok', 'ok', 'too_many_open', 'too_many_open', 'too_many_open']);
  });
});
