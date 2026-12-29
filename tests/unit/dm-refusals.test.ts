import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

/** F436, F437 — every "no" the server can give to a message is either final on the phone (said, out of the line) or named here as one that
 *  may pass. A new reason that is neither would wait on his phone for ever and hold back every later message in that conversation. */
const MAY_PASS = ['rate_limited', 'this_hour', 'signed_out', 'other_man', 'offline'];
const NOT_A_MESSAGE = ['window_closed', 'changed_elsewhere']; // changing a message: never kept on the phone
const dm = readFileSync('src/lib/server/dm.ts', 'utf8'), route = readFileSync('src/routes/api/dm/[id]/+server.ts', 'utf8'), store = readFileSync('src/lib/message-store.ts', 'utf8'), client = readFileSync('src/lib/talk-client.ts', 'utf8');
const part = (s: string, from: string, to: string) => { const i = s.indexOf(from), j = s.indexOf(to, i); expect(i, from).toBeGreaterThan(-1); expect(j, to).toBeGreaterThan(i); return s.slice(i, j); };

describe('a message the server refuses', () => {
  const cannot = part(dm, 'async function cannotWrite', '/** MS-07'), send = part(dm, 'export async function send(', '/** Block / unblock');
  const reasons = new Set([...cannot.matchAll(/(?:return|\?|:) '([a-z_]+)'/g), ...send.matchAll(/reason: '([a-z_]+)'/g), ...route.matchAll(/reason: '([a-z_]+)'/g)].map((m) => m[1]));
  const final = [...part(store, 'const FINAL = new Set([', ']').matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
  it('finds the reasons it is meant to find', () => { for (const r of ['blocked', 'unavailable', 'book_first', 'not_walking', 'pro_gone', 'too_long', 'rate_limited']) expect([...reasons]).toContain(r); });
  it('is final on the phone, or named as one that may pass', () => { expect([...reasons].filter((r) => !final.includes(r) && !MAY_PASS.includes(r) && !NOT_A_MESSAGE.includes(r))).toEqual([]); });
  it('one that depends on the two of them says why in words of its own', () => { for (const r of ['blocked', 'unavailable', 'book_first', 'not_walking', 'pro_gone', 'no_stickers', 'too_long']) expect(client, r).toMatch(new RegExp(`^  ${r}: `, 'm')); });
});
