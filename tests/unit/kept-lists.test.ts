import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** F502: which pages lead to the kept lists with no signal, and what a list may hold. */
const sw = readFileSync('src/service-worker.ts', 'utf8'), LISTS = new RegExp(sw.match(/const LISTS = \/(.+)\/;/)?.[1] ?? 'x^');
describe('lists kept on his phone', () => {
  it('only the four lists and one event or partner lead there', () => {
    for (const p of ['/grootman', '/bookings', '/events', '/events/on/abc', '/partners', '/partners/abc']) expect(LISTS.test(p), p).toBe(true);
    for (const p of ['/', '/help', '/help/numbers', '/grootman/abc', '/grootman/heavy', '/bookings/notes', '/bookings/new', '/events/linkups', '/partner', '/messages', '/signin', '/expert', '/admin/partners']) expect(LISTS.test(p), p).toBe(false);
  });
  it('a list of his men holds a handle, a day and a time to talk; a booking its handle, how, when and how it stands', () => {
    const line = (f: string, l: string) => readFileSync(f, 'utf8').split('\n').find((x) => x.includes(`keepList('${l}'`)) ?? '';
    const reads = (s: string, v: string) => [...new Set([...s.matchAll(new RegExp(`\\b${v}\\.(\\w+(?:\\.\\w+)?)`, 'g'))].map((m) => m[1]))].sort();
    expect(reads(line('src/routes/grootman/+page.svelte', 'men'), 'm')).toEqual(['handle', 'plan', 'plan.accepted', 'plan.at', 'plan.mine', 'since']);
    expect(reads(line('src/routes/bookings/+page.svelte', 'bookings'), 'b')).toEqual(['expertHandle', 'mode']);
  });
});
