// F17 (A19, A20, MS-01..MS-04): the phone's side of messages between men. Words for every "no" live here, in one place.
import { read, send, type Failed, type Sent } from './recovered-client';
import type { Standing, TalkRequest } from './server/talk';

export type Row = { id: string; handle: string; expert: boolean; lastAt: string; last: string; unread: boolean };
type Waiting = { id: string; handle: string; mine: boolean; at: string };
export type Inbox = { state: 'ok'; me: string; unlocked: boolean; marks: boolean[]; threads: Row[]; requests: Waiting[]; canAsk: boolean; /** F487: there are older conversations */ more?: boolean } | Failed;
export type Message = { id: string; mine: boolean; body: string; card?: string | null; createdAt: string; edited: boolean; deleted: boolean; mark: 'sent' | 'delivered' | 'read' | null; editFor: number; editUntil: number };
export type Thread = { state: 'ok'; me: string; threadId: string; handle: string; met: string | null; blocked: boolean; readOnly: boolean; /** F442: both of them may use stickers */ stickers?: boolean; /** F436 */ over?: boolean; pair?: { id: string; his: boolean } | null; earlier: boolean; messages: Message[] } | Failed;
export type Stand = { state: 'ok'; stand: Standing & { handle?: string } } | Failed;
export type OneRequest = { state: 'ok'; request: TalkRequest } | Failed;

const as = <T>(r: Awaited<ReturnType<typeof read>>, ok: (b: Record<string, unknown>) => boolean): T | Failed =>
  r.state !== 'ok' ? r : ok(r.body) ? ({ ...r.body, state: 'ok' } as T) : { state: 'error' };
const e = encodeURIComponent;
export const loadInbox = async (f: typeof fetch, pages = 1) => as<Extract<Inbox, { state: 'ok' }>>(await read(f, '/api/dm' + (pages > 1 ? '?pages=' + pages : '')), (b) => Array.isArray(b.threads) && Array.isArray(b.requests));
export async function loadThread(f: typeof fetch, id: string, before?: string): Promise<Thread> {
  const t = as<Extract<Thread, { state: 'ok' }>>(await read(f, `/api/dm/${e(id)}${before ? `?before=${e(before)}` : ''}`), (b) => Array.isArray(b.messages));
  // the server says how many seconds are left to change a message; the end of it is kept by this phone's own clock
  return t.state !== 'ok' ? t : { ...t, messages: t.messages.map((m) => ({ ...m, editUntil: m.editFor > 0 ? Date.now() + m.editFor * 1000 : 0 })) };
}
export const loadRequest = async (f: typeof fetch, id: string) => as<Extract<OneRequest, { state: 'ok' }>>(await read(f, `/api/dm/requests/${e(id)}`), (b) => !!b.request);
export async function loadStand(f: typeof fetch, handle: string): Promise<Stand> {
  const r = await read(f, `/api/dm/requests?handle=${e(handle)}`);
  return r.state === 'ok' ? { state: 'ok', stand: r.body as unknown as Standing & { handle?: string } } : r;
}
export const openThread = (f: typeof fetch, handle: string): Promise<Sent> => send(f, 'POST', '/api/dm', { handle });
export const askToTalk = (f: typeof fetch, handle: string, note: string): Promise<Sent> => send(f, 'POST', '/api/dm/requests', { handle, note });
export const answerRequest = (f: typeof fetch, id: string, say: 'yes' | 'not_now' | 'withdrawn'): Promise<Sent> => send(f, 'POST', `/api/dm/requests/${e(id)}`, { say });
/** `as`: whose message this is. The server refuses it if someone else is signed in by the time it goes. */
export const sendMessage = (f: typeof fetch, id: string, body: string, clientRef: string, as: string, card?: string): Promise<Sent> => hour(send(f, 'POST', `/api/dm/${e(id)}`, { body, clientRef, as, ...(card ? { card } : {}) }));

/** these limits run out in an hour, not a day */
const hour = async (s: Promise<Sent>): Promise<Sent> => { const r = await s; return !r.ok && r.reason === 'rate_limited' ? { ...r, reason: 'this_hour' } : r; };
const gone = async (s: Promise<Sent>): Promise<Sent> => { const r = await hour(s); return !r.ok && r.reason === 'not_found' ? { ...r, reason: 'message_gone' } : r; };
const one = (id: string, m: string) => `/api/dm/${e(id)}/messages/${e(m)}`;
export const editMessage = (f: typeof fetch, id: string, m: string, body: string, was: string): Promise<Sent> => gone(send(f, 'PATCH', one(id, m), { body, was }));
export const deleteMessage = (f: typeof fetch, id: string, m: string, as: string): Promise<Sent> => gone(send(f, 'DELETE', one(id, m) + '?as=' + e(as)));
export const removeThread = (f: typeof fetch, id: string): Promise<Sent> => hour(send(f, 'DELETE', `/api/dm/${e(id)}`));
export async function loadReceipts(f: typeof fetch): Promise<{ state: 'ok'; me: string; on: boolean } | Failed> {
  return as(await read(f, '/api/dm/receipts'), (b) => typeof b.on === 'boolean');
}
export const setReceipts = (f: typeof fetch, on: boolean, as: string): Promise<Sent> => hour(send(f, 'PATCH', '/api/dm/receipts', { on, as }));

/** how they know each other; the Fireside is never named (Δ082) */
export const MET: Record<string, string> = {
  crew: "You're in a crew together.", grootman: 'Your grootman match', fireside: 'Met in a Fireside', wall: 'Met on the walls',
  expert: 'You have a session with this pro.', reached_out: 'He reached out to you.'
};

const WHY: Record<string, string> = {
  not_found: "We can't find him.",
  blocked: "You blocked him, so you can't write to each other.",
  locked: "Your inbox opens once you've been in the Firesides a bit.",
  not_met: "You can ask once one of you has replied or reacted to the other, in a Fireside or on a wall.",
  later: "You can't ask him again yet. Give it a few weeks.",
  book_first: "A man and a pro can write to each other once a session is confirmed.",
  pro_gone: "This professional can't be booked on MCSA now.",
  no_stickers: "Stickers don't go to or from a professional.",
  not_walking: "You two don't walk together right now, so you can't write here.",
  staff_never_initiates: 'With your role you can answer a man who wrote to you, but not write first.',
  rate_limited: "You've done that a lot today. Try again tomorrow.",
  this_hour: "You've done that a lot in the last hour. Try again later.",
  removed: 'You removed this conversation before it went.',
  gone: "We can't say if that went through.",
  message_gone: "That message isn't there any more.",
  other_man: 'Someone else is signed in on this phone.',
  closed: 'This request has closed.',
  unavailable: "You can't message this person now.",
  too_long: "That's too long. Make it shorter and try again.",
  window_closed: 'The time to change it has passed.',
  signed_out: 'You are signed out. Sign in and try again.'
};
/** nothing was sent: only the reading failed */
export const cantLoad = (state: string): string => state === 'signed_out' ? 'You are signed out. Sign in and try again.' : "We couldn't load the messages. Check your signal and try again.";
export const why = (reason: string): string => reason === 'offline'
  ? "MCSA didn't answer, so we can't say if that went through. Check your signal and try again."
  : WHY[reason] ?? "That didn't work. Try again in a moment.";
