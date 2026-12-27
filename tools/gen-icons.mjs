#!/usr/bin/env node
/**
 * L118 — the app's install icon (Phase 4, U9; the manifest had "icons": []). A NEUTRAL icon (operator, 24 Oct: offer
 * the neutral icon): an abstract ring on a warm ground, nothing that says "men's mental health" on a home screen a
 * partner or a boss might see. Colours come from the one palette loader (tools/palette.mjs) — never typed here.
 * No dependency: the PNGs are drawn pixel by pixel and encoded with Node's own zlib (PNG = signature + IHDR + IDAT +
 * IEND, each chunk with its CRC). Deterministic: the same palette gives the same bytes (the unit test checks the
 * committed files match a fresh run).
 * Writes static/icons/icon-192.png, icon-512.png, icon-maskable-512.png and icon.svg.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { loadPalette } from './palette.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const OUT = path.join(ROOT, 'static', 'icons');
const { palette } = loadPalette();
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const GROUND = rgb(palette.INK);
const RING = rgb(palette.TINT);

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

/** ST-24 (L1120): the plain icon, for a man who would rather it did not say MCSA: a page with four written lines, inside the safe zone.
 *  Left, right, top and height, as parts of the canvas. */
const LINES = [[0.28, 0.72, 0.29], [0.28, 0.72, 0.42], [0.28, 0.72, 0.55], [0.28, 0.54, 0.68]], THICK = 0.05;
/** @param {number} x @param {number} y */
const written = (x, y) => LINES.some(([l, r, t]) => x >= l && x <= r && y >= t && y <= t + THICK);

/** size px; `safe` = fraction of the canvas the motif may use (maskable icons keep it inside the 80% safe zone) */
export function drawIcon(size, { safe = 0.92, rounded = true, plain = false } = {}) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const c = (size - 1) / 2;
  const R = (size / 2) * safe * 0.62, w = Math.max(2, size * 0.075); // the ring
  const corner = rounded ? size * 0.22 : 0;
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0; // filter: none
    for (let x = 0; x < size; x++) {
      // rounded-square ground (fully opaque for maskable, where the platform cuts its own shape)
      let inside = true;
      if (corner) {
        const qx = Math.max(corner - x, x - (size - 1 - corner), 0), qy = Math.max(corner - y, y - (size - 1 - corner), 0);
        inside = qx * qx + qy * qy <= corner * corner;
      }
      const d = Math.hypot(x - c, y - c);
      const ring = Math.abs(d - R) <= w / 2;
      const col = plain ? (written(x / size, y / size) ? GROUND : RING) : ring ? RING : GROUND;
      const o = y * (size * 4 + 1) + 1 + x * 4;
      raw[o] = col[0]; raw[o + 1] = col[1]; raw[o + 2] = col[2]; raw[o + 3] = inside ? 255 : 0;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0; // 8-bit RGBA
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

export function svgIcon() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="${palette.INK}"/><circle cx="50" cy="50" r="28.5" fill="none" stroke="${palette.TINT}" stroke-width="7.5"/></svg>\n`;
}

const svgPlain = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="${palette.TINT}"/>${LINES.map(([l, r, t]) => `<rect x="${Math.round(l * 100)}" y="${Math.round(t * 100)}" width="${Math.round((r - l) * 100)}" height="${THICK * 100}" fill="${palette.INK}"/>`).join('')}</svg>\n`;

/** /favicon.ico, which browsers ask for by themselves: the 192 px icon in an ICO wrapper (a PNG inside an ICO is standard) */
export function favicon() {
  const png = drawIcon(192);
  const head = Buffer.alloc(22);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4); // an icon file holding one image
  head[6] = 192; head[7] = 192;
  head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12); // one plane, 32 bits a pixel
  head.writeUInt32LE(png.length, 14); head.writeUInt32LE(22, 18);
  return Buffer.concat([head, png]);
}

export const FILES = {
  'icon-192.png': () => drawIcon(192),
  'icon-512.png': () => drawIcon(512),
  'icon-maskable-512.png': () => drawIcon(512, { safe: 0.8, rounded: false }),
  'icon.svg': () => Buffer.from(svgIcon()),
  'plain-192.png': () => drawIcon(192, { plain: true }),
  'plain-512.png': () => drawIcon(512, { plain: true }),
  'plain-maskable-512.png': () => drawIcon(512, { plain: true, rounded: false }),
  'plain.svg': () => Buffer.from(svgPlain()),
};

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) {
  fs.mkdirSync(OUT, { recursive: true });
  for (const [name, make] of Object.entries(FILES)) fs.writeFileSync(path.join(OUT, name), make());
  fs.writeFileSync(path.join(OUT, '..', 'favicon.ico'), favicon());
  console.log('gen-icons: ' + Object.keys(FILES).join(', ') + ' → static/icons/; favicon.ico → static/');
}
