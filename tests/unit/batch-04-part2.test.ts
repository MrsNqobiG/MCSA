// N4 PIN and N101 milestones, Gemini batch 04 part 2 (reviewed 19 Dec 2026): pin-lock.js (on-phone PBKDF2, never the
// PIN itself) and milestone share rules (used by /milestones/[id]), plus static guards over the two PIN pages, which must
// say the lock is not switched on. ON-19, ON-20 and ON-21..23 went with their dropped screens.
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import {
  PIN_STORAGE_KEY,
  hashPinOnDevice,
  readStoredPin,
  removeStoredPin,
  savePinOnDevice,
  validatePinFormat,
  validatePinPair,
  verifyPinOnDevice
} from '../../src/lib/pin-lock.js';
import { MILESTONES, buildMilestoneShareText, milestoneById } from '../../src/lib/do-over-milestones.js';

const PAGES = ['src/routes/lock/pin/+page.svelte', 'src/routes/lock/unlock/+page.svelte'] as const;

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

/** a minimal in-memory localStorage for the node test environment */
class MemoryStorage {
  #m = new Map<string, string>();
  getItem(k: string) { return this.#m.has(k) ? (this.#m.get(k) as string) : null; }
  setItem(k: string, v: string) { this.#m.set(k, String(v)); }
  removeItem(k: string) { this.#m.delete(k); }
  clear() { this.#m.clear(); }
  key(i: number) { return [...this.#m.keys()][i] ?? null; }
  get length() { return this.#m.size; }
}

describe('pin-lock.js', () => {
  beforeEach(() => { (globalThis as { localStorage?: Storage }).localStorage = new MemoryStorage() as unknown as Storage; });

  it('accepts 4 to 6 digits only, and a matching pair', () => {
    expect(validatePinFormat('1234')).toEqual({ ok: true, pin: '1234' });
    expect(validatePinFormat('123456')).toEqual({ ok: true, pin: '123456' });
    for (const bad of ['123', '1234567', '12ab', '', null]) expect(validatePinFormat(bad)).toEqual({ ok: false, reason: 'invalid_pin' });
    expect(validatePinPair('4821', '4821')).toEqual({ ok: true, pin: '4821' });
    expect(validatePinPair('4821', '4822')).toEqual({ ok: false, reason: 'mismatch' });
  });

  it('hashes with a fresh salt, never keeps the PIN, verifies the right PIN and rejects others', async () => {
    const a = await hashPinOnDevice('2468');
    const b = await hashPinOnDevice('2468');
    expect(a.salt).not.toBe(b.salt);
    expect(JSON.stringify(a)).not.toContain('2468');
    expect(await verifyPinOnDevice('2468', a)).toBe(true);
    expect(await verifyPinOnDevice('2469', a)).toBe(false);
    expect(await verifyPinOnDevice('2468', { ...a, iterations: 5 })).toBe(false);
    expect(await verifyPinOnDevice('2468', null)).toBe(false);
  });

  it('saves, reads back and removes the record on this phone', async () => {
    expect(readStoredPin()).toBeNull();
    await savePinOnDevice('9753');
    const rec = readStoredPin();
    expect(rec).not.toBeNull();
    expect(localStorage.getItem(PIN_STORAGE_KEY)).not.toContain('9753');
    expect(await verifyPinOnDevice('9753', rec)).toBe(true);
    expect(removeStoredPin()).toBe(true);
    expect(readStoredPin()).toBeNull();
    localStorage.setItem(PIN_STORAGE_KEY, '{not json');
    expect(readStoredPin()).toBeNull();
  });
});

describe('milestones (N101)', () => {
  it('blocks sharing right after help, leaves the handle off outside cards, awards no Man Power', () => {
    const id = MILESTONES[0].id;
    expect(milestoneById(id)?.id).toBe(id);
    expect(milestoneById('nope')).toBeNull();
    expect(buildMilestoneShareText({ milestoneId: id, destination: 'crew', from: 'help' })).toEqual({ ok: false, reason: 'blocked_after_help' });
    const outside = buildMilestoneShareText({ milestoneId: id, destination: 'outside' });
    expect(outside).toMatchObject({ ok: true, includesHandle: false, trackingEnabled: false, awardsManPower: false });
    expect(buildMilestoneShareText({ milestoneId: 'nope', destination: 'wins' })).toEqual({ ok: false, reason: 'unknown_milestone' });
  });
});

describe('static guards: N4 PIN pages', () => {
  it('keep help first, say the lock is not switched on, and guard the early tap', () => {
    guard(PAGES);
    for (const f of PAGES) {
      const src = fs.readFileSync(f, 'utf8');
      expect(src, f).toMatch(/copy\.notOnYet/);
      expect(src, f).toMatch(/type="submit"[^>]*disabled=\{[^}]*!mounted/);
      expect(src, f).not.toMatch(/Weather|quickExit|href="\/recover"/);
    }
  });
});
