// F2 (N96, MJ-17, N97, N102, N103): the phone's side of the Wins wall, Pass it down and shoutouts.
import { read, send, type Failed, type Sent } from './recovered-client';
import type { Win, Question } from './server/walls';
import type { Shoutout, ShownOn, WallShoutout } from './server/shoutouts';

export type { Win, Question, Shoutout, ShownOn };
export type Page<T> = { state: 'ok'; items: T[]; more: string | null; shoutouts: WallShoutout[] } | Failed;

async function page<T>(f: typeof fetch, url: string, q: Record<string, string | null | undefined>): Promise<Page<T>> {
  const s = new URLSearchParams(Object.entries(q).filter((e): e is [string, string] => !!e[1])).toString();
  const r = await read(f, url + (s ? '?' + s : ''));
  if (r.state !== 'ok') return r;
  return Array.isArray(r.body.items)
    ? { state: 'ok', items: r.body.items as T[], more: typeof r.body.more === 'string' ? r.body.more : null, shoutouts: (r.body.shoutouts as WallShoutout[] | undefined) ?? [] }
    : { state: 'error' };
}
export const loadWins = (f: typeof fetch, q: { theme?: string; after?: string | null } = {}) => page<Win>(f, '/api/wins', q);
export const loadQuestions = (f: typeof fetch, after?: string | null) => page<Question>(f, '/api/pass-it-down', { after });
export const postWin = (f: typeof fetch, win: { body: string; theme: string; othersCanTry: boolean; clientRef?: string }): Promise<Sent> => send(f, 'POST', '/api/wins', win);
export const tryWin = (f: typeof fetch, id: string): Promise<Sent> => send(f, 'POST', `/api/wins/${encodeURIComponent(id)}/try`);
export const ask = (f: typeof fetch, q: { body: string; clientRef?: string }): Promise<Sent> => send(f, 'POST', '/api/pass-it-down', q);
export const markHelpful = (f: typeof fetch, id: string, on: boolean): Promise<Sent> => send(f, 'POST', `/api/pass-it-down/${encodeURIComponent(id)}/helpful`, { on });

export type Shoutouts = { state: 'ok'; received: Shoutout[]; sent: { id: string; to: string; line: string; at: string }[]; people: string[]; anyone: boolean; /** F487 */ older: { received: boolean; sent: boolean } } | Failed;
export async function loadShoutouts(f: typeof fetch, pages = 1): Promise<Shoutouts> {
  const r = await read(f, '/api/shoutouts' + (pages > 1 ? '?pages=' + pages : ''));
  if (r.state !== 'ok') return r;
  const b = r.body as unknown as Extract<Shoutouts, { state: 'ok' }>;
  return [b.received, b.sent, b.people].every(Array.isArray) ? { state: 'ok', received: b.received, sent: b.sent, people: b.people, anyone: b.anyone === true, older: b.older ?? { received: false, sent: false } } : { state: 'error' };
}
export const sendShoutout = (f: typeof fetch, s: { to: string; line: string; reason: string | null; clientRef?: string }): Promise<Sent> => send(f, 'POST', '/api/shoutouts', s);
export const showShoutout = (f: typeof fetch, id: string, shownOn: ShownOn): Promise<Sent> => send(f, 'PATCH', `/api/shoutouts/${encodeURIComponent(id)}`, { shownOn });
export const removeShoutout = (f: typeof fetch, id: string): Promise<Sent> => send(f, 'DELETE', `/api/shoutouts/${encodeURIComponent(id)}`);
