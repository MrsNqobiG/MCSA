// L1103, L1104: the PIN is offered once; a man whose sign-in ended comes back to where he was.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { NAMED, WHOSE } from '../../src/lib/private-wipe.js';
import { PIN_OFFERED_KEY, PIN_STORAGE_KEY } from '../../src/lib/pin-lock.js';
import { load } from '../../src/routes/session-expired/+page.server';

const read = (f: string) => fs.readFileSync(f, 'utf8');
const ask = (o: { session?: unknown; sessionUnknown?: boolean; cookie?: string; next?: string }) => {
  try {
    return (load as unknown as (e: unknown) => unknown)({ locals: { session: o.session ?? null, sessionUnknown: o.sessionUnknown }, cookies: { get: () => o.cookie }, url: new URL('http://x/session-expired' + (o.next ? '?next=' + encodeURIComponent(o.next) : '')) });
  } catch (e) { return (e as { location: string }).location; }
};

describe('N6', () => {
  it('says why from the sign-in cookie: gone by itself, or still sent and ended elsewhere; unsure, the first', () => {
    expect(ask({})).toEqual({ reason: 'expired' });
    expect(ask({ cookie: 'x' })).toEqual({ reason: 'elsewhere' });
    expect(ask({ cookie: 'x', sessionUnknown: true })).toEqual({ reason: 'expired' });
  });
  it('a man who is signed in goes on, and only to a page of ours', () => {
    expect(ask({ session: {}, next: '/goals' })).toBe('/goals');
    expect(ask({ session: {}, next: '//evil.example' })).toBe('/?screen=home');
    expect(ask({ session: {}, next: 'https://evil.example' })).toBe('/?screen=home');
  });
  it('reads the same two notes private-wipe.js writes', () => {
    const src = read('src/lib/sign-in-again.js');
    expect(src).toContain(`'${WHOSE}'`); expect(src).toContain(`${NAMED}=`);
  });
});
describe('ON-20', () => {
  it('the layout looks at the same two notes pin-lock.js keeps', () => {
    const src = read('src/routes/+layout.svelte');
    expect(src).toContain(`localStorage['${PIN_STORAGE_KEY}']`); expect(src).toContain(`localStorage['${PIN_OFFERED_KEY}']`);
  });
});
