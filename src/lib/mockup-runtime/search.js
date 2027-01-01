/**
 * L600 (W1, A16 Search): results filtered ON THE PHONE from what it already holds — the design's rooms, the verified
 * experts (public: handle, profession, languages), the Learn tracks, and the real posts already loaded for him. There
 * is no search route, so nothing new leaves the server.
 *
 * The design's own promise, under the results: "Search never reaches private rooms or messages". So a sensitive room's
 * posts (Better Man Journey) and a private Fireside's posts are never searched, and a man is listed only from posts in
 * open rooms. DMs are never searched.
 */
import { room as gbvRoom } from '../../../config/gbv.v0.json';

/** @param {string} roomId */
export const SEARCH_HIDDEN_ROOMS = (roomId) => roomId === gbvRoom.id || String(roomId).startsWith('fs-');

/** L829: how many a page shows at a time. The rest are never dropped: the page says how many there are and shows more when he asks. */
export const PAGE = 30;

/** @typedef {{ kind: string, title: string, sub: string, av: string, radius: string, open: () => void, empty?: boolean }} Result */

/**
 * @param {{ q: string, tab: string, go: (screen: string, extra?: object) => void,
 *   rooms: { id: string, name: string, desc: string, avs: string[] }[],
 *   posts: { id: string, real?: boolean, who: string, room: string, roomId?: string, time: string, text: string }[],
 *   experts: { handle: string, profession: string, languages?: string[] }[],
 *   tracks: { title: string, by: string, av: string, open: () => void }[],
 *   people: Record<string, { name: string, av: string }> }} o
 */
export function searchResults(o) {
  const q = String(o.q ?? '').trim().toLowerCase();
  /** @param {...string} parts */
  const hit = (...parts) => !q || parts.join(' ').toLowerCase().includes(q);
  // a post with no room is never listed: opening it would land in the wrong room
  const open = o.posts.filter((p) => p.real && typeof p.roomId === 'string' && !SEARCH_HIDDEN_ROOMS(p.roomId));
  /** @type {Result[]} */
  const all = [];
  for (const r of o.rooms) {
    if (SEARCH_HIDDEN_ROOMS(r.id)) continue; // a private Fireside or the sensitive room is never named in search (review, L606)
    if (hit(r.name, r.desc)) all.push({ kind: 'Room', title: r.name, sub: r.desc, av: r.avs?.[0] ?? '/icons/icon.svg', radius: '12px', open: () => o.go('room', { roomId: r.id }) });
  }
  /** @type {Map<string, Result>} */
  const men = new Map();
  for (const p of open) {
    if (!p.who.startsWith('u:') || men.has(p.who)) continue;
    const who = o.people[p.who] ?? { name: p.who.slice(2), av: '/icons/icon.svg' };
    const rooms = [...new Set(open.filter((x) => x.who === p.who).map((x) => x.room))].join(' · ');
    men.set(p.who, { kind: 'Man', title: who.name, sub: rooms, av: who.av, radius: '50%', open: () => o.go('member', { memberId: p.who }) });
  }
  for (const m of men.values()) if (hit(m.title, m.sub)) all.push(m);
  for (const e of o.experts ?? []) {
    const langs = (e.languages ?? []).join(', ');
    if (hit(e.handle, e.profession, langs)) all.push({ kind: 'Expert', title: e.handle, sub: [e.profession, langs].filter(Boolean).join(' · '), av: '/icons/icon.svg', radius: '50%', open: () => o.go('expertProfile', { expertId: 'real:' + e.handle }) });
  }
  for (const p of open) {
    if (hit(p.text, p.room)) {
      const title = p.text.length > 48 ? p.text.slice(0, 47).trimEnd() + '…' : p.text;
      const by = p.who === 'me' ? 'You' : (o.people[p.who]?.name ?? p.who.slice(2));
      all.push({ kind: 'Post', title, sub: `${by} · ${p.room} · ${p.time}`, av: p.who === 'me' ? '/icons/icon.svg' : (o.people[p.who]?.av ?? '/icons/icon.svg'), radius: '12px', open: () => o.go('room', { roomId: p.roomId }) });
    }
  }
  for (const t of o.tracks ?? []) if (hit(t.title, t.by)) all.push({ kind: 'Track', title: t.title, sub: 'Learn · ' + t.by, av: t.av, radius: '12px', open: t.open });

  const tab = o.tab ?? 'All';
  const byTab = all.filter((r) => tab === 'All' || (tab === 'Rooms' && r.kind === 'Room') || (tab === 'Majita' && r.kind === 'Man') || (tab === 'Posts' && r.kind === 'Post'));
  if (!byTab.length) {
    const said = String(o.q ?? '').trim();
    return [{ kind: '', empty: true, title: said ? `Nothing matches “${said}”` : 'Nothing here yet', sub: said ? 'Try a room name, a handle, or a word from a post.' : 'Posts and majita show here once the rooms you read have some.', av: '/icons/icon.svg', radius: '12px', open: () => {} }];
  }
  return byTab;
}
