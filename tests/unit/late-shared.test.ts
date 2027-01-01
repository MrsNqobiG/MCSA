import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { LIST } from '../../src/lib/look/late-shared.js';

/** L1700: opened again, MCSA must never show somebody else's page. A later screen that is about one man, room or lesson names its list; the rest are safe as they are. */
const PLAIN = ['dms', 'bigbro', 'notifs', 'expert', 'mod', 'pro2', 'pro3', 'session', 'health', 'escalation', 'privacy', 'search', 'saved', 'profile', 'learn'];
const ABOUT_ONE = { member: 'home', rally: 'home', roomSettings: 'rooms', expertProfile: 'experts', book: 'experts', lesson: 'learn', dm: 'dms', pro1: 'role' };
const phone = fs.readFileSync('src/lib/mockup/Phone.svelte', 'utf8');
const later = [...phone.matchAll(/\{#if v\.is\.(\w+)\}\s*<LaterScreen /g)].map((m) => m[1]);

describe('where a later screen opens again', () => {
  it('every later screen is one or the other', () => {
    expect(later.length).toBe(phone.match(/<LaterScreen /g)!.length);
    expect([...later].sort()).toEqual([...PLAIN, ...Object.keys(ABOUT_ONE)].sort());
  });
  it('each one about one man, room or lesson opens its list', () => { expect(LIST).toEqual(ABOUT_ONE); });
});
