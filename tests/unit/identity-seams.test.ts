// L428 (session C requests 6-8; operator walkthrough 11 Nov): A14 and A18 showed the design's sample identity to a
// signed-in man. The converter makes the name, the handle line, the room's holder and his picture bindings that wire.js
// fills; while wire.js supplies nothing the design's own words and picture render (signed out, demo).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import defaults from '../../src/lib/mockup/copy-defaults.json';

const svelte = fs.readFileSync('src/lib/mockup/Phone.svelte', 'utf8');
const screen = (label: string) => {
  const at = svelte.indexOf(`data-screen-label="${label}"`);
  expect(at, label).toBeGreaterThanOrEqual(0);
  const next = svelte.indexOf('data-screen-label=', at + 20);
  return svelte.slice(at, next < 0 ? undefined : next);
};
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

describe('A14 Profile', () => {
  const a14 = screen('A14 Profile');
  it('the name and the handle line are bindings with the design\'s words as fallback, once each', () => {
    expect(count(a14, `{(v.profileName ?? ${JSON.stringify(D.profileName)})}`)).toBe(1);
    expect(count(a14, `{(v.profileMeta ?? ${JSON.stringify(D.profileMeta)})}`)).toBe(1);
  });
  it('no sample identity is left as literal text', () => {
    expect(a14).not.toContain('>RiseTogether<');
    expect(a14).not.toContain('>@rise_bro');
  });
});

describe('A18 Room settings', () => {
  const a18 = screen('A18 Room settings');
  it('the holder\'s name is a binding with the design\'s name as fallback', () => {
    expect(count(a18, `{(v.roomHolderName ?? "James")}`)).toBe(1);
    expect(a18).not.toContain('>James<');
  });
  it('the holder\'s picture follows roomHolderAvatar, and is dropped when it is empty (no one holds the room)', () => {
    const fb = `(v.roomHolderAvatar ?? ${JSON.stringify(D.roomHolderAvatar)})`;
    const at = a18.indexOf(`{#if ${fb}}<img src={${fb}}`);
    expect(at).toBeGreaterThanOrEqual(0);
    expect(a18.indexOf('{/if}', at)).toBeLessThan(a18.indexOf('{(v.roomHolderName', at));
    expect(a18.indexOf('{(v.roomHolderName', at)).toBeGreaterThan(at);
  });
});

describe('other screens keep the design\'s words', () => {
  it('the mentor screens still name James; only A18 binds the holder', () => {
    expect(count(svelte, 'v.roomHolderName')).toBe(1);
    expect(count(svelte, '>James<')).toBe(1); // the bigbro mentor card, untouched
  });
});
