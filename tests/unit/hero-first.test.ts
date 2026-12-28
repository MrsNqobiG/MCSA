import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { LOOK_VERSION } from '../../src/lib/look/look-version.js';

/** L893: Home's photo is asked for by the first script in the page, only where he wants photos, and the first screen never fades in from nothing. */
const boot = fs.readFileSync('static/theme-boot.js', 'utf8');
/** the script as the page runs it, with only what it touches: which files it asks for ahead */
const asked = (address: string, kept: Record<string, string> = {}) => {
  const links: Record<string, string>[] = [], marks = new Set<string>();
  const document = {
    documentElement: { setAttribute: (k: string) => marks.add(k), hasAttribute: (k: string) => marks.has(k) },
    createElement: () => { const l: Record<string, unknown> = {}; l.setAttribute = (k: string, v: string) => { l[k] = v; }; return l; },
    head: { appendChild: (l: Record<string, string>) => links.push(l) }
  };
  const at = new URL(address, 'https://mcsa.test');
  new Function('document', 'location', 'localStorage', 'window', 'addEventListener', boot)(document, at, { getItem: (k: string) => kept[k] ?? null }, {}, () => {});
  return links.filter((l) => l.rel === 'preload').map((l) => l.href);
};

describe('Home\'s photo comes with the first words', () => {
  it('is asked for at its real address, once, in Best experience', () => {
    for (const a of ['/?screen=home', '/?x=1&screen=home']) expect(asked(a), a).toEqual([`/look/room-faith.avif?v=${LOOK_VERSION}`]);
    expect(fs.existsSync('static/look/room-faith.avif')).toBe(true);
    expect(fs.readFileSync('src/lib/screens/HomeScreen.svelte', 'utf8').match(/<Photo slot="[^"]+"[^>]* eager/g)).toEqual([expect.stringContaining('slot="room-faith"')]);
  });
  it('is not asked for on the first page, which has no photo: he would pay for one he never sees (L1123)', () => {
    for (const f of ['LandingScreen', '../look/NameReveal']) expect(fs.readFileSync(`src/lib/screens/${f}.svelte`, 'utf8')).not.toContain('<Photo');
    for (const a of ['/', '/?x=1']) expect(asked(a).join(), a).not.toContain('/look/');
  });
  it('the first page asks for its emblem instead: the one that shows, and never on another screen (L1139)', () => {
    const at = (n: string) => `/brand/${n}.webp`, reveal = fs.readFileSync('src/lib/look/NameReveal.svelte', 'utf8');
    for (const a of ['/', '/?x=1', '/?screen=landing']) { expect(asked(a), a).toEqual([at('mcsa-emblem')]); expect(asked(a, { 'mcsa.theme.v1': 'dark' }), a).toEqual([at('mcsa-emblem-light')]); }
    for (const a of ['/?screen=landings', '/?screen=rooms', '/better-man']) expect(asked(a), a).toEqual([]);
    expect(reveal).toContain(`class="on-light" src="${at('mcsa-emblem')}"`); expect(reveal).toContain(`class="on-dark" src="${at('mcsa-emblem-light')}"`);
    for (const n of ['mcsa-emblem', 'mcsa-emblem-light']) expect(fs.existsSync('static' + at(n))).toBe(true);
  });
  it('is never asked for in Battery saver or Offline-ready, on his help screens or on any other page', () => {
    for (const mode of ['saver', 'offline']) expect(asked('/?screen=home', { 'mcsa.mode.v1': mode }), mode).toEqual([]);
    expect(asked('/?screen=home', { 'mcsa.mix.v1': JSON.stringify({ mark: 'saver' }) })).toEqual([]);
    for (const a of ['/?screen=crisis', '/?x=1&screen=tier', '/help', '/journal', '/?screen=homely']) expect(asked(a), a).toEqual([]);
  });
  // N4: the lock's own Help link is written here too; a link loads nothing until he taps it
  it('that script can ask for nothing else: three addresses, on this site, and no way to send anything', () => {
    expect(boot.replace("help.href = '/help';", '').match(/\.(href|src|action)\s*=[^=]|open\(|import\(|new (Image|WebSocket|EventSource|Worker)/g)).toEqual(['.href = ']);
    expect(boot).toContain(`'/look/room-faith.avif?v=${LOOK_VERSION}'`); expect(boot).toContain('l.href = pic;');
    expect(boot.match(/'\/(?:look|brand)\/[^']+'/g)).toHaveLength(3); expect(boot).not.toMatch(/https?:\/\//);
  });
  it('that script is the first in the page, before every style file', () => {
    const html = fs.readFileSync('src/app.html', 'utf8');
    expect(html.indexOf('/theme-boot.js')).toBeGreaterThan(0); expect(html.indexOf('/theme-boot.js')).toBeLessThan(html.indexOf('%sveltekit.head%'));
    expect(html.match(/<script[^>]*src="([^"]+)"/)![1]).toBe('/theme-boot.js');
  });
  it('a screen fades in only once the app\'s code runs, so never the first one he sees', () => {
    const css = fs.readFileSync('src/lib/look/look.css', 'utf8'), fades = [...css.matchAll(/^.*\.phone \.lk[^{]*\{ (?:transition: opacity|opacity: 0).*$/gm)].map((m) => m[0]);
    expect(fades).toHaveLength(2); for (const f of fades) expect(f).toContain('html[data-ready]');
  });
});
