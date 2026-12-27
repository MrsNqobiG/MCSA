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

const plain = JSON.parse(fs.readFileSync('static/plain.webmanifest', 'utf8'));
describe('ST-24: the plain name and icon (L1120)', () => {
  it('say nothing about MCSA, open the same app, and have an id of their own', () => {
    expect(JSON.stringify(plain)).not.toMatch(/mcsa|conference|majita/i);
    expect([plain.start_url, plain.display, plain.id]).toEqual([manifest.start_url, manifest.display, '/plain']);
    expect(plain.icons.map((i: { sizes: string; purpose?: string }) => [i.sizes, i.purpose])).toEqual(manifest.icons.map((i: { sizes: string; purpose?: string }) => [i.sizes, i.purpose]));
  });
});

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
    for (const icon of [...manifest.icons, ...plain.icons] as { src: string; sizes: string; type: string }[]) {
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
});
