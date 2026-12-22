import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/**
 * L367 (semgrep 1.182.1, p/nodejs rule gcm-no-tag-length, 11 Nov): one of the two AES-256-GCM decrypt calls in the field
 * encryption did not state the tag length. The code sliced exactly 16 bytes, so nothing could pass a short tag
 * today, but stating it makes Node itself refuse one if that slicing ever changes. Every GCM decipher in the app now
 * names authTagLength. Source check (comments removed), so a new call without it fails here and in CI.
 */
describe('every AES-GCM decipher names its tag length (L367)', () => {
  it('src/lib/server/crypto.ts', () => {
    const code = fs.readFileSync('src/lib/server/crypto.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const calls = [...code.matchAll(/createDecipheriv\(\s*'aes-256-gcm'[^;]*;/g)].map((m) => m[0]);
    expect(calls.length).toBeGreaterThanOrEqual(2);
    for (const c of calls) expect(c, c).toMatch(/authTagLength:\s*TAG_BYTES/);
  });
});
