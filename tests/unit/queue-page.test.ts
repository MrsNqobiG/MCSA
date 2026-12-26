import { describe, expect, it } from 'vitest';
import { NO_TIER, pageOf, readAfter, writeAfter } from '../../src/lib/server/queue-page';

const id = '4d98c32f-b267-4a9b-8ebd-1f69985e0931', at = '1798276579179156';
describe('L809: one page of the expert queue', () => {
  it('on a queue that stands still, the numbers are the plain page numbers', () => {
    expect(pageOf(0, 50, 120, 50)).toEqual({ page: 1, pages: 3, from: 1, to: 50, nextCount: 50 });
    expect(pageOf(50, 50, 120, 50)).toEqual({ page: 2, pages: 3, from: 51, to: 100, nextCount: 20 });
    expect(pageOf(100, 20, 120, 50)).toEqual({ page: 3, pages: 3, from: 101, to: 120, nextCount: 0 });
    expect(pageOf(0, 0, 0, 50)).toEqual({ page: 1, pages: 1, from: 0, to: 0, nextCount: 0 });
    expect(pageOf(0, 50, 50, 50)).toEqual({ page: 1, pages: 1, from: 1, to: 50, nextCount: 0 });
  });
  it('five of the first page were claimed: the second starts at 46, and still leads back and on', () => {
    expect(pageOf(45, 50, 115, 50)).toEqual({ page: 2, pages: 3, from: 46, to: 95, nextCount: 20 });
  });
  it('everything ahead was claimed: this is page 1 now', () => {
    expect(pageOf(0, 50, 70, 50)).toMatchObject({ page: 1, pages: 2, from: 1, nextCount: 20 });
  });
  it('the link carries the last ticket\'s tier, its time to the microsecond and its id, and reads back the same', () => {
    expect(readAfter(writeAfter({ severity_tier: 1, at_us: at, id }))).toEqual({ tier: 1, at, id });
    expect(readAfter(writeAfter({ severity_tier: null, at_us: at, id }))).toEqual({ tier: NO_TIER, at, id });
  });
  it('anything else in the address is ignored', () => {
    for (const v of [null, '', id, `1.${id}`, `1..${id}`, `1.${at}.${id}x`, `-1.${at}.${id}`, `100.${at}.${id}`, `1.-5.${id}`, `1.1e9.${id}`, `1.${at}0.${id}`, `1.${at}.not-an-id`, `1.${at}.${id.toUpperCase()}`, `1.${at}.' OR 1=1`, `1.${at}.${id}\n`]) expect(readAfter(v), String(v)).toBeNull();
  });
});
