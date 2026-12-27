#!/usr/bin/env node
/**
 * gen-avatar-tones.mjs — L183. A wider set of pre-made avatar pictures (operator, 8 Nov: all ten "show a similar kind of
 * man"; 9 Nov: "All 40", after seeing the sample sheet). Each of the ten first-party pictures is redrawn in three more
 * skin tones by a deterministic recolour of skin-coloured pixels; each picture's own background colour is protected.
 *
 * LIMIT, said wherever these are shown: the faces and features are the same; only the skin tone changes. Real variety
 * of background needs commissioned art.
 *
 * The backdrops (operator, 25 Dec 2026, the fire design: "graded warm: no purple, bright yellow or teal"): static/avatars/a<n>.png
 * are the ten with the design's warm backdrop. tools/avatar-src/ keeps the ten as they were. The recolour finds skin by telling
 * it from the old backdrop, so it runs on those, and warm() then lays the same backdrop change over the result.
 *
 * Writes static/avatars/tones/a<n>-t<k>.png and presets 11–40 in config/avatar-presets.v0.json (1–10 are untouched).
 * Run: node tools/gen-avatar-tones.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { readPng, writePng } from './png-lite.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const CFG = path.join(ROOT, 'config', 'avatar-presets.v0.json');
const OUT = path.join(ROOT, 'static', 'avatars', 'tones');

/** @typedef {{ k: number, a: number, b: number, s: number, h: number, alt: string, tags: string[] }} Tone */
/** @typedef {{ n: number, src: string, alt: string, tags: string[], from?: number }} Preset */

/** The three tones, lightest last. a, b: lightness = l·a + b; s: saturation scale; h: hue shift in degrees. */
/** @type {Tone[]} */
export const TONES = [
  { k: 1, a: 1.0, b: 0.1, s: 0.9, h: 1, alt: 'medium brown skin', tags: ['brown', 'medium'] },
  { k: 2, a: 0.95, b: 0.19, s: 0.8, h: 3, alt: 'light brown skin', tags: ['light', 'lighter', 'brown', 'tan'] },
  { k: 3, a: 0.8, b: 0.33, s: 0.72, h: 5, alt: 'fair skin', tags: ['fair', 'pale', 'lightest'] }
];

/** The originals' own skin words: never carried over to a recoloured picture. */
export const ORIGINAL_TONE_TAGS = ['dark', 'darker', 'deep'];
/** The originals' own skin words in their alt text, replaced by the tone's on a recoloured picture. */
export const ORIGINAL_ALT_SUFFIX = ', dark brown skin';

/** @param {number} r @param {number} g @param {number} b @returns {[number, number, number]} */
const rgb2hsl = (r, g, b) => {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
};
/** @param {number} h @param {number} s @param {number} l @returns {number[]} */
const hsl2rgb = (h, s, l) => {
  h /= 360;
  if (!s) return [l, l, l].map((v) => Math.round(v * 255));
  /** @param {number} p @param {number} q @param {number} t */
  const f = (p, q, t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  return [f(p, q, h + 1 / 3), f(p, q, h), f(p, q, h - 1 / 3)].map((v) => Math.round(v * 255));
};
/** @param {number} x @param {number} lo @param {number} hi @param {number} feather */
const band = (x, lo, hi, feather) => (x < lo - feather || x > hi + feather ? 0 : x < lo ? 1 - (lo - x) / feather : x > hi ? 1 - (x - hi) / feather : 1);

/** Recolour skin-coloured pixels; pixels near the background colour (sampled just inside the left edge, mid-height) are kept. */
/** @param {import('./png-lite.mjs').Image} img @param {Tone} t @returns {import('./png-lite.mjs').Image} */
export function retone(img, t) {
  const d = Buffer.from(img.data);
  const si = ((img.h >> 1) * img.w + 6) * 4, bg = [d[si], d[si + 1], d[si + 2]];
  for (let i = 0; i < d.length; i += 4) {
    const [h, s, l] = rgb2hsl(d[i], d[i + 1], d[i + 2]);
    const skin = band(h, 12, 32, 6) * band(s, 0.28, 0.8, 0.1) * band(l, 0.2, 0.6, 0.08);
    const w = skin * Math.min(1, Math.max(0, (Math.hypot(d[i] - bg[0], d[i + 1] - bg[1], d[i + 2] - bg[2]) - 18) / 22));
    if (!w) continue;
    const [r, g, b] = hsl2rgb(h + t.h, Math.min(1, s * t.s), Math.min(0.92, l * t.a + t.b));
    d[i] = Math.round(d[i] * (1 - w) + r * w);
    d[i + 1] = Math.round(d[i + 1] * (1 - w) + g * w);
    d[i + 2] = Math.round(d[i + 2] * (1 - w) + b * w);
  }
  return { ...img, data: d };
}

/** The change of backdrop between a picture as it was and as it is, laid over a recoloured copy of it. */
/** @param {import('./png-lite.mjs').Image} img @param {import('./png-lite.mjs').Image} was @param {import('./png-lite.mjs').Image} now @returns {import('./png-lite.mjs').Image} */
export function warm(img, was, now) {
  const d = Buffer.from(img.data);
  for (let i = 0; i < d.length; i++) if (i % 4 < 3) d[i] = Math.min(255, Math.max(0, d[i] + now.data[i] - was.data[i]));
  return { ...img, data: d };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) {
  /** @type {{ presets: Preset[], _tonesNote?: string }} */
  const cfg = JSON.parse(fs.readFileSync(CFG, 'utf8'));
  const originals = cfg.presets.filter((p) => p.n >= 1 && p.n <= 10);
  if (originals.length !== 10) throw new Error('expected presets 1–10 as the source pictures');
  fs.mkdirSync(OUT, { recursive: true });
  /** @type {Preset[]} */
  const toned = [];
  for (const t of TONES) {
    for (const p of originals) {
      const was = readPng(path.join(ROOT, 'tools', 'avatar-src', path.basename(p.src))), now = readPng(path.join(ROOT, 'static', p.src));
      const file = `a${p.n}-t${t.k}.png`;
      writePng(path.join(OUT, file), warm(retone(was, t), was, now));
      toned.push({ n: 10 * t.k + p.n, src: `/avatars/tones/${file}`, alt: `${p.alt.replace(ORIGINAL_ALT_SUFFIX, '')}, ${t.alt}`, tags: [...p.tags.filter((w) => !ORIGINAL_TONE_TAGS.includes(w)), ...t.tags], from: p.n });
    }
  }
  cfg.presets = [...originals, ...toned];
  cfg._tonesNote = 'Presets 11–40 are generated by tools/gen-avatar-tones.mjs from 1–10: the same faces in three more skin tones (operator, 9 Nov: "All 40"). Same faces and features; only the skin tone changes. The recolour also lightens a few skin-coloured details (a gold badge, blond tips).';
  fs.writeFileSync(CFG, JSON.stringify(cfg, null, 2) + '\n');
  console.log(`OK: ${toned.length} toned pictures written to static/avatars/tones; presets now ${cfg.presets.length}`);
}
