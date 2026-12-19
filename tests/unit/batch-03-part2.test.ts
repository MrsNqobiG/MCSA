// §1 welcome, Gemini batch 03 part 2 (reviewed 19 Dec 2026): welcome-flow.js (ON-01 install states, ON-30 tour rules)
// and static guards over ON-01, ON-02, ON-28, ON-30. N1, ON-03 and ON-29 went with their dropped screens.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { canOfferTour, resolveInstallSurface, resolveTourStopIndex } from '../../src/lib/welcome-flow.js';
import cfg from '../../config/onboarding.v0.json';

const PAGES = [
  'src/routes/welcome/install/+page.svelte',
  'src/routes/welcome/install/iphone/+page.svelte',
  'src/routes/welcome/story/+page.svelte',
  'src/routes/welcome/tour/+page.svelte'
] as const;

/** Static guards over the kept page files (they check what they grep for; behaviour is in the cases above). */
function guard(files: readonly string[]) {
  for (const file of files) {
    const src = fs.readFileSync(file, 'utf8');
    const markup = src.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
    // HelpLink first, outside <main>
    expect(markup.indexOf('<HelpLink'), `${file}: HelpLink`).toBeGreaterThanOrEqual(0);
    expect(markup.indexOf('<HelpLink'), `${file}: HelpLink before main`).toBeLessThan(markup.indexOf('<main'));
    expect(src, `${file}: screen code`).toMatch(/<main[^>]*data-screen-code="[A-Z0-9-]+"/);
    // no raw HTML, no colour values, no gradients/blur, no logging, no typed numbers, no Crisis-team components
    expect(src).not.toMatch(/\{@html|innerHTML|console\./);
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
    expect(src).not.toMatch(/gradient\(|blur\(/);
    expect(src).not.toMatch(/tel:|wa\.me|\d{3}[\s-]?\d{3}[\s-]?\d{3,4}/);
    expect(src).not.toMatch(/PlainNumbersBlock|QuickExitButton|GrootmanWorryCard|\$lib\/components\//);
    expect(src).not.toMatch(/sessionStorage/);
  }
}

describe('welcome-flow.js', () => {
  it('picks the ON-01 install state in a fixed order', () => {
    expect(resolveInstallSurface({ isInstalled: true, isOffline: true, isIos: true, hasInstallPrompt: true })).toBe('installed');
    expect(resolveInstallSurface({ isOffline: true, isIos: true })).toBe('offline');
    expect(resolveInstallSurface({ isIos: true, hasInstallPrompt: true })).toBe('ios');
    expect(resolveInstallSurface({ hasInstallPrompt: true })).toBe('promptable');
    expect(resolveInstallSurface()).toBe('manual');
  });

  it('never offers the tour to moderators or on the help, heavy check-in or care paths', () => {
    expect(canOfferTour({ role: 'member' })).toEqual({ allowed: true, reason: 'ok' });
    expect(canOfferTour({ role: 'moderator' }).reason).toBe('moderator_no_tour');
    expect(canOfferTour({ role: 'room_moderator' }).allowed).toBe(false);
    for (const from of ['help', 'heavy-checkin', 'care-thread']) expect(canOfferTour({ from }).reason).toBe('protected_context');
  });

  it('clamps a single tour stop to the configured stops', () => {
    const n = cfg.on30.stops.length;
    expect(resolveTourStopIndex('1')).toBe(0);
    expect(resolveTourStopIndex(String(n))).toBe(n - 1);
    for (const bad of ['0', String(n + 1), '1.5', 'x', '', null]) expect(resolveTourStopIndex(bad)).toBeNull();
  });
});

describe('static guards: ON-01, ON-02, ON-28, ON-30', () => {
  it('keeps help first and no forbidden patterns; no storage writes; no links to routes that do not exist', () => {
    guard(PAGES);
    for (const f of PAGES) {
      const src = fs.readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/localStorage|\/settings\/icon|\/welcome\/(start|join|customise|phone-safety)/);
    }
    // the tour's stop links all point at routes or app screens that exist
    for (const s of cfg.on30.stops) expect(s.href).toMatch(/^\/(help|better-man|\?screen=(home|settings)(&overlay=checkin)?)$/);
  });
  it('ON-02 draws one icon per step (the mangled Icon line is rewritten)', () => {
    const src = fs.readFileSync('src/routes/welcome/install/iphone/+page.svelte', 'utf8');
    expect(src).toContain("<Icon name={s.number === 1 ? 'share-2' : s.number === 2 ? 'download' : 'circle-check'} size={20}/>");
  });
});
