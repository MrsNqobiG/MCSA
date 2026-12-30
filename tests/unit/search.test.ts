// L600 (W1, A16 Search): results are filtered ON THE PHONE from what it already holds. No route, no new data exposed.
import { describe, it, expect } from 'vitest';
import { PAGE, searchResults } from '../../src/lib/mockup-runtime/search.js';
import { SEARCH_HIDDEN_ROOMS } from '../../src/lib/mockup-runtime/hidden-rooms.js';

const rooms = [
  { id: 'father', name: 'Fatherhood', desc: 'Where fathers talk about being fathers.', avs: ['/avatars/a1.png'] },
  { id: 'money', name: 'Money & Work', desc: 'Rent, debt, the job hunt.', avs: ['/avatars/a2.png'] },
  { id: 'bmj', name: 'Better Man Journey', desc: 'A room.', avs: ['/avatars/a3.png'] },
  { id: 'fs-lgbtq', name: 'LGBTQ+ men', desc: 'A private Fireside.', avs: [] }
];
const posts = [
  { id: 'r:1', real: true, who: 'u:Lindani', room: 'Fatherhood', roomId: 'father', time: '2h', text: 'My son asked about his mother today.' },
  { id: 'r:2', real: true, who: 'me', room: 'Money & Work', roomId: 'money', time: '1d', text: 'Phoned the bank about the debt.' },
  { id: 'r:3', real: true, who: 'u:Quiet_One', room: 'Better Man Journey', roomId: 'bmj', time: '3h', text: 'I shouted at her and my son saw.' },
  { id: 'r:4', real: true, who: 'u:Sizwe', room: 'LGBTQ+ men', roomId: 'fs-lgbtq', time: '1h', text: 'First time saying it out loud: my son knows.' },
  { id: 'r:5', real: true, who: 'u:Lindani', room: 'Better Man Journey', roomId: 'bmj', time: '1h', text: 'Words in the sensitive room.' },
  { id: 'r:6', real: true, who: 'u:Lindani', room: 'Fatherhood', time: '1h', text: 'A post with no room id.' },
  { id: 'p1', real: false, who: 'thabo', room: 'Fatherhood', roomId: 'father', time: '2h', text: 'Demo words about my son.' }
];
const experts = [{ handle: 'Counsel_Z', profession: 'Social worker', languages: ['isiZulu', 'English'] }];
const tracks = [{ title: 'Sleep first', by: 'Dr Mokoena · clinical psychologist', av: '/avatars/a6.png', open: () => {} }];
const base = { rooms, posts, experts, tracks, people: { 'u:Lindani': { name: 'Lindani', av: '/avatars/a4.png' }, 'u:Quiet_One': { name: 'Quiet_One', av: '/avatars/a5.png' }, 'u:Sizwe': { name: 'Sizwe', av: '/avatars/a7.png' } } };
const go = () => {};

describe('A16 search on the phone', () => {
  it('typing "fath" lists the Fatherhood room', () => {
    const r = searchResults({ ...base, q: 'fath', tab: 'All', go });
    expect(r.map((x: { title: string }) => x.title)).toContain('Fatherhood');
    expect(r.every((x: { title: string; sub: string }) => /fath/i.test(x.title + ' ' + x.sub))).toBe(true);
  });

  it('is case-insensitive and trims', () => {
    expect(searchResults({ ...base, q: '  MONEY ', tab: 'Rooms', go }).map((x: { title: string }) => x.title)).toEqual(['Money & Work']);
  });

  it('finds real posts and the men who wrote them, never demo posts', () => {
    const r = searchResults({ ...base, q: 'son', tab: 'All', go });
    const titles = r.map((x: { title: string }) => x.title);
    expect(titles.some((t: string) => t.startsWith('My son asked'))).toBe(true);
    expect(titles.some((t: string) => t.startsWith('Demo words'))).toBe(false);
  });

  it('never reaches a sensitive room\'s or a private Fireside\'s posts, or the men who wrote only there', () => {
    expect(SEARCH_HIDDEN_ROOMS('bmj')).toBe(true);
    expect(SEARCH_HIDDEN_ROOMS('fs-lgbtq')).toBe(true);
    expect(SEARCH_HIDDEN_ROOMS('father')).toBe(false);
    const r = searchResults({ ...base, q: 's', tab: 'All', go });
    const all = JSON.stringify(r.map((x: { title: string; sub: string }) => [x.title, x.sub]));
    expect(all).not.toContain('shouted');
    expect(all).not.toContain('out loud');
    expect(all).not.toContain('Quiet_One');
    expect(all).not.toContain('Sizwe');
    expect(all).not.toContain('LGBTQ');
    expect(all).not.toContain('Better Man');
    expect(all).not.toContain('sensitive room');
    expect(all).not.toContain('no room id');
  });

  it('the private Fireside and the sensitive room are never named as rooms, whatever he types or picks', () => {
    for (const q of ['', 'lgbtq', 'better', 'man', 'private']) {
      for (const tab of ['All', 'Rooms']) {
        const titles = searchResults({ ...base, q, tab, go }).map((x: { title: string }) => x.title);
        expect(titles).not.toContain('LGBTQ+ men');
        expect(titles).not.toContain('Better Man Journey');
      }
    }
  });

  it('a man who wrote in an open room AND the sensitive room: his row names only the open room', () => {
    const man = searchResults({ ...base, q: 'Lindani', tab: 'Majita', go })[0];
    expect(man.title).toBe('Lindani');
    expect(man.sub).toBe('Fatherhood');
  });

  it('Majita tab lists the men from open-room posts, not himself', () => {
    const r = searchResults({ ...base, q: '', tab: 'Majita', go });
    expect(r.map((x: { title: string }) => x.title)).toEqual(['Lindani']);
    expect(r[0].kind).toBe('Man');
  });

  it('finds verified experts by handle, profession or language, and Learn tracks', () => {
    expect(searchResults({ ...base, q: 'zulu', tab: 'All', go }).map((x: { title: string }) => x.title)).toContain('Counsel_Z');
    expect(searchResults({ ...base, q: 'sleep', tab: 'All', go }).map((x: { kind: string }) => x.kind)).toContain('Track');
  });

  it('the tabs filter by kind, as the design does', () => {
    const posts_ = searchResults({ ...base, q: '', tab: 'Posts', go });
    expect(posts_.length).toBeGreaterThan(0);
    expect(posts_.every((x: { kind: string }) => x.kind === 'Post')).toBe(true);
  });

  it('nothing found says so in words, and opens nothing', () => {
    const r = searchResults({ ...base, q: 'zzqx', tab: 'All', go });
    expect(r).toHaveLength(1);
    expect(r[0].empty).toBe(true);
    expect(r[0].title).toContain('zzqx');
    expect(() => r[0].open()).not.toThrow();
  });

  it('opening a result goes where the design goes', () => {
    const calls: unknown[] = [];
    const r = searchResults({ ...base, q: 'fath', tab: 'Rooms', go: (...a: unknown[]) => calls.push(a) });
    r[0].open();
    expect(calls).toEqual([['room', { roomId: 'father' }]]);
    calls.length = 0;
    const at = (q: string, tab: string, kind: string) => searchResults({ ...base, q, tab, go: (...a: unknown[]) => calls.push(a) }).find((x: { kind: string }) => x.kind === kind)!.open();
    at('Lindani', 'Majita', 'Man');
    at('mother', 'Posts', 'Post');
    at('Counsel', 'All', 'Expert');
    expect(calls).toEqual([['member', { memberId: 'u:Lindani' }], ['room', { roomId: 'father' }], ['expertProfile', { expertId: 'real:Counsel_Z' }]]);
  });

  it('L829: drops nothing; the page shows PAGE at a time and says how many there are (tests/e2e/experts-list.spec.ts)', () => {
    const many = Array.from({ length: 80 }, (_, i) => ({ id: 'r:x' + i, real: true, who: 'me', room: 'Fatherhood', roomId: 'father', time: '1h', text: 'word ' + i }));
    expect(searchResults({ ...base, posts: many, q: 'word', tab: 'Posts', go })).toHaveLength(80);
    expect(PAGE).toBe(30);
  });
});
