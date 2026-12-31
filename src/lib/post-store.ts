/**
 * post-store.ts — F32 (A5): what he writes on Home is never lost. On this phone only, encrypted, in the same store as his
 * messages (message-store.ts), so the same rules hold: another man's goes, log-out takes it, the server refuses it for
 * anyone else (`as`). Two things: the post he has not finished (one), and posts on their way. A post is kept first and then
 * sent, oldest first, each with its first reference, so one that did land is never posted twice. One he takes back after it
 * was tried may have landed: then a "take it down" waits in its place.
 * It stops nothing: the heavy-words card is shown as he writes, and the server reads the post when it lands, as always.
 */
import { change, drop, later, mayKeep, mend, onlyFor, onPhone, put, rows, sendLater, sending, setLater, settle, showPosts as keptPosts, type Draft, type Post } from './message-store';
import { jobs, sendJobs } from './jobs';
import { send } from './recovered-client';
import { notYet } from './safety-tools.js';
export { keepPosts } from './message-store';
/** F514: the posts this phone kept, with a Respect or Solidarity that still waits here shown as he left it */
export async function showPosts(...[home, show]: Parameters<typeof keptPosts>): Promise<void> {
  const mine = (await jobs().catch(() => [])).flatMap((j) => { const [k, id, kind] = j.job.split(':'); return k === 'react' && j.no === undefined ? [{ id, key: kind === 'respect' ? 'myRespect' : 'mySolidarity', on: JSON.parse(j.fields[0][1]).on === true }] : []; });
  return keptPosts(home, (h, list, ...rest) => show(h, list.map((p) => mine.reduce((q, m) => (m.id === (q as { id?: string }).id ? { ...q, [m.key]: m.on } : q), p)), ...rest));
}

/* The phone app's own state, as much of it as is used here. */
type Row = { id: string | number; pending?: boolean; waits?: number; kept?: boolean };
type State = { posts: Row[]; text: string; roomPick: string | null; visibility: string; x_noReplies?: boolean; reqRally: boolean };
type Home = { state: State; setState: (to: Record<string, unknown> | ((s: State) => Record<string, unknown>)) => void };
type Words = Post['post'];

const STOP = new Set(['offline', 'signed_out', 'other_man']);
const LATER = new Set(['rate_limited', 'error', 'busy']); // the server could not do it now: it waits
const WHY: Record<string, string> = { paused: 'A moderator paused your posting in this room for now.' };
const waiting = async (who: string) => (await rows()).flatMap((r) => (r.value.kind === 'post' && r.value.who === who ? [{ id: r.id, value: r.value }] : [])).sort((a, b) => a.id - b.id);
const isDraft = (v: { kind: string }) => v.kind === 'draft';
/** a post as the composer holds it */
const inBox = (p: Omit<Words, 'clientRef'>) => ({ text: p.body, room: p.roomId, visibility: p.visibility === 'room' ? 'Room' : p.visibility === 'trusted' ? 'Trusted' : 'Public', closed: !!p.repliesClosed, rally: !!p.rally });
/** inside change(), before its row goes: his words are the draft again in the same step, so closing the app loses nothing */
const asDraft = async (who: string, p: Words) => { if (!restored) return; had = true; await put(isDraft, { kind: 'draft', who, at: Date.now(), ...inBox(p) }); };
const noDraft = async () => { for (const r of (await rows()).filter((x) => isDraft(x.value))) await mend(r.id, null); };

/** how each one ended on this page, whichever run sent it */
const ended = new Map<number, { ok: string; message?: string } | { no: string; message?: string }>();
/** true: something changed that Home shows */
const run = (f: typeof fetch, who: string): Promise<boolean> => sending(async () => {
  let moved = false;
  const tried = new Set<number>();
  for (;;) { // looked up again each time: what he took back since is not sent, and its "take it down" goes in this same run
    const next = (await waiting(who)).find((r) => !r.value.no && !tried.has(r.id));
    if (!next) break;
    const { id, value: w } = next;
    tried.add(id);
    if (!w.gone) await change(() => mend(id, { tried: true })); // written before it goes: an answer can get lost with the page
    const r = w.gone ? await send(f, 'DELETE', '/api/posts', { clientRef: w.post.clientRef, roomId: w.post.roomId, as: who }) : await send(f, 'POST', '/api/posts', { ...w.post, as: who });
    if (r.ok) { moved = true; ended.set(id, { ok: String(r.body.postId ?? ''), message: r.body.held === true ? String(r.body.message ?? '') : undefined }); await change(() => mend(id, null)); continue; }
    if (STOP.has(r.reason)) { // nothing behind it can go either: each one gets that answer, also when its row is about to go
      for (const x of await waiting(who)) if (!x.value.no) ended.set(x.id, { no: r.reason });
      if (r.reason === 'signed_out') await onlyFor(null).catch(() => {}); else if (r.reason === 'other_man') await drop(who);
      break;
    }
    if (LATER.has(r.reason)) continue;
    moved = true; ended.set(id, { no: r.reason, message: r.message });
    await change(() => mend(id, w.gone ? null : { no: r.reason }));
  }
  await later();
  return moved;
});

export type Sent = { state: 'done' | 'waits' | 'held' | 'refused' | 'unkept'; id: string; reason: string; message?: string; row?: { id: number; value: Post } };
const here = new Set<string>(), going = new Set<string>(); // references: shared on this page; and still "Sending…" there
/** He shares: kept, his draft gone in the same step, then sent in its turn. Refused or signed out: it is out of the line, and the caller
 *  gives him his words back; if he is writing the next one by then (`busy`), it stays kept and says why (`held`).
 *  `fromHome` false (F140): the words came from a page with a box of its own (Share how it went), so his draft on Home is not touched. */
export async function share(f: typeof fetch, post: Words, who: string, room: string, busy: () => boolean, fromHome = true): Promise<Sent> {
  here.add(post.clientRef); going.add(post.clientRef);
  try { return await shareOne(f, post, who, room, busy, fromHome); } finally { going.delete(post.clientRef); }
}
async function shareOne(f: typeof fetch, post: Words, who: string, room: string, busy: () => boolean, fromHome: boolean): Promise<Sent> {
  const by = who || (await onPhone().catch(() => null))?.who;
  let id: number | undefined;
  try {
    if (!by) throw new Error('nobody known');
    await mayKeep(by);
    id = await change(async () => {
      await put((v) => v.kind === 'post' && v.post.clientRef === post.clientRef, { kind: 'post', who: by, at: Date.now(), post, room });
      if (fromHome && restored) { await noDraft(); had = false; } // what is posted never comes back as a draft; one not yet shown to him stays
      setLater(true, true);
      return (await waiting(by)).find((r) => r.value.post.clientRef === post.clientRef)?.id;
    });
  } catch { return { state: 'unkept', id: '', reason: '' }; }
  try {
    await run(f, by!);
    const end = ended.get(id!), kept = (await waiting(by!)).find((r) => r.id === id);
    if (end && 'ok' in end) return { state: 'done', id: end.ok, reason: '', message: end.message }; // F196: a room rule makes it wait
    if (kept && (!end || end.no === 'offline')) return { state: 'waits', id: '', reason: end?.no ?? '', row: kept };
    if (!end) return { state: 'refused', id: '', reason: 'gone' }; // another tab sent it, or he logged out there: this page can't say which
    if (kept && busy()) return { state: 'held', id: '', reason: end.no, message: end.message };
    if (kept) { await change(async () => { if (fromHome) await asDraft(by!, post); await mend(id!, null); }); await later(); }
    return { state: 'refused', id: '', reason: end.no, message: end.message };
  } catch { return { state: 'waits', id: '', reason: '' }; } // it was kept; the store stopped answering since
}

/** Everything that waits on this phone goes: what keeps him safe first, then his posts. true: a safety one was refused, and he must be told. */
/** `posts` false (Battery saver): only what keeps him safe goes now */
export async function sendAll(f: typeof fetch, posts = true): Promise<boolean> {
  const refused = await sendLater(f);
  if (!posts) return refused;
  const reacted = await sendJobs(f).catch(() => false); // F498
  const who = (await onPhone())?.who;
  if (who && await run(f, who) || reacted) dispatchEvent(new Event('mcsa:posted')); // Home shows what is true now
  return refused;
}

const ago = (at: number) => { const m = Math.max(0, Math.round((Date.now() - at) / 60_000)); return m < 1 ? 'now' : m < 60 ? m + 'm' : m < 1440 ? Math.round(m / 60) + 'h' : Math.round(m / 1440) + 'd'; };
/** a post that waits, as Home shows it */
const asRow = ({ id, value: { post, room, at, no } }: { id: number; value: Post }) => ({
  id: 'w:' + id, who: 'me', room, roomId: post.roomId, time: ago(at), text: post.body, rally: false, respectN: 0, solN: 0, respectAvs: [], solAvs: [],
  pending: true, waits: id, says: no ? `Not posted. ${WHY[no] ?? 'MCSA could not take it.'}` : notYet('')
});
/** F299: the phone has just kept what he shared on this page: that is said from the save itself, in the place of "Sending…". It is his own post, on his
 *  screen already; what else the phone keeps is shown by showWaiting(), which asks first whose it is. */
export const showSaved = (home: Home, instead: Row['id'], row: { id: number; value: Post }): void => {
  if (!shut) home.setState((s) => ({ posts: s.posts.map((p) => (p.id === instead ? asRow(row) : p)) }));
};
/** his posts that wait, on top of Home; `instead` is the one on the screen that was still "Sending…" */
export async function showWaiting(home: Home, instead?: Row['id']): Promise<void> {
  // until the server has said who he is, a room that says something about him is not named, unless he shared there on this page
  const who = (await onPhone().catch(() => null))?.who, kept = who ? (await waiting(who)).filter(({ value: { gone, post: p } }) => !gone && !going.has(p.clientRef) && (sure || here.has(p.clientRef) || !hide(p.roomId))) : [];
  if (shut) return;
  const mine = kept.reverse().map(asRow);
  home.setState((s) => ({ posts: [...mine, ...s.posts.filter((p) => !p.waits && p.id !== instead)] }));
}
/** He wants it back: the post under a new reference, so changed words are a new post. null: it had gone already. */
export async function takePost(id: number): Promise<Omit<Words, 'clientRef'> | null> {
  const post = await change(async () => {
    const r = (await rows()).find((x) => x.id === id);
    if (r?.value.kind !== 'post') return null;
    const ref = r.value.post.clientRef;
    await asDraft(r.value.who, r.value.post);
    if (r.value.tried) { const { no: _no, ...v } = r.value; await put((x) => x.kind === 'post' && x.post.clientRef === ref, { ...v, gone: true }); setLater(true, true); } // also a refused one: an earlier try may have landed
    else await mend(id, null);
    const { clientRef: _ref, ...words } = r.value.post;
    return words;
  });
  await later().catch(() => {});
  return post;
}

let had = false, was = '', timer: ReturnType<typeof setTimeout> | undefined; // had: a draft of his may be on this phone; was: the one written last
let hide: (room: string) => boolean = () => true, sure = false;
let turn = 0, restored = false, shut = false, whose = ''; // once per visit; shut: signed out, nothing of his is touched; whose: whose words are on the screen
/** called on every change on the screen; most of them are not in the box */
export function typed(home: Home, who: string): void {
  clearTimeout(timer);
  timer = setTimeout(async () => {
    const by = who || (await onPhone().catch(() => null))?.who, s = home.state;
    if (!by || shut || !restored || (!s.text.trim() && !had)) return; // before the old draft has been looked for, nothing is written over it
    const now = JSON.stringify([by, s.text, s.roomPick, s.visibility, s.x_noReplies, s.reqRally]);
    if (now === was) return;
    was = now;
    if (s.text.trim()) { had = true; await change(() => put(isDraft, { kind: 'draft', who: by, at: Date.now(), text: s.text, room: s.roomPick, visibility: s.visibility, closed: !!s.x_noReplies, rally: !!s.reqRally })).catch(() => { was = ''; }); }
    else { had = false; await change(noDraft).catch(() => {}); }
  }, home.state.text.trim() ? 500 : 0);
}
/** The app opened, and who he is is known (or, with no signal, was known here): what waits goes, and what he had not finished is back in the box. */
export async function open(f: typeof fetch, home: Home, who: string, hidden: (room: string) => boolean): Promise<void> {
  const mine = ++turn, over = () => mine !== turn; // a newer open, or a sign-out, has taken over
  shut = false; hide = hidden; sure = !!who;
  if (who && whose && whose !== who.toLowerCase()) { clear(home); restored = false; } // another man was shown here on the hint
  const by = who || (await onPhone().catch(() => null))?.who;
  if (over()) return;
  whose = by?.toLowerCase() ?? '';
  // before anything that waits for the network: what he writes meanwhile is kept, and an old draft is never written over unseen
  if (by && !restored) await restore(home, by, over).catch(() => {});
  if (who && !over()) { await settle(f, who); await run(f, who).catch(() => false); }
  if (over()) return;
  await showWaiting(home);
  typed(home, who);
}
async function restore(home: Home, by: string, over: () => boolean): Promise<void> {
  const d = (await rows()).map((r) => r.value).find((v): v is Draft => v.kind === 'draft' && v.who === by);
  if (over() || restored) return;
  restored = true;
  if (!d) return;
  had = true;
  const now = home.state.text.trim(); // he is writing already: the old words come first, nothing is lost
  home.setState(now ? { text: `${d.text}\n${home.state.text}` } : { text: d.text, roomPick: d.room && (sure || !hide(d.room)) ? d.room : null, visibility: d.visibility, x_noReplies: d.closed, reqRally: d.rally });
}
const clear = (home: Home) => { had = false; was = ''; home.setState((s) => ({ posts: s.posts.filter((p) => !p.kept && !p.waits), text: '' })); };
/** the server says he is signed out: nothing of his stays on the screen; what the phone keeps for him stays sealed */
export function signedOut(home: Home): void { turn++; shut = true; sure = false; clearTimeout(timer); if (whose) clear(home); whose = ''; restored = false; }
