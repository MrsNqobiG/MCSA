// §1 welcome, Gemini batch 03 part 1 (reviewed 19 Dec 2026): onboarding.js rules (open-redirect defence, the 18+ choice,
// the webinar helpers /webinars uses) and static guards over ON-27, ON-07, ON-05, ON-06. The founding-cohort invite
// (ON-31) tests went with the dropped screen.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { formatDataMb, resolveAgeChoice, validateReturnTarget } from '../../src/lib/onboarding.js';
import { DEMO_WEBINARS, filterWebinars } from '../../src/lib/webinars.js';

const PAGES = [
  'src/routes/welcome/age/+page.svelte',
  'src/routes/welcome/under-18/+page.svelte',
  'src/routes/welcome/about/+page.svelte',
  'src/routes/welcome/someone-else/+page.svelte'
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

describe('onboarding.js: return targets and the 18+ choice', () => {
  it('allows only plain relative paths as return targets', () => {
    expect(validateReturnTarget('/webinars')).toBe('/webinars');
    expect(validateReturnTarget('/welcome/story?step=1')).toBe('/welcome/story?step=1');
    expect(validateReturnTarget('//evil.example/phish')).toBe('/welcome/story');
    expect(validateReturnTarget('https://evil.example')).toBe('/welcome/story');
    expect(validateReturnTarget('/\\evil.example')).toBe('/welcome/story');
    expect(validateReturnTarget('javascript:alert(1)')).toBe('/welcome/story');
    expect(validateReturnTarget(42)).toBe('/welcome/story');
    expect(validateReturnTarget('/x', '/')).toBe('/x');
  });

  it('sends under-18 to ON-07 and never persists the answer; 18+ goes on to a safe target', () => {
    expect(resolveAgeChoice('under_18')).toEqual({ allowed: false, nextHref: '/welcome/under-18', persisted: false });
    expect(resolveAgeChoice('18_plus')).toEqual({ allowed: true, nextHref: '/welcome/story', persisted: false });
    expect(resolveAgeChoice('18_plus', '//evil.example').nextHref).toBe('/welcome/story');
    expect(resolveAgeChoice('18_plus', '/webinars').nextHref).toBe('/webinars?confirmed18=1');
  });

  it('filters webinars to saved ones and formats data sizes', () => {
    expect(filterWebinars(DEMO_WEBINARS).length).toBe(DEMO_WEBINARS.length);
    const first = DEMO_WEBINARS[0].id;
    expect(filterWebinars(DEMO_WEBINARS, { onlySaved: true, savedIds: [first] }).map((w) => w.id)).toEqual([first]);
    expect(filterWebinars(DEMO_WEBINARS, { onlySaved: true })).toEqual([]);
    expect(formatDataMb(4.25)).toBe('4.3 MB');
    expect(formatDataMb(-1)).toBe('0 MB');
    // the speakers are synthetic and say so (CLAUDE.md §0 rule 6): never "Verified"
    for (const w of DEMO_WEBINARS) expect(w.role).toMatch(/synthetic demo profile/);
  });
});

describe('ON-07 under 18 collects nothing (AGE_POLICY 18_PLUS)', () => {
  it('has no form, field, storage, network or script work, and links plainly to /help', () => {
    const src = fs.readFileSync('src/routes/welcome/under-18/+page.svelte', 'utf8');
    expect(src).not.toMatch(/<form|<input|<textarea|<select|localStorage|sessionStorage|fetch\(|onMount|\$effect/);
    expect(src).not.toMatch(/LookPage/);
    expect(src).toContain('<p class="help-out"><a href="/help" data-sveltekit-reload>Open the help numbers</a></p>');
  });
  it('ON-27 is two plain links (works with JavaScript off) and stores nothing', () => {
    const src = fs.readFileSync('src/routes/welcome/age/+page.svelte', 'utf8');
    expect(src).not.toMatch(/<form|localStorage|fetch\(/);
    expect(src).toMatch(/data-action="on27.under18"/);
  });
});

describe('static guards: ON-27, ON-07, ON-05, ON-06', () => {
  it('keeps help first, plain help-out links, and no forbidden patterns', () => {
    guard(PAGES);
    expect(fs.readFileSync('src/routes/welcome/someone-else/+page.svelte', 'utf8')).toContain('href="/help" data-sveltekit-reload>Open the help numbers');
  });
});
