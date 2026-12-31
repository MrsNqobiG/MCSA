import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { render } from 'svelte/server';
import Page from '../../src/routes/moderate/+page.svelte';

/** L791: the page shows the oldest 50 reports; when more are waiting it must say so. */
const item = (i: number) => ({ id: `r${i}`, createdAt: '2026-12-25T10:00:00.000Z', kind: 'member', ref: `man_${i}`, roomId: null, reason: null, isDemo: false, target: null });
const words = (shown: number, open: number, more: object = {}) => render(Page as never, { props: { form: null, data: {
  needsWhy: false, why: 'x', ai: false, suggestions: {}, crews: [], moves: [], crewsAlone: [], crewPlaces: [], waits: [], names: [], firesidesAlone: [], editAsks: 0, talkQuestions: 0, bursts: 0, waitingPosts: 0, rallies: [], words: [], requests: [], held: [], looks: { items: [], hidden: 0 },
  items: Array.from({ length: shown }, (_, i) => item(i)), reportsOpen: open, ...more } } } as never).body.replace(/<!--.*?-->/g, '').replace(/\s+/g, ' ');

describe('the moderator is told when the list is not all of it', () => {
  it('says how many there are when more are open than shown', () => { expect(words(50, 73)).toContain('Showing the oldest 50 of 73 open reports. Decide some of these to see the rest.'); });
  it('says nothing of the kind when he sees them all, or none', () => { for (const n of [0, 3]) expect(words(n, n)).not.toContain('Showing the oldest'); });

  const room = { id: 'q', name: 'Crew', label: 'Crew', handle: 'man_1', author: 'a', wantsIt: true };
  const LISTS: [string, number, string, string][] = [ // list, where it stops, the file that stops it, its last words before that
    ['crews', 50, 'crews', "w.status = 'requested'"], ['moves', 50, 'crews', 'ORDER BY m.wants_move_at'], ['crewsAlone', 50, 'crews', '${CREW_ALONE} ORDER BY w.name'], ['firesidesAlone', 50, 'fireside-community', '${FIRESIDE_ALONE} ORDER BY r.name'],
    ['requests', 50, 'fireside-community', "q.status = 'requested' ORDER BY"], ['rallies', 50, 'rally', 'p.rally_answered_at)'], ['words', 100, 'rally', 'function wordsInReview'], ['looks', 100, 'notices', 'NOT ${NOT_HIS} ORDER BY l.created_at']
  ];
  const LINE = (n: number) => `This list stops at ${n}, so more may be waiting. Decide some of these to see them.`;
  it.each(LISTS)('%s: says so when it is full, and not one below', (list, cap, file, before) => {
    const rows = (n: number) => Array.from({ length: n }, (_, i) => ({ ...room, id: `${list}${i}`, before: [], staffNotes: [], answers: [], reason: '', kind: 'removal', what: 'post' }));
    const say = (n: number) => words(0, 0, list === 'looks' ? { looks: { items: rows(n), waitingForAnother: 0 } } : { [list]: rows(n) });
    expect(say(cap)).toContain(LINE(cap)); expect(say(cap - 1)).not.toContain('This list stops at');
    const src = fs.readFileSync(`src/lib/server/${file}.ts`, 'utf8'); // the page's number is the one the list really stops at
    expect(src.slice(src.indexOf(before)).match(/LIMIT (\d+)/)?.[1]).toBe(String(cap));
  });
});
