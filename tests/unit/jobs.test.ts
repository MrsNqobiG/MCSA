// F498 (operator, 30 Dec 2026: "Keep them encrypted"): what waits on a phone is bound to one man, and only named pages may keep anything.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { tagOf } from '../../src/lib/private-wipe.js';
import { anotherMans, markOf } from '../../src/lib/server/as-guard';

const files = (fs.readdirSync('src', { recursive: true }) as string[]).map((f) => f.replaceAll('\\', '/')).filter((f) => /\.(svelte|ts|js)$/.test(f));
const read = (f: string) => fs.readFileSync(`src/${f}`, 'utf8');
describe('what waits on his phone', () => {
  it('the server makes the same mark as his phone, whatever the capitals', async () => {
    for (const h of ['Thabo_x', 'thabo_x', 'a-b-c']) expect(markOf(h)).toBe(await tagOf(h));
  });
  it("another man's is refused; his own, a request without a mark, and nobody signed in are not", () => {
    expect(anotherMans(markOf('one'), 'two')).toBe(true); expect(anotherMans('', 'two')).toBe(true);
    expect(anotherMans(markOf('One'), 'one')).toBe(false); expect(anotherMans(null, 'two')).toBe(false); expect(anotherMans(markOf('one'), undefined)).toBe(false);
  });
  it('the server asks before any page or address answers', () => {
    const h = read('hooks.server.ts'); expect(h.indexOf("anotherMans(event.request.headers.get('x-mcsa-as')")).toBeGreaterThan(0); expect(h.indexOf('anotherMans(event')).toBeLessThan(h.indexOf('await resolve(event'));
  });
  it('only these pages keep what he pressed; another one is added here on purpose, and never one that holds health information', () => {
    expect(files.filter((f) => /<Waiting[ >]/.test(read(f))).sort()).toEqual(['lib/look/StaffHuddle.svelte']);
    expect(files.filter((f) => /keepJob\(/.test(read(f)) && f !== 'lib/jobs.ts')).toEqual(['lib/look/Waiting.svelte']);
  });
  it('nothing of it is ever logged', () => { for (const f of ['lib/jobs.ts', 'lib/look/Waiting.svelte', 'lib/server/as-guard.ts']) expect(read(f), f).not.toMatch(/console\.|log\./); });
});
