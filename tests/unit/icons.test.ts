import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
// @ts-expect-error plain JS module
import { FILES, favicon } from '../../tools/gen-icons.mjs';

/**
 * L118 (Phase 4, U9): the app can be installed with an icon. Written BEFORE the icons existed (the manifest had
 * "icons": []). The manifest names 192 px, 512 px and a 512 px maskable icon; each file exists, is a real PNG of the
 * size it claims, and is exactly what the generator makes from the palette (no hand-edited art, no typed colour).
 * The help card does not depend on any of this.
 */
const manifest = JSON.parse(fs.readFileSync('static/manifest.webmanifest', 'utf8'));
const pngSize = (buf: Buffer) => ({ w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) });

describe('install icons (L118)', () => {
  it('the manifest names a 192, a 512 and a maskable 512 icon', () => {
    const sizes = manifest.icons.map((i: { sizes: string }) => i.sizes);
    expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']));
    expect(manifest.icons.some((i: { purpose?: string; sizes: string }) => i.purpose === 'maskable' && i.sizes === '512x512')).toBe(true);
  });

  it('GC14: /favicon.ico exists (browsers ask for it on every page, the help card included) and is the generated icon', () => {
    const ico = fs.readFileSync('static/favicon.ico');
    expect(Buffer.compare(ico, favicon())).toBe(0);
    expect(ico.subarray(0, 6).toString('hex')).toBe('000001000100');
    expect(Buffer.compare(ico.subarray(ico.readUInt32LE(18)), FILES['icon-192.png']())).toBe(0);
    expect(ico.length).toBeLessThan(2048); // prepaid data
  });

  it('each icon file exists, is a PNG of the size it claims, and matches a fresh generator run', () => {
    for (const icon of manifest.icons as { src: string; sizes: string; type: string }[]) {
      const file = path.join('static', icon.src.replace(/^\//, ''));
      const buf = fs.readFileSync(file);
      if (icon.type === 'image/png') {
        expect(buf.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
        const { w, h } = pngSize(buf);
        expect(`${w}x${h}`).toBe(icon.sizes);
      }
      const name = path.basename(file);
      expect(Buffer.compare(buf, FILES[name]()), `${name} is not what tools/gen-icons.mjs makes`).toBe(0);
    }
  });

  it('F396 (ST-24): the plain app names MCSA nowhere, is an app of its own, and its icons are the generated ones', () => {
    const text = fs.readFileSync('static/my-week.webmanifest', 'utf8'), m = JSON.parse(text);
    expect(text).not.toMatch(/mcsa|conference|majita|\bmen\b|\bmen's\b/i); expect([m.name, m.short_name, m.start_url, m.display]).toEqual(['My Week', 'My Week', '/', 'standalone']); expect(m.id).not.toBe(manifest.id ?? manifest.start_url);
    for (const { src, sizes } of [...m.icons, { src: '/icons/plain-apple-180.png', sizes: '180x180' }] as { src: string; sizes: string }[]) { const buf = fs.readFileSync(path.join('static', src)), { w, h } = pngSize(buf); expect(`${w}x${h}`).toBe(sizes); expect(Buffer.compare(buf, FILES[path.basename(src) as keyof typeof FILES]())).toBe(0); }
    expect(FILES['plain-192.png']().equals(FILES['icon-192.png']())).toBe(false);
  });
});
