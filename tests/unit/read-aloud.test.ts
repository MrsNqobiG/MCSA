import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createReader } from '../../src/lib/read-aloud.js';
import { ACCESS_STORE } from '../../src/lib/access-prefs.js';

/** X-17 (F146) — the one read-aloud control. A stood-in voice: it records what it is asked to say, and ends when told to. */
type U = { text: string; rate: number; voice: { voiceURI: string }; onend?: () => void; onerror?: (e: unknown) => void };
let said: U[], voices: { voiceURI: string; lang: string; localService: boolean }[], hear: (() => void)[], kept: Record<string, string>;
const here = { voiceURI: 'here', lang: 'en-ZA', localService: true }, away = { voiceURI: 'away', lang: 'en-GB', localService: false };
const words = () => said.map((u) => u.text);
beforeEach(() => {
  said = []; voices = [away, here]; hear = []; kept = {};
  vi.useFakeTimers();
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(public text: string) {} });
  vi.stubGlobal('speechSynthesis', { getVoices: () => voices, speak: (u: U) => { said.push(u); }, cancel: () => {}, addEventListener: (_: string, f: () => void) => { hear.push(f); }, removeEventListener: (_: string, f: () => void) => { hear = hear.filter((x) => x !== f); } });
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept[k] ?? null, setItem: (k: string, v: string) => { kept[k] = v; }, removeItem: () => {} });
});
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
const reader = () => { const seen: string[] = []; const r = createReader((n) => seen.push(n.state)); return { r, seen, last: () => seen.at(-1) }; };

describe('X-17: read aloud', () => {
  it('says one piece at a time, with a voice on the phone only, and goes back by itself at the end', () => {
    const a = reader();
    a.r.start(['One. Two.', 'Three']);
    expect(words()).toEqual(['One.']);
    said[0].onend!(); said[1].onend!();
    expect(words()).toEqual(['One.', 'Two.', 'Three']);
    expect(said.every((u) => u.voice.voiceURI === 'here')).toBe(true);
    expect(a.last()).toBe('reading');
    said[2].onend!();
    expect(a.last()).toBe('idle');
  });
  it('Pause keeps the place; Carry on says that piece again; the ended piece never moves it on', () => {
    const a = reader();
    a.r.start(['One.', 'Two.', 'Three.']);
    said[0].onend!();
    a.r.pause();
    expect(a.last()).toBe('paused');
    said[1].onend!(); said[1].onerror!({ error: 'interrupted' }); // what a browser says after a cancel
    expect(a.last()).toBe('paused');
    a.r.resume();
    expect(words()).toEqual(['One.', 'Two.', 'Two.']);
    a.r.stop();
    said[2].onend!();
    expect(words()).toHaveLength(3);
    expect(a.last()).toBe('idle');
  });
  it('a new speed starts the same piece again, is kept on the phone, and stops at both ends', () => {
    kept[ACCESS_STORE] = JSON.stringify({ textScale: 1.5, rate: 1.5 });
    const a = reader();
    a.r.start(['One.', 'Two.']);
    a.r.speed(1); a.r.speed(1);
    expect(said.map((u) => [u.text, u.rate])).toEqual([['One.', 1.5], ['One.', 2]]);
    expect(JSON.parse(kept[ACCESS_STORE])).toMatchObject({ rate: 2, textScale: 1.5 });
  });
  it('one voice: a second reading ends the first, and its button is told', () => {
    const a = reader(), b = reader();
    a.r.start(['A.']); b.r.start(['B.']);
    expect(a.last()).toBe('idle');
    a.r.stop(); // the first one's page part goes away: the second carries on
    expect(b.last()).toBe('reading');
    said[0].onend!();
    expect(words()).toEqual(['A.', 'B.']);
    b.r.stop();
  });
  it('waits a moment for a browser that lists its voices late; with none of its own it says so and says no word', async () => {
    voices = [away];
    const a = reader();
    a.r.start(['One.']);
    expect(a.last()).toBe('looking');
    voices = [away, here]; hear.forEach((f) => f());
    await vi.advanceTimersByTimeAsync(0);
    expect(words()).toEqual(['One.']);
    expect(hear).toEqual([]);
    a.r.stop();
    voices = [away];
    a.r.start(['One.']);
    await vi.advanceTimersByTimeAsync(2000);
    expect(a.last()).toBe('no-voice');
    expect(said).toHaveLength(1);
    a.r.start(['One.']); a.r.stop(); // he left while it was looking
    voices = [here];
    await vi.advanceTimersByTimeAsync(2000);
    expect(said).toHaveLength(1);
  });
  it('no voice engine, or one that fails: said, never a dead button', () => {
    const a = reader();
    a.r.start(['One.']);
    said[0].onerror!({ error: 'synthesis-failed' });
    expect(a.last()).toBe('failed');
    vi.stubGlobal('speechSynthesis', undefined);
    a.r.start(['One.']);
    expect(a.last()).toBe('unsupported');
  });
});
