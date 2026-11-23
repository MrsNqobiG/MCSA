// L428 (session C requests 6-8; operator walkthrough 11 Nov): A14 and A18 showed the design's sample identity to a
// signed-in man. The converter makes the name, the handle line, the room's holder and his picture bindings that wire.js
// fills; while wire.js supplies nothing the design's own words and picture render (signed out, demo).
//
// Updated 23 Nov (website-look): A14/A18 were rebuilt as components, so these screens — and their A14/A18
// data-screen-label and identity bindings — now live in src/lib/screens/*.svelte, not in the generated Phone.svelte.
// The guard is unchanged in intent: the design's identity is a binding with the design words as fallback (once each),
// no sample identity is left as literal element text, and only A18 binds the holder. The test now reads the components.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import defaults from '../../src/lib/mockup/copy-defaults.json';

// strip the screens' header comments so counts reflect the rendered markup, not a token named in a comment
const read = (f: string) => fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
const profile = read('src/lib/screens/ProfileScreen.svelte');
const roomSettings = read('src/lib/screens/RoomSettingsScreen.svelte');
const bigbro = read('src/lib/screens/BigBroScreen.svelte');
const count = (s: string, x: string) => s.split(x).length - 1;
const D = defaults as Record<string, string>;

describe('identity seams: the design\'s values are the defaults', () => {
  it('copy-defaults carries the design\'s words and picture', () => {
    expect(D.profileName).toBe('RiseTogether');
    expect(D.profileMeta.startsWith('@rise_bro · here since')).toBe(true);
    expect(D.roomHolderName).toBe('James');
    expect(D.roomHolderAvatar).toMatch(/^\/avatars\/[a-z0-9_-]+\.png$/);
  });
});

describe('A14 Profile (ProfileScreen)', () => {
  it('keeps its A14 data-screen-label', () => expect(profile).toContain('data-screen-label="A14 Profile"'));
  it('the name and the handle line are bindings with the design\'s words as fallback, once each', () => {
    expect(count(profile, `v.profileName ?? '${D.profileName}'`)).toBe(1);
    expect(count(profile, `v.profileMeta ?? '${D.profileMeta}'`)).toBe(1);
  });
  it('no sample identity is left as literal text', () => {
    expect(profile).not.toContain('>RiseTogether<');
    expect(profile).not.toContain('>@rise_bro');
  });
});

describe('A18 Room settings (RoomSettingsScreen)', () => {
  it('keeps its A18 data-screen-label', () => expect(roomSettings).toContain('data-screen-label="A18 Room settings"'));
  it('the holder\'s name is a binding with the design\'s name as fallback, once', () => {
    expect(count(roomSettings, `v.roomHolderName ?? '${D.roomHolderName}'`)).toBe(1);
    expect(roomSettings).not.toContain('>James<');
  });
  it('the holder\'s picture follows roomHolderAvatar and is dropped when it is empty (no one holds the room)', () => {
    expect(roomSettings).toContain(`{#if v.roomHolderAvatar !== ''}`);
    expect(roomSettings).toContain(`src={v.roomHolderAvatar ?? '${D.roomHolderAvatar}'}`);
  });
});

describe('other screens keep the design\'s words', () => {
  // whole-app uniqueness (the original guarantee): across every rebuilt screen AND the generated Phone.svelte,
  // the holder name is bound in exactly one place (A18), and the literal >James< appears only on the bigbro card.
  const whole = [read('src/lib/mockup/Phone.svelte'), ...fs.readdirSync('src/lib/screens').filter((f) => f.endsWith('.svelte')).map((f) => read(`src/lib/screens/${f}`))].join('\n');
  it('only A18 binds the holder name, nowhere else in the app', () => {
    expect(count(whole, 'v.roomHolderName')).toBe(1);
    expect(count(profile, 'v.roomHolderName')).toBe(0);
  });
  it('the literal >James< appears exactly once in the app — the bigbro mentor card (its own demo mentor, not the room holder)', () => {
    expect(count(whole, '>James<')).toBe(1);
    expect(count(bigbro, '>James<')).toBe(1);
  });
});
