import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { doorsFor } from '../../src/lib/server/doors';
import { harness } from './wire-screens.test';

/**
 * J1 (Dec 1 journeys) — "Your places": the pages each signed-in account can really open, listed by the SERVER from his
 * role and whether he mentors anyone. Before this the app linked to none of /tools, /journal, /goals, /firesides,
 * /grootman or /admin: each worked only if he typed the address. A door is a link, never access: every page still
 * checks the session and role itself.
 */
const hrefs = (role: string, expertStatus = 'none', mentors = false) =>
  doorsFor({ role, expertStatus } as never, { mentors }).map((d) => d.href);

describe('doorsFor: one list per role', () => {
  it('a man: his Better Man pages and Firesides, no staff page', () => {
    expect(hrefs('member')).toEqual(['/tools', '/journal', '/safety-plan', '/goals', '/firesides', '/welcome/tour', '/welcome/install', '/directory']);
    const fresh = (role: string) => doorsFor({ role, expertStatus: 'none' }, { mentors: false, newCard: true }).map((d) => d.href);
    expect(fresh('member')[0]).toBe('/welcome/card'); // F11: a new man is led to it
    expect(fresh('moderator')).not.toContain('/welcome/card');
  });
  it('a man who mentors someone also gets "Your men"; a man who does not, never', () => {
    expect(hrefs('member', 'none', true)).toContain('/grootman');
    expect(hrefs('member')).not.toContain('/grootman');
  });
  it('F467: a grootman who was given a staff role still gets to his men; one with no desk yet gets no extra door', () => {
    expect([['expert', 'verified'], ['moderator'], ['admin']].map(([r, s]) => hrefs(r, s, true).includes('/grootman'))).toEqual([true, true, true]);
    expect(hrefs('expert', 'pending', true)).toEqual(['/directory']); expect(hrefs('root', 'none', true)).toEqual(['/directory']);
  });
  it('F268: only a man who is a community partner sees the door to his partner page', () => {
    const has = (role: string, partner?: boolean) => doorsFor({ role, expertStatus: 'verified' }, { mentors: false, partner }).some((d) => d.href === '/partner');
    expect([has('member', true), has('member'), has('expert', true), has('moderator', true), has('admin', true)]).toEqual([true, false, false, false, false]);
  });
  it('a man with a message thread of his own gets its page first, in words that do not say why; any other man never sees it (M21)', () => {
    const d = doorsFor({ role: 'member', expertStatus: 'none' } as never, { mentors: false, care: true });
    expect(d[0].href).toBe('/care');
    expect(d[0].title + d[0].what).not.toMatch(/crisis|safe|help|on-call/i);
    expect(hrefs('member')).not.toContain('/care');
  });
  it('a verified pro: the expert desk; a pending or declined one: no desk at all', () => {
    expect(hrefs('expert', 'verified')).toEqual(['/expert', '/review', '/directory']);
    expect(hrefs('expert', 'pending')).toEqual(['/directory']);
    expect(hrefs('expert', 'declined')).toEqual(['/directory']);
  });
  it('a moderator: the two queues, kept apart; never the admin desk', () => {
    expect(hrefs('moderator')).toEqual(['/moderate', '/review', '/directory']);
  });
  it('an admin: the admin desk first, then the queues', () => {
    expect(hrefs('admin')).toEqual(['/admin', '/moderate', '/review', '/directory']);
  });
  it('an unknown role gets nothing but the public directory (deny by default)', () => {
    expect(hrefs('root')).toEqual(['/directory']);
  });
  it('every door is a page that exists, with a title and a line saying what it is', () => {
    for (const [role, st, m] of [['member', 'none', true], ['expert', 'verified', false], ['admin', 'none', false]] as const) {
      for (const d of doorsFor({ role, expertStatus: st } as never, { mentors: m })) {
        expect(fs.existsSync(`src/routes${d.href}/+page.svelte`), d.href).toBe(true);
        expect(d.title.length).toBeGreaterThan(2);
        expect(d.what.length).toBeGreaterThan(8);
      }
    }
  });
});

describe('S1 Settings shows the doors the server sent', () => {
  const DOORS = [{ href: '/goals', title: 'Goals', what: 'One small step a day.' }];
  it('signed in: exactly the server list', () => {
    const { logic, v } = harness({ start: 'settings' });
    logic.setState({ x_doors: DOORS });
    expect(v().doors).toEqual(DOORS);
  });
  it('signed out: none, even if an earlier list is still in memory', () => {
    const { logic, v } = harness({ start: 'settings', signedIn: false });
    logic.setState({ x_doors: DOORS });
    expect(v().doors).toEqual([]);
  });
  it('nothing from the server yet: none', () => {
    expect(harness({ start: 'settings' }).v().doors).toEqual([]);
  });
});
