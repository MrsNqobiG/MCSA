#!/usr/bin/env node
/**
 * gen-wall-faces.mjs — GC15 (user, 21 Dec: "Shrink the avatars"). Small WebP copies of the faces on Landing's wall: 34 px on
 * screen, so 102 px (3x) and never larger than the source. The originals are read only.
 * Encoder: the browser Playwright already brings (as tools/gameday.mjs uses it). No new dependency (CLAUDE.md §12.3).
 * Run after changing a source picture: node tools/gen-wall-faces.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';
import { wallSrc } from '../src/lib/look/wall-src.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const STATIC = path.join(ROOT, 'static');
const MAX = 102;

const line = /const FACES = \[(.*)\];/.exec(fs.readFileSync(path.join(ROOT, 'src', 'lib', 'mockup', 'logic.js'), 'utf8'));
if (!line) throw new Error('FACES not found in src/lib/mockup/logic.js');
const faces = [...line[1].matchAll(/A\((\d+)\)|R\('([^']+)'\)/g)].map((m) => (m[1] ? `/avatars/a${m[1]}.png` : `/${m[2]}`));

fs.mkdirSync(path.join(STATIC, 'avatars', 'wall'), { recursive: true });
/** @type {Record<string, string>} */
const sources = {};
let before = 0, after = 0;
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const face of faces) {
    const png = fs.readFileSync(path.join(STATIC, face));
    const webp = Buffer.from(await page.evaluate(async ([b64, max]) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const k = Math.min(1, Number(max) / img.naturalWidth);
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/webp', 0.82).split(',')[1];
    }, [png.toString('base64'), MAX]), 'base64');
    fs.writeFileSync(path.join(STATIC, wallSrc(face)), webp);
    sources[face] = createHash('sha256').update(png).digest('hex');
    before += png.length; after += webp.length;
  }
} finally {
  await browser.close();
}
fs.writeFileSync(path.join(STATIC, 'avatars', 'wall', 'manifest.json'), JSON.stringify({ generatedBy: 'tools/gen-wall-faces.mjs', format: `webp q82, at most ${MAX} px`, sources }, null, 2) + '\n');
console.log(`OK: ${faces.length} faces, ${before} → ${after} bytes`);
