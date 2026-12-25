import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/** L761: the accessibility checks do not look inside frames from other sites, so the app may not have any without this being looked at again. */
const files = (fs.readdirSync('src', { recursive: true }) as string[]).filter((f) => /\.(svelte|html|[jt]s)$/.test(f)).map((f) => path.join('src', f));
const framed = (t: string) => /<(iframe|frame|object|embed)[\s>]|createElement\(\s*['"`](iframe|frame|object|embed)/i.test(t);

describe('the app has no frames', () => {
  it('no page or script makes one', () => {
    expect(files.length).toBeGreaterThan(100);
    expect(files.filter((f) => framed(fs.readFileSync(f, 'utf8')))).toEqual([]);
    expect(framed('<iframe src="x">') && framed("document.createElement('iframe')")).toBe(true);
  });
});
