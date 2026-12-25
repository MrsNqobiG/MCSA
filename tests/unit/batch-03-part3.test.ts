// §1 avatar steps, Gemini batch 03 part 3 (reviewed 19 Dec 2026): avatar-flow.js (ON-12 filters and the real save through
// /api/profile/avatar, ON-13 scenes) and static guards over ON-12, ON-13 and the ON-08 onboarding step. The generated-
// avatar screens (ON-10, ON-11) and Gemini's separate ON-08 settings store went with their dropped code.
import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import {
  AVATAR_PRESETS,
  AVATAR_SCENES,
  filterAvatarPresets,
  saveAvatarChoice,
  toneGroupOfPreset,
  validateAvatarSelection,
  validateSceneSelection
} from '../../src/lib/avatar-flow.js';
import { PRESET_KEY } from '../../src/lib/avatar-describe.js';

const PAGES = [
  'src/routes/avatar/gallery/+page.svelte',
  'src/routes/avatar/scene/+page.svelte',
  'src/routes/welcome/access/+page.svelte'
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

describe('avatar-flow.js: the 40 ready-made portraits and 10 scenes', () => {
  it('groups tones by number and filters by tone and words', () => {
    expect(AVATAR_PRESETS.length).toBe(40);
    expect(toneGroupOfPreset(AVATAR_PRESETS[0])).toBe('deep');
    expect(toneGroupOfPreset(AVATAR_PRESETS[39])).toBe('fair');
    expect(filterAvatarPresets(AVATAR_PRESETS, { tone: 'medium' }).every((p) => p.n >= 11 && p.n <= 20)).toBe(true);
    const glasses = filterAvatarPresets(AVATAR_PRESETS, { query: 'glasses' });
    expect(glasses.length).toBeGreaterThan(0);
    expect(glasses.every((p) => `${p.alt} ${p.tags.join(' ')}`.toLowerCase().includes('glasses'))).toBe(true);
    expect(filterAvatarPresets(AVATAR_PRESETS, { tone: 'nonsense' }).length).toBe(40);
    expect(filterAvatarPresets(AVATAR_PRESETS, { query: 'zzzz' })).toEqual([]);
  });

  it('accepts only known portraits and scenes', () => {
    expect(validateAvatarSelection('7')?.n).toBe(7);
    for (const bad of ['0', '41', 'x', null, 1.5]) expect(validateAvatarSelection(bad)).toBeNull();
    expect(AVATAR_SCENES.length).toBe(10);
    expect(validateSceneSelection(AVATAR_SCENES[3].id)?.id).toBe(AVATAR_SCENES[3].id);
    expect(validateSceneSelection('mars')).toBeNull();
    expect(validateSceneSelection(5)).toBeNull();
  });
});

describe('saveAvatarChoice sends only the picture number to the existing route', () => {
  it('posts { recipe: { [PRESET_KEY]: n } } and reports saved / signed_out / failed', async () => {
    const ok = vi.fn(async () => new Response('{"ok":true}', { status: 200 }));
    expect(await saveAvatarChoice(12, { fetchImpl: ok as unknown as typeof fetch })).toBe('saved');
    const [url, init] = ok.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/profile/avatar');
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual({ recipe: { [PRESET_KEY]: 12 } });
    expect(init.signal).toBeInstanceOf(AbortSignal);

    const out = vi.fn(async () => new Response('{}', { status: 401 }));
    expect(await saveAvatarChoice(12, { fetchImpl: out as unknown as typeof fetch })).toBe('signed_out');
    const boom = vi.fn(async () => { throw new TypeError('offline'); });
    expect(await saveAvatarChoice(12, { fetchImpl: boom as unknown as typeof fetch })).toBe('failed');
    const bad = vi.fn(async () => new Response('{}', { status: 500 }));
    expect(await saveAvatarChoice(12, { fetchImpl: bad as unknown as typeof fetch })).toBe('failed');
    const never = vi.fn();
    expect(await saveAvatarChoice(99, { fetchImpl: never as unknown as typeof fetch })).toBe('failed');
    expect(never).not.toHaveBeenCalled();
  });

  it('gives up after the timeout instead of hanging', async () => {
    const hang = (_u: string, init: RequestInit) =>
      new Promise<Response>((_r, reject) => init.signal?.addEventListener('abort', () => reject(new Error('aborted'))));
    expect(await saveAvatarChoice(3, { fetchImpl: hang as unknown as typeof fetch, timeoutMs: 20 })).toBe('failed');
  });
});

describe('static guards: ON-12, ON-13, ON-08', () => {
  it('keeps help first and no forbidden patterns', () => {
    guard(PAGES);
  });
  it('ON-13 before he joins, keeps only the scene on the phone and names no mood colour; ON-08 uses the one shared settings panel', () => {
    const scene = fs.readFileSync('src/routes/avatar/scene/+page.svelte', 'utf8');
    expect(scene.replace(/<!--[\s\S]*?-->/g, '')).not.toMatch(/moodTint|mood ring/i);
    expect(scene).toMatch(/SCENE_CHOICE_KEY/);
    const access = fs.readFileSync('src/routes/welcome/access/+page.svelte', 'utf8');
    expect(access).toMatch(/import AccessSettings from '\$lib\/AccessSettings.svelte'/);
    expect(access).not.toMatch(/localStorage/);
  });
});
