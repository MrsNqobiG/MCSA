#!/usr/bin/env node
/**
 * no-flash — WCAG 2.2 SC 2.3.1 (Three Flashes or Below Threshold), for everyone (canonical 24 Oct; Δ040: "nothing flashes
 * more than 3 times a second"). L404. Fails the build if client code can repeat a visual change faster than 3 times a
 * second. Conservative on purpose: it cannot tell a luminance flash from a fast spin, so ANY repeating animation under
 * 334 ms fails, and a repeating one whose speed it cannot read (var(), calc(), a timer with an unknown delay) fails too.
 * Checks: CSS animation shorthand (comma lists too) and longhands, Svelte style: directives, inline styles; client
 * setInterval (the delay argument found by bracket matching; a named constant looked up in the same file); el.animate()
 * with iterations; SVG/SMIL repeatCount; <blink> and text-decoration: blink; animated image formats (.gif, .apng).
 * Cannot see: a video's own frames (the app has none), requestAnimationFrame or setTimeout loops, animated WebP/AVIF.
 * It catches what it mechanically checks, and says so (CLAUDE.md §6).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SELF = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(SELF), '..', '..');
const MIN_MS = 334; // 3 flashes a second at most

/** @param {string} v @returns {number | null} */
const ms = (v) => { const m = String(v).trim().toLowerCase().match(/^(\d*\.?\d+)(ms|s)$/); return m ? Math.round(Number(m[1]) * (m[2] === 's' ? 1000 : 1)) : null; };
/** @param {string} t */
const repeats = (t) => t === 'infinite' || (/^\d*\.?\d+$/.test(t) && Number(t) > 1);
/** @param {string} s */
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
/** split on commas that are not inside brackets @param {string} s */
function splitTop(s) {
  /** @type {string[]} */
  const out = [];
  let depth = 0, cur = '';
  for (const c of s) {
    if (c === '(' || c === '[' || c === '{') depth++;
    if (c === ')' || c === ']' || c === '}') depth--;
    if (c === ',' && depth === 0) { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}

/** @param {string} file @param {string} raw @returns {string[]} */
export function findFlashes(file, raw) {
  /** @type {string[]} */
  const out = [];
  if (/\.(gif|apng)$/i.test(file)) return [`${file}: animated image format (can flash; none allowed)`];
  const text = stripComments(raw);
  if (/text-decoration\s*:\s*blink|<blink\b/i.test(text)) out.push(`${file}: blink`);

  // shorthand, in CSS, inline styles and Svelte style:animation="…"
  for (const m of text.matchAll(/(?:^|[^-\w])animation\s*[:=]\s*["']?([^;}"'<>]+)/gi)) {
    for (const one of splitTop(m[1].replace(/!important/i, ''))) {
      const parts = one.toLowerCase().split(/\s+/);
      if (parts.includes('none')) continue;
      if (!parts.some(repeats)) continue;
      const dur = parts.map(ms).find((x) => x !== null);
      if (dur == null) { if (/var\(|calc\(/.test(one)) out.push(`${file}: repeating animation "${one}" with a speed this audit cannot read`); continue; }
      if (dur < MIN_MS) out.push(`${file}: animation "${one}" repeats every ${dur} ms`);
    }
  }
  // longhands, anywhere in the file (a count can sit in another rule): any short duration + any repetition fails
  const durs = [...text.matchAll(/animation-duration\s*[:=]\s*["']?([^;}"'<>]+)/gi)].flatMap((m) => splitTop(m[1]).map(ms));
  const reps = [...text.matchAll(/animation-iteration-count\s*[:=]\s*["']?([^;}"'<>]+)/gi)].flatMap((m) => splitTop(m[1].toLowerCase()));
  const shortest = Math.min(...durs.filter((d) => d !== null).map(Number));
  if (reps.some(repeats) && shortest < MIN_MS) out.push(`${file}: animation-duration ${shortest} ms with a repeating iteration count`);

  // setInterval(callback, delay): the delay is the last top-level argument
  for (const m of text.matchAll(/setInterval\s*\(/g)) {
    let depth = 1, i = (m.index ?? 0) + m[0].length;
    const start = i;
    while (i < text.length && depth > 0) { const c = text[i]; if ('([{'.includes(c)) depth++; else if (')]}'.includes(c)) depth--; i++; }
    const args = splitTop(text.slice(start, i - 1));
    const delay = args[args.length - 1] ?? '';
    let n = /^\d+$/.test(delay) ? Number(delay) : null;
    if (n === null && /^[A-Za-z_$][\w$]*$/.test(delay)) {
      const c = text.match(new RegExp(`(?:const|let|var)\\s+${delay}\\s*=\\s*(\\d+)\\b`));
      n = c ? Number(c[1]) : null;
    }
    if (args.length < 2) n = 0; // no delay = as fast as the browser allows
    if (n === null) out.push(`${file}: setInterval with a delay this audit cannot read ("${delay}")`);
    else if (n < MIN_MS) out.push(`${file}: setInterval every ${n} ms`);
  }
  // Web Animations: el.animate(frames, { duration, iterations })
  for (const m of text.matchAll(/\.animate\s*\([\s\S]{0,400}?\{([^{}]*iterations[^{}]*)\}/g)) {
    const it = m[1].match(/iterations\s*:\s*(Infinity|\d*\.?\d+)/);
    const d = m[1].match(/duration\s*:\s*(\d+)/);
    if (it && (it[1] === 'Infinity' || Number(it[1]) > 1) && (!d || Number(d[1]) < MIN_MS)) out.push(`${file}: el.animate repeats every ${d ? d[1] : '?'} ms`);
  }
  // SVG / SMIL
  for (const m of text.matchAll(/<animate\w*\b[^>]*>/gi)) {
    const rc = m[0].match(/repeatCount\s*=\s*["']([^"']+)["']/i);
    const d = m[0].match(/\bdur\s*=\s*["']([^"']+)["']/i);
    if (rc && (rc[1] === 'indefinite' || Number(rc[1]) > 1) && (!d || (ms(d[1]) ?? 0) < MIN_MS)) out.push(`${file}: SVG animation repeats every ${d ? d[1] : '?'}`);
  }
  return out;
}

const SCOPES = ['src', 'static'];
const SKIP = /(^|\/)(server|api)\/|hooks\.server\.ts$|\.server\.(ts|js)$/; // server code never draws on a screen
/** @param {string} p @returns {Generator<string>} */
function* walk(p) { const st = fs.statSync(p); if (st.isDirectory()) { for (const e of fs.readdirSync(p)) yield* walk(path.join(p, e)); } else yield p; }

if (process.argv[1] && path.resolve(process.argv[1]) === SELF) {
  /** @type {string[]} */
  const fails = [];
  let files = 0;
  for (const s of SCOPES) {
    const dir = path.join(ROOT, s);
    if (!fs.existsSync(dir)) continue;
    for (const f of walk(dir)) {
      const rel = path.relative(ROOT, f).split(path.sep).join('/');
      if (SKIP.test(rel)) continue;
      if (/\.(gif|apng)$/i.test(f)) { fails.push(...findFlashes(rel, '')); continue; }
      if (!/\.(css|svelte|js|mjs|ts|html|svg)$/.test(f)) continue;
      files++;
      fails.push(...findFlashes(rel, fs.readFileSync(f, 'utf8')));
    }
  }
  if (!files) { console.error('FAIL no-flash — scanned 0 files: the audit is looking in the wrong place'); process.exit(1); }
  if (fails.length) { console.error('FAIL no-flash (WCAG 2.3.1)\n  ' + fails.join('\n  ')); process.exit(1); }
  console.log(`PASS no-flash — ${files} client files: no animation, timer or image that can flash more than 3 times a second`);
}
