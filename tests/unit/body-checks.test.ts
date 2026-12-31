import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { checksBody } from '../../scripts/audit/body-checks.mjs';

/** The type check counts handlers that read a body and check nothing. */
describe('does a file check what it was sent?', () => {
  it.each([['Schema.safeParse(body)', true], ['z.object({}).parse(b)', true], ['Date.parse(seen)', false], ['JSON.parse(String(v))', false], ['Date.parse(x); S.safeParse(y)', true], ['MyDate.parse(x)', true], ['nothing', false]])('%s: %s', (text, yes) => { expect(checksBody(text)).toBe(yes); });
  it('the two staff pages that only had Date.parse and JSON.parse check their forms now', () => { for (const f of ['src/routes/expert/+page.server.ts', 'src/routes/expert/alerts/+page.server.ts']) expect(checksBody(readFileSync(f, 'utf8')), f).toBe(true); });
  it('--write never writes a count that went up: the refusal stands before it', () => {
    const s = readFileSync('scripts/audit/type-ratchet.mjs', 'utf8'), stop = s.indexOf('if (rises.length)'), write = s.indexOf("includes('--write')");
    expect(stop).toBeGreaterThan(0); expect(s.slice(stop, write)).toContain('process.exit(1)'); expect(stop).toBeLessThan(write); expect(execFileSync(process.execPath, ['--check', 'scripts/audit/type-ratchet.mjs'])).toBeTruthy();
  });
});
