// F7 (N86-N89, MJ-18, MJ-19, MJ-21, MJ-33): the phone's side of crews. Nothing counts as done until the server said so.
import { read, send, type Failed, type Sent } from './recovered-client';
import type { CrewCard, CrewPage as Page, Picks, myCrews } from './server/crews';
import type { Awards, Huddle } from './server/crew-huddles';
import { whyNot } from './post-client';
import { WEEKDAY_WHEN } from './sa-time';

export type { Awards, CrewCard, Huddle, Picks };
export type CrewPage = Page & { huddle: Pick<Huddle, 'state' | 'startsAt' | 'opener'> | null; /** F446 */ linkup: { startsAt: string; where: string; coming: boolean } | null; smallCrew: boolean; /** F131: his heavy words are pre-sorted (he gave the crisis consent) */ heavyRead: boolean };
export type Mine = Awaited<ReturnType<typeof myCrews>> & { membersOnly?: true };
const at = (id: string, part = '') => `/api/crews/${encodeURIComponent(id)}${part}`;
const has = (c: unknown): c is CrewCard => typeof (c as CrewCard | undefined)?.id === 'string';

export async function loadMine(f: typeof fetch): Promise<({ state: 'ok' } & Mine) | Failed> {
  const r = await read(f, '/api/crews');
  if (r.state !== 'ok') return r;
  return Array.isArray(r.body.crews) ? { state: 'ok', ...(r.body as unknown as Mine) } : { state: 'error' };
}
export async function loadOpen(f: typeof fetch, pages = 1): Promise<{ state: 'ok'; crews: CrewCard[]; more: boolean } | Failed> {
  const r = await read(f, '/api/crews/open?pages=' + pages);
  if (r.state !== 'ok') return r;
  return Array.isArray(r.body.crews) ? { state: 'ok', crews: r.body.crews as CrewCard[], more: r.body.more === true } : { state: 'error' };
}
export async function loadCharter(f: typeof fetch, id: string): Promise<{ state: 'ok'; crew: CrewCard } | Failed> {
  const r = await read(f, at(id, '/charter'));
  if (r.state !== 'ok') return r;
  return has(r.body.crew) ? { state: 'ok', crew: r.body.crew } : { state: 'error' };
}
export async function loadCrew(f: typeof fetch, id: string, before?: string): Promise<{ state: 'ok'; crew: CrewPage } | Failed> {
  const r = await read(f, at(id) + (before ? `?before=${encodeURIComponent(before)}` : ''));
  if (r.state !== 'ok') return r;
  return has(r.body.crew) ? { state: 'ok', crew: r.body.crew as CrewPage } : { state: 'error' };
}
/** a wrong code and a lost signal are different things to him, so the code keeps the server's own reason */
export async function useCode(f: typeof fetch, code: string): Promise<{ ok: true; id: string } | { ok: false; reason: string }> {
  try {
    const r = await f(`/api/crews/open?code=${encodeURIComponent(code)}`, { signal: AbortSignal.timeout(12_000) });
    const b = await r.json();
    return b?.ok === true && has(b.crew) ? { ok: true, id: b.crew.id } : { ok: false, reason: String(b?.reason ?? 'error') };
  } catch { return { ok: false, reason: 'offline' }; }
}
export const match = (f: typeof fetch, p: Picks): Promise<Sent> => send(f, 'POST', '/api/crews/match', p);
export const stopWaiting = (f: typeof fetch): Promise<Sent> => send(f, 'DELETE', '/api/crews/match');
export const askForCrew = (f: typeof fetch, p: Picks & { name: string; extraLine?: string; agreed: true }): Promise<Sent> => send(f, 'POST', '/api/crews', p);
export const join = (f: typeof fetch, id: string): Promise<Sent> => send(f, 'POST', at(id, '/member'), { agreed: true });
export const leave = (f: typeof fetch, id: string): Promise<Sent> => send(f, 'DELETE', at(id, '/member'));
export const move = (f: typeof fetch, id: string, on: boolean): Promise<Sent> => send(f, 'PATCH', at(id, '/member'), { move: on });
export const say = (f: typeof fetch, id: string, body: string, clientRef?: string, card?: string): Promise<Sent> => send(f, 'POST', at(id, '/messages'), { body, clientRef, ...(card ? { card } : {}) });
export const setMine = (f: typeof fetch, id: string, s: { hideRow?: boolean; muteNudges?: boolean; suggestionDone?: true }): Promise<Sent> => send(f, 'PATCH', at(id), s);
export const goal = (f: typeof fetch, id: string, g: { goal: string } | { done: boolean }): Promise<Sent> => send(f, 'POST', at(id, '/goal'), g);
export const missedYou = (f: typeof fetch, id: string, handle: string): Promise<Sent> => send(f, 'POST', at(id, '/nudge'), { handle });

export async function loadHuddle(f: typeof fetch, id: string): Promise<{ state: 'ok'; huddle: Huddle } | Failed> {
  const r = await read(f, at(id, '/huddle'));
  return r.state !== 'ok' ? r : r.body.huddle ? { state: 'ok', huddle: r.body.huddle as Huddle } : { state: 'error' };
}
export const huddleAct = (f: typeof fetch, id: string, act: 'here' | 'cant_open' | 'close'): Promise<Sent> => send(f, 'POST', at(id, '/huddle'), { act });
export async function loadAwards(f: typeof fetch, id: string): Promise<{ state: 'ok'; awards: Awards } | Failed> {
  const r = await read(f, at(id, '/awards'));
  return r.state !== 'ok' ? r : r.body.awards ? { state: 'ok', awards: r.body.awards as Awards } : { state: 'error' };
}
export const awardsOn = (f: typeof fetch, id: string, on: boolean): Promise<Sent> => send(f, 'PATCH', at(id, '/awards'), { on });
export const suggest = (f: typeof fetch, id: string, picks: { handle: string; name: string }[]): Promise<Sent> => send(f, 'POST', at(id, '/awards'), { picks });
export async function loadOffer(f: typeof fetch, id: string, not: string[] = []): Promise<{ state: 'ok'; offer: CrewCard | null } | Failed> {
  const r = await read(f, at(id, '/merge') + (not.length ? '?' + not.map((n) => 'not=' + encodeURIComponent(n)).join('&') : ''));
  return r.state !== 'ok' ? r : r.body.offer === null || has(r.body.offer) ? { state: 'ok', offer: r.body.offer as CrewCard | null } : { state: 'error' };
}
export const answerOffer = (f: typeof fetch, id: string, a: { stay: true } | { to: string; agreed: true }): Promise<Sent> => send(f, 'POST', at(id, '/merge'), a);
/** "Sunday 27 December, 16:00", always South African time */
export const whenSA = (iso: string): string => WEEKDAY_WHEN.format(new Date(iso));

const WHY: Record<string, string> = {
  members_only: 'Crews are for members.',
  not_found: 'You are not in this crew any more.',
  not_open: 'This crew has no place open now. Have a look at the other crews.',
  too_many: 'You are in two crews, or in one and waiting for one you asked for. That is the most a man can have.',
  too_many_open: 'You already have a crew waiting for a moderator.',
  bad_name: 'Use 3 to 40 letters, numbers or spaces for the name.',
  already_set: 'Your crew already picked a goal for this week.',
  not_live: 'The huddle is not on right now.',
  not_yours: 'It is not your turn to open, or the huddle has ended.',
  awards_off: 'Awards are not on for you in this crew.',
  already_sent: 'You already sent him one this week.'
};
export const crewWhyNot = (what: string, reason: string): string => (WHY[reason] ? `${what} ${WHY[reason]}` : whyNot(what, reason));
