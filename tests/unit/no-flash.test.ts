// L404 — WCAG 2.3.1 (three flashes or below threshold), for everyone (canonical 24 Oct; Δ040): a build-failing audit.
import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { findFlashes } from '../../scripts/audit/no-flash.mjs';

const one = (file: string, text: string, re: RegExp) => expect(findFlashes(file, text)).toEqual([expect.stringMatching(re)]);
const none = (file: string, text: string) => expect(findFlashes(file, text)).toEqual([]);

describe('no-flash: animations', () => {
  it('shorthand, at the boundary: 333 ms fails, 334 ms passes, units in any case', () => {
    one('a.css', '.x { animation: a 333ms infinite; }', /repeats every 333 ms/);
    none('a.css', '.x { animation: a 334ms infinite; }');
    one('a.css', '.x { animation: a 0.333s infinite; }', /repeats every 333 ms/);
    one('a.css', '.x { animation: a 200MS infinite; }', /repeats every 200 ms/);
    none('a.css', '.x { animation: a 1s infinite; }');
    none('a.css', '.x { animation: a 1000ms infinite; }');
  });
  it('a count above one repeats; one does not; a fractional count above one repeats', () => {
    one('a.css', '.x { animation: pulse 300ms ease-in-out 5 alternate; }', /repeats every 300 ms/);
    one('a.css', '.x { animation: pulse 300ms 1.5; }', /repeats every 300 ms/);
    none('a.css', '.x { animation: fade 200ms 1; }');
    none('a.css', '.x { animation: fade 0.2s; }');
  });
  it('a comma list: each animation is checked', () => {
    one('a.css', '.x { animation: a 100ms infinite, b 2s infinite; }', /"a 100ms infinite" repeats every 100 ms/);
  });
  it('none, in any position, is no animation', () => {
    none('a.css', '* { animation: none !important; transition: none !important; }');
    none('a.css', '.x { animation: 100ms none infinite; }');
  });
  it('a repeating animation whose speed cannot be read fails', () => {
    one('a.css', '.x { animation: a var(--d) infinite; }', /cannot read/);
  });
  it('longhands, even in different rules', () => {
    one('a.css', '.x { animation-name: a; animation-duration: .1s; animation-iteration-count: infinite; }', /animation-duration 100 ms/);
    one('a.css', '.x { animation-duration: 100ms } .y { animation-iteration-count: 2 }', /animation-duration 100 ms/);
  });
  it('inline styles and Svelte style: directives', () => {
    one('a.svelte', '<div style="animation:a 100ms infinite">', /repeats every 100 ms/);
    one('a.svelte', '<div style:animation="a 100ms infinite">', /repeats every 100 ms/);
  });
  it('comments are not code', () => {
    none('a.css', '/* animation: a 100ms infinite */');
  });
});

describe('no-flash: timers and scripted animation', () => {
  it('setInterval at the boundary, with commas inside the callback', () => {
    one('x.svelte', 'setInterval(() => (on = !on), 333)', /every 333 ms/);
    none('x.svelte', 'setInterval(() => (on = !on), 334)');
    none('x.svelte', 'setInterval(() => { f(a, 5) }, 1000)');
    one('x.svelte', 'setInterval(() => { f(a, 5000) }, 5)', /every 5 ms/);
  });
  it('a named delay is looked up; an unknown one fails', () => {
    none('x.js', 'const TICK = 1000; setInterval(f, TICK)');
    one('x.js', 'const TICK = 100; setInterval(f, TICK)', /every 100 ms/);
    one('x.js', 'setInterval(f, cfg.tick)', /cannot read/);
  });
  it('el.animate with iterations', () => {
    one('x.js', 'el.animate([{opacity:0},{opacity:1}], { duration: 100, iterations: Infinity })', /el.animate repeats every 100 ms/);
    none('x.js', 'el.animate([{opacity:0},{opacity:1}], { duration: 1000, iterations: Infinity })');
  });
  it('SVG SMIL', () => {
    one('x.svg', '<animate attributeName="opacity" dur="0.2s" repeatCount="indefinite"/>', /SVG animation/);
    none('x.svg', '<animate attributeName="opacity" dur="2s" repeatCount="indefinite"/>');
  });
});

describe('no-flash: blink and images', () => {
  it('blink and animated image formats', () => {
    one('a.css', 'span { text-decoration: blink }', /blink/);
    one('a.html', '<blink>hi</blink>', /blink/);
    one('static/x.gif', '', /animated image/);
  });
});

describe('no-flash: the repo today', () => {
  it('passes, having scanned real files', () => {
    const root = path.resolve(__dirname, '..', '..');
    const r = spawnSync(process.execPath, [path.join(root, 'scripts', 'audit', 'no-flash.mjs')], { encoding: 'utf8', cwd: root });
    expect(r.stdout + r.stderr).toMatch(/PASS no-flash — ([1-9]\d*) client files/);
    expect(r.status).toBe(0);
  });
});
