// ON-25, N6, ON-26 and N104, Gemini batch 04 part 3 and batch 11 (reviewed 19 Dec 2026): welcome-recovery.js (signed-out
// reasons, safe sign-in return, first-visit offline state) and static guards. The ON-24 welcome-back screen and its
// banner were dropped (the banner is gone from the shared components), so there are no welcome-back assertions here.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import {
  buildSignInReturnHref,
  resolveFirstVisitOfflineState,
  resolveSessionExpiredReason
} from '../../src/lib/welcome-recovery.js';

const PAGES = [
  'src/routes/recover/cant-get-in/+page.svelte',
  'src/routes/session-expired/+page.svelte',
  'src/routes/welcome/no-signal/+page.svelte',
  'src/routes/goodbye/+page.svelte'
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

describe('welcome-recovery.js', () => {
  it('names why he was signed out', () => {
    expect(resolveSessionExpiredReason('elsewhere').reason).toBe('elsewhere');
    expect(resolveSessionExpiredReason('anything').reason).toBe('expired');
    expect(resolveSessionExpiredReason(null).message.length).toBeGreaterThan(0);
  });
  it('never builds an open redirect into /signin', () => {
    expect(buildSignInReturnHref('/goals')).toBe('/signin?next=%2Fgoals');
    expect(buildSignInReturnHref('//evil.example')).toBe('/signin?next=%2F%3Fscreen%3Dhome');
    expect(buildSignInReturnHref(undefined)).toBe('/signin?next=%2F%3Fscreen%3Dhome');
  });
  it('reads the ON-26 card state', () => {
    expect(resolveFirstVisitOfflineState('missing')).toBe('card_not_saved');
    expect(resolveFirstVisitOfflineState(null)).toBe('card_saved');
  });
});

describe('static guards: ON-25, N6, ON-26, N104', () => {
  it('keeps help first and no forbidden patterns', () => {
    guard(PAGES);
  });
  it('ON-25 has no field and leaves recovery to /recover; ON-26 stays plain; N104 keeps nothing on the phone and sends only his answer', () => {
    const cant = fs.readFileSync('src/routes/recover/cant-get-in/+page.svelte', 'utf8');
    expect(cant).not.toMatch(/<form|<input|fetch\(/);
    expect(cant).toMatch(/href="\/recover"/);
    const noSignal = fs.readFileSync('src/routes/welcome/no-signal/+page.svelte', 'utf8');
    expect(noSignal).toMatch(/data-plain=""/);
    expect(noSignal).not.toMatch(/LookPage/);
    expect(noSignal).toContain('<p class="help-out"><a href="/help" data-sveltekit-reload>Open the help numbers</a></p>');
    const bye = fs.readFileSync('src/routes/goodbye/+page.svelte', 'utf8');
    expect(bye).not.toMatch(/<form|localStorage|sessionStorage|indexedDB|toast\(/);
    expect(bye.match(/send\(fetch|read\(fetch|fetch\(/g)).toEqual(['send(fetch']);
  });
});
