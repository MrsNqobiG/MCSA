// F1 (N8, MJ-10..MJ-13): the phone's side of one post. Every answer is a state the page says in words; nothing counts as
// done until the server said so.
import { read, send, type Failed, type Sent } from './recovered-client';
import type { OnePost } from './server/one-post';

export type { OnePost };
const url = (id: string) => `/api/posts/${encodeURIComponent(id)}`;

export type Loaded = { state: 'ok'; post: OnePost } | Failed;
export async function loadPost(fetchFn: typeof fetch, id: string, after?: string): Promise<Loaded> {
  const r = await read(fetchFn, url(id) + (after ? `?after=${encodeURIComponent(after)}` : ''));
  if (r.state !== 'ok') return r;
  const post = r.body.post as OnePost | undefined;
  return post && typeof post.id === 'string' && Array.isArray(post.items) ? { state: 'ok', post } : { state: 'error' };
}
export const reply = (f: typeof fetch, post: Pick<OnePost, 'id' | 'roomId'>, body: string, clientRef?: string): Promise<Sent> => send(f, 'POST', '/api/posts', { roomId: post.roomId, body, parentId: post.id, clientRef });
export const editWords = (f: typeof fetch, id: string, body: string, was: string): Promise<Sent> => send(f, 'PATCH', url(id), { body, was });
export const switchReplies = (f: typeof fetch, id: string, replies: 'open' | 'closed'): Promise<Sent> => send(f, 'PATCH', url(id), { replies });
export const showCounts = (f: typeof fetch, id: string, on: boolean): Promise<Sent> => send(f, 'PATCH', url(id), { showCounts: on });
export const removePost = (f: typeof fetch, id: string): Promise<Sent> => send(f, 'DELETE', url(id));
export const react = (f: typeof fetch, id: string, kind: 'respect' | 'solidarity', on: boolean): Promise<Sent> => send(f, 'POST', `${url(id)}/react`, { kind, on });
/** F443: put a sticker on a post, or take his own back (null) */
export const putSticker = (f: typeof fetch, id: string, word: string | null): Promise<Sent> => send(f, word ? 'POST' : 'DELETE', `${url(id)}/sticker`, word ? { category: word, number: 1 } : undefined);
export const save = (f: typeof fetch, id: string, on: boolean): Promise<Sent> => send(f, 'POST', '/api/saved', { postId: id, on });
export const askRally = (f: typeof fetch, id: string, on = true): Promise<Sent> => send(f, 'POST', `/api/rally/${encodeURIComponent(id)}`, { on });
export const answerRally = (f: typeof fetch, id: string, yes: boolean): Promise<Sent> => send(f, 'POST', `/api/rally/${encodeURIComponent(id)}/answer`, { yes });

const WHY: Record<string, string> = {
  signed_out: 'You are signed out. Sign in and try again.',
  rate_limited: 'That is a lot in a short time. Try again in a few minutes.',
  not_found: 'This post is no longer here.',
  bad_room: 'This post is no longer here.',
  paused: 'A moderator paused your posting in this room for now. The reason is in Staff notices. Help is always open to you.',
  replies_closed: 'Replies were closed while you were writing.',
  window_closed: 'The time for changing this post has passed. You can still delete it.',
  rally_open: 'A rally is open on this post, so its words stay as they are. You can still delete it.',
  stays_closed: 'Replies stay closed on this post.',
  declined: 'A moderator already looked at this and kept it to stickers.',
  already_open: 'The rally is already open.',
  decided: 'A moderator already decided on this one.',
  daily_cap: 'You have asked for as many rallies as you can in one day. Try again tomorrow.',
  busy: 'The app is busy. Try again in a few seconds.'
};
/** What to tell him when a change did not go through: what did not happen, then one next step. With no answer from the server
 *  nobody knows whether it went through, so it says that; sending again is safe (a reply carries a one-time reference). */
export const whyNot = (what: string, reason: string): string => reason === 'offline'
  ? "MCSA didn't answer, so we can't say if that went through. Check your signal and try again."
  : `${what} ${WHY[reason] ?? 'Try again in a moment.'}`;

/** "just now", "12 min ago", "3 h ago", "2 days ago", then the date. */
export function ago(iso: string, now: number = Date.now()): string {
  const m = Math.floor((now - Date.parse(iso)) / 60_000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  if (m < 24 * 60) return `${Math.floor(m / 60)} h ago`;
  const d = Math.floor(m / (24 * 60));
  return d === 1 ? 'yesterday' : d < 7 ? `${d} days ago` : new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' });
}
